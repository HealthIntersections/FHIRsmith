'use strict';
const { TxParameters } = require('../params');
// Generic CodeSystemProvider over one sqlite-v2 file (LOINC, RxNorm, and the base of SNOMED CT;
// see snomed.js for the SNOMED layer).
//
// Membership questions (filters, validate-code, subsumes) are answered by the engine over the
// stored bitmaps; SQL is used for facts only (rows of a page, designations, properties). Rows are
// fetched in batches: a page of an expansion is one statement per table.
//
// handlesSelecting()/processSelection() hand whole single-system composes to the engine.
// Anything the engine does not support returns null, and expand.js then takes its usual path,
// which reaches this provider through the filter API (itself engine-backed).

const { Issue } = require('../library/operation-outcome');
const { CodeSystemFactoryProvider, CodeSystemProvider } = require('../cs/cs-api');
const { BaseCSServices } = require('../cs/cs-base');
const { Language } = require('../../library/i18n/languages');
const { openStore, KIND } = require('./store');
const { Engine } = require('./engine/engine');
const { Compiler, FilterError } = require('./engine/compile');
const { dialectFor, LOINC } = require('./dialects');
const { DesignationUse } = require('../library/designations');
const { VersionUtilities } = require('../../library/fhir/version-utilities');
const { SupplementLayers } = require('./layers');
const { HIER_CHILD } = require('./orders');
const { RoaringBitmap32 } = require('roaring');
const { sctTextSearchG, sctTextLanguages, rxTextSearchG, loincTextSearchG, genericTextSearchG, rxSearchable, textSearchMode } = require('./text-index');
const { runAsync: runPausing } = require('./engine/evaluate');
const { SupplementTextIndex } = require('../library/supplement-text-index');
const { languageByte, languageCode, languageBytesFor } = require('../sct/languages');

const CHUNK = 500; // rows fetched per statement while iterating a filter set
const PAGE_ROWS = 2000; // a processSelection page's rows read per statement, with a pause between

/** a concept handle: id (concept_id), code; row/designations filled lazily or by a page batch */
class V2Concept {
  constructor(id, code, row = null) {
    this.id = id;
    this.code = code;
    this.row = row;
    this.desigs = null;
    this.peers = null; // the chunk whose designations are read together (_loadChunk)
    this.status = undefined; // LOINC STATUS, when read with the row (undefined = not read)
  }
}

/** a filter set: a bitmap (or a page of ids) iterated with batched row fetches */
class V2FilterSet {
  constructor(bm, opts = {}) {
    this.bm = bm;               // RoaringBitmap32 or null (membership by probing `node`)
    this.node = opts.node || null;
    this.ids = opts.ids || null; // explicit page (processSelection)
    this.total = opts.total;
    this.pos = -1;
    this.buf = [];
    this.bufStart = 0;
    this.current = null;
    this.expressionsFalse = !!opts.expressionsFalse;
  }
  get size() { return this.ids ? this.ids.length : (this.bm ? this.bm.size : 0); }
}

class V2Prep {
  constructor(iterate, languages = null) {
    this.forIterate = iterate;
    this.languages = languages; // what the request asked for (a text filter searches one language)
    this.filters = [];
    this.nodes = [];
    this.specs = []; // the filters as given (prop, op, value), for providers that hand some requests on
    this.expressionsFalse = false;
  }
}

class SqliteV2Provider extends BaseCSServices {
  /**
   * @param {OperationContext} opContext
   * @param {CodeSystem[]} supplements
   * @param {SqliteV2Factory} factory
   */
  constructor(opContext, supplements, factory) {
    super(opContext, supplements);
    this.f = factory;
    this.store = factory.store;
    this.engine = factory.engine;
    this.dialect = factory.dialect;
    this.searchMode = factory.searchMode;
    this.concepts = new Map(); // id -> V2Concept handle, for this request (the provider is per request)
    this.byCode = new Map(); // normalised code -> V2Concept (or null: not in this file) located by this request
    this.layers = factory.layers.forSupplements(supplements || []);
    // the request's trace (OperationContext.tracer: a tracer a request may carry), or null: store
    // reads count into it
    this._trace = opContext.tracer || null;
  }

  // ---- metadata ---------------------------------------------------------------------------

  system() { return this.store.system; }
  version() { return this.store.version; }
  name() { return this.f.name(); }
  description() { return this.f.description(); }
  lookupName(langs) { return this.f.lookupName(langs); }
  defLang() { return this.f.defLang(); }
  totalCount() { return this.f.totalCount(); }
  /**
   * expand.js asks this for count=0 of a whole code system: the codes iteratorAll walks (for RxNorm,
   * the live ones - not the archived), but the inactive ones when excludeInactive, as main's
   * providers count them (A9)
   */
  async countAllCodes(excludeInactive) {
    if (!excludeInactive) return this.totalCount();
    const walked = this.store.domain(this._stats()) || this.store.all();
    return walked.andCardinality(this.store.active());
  }
  hasParents() { return !!this.store.hierarchy; }
  isNotClosed() { return !!this.store.notClosed; }
  contentMode() { return this.store.cs.content || 'complete'; }
  versionAlgorithm() { return this.f.versionAlgorithm(); }
  /**
   * Whether a requested version (criteria) matches the file's: by the file's versionAlgorithm
   * (FHIRsmith versionMatchesByAlgorithm); a file that states none matches exactly (no guess from
   * the version string)
   */
  versionMatches(criteria, version = this.version()) {
    const algorithm = this.versionAlgorithm();
    if (algorithm == null) return criteria === version;
    return VersionUtilities.versionMatchesByAlgorithm(criteria, version, algorithm);
  }
  isCaseSensitive() { return this.store.caseSensitive; }
  /** the most codes of this system an expansion lists or walks (behaviour.expansionLimit; 0: no limit) */
  expandLimitation() { return this.store.behaviour.expansionLimit; }
  /** the properties every expansion row reports (catalog report 'always') */
  mandatoryExpansionProperties() { return [...this.store.catalog.values()].filter((d) => d.report === 'always').map((d) => d.code); }

  /**
   * Whether a lookup (or an expansion's properties) reports a catalog property (report: 'never' not
   * at all, 'named' only when the request names it or asks for *, not by default; else as the
   * request's list says; dflt: whether an empty list reports it)
   */
  _reports(code, props, dflt = true) {
    const d = this.store.catalog.get(code);
    return d ? this._reportsDef(d, props, dflt) : this._hasProp(props, code, dflt);
  }

  /** the name a catalog property is reported under (property.reported_as, else its code) */
  _reportedName(d) { return d.reportedAs || d.code; }

  /**
   * Whether a request's property list reports a catalog property: by its report value, asked for
   * by its reported name or a name in also_asked_as, or by *
   */
  _reportsDef(d, props, dflt = true) {
    if (d.report === 'never') return false;
    const byDefault = d.report === 'named' ? false : dflt;
    if (!props || props.length === 0) return byDefault;
    const names = [this._reportedName(d), ...d.alsoAskedAs].map((n) => n.toLowerCase());
    return props.some((p) => p === '*' || names.includes(String(p).toLowerCase()));
  }

  /**
   * a property's value as reported: a boolean where the catalog says (true_value), else the value in
   * the form and with the parts property.presentation names (none: a code with its description, or
   * a string)
   */
  _addReported(params, d, value, display) {
    const pr = d.presentation;
    if (pr && d.trueValue == null) {
      const form = pr.value || ((d.kind === 'concept' || d.shape === 'link' || d.shape === 'both') ? 'code' : 'string');
      const v = form === 'display' ? { valueString: display || String(value) } : form === 'string' ? { valueString: String(value) }
        : form === 'coding' ? { valueCoding: { system: this.system(), code: String(value), ...(display ? { display } : {}) } } : { valueCode: String(value) };
      const parts = [{ name: 'code', valueCode: this._reportedName(d) }, { name: 'value', ...v }];
      for (const p of pr.parts || []) {
        if (p === 'description' && display) parts.push({ name: 'description', valueString: display });
        else if (p === 'code-display') parts.push({ name: 'code-display', valueString: d.display || d.code });
        else if (p === 'partCode') parts.push({ name: 'partCode', valueCode: String(value) });
      }
      params.push({ name: 'property', part: parts });
      return;
    }
    if (d.trueValue != null) {
      params.push({ name: 'property', part: [{ name: 'code', valueCode: this._reportedName(d) }, { name: 'value', valueBoolean: String(value) === d.trueValue }] });
    } else if (d.kind === 'concept' || d.shape === 'link' || d.shape === 'both') {
      this._addCodeProperty(params, 'property', this._reportedName(d), value, null, display);
    } else {
      this._addStringProperty(params, 'property', this._reportedName(d), String(value));
    }
  }
  sourcePackage() { return null; }

  /**
   * cs-api _supplementSearchCodes (main since #398): the codes a supplement in use gives a name in
   * the search language that has every word of the filter, but those whose matching names only
   * repeat the code's own display (_rootDisplay); `sources` gets the supplement each came from (for
   * used-supplement), each searched with main's SupplementTextIndex
   */
  async _supplementSearchCodes(filter, searchLang, sources = null) {
    const codes = new Set();
    for (const s of this.supplements || []) {
      const matches = await SupplementTextIndex.of(s, this.defLang()).searchTexts(filter, searchLang);
      // the codes' own displays, read together (a language pack's copies of the English names
      // can match thousands of codes)
      const roots = this._rootDisplays([...matches.keys()].filter((c) => !codes.has(c)));
      for (const [code, texts] of matches) {
        if (codes.has(code)) continue;
        const root = roots.get(code);
        if (root && texts.every((t) => CodeSystemProvider.sameText(t, root))) continue;
        codes.add(code);
        if (sources) sources.set(code, s.vurl);
      }
    }
    return codes;
  }

  /** _rootDisplay of many codes: Map code -> display (those with one) */
  _rootDisplays(codes) {
    const out = new Map();
    if (!codes.length) return out;
    const norm = codes.map((c) => this.normaliseCode(c));
    const ids = this.store.resolveCodes(norm, this._stats());
    const rows = this.store.conceptRows([...new Set(ids.values())], this._stats());
    codes.forEach((c, i) => {
      const id = ids.get(norm[i]);
      const row = id != null ? rows.get(id) : null;
      if (row && row.display) out.set(c, row.display);
    });
    return out;
  }

  /** the code's own display in the file (cs-api _rootDisplay: concept.display) */
  async _rootDisplay(code) {
    const id = this.store.idOf(this.normaliseCode(code), this._stats());
    if (id == null) return null;
    const row = this.store.conceptRows([id], this._stats()).get(id);
    return (row && row.display) || null;
  }

  hasAnyDisplays(languages) {
    const langs = this._ensureLanguages(languages);
    if (this._hasAnySupplementDisplays(langs)) return true;
    for (const requested of langs.languages) {
      for (const l of this.f.languages()) {
        if (new Language(l).matchesForDisplay(requested)) return true;
      }
    }
    return super.hasAnyDisplays(langs);
  }

  // ---- concepts ---------------------------------------------------------------------------

  _concept(id, row) {
    let c = this.concepts.get(id);
    if (!c) {
      c = new V2Concept(id, row ? row.code : null, row || null);
      this.concepts.set(id, c);
    } else if (row && !c.row) {
      c.row = row;
      c.code = row.code;
    }
    return c;
  }

  /** make sure the page's rows (and designations) are loaded, in one statement per table */
  _loadRows(concepts, withDesignations = true) {
    const need = concepts.filter((c) => !c.row).map((c) => c.id);
    const st = this._stats();
    if (need.length) {
      const rows = this.store.conceptRows(need, st);
      for (const c of concepts) if (!c.row) { c.row = rows.get(c.id); c.code = c.row ? c.row.code : c.code; }
    }
    // the status literal (catalog role 'status') with the rows: getStatus() is asked for every code of an expansion
    const sp = this.store.statusProp;
    if (sp) {
      const ns = concepts.filter((c) => c.status === undefined && c.row).map((c) => c.id);
      if (ns.length) {
        const vals = this.store.literalValues(ns, sp.id, st);
        for (const c of concepts) if (c.status === undefined && c.row) c.status = vals.has(c.id) ? vals.get(c.id) : null;
      }
    }
    if (withDesignations) {
      const nd = concepts.filter((c) => !c.desigs).map((c) => c.id);
      if (nd.length) {
        // the items of a use reported as a property (item_use.reported_as) are not designations: not read here
        const skip = this._relatedUse();
        const d = this.store.designationRows(nd, st, skip != null ? { skipUse: skip } : {});
        for (const c of concepts) if (!c.desigs) { c.desigs = d.get(c.id) || []; if (skip != null) c.desigsNoRelated = true; }
      }
    }
  }

  /**
   * An iterated chunk's rows now, its designations when one of them first needs them (_needDesigs),
   * in one statement for the chunk's others still without them. An import expanded for its codes
   * only (expand.js deferDetails) never reads most of its designations: an imported SNOMED CT
   * value set of 100,000s of codes held them all in this request's working set until it ended.
   */
  _loadChunk(concepts) {
    this._loadRows(concepts, false);
    const peers = concepts.filter((c) => !c.desigs && !c.displayOnly);
    for (const c of peers) c.peers = peers;
  }

  /** a concept's designations, read with its chunk's (see _loadChunk) */
  _needDesigs(c) {
    if (c.desigs) return;
    const peers = c.peers;
    if (!peers) {
      this._loadRows([c], true);
      return;
    }
    this._loadRows(peers.filter((p) => !p.desigs), true);
    for (const p of peers) p.peers = null;
  }

  _stats() { return this._trace ? this._trace.stats : null; }

  /**
   * The request's cooperative yield for engine evaluations (opContext.checkAndYield: it gives the
   * event loop a turn after each 10 ms of compute, and stops at the request's deadline or when the
   * client has gone, as the built-in providers' loops do), or null outside a request
   */
  _pause() {
    const oc = this.opContext;
    if (!oc || typeof oc.checkAndYield !== 'function') return null;
    return () => oc.checkAndYield('sqlite-v2');
  }

  /** the use_id of the item use reported as a property (item_use.reported_as), which designation reads leave out, or null */
  _relatedUse() {
    return this.store.reportedUse ? this.store.reportedUse.id : null;
  }

  /**
   * The active items of the use reported as a property (item_use.reported_as), as values of that
   * property (with their language), when the request lists it (by default, by name or *)
   */
  _reportedUseProperty(c, props, params) {
    const r = this.store.reportedUse;
    if (!r || !this._hasProp(props, r.name, true)) return;
    this._needDesigs(c);
    const rows = c.desigsNoRelated ? (this.store.designationRows([c.id], this._stats(), { onlyUse: r.id }).get(c.id) || []) : c.desigs;
    for (const d of rows) if (d.active && d.use && d.use.reportedAs) this._addStringProperty(params, 'property', r.name, d.term, d.language);
  }

  async _ensure(context) {
    if (context == null) return null;
    if (context instanceof V2Concept) {
      if (!context.row) this._loadRows([context], false);
      return context;
    }
    if (typeof context === 'string') {
      const r = await this.locate(context);
      if (!r.context) throw new Error(r.message || `Unknown code ${context}`);
      return r.context;
    }
    throw new Error('Invalid context for ' + this.name());
  }

  async locate(code, prefetched = null) {
    if (!this._trace) return this._locate(code, prefetched);
    return this._trace.spanAsync('locate code', 'sql', this.system(), () => this._locate(code, prefetched));
  }

  async _locate(code, prefetched = null) {
    if (code == null || code === '') return { context: null, message: 'Empty code' };
    const n = this.normaliseCode(code);
    // a prefetchCodes handle read from this file answers for the codes it holds, without a
    // statement: this provider's, or, in a $batch-validate-code, the batch's (cs-api.md, Batches)
    const ids = prefetched && prefetched.store === this.store && prefetched.ids ? prefetched.ids : null;
    let c;
    if (ids && ids.has(n)) {
      const id = ids.get(n);
      c = id == null ? null : this._fromHandle(prefetched, id);
    } else {
      // a code this request already located is not looked up again; otherwise the code and its
      // row in one statement
      c = this.byCode.get(n);
      if (c === undefined) {
        const row = this.store.rowForCode(n, this._stats());
        c = row ? this._concept(row.concept_id, row) : (this.store.hasCodeIdentifiers ? this._locateIdentifier(n) : null);
        this.byCode.set(n, c);
      }
    }
    // behaviour.locateMessage: the reason for a code the system does not have
    if (!c) return { context: null, message: this.store.behaviour.locateMessage ? this.store.behaviour.locateMessage.split('{code}').join(String(code)) : undefined };
    if (!c.row) this._loadRows([c], false);
    return { context: c, message: null };
  }

  normaliseCode(code) { return String(code); }

  /**
   * A code that is no concept code but an identifier the file accepts as a code (identifier
   * resolves > 0; a concept code always wins): 1, an alias, is answered with the concept's own
   * code; 2, a code in its own right, as written (the concept's row and designations otherwise).
   */
  _locateIdentifier(n) {
    const hit = this.store.identifierAsCode(n, this._stats());
    if (!hit) return null;
    const c = this._concept(hit.concept_id, hit);
    if (hit.resolves !== 2) return c;
    const own = new V2Concept(c.id, n, { ...hit, code: n });
    return own;
  }

  /** a listed code that locate() finds as written, so processSelection can resolve it by code */
  _plainListedCode(code) { return typeof code === 'string' && code !== '' && this.normaliseCode(code) === code; }

  /**
   * This provider's concept for an id a prefetchCodes handle holds. The handle may be another
   * provider's of this file (a $batch-validate-code's, read before its entries ran): what it read
   * is taken into this provider's working set.
   */
  _fromHandle(handle, id) {
    const got = handle.concepts && handle.concepts.get(id);
    const c = this._concept(id, got ? got.row : null);
    if (got && got !== c) {
      if (!c.desigs && got.desigs) { c.desigs = got.desigs; c.desigsNoRelated = got.desigsNoRelated; }
      if (!c.desigs && got.displayOnly) c.displayOnly = true;
      if (c.status === undefined) c.status = got.status;
    }
    return c;
  }

  /**
   * cs-api: the worker is about to locate these listed codes one by one. Resolve them and read
   * their rows in one statement (and designations, and LOINC STATUS, in one more each), and return the handle the worker passes
   * back to locate(): { store, ids, concepts }, ids a map of normalised code -> id (or null),
   * concepts what was read, by id. Nothing about the list is kept on the provider; two lists in
   * progress have two handles. The handle holds what it read, and is told by its file (store), so
   * another provider of the file can use it: a $batch-validate-code reads its codes once, before
   * its entries run, and each entry has its own provider (cs-api.md, Batches). (The concepts read
   * are in this request's working set, this.concepts, as any concept the request reads.)
   * hints.displayOnly: the response shows each code's display only (expand.js, the rule
   * processSelection applies itself), so the designation rows aren't read; designations()
   * reports the display.
   */
  async prefetchCodes(codes, withDesignations = true, hints = {}) {
    const norm = [];
    for (const c of codes || []) {
      if (c == null || c === '') continue;
      norm.push(this.normaliseCode(c));
    }
    if (!norm.length) return null;
    const ids = new Map();
    const read = new Map();
    const run = () => {
      const concepts = [];
      // codes and their rows in one statement
      const uniq = [...new Set(norm)];
      const rows = this.store.rowsForCodes(uniq, this._stats());
      for (const n of uniq) {
        const r = rows.get(n);
        ids.set(n, r ? r.concept_id : null);
        if (r) concepts.push(this._concept(r.concept_id, r));
      }
      for (const c of concepts) read.set(c.id, c);
      const displayOnly = !!(hints && hints.displayOnly);
      if (displayOnly) for (const c of concepts) if (!c.desigs) c.displayOnly = true;
      this._loadRows(concepts, withDesignations && !displayOnly);
    };
    if (this._trace) this._trace.span('prefetch enumerated codes (' + norm.length + ')', 'rows', this.system(), run);
    else run();
    return { store: this.store, ids, concepts: read };
  }

  async code(context) {
    const c = await this._ensure(context);
    return c ? c.code : null;
  }

  async display(context) {
    const c = await this._ensure(context);
    if (!c) return null;
    const s = this._displayFromSupplements(c.code);
    if (s) return s;
    const displayLangs = this.displayLanguages();
    if (this.dialect.name === 'loinc' && displayLangs && !displayLangs.isEnglishOrNothing()) {
      this._needDesigs(c);
      const types = ['LONG_COMMON_NAME', 'SHORTNAME', 'DisplayName'];
      const cands = [{ language: 'en-US', term: c.row.display }]
        .concat(c.desigs.filter((d) => d.use && types.includes(d.use.code)).sort((a, b) => types.indexOf(a.use.code) - types.indexOf(b.use.code)));
      const langs = displayLangs.languages || [];
      for (const exact of [true, false]) {
        for (const l of langs) for (const d of cands) if (l.matches(d.language, exact)) return d.term;
      }
    }
    return (c.row && c.row.display) || '';
  }

  async definition(context) {
    // behaviour.lookupDefinition: whether text definitions are reported
    if (!this.store.behaviour.lookupDefinition) return null;
    const c = await this._ensure(context);
    return c && c.row ? c.row.definition || null : null;
  }

  async isAbstract() { return false; }

  async isInactive(context) {
    const c = await this._ensure(context);
    return c ? !c.row.active : false;
  }

  /** deprecated: its status (the role 'status' literal) is one behaviour.deprecatedStatus lists */
  async isDeprecated(context) {
    const list = this.store.behaviour.deprecatedStatus;
    if (!list.length || !this.store.statusProp) return false;
    const s = await this.getStatus(context);
    return s != null && list.includes(s);
  }

  async getStatus(context) {
    const c = await this._ensure(context);
    if (!c) return null;
    // the concept's status literal, where the catalog has one (role 'status')
    const p = this.store.statusProp;
    if (p) {
      if (c.status !== undefined) return c.status;
      const v = this.store.literalValues([c.id], p.id, this._stats()).get(c.id);
      return v === undefined ? null : v;
    }
    return c.row.active ? 'active' : 'inactive';
  }

  async parent() { return null; }

  /** a designation whose use's text is accepted as a display (item_use.role 'name') */
  isDisplay(d) {
    return this.store.useRoleOf(d.use) === 'name';
  }

  async designations(context, displays, significantOnly) {
    // one step only when it reads rows (an expansion page has them already)
    const c = context instanceof V2Concept ? context : null;
    if (!this._trace || (c && (c.desigs || c.displayOnly))) return this._designations(context, displays, significantOnly);
    return this._trace.spanAsync('designations', 'rows', this.system(), () => this._designations(context, displays, significantOnly));
  }

  async _designations(context, displays) {
    const c = await this._ensure(context);
    if (!c) return;
    if (!c.desigs && c.displayOnly) {
      // a page whose response shows displays only (see processSelection)
      this._displayOnly(c, displays);
      return;
    }
    this._needDesigs(c);
    // the file's facts (README.md "Behaviour settings"): whether the display is listed as the first
    // designation (displayDesignation), how inactive items are listed (inactiveDesignations), whether
    // a designation with no use equal to the display is the display (plainDesignationIsDisplay);
    // designations in item rank, then item order
    const b = this.store.behaviour;
    const display = (c.row.display || '').trim();
    if (b.displayDesignation !== 'none') displays.addDesignation(true, 'active', this._displayLanguage(), null, display);
    let skipped = b.displayDesignation !== 'first';
    const rows = [...c.desigs].sort((x, y) => ((x.rank ?? Infinity) - (y.rank ?? Infinity)) || (x.id - y.id));
    for (const d of rows) {
      if (d.use && d.use.reportedAs) continue;
      if (!d.active && b.inactiveDesignations === 'omit') continue;
      const term = d.term.trim();
      if (!skipped && term === display) { skipped = true; continue; }
      if (b.plainDesignationIsDisplay && !d.use && term === display) continue;
      const status = d.active || b.inactiveDesignations === 'plain' ? 'active' : 'inactive';
      displays.addDesignation(false, status, d.language, this._useOf(d), term);
    }
    this._listSupplementDesignations(c.code, displays);
  }

  /**
   * A designation's use as it is reported (map: the stored use -> the reported one): none where
   * the file says so (behaviour.designationUses 'drop'); for a preferred item with no use,
   * preferredForLanguage where the file says so (behaviour.preferredForLanguage)
   */
  _useOf(d, map = (u) => ({ system: u.system, code: u.code, display: u.display })) {
    const b = this.store.behaviour;
    if (b.designationUses === 'drop') return null;
    if (d.use) return map(d.use);
    return b.preferredForLanguage && d.preferred ? { ...DesignationUse.DISPLAY } : null;
  }

  /** the language of the stored display (behaviour.displayLanguage, else code_system.default_language, else en) */
  _displayLanguage() {
    return this.store.behaviour.displayLanguage || this.store.defaultLanguage || this.defLang();
  }

  /** the display as the one designation, plus supplement designations */
  _displayOnly(c, displays) {
    const d = ((c.row && c.row.display) || '').trim();
    if (d) displays.addDesignation(true, 'active', this._displayLanguage(), null, d);
    this._listSupplementDesignations(c.code, displays);
  }



  // ---- iteration --------------------------------------------------------------------------

  async iterator(context) {
    let ids;
    if (context == null) {
      // the usual path's whole-system walk (expand.js includeCodeAndDescendants): rows are then
      // read in batches by nextContext and counted in the include's span
      if (this._trace) this._trace.annotate({ walk: 'whole system from roots (expand.js usual path)' });
      ids = this._roots();
    } else {
      const c = await this._ensure(context);
      if (!this.store.hierarchy) return { ids: [], pos: 0, total: 0 };
      ids = this.store.getSet(KIND.prop, this.store.hierarchy.id, c.id, this._stats()).toArray();
    }
    return { ids, pos: 0, total: context == null ? this.totalCount() : ids.length };
  }

  _roots() {
    if (this.dialect.name === 'loinc') return this.store.all().toArray();
    // a system with a domain (behaviour.domain): its concepts, in the stored order (cs-rxnorm.js
    // iterator(null): ORDER BY RXCUI)
    const dom = this.store.domain(this._stats());
    if (dom) return this.engine._order ? this.engine._ordered(dom) : dom.toArray();
    // concepts without an active parent: the active ones where the file says so (behaviour.wholeActiveOnly)
    const hid = this.store.hierarchy ? this.store.hierarchy.id : -1;
    const hasParent = this.store.getSet(KIND.hasProp, hid, 0);
    const base = this.store.behaviour.wholeActiveOnly ? this.store.active() : this.store.all();
    return RoaringBitmap32.andNot(base, hasParent).toArray();
  }

  async iteratorAll() {
    const ids = (this.store.domain(this._stats()) || this.store.all()).toArray();
    return { ids, pos: 0, total: ids.length };
  }

  async nextContext(iter) {
    if (!iter || iter.pos >= iter.ids.length) return null;
    if (!iter.loaded || iter.pos >= iter.loaded) {
      const batch = iter.ids.slice(iter.pos, iter.pos + CHUNK).map((id) => this._concept(id));
      this._loadChunk(batch);
      iter.loaded = iter.pos + batch.length;
    }
    return this._concept(iter.ids[iter.pos++]);
  }

  // ---- subsumption --------------------------------------------------------------------------

  async subsumesTest(codeA, codeB) {
    if (!this._trace) return this._subsumesTest(codeA, codeB);
    return this._trace.spanAsync('subsumes', 'set', this.system(), () => this._subsumesTest(codeA, codeB));
  }

  async _subsumesTest(codeA, codeB) {
    const a = await this._ensure(codeA);
    const b = await this._ensure(codeB);
    // a file with no hierarchy property: nothing subsumes anything
    if (!this.store.hierarchy) return 'not-subsumed';
    if (a.id === b.id) return 'equivalent';
    const st = this._stats();
    if (this.store.getSet(KIND.descendants, 0, a.id, st).has(b.id)) return 'subsumes';
    if (this.store.getSet(KIND.descendants, 0, b.id, st).has(a.id)) return 'subsumed-by';
    return 'not-subsumed';
  }

  /**
   * The codes a code sits under, for $closure (CodeSystemProvider.ancestorsOf), answered from
   * what subsumesTest reads: a is in ancestorsOf(b) exactly when a's descendant set holds b.
   *
   * The candidates are the upward walk over the hierarchy links (store.ancestorsOf), and each is
   * kept only if its descendant set holds the code, so nothing is listed that subsumesTest would
   * not say subsumes. The walk reaches every such ancestor when the descendant sets are the
   * closure of those links (SNOMED CT: the importer's hierarchy-closure). For LOINC the sets are
   * the explicit PATH_TO_ROOT pairs, and the link graph is a superset of each path (a part's own
   * rows give its parents), so the walk reaches them too; this is checked over every concept of
   * the LOINC files in use (engine-1114b/tools/anc-check.js). A file with more than one
   * hierarchy property gets null: the walk follows one.
   *
   * Only a code in the form code() gives is answered: another spelling (a SNOMED CT id with
   * spaces or a term, an expression) gets null, and $closure asks subsumesTest. RxNorm's
   * subsumesTest is flat (not-subsumed), so a known RxNorm code sits under nothing.
   *
   * @param {string|V2Concept} code
   * @returns {Promise<Set<string>|null>}
   */
  async ancestorsOf(code) {
    const c = typeof code === 'string' ? (await this.locate(code)).context : code;
    if (!(c instanceof V2Concept) || (typeof code === 'string' && c.code !== code)) return null;
    if (!this.store.hierarchy) return new Set();
    const S = this.store;
    if (!S.hierarchy) return new Set();
    if ([...S.props.values()].filter((p) => p.isHierarchy).length > 1) return null;
    const st = this._stats();
    const candidates = S.ancestorsOf(c.id, st).filter((a) => a !== c.id);
    if (!candidates.length) return new Set();
    const sets = S.loadSets(KIND.descendants, 0, candidates, st);
    const kept = candidates.filter((a) => { const d = sets.get(a); return !!d && d.has(c.id); });
    const rows = S.conceptRows(kept, st);
    return new Set(kept.map((a) => rows.get(a)).filter(Boolean).map((r) => r.code));
  }

  async locateIsA(code, parent, disallowParent = false) {
    const r = await this.locate(code);
    if (!r.context) return r;
    const p = await this.locate(parent);
    if (!p.context) return { context: null, message: 'Concept not found' };
    if (r.context.id === p.context.id) return disallowParent ? { context: null, message: 'Concept is not subsumed by parent' } : r;
    return this.store.getSet(KIND.descendants, 0, p.context.id).has(r.context.id) ? r : { context: null, message: 'Concept is not subsumed by parent' };
  }

  // ---- $lookup --------------------------------------------------------------------------------

  async extendLookup(context, props, params) {
    const from = params.length;
    if (!this._trace) await this._extendLookup(context, props, params);
    else await this._trace.spanAsync('lookup properties', 'rows', this.system(), () => this._extendLookup(context, props, params));
    sortLookupProperties(params, from, this.store.behaviour.lookupOrder);
  }

  async _extendLookup(context, props, params) {
    const c = await this._ensure(context);
    if (!c) return;
    if (this.dialect.name === 'loinc') this._loincLookup(c, props, params);
    else if (this.dialect.name === 'rxnorm') this._rxnormLookup(c, props, params);
    else this._genericLookup(c, props, params);
    // behaviour.lookupCopyright: the code system's copyright notice as a property
    if (this.store.copyright != null) this._addStringProperty(params, 'property', 'copyright', this.store.copyright);
  }

  _targetDisplays(ids) {
    return this.store.conceptRows(ids, this._stats());
  }

  _loincLookup(c, props, params) {
    // order as main emits it since #385 (cs-loinc.js extendLookup's fixed groups): relationships
    // (CLASS, the axes, the rest), the other properties, STATUS, RELATEDNAMES2, then the mappings
    const S = this.store;
    const st = this._stats();
    const AXES = ['CLASS', 'COMPONENT', 'PROPERTY', 'TIME_ASPCT', 'SYSTEM', 'SCALE_TYP', 'METHOD_TYP'];
    // (an answer list's answers-for links come after its answers: upstream's rows are in import order,
    // AnswerList.csv before LoincAnswerListLink.csv)
    const pos = (code) => { const i = AXES.indexOf(code); return i >= 0 ? i : code === 'parent' || code === 'child' ? 100 : code === 'answers-for' ? 60 : 50; };
    const links = S.linksFrom([c.id], null, true, st);
    // the catalog's inverse names (child, AnswerList): the concepts whose reversed property points here
    for (const inv of S.inverses()) {
      for (const p of inv.reverses) {
        for (const id of S.getSet(KIND.prop, p.id, c.id, st).toArray()) links.push({ t: id, name: inv.code });
      }
    }
    const rows = this._targetDisplays(links.map((l) => l.t));
    const named = links.map((l) => ({ ...l, code: l.name || (S.propsById.get(l.p) || {}).code })).filter((l) => l.code && rows.get(l.t));
    const seq = new Map((S.sequenceOf(c.id) || []).map((id, i) => [id, i]));
    // answers-for: LoincAnswerListLink.csv's order, by term code as text
    // the other relationships (document and radiology axes, ...): the part links file's order, by part code as text
    const textOrder = (a, b) => (rows.get(a.t).code < rows.get(b.t).code ? -1 : rows.get(a.t).code > rows.get(b.t).code ? 1 : 0);
    const byCode = (a, b) => ((a.code === 'answers-for' && b.code === 'answers-for') || (pos(a.code) === 50 && pos(b.code) === 50 && !seq.has(a.t) && !seq.has(b.t)) ? textOrder(a, b) : 0);
    // parent and child: the built-in importer's Relationships rows' order (hierarchy-file order, a
    // part's second parent among its children), when the file has it (orders.js)
    const hier = S.hierarchyOrderOf(c.id);
    let hierRank = null;
    if (hier && hier.length) {
      hierRank = new Map();
      for (let i = 0; i < hier.length; i++) hierRank.set(hier[i], i);
    }
    const hierOf = (l) => {
      if (!hierRank || pos(l.code) !== 100) return 0;
      const r = hierRank.get(((l.code === 'child' ? HIER_CHILD : 0) | l.t) >>> 0);
      return r === undefined ? hier.length : r;
    };
    named.sort((a, b) => (pos(a.code) - pos(b.code)) || (hierOf(a) - hierOf(b)) || ((seq.get(a.t) ?? 0) - (seq.get(b.t) ?? 0)) || byCode(a, b));
    for (const l of named) {
      if (!this._reports(l.code, props, true)) continue;
      const t = rows.get(l.t);
      if (l.code === 'CLASS') {
        const pr = this._addStringProperty(params, 'property', 'CLASS', t.display || t.code);
        pr.part.push({ name: 'partCode', valueCode: t.code });
      } else {
        // the target's display as the description, as main gives it (cs-loinc.js: Codes.Description)
        this._addCodeProperty(params, 'property', l.code, t.code, null, t.display || null);
      }
    }
    const lits = S.literalsOf([c.id], true, st).map((r) => ({ ...r, code: (S.propsById.get(r.p) || {}).code, role: (S.propsById.get(r.p) || {}).role })).filter((r) => r.code);
    for (const r of lits) {
      if (r.role === 'status' || !this._reports(r.code, props, true)) continue;
      if (r.code === 'CLASSTYPE') {
        const map = S.valueLabels(S.props.get('CLASSTYPE')) || {};
        const pr = this._addStringProperty(params, 'property', 'CLASSTYPE', String(r.v));
        if (map[r.v]) pr.part.push({ name: 'description', valueString: map[r.v] });
      } else {
        this._addStringProperty(params, 'property', r.code, String(r.v));
      }
    }
    // the status literal (role 'status') after the other properties
    for (const r of lits) if (r.role === 'status' && this._reports(r.code, props, true)) this._addStringProperty(params, 'property', r.code, String(r.v));
    this._needDesigs(c);
    this._reportedUseProperty(c, props, params);
    this._mapProperties(c, props, params);
  }

  /** a concept's mappings of the file's implicit maps (behaviour.implicitMaps), as properties named by each map's key */
  _mapProperties(c, props, params) {
    const maps = implicitMaps(this.store);
    if (!maps.length) return;
    for (const m of this.store.externalMaps(c.id)) {
      const im = maps.find((x) => x.system === m.system);
      const key = im ? im.key : null;
      if (!key || !this._hasProp(props, key, true)) continue;
      // main's key order: system, version, code, display
      const coding = { system: m.system };
      if (m.version) coding.version = m.version;
      coding.code = m.code;
      if (m.display) coding.display = m.display;
      params.push({ name: 'property', part: [{ name: 'code', valueCode: key }, { name: 'value', valueCoding: coding },
        { name: 'subproperty', part: [{ name: 'code', valueCode: 'equivalence' }, { name: 'value', valueCode: m.equivalence }] }] });
    }
  }

  /**
   * RxNorm properties as cs-rxnorm.js gives them: TTY, STY and SAB (by default), each sorted by
   * value; then, only when properties are named (property=* or by name, never by default), the
   * RxNorm relationships by RELA (REL where there is none), then the related RXCUI as text,
   * each name and RXCUI once, with no description. SUPPRESS is not reported (the built-in
   * provider has no such property).
   */
  _rxnormLookup(c, props, params) {
    const S = this.store;
    const st = this._stats();
    // which properties are reported is catalog data (property.report: SUPPRESS and the `@` storage
    // codes 'never', the relationships 'named')
    const hidden = (code) => (S.catalog.get(code) || {}).report === 'never';
    const lits = new Map();
    for (const r of S.literalsOf([c.id], true, st)) {
      const p = S.propsById.get(r.p);
      if (p && !hidden(p.code)) (lits.get(p.code) || lits.set(p.code, new Set()).get(p.code)).add(String(r.v));
    }
    const asText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    // cs-rxnorm.js's order: TTY, STY, SAB, then any other
    const ORDER = ['TTY', 'STY', 'SAB'];
    const pos = (n) => { const i = ORDER.indexOf(n); return i < 0 ? ORDER.length : i; };
    for (const name of [...lits.keys()].sort((a, b) => pos(a) - pos(b) || asText(a, b))) {
      if (!this._reports(name, props, true)) continue;
      for (const v of [...lits.get(name)].sort(asText)) this._addCodeProperty(params, 'property', name, v);
    }
    const links = S.linksFrom([c.id], null, true, st).filter((l) => { const p = S.propsById.get(l.p); return p && !hidden(p.code); });
    const rows = this._targetDisplays(links.map((l) => l.t));
    // cs-rxnorm.js: ORDER BY RELA, REL, RXCUI1 - a REL-only name (upper case: RB, RN, ...) has a null RELA, which sorts first
    const relOnly = (n) => /^[A-Z]+$/.test(n);
    const named = [];
    const seen = new Set();
    for (const l of links) {
      const name = S.propsById.get(l.p).code;
      const t = rows.get(l.t);
      if (!t || seen.has(name + '|' + t.code) || !this._reports(name, props, true)) continue;
      seen.add(name + '|' + t.code);
      named.push({ name, code: t.code });
    }
    named.sort((a, b) => (relOnly(b.name) - relOnly(a.name)) || asText(relOnly(a.name) ? '' : a.name, relOnly(b.name) ? '' : b.name)
      || asText(a.name, b.name) || asText(a.code, b.code));
    for (const n of named) this._addCodeProperty(params, 'property', n.name, n.code);
  }

  /**
   * The properties this system reports ({code, uri, type}), for expansion.property: the file's
   * property definitions plus the ones the lookup builds (parent, child, ...). FHIR's standard
   * concept-property URIs where they exist.
   *
   * None for SNOMED CT, LOINC and RxNorm, as main (cs-snomed.js, cs-loinc.js and cs-rxnorm.js
   * declare none), so expansion.property carries their codes without a uri. The HL7 tester sorts
   * expansion.property by uri (absent first), then code, so a uri here would put the definitions
   * in a different order from the expected responses, which have none.
   */
  propertyDefinitions() { return this.f.propDefs; }

  /**
   * Properties of a concept for an expansion (ValueSet contains.property): the same values
   * $lookup reports, read only when the request asks for properties: expand.js passes the names
   * (none = nothing is read).
   */
  async properties(context, names) {
    // the names expand.js asks for (#335: the requested ones and the mandatory ones; none means
    // none), else those processSelection noted
    const wanted = names !== undefined
      ? ((names || []).filter((p) => p !== 'definition').length ? names.filter((p) => p !== 'definition') : null)
      : this._propertiesWanted;
    if (!wanted) return [];
    const c = await this._ensure(context);
    if (!c) return [];
    const params = [];
    await this._extendLookup(c, wanted, params);
    const out = [];
    for (const p of params) {
      const code = p.part.find((x) => x.name === 'code');
      const value = p.part.find((x) => x.name === 'value');
      if (!code || !value) continue;
      const vk = Object.keys(value).find((k) => k.startsWith('value'));
      out.push({ code: code.valueCode, [vk]: value[vk] });
    }
    return out;
  }

  async getTranslations(map, coding, target) {
    const lm = map && map.jsonObj && map.jsonObj.loincMap;
    if (!lm) return [];
    const targetSystem = target ? target.split('|')[0] : null;
    const S = this.store;
    const out = [];
    if (coding.system === this.system() && (!targetSystem || targetSystem === lm.system)) {
      const id = S.idOf(coding.code);
      if (id == null) return [];
      for (const r of S.externalMaps(id, lm.system)) {
        const t = { map: map.vurl, system: lm.system, code: r.code, relationship: mapRelationship(r.equivalence, true) };
        if (r.version) t.version = r.version;
        if (r.display) t.display = r.display;
        out.push(t);
      }
    } else if (coding.system === lm.system && (!targetSystem || targetSystem === this.system())) {
      for (const r of S.mapsTo(lm.system, coding.code)) {
        out.push({ map: map.vurl, system: this.system(), version: this.version(), code: r.code, display: r.display, relationship: mapRelationship(r.equivalence, false) });
      }
    }
    return out;
  }

  _genericLookup(c, props, params) {
    const S = this.store;
    const links = S.linksFrom([c.id], null, true, this._stats());
    const rows = this._targetDisplays(links.map((l) => l.t));
    sortLinks(links, S.linkOrder, (id) => (rows.get(id) || {}).code);
    for (const l of links) {
      const p = S.propsById.get(l.p);
      const t = rows.get(l.t);
      if (!p || !t || !this._reportsDef(p, props, true)) continue;
      // (a hierarchy without a reported name is reported as FHIR's parent)
      if (p.isHierarchy && !p.reportedAs) this._addCodeProperty(params, 'property', 'parent', t.code, null, t.display);
      else this._addReported(params, p, t.code, t.display);
    }
    for (const r of S.literalsOf([c.id], true, this._stats())) {
      const p = S.propsById.get(r.p);
      if (p && this._reportsDef(p, props, true)) this._addReported(params, p, r.v);
    }
    this._reportedUseProperty(c, props, params);
    this._mapProperties(c, props, params);
    this._designationCodes(c, props, params);
  }

  /**
   * behaviour.lookupDesignationCode (a property of items): $lookup lists each designation that has
   * a literal of that property again, as a designation whose code is the literal's value (with its
   * text and language), when the request lists designations (by default, or 'designation' named)
   */
  _designationCodes(c, props, params) {
    const S = this.store;
    const code = S.behaviour.lookupDesignationCode;
    const p = code != null ? S.catalog.get(code) : null;
    if (!p || !this._hasProp(props, 'designation', true)) return;
    const st = this._stats();
    const items = S.designationRows([c.id], st).get(c.id) || [];
    const value = new Map();
    for (const r of S.literalsOf(items.map((d) => d.id), true, st)) if (r.p === p.id && !value.has(r.c)) value.set(r.c, String(r.v));
    for (const d of items) {
      if (!value.has(d.id)) continue;
      params.push({ name: 'designation', part: [{ name: 'code', valueCode: value.get(d.id) }, { name: 'value', valueString: d.term },
        { name: 'language', valueCode: d.language || this.defLang() }] });
    }
  }

  // ---- filters --------------------------------------------------------------------------------

  /**
   * fn() (a compile), again after evaluating what it needs evaluated first: ECL that only main's
   * (async) evaluator answers (sct-main-ecl.js NeedsMainEcl)
   */
  async _compiled(fn) {
    for (let tries = 0; ; tries++) {
      try {
        return fn();
      } catch (e) {
        if (!e || !e.needsMainEcl || tries >= 16) throw e;
        await e.resolve();
      }
    }
  }

  _compiler(stats) {
    const provider = this;
    let lang;
    // lang: the language of a display regex (dialects.js), chosen when one asks for it, so that
    // another filter or ECL does not list the file's languages (sctTextLanguages)
    const term = { store: this.store, dialect: this.dialect, layers: this.layers,
      get lang() { return lang === undefined ? (lang = provider._regexLanguage()) : lang; } };
    return new Compiler(term, { stats: stats || this._stats() });
  }

  /**
   * The one language a SNOMED CT display regex searches: the first language the request names
   * (displayLanguage, else Accept-Language: getPrepContext, processSelection) that the file has
   * descriptions in; else the file's default language.
   */
  _regexLanguage() {
    const primary = (c) => String(c || '').toLowerCase().split('-')[0];
    if (this.searchMode === 'designation') {
      const requested = (this._requestedLangs && this._requestedLangs.languages) || [];
      return this._sctFilterLanguage(requested.map((l) => l && l.language));
    }
    const named = (this._requestLangs && this._requestLangs.languages) || (this.opContext.langs && this.opContext.langs.languages) || [];
    const have = new Set((this.f.languages() || []).map(primary));
    for (const l of named) {
      const p = primary(l && (l.code || l.language));
      if (p && p !== '*' && have.has(p)) return p;
    }
    return primary(this.store.defaultLanguage) || 'en';
  }

  /**
   * The one language a SNOMED CT text or display regex filter searches, as cs-snomed.js
   * #filterLanguage chooses it: the first language named (each as tx/sct/languages.js
   * languageBytesFor has it: Norwegian under either "no" or "nb"/"nn") that the edition has active
   * descriptions in; else the edition's default language (code_system default_language, which the
   * importers set as main's importer and server read the cache's default-language slot), if it
   * has active descriptions in it, or has none at all; else the edition's language with the lowest
   * language byte.
   * @param {string[]} named language codes or tags, in the request's order
   * @returns {string} a primary language subtag
   */
  _sctFilterLanguage(named) {
    const present = sctTextLanguages(this.store);
    for (const l of named || []) {
      for (const b of languageBytesFor(l)) {
        const code = languageCode(b);
        if (present.has(code)) return code;
      }
    }
    const def = String(this.store.defaultLanguage || 'en').toLowerCase().split('-')[0];
    if (present.has(def) || present.size === 0) return def;
    const bytes = [...present].map(languageByte).filter((b) => b);
    return bytes.length ? languageCode(Math.min(...bytes)) : def;
  }

  async doesFilter(prop, op, value) {
    try {
      await this._compiled(() => this._compiler().filter(prop, op, value));
      return true;
    } catch (e) {
      return false;
    }
  }

  /** is this ValueSet filter on a property only a supplement in use defines (a supplement layer)? */
  _isSupplementFilter(f) {
    try {
      return this._compiler().filter(f.property, f.op, f.value).t === 'layer';
    } catch (e) {
      return false;
    }
  }

  /**
   * cs-api getPrepContext(iterate, languages) (#331): languages is what the request asked for
   * (displayLanguage, else Accept-Language). Kept for the request's later filters too: a SNOMED
   * CT display regex searches one of them (_regexLanguage).
   */
  async getPrepContext(iterate, languages = null) {
    if (languages) this._requestLangs = languages;
    // what the request named, or null: a SNOMED CT filter's language (cs-snomed.js reads the filter
    // context's languages only)
    this._requestedLangs = languages || null;
    return new V2Prep(iterate, languages);
  }

  async filter(prep, forIteration, prop, op, value) {
    let node;
    try {
      node = await this._compiled(() => this._compiler().filter(prop, op, value));
    } catch (e) {
      throw this.filterError(e, prop, op, value);
    }
    if (node.t === 'all' && node.expressionsFalse) prep.expressionsFalse = true;
    prep.nodes.push(node);
    prep.specs.push({ prop, op, value });
    return null;
  }

  /** errors as the upstream provider reports them; dialects may wrap them (SNOMED ECL) */
  filterError(e) {
    if (e.unsupported) return new Error(`The filter is not supported: ${e.message}`);
    if (e.notUnderstood) {
      // a filter the code system has no rule for: a 4xx, as main's providers since #383
      return new Issue('error', 'not-supported', null, 'FILTER_NOT_UNDERSTOOD',
        this.opContext.i18n.translate('FILTER_NOT_UNDERSTOOD', this.opContext.langs, e.notUnderstood), 'vs-invalid', 422);
    }
    return e;
  }

  /**
   * A text filter searches one language, as main does since #335 (CodeSystemProvider.searchLanguage):
   * the first language the request names (displayLanguage, else Accept-Language) that the file or
   * a supplement in use has text in, else the file's own language. The file's names in that
   * language take part (Store.searchText, text-index.js), and, as each built-in provider adds
   * them, the codes a supplement in use gives a matching name in that language that the file's
   * own search does not find (_supplementSearchCodes; SNOMED CT: active ones; RxNorm: none). A
   * supplement that adds codes is noted on the filter context (prep.usedSupplements), for
   * used-supplement.
   */
  async searchFilter(prep, filter) {
    const text = typeof filter === 'string' ? filter : (filter && filter.filter) || '';
    const node = { t: 'search', text, mode: this.searchMode };
    const requested = (prep && prep.languages) || this._requestLangs || this.opContext.langs || null;
    // SNOMED CT: the filter context's languages only, as cs-snomed.js (none: the edition's default)
    const searchLang = this.searchMode === 'designation' ? this._sctSearchLanguage(prep ? prep.languages : this._requestedLangs) : this.searchLanguage(requested);
    node.lang = (searchLang.language || this.defLang() || 'en').toLowerCase();
    node.defLang = this.defLang();
    let n = node;
    if (this.searchMode !== 'rxnorm' && this.supplements && this.supplements.length && filter && typeof filter.passes === 'function') {
      const sources = new Map();
      const codes = await this._supplementSearchCodes(filter, searchLang, sources);
      const base = codes.size ? ((await this._pausing(this.store.searchTextG(text, this._stats(), node.mode, node.lang, node.defLang))) || new RoaringBitmap32()) : null;
      const ids = [];
      const active = this.searchMode === 'designation' ? this.store.active(this._stats()) : null;
      const idsOf = this.store.resolveCodes([...codes].map((c) => this.normaliseCode(c)), this._stats());
      for (const code of codes) {
        const id = idsOf.get(this.normaliseCode(code));
        if (id == null || base.has(id) || (active && !active.has(id)) || ids.includes(id)) continue;
        ids.push(id);
        CodeSystemProvider.noteSupplementUsed(prep, sources.get(code));
      }
      if (ids.length) {
        // codes only a supplement's text matches: after the file's matches, in the supplement's
        // order (SNOMED CT, LOINC), or rated 10 among them (other code systems: cs-cs.js)
        prep.searchExtras = ids;
        n = { t: 'or', items: [{ t: 'ids', ids: base.toArray() }, { t: 'ids', ids }] };
      }
    }
    prep.nodes.push(n);
    prep.searchText = text;
    prep.searchLang = node.lang;
    return null;
  }

  /**
   * The language a SNOMED CT text filter searches, as cs-snomed.js chooses it (#filterLanguage):
   * _sctFilterLanguage, for the languages the request names.
   */
  _sctSearchLanguage(languages) {
    const named = ((languages && languages.languages) || []).filter((l) => l && l.language);
    const code = this._sctFilterLanguage(named.map((l) => l.language));
    // the request's own Language when it is the one chosen (its region and the rest kept)
    return named.find((l) => l.language.toLowerCase() === code) || new Language(code);
  }

  /** a text-index.js search step, pausing at its pause points (the request's checkAndYield) */
  _pausing(g) {
    const pause = this._pause();
    if (pause) return runPausing(g, pause);
    let r = g.next();
    while (!r.done) r = g.next();
    return Promise.resolve(r.value);
  }

  /** the order the built-in provider lists text-search results in (text-index.js) */
  async _searchOrder(bm, text, extras = null, lang = null) {
    const keep = (ids) => { const out = []; for (const id of ids) if (bm.has(id)) out.push(id); return out; };
    const mode = this.searchMode;
    if (mode === 'rxnorm') return keep((await this._pausing(rxTextSearchG(this.store, text, rxSearchable(this.store, this._stats()), this._stats()))).ids);
    if (mode !== 'designation' && mode !== 'display') {
      // cs-cs.js: a supplement's codes are rated 10, among the others
      const extra = extras && extras.length ? new Set(this.store.conceptRows(extras, this._stats()).values().map((r) => r.code)) : null;
      return keep((await this._pausing(genericTextSearchG(this.store, text, lang || 'en', this.defLang(), this._stats(), extra))).ids);
    }
    const ordinal = this.store.ordinal || ((id) => id);
    const found = (await this._pausing(mode === 'designation'
      ? sctTextSearchG(this.store, text, lang || 'en', ordinal, this._stats())
      : loincTextSearchG(this.store, text, lang || 'en', ordinal, this._stats()))).ids;
    const out = keep(found);
    if (extras && extras.length) {
      // the supplements' codes, after the file's own matches (cs-snomed.js, cs-loinc.js)
      for (const id of extras) if (bm.has(id)) out.push(id);
    }
    return out;
  }

  async executeFilters(prep) {
    if (!this._trace) return this._executeFilters(prep);
    return this._trace.spanAsync('evaluate filters', 'set', this.system(), () => this._executeFilters(prep));
  }

  async _executeFilters(prep) {
    if (!prep.nodes.length) return [];
    // within the code system's domain, as processSelection's includes are (compile.js domain:
    // RxNorm never selects a concept found only in RXNATOMARCHIVE)
    const node = this._compiler().domain(prep.nodes.length === 1 ? prep.nodes[0] : { t: 'and', items: prep.nodes });
    if (prep.forIterate) {
      if (prep.searchText != null) {
        const bm = await this.engine.evaluateAsync(node, this._trace, this._pause());
        prep.filters = [new V2FilterSet(null, { node, ids: await this._searchOrder(bm, prep.searchText, prep.searchExtras, prep.searchLang), expressionsFalse: prep.expressionsFalse })];
        return prep.filters;
      }
      if (this.engine._order) {
        // a system with a built-in answer order (LOINC, SNOMED CT): the members in that order, as
        // processSelection lists them (is-a: the concept first; child-of: release order; answer
        // lists: their sequence). expand.js iterates a filter this way when it does not hand the
        // compose over whole (an include that also names a value set; several systems)
        const ids = await this.engine.orderedAsync(node, this._trace, this._pause());
        prep.filters = [new V2FilterSet(new RoaringBitmap32(ids), { node, ids, expressionsFalse: prep.expressionsFalse })];
      } else {
        prep.filters = [new V2FilterSet(await this.engine.evaluateAsync(node, this._trace, this._pause()), { node, expressionsFalse: prep.expressionsFalse })];
      }
    } else {
      prep.filters = [new V2FilterSet(null, { node, expressionsFalse: prep.expressionsFalse })];
    }
    for (const f of prep.filters) f.specs = prep.specs;
    return prep.filters;
  }

  async filtersNotClosed(prep) {
    if (!this.isNotClosed()) return false;
    // filters only on properties a supplement in use defines select from the supplement's
    // listed codes, a closed set (main evaluates them outside the code system: supplement-filters.js)
    if (prep.supplementOnly || (prep.nodes && prep.nodes.length && prep.nodes.every((n) => n.t === 'layer'))) return false;
    return !prep.expressionsFalse;
  }

  async filterSize(prep, set) {
    if (!set.bm && !set.ids) set.bm = await this.engine.evaluateAsync(set.node, this._trace, this._pause());
    return set.total != null ? set.total : set.size;
  }

  async filterMore(prep, set) {
    if (!set.bm && !set.ids) set.bm = await this.engine.evaluateAsync(set.node, this._trace, this._pause());
    set.pos++;
    if (set.pos >= set.size) return false;
    const off = set.pos - set.bufStart;
    if (off >= set.buf.length || set.pos < set.bufStart) {
      const ids = set.ids ? set.ids.slice(set.pos, set.pos + CHUNK) : Array.from(set.bm.rangeUint32Array(set.pos, CHUNK));
      set.buf = ids.map((id) => this._concept(id));
      set.bufStart = set.pos;
      this._loadChunk(set.buf);
    }
    set.current = set.buf[set.pos - set.bufStart];
    return true;
  }

  async filterConcept(prep, set) { return set.current; }

  async filterLocate(prep, set, code) {
    if (!this._trace) return this._filterLocate(prep, set, code);
    return this._trace.spanAsync('membership', 'set', this.system(), () => this._filterLocate(prep, set, code));
  }

  async _filterLocate(prep, set, code) {
    const r = await this.locate(code);
    const fill = (t) => t.split('{code}').join(code);
    const b = this.store.behaviour;
    // behaviour.filterLocateMessage: the reason for a code a value-set filter check cannot locate
    if (!r.context) return b.filterLocateMessage ? fill(b.filterLocateMessage) : r.message;
    if (this._member(set, r.context.id)) return r.context;
    // behaviour.filterCheckMessage: the reason for a found code the clause does not select
    return b.filterCheckMessage ? fill(b.filterCheckMessage) : null;
  }

  async filterCheck(prep, set, concept) {
    const c = await this._ensure(concept);
    return this._member(set, c.id);
  }

  _member(set, id) {
    if (set.bm) return set.bm.has(id);
    if (set.ids) return set.ids.includes(id);
    return this.engine.contains(set.node, id, this._trace);
  }

  async filterFinish() { }

  // ---- processSelection (whole single-system composes) ----------------------------------------

  // not for a system with an expansion limit (behaviour.expansionLimit): expand.js's usual path
  // counts the codes against it
  handlesSelecting() { return !(this.store.behaviour.expansionLimit > 0); }

  /**
   * cs-api processSelection (expand.js processCodes): the page of the whole compose, with the
   * selection's total. offset -1 = from the start; count -1 = to the end, 0 = the total only.
   * context.valueSet ({ url, version }) is the value set the compose belongs to; it names a refusal.
   * @returns {{sets: V2FilterSet[], total: number, notClosed: boolean}|null} null = not handled
   *   (expand.js takes its usual path)
   */
  /**
   * whether an include filter selects by concept on a code the code system doesn't have
   * (expand.js #filterNamesUnknownCode: the value, or for `in`, any code of its list)
   */
  async _namesUnknownConcept(includes) {
    const { filterConceptCodes } = require('../workers/expand');
    for (const cset of includes) {
      for (const fc of cset.filter || []) {
        for (const code of filterConceptCodes(fc)) {
          let loc = null;
          try { loc = await this.locate(code); } catch (e) { loc = null; }
          if (!loc || !loc.context) return true;
        }
      }
    }
    return false;
  }

  async processSelection(params, includes, excludes, excludeInactive, offset, count, context = {}) {
    // the request's working languages, for a display regex in the compose (_regexLanguage)
    if (params && typeof params.workingLanguages === 'function' && params.workingLanguages()) this._requestLangs = params.workingLanguages();
    if (params && typeof params.requestedLanguages === 'function') this._requestedLangs = params.requestedLanguages() || null;
    const trace = this._trace;
    // an include filter that selects by concept (is-a, =, ...) on a code the file doesn't have: the
    // usual path reports it (#396: an expansion-issue warning, or 422 with errorsForInvalidCodes)
    // and the include adds nothing
    if (await this._namesUnknownConcept(includes)) return null;
    // listed codes (an exclude's concept list) are resolved by the code as written. One that
    // locate() would read otherwise (normalised, or an expression) is left to the usual path
    for (const cset of [...includes, ...excludes]) {
      for (const cc of cset.concept || []) {
        if (!this._plainListedCode(cc.code)) return null;
      }
    }
    // properties requested (property=..., compose.property): properties() reads them per code
    this._propertiesWanted = params && params.properties && params.properties.length ? params.properties.filter((p) => p !== 'definition') : null;
    let sel;
    try {
      const compile = () => this._compiler(trace ? trace.stats : null).selection(includes, excludes, excludeInactive || (params && params.activeOnly));
      sel = await this._compiled(() => (trace ? trace.span('compile compose', 'sql', this.system(), compile) : compile()));
    } catch (e) {
      if (trace) trace.span('fallback: ' + e.message, 'set', this.system(), () => null);
      if (e.unsupported) return null;
      if (e.filterError) return null; // expand.js reports it through filter()
      throw e;
    }
    const start = Math.max(offset, 0);
    let result;
    try {
      result = await this.engine.runAsync(sel, { offset: start, count, trace, pause: this._pause() });
    } catch (e) {
      if (e && e.tooCostly) throw this._tooCostly(params, context, e.message);
      throw e;
    }
    const page = result.page(start, count);
    const set = new V2FilterSet(null, { ids: page, total: result.complete ? result.total : null });
    if (count >= 0) {
      // the page's rows, and its designations only when the response can use them: one
      // statement each. An English-or-default request without includeDesignations/designation
      // shows the display only, so the designation rows are not read.
      const needDesignations = !TxParameters.prototype.showsDisplayOnly.call(params || {}, this.opContext.langs);
      const concepts = page.map((id) => this._concept(id));
      if (!needDesignations) for (const c of concepts) c.displayOnly = true;
      // in slices of PAGE_ROWS with a pause between: a whole-system page (count=-1) is 100,000s of rows
      const pause = this._pause();
      const fetch = async () => {
        for (let i = 0; i < concepts.length; i += PAGE_ROWS) {
          if (i && pause) await pause();
          this._loadRows(i === 0 && concepts.length <= PAGE_ROWS ? concepts : concepts.slice(i, i + PAGE_ROWS), needDesignations);
        }
      };
      if (trace) await trace.spanAsync('fetch page rows (' + concepts.length + ')', 'rows', this.system(), fetch);
      else await fetch();
      set.buf = concepts;
      set.bufStart = 0;
    }
    set.complete = result.complete;
    set.result = result;
    if (trace) trace.annotate({ codesReturned: page.length, total: result.complete ? result.total : null });
    // count=0 on the whole system: what expand.js asks the built-in provider for (countAllCodes), not
    // the walk's count (SNOMED CT's walk does not reach the inactive concepts): every code, or the
    // active ones when the compose or activeOnly leaves the inactive ones out (A9). Not with
    // excludeNotForUI, which expand.js doesn't count this way either (no provider counts abstract codes)
    // (RxNorm: its whole system is the RXNCONSO concepts, a set, not the walk)
    const whole = result.wholeSystem || (this.store.behaviour.domain != null && includes.length === 1 && !excludes.length
      && ['filter', 'concept', 'valueSet'].every((k) => !(includes[0][k] || []).length));
    const total = count === 0 && whole && !(params && params.excludeNotForUI)
      ? await this.countAllCodes(excludeInactive || !!(params && params.activeOnly)) : result.total;
    return { sets: [set], total: result.complete ? total : -1, notClosed: await this._selectionNotClosed(includes, excludes) };
  }

  /**
   * Whether a compose processSelection took is open, as the usual path decides it one include and
   * exclude at a time (expand.js includeCodes / excludeCodes): the code system is open
   * (isNotClosed) and an include of the whole system, or an include or exclude whose filters are
   * open (filtersNotClosed: not every one a supplement's, and none `expressions = false`), makes
   * the expansion open. So one include with `expressions = false` does not close a union.
   */
  async _selectionNotClosed(includes, excludes) {
    const open = async (cset) => {
      const filters = cset.filter || [];
      const prep = {
        expressionsFalse: filters.some((f) => f.property === 'expressions' && String(f.value) === 'false'),
        supplementOnly: filters.length > 0 && filters.every((f) => this._isSupplementFilter(f))
      };
      return filters.length > 0 && await this.filtersNotClosed(prep);
    };
    if (!this.isNotClosed()) return false;
    for (const cset of includes) {
      if (!(cset.filter || []).length || await open(cset)) return true;
    }
    for (const cset of excludes) {
      if (await open(cset)) return true;
    }
    return false;
  }

  /**
   * The engine's planner refused (estimated cost over maxScanRows): the standard too-costly Issue
   * (cs-api processSelection), naming the value set processSelection was told it serves.
   */
  _tooCostly(params, context, what) {
    const vs = (context && context.valueSet) || {};
    const vurl = vs.url ? (vs.version ? vs.url + '|' + vs.version : vs.url) : '??';
    return new Issue('error', 'too-costly', null, 'VALUESET_TOO_COSTLY',
      this.opContext.i18n.translate('VALUESET_TOO_COSTLY', (params && params.httpLanguages) || this.opContext.langs, [vurl, what]), null, 422)
      .withDiagnostics(this.opContext.diagnostics());
  }

  /** request end (opContext.closeProviders): release the supplement layers built for it */
  async close() { this.layers.close(); }

}


/**
 * The property parameters $lookup added (params from `from` on) in the order behaviour.lookupOrder
 * gives (README.md "Behaviour settings"): by rank, ranks[name], else `concept` for a code-valued
 * property where given, else `other`; ties in the order listed, or with byCode by name, then value
 * code. Other parameters (designations) keep their places. Absent: no reordering.
 */
function sortLookupProperties(params, from, order) {
  if (!order) return;
  const slots = [];
  for (let i = from; i < params.length; i++) if (params[i].name === 'property') slots.push(i);
  if (slots.length < 2) return;
  const part = (p, n) => (p.part || []).find((x) => x.name === n) || {};
  const nameOf = (p) => String(part(p, 'code').valueCode ?? '');
  const valueOf = (p) => { const v = part(p, 'value'); const k = Object.keys(v).find((x) => x.startsWith('value')); return k ? String(typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k]) : ''; };
  const rank = (p) => {
    const n = nameOf(p);
    if (Object.prototype.hasOwnProperty.call(order.ranks || {}, n)) return order.ranks[n];
    if (order.concept != null && part(p, 'value').valueCode !== undefined) return order.concept;
    return order.other;
  };
  const txt = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const items = slots.map((i, k) => ({ p: params[i], k, r: rank(params[i]) }));
  items.sort((a, b) => (a.r - b.r) || (order.byCode ? txt(nameOf(a.p), nameOf(b.p)) || txt(valueOf(a.p), valueOf(b.p)) : 0) || a.k - b.k);
  slots.forEach((i, k) => { params[i] = items[k].p; });
}

/**
 * A concept's links in the order meta linkOrder names (README.md "Order"): 'property' (by property,
 * group, target code), 'seq' (link.seq, then property, group, target code), 'property-seq' (by
 * property, link.seq, target code), 'target-int' (target code as a number, link.seq, property,
 * target code). A link with no seq counts as 0; codes compare as binary text.
 */
function sortLinks(links, kind, codeOf) {
  const txt = (a, b) => { const x = String(codeOf(a.t) ?? ''), y = String(codeOf(b.t) ?? ''); return x < y ? -1 : x > y ? 1 : 0; };
  const seq = (a, b) => (a.q ?? 0) - (b.q ?? 0);
  const prop = (a, b) => a.p - b.p || a.g - b.g;
  const int = (a, b) => { const x = Number.parseInt(codeOf(a.t), 10), y = Number.parseInt(codeOf(b.t), 10); return (Number.isNaN(x) ? 0 : x) - (Number.isNaN(y) ? 0 : y); };
  const cmp = {
    property: (a, b) => prop(a, b) || txt(a, b),
    seq: (a, b) => seq(a, b) || prop(a, b) || txt(a, b),
    'property-seq': (a, b) => a.p - b.p || seq(a, b) || txt(a, b),
    'target-int': (a, b) => int(a, b) || seq(a, b) || a.p - b.p || txt(a, b),
  }[kind];
  return links.sort(cmp);
}

/** the property definitions a file reports (data built at load; none where behaviour.declaresProperties is false) */
function propertyDefinitionsFor(store) {
  if (!store.behaviour.declaresProperties) return null;
  const std = { parent: 'http://hl7.org/fhir/concept-properties#parent', child: 'http://hl7.org/fhir/concept-properties#child',
    inactive: 'http://hl7.org/fhir/concept-properties#inactive', status: 'http://hl7.org/fhir/concept-properties#status' };
  const defs = [];
  const seen = new Set();
  const add = (code, uri, type) => { if (!seen.has(code)) { seen.add(code); defs.push({ code, uri: uri || std[code] || undefined, type }); } };
  for (const p of store.props.values()) if (!p.code.includes('@') && p.report !== 'never') add(p.isHierarchy ? 'parent' : p.code, p.uri, p.type);
  for (const c of ['parent', 'child', 'inactive']) add(c, null, 'code');
  return defs;
}


/**
 * The file's implicit ConceptMaps (behaviour.implicitMaps): [{system, key, url}], each map
 * `{base}{key}` translating to the target system; $lookup lists a concept's mappings to it as a
 * property named key
 */
function implicitMaps(store) {
  const im = store.behaviour.implicitMaps;
  return im ? im.maps.map(([system, key]) => ({ system, key, url: im.base + key })) : [];
}

/** R4 equivalence from the LOINC side -> R5 relationship from the translated code's side */
function mapRelationship(equivalence, fromLoinc) {
  switch (equivalence) {
    case 'equivalent': case 'equal': return 'equivalent';
    case 'narrower': return fromLoinc ? 'source-is-broader-than-target' : 'source-is-narrower-than-target';
    case 'wider': return fromLoinc ? 'source-is-narrower-than-target' : 'source-is-broader-than-target';
    default: return 'related-to';
  }
}

// ---- factory -------------------------------------------------------------------------------

class SqliteV2Factory extends CodeSystemFactoryProvider {
  /** the code grammar this factory implements (meta behaviour.grammar; null: plain codes) */
  static grammar = null;

  constructor(i18n, file, opts = {}) {
    super(i18n);
    this.file = file;
    this.opts = opts;
  }

  async load() {
    this.store = openStore(this.file, this.opts);
    // a file whose codes have a grammar this factory does not implement (index.js GRAMMARS)
    if (this.store.behaviour.grammar !== this.constructor.grammar) {
      const g = this.store.behaviour.grammar;
      this.store.close();
      throw new Error(`${this.file}: ${g == null ? 'its codes are plain codes, not' : `its codes are in the grammar ${g}, not`} ${this.constructor.grammar == null ? 'plain codes' : 'the grammar ' + this.constructor.grammar} (behaviour.grammar), which this provider serves`);
    }
    this.dialect = dialectFor(this.store.system);
    // the text search the file names (behaviour.textSearch; text-index.js TEXT_SEARCHES), or the
    // generic one (null)
    this.searchMode = textSearchMode(this.store.behaviour.textSearch, this.file);
    // the implicit value sets' URL grammar (behaviour.implicitValueSets): loinc here, snomed in the
    // SNOMED CT provider; another name refuses the file
    const ivs = this.store.behaviour.implicitValueSets;
    if (ivs != null && !(ivs === 'loinc' || (ivs === 'snomed' && this.constructor.grammar === 'snomed'))) {
      this.store.close();
      throw new Error(`${this.file}: its implicit value sets are ${ivs} (behaviour.implicitValueSets), which this server does not implement`);
    }
    // behaviour.expansionOrder: concept ids, or the stored order (ix_order)
    const kind = this.store.behaviour.expansionOrder;
    const order = kind !== 'ids' ? this._systemOrder(kind) : null;
    this.engine = new Engine(this.store, order ? { ...this.opts, order } : this.opts);
    // SNOMED CT text search ranks ties by the built-in concept order (text-index.js)
    if (order) this.store.ordinal = (id) => order.rank[id];
    this.layers = new SupplementLayers(this.store);
    this.propDefs = propertyDefinitionsFor(this.store);
    // data, not cache: read once when the file loads
    this._langs = this.store.languages();
  }

  /**
   * The built-in answer order of LOINC, SNOMED CT and RxNorm (orders.js): arrays stored in the
   * file (ix_order), read lazily, array by array.
   */
  _systemOrder(kind) {
    const t0 = Date.now();
    const order = this.store.systemOrder(kind);
    this.orderBuildMs = Date.now() - t0;
    return order;
  }

  system() { return this.store.system; }
  version() { return this.store.version; }
  defaultVersion() { return this.store.version; }
  /** the catalog name: the stored CodeSystem resource's name, else code_system.name, else the system */
  name() {
    const r = this._resource();
    return (r && typeof r.name === 'string' && r.name) || this.store.cs.name || this.store.system;
  }
  _resource() {
    if (this._res === undefined) {
      try { this._res = this.store.cs.resource ? JSON.parse(this.store.cs.resource) : null; } catch (e) { this._res = null; }
    }
    return this._res;
  }
  // behaviour.lookupName: code_system.name or code_system.title (a title of the
  // requested language from meta titles first; no title: the name; no name: the system)
  _csName() { return this.store.cs.name || this.store.system; }
  _csTitle(langs = null) {
    const titles = this.store.meta.has('titles') ? JSON.parse(this.store.meta.get('titles')) : null;
    if (titles && langs) {
      const primary = (l) => String(l || '').toLowerCase().split('-')[0];
      for (const l of (langs.languages || [])) {
        const want = primary(l && (l.code || l.language));
        const k = Object.keys(titles).find((t) => primary(t) === want);
        if (want && k) return titles[k];
      }
    }
    return this.store.cs.title || this._csName();
  }
  // (CodeSystemProvider.description: no answer reads it) code_system.description, else the title
  description() { return this.store.cs.description || this._csTitle(); }
  lookupName(langs = null) { return this.store.behaviour.lookupName === 'title' ? this._csTitle(langs) : this._csName(); }
  defLang() { return 'en'; }
  /**
   * RxNorm: the concepts in RXNCONSO, as cs-rxnorm.js counts them (its totalCodeCount), not those
   * found only in RXNATOMARCHIVE, which the file also holds (archived) but no answer selects
   */
  totalCount() {
    const dom = this.store.domain();
    return dom ? dom.size : this.store.conceptCount;
  }
  /**
   * behaviour.versionAlgorithm, else what the stored CodeSystem resource declares
   * (versionAlgorithmString / versionAlgorithmCoding), else null (versions match exactly)
   */
  versionAlgorithm() {
    if (this.store.behaviour.versionAlgorithm != null) return this.store.behaviour.versionAlgorithm;
    if (this._resourceAlgorithm === undefined) {
      let r = null;
      try { r = this.store.cs.resource ? JSON.parse(this.store.cs.resource) : null; } catch (e) { r = null; }
      this._resourceAlgorithm = r ? VersionUtilities.versionAlgorithmOf(r) : null;
    }
    return this._resourceAlgorithm;
  }
  /**
   * The factory id: read.js and search.js serve the system as CodeSystem/x-<id>, so that the
   * CodeSystem id is the stored resource's id as it is (`x-loinc2.82`); none without one
   */
  id() {
    const r = this._resource();
    const id = r && typeof r.id === 'string' ? r.id : null;
    return id && id.startsWith('x-') ? id.substring(2) : id;
  }
  /**
   * The partial version a request may name for this file (library.js registers the factory under
   * it too): with versionAlgorithm url, the version before '/version/' (an edition URI without its
   * date); any other algorithm: none (exact versions only)
   */
  getPartialVersion() {
    const v = this.version();
    return this.versionAlgorithm() === 'url' && v.includes('/version/') ? v.substring(0, v.indexOf('/version/')) : null;
  }

  describeVersion(v) {
    // behaviour.versionFormat MMDDYYYY: versions are dates written MMDDYYYY
    if (this.store.behaviour.versionFormat === 'MMDDYYYY') {
      const { formatDateMMDDYYYY } = require('../../library/utils/utilities');
      return formatDateMMDDYYYY(v);
    }
    return super.describeVersion(v);
  }

  /** designation languages: data read at load */
  languages() { return this._langs; }

  async build(opContext, supplements) {
    this.recordUse();
    return new SqliteV2Provider(opContext, supplements, this);
  }

  /** the file's implicit value sets, by the URL grammar it names (behaviour.implicitValueSets) */
  async buildKnownValueSet(url, version) {
    if (version && version !== this.version()) return null;
    if (this.store.behaviour.implicitValueSets === 'loinc') return this._loincKnownValueSet(url);
    return null;
  }

  _loincKnownValueSet(url) {
    if (url === 'http://loinc.org/vs') {
      // (the members in cs-loinc.js's order, so the JSON matches)
      return { resourceType: 'ValueSet', url, version: this.version(), status: 'active',
        name: 'LOINC Value Set - all LOINC codes', description: 'All LOINC codes', date: new Date().toISOString(), experimental: false,
        compose: { include: [{ system: LOINC }] } };
    }
    const m = /^http:\/\/loinc\.org\/vs\/(.+)$/.exec(url);
    if (!m) return null;
    const code = m[1];
    const id = this.store.idOf(code);
    if (id == null) return null;
    const row = this.store.conceptRows([id]).get(id);
    const base = { resourceType: 'ValueSet', url, version: this.version(), status: 'active' };
    const dated = () => ({ date: new Date().toISOString(), experimental: false });
    if (code.startsWith('LP')) {
      return { ...base, name: 'LOINCValueSetFor' + code.replace(/-/g, '_'), description: `LOINC value set for code ${code}: ${row.display}`,
        ...dated(), compose: { include: [{ system: LOINC, filter: [{ property: 'ancestor', op: '=', value: code }] }] } };
    }
    if (code.startsWith('LL')) {
      const members = this.store.sequenceOf(id) || this.store.getSet(KIND.refset, 0, id).toArray();
      const rows = this.store.conceptRows(members);
      return { ...base, name: 'LOINCAnswerList' + code.replace(/-/g, '_'), description: `LOINC Answer list for code ${code}: ${row.display}`,
        ...dated(), compose: { include: [{ system: LOINC, concept: members.map((i) => ({ code: rows.get(i).code })) }] } };
    }
    return null;
  }

  // the file's implicit concept maps (behaviour.implicitMaps: {base}{key}, over its mapping rows)
  async findImplicitConceptMaps(conceptMaps, source, sourceVersion, dest, code = null) {
    const maps = implicitMaps(this.store);
    if (!maps.length || !dest) return;
    const me = this.system();
    const destSystem = dest.split('|')[0];
    const other = source === me ? destSystem : destSystem === me ? source : null;
    const lm = maps.find((m) => m.system === other);
    if (!lm || conceptMaps.some((m) => m.url === lm.url)) return;
    if (code) {
      const id = this.store.idOf(code);
      if (!this.store.hasMap(id, lm.system, code)) return;
    }
    conceptMaps.push(this._implicitMap(lm));
  }

  async findImplicitConceptMap(url, version) {
    if (!url) return null;
    if (version && version !== this.version()) return null;
    const lm = implicitMaps(this.store).find((m) => m.url === url);
    return lm ? this._implicitMap(lm) : null;
  }

  _implicitMap(lm) {
    const { ConceptMap } = require('../library/conceptmap');
    const me = this.system();
    const groups = [{ source: me, target: lm.system }];
    if (lm.system !== me) groups.push({ source: lm.system, target: me });
    return new ConceptMap({ resourceType: 'ConceptMap', internalSource: this, loincMap: lm, url: lm.url,
      name: `${this.name()} ${lm.key} Concept Map`, description: `The mappings between ${this.name()} ${this.version()} and ${lm.system}, as published by ${this.name()}`,
      status: 'active', group: groups });
  }

  async close() { this.store.close(); }
}

module.exports = { SqliteV2Provider, SqliteV2Factory, V2Concept, V2FilterSet, FilterError };
