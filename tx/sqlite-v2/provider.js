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
const { CodeSystemFactoryProvider, CodeSystemProvider } = require('../cs/cs-api');
const { BaseCSServices } = require('../cs/cs-base');
const { Language } = require('../../library/i18n/languages');
const { openStore, KIND, primaryLang } = require('./store');
const { Engine } = require('./engine/engine');
const { Compiler, FilterError, notUnderstood, isEnumerableLayer, pidsOf } = require('./engine/compile');
const { cmpCodeNumber, cmpBinary, searchG, textLanguages, searchCandidates } = require('./text-index');
const { DesignationUse } = require('../library/designations');
const { VersionUtilities } = require('../../library/fhir/version-utilities');
const { SupplementLayers } = require('./layers');
const { RoaringBitmap32 } = require('roaring-js');
const { runAsync: runPausing } = require('./engine/evaluate');
const { SupplementTextIndex } = require('../library/supplement-text-index');
const { languageByte, languageCode, languageBytesFor } = require('../sct/languages');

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

/** two sort keys (_linkKey, _literalKey) compared element by element */
const cmpKeys = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i], y = b[i];
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const r = typeof x === 'object' ? x.cmp(y) : cmpBinary(String(x), String(y));
    if (r) return r;
  }
  return 0;
};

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
   * whether an expansion may nest a row under its parent: the file has a hierarchy and does not say
   * compatibility.expansionNeverNests (README.md "compatibility"); expand.js then lists the rows flat
   */
  hasParents() { return !!this.store.hierarchy && !this.store.compat.expansionNeverNests; }
  isNotClosed() { return !!this.store.notClosed; }
  /** code_system.hierarchy_meaning (CodeSystem.hierarchyMeaning); null: not said, which is is-a ($subsumes refuses any other) */
  hierarchyMeaning() { return this.store.cs.hierarchy_meaning || null; }
  contentMode() { return this.store.cs.content || 'complete'; }
  versionAlgorithm() { return this.f.versionAlgorithm(); }
  /**
   * Whether a requested version (criteria) matches the file's (meta version.match): exact, or with
   * prefix any non-empty start of it
   */
  versionMatches(criteria, version = this.version()) {
    if (criteria === version) return true;
    return this.store.versionRule.match === 'prefix' && !!criteria && String(version).startsWith(criteria);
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
  mandatoryExpansionProperties() { return [...this.store.catalog.values()].filter((d) => d.expansion === 'always').map((d) => d.name); }

  /**
   * Whether a request's property list reports a catalog row (README.md "Which rows are reported"):
   * never an internal, record or language row; $lookup: with no list the rows with lookup default,
   * else the rows named (fhir_code, code or an also_asked_as name, ASCII case-insensitive), and
   * with * every row with lookup default or named; expansions (forExpansion): the rows named or *
   * with expansion asked or always, and every always row
   */
  _reportsDef(d, props, forExpansion = false) {
    if (d.internal || d.shape === 'record' || d.role === 'language') return false;
    if (forExpansion) {
      if (d.expansion === 'never') return false;
      if (d.expansion === 'always') return true;
      if (!props || !props.length) return false;
      return props.some((p) => p === '*' || this._names(d).includes(String(p).toLowerCase()));
    }
    if (d.lookup === 'never') return false;
    if (!props || props.length === 0) return d.lookup === 'default';
    return props.some((p) => {
      if (p === '*') return true;
      const low = String(p).toLowerCase();
      return this._names(d).includes(low)
        || (d.shape === 'mapping' && low.endsWith('.details') && this._names(d).includes(low.slice(0, -8)));
    });
  }

  /** the names a row is asked for by, lower case */
  _names(d) {
    if (!d._names) d._names = [...new Set([d.name, ...d.alsoAskedAs].map((n) => n.toLowerCase()))];
    return d._names;
  }

  /**
   * a property's value as reported: a boolean where the catalog says (true_value), else the value in
   * the form and with the parts property.presentation names; without one, a link's target code and a
   * literal's value in the form its fhir_type gives (_literalValue)
   */
  _addReported(params, d, value, display, isLiteral = false) {
    const pr = d.presentation;
    if (d.trueValue != null) {
      params.push({ name: 'property', part: [{ name: 'code', valueCode: d.name }, { name: 'value', valueBoolean: String(value) === d.trueValue }] });
      return;
    }
    const node = !isLiteral && (d.kind === 'concept' || d.shape === 'link' || d.shape === 'both');
    const form = pr && pr.value ? pr.value : null;
    const v = form === 'display' ? { valueString: display || String(value) } : form === 'string' ? { valueString: String(value) }
      : form === 'coding' ? { valueCoding: { system: this.system(), code: String(value), ...(display ? { display } : {}) } }
        : form === 'code' || node ? { valueCode: String(value) } : this._literalValue(d, value);
    const parts = [{ name: 'code', valueCode: d.name }, { name: 'value', ...v }];
    for (const p of (pr && pr.parts) || []) {
      if (p === 'description' && display) parts.push({ name: 'description', valueString: display });
      else if (p === 'code-display') parts.push({ name: 'code-display', valueString: this._propertyDisplay(d) });
      else if (p === 'partCode') parts.push({ name: 'partCode', valueCode: String(value) });
    }
    params.push({ name: 'property', part: parts });
  }

  /**
   * A literal value in the form of its property's fhir_type: code, string, integer, decimal,
   * boolean, dateTime (an 8-digit date written YYYY-MM-DD); date as dateTime (a concept property
   * has no date value: OMOP's valid-start-date, as cs-omop.js reports it)
   */
  _literalValue(d, value) {
    switch (d.type) {
      case 'code': return { valueCode: String(value) };
      case 'integer': return { valueInteger: Math.round(Number(value)) };
      case 'decimal': return { valueDecimal: Number(value) };
      case 'boolean': return { valueBoolean: value === 1 || value === true || value === '1' || value === 'true' };
      case 'date':
      case 'dateTime': {
        const t = String(value);
        return { valueDateTime: /^\d{8}$/.test(t) ? t.substring(0, 4) + '-' + t.substring(4, 6) + '-' + t.substring(6, 8) : t };
      }
      default: return { valueString: String(value) };
    }
  }

  /**
   * What a property is called (the code-display part): property.display, else the display of the
   * concept of the file whose code is the property's code (a SNOMED CT attribute), else its code
   */
  _propertyDisplay(d) {
    if (d.display) return d.display;
    if (d._conceptDisplay === undefined) {
      const id = d.conceptId != null ? d.conceptId : this.store.idOf(d.code);
      const row = id != null ? this.store.conceptRows([id]).get(id) : null;
      d._conceptDisplay = row && row.display ? row.display : null;
    }
    return d._conceptDisplay || d.code;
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
        // the items of a use whose items are a property's values (item_use.as_property) are not designations
        const skip = this.store.propertyUseIds;
        const opts = this._designationRowOpts();
        const d = this.store.designationRows(nd, st, skip.length ? { ...opts, skipUses: skip } : opts);
        for (const c of concepts) if (!c.desigs) c.desigs = d.get(c.id) || [];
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
    for (const c of peers) c.peers = peers;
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
    return () => oc.checkAndYield('sqlite-v2');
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
    // compatibility.unknownCodeMessage: the reason for a code the system does not have
    if (!c) return { context: null, message: this._message(this.store.compat.unknownCodeMessage, code) };
    if (!c.row) this._loadRows([c], false);
    return { context: c, message: null };
  }

  normaliseCode(code) { return String(code); }

  /**
   * expansionLimits.wholeSystem refuse (README.md "expansionLimits"): 500, exception, the text of
   * compatibility.wholeSystemRefusalMessage ({system} filled in) or the plain one, repeated as the
   * issue's diagnostics (as the server reports a provider's thrown error)
   */
  _wholeSystemRefusal() {
    const msg = (this.store.compat.wholeSystemRefusalMessage || 'The code system {system} cannot be expanded as a whole').split('{system}').join(this.system());
    return new Issue('error', 'exception', null, null, msg, 'invalid-data', 500).withDiagnostics(msg);
  }

  /** the text of a compatibility message with {code} filled in, or undefined */
  _message(template, code) {
    return template ? template.split('{code}').join(String(code)) : undefined;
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

  /**
   * The Coding extension of the scheme's alias_extension restates the code's alias form, and must be
   * right: only defined where a scheme has alias_parameter (_SYSTEM), beside the canonical code
   * (_NOT_ID), of a code that has an alias form (_NONE), and equal to it (_WRONG)
   */
  async checkCodingExtensions(coding, context) {
    const d = this.store.aliasExtensionScheme;
    if (!d) return [];
    const out = [];
    const exts = coding.extension || [];
    for (let index = 0; index < exts.length; index++) {
      const ext = exts[index];
      if (!ext || ext.url !== d.aliasExtension) continue;
      const value = ext.valueCode ?? '';
      if (!this.store.aliasParameterScheme) {
        out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_SYSTEM', params: [this.system()] });
        continue;
      }
      const id = await this.code(context);
      const expected = await this.classificationCode(context);
      if (coding.code !== id) out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_NOT_ID', params: [coding.code, id] });
      else if (!expected) out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_NONE', params: [value, coding.code] });
      else if (value !== expected) out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_WRONG', params: [value, coding.code, expected] });
    }
    return out;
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
        // (a code that is no concept code may be an identifier accepted as a code: locate() reads it)
        if (r || !this.store.hasCodeIdentifiers) ids.set(n, r ? r.concept_id : null);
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
    const displayLangs = this.displayLanguages();
    const langs = ((displayLangs && displayLangs.languages) || []).filter((l) => l && l.code !== '*');
    if (uses.length && langs.length) {
      this._needDesigs(c);
      const own = primary(this._displayLanguageOf(c));
      if (langs.some((l) => primary(l.language || l.code) !== own)) {
        const rank = new Map(uses.map((u, i) => [u.id, i]));
        const cands = [{ language: this._displayLanguageOf(c), term: c.row.display }]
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
    return { term: (c.row && c.row.display) || '', language: this._displayLanguageOf(c) };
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
    return [...desigs].sort((x, y) => ((x.rank ?? Infinity) - (y.rank ?? Infinity)) || (x.id - y.id));
  }

  /**
   * The designation list (README.md "Designations"): the items in rank, then id order, each with its
   * use (compatibility.designationUse) or preferredForLanguage for a preferred item, inactive ones
   * marked; the display designation first (compatibility.displayDesignation once / always)
   */
  async _designations(context, displays) {
    const c = await this._ensure(context);
    if (!c) return;
    if (!c.desigs && c.displayOnly) {
      // a page whose response shows displays only (see processSelection)
      this._displayOnly(c, displays);
      return;
    }
    this._needDesigs(c);
    const mode = this.store.compat.displayDesignation;
    const display = (c.row.display || '').trim();
    const seen = new Set();
    if (mode !== 'none') {
      displays.addDesignation(true, 'active', this._displayLanguageOf(c), null, display);
      seen.add(display);
    }
    for (const d of this._ordered(c.desigs)) {
      const term = d.term.trim();
      if (mode === 'once') {
        if (seen.has(term)) continue;
        seen.add(term);
      }
      displays.addDesignation(false, d.active ? 'active' : 'inactive', d.language, this._useOf(d), term);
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
    const ids = (this.store.listed(this._stats()) || this.store.all()).toArray();
    return { ids, pos: 0, total: ids.length };
  }

  async nextContext(iter) {
    if (!iter || iter.pos >= iter.ids.length) return null;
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
    for (const v of this._propertyValues(c, props, false)) v.emit(params);
    this._appendNotSelectable(c, props, params);
  }

  /**
   * notSelectable where the file reads it (conceptStatus) without a reading-shape row to place it:
   * after the properties, when the concept is notSelectable or * or notSelectable is asked for
   */
  _appendNotSelectable(c, props, params) {
    const S = this.store;
    const set = S.statusSet('notSelectable', this._stats());
    if (!set || [...S.catalog.values()].some((d) => d.shape === 'reading' && d.code === 'notSelectable')) return;
    const asked = (props || []).some((p) => p === '*' || String(p).toLowerCase() === 'notselectable');
    if (set.has(c.id) || asked) params.push({ name: 'property', part: [{ name: 'code', valueCode: 'notSelectable' }, { name: 'value', valueBoolean: set.has(c.id) }] });
  }

  /**
   * Every value a $lookup (or an expansion row: forExpansion) reports for a concept, in the order
   * of README.md "$lookup order": property.lookup_rank (compatibility.lookupRankWhenConceptHas may
   * change it), then links, literals, identifiers, mappings, item-use values, readings, then meta
   * order.links / order.literals (identifiers by name then value, mappings by system then code,
   * item-use values by item rank then id), then the reported name and the value as binary text.
   * (The spec, 5.4.2, puts the last four in one kind; ordering them by shape keeps each shape's
   * own key meaningful.)
   * @returns {Array<{d, rank, kind, key: Array, name, text, emit: function(params)}>}
   */
  _propertyValues(c, props, forExpansion) {
    const S = this.store;
    const st = this._stats();
    const rows = [...S.catalog.values()].filter((d) => this._reportsDef(d, props, forExpansion));
    if (!rows.length) return [];
    const out = [];
    const litRows = new Map(rows.filter((d) => d.shape === 'literal' || d.shape === 'both').map((d) => [d.id, d]));
    const needLits = litRows.size > 0 || S.compat.lookupRankWhenConceptHas.length > 0;
    const lits = needLits ? S.literalsOf([c.id], true, st) : [];
    const rankOf = this._ranks(c, lits);
    // a code read through a scheme's identifier reports the scheme's alias_literals instead of the
    // concept's stored values of those properties (README.md "Alternate codes")
    const aliasLits = (c.alias && c.alias.scheme && c.alias.scheme.aliasLiterals) || null;
    const overridden = (d) => !!aliasLits && Object.prototype.hasOwnProperty.call(aliasLits, d.name);
    const add = (d, kind, key, text, emit) => { if (!overridden(d)) out.push({ d, rank: rankOf(d), kind, key, name: d.name, text: String(text), emit }); };
    if (aliasLits) {
      for (const d of rows.filter(overridden)) {
        const v = aliasLits[d.name].split('{code}').join(c.alias.conceptCode);
        out.push({ d, rank: rankOf(d), kind: 1, key: this._literalKey(d, { v, g: 0 }), name: d.name, text: v, emit: (params) => this._addReported(params, d, v, null) });
      }
    }
    // links (link, both, union rows) and inverse links, with their targets' rows
    const linkRows = rows.filter((d) => ['link', 'both', 'union'].includes(d.shape) && !d.reverses);
    const byPid = new Map();
    for (const d of linkRows) for (const pid of pidsOf(d)) { if (!byPid.has(pid)) byPid.set(pid, []); byPid.get(pid).push(d); }
    const links = byPid.size ? S.linksFrom([c.id], new Set(byPid.keys()), true, st).map((l) => ({ ...l, other: l.t })) : [];
    const inverseRows = rows.filter((d) => d.reverses);
    const inverse = [];
    for (const d of inverseRows) for (const l of S.linksToOf(c.id, d.reverses.map((r) => r.id), st)) inverse.push({ d, l: { ...l, other: l.s } });
    const targets = S.conceptRows([...new Set([...links.map((l) => l.other), ...inverse.map((x) => x.l.other)])], st);
    const linkEntries = [];
    const pushLink = (d, l) => {
      const t = targets.get(l.other);
      if (!t) return;
      linkEntries.push({ d, t, rank: rankOf(d), key: this._linkKey(d, l, t.code) });
    };
    for (const l of links) for (const d of byPid.get(l.p) || []) pushLink(d, l);
    for (const { d, l } of inverse) pushLink(d, l);
    linkEntries.sort((a, b) => (a.rank - b.rank) || cmpKeys(a.key, b.key) || cmpBinary(a.d.name, b.d.name) || cmpBinary(a.t.code, b.t.code));
    const seen = new Set();
    for (const { d, t, key } of linkEntries) {
      // a property lists a target once, keeping the earliest link in `order.links`
      const k = d.id + '|' + t.code;
      if (seen.has(k)) continue;
      seen.add(k);
      add(d, 0, key, t.code, (params) => this._addReported(params, d, t.code, t.display));
    }
    // literals (literal and both rows)
    if (litRows.size) {
      for (const r of lits) {
        const d = litRows.get(r.p);
        if (!d) continue;
        const labels = S.valueLabels(d);
        const label = labels ? labels[r.v] : undefined;
        add(d, 1, this._literalKey(d, r), r.v, (params) => this._addReported(params, d, r.v, label, true));
      }
    }
    // identifiers of the concept (identifier rows)
    const idRows = rows.filter((d) => d.shape === 'identifier');
    if (idRows.length) {
      for (const r of S.identifiersOf(c.id, idRows)) {
        const d = S.propsById.get(r.p);
        add(d, 2, [d.name, r.v], r.v, (params) => params.push({ name: 'property', part: [{ name: 'code', valueCode: d.name },
          { name: 'value', ...(d.valueSystem ? { valueCoding: { system: d.valueSystem, code: r.v } } : { valueCode: r.v }) }] }));
      }
    }
    // mappings (mapping rows: README.md "The three shapes without rows of their own")
    const mapRows = rows.filter((d) => d.shape === 'mapping');
    if (mapRows.length) {
      for (const m of S.mappingsOf(c.id, mapRows.map((d) => d.id))) {
        const d = S.propsById.get(m.property_id);
        // presentation parts: version (the Coding carries the row's version), equivalence (the subproperty)
        const parts = (d.presentation && d.presentation.parts) || [];
        const coding = { system: m.system };
        if (m.version && parts.includes('version')) coding.version = m.version;
        coding.code = m.code;
        if (m.display) coding.display = m.display;
        const sub = parts.includes('equivalence') ? [{ name: 'subproperty', part: [{ name: 'code', valueCode: 'equivalence' }, { name: 'value', valueCode: m.equivalence }] }] : [];
        add(d, 3, [m.system, m.code], m.code, (params) => params.push({ name: 'property', part: [{ name: 'code', valueCode: d.name }, { name: 'value', valueCoding: coding }, ...sub] }));
      }
    }
    // item-use values: the active items of the use that names the row
    for (const d of rows.filter((x) => x.shape === 'item-use')) {
      const items = S.designationRows([c.id], st, { onlyUse: d.use.id }).get(c.id) || [];
      for (const it of items) {
        if (!it.active) continue;
        add(d, 4, [it.rank ?? Infinity, it.id], it.term, (params) => this._addStringProperty(params, 'property', d.name, it.term, it.language));
      }
    }
    // readings (README.md "Concept status"): true when the concept has the meaning, no value otherwise
    for (const d of rows.filter((x) => x.shape === 'reading')) {
      const has = d.code === 'inactive' ? !c.row.active : !!(S.statusSet(d.code, st) || { has: () => false }).has(c.id);
      if (has) add(d, 5, [], 'true', (params) => params.push({ name: 'property', part: [{ name: 'code', valueCode: d.name }, { name: 'value', valueBoolean: true }] }));
    }
    out.sort((a, b) => (a.rank - b.rank) || (a.kind - b.kind) || cmpKeys(a.key, b.key) || cmpBinary(a.name, b.name) || cmpBinary(a.text, b.text));
    return out;
  }

  /** property row -> its lookup rank for this concept (unranked rows after every ranked one) */
  _ranks(c, lits) {
    const over = new Map();
    if (this.store.compat.lookupRankWhenConceptHas.length) {
      const present = new Set(lits.map((r) => r.p));
      for (const e of this.store.compat.lookupRankWhenConceptHas) {
        const when = this.store.catalog.get(e.when);
        if (when && present.has(when.id)) over.set(e.property, e.rank);
      }
    }
    return (d) => (over.has(d.code) ? over.get(d.code) : d.lookupRank != null ? d.lookupRank : Infinity);
  }

  /**
   * a link's sort key by meta order.links, ending with property id, group, target code, target id
   * (for an inverse link the other end, l.other, is the subject of the link it reverses)
   */
  _linkKey(d, l, code) {
    const key = [];
    for (const w of this.store.orderWords('links')) {
      switch (w) {
        case 'property-id': key.push(d.id); break;
        case 'property': key.push(d.name); break;
        case 'group': key.push(l.g || 0); break;
        // an inverse link takes the seq of the link it reverses; inverse links of one seq keep the
        // stored order of the links by target (ix_in: seq, then subject), as they are read
        case 'stored': key.push(l.q ?? 0); if (d.reverses) key.push(l.other); break;
        case 'code': key.push(code); break;
        case 'code-number': key.push({ v: code, cmp(o) { return cmpCodeNumber(this.v, o.v); } }); break;
        default: break;
      }
    }
    key.push(d.id, l.g || 0, code, l.other);
    return key;
  }

  /** a literal's sort key by meta order.literals, ending with property id, group, value */
  _literalKey(d, r) {
    const val = typeof r.v === 'number' ? r.v : String(r.v);
    const key = [];
    for (const w of this.store.orderWords('literals')) {
      switch (w) {
        case 'property-id': key.push(d.id); break;
        case 'property': key.push(d.name); break;
        case 'group': key.push(r.g || 0); break;
        case 'stored': key.push(r.q ?? 0); break;
        case 'value': key.push(val); break;
        default: break;
      }
    }
    key.push(d.id, r.g || 0, val);
    return key;
  }

  /**
   * compatibility.typedDesignationsInLookup: when $lookup lists designations, each item that has a
   * use once more as a designation with parts code (the use's code), value, language (else en), in
   * item id order
   */
  _typedDesignations(c, props, params) {
    if (!this._hasProp(props, 'designation', true)) return;
    const items = this.store.designationRows([c.id], this._stats()).get(c.id) || [];
    for (const d of items) {
      if (!d.use) continue;
      params.push({ name: 'designation', part: [{ name: 'code', valueCode: d.use.code }, { name: 'value', valueString: d.term },
        { name: 'language', valueCode: d.language || 'en' }] });
    }
  }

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
    let vals = this._propertyValues(c, wanted || [], true);
    const star = (wanted || []).includes('*');
    const pos = (v) => {
      if (star) return v.d.expansionRank != null ? v.d.expansionRank : Infinity;
      const names = this._names(v.d);
      const i = (wanted || []).findIndex((n) => names.includes(String(n).toLowerCase()));
      return i < 0 ? Infinity : i;
    };
    vals = vals.map((v, i) => ({ v, i, p: pos(v) })).sort((a, b) => (a.p - b.p) || (a.i - b.i)).map((x) => x.v);
    const params = [];
    for (const v of vals) v.emit(params);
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

  /**
   * $translate over an implicit map: a map of meta implicitMaps.maps (the mapping rows of its
   * system, both ways, or from this system only with implicitMaps.forwardOnly; each target with the
   * display of the concept translated with compatibility.translationDisplayIsSourceDisplay), or an
   * association (implicitMaps.associations: the active record rows of the relation, subject ->
   * target, forward only). With implicitMaps.used, the map a translation reports as used is
   * `{base}{used}{key}|{version}`.
   */
  async getTranslations(map, coding, target, reverse) {
    const S = this.store;
    const targetSystem = target ? target.split('|')[0] : null;
    const assoc = map && map.jsonObj && map.jsonObj.association;
    if (assoc) {
      if (reverse || (targetSystem && targetSystem !== this.system())) return [];
      const rel = S.relations.get(S.idOf(assoc.relation));
      const src = S.idOf(this.normaliseCode(coding.code));
      if (!rel || src == null) return [];
      const ids = S.recordTargets(rel.id, src);
      const rows = S.conceptRows(ids);
      return ids.filter((id) => rows.get(id)).map((id) => ({ map: map.vurl, code: rows.get(id).code, system: this.system(), version: this.version(),
        display: rows.get(id).display, relationship: assoc.relationship,
        ...(assoc.equivalence ? { equivalence: assoc.equivalence } : {}) }));
    }
    const lm = map && map.jsonObj && map.jsonObj.loincMap;
    if (!lm) return [];
    const out = [];
    const usedMap = S.implicitMapsSpec.used !== undefined ? `${S.implicitMapsSpec.base}${S.implicitMapsSpec.used}${lm.key}|${this.version()}` : map.vurl;
    if (coding.system === this.system() && (!targetSystem || targetSystem === lm.system)) {
      const id = S.idOf(coding.code);
      if (id == null) return [];
      const sourceDisplay = S.compat.translationDisplayIsSourceDisplay ? ((S.conceptRows([id]).get(id) || {}).display || null) : null;
      for (const r of S.externalMaps(id, lm.system)) {
        const t = { map: usedMap, system: lm.system, code: r.code, relationship: mapRelationship(r.equivalence, true) };
        if (r.version) t.version = r.version;
        const display = S.compat.translationDisplayIsSourceDisplay ? sourceDisplay : r.display;
        if (display) t.display = display;
        out.push(t);
      }
    } else if (!S.implicitMapsSpec.forwardOnly && coding.system === lm.system && (!targetSystem || targetSystem === this.system())) {
      for (const r of S.mapsTo(lm.system, coding.code)) {
        const display = S.compat.translationDisplayIsSourceDisplay ? r.source_display : r.display;
        out.push({ map: usedMap, system: this.system(), version: this.version(), code: r.code, display, relationship: mapRelationship(r.equivalence, false) });
      }
    }
    return out;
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
        await e.resolve(this.opContext);
      }
    }
  }

  _compiler(stats) {
    const provider = this;
    let lang;
    // lang: the language of a filter that reads designations (README.md "What a row reads": the
    // text-search language), chosen when one asks for it, so that another filter or ECL does not
    // list the file's languages
    const term = { store: this.store, grammar: this.grammarRules, layers: this.layers,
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

  // ---- codes in their own right read through an identifier scheme (README.md "Alternate codes") ---

  /**
   * The alias schemes whose alias_literals name a property a filter reads: [{scheme, template, row}]
   * (a filter row that understands prop and op)
   */
  _aliasReads(prop, op) {
    const S = this.store;
    if (!S.aliasSchemes.length) return [];
    const out = [];
    for (const hit of S.filterRows(prop, op)) {
      for (const x of hit.row.reads) {
        const d = S.catalog.get(x === '{1}' ? hit.capture : x);
        if (!d) continue;
        for (const s of S.aliasSchemes) {
          if (s.aliasLiterals && Object.prototype.hasOwnProperty.call(s.aliasLiterals, d.name)) out.push({ scheme: s, template: s.aliasLiterals[d.name], row: hit.row });
        }
      }
    }
    return out;
  }

  /**
   * Whether a filter holds for a code read through the scheme's identifier, whose property values
   * are the scheme's alias_literals ({code}: the concept's own code): true or false; null when the
   * filter reads no property the scheme's alias_literals names (then the concept's own values decide)
   */
  _aliasHolds(spec, scheme, conceptCode) {
    const r = this._aliasReads(spec.prop, spec.op).find((x) => x.scheme === scheme);
    if (!r) return null;
    const v = r.template.split('{code}').join(conceptCode == null ? '' : conceptCode);
    const row = r.row;
    const value = String(spec.value == null ? '' : spec.value);
    if (spec.op === 'exists') return value === 'true';
    let vals = spec.op === 'in' || spec.op === 'not-in' ? value.split(',').map((x) => x.trim()).filter(Boolean) : [value];
    if (row.prefix != null) vals = vals.map((x) => (x.startsWith(row.prefix) ? x.substring(row.prefix.length) : null)).filter((x) => x != null);
    const eq = (x) => (row.exactCase ? x === v : x.toLowerCase() === v.toLowerCase());
    switch (spec.op) {
      case '=': return vals.length === 1 && eq(vals[0]);
      case 'in': return vals.some(eq);
      case 'not-in': return !vals.some(eq);
      case 'regex': try { return new RegExp('^(?:' + value + ')$').test(v); } catch (e) { return false; }
      default: return false;
    }
  }

  /**
   * The schemes whose codes in their own right a filter lists: a filter `=` (or `in`) on a property
   * the scheme's alias_literals names, with the template's value (one without {code})
   */
  _aliasListingSchemes(specs) {
    const out = [];
    for (const sp of specs) {
      if (sp.op !== '=' && sp.op !== 'in') continue;
      for (const r of this._aliasReads(sp.prop, sp.op)) {
        if (!r.template.includes('{code}') && this._aliasHolds(sp, r.scheme, null) && !out.includes(r.scheme)) out.push(r.scheme);
      }
    }
    return out;
  }

  /**
   * The codes in their own right a set of filters lists (README.md "Alternate codes"): the
   * identifiers with resolves 2 of each scheme a filter lists by its template value, for which every
   * filter holds (on a property the alias_literals name: the template's value; else the concept's
   * own), in the order of their concepts, then value. [{id, code, scheme}]
   */
  async _aliasEntries(specs) {
    const schemes = this._aliasListingSchemes(specs);
    if (!schemes.length) return [];
    const S = this.store;
    const st = this._stats();
    const listed = S.listed(st);
    const sets = new Map();
    const setOf = async (sp) => {
      if (!sets.has(sp)) sets.set(sp, await this.engine.evaluateAsync(sp.node, this._trace, this._pause()));
      return sets.get(sp);
    };
    const out = [];
    for (const scheme of schemes) {
      let rows = S.codeIdentifiersOf(scheme, st);
      if (listed) rows = rows.filter(([id]) => listed.has(id));
      // the concepts' own codes, where a template of a filter names {code}
      let codes = null;
      for (const sp of specs) {
        const r = this._aliasReads(sp.prop, sp.op).find((x) => x.scheme === scheme);
        if (r && r.template.includes('{code}') && !codes) {
          const ids = [...new Set(rows.map(([id]) => id))];
          const cr = S.conceptRows(ids, st);
          codes = new Map(ids.map((id) => [id, (cr.get(id) || {}).code]));
        }
      }
      for (const sp of specs) {
        const r = this._aliasReads(sp.prop, sp.op).find((x) => x.scheme === scheme);
        if (!r) {
          const bm = await setOf(sp);
          rows = rows.filter(([id]) => bm.has(id));
        } else if (!r.template.includes('{code}')) {
          if (!this._aliasHolds(sp, scheme, null)) rows = [];
        } else rows = rows.filter(([id]) => this._aliasHolds(sp, scheme, codes.get(id)));
      }
      // in the order of their concepts (the expansion order), then value
      const ids = [...new Set(rows.map(([id]) => id))];
      const order = this.engine._order ? this.engine._ordered(new RoaringBitmap32(ids)) : ids.sort((a, b) => a - b);
      const pos = new Map(order.map((id, i) => [id, i]));
      rows.sort((a, b) => (pos.get(a[0]) - pos.get(b[0])) || cmpBinary(a[1], b[1]));
      for (const [id, code] of rows) out.push({ id, code, scheme });
    }
    return out;
  }

  /** whether a code read through a scheme's identifier is in a filter set: every filter holds for it */
  _aliasMember(set, c) {
    const listed = this.store.listed(this._stats());
    if (listed && !listed.has(c.id)) return false;
    for (const sp of set.specs || []) {
      const h = this._aliasHolds(sp, c.alias.scheme, c.alias.conceptCode);
      if (h === false) return false;
      if (h === null && !this.engine.contains(sp.node, c.id, this._trace)) return false;
    }
    return true;
  }

  /** whether a compose names codes in their own right of a scheme: in a filter that lists them, or a listed code that is no concept code */
  _composeHasAliasCodes(includes, excludes) {
    const S = this.store;
    if (!S.hasCodeIdentifiers) return false;
    const listed = [];
    for (const cset of [...includes, ...excludes]) {
      if (cset.filter && this._aliasListingSchemes(cset.filter.map((f) => ({ prop: f.property, op: f.op, value: f.value }))).length) return true;
      for (const cc of cset.concept || []) listed.push(this.normaliseCode(cc.code));
    }
    if (!listed.length) return false;
    const ids = S.resolveCodes(listed, this._stats());
    return listed.some((n) => ids.get(n) == null && !!S.identifierAsCode(n, this._stats()));
  }

  /** errors as the upstream provider reports them; a grammar may wrap them (SNOMED ECL) */
  filterError(e) {
    if (e.unsupported) return new Error(`The filter is not supported: ${e.message}`);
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
    // compatibility.filterUnknownCodeMessage: the reason for a code a value-set filter check cannot locate
    if (!r.context) return compat.filterUnknownCodeMessage ? this._message(compat.filterUnknownCodeMessage, code) : r.message;
    if (r.context.alias ? this._aliasMember(set, r.context) : this._member(set, r.context.id)) return r.context;
    // compatibility.filterRejectMessage: the reason for a located code the clause does not select
    return compat.filterRejectMessage ? this._message(compat.filterRejectMessage, code) : null;
  }

  async filterCheck(prep, set, concept) {
    const c = await this._ensure(concept);
    return c.alias ? this._aliasMember(set, c) : this._member(set, c.id);
  }

  _member(set, id) {
    if (set.bm) return set.bm.has(id);
    if (set.ids) {
      set.bm = new RoaringBitmap32(set.ids);
      return set.bm.has(id);
    }
    return this.engine.contains(set.node, id, this._trace);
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
    // codes in their own right read through an identifier scheme: the usual path lists and checks them
    if (this._composeHasAliasCodes(includes, excludes)) return null;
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
        specs: filters.map((f) => ({ prop: f.property, op: f.op, value: f.value })),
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
 * The property definitions a file declares in expansions (data built at load): each reportable row
 * with a uri; none where compatibility.expansionDeclaresProperties is false
 */
function propertyDefinitionsFor(store) {
  if (!store.compat.expansionDeclaresProperties) return null;
  const defs = [];
  const seen = new Set();
  for (const d of store.catalog.values()) {
    if (d.internal || d.shape === 'record' || d.role === 'language' || !d.uri || seen.has(d.name)) continue;
    if (d.lookup === 'never' && d.expansion === 'never') continue;
    seen.add(d.name);
    defs.push({ code: d.name, uri: d.uri, type: d.shape === 'link' || d.shape === 'union' ? 'code' : d.type });
  }
  return defs;
}

/**
 * The file's implicit ConceptMaps over mapping rows (meta implicitMaps base and maps): [{system,
 * key, url}], each map `{base}{key}` translating to the target system
 */
function implicitMaps(store) {
  const im = store.implicitMapsSpec;
  return im.maps ? im.maps.map(([system, key]) => ({ system, key, url: im.base + key })) : [];
}

/** R4 equivalence from the file's side -> R5 relationship from the translated code's side */
function mapRelationship(equivalence, fromFile) {
  switch (equivalence) {
    case 'equivalent': case 'equal': return 'equivalent';
    case 'narrower': return fromFile ? 'source-is-broader-than-target' : 'source-is-narrower-than-target';
    case 'wider': return fromFile ? 'source-is-narrower-than-target' : 'source-is-broader-than-target';
    default: return 'related-to';
  }
}

/** substitute {v}, {v_} ({v} with each - written _), {display}, {version} in every string of a JSON value */
function substitute(x, vars) {
  if (typeof x === 'string') return x.replace(/\{(v_|v|display|version)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  if (Array.isArray(x)) return x.map((y) => substitute(y, vars));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, substitute(y, vars)]));
  return x;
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
      if (order) order.selfFirst = !!this.store.compat.isAListsFocusFirst;
      this.engine = new Engine(this.store, order ? { ...this.opts, order } : this.opts);
      // text-search ties by the stored order read the same arrays
      if (order && words[0] === 'stored') this.store.ordinal = (id) => order.rank[id];
      this.layers = new SupplementLayers(this.store);
      this.propDefs = propertyDefinitionsFor(this.store);
      // data, not cache: read once when the file loads
      this._langs = this.store.languages();
      this._titles = this.store.meta.has('titles') ? JSON.parse(this.store.meta.get('titles')) : null;
      this._compiledTemplates = this.store.implicitValueSets.map((t) => (t.grammar !== undefined ? t : {
        ...t,
        _vRe: t.v !== undefined ? new RegExp(t.v) : null,
        _needsDisplay: /\{display\}/.test(JSON.stringify(t)),
      }));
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

  /** the value set a template makes of url; undefined: the template does not match */
  _templateValueSet(t, url) {
    const i = t.url.indexOf('{v}');
    let v = '';
    if (i < 0) {
      if (url !== t.url) return undefined;
    } else {
      const head = t.url.substring(0, i), tail = t.url.substring(i + 3);
      if (!(url.startsWith(head) && url.endsWith(tail) && url.length >= head.length + tail.length)) return undefined;
      v = url.substring(head.length, url.length - tail.length);
    }
    const vRe = t._vRe !== undefined ? t._vRe : (t.v !== undefined ? new RegExp(t.v) : null);
    if (vRe && !vRe.test(v)) return undefined;
    const needsDisplay = t._needsDisplay !== undefined ? t._needsDisplay : /\{display\}/.test(JSON.stringify(t));
    let row = null;
    if (t.mustBeCode || t.enumerate || needsDisplay) {
      const id = this.store.idOf(v);
      if (id == null) {
        if (t.mustBeCode) return undefined;
      } else row = this.store.conceptRows([id]).get(id);
    }
    const vars = { v, v_: v.replace(/-/g, '_'), display: row ? row.display : null, version: this.version() };
    const vs = { resourceType: 'ValueSet', url, version: this.version(), status: 'active' };
    for (const k of ['name', 'title', 'description']) if (t[k] !== undefined) vs[k] = substitute(t[k], vars);
    vs.date = new Date().toISOString();
    vs.experimental = false;
    let include;
    if (t.enumerate) {
      // the concepts one filter selects, in the filter's order, listed
      const f = substitute(t.enumerate, vars);
      const c = new Compiler({ store: this.store, grammar: this.grammarRules }, { listOrder: true });
      const node = c.filter(f.property, f.op, f.value);
      const ids = this.engine.ordered(node);
      const rows = this.store.conceptRows(ids);
      include = { system: this.system(), concept: ids.map((id) => ({ code: rows.get(id).code })) };
    } else {
      include = { system: this.system(), ...substitute(t.include, vars) };
    }
    vs.compose = { include: [include] };
    return vs;
  }

  /**
   * The file's implicit concept maps over mapping rows (meta implicitMaps: {base}{key}), offered for
   * a translation between this system and the map's: from this system when the code has a row of
   * it; into this system (not with implicitMaps.forwardOnly) when some row maps the code. With
   * implicitMaps.used a map is offered both ways whether or not it translates the code (its
   * translations are getTranslations': forwardOnly still finds nothing into this system).
   */
  async findImplicitConceptMaps(conceptMaps, source, sourceVersion, dest, code = null) {
    const maps = implicitMaps(this.store);
    if (!maps.length || !dest) return;
    const me = this.system();
    const destSystem = dest.split('|')[0];
    const spec = this.store.implicitMapsSpec;
    const always = spec.used !== undefined;
    const other = source === me ? destSystem : destSystem === me && (always || !spec.forwardOnly) ? source : null;
    const lm = maps.find((m) => m.system === other);
    if (!lm || conceptMaps.some((m) => m.url === lm.url)) return;
    if (code && !always) {
      const id = this.store.idOf(code);
      if (!this.store.hasMap(id, lm.system, code)) return;
    }
    conceptMaps.push(this._implicitMap(lm));
  }

  /** an implicit map by URL: one of implicitMaps.maps (unless implicitMaps.used is set), or an association (`<system>?fhir_cm=<relation>`) */
  async findImplicitConceptMap(url, version) {
    if (!url) return null;
    if (version && version !== this.version()) return null;
    if (this.store.implicitMapsSpec.used === undefined) {
      const lm = implicitMaps(this.store).find((m) => m.url === url);
      if (lm) return this._implicitMap(lm);
    }
    const prefix = this.system() + '?fhir_cm=';
    if (url.startsWith(prefix)) {
      const a = (this.store.implicitMapsSpec.associations || []).find((x) => x.relation === url.substring(prefix.length));
      if (a) return this._associationMap(a);
    }
    return null;
  }

  _implicitMap(lm) {
    const { ConceptMap } = require('../library/conceptmap');
    const me = this.system();
    const groups = [{ source: me, target: lm.system }];
    if (lm.system !== me && !this.store.implicitMapsSpec.forwardOnly) groups.push({ source: lm.system, target: me });
    return new ConceptMap({ resourceType: 'ConceptMap', internalSource: this, loincMap: lm, url: lm.url,
      name: `${this.name()} ${lm.key} Concept Map`, description: `The mappings between ${this.name()} ${this.version()} and ${lm.system}, as published by ${this.name()}`,
      status: 'active', group: groups });
  }

  /** the map of an association relation (implicitMaps.associations), named by the relation's concept */
  _associationMap(a) {
    const { ConceptMap } = require('../library/conceptmap');
    const id = this.store.idOf(a.relation);
    const row = id != null ? this.store.conceptRows([id]).get(id) : null;
    const what = row && row.display ? row.display : a.relation;
    const r = this._resource();
    return new ConceptMap({
      resourceType: 'ConceptMap', internalSource: this, association: a, id: a.relation, url: `${this.system()}?fhir_cm=${a.relation}`, version: this.version(),
      name: `${this.name()} ${what} Concept Map`, description: `The concept map implicitly defined by ${what}`,
      ...(r && r.copyright ? { copyright: r.copyright } : {}),
      status: 'active', group: [{ source: this.system(), target: this.system() }]
    });
  }

  async close() { this.store.close(); }
}

module.exports = { SqliteV2Provider, SqliteV2Factory, V2Concept, V2FilterSet, FilterError };
