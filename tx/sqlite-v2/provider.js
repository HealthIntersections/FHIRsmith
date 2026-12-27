'use strict';
// Generic CodeSystemProvider over one sqlite-v2 file: every answer from the file's FHIR reading
// (tx/sqlite-v2/README.md); snomed.js adds the SNOMED CT grammar (expressions, ECL, editions).
//
// Membership questions (filters, validate-code, subsumes) are answered by the engine over the
// stored bitmaps; SQL is used for facts only (rows of a page, designations, properties). Rows are
// fetched in batches: a page of an expansion is one statement per table.
//
// handlesSelecting()/processSelection() hand whole single-system composes to the engine.
// Anything the engine does not support returns null, and expand.js then takes its usual path,
// which reaches this provider through the filter API (itself engine-backed).

const { TxParameters } = require('../params');
const { Issue } = require('../library/operation-outcome');
const { EclBudget } = require('./ecl-budget');
const { CodeSystemFactoryProvider, CodeSystemProvider } = require('../cs/cs-api');
const { BaseCSServices } = require('../cs/cs-base');
const { Language, LanguagePartType } = require('../../library/i18n/languages');
const { englishMessage } = require('../../library/i18n/i18nsupport');
const { openStore, KIND, primaryLang } = require('./store');
const { Engine } = require('./engine/engine');
const { Compiler, FilterError, notUnderstood, isEnumerableLayer } = require('./engine/compile');
const { searchG, textLanguages, searchCandidates } = require('./text-index');
const { DesignationUse } = require('../library/designations');
const { VersionUtilities } = require('../../library/fhir/version-utilities');
const { SupplementLayers } = require('./layers');
const { RoaringBitmap32 } = require('roaring-js');
const { runAsync: runPausing } = require('./engine/evaluate');
const { settings } = require('./settings');
const { SupplementTextIndex } = require('../library/supplement-text-index');
const { languageByte, languageCode, languageBytesFor } = require('../sct/languages');
const {
  cmpKeys, propertyNames, reportsDef, literalValue, propertyDisplay, addReported,
  linkKey, literalKey, collectPropertyValues, collectPropertyValuesG, appendNotSelectable, typedDesignations,
  formatExpansionProperties, propertyDefinitionsFor,
} = require('./properties');
const {
  aliasReads, aliasHolds, aliasListingSchemes, aliasEntries, aliasMember,
  composeHasAliasCodes, checkCodingExtensions,
} = require('./aliases');
const {
  compileTemplates, templateValueSet, findImplicitConceptMaps, findImplicitConceptMap,
  hasImplicitConceptMaps, getTranslations,
} = require('./implicit-resources');

const CHUNK = 500; // rows fetched per statement while iterating a filter set
const primary = (l) => (l ? primaryLang(l) : '');
/** a stored use (item_use) as a Coding: system and display only when the file has them */
const useCoding = (u) => {
  const c = {};
  if (u.system != null) c.system = u.system;
  c.code = u.code;
  if (u.display != null) c.display = u.display;
  return c;
};
const PAGE_ROWS = 2000; // a processSelection page's rows read per statement, with a pause between

/** a concept handle: id (concept_id), code; row/designations filled lazily or by a page batch */
class V2Concept {
  constructor(id, code, row = null) {
    this.id = id;
    this.code = code;
    this.row = row;
    this.desigs = null;
    this.peers = null; // the chunk whose designations are read together (_loadChunk)
    this.parentPeers = null; // the chunk/page whose first parents are read together (parent)
    this.parentCode = undefined; // first parent code when loaded (undefined = not read, null = none)
    this.status = undefined; // the status literal (role status), when read with the row (undefined = not read)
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
    // true/false when processSelection knows whether the request shows displays only (count < 0);
    // undefined for direct filter API sets
    this.displayOnly = opts.displayOnly;
    // codes in their own right read through an identifier scheme (README.md "Alternate codes"),
    // listed after the concepts: [{id, code, scheme}]
    this.extra = opts.extra || [];
  }
  get baseSize() { return this.ids ? this.ids.length : (this.bm ? this.bm.size : 0); }
  get size() { return this.baseSize + this.extra.length; }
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
    this._validateSupplementCaseSensitivity();
    this.engine = factory.engine;
    // the file grammar's filter rules (snomed.js), or none
    this.grammarRules = factory.grammarRules || {};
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
   * expand.js asks this for count=0 of a whole code system: the listed codes (not the unlisted
   * ones: README.md "Concept status"), the inactive ones left out when excludeInactive
   */
  async countAllCodes(excludeInactive) {
    if (!excludeInactive) return this.totalCount();
    const walked = this.store.listed(this._stats()) || this.store.all();
    return walked.andCardinality(this.store.active());
  }
  /**
   * whether an expansion may nest a row under its parent (otherwise expand.js lists the rows flat):
   * the file has a hierarchy, and it is a tree (meta ix.ix_set.hierarchyIsTree), so each concept
   * has one parent to nest under; a polyhierarchy is listed flat
   */
  hasParents() { return !!this.store.hierarchy && this.store.meta.get('ix.ix_set.hierarchyIsTree') === 'true'; }
  isNotClosed() { return !!this.store.notClosed; }
  /** code_system.hierarchy_meaning (CodeSystem.hierarchyMeaning); null: not said, which is is-a ($subsumes refuses any other) */
  hierarchyMeaning() { return this.store.cs.hierarchy_meaning || null; }
  contentMode() { return this.store.cs.content || 'complete'; }
  versionAlgorithm() { return this.f.versionAlgorithm(); }
  /**
   * Whether a requested version (criteria) matches the file's (meta version.match): exact, or with
   * prefix a start of it that ends where one of its parts does - before a '.', or before the
   * separator of meta version.partial (CPT: 2027 matches 2027-1; 2 and 202 don't, and OMOP's
   * 20260829 doesn't match 20260829-test, which has no partial separator)
   */
  versionMatches(criteria, version = this.version()) {
    if (criteria === version) return true;
    if (this.store.versionRule.match !== 'prefix' || !criteria || version == null) return false;
    const v = String(version);
    if (!v.startsWith(criteria)) return false;
    const rest = v.substring(criteria.length);
    const sep = this.store.versionRule.partial;
    return rest.startsWith('.') || (!!sep && rest.startsWith(sep));
  }
  /**
   * A requested version is less detailed than the file's only where meta version.partial says so:
   * the file's version starts with it followed by the separator
   */
  versionIsMoreDetailed(check, actual) {
    const sep = this.store.versionRule.partial;
    return !!sep && !!check && !!actual && !String(check).includes(sep) && String(actual).startsWith(check + sep);
  }
  isCaseSensitive() { return this.store.caseSensitive; }
  /** the most codes of this system an expansion lists or walks (meta expansionLimits.maxCodes; 0: no limit) */
  expandLimitation() { return this.store.expansionLimits.maxCodes || 0; }
  /** the properties every expansion row reports (property.expansion 'always'), by their reported names */
  mandatoryExpansionProperties() {
    if (this._mandatoryExpansionProps === undefined) {
      if (this.store._mandatoryExpansionProps === undefined) {
        const out = [];
        for (const d of this.store.catalog.values()) {
          if (d.expansion === 'always') out.push(d.name);
        }
        this.store._mandatoryExpansionProps = out;
      }
      this._mandatoryExpansionProps = this.store._mandatoryExpansionProps;
    }
    return this._mandatoryExpansionProps;
  }

  _reportsDef(d, props, forExpansion = false) { return reportsDef(d, props, forExpansion); }
  _names(d) { return propertyNames(d); }
  _addReported(params, d, value, display, isLiteral = false) { addReported(this, params, d, value, display, isLiteral); }
  _literalValue(d, value) { return literalValue(d, value); }
  _propertyDisplay(d) { return propertyDisplay(this.store, d); }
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

  /** (note: false, for a concept looked at but not yet handed out: CPT's expression parts, before the rules) */
  _concept(id, row, note = true) {
    // a concept from this code system is being used: its statement, if it has one (SNOMED CT, CPT)
    if (note) this._noteContent();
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
    const n = concepts.length;
    if (n === 0) return;
    const st = this._stats();
    let need = null;
    for (let i = 0; i < n; i++) {
      const c = concepts[i];
      if (!c.row) {
        if (!need) need = [];
        need.push(c.id);
      }
    }
    if (need) {
      const rows = this.store.conceptRows(need, st);
      for (let i = 0; i < n; i++) {
        const c = concepts[i];
        if (!c.row) {
          c.row = rows.get(c.id);
          if (c.row) c.code = c.row.code;
        }
      }
    }
    // the status literal (catalog role 'status') with the rows: getStatus() is asked for every code of an expansion
    const sp = this.store.statusProp;
    if (sp) {
      let ns = null;
      for (let i = 0; i < n; i++) {
        const c = concepts[i];
        if (c.status === undefined && c.row) {
          if (!ns) ns = [];
          ns.push(c.id);
        }
      }
      if (ns) {
        const vals = this.store.literalValues(ns, sp.id, st);
        for (let i = 0; i < n; i++) {
          const c = concepts[i];
          if (c.status === undefined && c.row) c.status = vals.has(c.id) ? vals.get(c.id) : null;
        }
      }
    }
    if (withDesignations) {
      let nd = null;
      for (let i = 0; i < n; i++) {
        const c = concepts[i];
        if (!c.desigs) {
          if (!nd) nd = [];
          nd.push(c.id);
        }
      }
      if (nd) {
        // the items of a use whose items are a property's values (item_use.as_property) are not designations
        if (this._cachedDesigOpts === undefined) {
          const skip = this.store.propertyUseIds;
          const opts = this._designationRowOpts();
          this._cachedDesigOpts = skip.length ? { ...opts, skipUses: skip } : opts;
        }
        const d = this.store.designationRows(nd, st, this._cachedDesigOpts);
        for (let i = 0; i < n; i++) {
          const c = concepts[i];
          if (!c.desigs) c.desigs = d.get(c.id) || [];
        }
      }
    }
  }

  _designationRowOpts() { return {}; }

  /**
   * An iterated chunk's rows now, its designations when one of them first needs them (_needDesigs),
   * in one statement for the chunk's others still without them. An import expanded for its codes
   * only (expand.js deferDetails) never reads most of its designations: an imported SNOMED CT
   * value set of 100,000s of codes held them all in this request's working set until it ended.
   */
  _loadChunk(concepts) {
    this._loadRows(concepts, false);
    const peers = concepts.filter((c) => !c.desigs && !c.displayOnly);
    if (peers.length > 0) {
      for (const c of peers) c.peers = peers;
    }
    if (this.hasParents()) {
      const needParents = concepts.filter((c) => c.parentCode === undefined);
      for (const c of needParents) c.parentPeers = needParents;
    }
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
    const pause = () => oc.checkAndYield('sqlite-v2');
    // the request's ECL time budget, for the evaluators the engine makes (it serves every request)
    pause.eclBudget = EclBudget.of(oc);
    // waiting for something the request doesn't compute (a shared index being built), uncharged
    if (typeof oc.waitFor === 'function') pause.waitFor = (promise) => oc.waitFor(promise, 'sqlite-v2');
    return pause;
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
      } else if (c) {
        // handed out again: the statement again too, for a recording that started since (_noteContent)
        this._noteContent();
      }
    }
    // compatibility.unknownCodeMessageId: the reason for a code the system does not have
    if (!c) return { context: null, message: this._message(this.store.compat.unknownCodeMessageId, code) };
    if (!c.row) this._loadRows([c], false);
    return { context: c, message: null };
  }

  normaliseCode(code) { return String(code); }

  /**
   * expansionLimits.wholeSystem refuse (README.md "expansionLimits"): 422, too-costly,
   * CODESYSTEM_TOO_LARGE_TO_ITERATE (matching cs-omop.js).
   */
  _wholeSystemRefusal() {
    const msg = this.opContext && this.opContext.i18n
      ? this.opContext.i18n.translate('CODESYSTEM_TOO_LARGE_TO_ITERATE', this.opContext.langs, [this.system()])
      : `The code system '${this.system()}' is too large to iterate`;
    return new Issue('error', 'too-costly', null, 'CODESYSTEM_TOO_LARGE_TO_ITERATE', msg, 'too-costly', 422);
  }

  /**
   * A message a compatibility member names ({id, params}), in the request's languages: the
   * server's translations, each param (code, system, version) filling {0}, {1}, ... in order; undefined
   * for none
   */
  _message(ref, code) {
    if (!ref) return undefined;
    const value = { code: String(code), system: this.system(), version: this.version() };
    const params = (ref.params || []).map((p) => value[p]);
    return this.opContext && this.opContext.i18n ? this.opContext.i18n.translate(ref.id, this.opContext.langs, params) : englishMessage(ref.id, params);
  }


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
    return this._aliasConcept(c.id, n, this.store.propsById.get(hit.scheme_id), hit);
  }

  /**
   * A code in its own right read through an identifier of a scheme (resolves 2): the concept's row
   * and designations under the code as written; alias.scheme says which scheme (its alias_literals
   * are the values it reports), alias.conceptCode the concept's own code
   */
  _aliasConcept(id, code, scheme, row = null) {
    const c = this._concept(id, row);
    if (!c.row) this._loadRows([c], false);
    const own = new V2Concept(id, code, { ...c.row, code });
    own.alias = { scheme, conceptCode: c.code };
    return own;
  }

  // ---- an alias form reported beside the code (README.md "Alternate codes": alias_parameter, alias_extension) ----

  /**
   * The concept's alias form: its identifier (resolves 1) of the scheme with alias_parameter, the
   * least value; null without such a scheme or identifier. $validate-code reports it as the output
   * parameter alias_parameter names (classificationCode: store.js checks the name)
   */
  async classificationCode(context) {
    const d = this.store.aliasParameterScheme;
    if (!d) return null;
    const c = await this._ensure(context);
    if (!(c instanceof V2Concept) || c.alias) return null;
    return this.store.aliasValuesOf(d, c.id)[0] || null;
  }

  /** the alias form is reported for a code written canonically (the concept's own code) only */
  async reportedClassificationCode(context, code) {
    const c = await this._ensure(context);
    if (!(c instanceof V2Concept) || c.alias || code !== c.code) return null;
    return this.classificationCode(c);
  }

  /** an expansion lists a code a value set enumerated as the file answers it (an alias, resolves 1, as its concept's code) */
  async expansionCode(context, requested) {
    if (!this.store.hasCodeIdentifiers) return requested;
    return (await this.code(context)) || requested;
  }

  async checkCodingExtensions(coding, context) {
    return checkCodingExtensions(this, coding, context);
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
      if (!c.desigs && got.desigs) c.desigs = got.desigs;
      if (!c.desigs && got.displayOnly) c.displayOnly = true;
      if (c.status === undefined) c.status = got.status;
    }
    return c;
  }

  /**
   * cs-api: synchronous lookup against a prefetchCodes handle for the same store, used when
   * counting codes outside a requested page without awaiting locate() per code.
   * Returns undefined if the handle doesn't cover this code or full locate() is needed
   * (hasCodeIdentifiers, non-plain codes such as expressions, or missing row on a full handle);
   * null if the handle proves the code does not exist;
   * { context, inactive } if the code exists (context is null and inactive is undefined for an
   * idsOnly handle).
   */
  locatePrefetchedSync(code, prefetched) {
    if (code == null || code === '' || !prefetched || prefetched.store !== this.store || !prefetched.ids) {
      return undefined;
    }
    if (this.store.hasCodeIdentifiers || !this._plainListedCode(code)) {
      return undefined;
    }
    const n = this.normaliseCode(code);
    if (!prefetched.ids.has(n)) {
      return undefined;
    }
    const id = prefetched.ids.get(n);
    if (id == null) {
      return null;
    }
    if (prefetched.idsOnly) {
      return { context: null, inactive: undefined };
    }
    const c = this._fromHandle(prefetched, id);
    if (!c || !c.row) {
      return undefined;
    }
    return { context: c, inactive: !c.row.active };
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
   * hints.idsOnly: the worker only needs to check existence (counting codes outside a page when
   * no status/inactive/filter checks apply); resolve via covering index unless code identifiers
   * require full resolution.
   */
  async prefetchCodes(codes, withDesignations = true, hints = {}) {
    const norm = [];
    for (const c of codes || []) {
      if (c == null || c === '') continue;
      norm.push(this.normaliseCode(c));
    }
    if (!norm.length) return null;
    if (hints && hints.idsOnly && !withDesignations && !this.store.hasCodeIdentifiers) {
      const ids = new Map();
      const all = [...new Set(norm)];
      const chunk = Math.max(1, settings.prefetchChunk);
      const pause = this._pause();
      const runIdsChunk = (slice) => {
        const resolved = this.store.resolveCodes(slice, this._stats());
        for (const [k, v] of resolved) ids.set(k, v);
      };
      if (this._trace) {
        this._trace.span('prefetch enumerated codes idsOnly (' + norm.length + ')', 'rows', this.system(), () => {
          for (let i = 0; i < all.length; i += chunk) {
            runIdsChunk(i === 0 && all.length <= chunk ? all : all.slice(i, i + chunk));
          }
        });
      } else {
        for (let i = 0; i < all.length; i += chunk) {
          if (i > 0 && pause) await pause();
          runIdsChunk(i === 0 && all.length <= chunk ? all : all.slice(i, i + chunk));
        }
      }
      return { store: this.store, ids, concepts: null, idsOnly: true };
    }
    const ids = new Map();
    const read = new Map();
    const all = [...new Set(norm)];
    // settings.prefetchChunk at a time, with a pause between (the request's checkAndYield): a
    // SNOMED CT value set listing thousands of codes was read, rows and designations, in one step
    // of 2.7 s (tx.fhir.org, 2026-12)
    const chunk = Math.max(1, settings.prefetchChunk);
    const pause = this._pause();
    const run = async () => {
      for (let i = 0; i < all.length; i += chunk) {
        if (i > 0 && pause) await pause();
        runChunk(all.slice(i, i + chunk));
      }
    };
    const runChunk = (uniq) => {
      const concepts = [];
      // codes and their rows in one statement
      const rows = this.store.rowsForCodes(uniq, this._stats());
      for (const n of uniq) {
        const r = rows.get(n);
        // (a code that is no concept code may be an identifier accepted as a code: locate() reads it)
        if (r || !this.store.hasCodeIdentifiers) ids.set(n, r ? r.concept_id : null);
        if (r) concepts.push(this._concept(r.concept_id, r));
      }
      for (const c of concepts) read.set(c.id, c);
      const displayOnly = !!(hints && hints.displayOnly);
      if (displayOnly) {
        for (const c of concepts) {
          if (!c.desigs && c.row && c.row.display && c.row.active) c.displayOnly = true;
        }
      }
      this._loadRows(concepts, withDesignations && !displayOnly);
    };
    if (this._trace) {
      // (the trace's span is synchronous: the chunks, without pauses)
      this._trace.span('prefetch enumerated codes (' + norm.length + ')', 'rows', this.system(), () => {
        for (let i = 0; i < all.length; i += chunk) runChunk(all.slice(i, i + chunk));
      });
    } else {
      await run();
    }
    return { store: this.store, ids, concepts: read };
  }

  async code(context) {
    const c = await this._ensure(context);
    return c ? c.code : null;
  }

  hasBaseDisplay(context) {
    return !!(context && context.row && typeof context.row.display === 'string' && context.row.display.trim().length > 0);
  }

  async display(context) {
    const c = await this._ensure(context);
    if (!c) return null;
    return this._displayOf(c).term;
  }

  /**
   * A concept's display and the language its text is in: a supplement's display (language not
   * known: null); else the display in a requested language (README.md "Display in a requested
   * language"), where a use of the file has language_display_rank and a requested language is not
   * the stored display's; else concept.display, in the display designation's language
   * (_displayLanguageOf)
   * @returns {{term: string, language: string|null}}
   */
  _displayOf(c) {
    const s = this._displayFromSupplements(c.code);
    if (s) return { term: s, language: null };
    const uses = this.store.languageDisplayUses;
    const ownLang = this._displayLanguageOf(c);
    if (uses.length) {
      const displayLangs = this.displayLanguages();
      const rawLangs = displayLangs && displayLangs.languages;
      if (rawLangs && rawLangs.length) {
        const own = primary(ownLang);
        let needsForeign = false;
        let langs = null;
        for (let i = 0; i < rawLangs.length; i++) {
          const l = rawLangs[i];
          if (l && l.code !== '*') {
            if (!langs) langs = [];
            langs.push(l);
            if (primary(l.language || l.code) !== own) {
              needsForeign = true;
            }
          }
        }
        if (needsForeign) {
          this._needDesigs(c);
          const rank = this.store._languageDisplayRank || (this.store._languageDisplayRank = new Map(uses.map((u, i) => [u.id, i])));
          const cands = [{ language: ownLang, term: c.row.display }]
            .concat(this._ordered(c.desigs).filter((d) => d.use && rank.has(d.use.id)).sort((a, b) => rank.get(a.use.id) - rank.get(b.use.id)));
          // exact tag matches first, then by primary subtag
          const tag = (l) => String(l.code || l.language || '').toLowerCase();
          for (const exact of [true, false]) {
            for (const l of langs) {
              for (const d of cands) {
                if (d.language && (exact ? String(d.language).toLowerCase() === tag(l) : primary(d.language) === primary(tag(l)))) return { term: d.term, language: d.language };
              }
            }
          }
        }
      }
    }
    return { term: (c.row && c.row.display) || '', language: ownLang };
  }

  async definition(context) {
    // compatibility.lookupOmitsTextDefinitions: no definition
    if (this.store.compat.lookupOmitsTextDefinitions) return null;
    const c = await this._ensure(context);
    return c && c.row ? c.row.definition || null : null;
  }

  /** notSelectable (README.md "Concept status"): the concept's `abstract` */
  async isAbstract(context) {
    const set = this.store.statusSet('notSelectable', this._stats());
    if (!set) return false;
    const c = await this._ensure(context);
    return !!c && set.has(c.id);
  }

  async isInactive(context) {
    const c = await this._ensure(context);
    return c ? !c.row.active : false;
  }

  /** deprecated (README.md "Concept status"): the reading, of an active concept */
  async isDeprecated(context) {
    const set = this.store.statusSet('deprecated', this._stats());
    if (!set) return false;
    const c = await this._ensure(context);
    return !!c && set.has(c.id);
  }

  /**
   * The status text (README.md "Concept status"): the concept's status literal (role status) as
   * stored when it has one; else `inactive` for an inactive concept; else none. Where an operation
   * reports it is the operation's rule (expand.js leaves out `active` in any case; validate.js reports
   * it for an inactive concept unless it is `inactive`)
   */
  async getStatus(context) {
    const c = await this._ensure(context);
    if (!c) return null;
    const p = this.store.statusProp;
    if (p) {
      let v = c.status;
      if (v === undefined) {
        v = this.store.literalValues([c.id], p.id, this._stats()).get(c.id);
        c.status = v === undefined ? null : v;
        v = c.status;
      }
      if (v != null) return String(v);
    }
    return c.row.active ? null : 'inactive';
  }

  /** batch-load the first parent of each concept in `concepts` (2 SQL queries for the whole batch) */
  _loadParents(concepts) {
    const S = this.store;
    if (!S.hierarchy) return;
    const need = concepts.filter((c) => c.parentCode === undefined && c.id != null);
    if (!need.length) return;
    const st = this._stats();
    const links = S.linksFrom(need.map((c) => c.id), new Set([S.hierarchy.id]), true, st);
    const bySource = new Map();
    for (const l of links) {
      let arr = bySource.get(l.s);
      if (!arr) bySource.set(l.s, arr = []);
      arr.push(l);
    }
    const targets = S.conceptRows([...new Set(links.map((l) => l.t))], st);
    for (const c of need) {
      const clinks = bySource.get(c.id);
      if (!clinks || !clinks.length) { c.parentCode = null; continue; }
      let best = null;
      for (const l of clinks) {
        const t = targets.get(l.t);
        if (!t) continue;
        const key = this._linkKey(S.hierarchy, { ...l, other: l.t }, t.code);
        if (!best || cmpKeys(key, best.key) < 0) best = { key, code: t.code };
      }
      c.parentCode = best ? best.code : null;
    }
  }

  /**
   * The concept's first parent (an expansion nests its row under it): the first target of its active
   * hierarchy links in the order of order.links; null without a hierarchy or for what is not a
   * concept of the file
   */
  async parent(context) {
    const S = this.store;
    if (!S.hierarchy) return null;
    const c = await this._ensure(context);
    if (!(c instanceof V2Concept) || c.id == null) return null;
    if (c.parentCode === undefined) {
      const peers = c.parentPeers;
      if (peers) {
        this._loadParents(peers);
        for (const p of peers) p.parentPeers = null;
      } else {
        this._loadParents([c]);
      }
    }
    return c.parentCode;
  }

  /** a designation whose text is accepted as a display: its use's role (item_use.role display, fsn or synonym) */
  isDisplay(d) {
    const role = this.store.useRoleOf(d && d.use);
    return role === 'display' || role === 'fsn' || role === 'synonym';
  }

  async designations(context, displays, significantOnly) {
    // one step only when it reads rows (an expansion page has them already)
    const c = context instanceof V2Concept ? context : null;
    if (!this._trace || (c && (c.desigs || c.displayOnly))) return this._designations(context, displays, significantOnly);
    return this._trace.spanAsync('designations', 'rows', this.system(), () => this._designations(context, displays, significantOnly));
  }

  /** items in the designation order: item rank (NULL last), then item id */
  _ordered(desigs) {
    const len = desigs.length;
    if (len <= 1) return desigs;
    let sorted = true;
    for (let i = 1; i < len; i++) {
      const x = desigs[i - 1], y = desigs[i];
      const rx = x.rank ?? Infinity, ry = y.rank ?? Infinity;
      if (rx > ry || (rx === ry && x.id > y.id)) {
        sorted = false;
        break;
      }
    }
    if (sorted) return desigs;
    return [...desigs].sort((x, y) => ((x.rank ?? Infinity) - (y.rank ?? Infinity)) || (x.id - y.id));
  }

  /**
   * The designation list (README.md "Designations"): the items in rank, then id order, each with its
   * use (compatibility.designationUse) or preferredForLanguage for a preferred item, inactive ones
   * marked; the display designation first, as for a CodeSystem resource (cs-cs.js). SNOMED CT's
   * provider (snomed.js) lists its own: its display is one of its descriptions, chosen by language
   */
  /**
   * Highest-quality positive-quality Language from a parsed Languages list, null when no
   * language was requested, or false when every requested entry has quality <= 0.
   */
  _primaryRequestedLanguage(languages) {
    if (!languages) return null;
    const list = languages.languages || (Array.isArray(languages) ? languages : null);
    if (!list || list.length === 0) return null;
    let best = null;
    let bestQ = -1;
    let sawAny = false;
    for (let i = 0; i < list.length; i++) {
      const l = list[i];
      if (!l || !l.code) continue;
      sawAny = true;
      const q = l.quality === undefined ? 1 : l.quality;
      if (q <= 0) continue;
      if (q > bestQ) {
        bestQ = q;
        best = l;
      }
    }
    return best || (sawAny ? false : null);
  }

  /**
   * Whether attached supplements prevent using the displayOnly shortcut for `languages`:
   * explicitly attached (non-global) supplements, extension-codes supplements, or global
   * supplements whose language can match the requested (or default) display language.
   */
  _supplementsPreventDisplayOnly(languages) {
    if (!this.supplements || this.supplements.length === 0) return false;
    const primary = this._primaryRequestedLanguage(languages);
    if (primary === false) return true;
    const reqPrimary = primary && primary.code !== '*'
      ? String(primary.language || primary.code).toLowerCase().split('-')[0]
      : String(this._displayLanguageOf(null) || 'en').toLowerCase().split('-')[0];
    for (let i = 0; i < this.supplements.length; i++) {
      const s = this.supplements[i];
      if (!s.isGlobalSupplement()) {
        return true;
      }
      if (s.isExtensionCodes()) {
        return true;
      }
      const suppLang = s.jsonObj && s.jsonObj.language
        ? String(s.jsonObj.language).toLowerCase().split('-')[0]
        : null;
      if (!suppLang || suppLang === reqPrimary || (primary && primary.code === '*')) {
        return true;
      }
    }
    return false;
  }

  /**
   * Whether any attached supplement needs full base designations loaded for `code` rather than
   * `_displayOnly`: non-global supplements, or a global supplement that declares a concept-level
   * `display` for `code` (which `_listSupplementDesignations` deduplicates via `hasAnyDisplay`).
   * An unrelated global language pack with only `designation` entries leaves `displayOnly` intact.
   */
  _supplementCanConflictDisplayOnly(code) {
    if (!this.supplements || this.supplements.length === 0) return false;
    const caseSensitive = this.isCaseSensitive();
    for (let i = 0; i < this.supplements.length; i++) {
      const s = this.supplements[i];
      if (!s.isGlobalSupplement()) {
        return true;
      }
      const concept = s.getConceptByCode(code, caseSensitive);
      if (concept && concept.display) {
        return true;
      }
    }
    return false;
  }

  /**
   * Whether the concept's stored base display alone answers display selection for `languages`.
   * True when no conflicting supplement is attached and the primary requested language resolves
   * directly to the stored display's language without any more-specific designation language in
   * the store matching it at region/script depth.
   *
   * @param {Languages|null} languages
   * @returns {boolean}
   */
  canUseDisplayOnly(languages) {
    if (this._supplementsPreventDisplayOnly(languages)) {
      return false;
    }
    const primary = this._primaryRequestedLanguage(languages);
    if (primary === false) {
      return false;
    }
    if (!primary || primary.code === '*') {
      return true;
    }
    const defLang = String(this._displayLanguageOf(null) || 'en').toLowerCase();
    const tag = String(primary.code).toLowerCase();
    if (tag === defLang) {
      return true;
    }
    if (!defLang.includes('-') && primary.language && primary.language.toLowerCase() === defLang) {
      const storeLangs = this.f.languages();
      if (!storeLangs) {
        return false;
      }
      let reqLang = null;
      for (let i = 0; i < storeLangs.length; i++) {
        const sl = storeLangs[i];
        if (!sl) continue;
        const slLower = String(sl).toLowerCase();
        if (slLower === defLang || !slLower.startsWith(defLang + '-')) continue;
        if (!reqLang) reqLang = new Language(primary.code, null, { caseInsensitive: true });
        if (reqLang.matches(new Language(sl, null, { caseInsensitive: true }), LanguagePartType.REGION)) {
          return false;
        }
      }
      return true;
    }
    return false;
  }

  async _designations(context, displays) {
    const c = await this._ensure(context);
    if (!c) return;
    if (!c.desigs && c.displayOnly && !this._supplementCanConflictDisplayOnly(c.code)) {
      // a page whose response shows displays only (see processSelection / prefetchCodes)
      this._displayOnly(c, displays);
      return;
    }
    this._needDesigs(c);
    const display = (c.row.display || '').trim();
    const lang = this._displayLanguageOf(c);
    if (display) displays.addDesignation(true, 'active', lang, null, display);
    for (const d of this._ordered(c.desigs)) {
      const use = this._useOf(d);
      // an item that says what the display designation says (its text, in its language, as the
      // preferred designation) is that designation: not listed again (the item stays for search)
      if (display && d.active && d.term.trim() === display && d.language === lang && use && use.code === DesignationUse.DISPLAY.code) continue;
      displays.addDesignation(false, d.active ? 'active' : 'inactive', d.language, use, d.term.trim());
    }
    this._listSupplementDesignations(c.code, displays);
  }

  /**
   * A designation's use as it is reported (map: the stored use -> the reported one): the item's use
   * (compatibility.designationUse source); for a preferred item without one (or whose use is not
   * reported), preferredForLanguage; else none
   */
  _useOf(d, map = useCoding) {
    if (d.use && this.store.compat.designationUse === 'source') return map(d.use);
    return d.preferred ? { ...DesignationUse.DISPLAY } : null;
  }

  /**
   * The language of the display designation (README.md "The display designation"):
   * code_system.default_language, else en. No item is consulted (an item with the display's text may
   * be a translation: LOINC LP7786-9 "CHEM")
   */
  _displayLanguageOf(c) {
    void c;
    return this.store.defaultLanguage || this.defLang();
  }

  /** the display as the one designation, plus supplement designations */
  _displayOnly(c, displays) {
    const d = ((c.row && c.row.display) || '').trim();
    if (d) displays.addDesignation(true, 'active', this._displayLanguageOf(c), null, d);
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

  /**
   * The usual path's whole-system walk (expand.js includeCodeAndDescendants from each root): a
   * hierarchy given as explicit closure pairs (LOINC) has no tree to walk, so every concept; a file
   * without a hierarchy, its listed concepts in the expansion order; otherwise the concepts without
   * a parent, the active ones with compatibility.wholeSystemIncludeActiveOnly
   */
  _roots() {
    const S = this.store;
    if (S.expansionLimits.wholeSystem === 'refuse') throw this._wholeSystemRefusal();
    if (S.hierarchy && S.closure != null) {
      const ord = this.engine._order;
      if (ord && ord.hasWalk) return ord.walk;
      return ord ? this.engine._ordered(S.all()) : S.all().toArray();
    }
    if (!S.hierarchy) {
      const b = S.listed(this._stats()) || S.all();
      return this.engine._order ? this.engine._ordered(b) : b.toArray();
    }
    const hasParent = S.getSet(KIND.hasProp, S.hierarchy.id, 0);
    const base = S.compat.wholeSystemIncludeActiveOnly ? S.active() : S.all();
    let roots = RoaringBitmap32.andNot(base, hasParent);
    const listed = S.listed(this._stats());
    if (listed) roots = RoaringBitmap32.and(roots, listed);
    return roots.toArray();
  }

  async iteratorAll() {
    if (this.store.expansionLimits.wholeSystem === 'refuse') throw this._wholeSystemRefusal();
    const ids = (this.store.listed(this._stats()) || this.store.all()).toArray();
    return { ids, pos: 0, total: ids.length };
  }

  async nextContext(iter) {
    if (!iter) {
      if (this.store.expansionLimits.wholeSystem === 'refuse') throw this._wholeSystemRefusal();
      return null;
    }
    if (iter.pos >= iter.ids.length) return null;
    if (!iter.loaded || iter.pos >= iter.loaded) {
      const batch = Array.from(iter.ids.slice(iter.pos, iter.pos + CHUNK), (id) => this._concept(id));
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
   * rows give its parents), so the walk reaches them too. A file with more than one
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

  async extendLookup(context, props, params, txParams) {
    if (!this._trace) await this._extendLookup(context, props, params, txParams);
    else await this._trace.spanAsync('lookup properties', 'rows', this.system(), () => this._extendLookup(context, props, params, txParams));
  }

  /**
   * $lookup's properties (README.md "Properties"): the upstream-copy steps of compatibility first
   * (the copyright, typed designations), then every reported value in the one order of the
   * comparator (_propertyValues)
   */
  async _extendLookup(context, props, params) {
    const c = await this._ensure(context);
    if (!c) return;
    // compatibility.lookupListsCopyright: the code system's copyright notice as a property
    if (this.store.copyright != null) this._addStringProperty(params, 'property', 'copyright', this.store.copyright);
    // compatibility.typedDesignationsInLookup: each item with a use again, as a designation with its use's code
    if (this.store.compat.typedDesignationsInLookup) this._typedDesignations(c, props, params);
    // worked out, and emitted, with the request's pauses: a concept can have tens of thousands
    // of values (LOINC's LP248770-2: 31,000 children)
    const values = await this._pausing(collectPropertyValuesG(this, c, props, false));
    const pause = this._pause();
    for (let i = 0; i < values.length; i++) {
      if (pause && i > 0 && i % settings.lookupChunk === 0) await pause();
      values[i].emit(params);
    }
    this._appendNotSelectable(c, props, params);
  }

  _appendNotSelectable(c, props, params) { appendNotSelectable(this, c, props, params); }
  _propertyValues(c, props, forExpansion) { return collectPropertyValues(this, c, props, forExpansion); }
  _linkKey(d, l, code) { return linkKey(this.store, d, l, code); }
  _literalKey(d, r) { return literalKey(this.store, d, r); }
  _typedDesignations(c, props, params) { typedDesignations(this, c, props, params); }

  /**
   * The properties this system reports ({code, uri, type}), for expansion.property: each row that
   * has a uri and can be reported (none where compatibility.expansionDeclaresProperties is false)
   */
  propertyDefinitions() { return this.f.propDefs; }

  /**
   * Properties of a concept for an expansion (ValueSet contains.property): the values $lookup
   * reports, for the rows the request names (in its order) or * (expansion_rank first), and every
   * row with expansion 'always'; read only when the request asks for properties (expand.js passes
   * the names; none = nothing is read).
   */
  async properties(context, names) {
    const wanted = names !== undefined
      ? ((names || []).filter((p) => p !== 'definition').length ? names.filter((p) => p !== 'definition') : null)
      : this._propertiesWanted;
    const always = [...this.store.catalog.values()].some((d) => d.expansion === 'always');
    if (!wanted && !always) return [];
    const c = await this._ensure(context);
    if (!c) return [];
    return formatExpansionProperties(this, c, wanted);
  }

  /** $translate over an implicit map (implicit-resources.js) */
  async getTranslations(map, coding, target, reverse) {
    const translations = getTranslations(this, map, coding, target, reverse);
    // this code system's maps are its content too (SNOMED CT's associations, say): its statement,
    // when they give a translation (#546). (A target in another code system: translate.js)
    if (translations.some((t) => t.code)) this._noteContent();
    return translations;
  }

  // ---- filters --------------------------------------------------------------------------------

  /**
   * fn() (a compile), again after evaluating what it needs evaluated first: ECL that only main's
   * (async) evaluator answers (sct-main-ecl.js NeedsMainEcl, withMainEcl), each expression once,
   * kept for this request (_mainEclPins)
   */
  async _compiled(fn) {
    try {
      return fn();
    } catch (e) {
      if (!e || !e.needsMainEcl) throw e;
      return require('./sct-main-ecl').withMainEcl(fn, this.opContext, this._mainEclPins(), e);
    }
  }

  /** the results of main's ECL this request has resolved (sct-main-ecl.js mainEclResult) */
  _mainEclPins() {
    return this._mainEclKept || (this._mainEclKept = new Map());
  }

  _compiler(stats) {
    const provider = this;
    let lang;
    // lang: the language of a filter that reads designations (README.md "What a row reads": the
    // text-search language), chosen when one asks for it, so that another filter or ECL does not
    // list the file's languages
    const term = { store: this.store, grammar: this.grammarRules, layers: this.layers, mainEcl: this._mainEclPins(),
      eclBudget: EclBudget.of(this.opContext),
      get lang() { return lang === undefined ? (lang = provider._regexLanguage()) : lang; } };
    return new Compiler(term, { stats: stats || this._stats() });
  }

  /** the language a filter that reads designations searches: the text-search language (_searchLanguage) */
  _regexLanguage() {
    return this._searchLanguage(null).language.toLowerCase().split('-')[0];
  }

  /**
   * The language a text filter searches (README.md "Text search language"): with
   * search.supplementsChooseLanguage (the default), CodeSystemProvider.searchLanguage over what the
   * request asked for (the file's and the supplements' languages); without, the first language the
   * filter context names that the file has names in (_fileSearchLanguage)
   * @returns {Language}
   */
  _searchLanguage(prep) {
    const sp = this.store.search || {};
    if (sp.supplementsChooseLanguage === false) {
      const languages = prep ? prep.languages : this._requestedLangs;
      const named = ((languages && languages.languages) || []).filter((l) => l && l.language);
      const code = this._fileSearchLanguage(named.map((l) => l.language));
      // the request's own Language when it is the one chosen (its region and the rest kept)
      return named.find((l) => l.language.toLowerCase() === code) || new Language(code);
    }
    return this.searchLanguage((prep && prep.languages) || this._requestLangs || this.opContext.langs || null);
  }

  /**
   * The first language named (each as tx/sct/languages.js languageBytesFor has it: Norwegian under
   * either "no" or "nb"/"nn") that the file has names in; else the file's default language
   * (code_system default_language), if it has names in it, or has none at all; else the file's
   * language with the lowest language byte.
   * @param {string[]} named language codes or tags, in the request's order
   * @returns {string} a primary language subtag
   */
  _fileSearchLanguage(named) {
    const present = textLanguages(this.store);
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
      // a filter that is understood but can't be evaluated says why, as main's providers do (SNOMED
      // CT concept in a language reference set): with false, $validate-code would say the filter
      // isn't understood, where $expand gives the reason
      // and so does a value that can't be what the filter takes (SNOMED CT: a concept id that isn't
      // an SCTID, an expressions value that isn't true or false)
      // a regex filter whose value isn't a valid regex is understood: filter() refuses it
      // (INVALID_REGEX, 422), as main's providers do
      if (e.invalidRegex) return true;
      if (e.nonConceptRefSet || e.badConceptId || e.badBoolean) {
        throw this.filterError(e, prop, op, value);
      }
      // and an error that stops the request (out of time - the request's, or its ECL's - or memory)
      // is the answer, not "not understood"
      if (e && e.cause === 'too-costly') throw e;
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
   * (displayLanguage, else Accept-Language). Kept for the request's later filters too: a filter
   * that reads designations searches one of them (_regexLanguage).
   */
  async getPrepContext(iterate, languages = null) {
    if (languages) this._requestLangs = languages;
    // what the request named, or null (the filter context's languages: _searchLanguage)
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
    prep.specs.push({ prop, op, value, node });
    return null;
  }

  // ---- codes in their own right read through an identifier scheme (aliases.js) ---

  _aliasReads(prop, op) { return aliasReads(this.store, prop, op); }
  _aliasHolds(spec, scheme, conceptCode) { return aliasHolds(this.store, spec, scheme, conceptCode); }
  _aliasListingSchemes(specs) { return aliasListingSchemes(this.store, specs); }
  async _aliasEntries(specs) { return aliasEntries(this, specs); }
  _aliasMember(set, c) { return aliasMember(this, set, c); }
  _composeHasAliasCodes(includes, excludes) { return composeHasAliasCodes(this, includes, excludes); }

  /** errors as the upstream provider reports them; a grammar may wrap them (SNOMED ECL) */
  filterError(e) {
    if (e.unsupported) return new Error(`The filter is not supported: ${e.message}`);
    if (e.invalidRegex) return this.invalidRegexIssue(...e.invalidRegex);
    if (e.notUnderstood) {
      // a filter no filter row understands: a 4xx, as main's providers since #383
      return new Issue('error', 'not-supported', null, 'FILTER_NOT_UNDERSTOOD',
        this.opContext.i18n.translate('FILTER_NOT_UNDERSTOOD', this.opContext.langs, e.notUnderstood), 'vs-invalid', 422);
    }
    // a filter that cannot be evaluated for its value (a reference set of descriptions in concept in): a 400
    if (e.invalid) return new Issue('error', 'invalid', null, null, e.message, 'vs-invalid').handleAsOO(400);
    return e;
  }

  /**
   * A text filter (README.md "Text search"): refused, TEXT_SEARCH_NOT_SUPPORTED, for a file without
   * meta search; otherwise one language (_searchLanguage), the file's names in it (Store.searchText,
   * text-index.js), and the codes a supplement in use gives a matching name in that language that
   * the file's own search does not find (_supplementSearchCodes), among the search's candidates. A
   * supplement that adds codes is noted on the filter context (prep.usedSupplements), for
   * used-supplement.
   */
  async searchFilter(prep, filter, sort) {
    if (!this.store.search) return super.searchFilter(prep, filter, sort);
    const text = typeof filter === 'string' ? filter : (filter && filter.filter) || '';
    const node = { t: 'search', text };
    const searchLang = this._searchLanguage(prep);
    node.lang = (searchLang.language || this.defLang() || 'en').toLowerCase();
    let n = node;
    if (this.supplements && this.supplements.length && filter && typeof filter.passes === 'function') {
      const sources = new Map();
      const codes = await this._supplementSearchCodes(filter, searchLang, sources);
      if (codes.size) {
        const base = (await this._pausing(this.store.searchTextG(text, this._stats(), node.lang))) || new RoaringBitmap32();
        const ids = [];
        const seen = new Set();
        const cands = searchCandidates(this.store, this._stats());
        const idsOf = this.store.resolveCodes([...codes].map((c) => this.normaliseCode(c)), this._stats());
        for (const code of codes) {
          const id = idsOf.get(this.normaliseCode(code));
          if (id == null || base.has(id) || (cands && !cands.has(id)) || seen.has(id)) continue;
          seen.add(id);
          ids.push(id);
          CodeSystemProvider.noteSupplementUsed(prep, sources.get(code));
        }
        if (ids.length) {
          // codes only a supplement's text matches: after the file's matches, in the supplement's order
          prep.searchExtras = ids;
          n = { t: 'or', items: [node, { t: 'ids', ids }] };
        }
      }
    }
    prep.nodes.push(n);
    prep.searchText = text;
    prep.searchLang = node.lang;
    return null;
  }

  /** a text-index.js search step, pausing at its pause points (the request's checkAndYield) */
  _pausing(g) {
    const pause = this._pause();
    if (pause) return runPausing(g, pause);
    let r = g.next();
    while (!r.done) r = g.next();
    return Promise.resolve(r.value);
  }

  /** the order of text-search results (text-index.js search), then a supplement's codes */
  async _searchOrder(bm, text, extras = null, lang = null) {
    const out = [];
    for (const id of (await this._pausing(searchG(this.store, text, lang || 'en', this._stats()))).ids) if (bm.has(id)) out.push(id);
    if (extras && extras.length) for (const id of extras) if (bm.has(id)) out.push(id);
    return out;
  }

  async executeFilters(prep) {
    if (!this._trace) return this._executeFilters(prep);
    return this._trace.spanAsync('evaluate filters', 'set', this.system(), () => this._executeFilters(prep));
  }

  async _executeFilters(prep) {
    if (!prep.nodes.length) return [];
    if (prep.forIterate && prep.specs.length > 0 && prep.specs.every((sp) => sp.node.t === 'layer')
      && !prep.specs.some((sp) => isEnumerableLayer(sp.node))) {
      const sp = prep.specs[0];
      throw this.filterError(notUnderstood(sp.prop, sp.op, sp.value));
    }
    // within the listed concepts, as processSelection's includes are (compile.js domain: an
    // unlisted concept is never selected by a filter)
    const node = this._compiler().domain(prep.nodes.length === 1 ? prep.nodes[0] : { t: 'and', items: prep.nodes });
    if (prep.forIterate) {
      if (prep.searchText != null) {
        const bm = await this.engine.evaluateAsync(node, this._trace, this._pause());
        prep.filters = [new V2FilterSet(bm, { node, ids: await this._searchOrder(bm, prep.searchText, prep.searchExtras, prep.searchLang), expressionsFalse: prep.expressionsFalse })];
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
    // codes in their own right of an identifier scheme a filter lists by its alias value
    if (prep.forIterate && this.store.aliasSchemes.length) prep.filters[0].extra = await this._aliasEntries(prep.specs);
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
    if (set.pos >= set.baseSize) {
      const e = set.extra[set.pos - set.baseSize];
      set.current = this._aliasConcept(e.id, e.code, e.scheme);
      return true;
    }
    const off = set.pos - set.bufStart;
    if (off >= set.buf.length || set.pos < set.bufStart) {
      const ids = set.ids ? set.ids.slice(set.pos, set.pos + CHUNK) : Array.from(set.bm.rangeUint32Array(set.pos, CHUNK));
      set.buf = ids.map((id) => this._concept(id));
      if (set.displayOnly === true) {
        for (const c of set.buf) if (!c.desigs) c.displayOnly = true;
      } else if (set.displayOnly === false) {
        for (const c of set.buf) if (c.displayOnly) c.displayOnly = false;
      }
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
    const compat = this.store.compat;
    // compatibility.filterUnknownCodeMessageId: the reason for a code a value-set filter check cannot locate
    if (!r.context) return compat.filterUnknownCodeMessageId ? this._message(compat.filterUnknownCodeMessageId, code) : r.message;
    if (await (r.context.alias ? this._aliasMember(set, r.context) : this._member(set, r.context.id))) return r.context;
    // compatibility.filterRejectMessageId: the reason for a located code the clause does not select
    return compat.filterRejectMessageId ? this._message(compat.filterRejectMessageId, code) : null;
  }

  async filterCheck(prep, set, concept) {
    const c = await this._ensure(concept);
    return c.alias ? this._aliasMember(set, c) : this._member(set, c.id);
  }

  /** is the concept in the filter set? Worked out with the request's pauses and limits (Engine.containsAsync) */
  async _member(set, id) {
    if (set.bm) return set.bm.has(id);
    if (set.ids) {
      set.bm = new RoaringBitmap32(set.ids);
      return set.bm.has(id);
    }
    return this.engine.containsAsync(set.node, id, this._trace, this._pause());
  }

  async filterFinish() { }

  // ---- processSelection (whole single-system composes) ----------------------------------------

  // not for a system with an expansion limit (expansionLimits.maxCodes): expand.js's usual path
  // counts the codes against it
  handlesSelecting() { return !(this.expandLimitation() > 0); }

  /**
   * cs-api processSelection (expand.js processCodes): the page of the whole compose, with the
   * selection's total. offset -1 = from the start; count -1 = to the end, 0 = the total only.
   * context.valueSet ({ url, version }) is the value set the compose belongs to; it names a refusal.
   * @returns {{sets: V2FilterSet[], total: number, notClosed: boolean}|null} null = not handled
   *   (expand.js takes its usual path)
   */
  /**
   * whether an include filter names a code the code system doesn't have (expand.js
   * #filterNamesUnknownCode: filterConceptCodes - the value, or for `in`, any code of its list,
   * and for SNOMED CT moduleId and attribute filters, their codes)
   */
  async _namesUnknownConcept(includes) {
    for (const cset of includes) {
      for (const fc of cset.filter || []) {
        for (const code of (fc.value ? this.filterConceptCodes(fc.property, fc.op, fc.value) : [])) {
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
    // codes in their own right read through an identifier scheme: the usual path lists and checks them
    if (this._composeHasAliasCodes(includes, excludes)) return null;
    // listed codes (an exclude's concept list) are resolved by the code as written. One that
    // locate() would read otherwise (normalised, or an expression) is left to the usual path
    for (const cset of [...includes, ...excludes]) {
      for (const cc of cset.concept || []) {
        if (!this._plainListedCode(cc.code)) return null;
      }
    }
    // a code an include lists that the file doesn't have: the usual path reports it (an
    // expansion-issue warning, or 422 with errorsForInvalidCodes), as for a filter on one
    const listedCodes = includes.flatMap((cset) => (cset.concept || []).map((cc) => cc.code));
    if (listedCodes.length > 0) {
      for (const id of this._compiler().ids(listedCodes).values()) {
        if (id == null) return null;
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
      // expansionLimits.wholeSystem refuse: the whole system is not listed (count=0 of the one
      // include is counted: the usual path asks countAllCodes)
      if (e.wholeSystemRefused) {
        if (count === 0 && includes.length === 1 && !excludes.length) return null;
        throw this._wholeSystemRefusal();
      }
      if (e.supplementNotEnumerable) {
        throw new Issue('error', 'not-supported', e.filterPath || null, 'FILTER_NOT_UNDERSTOOD',
          this.opContext.i18n.translate('FILTER_NOT_UNDERSTOOD', (params && params.HTTPLanguages) || this.opContext.langs, e.notUnderstood), 'vs-invalid', 422);
      }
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
    const ib = context && context.importBound;
    const bounded = !!(ib && count < 0 && result.complete && result.total >= ib.totalCutoff);
    const effectiveCount = bounded ? ib.pageEnd : count;
    const page = result.page(start, effectiveCount);
    const set = new V2FilterSet(null, { ids: page, total: result.complete ? result.total : null });
    // the page's rows, and its designations only when the response can use them: one
    // statement each. An English-or-default request without includeDesignations/designation
    // shows the display only, so the designation rows are not read (for unpaged/imported
    // selections with count < 0 as well, via set.displayOnly in filterMore).
    const needDesignations = !TxParameters.prototype.showsDisplayOnly.call(params || {}, this.opContext.langs)
      || !!(typeof this._displayOnlyNeedsDialects === 'function' && this._displayOnlyNeedsDialects());
    if (effectiveCount >= 0) {
      const concepts = page.map((id) => this._concept(id));
      if (!needDesignations) {
        for (const c of concepts) if (!c.desigs) c.displayOnly = true;
      } else {
        for (const c of concepts) if (c.displayOnly) c.displayOnly = false;
      }
      // in slices of PAGE_ROWS with a pause between: a whole-system page (count=-1) is 100,000s of rows
      const pause = this._pause();
      const prefetchParents = this.hasParents();
      const fetch = async () => {
        for (let i = 0; i < concepts.length; i += PAGE_ROWS) {
          if (i && pause) await pause();
          const slice = i === 0 && concepts.length <= PAGE_ROWS ? concepts : concepts.slice(i, i + PAGE_ROWS);
          this._loadRows(slice, needDesignations);
          if (prefetchParents) {
            const needParents = slice.filter((c) => c.parentCode === undefined);
            for (const c of needParents) c.parentPeers = needParents;
          }
        }
      };
      if (trace) await trace.spanAsync('fetch page rows (' + concepts.length + ')', 'rows', this.system(), fetch);
      else await fetch();
      set.buf = concepts;
      set.bufStart = 0;
    } else {
      set.displayOnly = !needDesignations;
    }
    set.complete = result.complete;
    set.result = result;
    if (trace) trace.annotate({ codesReturned: page.length, total: result.complete ? result.total : null });
    // count=0 on the whole system: what expand.js asks the built-in provider for (countAllCodes), not
    // the walk's count (SNOMED CT's walk does not reach the inactive concepts): every code, or the
    // active ones when the compose or activeOnly leaves the inactive ones out (A9). Not with
    // excludeNotForUI, which expand.js doesn't count this way either (no provider counts abstract codes)
    // (RxNorm: its whole system is the RXNCONSO concepts, a set, not the walk)
    const whole = result.wholeSystem || (this.store.readingValues('unlisted').length > 0 && includes.length === 1 && !excludes.length
      && ['filter', 'concept', 'valueSet'].every((k) => !(includes[0][k] || []).length));
    const total = count === 0 && whole && !(params && params.excludeNotForUI)
      ? await this.countAllCodes(excludeInactive || !!(params && params.activeOnly)) : result.total;
    return {
      sets: [set],
      total: result.complete ? total : -1,
      notClosed: await this._selectionNotClosed(includes, excludes),
      ...(bounded ? { truncatedByBound: true } : {})
    };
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
        specs: filters.map((f) => ({ prop: f.property, op: f.op, value: f.value })),
        expressionsFalse: filters.some((f) => f.property === 'expressions' && String(f.value) === 'false'),
        supplementOnly: filters.length > 0 && filters.every((f) => this._isSupplementFilter(f))
      };
      return filters.length > 0 && await this.filtersNotClosed(prep);
    };
    if (!this.isNotClosed()) return false;
    for (const cset of includes) {
      // (an include that lists codes, and has no filter, is neither: its codes are a closed list)
      if ((!(cset.filter || []).length && !(cset.concept || []).length) || await open(cset)) return true;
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

// ---- factory -------------------------------------------------------------------------------

/**
 * The grammars this reader implements (meta grammar): name -> the factory class that serves files
 * with it (index.js registers snomed.js). A file without a grammar has plain codes.
 */
class SqliteV2Factory extends CodeSystemFactoryProvider {
  /** the code grammar this factory implements (meta grammar; null: plain codes) */
  static grammar = null;

  constructor(i18n, file, opts = {}) {
    super(i18n);
    this.file = file;
    this.opts = opts;
  }

  async load() {
    this.store = openStore(this.file, this.opts);
    try {
      // a file whose codes have a grammar this factory does not implement (index.js GRAMMARS)
      if (this.store.grammar !== this.constructor.grammar) {
        const g = this.store.grammar;
        throw new Error(`${this.file}: ${g == null ? 'its codes are plain codes, not' : `its codes are in the grammar ${g}, not`} ${this.constructor.grammar == null ? 'plain codes' : 'the grammar ' + this.constructor.grammar} (meta grammar), which this provider serves`);
      }
      // the grammar's filter rules (snomed.js), or none
      this.grammarRules = this.constructor.grammarRules || {};
      // implicit value set templates: the grammar form only where the grammar answers it
      for (const t of this.store.implicitValueSets) {
        if (t.grammar !== undefined && !(this.constructor.implicitValueSetGrammars || []).includes(t.grammar)) {
          throw new Error(`${this.file}: meta implicitValueSets names the grammar form ${t.grammar}, which this server does not implement`);
        }
      }
      // meta order.expansion: concept ids, the stored order (ix_order), or the code
      const words = this.store.orderWords('expansion');
      if (words.length !== 1) {
        throw new Error(`${this.file}: meta order.expansion ${JSON.stringify(words)}: this server orders expansions by one word`);
      }
      const order = words[0] === 'stored' ? this._systemOrder()
        : words[0] === 'code' ? require('./orders').codeOrder(this.store) : null;
      this.engine = new Engine(this.store, order ? { ...this.opts, order } : this.opts);
      // text-search ties by the stored order read the same arrays
      if (order && words[0] === 'stored') this.store.ordinal = (id) => order.rank[id];
      this.layers = new SupplementLayers(this.store);
      this.propDefs = propertyDefinitionsFor(this.store);
      // data, not cache: read once when the file loads
      this._langs = this.store.languages();
      this._titles = this.store.meta.has('titles') ? JSON.parse(this.store.meta.get('titles')) : null;
      this._compiledTemplates = compileTemplates(this.store.implicitValueSets);
      // what the file loads without, and answers differently for: Library.loadSqliteV2 logs these
      this.loadWarnings = [];
      if (this.store.hierarchy && !this.store.meta.has('ix.ix_set.hierarchyIsTree')) {
        this.loadWarnings.push(`${this.file} was written by an earlier version of the importers (no meta ix.ix_set.hierarchyIsTree): `
          + 'its expansions are listed flat, never nested (hasParents). Re-import it from the release with tx-import');
      }
    } catch (e) {
      this.store.close();
      throw e;
    }
  }

  /** the stored answer order (orders.js): arrays stored in the file (ix_order), read lazily, array by array */
  _systemOrder() {
    const t0 = Date.now();
    const order = this.store.systemOrder();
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
  // compatibility.lookupNameIsTitle: code_system.name or the title (a title of the requested
  // language from meta titles first; no title: the name; no name: the system)
  _csName() { return this.store.cs.name || this.store.system; }
  _csTitle(langs = null) {
    const titles = this._titles;
    if (titles && langs) {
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
  lookupName(langs = null) { return this.store.compat.lookupNameIsTitle ? this._csTitle(langs) : this._csName(); }
  defLang() { return 'en'; }
  /** the listed concepts (README.md "Concept status": not the unlisted ones) */
  totalCount() {
    const l = this.store.listed();
    return l ? l.size : this.store.conceptCount;
  }
  /** what the stored CodeSystem resource declares (versionAlgorithmString / versionAlgorithmCoding), else null */
  versionAlgorithm() {
    if (this._resourceAlgorithm === undefined) {
      const r = this._resource();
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
   * it too): with meta version.partial, the version before the separator
   */
  getPartialVersion() {
    const v = this.version();
    const sep = this.store.versionRule.partial;
    return sep && v.includes(sep) ? v.substring(0, v.indexOf(sep)) : null;
  }

  describeVersion(v) {
    // meta version.describe release-date: this file's version is described by its release date (DD-Mon YYYY)
    const rd = this.store.cs.release_date;
    if (this.store.versionRule.describe === 'release-date' && v === this.version() && /^\d{4}-\d{2}-\d{2}/.test(rd || '')) {
      const { formatDateMMDDYYYY } = require('../../library/utils/utilities');
      return formatDateMMDDYYYY(rd.substring(5, 7) + rd.substring(8, 10) + rd.substring(0, 4));
    }
    return super.describeVersion(v);
  }

  /** designation languages: data read at load */
  languages() { return this._langs; }

  /**
   * The link a page gives a code (meta codeLink, README.md "Code links"): the template with the
   * code, URI-encoded; none without one. The `snomed` grammar gives SNOMED CT's (snomed.js).
   */
  codeLink(context) {
    const template = this.store.codeLink;
    if (!template || !context || !context.code) {
      return undefined;
    }
    return template.split('{code}').join(encodeURIComponent(context.code));
  }

  async build(opContext, supplements) {
    this.recordUse();
    return new SqliteV2Provider(opContext, supplements, this);
  }

  /**
   * The file's implicit value sets (meta implicitValueSets, README.md "implicitValueSets"): the first
   * template whose url (with {v}) and v match the URL; a grammar template is the grammar's
   */
  async buildKnownValueSet(url, version) {
    for (const t of this._compiledTemplates || this.store.implicitValueSets) {
      if (t.grammar !== undefined) {
        const vs = await this.grammarValueSet(t.grammar, url, version);
        if (vs) return vs;
        continue;
      }
      if (version && version !== this.version()) continue;
      const vs = this._templateValueSet(t, url);
      if (vs !== undefined) return vs;
    }
    return null;
  }

  /** a grammar's implicit value sets (snomed.js); none here */
  async grammarValueSet() { return null; }

  _templateValueSet(t, url) { return templateValueSet(this, t, url); }

  hasImplicitConceptMaps(source, targetBase) {
    return hasImplicitConceptMaps(this.store, this.system(), source, targetBase);
  }

  async findImplicitConceptMaps(conceptMaps, source, sourceVersion, dest, code = null) {
    findImplicitConceptMaps(this, conceptMaps, source, sourceVersion, dest, code);
  }

  async findImplicitConceptMap(url, version) {
    return findImplicitConceptMap(this, url, version);
  }

  async close() { this.store.close(); }
}

module.exports = { SqliteV2Provider, SqliteV2Factory, V2Concept, V2FilterSet, FilterError };
