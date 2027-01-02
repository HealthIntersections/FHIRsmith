//
// Expand Worker - Handles ValueSet $expand operation
//
// GET /ValueSet/{id}/$expand
// GET /ValueSet/$expand?url=...&version=...
// POST /ValueSet/$expand (form body or Parameters with url)
// POST /ValueSet/$expand (body is ValueSet resource)
// POST /ValueSet/$expand (body is Parameters with valueSet parameter)
//

const { supplementProperties } = require('../library/supplement-properties');
const { TerminologyWorker } = require('./worker');
const {TxParameters} = require("../params");
const {Designations, DesignationUse, SearchFilterText} = require("../library/designations");
const { storedExpansionIssue } = require("../library/stored-expansion");
const {Extensions} = require("../library/extensions");
const {getValuePrimitive, getValueName, validateParameter} = require("../../library/utils/utilities");
const {div} = require("../../library/html/html");
const { Issue, buildOperationOutcome } = require('../library/operation-outcome');
const crypto = require('crypto');
const ValueSet = require("../library/valueset");
const {VersionUtilities} = require("../../library/fhir/version-utilities");
const {debugLog} = require("../operation-context");
const { splitFilters, supplementFilter } = require('./supplement-filters');
const { pageSettings, sliceable, whole, slicePage, noteUnsliced, isUnsliced } = require('../library/expansion-pages');
const { listedIn, INDEX_AFTER } = require('../library/stored-concepts');
const { ScopeLog } = require('../library/scope-log');
const { getCachedWrapper, setCachedWrapper } = require('../library/raw-upload-cache');

// Expansion limits, when the configuration doesn't set them (modules.tx.externalLimit and
// internalLimit; see TXModule.expansionLimits): the most codes an $expand returns, and the most
// an expansion builds (an imported value set's, for one)
const EXTERNAL_DEFAULT_LIMIT = 10000;
const INTERNAL_DEFAULT_LIMIT = 100000;
// How far a paged expansion (count and offset) may walk to reach its page, as a multiple of the
// internal limit when not configured (modules.tx.walkLimit). Only the page is built: the codes
// before it are kept as keys, so walking costs time (bounded by the operation limit), not memory
const WALK_LIMIT_FACTOR = 10;
// Above this enumerated concept count on a paged expansion without a text filter,
// prefetch in bounded windows (before-page, on-page with designations, after-page up to
// limitCount) rather than reading the entire list upfront.
const PAGED_PREFETCH_WINDOW_THRESHOLD = 2000;
// Maximum codes resolved per SQLite/provider chunk when counting codes outside the requested page.
const PAGED_PREFETCH_COUNT_CHUNK = 4096;
// Hand a paged single-include pure-enumerated compose directly to includeCodes (bypassing
// processSelection's full-list resolution) when its concept list exceeds this multiple of the
// page/limit window (max(limitCount, offset + count)).
const SELECTION_BYPASS_WINDOW_FACTOR = 2;
const CACHE_WHEN_DEBUGGING = false;
const STANDARDS_STATUS_EXT_URL = 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status';
const COPIED_CS_EXT_URLS = new Set([
  'http://hl7.org/fhir/StructureDefinition/coding-sctdescid',
  'http://hl7.org/fhir/StructureDefinition/rendering-style',
  'http://hl7.org/fhir/StructureDefinition/rendering-xhtml',
  'http://hl7.org/fhir/StructureDefinition/codesystem-alternate'
]);
const COPIED_VS_EXT_URLS = new Set([
  'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
  'http://hl7.org/fhir/StructureDefinition/valueset-deprecated',
  STANDARDS_STATUS_EXT_URL,
  'http://hl7.org/fhir/StructureDefinition/valueset-concept-definition',
  'http://hl7.org/fhir/StructureDefinition/coding-sctdescid',
  'http://hl7.org/fhir/StructureDefinition/rendering-style',
  'http://hl7.org/fhir/StructureDefinition/rendering-xhtml'
]);

/**
 * Total status for expansion
 */
const TotalStatus = {
  Uninitialized: 'uninitialized',
  Set: 'set',
  Off: 'off'
};

// Top-level ValueSet elements omitted from an expansion unless includeDefinition=true.
// Skipping them while copying source.jsonObj avoids deep-cloning potentially huge
// compose/text/contained subtrees only to discard them immediately.
const DEFINITION_ONLY_FIELDS = new Set([
  'purpose', 'compose', 'description', 'contact', 'copyright',
  'publisher', 'extension', 'text', 'contained'
]);

const DESIGNATION_USE_DISPLAY_PAIR = 'http://terminology.hl7.org/CodeSystem/designation-usage|display';

// Cached designation/language summary per supplement jsonObj so global supplements (e.g.
// language packs with tens of thousands of concepts) are scanned at most once per server lifetime.
const SUPPLEMENT_DESIG_SUMMARY = new WeakMap();
// expansion (as kept in the expansion cache) -> the statements to make to the client
// (OperationContext.addClientStatement) when it is given out: answered from the cache, an operation
// builds none of the providers that would ask for them
const EXPANSION_STATEMENTS = new WeakMap();

function getSupplementDesigSummary(sp, langDefs) {
  const json = sp && sp.jsonObj;
  if (!json) {
    return null;
  }
  let summary = SUPPLEMENT_DESIG_SUMMARY.get(json);
  if (summary) {
    return summary;
  }
  const langs = new Set();
  const langCodes = new Set();
  const useCodes = new Set();
  const usePairs = new Set();
  let hasUntagged = false;
  let hasAny = false;
  const tagCache = new Map();
  const noteLang = (raw) => {
    if (!raw) {
      hasUntagged = true;
      return;
    }
    let info = tagCache.get(raw);
    if (info === undefined) {
      const parsed = langDefs.parse(raw);
      info = parsed && parsed.language ? { primary: parsed.language, code: parsed.code || raw } : null;
      tagCache.set(raw, info);
    }
    if (info) {
      langs.add(info.primary);
      langCodes.add(raw);
      langCodes.add(info.code);
    } else {
      hasUntagged = true;
    }
  };
  const defaultLang = json.language || null;
  const stack = Array.isArray(json.concept) ? [...json.concept] : [];
  while (stack.length > 0) {
    const c = stack.pop();
    if (!c) {
      continue;
    }
    if (c.display) {
      hasAny = true;
      noteLang(defaultLang);
      useCodes.add('display');
      usePairs.add(DESIGNATION_USE_DISPLAY_PAIR);
    }
    if (Array.isArray(c.designation)) {
      for (const d of c.designation) {
        if (d && d.value != null) {
          hasAny = true;
          noteLang(d.language || defaultLang);
          if (d.use && d.use.code) {
            useCodes.add(d.use.code);
            if (d.use.system) {
              usePairs.add(d.use.system + '|' + d.use.code);
            }
          }
        }
      }
    }
    if (Array.isArray(c.concept) && c.concept.length > 0) {
      for (const child of c.concept) {
        stack.push(child);
      }
    }
  }
  summary = { langs, langCodes, useCodes, usePairs, hasUntagged, hasAny };
  SUPPLEMENT_DESIG_SUMMARY.set(json, summary);
  return summary;
}

// include filters that select by concept, and the codes they name: cs-api.js, the default of
// CodeSystemProvider.filterConceptCodes (re-exported here, where they were)
const { filterConceptCodes, UNKNOWN_CONCEPT_FILTER_PROPS, UNKNOWN_CONCEPT_FILTER_OPS } = require('../cs/cs-api');

/**
 * Wraps an already-expanded ValueSet for fast code lookups
 * Used when importing ValueSets during expansion
 */
class ImportedValueSet {
  /**
   * @param {Object} valueSet - Expanded ValueSet resource
   * @param {Object} [opts]
   * @param {boolean} [opts.index=true] - build codeMap/systems index (skipped when only iterated)
   */
  constructor(valueSet, { index = true } = {}) {
    this.valueSet = valueSet;
    this.url = valueSet.url || '';
    this.version = valueSet.version || '';

    /** @type {Map<string, Object>} Maps system|code -> contains entry */
    this.codeMap = new Map();

    /** @type {Set<string>} Set of systems in this ValueSet */
    this.systems = new Set();

    if (index) {
      this._buildCodeMap();
    }
  }

  /**
   * Build the code lookup map from the expansion
   * @private
   */
  _buildCodeMap() {
    if (!this.valueSet.expansion || !this.valueSet.expansion.contains) {
      return;
    }

    this._indexContains(this.valueSet.expansion.contains);
  }

  /**
   * Recursively index contains entries
   * @private
   */
  _indexContains(contains) {
    for (const entry of contains) {
      if (entry.system && entry.code) {
        const key = this._makeKey(entry.system, entry.code);
        this.codeMap.set(key, entry);
        this.systems.add(entry.system);
      }

      // Handle nested contains (hierarchy)
      if (entry.contains && entry.contains.length > 0) {
        this._indexContains(entry.contains);
      }
    }
  }

  /**
   * Make a lookup key from system and code
   * @private
   */
  _makeKey(system, code) {
    return `${system}\x00${code}`;
  }

  /**
   * Check if this ValueSet contains a specific code
   * @param {string} system - Code system URL
   * @param {string} code - Code value
   * @returns {boolean}
   */
  hasCode(system, code) {
    return this.codeMap.has(this._makeKey(system, code));
  }

  /**
   * Get a contains entry for a specific code
   * @param {string} system - Code system URL
   * @param {string} code - Code value
   * @returns {Object|null}
   */
  getCode(system, code) {
    return this.codeMap.get(this._makeKey(system, code)) || null;
  }

  /**
   * Check if this ValueSet contains any codes from a system
   * @param {string} system - Code system URL
   * @returns {boolean}
   */
  hasSystem(system) {
    return this.systems.has(system);
  }

  /**
   * Get total number of codes
   * @returns {number}
   */
  get count() {
    return this.codeMap.size;
  }

  /**
   * Iterate over all codes
   * @yields {{system: string, code: string, entry: Object}}
   */
  *codes() {
    for (const entry of this.codeMap.values()) {
      yield {
        system: entry.system,
        code: entry.code,
        entry
      };
    }
  }
}

/**
 * Special filter context for ValueSet import optimization
 * When a ValueSet can be used as a filter instead of full expansion
 */
class ValueSetFilterContext {
  /**
   * @param {ImportedValueSet} importedVs - The imported ValueSet
   */
  constructor(importedVs) {
    this.importedVs = importedVs;
    this.type = 'valueset';
  }

  /**
   * Check if a code passes this filter
   * @param {string} system - Code system URL
   * @param {string} code - Code value
   * @returns {boolean}
   */
  passesFilter(system, code) {
    return this.importedVs.hasCode(system, code);
  }
}

/**
 * Special filter context for empty filter (nothing matches)
 */
class EmptyFilterContext {
  constructor() {
    this.type = 'empty';
  }

  passesFilter() {
    return false;
  }
}

/**
 * A code of a value set expanded for an import, added with its key only (see
 * ValueSetExpander.deferDetails), carries under this key how to read its details when the
 * importing expansion returns it: {expander, cs, expansion, read}. The property is not enumerable,
 * so the code's JSON, a copy or a spread of it never has it, and it is removed when the details
 * are read. (Not a WeakMap from the code: a heavy import adds 100,000 or more codes, and so many
 * WeakMap entries make every major GC slow, and the map's growth stalls the event loop)
 */
const DEFERRED_DETAILS = Symbol('deferredDetails');

// Non-enumerable marker placed on an imported child ValueSet's expansion when it stopped early
// under an outer union import's propagated bound ({ pageEnd, totalCutoff }). The outer expander
// uses it to stop once its page is full (with no total), without exposing it in JSON or clones.
const IMPORT_BOUND_REACHED = Symbol('importBoundReached');

class ValueSetCounter {
  constructor() {
    this.count = 0;
  }

  increment() {
    this.count++;
  }
}

class ValueSetExpander {
  worker;
  params;
  doingVersion = true;
  /** the code system versions of the value set being imported (importValueSet) */
  importVersions = null;
  excludedSystems = new Set();
  excludedProviders = []; // {system, cs} - see checkForExclusionVersionSpecialCase
  excluded = new Set();
  hasExclusions = false;
  requiredSupplements = new Set();
  inheritedSupplements = new Set();
  usedSupplements = new Set();
  reportedSupplements = new Set();
  internalLimit = INTERNAL_DEFAULT_LIMIT;
  externalLimit = EXTERNAL_DEFAULT_LIMIT;
  noDetails = false;
  // count=0: the codes counted (see #countListedCodes) but not built, by keyS
  countedKeys = new Set();
  composeOnlyListsCodes = false;
  // A paged expansion (count > 0) walks to its page keeping only the keys of the codes before
  // it, and counts those after it (see #beforePage): paging is whether this one does, walked how many codes
  // it has passed, walkedKeys their keys (for deduplication), walkLimit how far it may walk
  paging = false;
  walked = 0;
  // a code system's cap (expandLimitation) kept codes off the page asked for: {system, limit}, for
  // the expansion-issue that explains it (see #noteCapCut)
  capCut = null;
  walkedKeys = new Set();
  // and after the page, how many more codes it has counted for the total (see #finishIfPageFilled)
  counted = 0;
  // a paged expansion of one selection whose size the provider vouches for, as count=0 trusts it
  // (one include of a whole code system, or of one filter set, and nothing else): that size, which
  // is the total, so the walk stops once the page is full (see #finishIfPageFilled). null: the walk counts
  providerSize = null;
  // the includes handleCompose has still to process after the one in hand, and what the ones
  // before it may have put in the expansion: the code systems they named, and whether any
  // imported a value set (whose codes may be of any code system). See #restIsNew
  includesToCome = [];
  systemsIncluded = new Set();
  importsIncluded = false;
  walkLimit = INTERNAL_DEFAULT_LIMIT * WALK_LIMIT_FACTOR;
  // a provider applied offset and count to the compose itself (processSelection): every code it
  // returns is on the page
  providerPaged = false;
  // An imported value set (include.valueSet, exclude.valueSet) whose expansion the importing
  // expansion uses for its codes, and from which it returns only some codes, or none (its page):
  // each code is added with its key, and what its details are read from is kept with it, for the
  // importing expansion to build the ones it returns (#buildDeferred). Same codes, same order
  deferDetails = false;
  // For an imported child in a pure union under a paged outer expansion: { pageEnd, totalCutoff }.
  // When the child's size is at least totalCutoff (including when the child exceeds internalLimit),
  // it may stop after pageEnd (when the provider knows the exact total upfront, e.g.
  // processSelection) or totalCutoff (on general walks), marking expansion[IMPORT_BOUND_REACHED] so
  // the outer returns the page with no total.
  importBound = null;
  importBoundReached = false;

  constructor(worker, params) {
    this.worker = worker;
    this.params = params;
    this.internalLimit = worker.internalLimit;
    this._notedUsedExp = null;
    this._notedUsedCs = new Set();
    this._notedSuppCs = new Set();
    this._lastNotedCs = null;
    this._lastNotedSys = null;
    this._lastNotedVer = null;
    this.externalLimit = worker.externalLimit;
    this.walkLimit = worker.walkLimit || (this.internalLimit || INTERNAL_DEFAULT_LIMIT) * WALK_LIMIT_FACTOR;

    this.csCounter = new Map();
  }

  async listDisplaysFromProvider(displays, cs, context) {
    await cs.designations(context, displays, true);
    displays.source = cs;
  }

  listDisplaysFromConcept(displays, concept) {
    for (const ccd of concept.designations || []) {
      displays.addDesignation(ccd);
    }
  }

  listDisplaysFromIncludeConcept(displays, concept, vs) {
    const hasSame = (langCode, use, value) => displays.designations.some(d =>
      (d.language ? d.language.code : '') === (langCode || '') &&
      (d.use ? d.use.system : '') === (use ? use.system : '') &&
      (d.use ? d.use.code : '') === (use ? use.code : '') &&
      d.value === value
    );
    if (concept.display) {
      if (!VersionUtilities.isR4Plus(this.worker.provider.getFhirVersion())) {
        displays.clear();
      }
      let lang = vs.language ? this.worker.languages.parse(vs.language) : null;
      const langCode = lang ? lang.code : '';
      if (!hasSame(langCode, DesignationUse.DISPLAY, concept.display)) {
        // the value set's own display for the code: the display in the expansion (see includeCode)
        displays.addDesignation(true, "active", lang, null, concept.display).valueSetDisplay = true;
      }
    }
    for (const cd of concept.designation || []) {
      const val = cd && cd.value ? cd.value.trim() : '';
      if (!val || !hasSame(cd.language || '', cd.use || null, val)) {
        displays.addDesignationFromConcept(cd);
      }
    }
  }
  canonical(system, version) {
    if (!version) {
      return system;
    } else {
      return system + '|' + version;
    }
  }

  passesImport(imp, system, code) {
    return imp.hasCode(system, code);
  }

  passesImports(imports, system, code, offset) {
    if (imports == null) {
      return true;
    }
    for (let i = offset; i < imports.length; i++) {
      if (!this.passesImport(imports[i], system, code)) {
        return false;
      }
    }
    return true;
  }

  useDesignation(cd) {
    if (!this.params.hasDesignations) {
      return true;
    }
    for (const s of this.params.designations) {
      // a token: system|code, or a bare code (or |code), which matches a language or a use
      // code from any system. designation=nl-NL is the same as urn:ietf:bcp:47|nl-NL
      const bar = s.indexOf('|');
      const system = bar < 0 ? '' : s.substring(0, bar);
      const code = bar < 0 ? s : s.substring(bar + 1);
      if (!system) {
        if ((cd.language != null && cd.language.code === code) || (cd.use != null && cd.use.code === code)) {
          return true;
        }
        continue;
      }
      if (cd.use != null && cd.use.system === system && cd.use.code === code) {
        return true;
      }
      if (cd.language != null && system === 'urn:ietf:bcp:47' && code === cd.language.code) {
        return true;
      }
    }
    return false;
  }

  isValidating() {
    return false;
  }

  opName() {
    return 'expansion';
  }

  /**
   * Whether the value set's display for a code is in the same language as the display chosen from
   * the code system, so that it takes that display's place. A display with no language is in the
   * code system's language
   */
  #sameDisplayLanguage(vsDisplay, csDisplay, cs) {
    const def = cs ? cs.defLang() : null;
    const a = vsDisplay.language ? vsDisplay.language.code : def;
    const b = csDisplay.language ? csDisplay.language.code : def;
    return (a || '') === (b || '');
  }

  redundantDisplay(n, lang, use, value) {
    if (!((lang == null) && (!this.valueSet.language)) || ((lang) && lang.code.startsWith(this.valueSet.language))) {
      return false;
    } else if (!((use == null) || (use.code === 'display'))) {
      return false;
    } else {
      return value.asString === n.display;
    }
  }

  /**
   * The response limit (limitCount: the request's, or for an imported value set, the internal
   * limit), checked before a code is added to the expansion, by every path that adds one
   * (includeCode, importValueSetItem). At the limit: when the page asked for (count and offset)
   * is full, the expansion is done, without a total; otherwise the expansion is too costly
   * (VALUESET_TOO_COSTLY). Exclusions are no exception: they are all processed before any
   * include, so the codes already in the list stay in it. Only counting (count=0), nothing is
   * returned, so the limit is how far a walk may go (walkLimit)
   * @param {string} srcURL - the value set, for the message
   */
  #checkLimit(srcURL) {
    if (this.#hasImportBound() && this.#requiredSupplementsSatisfied() && this.fullList.length >= this.importBound.totalCutoff) {
      this.importBoundReached = true;
      this.noTotal();
      throw new Issue('information', 'informational', null, null, null, null).setFinished();
    }
    const limit = this.count === 0 ? this.walkLimit : this.limitCount;
    if (limit > 0 && this.fullList.length >= limit) {
      if (this.count > -1 && this.offset > -1 && this.count + this.offset > 0 && this.walked + this.fullList.length >= this.count + this.offset) {
        this.noTotal();
        throw new Issue('information', 'informational', null, null, null, null).setFinished();
      } else {
        throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyMessage(srcURL, '>' + limit), null, 422).withDiagnostics(this.worker.opContext.diagnostics());
      }
    }
  }

  #noteUsedCodeSystem(expansion, cs, system, version) {
    if (expansion === this._notedUsedExp && cs === this._lastNotedCs && system === this._lastNotedSys && version === this._lastNotedVer) {
      return;
    }
    if (expansion !== this._notedUsedExp) {
      this._notedUsedExp = expansion;
      this._notedUsedCs.clear();
    }
    const s = this.canonical(system, version);
    if (!this._notedUsedCs.has(s)) {
      this._notedUsedCs.add(s);
      this.addParamUri(expansion, 'used-codesystem', s);
    }
    if (cs != null && !this._notedSuppCs.has(cs)) {
      this._notedSuppCs.add(cs);
      const ts = cs.listSupplements(false);
      for (const vs of ts) {
        this.reportedSupplements.add(vs);
      }
    }
    this._lastNotedCs = cs;
    this._lastNotedSys = system;
    this._lastNotedVer = version;
  }

  #isExcludedSync(system, version, code) {
    if (this.excludedSystems.size > 0) {
      if (this.excludedSystems.has(system)) {
        return true;
      }
      const key = this.doingVersion && !this.params.versionsMatch ? system + '|' + version : system;
      if (this.excludedSystems.has(key)) {
        return true;
      }
    }
    if (this.excluded.size > 0) {
      const key = (this.doingVersion && !this.params.versionsMatch ? system + '|' + version : system) + '#' + code;
      if (this.excluded.has(key)) {
        return true;
      }
    }
    return false;
  }

  #includeCodeSync(cs, parent, system, version, code, isAbstract, isInactive, deprecated, status, displays, definition, itemWeight, expansion, imports, csExtList, vsExtList, csProps, expProps, excludeInactive, srcURL, deferredRead = null, checkedExcluded = false) {
    let result = null;
    this.worker.deadCheck('processCode');

    if (!this.passesImports(imports, system, code, 0)) {
      return null;
    }
    if (isInactive && excludeInactive) {
      return null;
    }
    if (!checkedExcluded && this.#isExcludedSync(system, version, code)) {
      return null;
    }

    if (this.#overSystemCap(cs)) {
      return null;
    }

    this.#checkLimit(srcURL);

    if (expansion && !this.noDetails) {
      this.#noteUsedCodeSystem(expansion, cs, system, version);
    }

    const s = this.keyS(system, version, code);

    if (!this.map.has(s) && !this.walkedKeys.has(s)) {
      // a code outside the page, on an expansion that doesn't walk to it: only counted and kept
      // for deduplication, never returned (see #outsidePage)
      const outsidePage = this.#outsidePage();
      const n = {};
      n.system = system;
      n.code = code;
      if (this.doingVersion) {
        n.version = version;
      }
      if (isAbstract) {
        n.abstract = isAbstract;
      }
      if (isInactive) {
        n.inactive = true;
      }
      if (deferredRead) {
        Object.defineProperty(n, DEFERRED_DETAILS, { value: { expander: this, cs, expansion, read: deferredRead }, configurable: true, writable: true });
      } else if (!this.noDetails && !outsidePage) {
        this.#addDetails(n, cs, code, status, deprecated, displays, definition, expansion, csExtList, vsExtList, csProps);
      }
      this.fullList.push(n);
      this.map.set(s, n);
      if (parent != null && !this.noDetails) {
        if (!parent.contains) {
          parent.contains = [];
        }
        parent.contains.push(n);
      } else {
        this.rootList.push(n);
      }
      result = n;
    } else {
      this.canBeHierarchy = false;
    }
    return result;
  }

  /**
   * @param {function(): Promise<Object>} [deferredRead] - the code's details are not added now, but
   *   read with this when an importing expansion returns the code (see deferDetails, #readDetails)
   */
  async includeCode(cs, parent, system, version, code, isAbstract, isInactive, deprecated, status, displays, definition, itemWeight, expansion, imports, csExtList, vsExtList, csProps, expProps, excludeInactive, srcURL, deferredRead = null) {
    if (this.excludedProviders.length > 0) {
      this.worker.deadCheck('processCode');
      if (!this.passesImports(imports, system, code, 0)) {
        return null;
      }
      if (isInactive && excludeInactive) {
        return null;
      }
      if (await this.isExcluded(system, version, code)) {
        return null;
      }
      return this.#includeCodeSync(cs, parent, system, version, code, isAbstract, isInactive, deprecated, status, displays, definition, itemWeight, expansion, imports, csExtList, vsExtList, csProps, expProps, excludeInactive, srcURL, deferredRead, true);
    }
    return this.#includeCodeSync(cs, parent, system, version, code, isAbstract, isInactive, deprecated, status, displays, definition, itemWeight, expansion, imports, csExtList, vsExtList, csProps, expProps, excludeInactive, srcURL, deferredRead, false);
  }

  /**
   * The details of a code in the expansion: status and other properties, label, order and weight,
   * the extensions carried over, the display and designations (see includeCode)
   */
  #addDetails(n, cs, code, status, deprecated, displays, definition, expansion, csExtList, vsExtList, csProps) {
    if (status && status.toLowerCase() !== 'active') {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#status', 'status', "valueCode", status);
    } else if (deprecated) {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#status', 'status', "valueCode", 'deprecated');
    }

    if (Extensions.has(csExtList, 'http://hl7.org/fhir/StructureDefinition/codesystem-label')) {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#label', 'label', "valueString", Extensions.readString(csExtList, 'http://hl7.org/fhir/StructureDefinition/codesystem-label'));
    }
    if (Extensions.has(vsExtList, 'http://hl7.org/fhir/StructureDefinition/valueset-label')) {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#label', 'label', "valueString", Extensions.readString(vsExtList, 'http://hl7.org/fhir/StructureDefinition/valueset-label'));
    }

    if (Extensions.has(csExtList, 'http://hl7.org/fhir/StructureDefinition/codesystem-conceptOrder')) {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#order', 'order', "valueDecimal", Extensions.readNumber(csExtList, 'http://hl7.org/fhir/StructureDefinition/codesystem-conceptOrder', undefined));
    }
    if (Extensions.has(vsExtList, 'http://hl7.org/fhir/StructureDefinition/valueset-conceptOrder')) {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#order', 'order', "valueDecimal", Extensions.readNumber(vsExtList, 'http://hl7.org/fhir/StructureDefinition/valueset-conceptOrder', undefined));
    }

    if (Extensions.has(csExtList, 'http://hl7.org/fhir/StructureDefinition/itemWeight')) {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#itemWeight', 'weight', "valueDecimal", Extensions.readNumber(csExtList, 'http://hl7.org/fhir/StructureDefinition/itemWeight', undefined));
    }
    if (Extensions.has(vsExtList, 'http://hl7.org/fhir/StructureDefinition/itemWeight')) {
      this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#itemWeight', 'weight', "valueDecimal", Extensions.readNumber(vsExtList, 'http://hl7.org/fhir/StructureDefinition/itemWeight', undefined));
    }

    if (csExtList != null) {
      for (const ext of csExtList) {
        if (COPIED_CS_EXT_URLS.has(ext.url)) {
          if (!n.extension) {
            n.extension = [];
          }
          n.extension.push(ext);
        }
        if (ext.url === STANDARDS_STATUS_EXT_URL) {
          this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#status', 'status', "valueCode", getValuePrimitive(ext));
        }
      }
    }

    if (vsExtList != null) {
      for (const ext of vsExtList) {
        if (COPIED_VS_EXT_URLS.has(ext.url)) {
          if (!n.extension) {
            n.extension = [];
          }
          n.extension.push(ext);
        }
      }
    }

    // display and designations
    let pref = displays.preferredDesignation(this.params.workingLanguages(), this.reportedSupplements);
    // A display the value set gives for the code is the display in the expansion, in place of the
    // code system's display in the same language. The code system's display is the correct display
    // for a Coding made from the expansion, so it is always returned too, as a designation
    // (use: acceptable) - unless the code system's displays are
    // only advisory (UCUM), when it isn't the correct display, and isn't returned
    let csDisplay = null;
    const vsDisplay = displays.designations.find(d => d.valueSetDisplay);
    if (vsDisplay && pref && pref !== vsDisplay && this.#sameDisplayLanguage(vsDisplay, pref, cs)) {
      csDisplay = pref;
      pref = vsDisplay;
    }
    if (pref && pref.value) {
      n.display = pref.value;
    }
    if (csDisplay && cs && cs.displaysAreOnlyAdvisory()) {
      csDisplay = null; // only another designation, returned with includeDesignations like the rest
    }
    if (csDisplay && csDisplay.value && csDisplay.value !== n.display) {
      const d = { use: { ...DesignationUse.ACCEPTABLE }, value: csDisplay.value };
      if (csDisplay.language) {
        d.language = csDisplay.language.code;
      }
      n.designation = [d];
    }

    // a designation parameter names the designations wanted, so it lists them without
    // includeDesignations; an explicit includeDesignations=false still wins
    const listDesignations = this.params.includeDesignations ||
      (this.params.hasDesignations && !this.params.hasIncludeDesignations);
    if (listDesignations) {
      for (const t of displays.designations) {
        if (t !== pref && t !== csDisplay && this.useDesignation(t) && t.value != null && !this.redundantDisplay(n, t.language, t.use, t.value)) {
          if (!n.designation) {
            n.designation = [];
          }
          if (t.supplement && t.supplement.vurl) {
            this.reportedSupplements.add(t.supplement.vurl);
          }
          n.designation.push(t.asObject());
        }
      }
    }

    // '*' asks for every property the code system defines for the concept (R6's
    // ValueSet.compose.property allows it, and a request can name it too). It is handled
    // here rather than by expanding it into a list of names, because which properties
    // exist is a property of the concept, not of the request
    if (this.params.properties.includes('*') && csProps != null && cs != null) {
      for (const cp of csProps) {
        const vn = getValueName(cp);
        this.defineProperty(expansion, n, this.getPropUrl(cs, cp.code, cp), cp.code, vn, cp[vn], true);
      }
    }

    // properties the code system always reports (ICD-11's classificationCode), unless
    // the request asked for them anyway and the loops here add them
    if (csProps != null && cs != null && !this.params.properties.includes('*')) {
      for (const pn of cs.mandatoryExpansionProperties()) {
        if (!this.params.properties.includes(pn)) {
          for (const cp of csProps.filter(p => p.code === pn)) {
            const vn = getValueName(cp);
            this.defineProperty(expansion, n, this.getPropUrl(cs, pn, cp), pn, vn, cp[vn], true);
          }
        }
      }
    }

    for (const pn of this.params.properties) {
      if (pn === '*') {
        continue; // done above
      } else if (pn === 'definition') {
        if (definition) {
          this.defineProperty(expansion, n, 'http://hl7.org/fhir/concept-properties#definition', pn, "valueString", definition);
        }
      } else if (pn === 'usage-count') {
        // nothing, when the tracker has no counts for the code system (or is off)
        const usages = cs.usages();
        const counter = usages ? usages.get(code) : null;
        this.defineProperty(expansion, n, 'http://fhir.org/FHIRsmith/CodeSystem/concept-properties#usage-count', pn, "valueInteger", counter ? counter.count : 0);
      } else if (csProps != null && cs != null) {
        for (const cp of csProps) {
          if (cp.code === pn) {
            let vn = getValueName(cp);
            let v = cp[vn];
            // a concept may carry the same property more than once (the
            // "dup" property in the test code system has two values)
            this.defineProperty(expansion, n, this.getPropUrl(cs, pn, cp), pn, vn, v, true);
          }
        }
      }
    }
  }

  /**
   * expandLimitation() caps how many codes a single code system may contribute (e.g. CPT limits
   * enumeration to 1000 codes by agreement with the AMA): count this code against its system's
   * cap, and say whether it is over. (NB: expandLimitation and system are methods - read as
   * properties, cs.expandLimitation > 0 compares the function object and is always false, which
   * silently disabled this cap.)
   */
  #overSystemCap(cs) {
    const expandLimit = cs != null ? cs.expandLimitation() : 0;
    if (expandLimit > 0) {
      let cnt = this.csCounter.get(cs.system());
      if (cnt == null) {
        cnt = new ValueSetCounter();
        this.csCounter.set(cs.system(), cnt);
      }
      cnt.increment();
      if (cnt.count > expandLimit) {
        this.#noteCapCut(cs);
        return true;
      }
    }
    return false;
  }

  /**
   * Whether the code system has already contributed all the codes its cap (expandLimitation)
   * allows: then nothing more of it can be in the expansion, so there's no need to walk it further
   */
  #capReached(cs) {
    const expandLimit = cs != null ? cs.expandLimitation() : 0;
    if (!(expandLimit > 0)) {
      return false;
    }
    const cnt = this.csCounter.get(cs.system());
    return cnt != null && cnt.count >= expandLimit;
  }

  /**
   * A code system's cap kept a code out: if the page asked for wasn't yet full (or there is no
   * page - all the codes were asked for), the response is missing codes it would otherwise have,
   * and gets an expansion-issue saying why. A code kept out after the page is full only changes
   * the total, which is reported anyway (see the whole-system include in includeCodes)
   */
  #noteCapCut(cs) {
    if (this.capCut == null && !this.pageFilled()) {
      this.capCut = { system: cs.system(), limit: cs.expandLimitation() };
    }
  }

  /**
   * A code that an include lists (compose.include.concept) isn't in its code system. If the
   * server is configured to treat that as an error (modules.tx.errorsForInvalidCodes), the value
   * set can't be expanded: a 422. Otherwise the code is left out, and the expansion says so with
   * an expansion-issue (see expand()). A code missing from a fragment or example code system may
   * be in some other part of it, so that is only ever a warning
   */
  #unknownListedCode(cs, code) {
    const system = this.canonical(cs.system(), cs.version());
    this.#unknownCode(cs, 'VALUESET_EXPANSION_INCLUDE_UNKNOWN_CODE', [code, system], system + '#' + code);
  }

  /**
   * An include filter names a code that isn't in its code system (cs.filterConceptCodes: a filter
   * that selects by concept - is-a, is-not-a, descendent-of, child-of, descendent-leaf,
   * generalizes, =, and in, any code of its list - and whatever else the provider says names
   * codes): like a listed code that isn't
   * (see #unknownListedCode), the value set can't be expanded (errorsForInvalidCodes), or the
   * include contributes no codes, and the expansion says so. Checked here, before the provider is
   * asked, so every code system behaves the same way (left to themselves, some return nothing,
   * some fail). not-in and regex are not checked
   * @returns {Promise<boolean>} true if a filter names an unknown code (the include is skipped)
   */
  async #filterNamesUnknownCode(cs, filters) {
    let unknown = false;
    for (const fc of filters) {
      let missing = false;
      for (const code of (fc && fc.value ? cs.filterConceptCodes(fc.property, fc.op, fc.value) : [])) {
        let loc = null;
        try {
          loc = await cs.locate(code);
        } catch (e) {
          loc = null;
        }
        if (!loc || !loc.context) {
          missing = true;
          break;
        }
      }
      if (missing) {
        const system = this.canonical(cs.system(), cs.version());
        this.#unknownCode(cs, 'VALUESET_EXPANSION_FILTER_UNKNOWN_CODE', [fc.property, fc.op, fc.value, system],
          system + '#' + fc.property + ' ' + fc.op + ' ' + fc.value);
        unknown = true;
      }
    }
    return unknown;
  }

  /**
   * A code the value set names isn't in its code system: an error if the server is configured
   * that way (errorsForInvalidCodes; the message id with _ERROR), else noted for an
   * expansion-issue warning (see expand()). A fragment or example code system is only ever warned about
   */
  #unknownCode(cs, msgId, params, key) {
    if (this.worker.errorsForInvalidCodes && cs.contentMode() === 'complete') {
      throw new Issue('error', 'code-invalid', null, msgId + '_ERROR',
        this.worker.i18n.translate(msgId + '_ERROR', this.params.HTTPLanguages, params), 'invalid-code', 422);
    }
    if (!this.unknownCodes) {
      this.unknownCodes = new Map();
    }
    if (!this.unknownCodes.has(key)) {
      this.unknownCodes.set(key, { msgId, params });
    }
  }

  /**
   * Tell the user something about how the expansion was made that they should know (e.g. that
   * codes are missing, and why): an expansion-issue extension on the expansion, referring to a
   * contained OperationOutcome with the issue
   * @param {Object} vs the ValueSet being returned
   * @param {Object} exp its expansion
   * @param {Issue|Issue[]} issue the issue (or issues, reported in one OperationOutcome)
   */
  addExpansionIssue(vs, exp, issue) {
    this.#addExpansionIssueJson(vs, exp, (Array.isArray(issue) ? issue : [issue]).map(i => i.asIssue()));
  }

  /** addExpansionIssue, with the OperationOutcome's issues as they are in JSON */
  #addExpansionIssueJson(vs, exp, issues) {
    if (!vs.contained) {
      vs.contained = [];
    }
    let n = 1;
    while (vs.contained.some(r => r.id === 'oo' + n)) {
      n++;
    }
    const id = 'oo' + n;
    vs.contained.push({ resourceType: 'OperationOutcome', id, issue: issues });
    if (!exp.extension) {
      exp.extension = [];
    }
    exp.extension.push({ url: 'http://hl7.org/fhir/StructureDefinition/expansion-issue', valueReference: { reference: '#' + id } });
  }

  /**
   * The issues an imported value set's expansion reported (each expansion-issue refers to a contained
   * OperationOutcome), kept to be reported by this expansion too: a problem in an import is a problem
   * in the expansion that uses it, whether the import adds codes or only says which (A11). An import
   * that imports others has already taken theirs
   */
  #collectImportedIssues(result) {
    const exp = result.expansion;
    for (const ext of (exp && exp.extension) || []) {
      if (ext.url !== 'http://hl7.org/fhir/StructureDefinition/expansion-issue' || !ext.valueReference || !ext.valueReference.reference) {
        continue;
      }
      const id = ext.valueReference.reference.replace(/^#/, '');
      const oo = (result.contained || []).find(r => r.resourceType === 'OperationOutcome' && r.id === id);
      if (oo && oo.issue && oo.issue.length > 0) {
        if (!this.importedIssues) {
          this.importedIssues = [];
        }
        this.importedIssues.push(oo.issue);
      }
    }
  }

  /**
   * The imported value sets' issues (see #collectImportedIssues), after this expansion's own: each
   * reported once - an import used twice, or two imports with the same problem, or one this
   * expansion has found itself (e.g. a request supplement's), is not reported again
   */
  /**
   * valueset-unclosed (0..1) and its reason, once each on the expansion, whatever number of
   * includes (fragments, grammars, imports, a stored expansion) marked it: the first unclosed,
   * and one reason with the different reasons in it
   * @param {Object} exp - the expansion
   */
  #singleUnclosed(exp) {
    if (!Array.isArray(exp.extension)) {
      return;
    }
    const UNCLOSED = 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed';
    const REASON = 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason';
    const reasons = [];
    let unclosed = null;
    let reason = null;
    const kept = [];
    for (const ext of exp.extension) {
      if (ext.url === UNCLOSED) {
        if (!unclosed) {
          unclosed = ext;
          kept.push(ext);
        }
      } else if (ext.url === REASON) {
        if (ext.valueString && !reasons.includes(ext.valueString)) {
          reasons.push(ext.valueString);
        }
        if (!reason) {
          reason = { ...ext };
          kept.push(reason);
        }
      } else {
        kept.push(ext);
      }
    }
    if (reason && reasons.length > 0) {
      reason.valueString = reasons.join('; ');
    }
    exp.extension = kept;
  }

  #addImportedIssues(vs, exp) {
    if (!this.importedIssues) {
      return;
    }
    const seen = new Set();
    for (const r of vs.contained || []) {
      if (r.resourceType === 'OperationOutcome') {
        for (const i of r.issue || []) {
          seen.add(JSON.stringify(i));
        }
      }
    }
    for (const group of this.importedIssues) {
      const fresh = group.filter(i => {
        const key = JSON.stringify(i);
        if (seen.has(key)) {
          return false;
        }
        seen.add(key);
        return true;
      });
      if (fresh.length > 0) {
        this.#addExpansionIssueJson(vs, exp, fresh);
      }
    }
  }

  /**
   * Synchronous fast path for #beforePage when excludedProviders is empty.
   * @returns {boolean|null}
   */
  #beforePageSync(cs, system, version, code, isInactive, excludeInactive, imports) {
    if (!this.paging || (this.walked >= this.offset && !this.pageFilled())) {
      return null;
    }
    if (!this.passesImports(imports, system, code, 0) || (isInactive && excludeInactive)
        || this.#isExcludedSync(system, version, code)
        || this.#overSystemCap(cs)) {
      return false;
    }
    return this.#walk(this.keyS(system, version, code));
  }

  /**
   * Before the page of a paged expansion (count and offset, see handleCompose), a code that would
   * be included is only counted: its key is kept, for deduplication, and nothing is read or built.
   * The tests are includeCode's, in the same order, so a code counts here exactly when it would be
   * included there. Call it first, before reading the concept's details.
   * @returns {Promise<boolean|null>} null: not before the page (or not paging) - include the code
   *   as usual; true: counted, go on to the next; false: it would not be included, go on to the next
   */
  async #beforePage(cs, system, version, code, isInactive, excludeInactive, imports) {
    if (!this.paging || (this.walked >= this.offset && !this.pageFilled())) {
      return null;
    }
    if (!this.passesImports(imports, system, code, 0) || (isInactive && excludeInactive)
        || (this.excludedProviders.length > 0 ? await this.isExcluded(system, version, code) : this.#isExcludedSync(system, version, code))
        || this.#overSystemCap(cs)) {
      return false;
    }
    return this.#walk(this.keyS(system, version, code));
  }

  /**
   * Count a code before the page, or after it (for the total): false if it was already counted
   * or included
   */
  #walk(key) {
    if (this.walkedKeys.has(key) || this.map.has(key)) {
      this.canBeHierarchy = false;
      return false;
    }
    this.walkedKeys.add(key);
    if (this.pageFilled()) {
      this.counted++;
      this.#finishIfPageFilled();
      return true;
    }
    this.walked++;
    if (this.walked + this.count > this.walkLimit) {
      const label = this.vsLabel();
      throw new Issue('error', 'too-costly', null, 'VALUESET_TOO_COSTLY_PAGE', label
        ? this.worker.i18n.translate('VALUESET_TOO_COSTLY_PAGE', this.params.httpLanguages, [label, this.offset, this.count, this.walkLimit])
        : this.worker.i18n.translate('VALUESET_TOO_COSTLY_PAGE_REQUEST', this.params.httpLanguages, [this.offset, this.count, this.walkLimit]),
      null, 422).withDiagnostics(this.worker.opContext.diagnostics());
    }
    return true;
  }

  /**
   * Paging: once the page is full, the rest of the walk only counts codes, for the total - and the
   * total is only reported for an expansion within the response limit, as on an unpaged one (where
   * includeCode stops at the limit). So once the codes seen reach the limit, stop: no total. And when
   * the provider has said how big the selection is (providerSize), there is nothing to count: stop
   * as soon as the page is full
   */
  #finishIfPageFilled() {
    if (this.paging && this.pageFilled() && this.providerSize != null) {
      // the provider has said how many codes the walk would count: report that, as the walk would
      // have (only within the limit), and stop
      if (this.providerSize < this.limitCount) {
        this.total = this.providerSize;
        this.totalStatus = 'set';
      } else {
        this.noTotal();
      }
      throw new Issue('information', 'informational', null, null, null, null).setFinished();
    }
    if (this.paging && this.pageFilled() && this.walked + this.fullList.length + this.counted >= this.limitCount) {
      this.noTotal();
      throw new Issue('information', 'informational', null, null, null, null).setFinished();
    }
  }

  /**
   * Paging: whether the next n codes, if all are included, fall inside the page - so each will be
   * built, and none only counted. (Fewer may be included: filters, excludes and repeats only make
   * the list shorter, so it still fits)
   * @param {number} n
   * @returns {boolean}
   */
  #pageHolds(n) {
    const start = this.walked + this.fullList.length;
    return start >= this.offset && start + n <= this.offset + this.count;
  }

  /**
   * Whether the size of the one selection an include makes (a whole code system, or one filter set)
   * is the total of the expansion, as count=0 trusts it: the include is the whole value set (no
   * other include, no exclude), and no code in the selection is left out (inactive ones, or over
   * the code system's cap on how many codes it contributes)
   */
  /**
   * Whether a code passes the request's activeOnly and excludeNotForUI: it isn't inactive (with
   * activeOnly), and isn't abstract (with excludeNotForUI) - however it came to be in the value
   * set: the whole code system, a filter, or listed (A9: excludeNotForUI was only applied to a
   * walk of the whole code system)
   */
  async #passesStatus(cs, context) {
    return (!this.params.activeOnly || !await cs.isInactive(context)) && (!this.params.excludeNotForUI || !await cs.isAbstract(context));
  }

  #sizeIsTotal(compose, cs, excludeInactive) {
    return (compose.include || []).length === 1 && this.#nothingLeftOut(compose, cs, excludeInactive);
  }

  /**
   * Whether every code of a selection (a whole code system, or one filter set) goes into the
   * expansion, as far as the request, the excludes and the code system's cap go: no inactive or
   * not-for-UI codes left out, nothing excluded, no cap on how many codes the code system
   * contributes. (Not whether an earlier include has already listed some of them: #restIsNew)
   */
  #nothingLeftOut(compose, cs, excludeInactive) {
    return !excludeInactive && !this.params.activeOnly && !this.params.excludeNotForUI && !this.hasExclusions
      && (compose.exclude || []).length === 0 && !(cs.expandLimitation() > 0);
  }

  /**
   * Paging, the page full, part way through the one filter set of an include: whether the walk
   * can stop reading the set and add the members it hasn't reached (`rest` of them) to the count
   * for the total, as it would have counted them one by one (#beforePage, #walk) - reading every
   * one from the code system to do it (a page of 10 of the 129,012 descendants of a SNOMED CT
   * concept read 10,000 concepts, the response limit, to report no total).
   *
   * It can when each of them would have been counted: none is left out (`nothingLeftOut`:
   * #nothingLeftOut, and the include is just the filter), and none is already in the expansion -
   * no include before this one named the code system, or imported a value set. And when
   * counting them all at once can't hide a code that a later include lists again: either the
   * count now reaches the response limit, where the walk stops with no total whatever comes
   * later (#finishIfPageFilled), or no include still to come names the code system or imports a
   * value set. Otherwise the walk goes on as before, keeping the keys of the codes it counts.
   * @param {Object} cset - the include
   * @param {CodeSystemProvider} cs
   * @param {boolean} nothingLeftOut
   * @param {number} rest - the members of the set not yet reached
   * @returns {boolean}
   */
  #restIsNew(cset, cs, nothingLeftOut, rest) {
    if (!this.paging || !this.pageFilled() || this.providerSize != null || !nothingLeftOut || !(rest > 0)) {
      return false;
    }
    const sameSystem = (s) => s === cset.system || s === cs.system();
    if (this.importsIncluded || [...this.systemsIncluded].some(sameSystem)) {
      return false;
    }
    if (this.walked + this.fullList.length + this.counted + rest >= this.limitCount) {
      return true;
    }
    return !this.includesToCome.some(c => (c.valueSet && c.valueSet.length > 0) || sameSystem(c.system));
  }

  /**
   * A paged expansion: the provider's size of the selection it walks is its total (see
   * #finishIfPageFilled), when the provider gives one
   */
  #useProviderSize(size) {
    if (typeof size === 'number' && size >= 0) {
      this.worker.opContext.log('paged: the provider gives the total');
      this.providerSize = size;
    }
  }

  /**
   * Whether the page asked for (count and offset) is one the limits allow, as far as can be told
   * before the walk: a paged walk checks the walk limit as it goes (#walk), so a value set that
   * ends before the page is an empty page, not a refusal
   */
  #pageFits() {
    if (!(this.count > 0) || this.count > this.limitCount) {
      return false;
    }
    return this.paging || this.count + Math.max(this.offset, 0) <= this.limitCount;
  }

  excludeCode(cs, system, version, code, expansion, imports) {
    this.worker.deadCheck('excludeCode');
    if (!this.passesImports(imports, system, code, 0)) {
      return;
    }

    if (expansion) {
      const s = this.canonical(system, version);
      this.addParamUri(expansion, 'used-codesystem', s);
      if (cs) {
        const ts= cs.listSupplements(false);
        for (const vs of ts) {
          this.reportedSupplements.add(vs);
        }
      }
    }

    let key = (this.doingVersion && !this.params.versionsMatch ? system + '|' + version : system) + '#' + code
    this.excluded.add(key);
  }

  async checkCanExpandValueSet(uri, version, source) {
    const vs = await this.worker.findValueSet(uri, version, source);
    if (vs == null) {
      if (!version && uri.includes('|')) {
        version = uri.substring(uri.indexOf('|') + 1);
        uri = uri.substring(0, uri.indexOf('|'));
      }
      if (!version) {
        throw new Issue('error', 'not-found', null, 'VS_EXP_IMPORT_UNK', this.worker.i18n.translate('VS_EXP_IMPORT_UNK', this.params.httpLanguages, [uri]), 'unknown', 422);
      } else {
        throw new Issue('error', 'not-found', null, 'VS_EXP_IMPORT_UNK_PINNED', this.worker.i18n.translate('VS_EXP_IMPORT_UNK_PINNED', this.params.httpLanguages, [uri, version]), 'not-found', 422);
      }
    } else {
      this.worker.seeSourceVS(vs, uri);
    }
  }

  /**
   * @param {boolean} [deferDetails] - its codes' details are left to be read when this expansion
   *   returns them (see deferDetails): for an import used only for which codes it has, or one this
   *   expansion returns only some codes of (#importDefers)
   * @param {{pageEnd: number, totalCutoff: number}|null} [importBound] - stop bound propagated
   *   from a paged pure-union outer expansion (see #importBoundFor)
   */
  async expandValueSet(uri, version, vs, filter, notClosed, deferDetails = false, importBound = null) {

    if (!vs) {
      if (version) {
        throw new Issue('error', 'not-found', null, 'VS_EXP_IMPORT_UNK_PINNED', this.worker.i18n.translate('VS_EXP_IMPORT_UNK_PINNED', this.params.httpLanguages, [uri, version]), "not-found", 422);
      } else if (uri.includes('|')) {
        throw new Issue('error', 'not-found', null, 'VS_EXP_IMPORT_UNK_PINNED', this.worker.i18n.translate('VS_EXP_IMPORT_UNK_PINNED', this.params.httpLanguages, [uri.substring(0, uri.indexOf("|")), uri.substring(uri.indexOf("|")+1)]), "not-found", 422);
      } else {
        throw new Issue('error', 'not-found', null, 'VS_EXP_IMPORT_UNK', this.worker.i18n.translate('VS_EXP_IMPORT_UNK', this.params.httpLanguages, [uri]), "not-found", 422);
      }
    }
    let worker = new ExpandWorker(this.worker.opContext, this.worker.log, this.worker.provider, this.worker.languages, this.worker.i18n);
    worker.additionalResources = this.worker.additionalResources;
    worker.errorsForInvalidCodes = this.worker.errorsForInvalidCodes;
    // we're going to let this one do more expansion for technical reasons
    let paramsInner = this.params.clone();
    paramsInner.supplements = new Set();
    paramsInner.limit = this.internalLimit;
    let expander = new ValueSetExpander(worker, paramsInner);
    for (const s of this.#allSupplements()) {
      expander.inheritedSupplements.add(s);
    }
    expander.internalLimit = this.internalLimit;
    expander.externalLimit = this.internalLimit; // it's deliberate that this is the internal limit
    expander.deferDetails = deferDetails;
    expander.importBound = importBound;
    let result = await expander.expand(vs, filter, false);
    if (result == null) {
      throw new Issue('error', 'not-found', null, 'VS_EXP_IMPORT_UNK', this.worker.i18n.translate('VS_EXP_IMPORT_UNK', this.params.httpLanguages, [uri]), 'unknown');
    }
    for (const s of expander.usedSupplements) {
      this.usedSupplements.add(s);
    }
    if (Extensions.has(result.expansion, 'http://hl7.org/fhir/params/questionnaire-extensions#closed')) {
      notClosed.value = true;
    }
    this.#collectImportedIssues(result);
    return result;
  }

  async importValueSet(vs, expansion, imports, offset) {
    let count = 0;
    this.canBeHierarchy = false;
    for (let p of vs.expansion.parameter || []) {
      let vn = getValueName(p);
      let v = getValuePrimitive(p);
      this.addParam(expansion, p.name, vn, v);
    }
    this.checkResourceCanonicalStatus(expansion, vs, this.valueSet);

    const imported = [];
    // the expansions whose property declarations the codes returned use: the import's, and, for
    // codes whose details were read only now (see #buildDeferred), the ones that added them
    const sources = new Set([vs.expansion]);
    // the versions of the code systems the import used: when this expansion has more than one
    // version of a code system (doingVersion), its codes carry versions, the imported ones too
    // (triage B15)
    const prior = this.importVersions;
    this.importVersions = new Map();
    for (const p of vs.expansion.parameter || []) {
      const v = p.name === 'used-codesystem' ? getValuePrimitive(p) : null;
      if (v && v.includes('|')) {
        this.importVersions.set(v.substring(0, v.indexOf('|')), v.substring(v.indexOf('|') + 1));
      }
    }
    try {
      for (const c of vs.expansion.contains || []) {
        const _y = this.worker.maybeYield('importValueSet');
        if (_y) await _y;
        count += await this.importValueSetItem(null, c, imports, offset, imported, sources);
      }
    } finally {
      this.importVersions = prior;
      for (const source of sources) {
        this.importPropertyDefinitions(expansion, source.property, imported);
      }
    }
    if (vs.expansion && vs.expansion[IMPORT_BOUND_REACHED]) {
      if (this.paging && this.pageFilled()) {
        this.noTotal();
        throw new Issue('information', 'informational', null, null, null, null).setFinished();
      }
      if (this.#hasImportBound()) {
        this.importBoundReached = true;
        this.noTotal();
        if (this.#requiredSupplementsSatisfied() && this.fullList.length >= this.importBound.pageEnd) {
          throw new Issue('information', 'informational', null, null, null, null).setFinished();
        }
      }
    }
    return count;
  }

  async importValueSetItem(p, c, imports, offset, imported, sources) {
    let count = 0;
    const _y0 = this.worker.maybeYield('importValueSetItem');
    if (_y0) await _y0;
    const orig = c;
    if (this.doingVersion && !c.version && this.importVersions && this.importVersions.has(c.system)) {
      // a copy: the import's expansion isn't changed (its own contains are walked below)
      c = { ...c, version: this.importVersions.get(c.system) };
      delete c.contains;
    }
    const s = this.keyC(c);
    if (this.paging && (this.walked < this.offset || this.pageFilled()) && this.passesImports(imports, c.system, c.code, offset)
        && !(await this.isExcluded(c.system, c.version, c.code))) {
      if (this.#walk(s)) {
        count++;
      }
    } else if (this.passesImports(imports, c.system, c.code, offset) && !this.map.has(s) && !this.walkedKeys.has(s) && !(await this.isExcluded(c.system, c.version, c.code))) {
      // an imported code counts against this expansion's limit like any other
      this.#checkLimit(this.valueSet ? this.valueSet.vurl : null);
      if (!this.deferDetails && !this.noDetails && !this.#outsidePage()) {
        // returned: its details, if they were left to be read
        await this.#buildDeferred(c, sources);
      }
      count++;
      if (imported) {
        imported.push(c);
      }
      this.fullList.push(c);
      if (p != null) {
        if (!p.contains) {p.contains = [] }
        p.contains.push(c);
      } else {
        this.rootList.push(c);
      }
      this.map.set(s, c);
    }
    for (const cc of orig.contains || []) {
      const _y = this.worker.maybeYield('importValueSetItem');
      if (_y) await _y;
      count += await this.importValueSetItem(c, cc, imports, offset, imported, sources);
    }
    return count;
  }

  /**
   * Exclude the codes of an (expanded) value set. Excludes are processed before includes,
   * so the codes are recorded as excluded - as excludeCode does - and the includes then
   * skip them. (This used to remove them from what had been included so far, which at
   * that point is nothing, so excluding a value set excluded nothing.)
   */
  excludeValueSet(vs, expansion, imports, offset) {
    const walk = (list) => {
      for (const c of list || []) {
        this.worker.deadCheck('excludeValueSet');
        if (c.code && this.passesImports(imports, c.system, c.code, offset)) {
          this.excluded.add((this.doingVersion && !this.params.versionsMatch ? c.system + '|' + c.version : c.system) + '#' + c.code);
        }
        walk(c.contains);
      }
    };
    walk(vs.expansion.contains);
  }

  #allSupplements() {
    if (this.inheritedSupplements.size === 0) {
      return this.requiredSupplements;
    }
    return new Set([...this.requiredSupplements, ...this.inheritedSupplements]);
  }

  async checkSource(cset, exp, filter, srcURL, ts, vsInfo , source, path = 'ValueSet.compose.include') {
    await this.worker.checkAndYield('checkSource');
    Extensions.checkNoModifiers(cset, 'ValueSetExpander.checkSource', path, source && source.vurl ? source.vurl : srcURL);
    let imp = false;
    for (const u of cset.valueSet || []) {
      await this.worker.checkAndYield('checkSource');
      const s = this.worker.pinValueSet(u);
      await this.checkCanExpandValueSet(s, '', source);
      imp = true;
    }

    if (ts.has(cset.system)) {
      const v = ts.get(cset.system);
      if (v !== cset.version) {
        this.doingVersion = true;
      }
    } else {
      ts.set(cset.system, cset.version);
    }

    if (cset.system) {
      const cs = await this.worker.findCodeSystem(cset.system, cset.version, this.params, ['complete', 'fragment'],
        false, true, true, null, this.#allSupplements());
      this.worker.seeSourceProvider(cs, cset.system);
      if (cs == null) {
        // nothing
      } else {
        if (vsInfo && vsInfo.isSimple) {
          vsInfo.handleByCS = cs.handlesSelecting();
        }
        // A code system with no content to expand from is refused like an unknown one: 422
        if (!cs.contentMode()) {
          throw new Issue('error', 'business-rule', null, null, 'The code system definition for ' + cset.system + ' has no content property, so this expansion cannot be performed', 'invalid', 422);
        } else if (cs.contentMode() !== 'complete') {
          if (cs.contentMode() === 'not-present') {
            throw new Issue('error', 'business-rule', null, null, 'The code system definition for ' + cset.system + ' has no content, so this expansion cannot be performed', 'invalid', 422);
          } else if (cs.contentMode() === 'supplement') {
            throw new Issue('error', 'business-rule', null, null, 'The code system definition for ' + cset.system + ' defines a supplement, so this expansion cannot be performed', 'invalid', 422);
          } else if (cs.contentMode() === 'fragment') {
            this.addParamUri(exp, 'used-fragment', cs.system()+ (cs.version() ?  '|' + cs.version(): ""));
            Extensions.addBoolean(exp, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
            Extensions.addString(exp, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason","This extension is based on a fragment of the code system " + cset.system);
          } else {
            this.addParamUri(exp, 'used-codesystem', cs.system() + (cs.version() ? '|' + cs.version() : ''));
            Extensions.addBoolean(exp, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
            Extensions.addString(exp, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "This extension is based on the " + cs.contentMode() + " content of the code system " + cset.system);
          }
        }

        if (!cset.concept && !cset.filter) {
          if (cs.specialEnumeration()) {
            await this.checkCanExpandValueSet(cs.specialEnumeration(), '', null);
          } else if (filter.isNull) {
            // The unclosed marking for a grammar code system is added by
            // processCodes (the actual expansion); checkSource only guards size.
            // Refuse up-front only when enumeration could not succeed anyway:
            // count=0 is answered by counting (no enumeration), and a count/offset
            // window that fits inside limitCount is answered by partial
            // enumeration (includeCode stops at limitCount). Otherwise the walk
            // would only ever end in VALUESET_TOO_COSTLY at limitCount codes -
            // throw the same error now without doing the work.
            // NB: totalCount is a method - as a property read (cs.totalCount) the
            // comparison was against the function object, always false, so this
            // guard was silently dead.
            // (not when the provider will be handed the compose: it pages and counts the
            // selection itself - see processCodes)
            const csTotal = !imp && !(vsInfo && vsInfo.handleByCS) && this.count !== 0 && this.limitCount > 0 ? await cs.totalCount() : -1;
            if (csTotal >= 0 && csTotal > this.limitCount && !this.#pageFits() && !this.#hasImportBound()) {
              // Report the versioned url (vurl), matching the message the
              // enumeration path produces when it hits the same limit - this
              // guard is just that refusal moved earlier.
              throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyCountMessage(source && source.vurl ? source.vurl : srcURL, this.#exactSize(source.jsonObj.compose, cs, this.excludeInactives(source), csTotal), this.limitCount), null, 422).withDiagnostics(this.worker.opContext.diagnostics());
            }
          }
        }
      }
    }
  }

  /**
   * Hand the whole compose to the code system provider (CodeSystemProvider.handlesSelecting /
   * processSelection). Only called for a compose that selects from one system|version and imports
   * no value sets (scanValueSet: isSimple), when the provider says it handles selecting.
   *
   * Returns true when the provider took the compose: its codes are in the expansion, already
   * paged by the provider, with the total it reported. Returns false, having added nothing, when
   * the compose is one this hand-off doesn't cover (a text filter, an enumerated concept list, a
   * filter with no value, content that isn't complete) or the provider declines by returning
   * null: the compose then goes through the usual include/exclude path.
   */
  async processCodes(path, vsSrc, compose, filter, expansion, excludeInactive, notClosed, vsInfo) {
    const includes = compose.include || [];
    const excludes = compose.exclude || [];
    if (!filter.isNull) {
      // the provider isn't told about a text filter
      return false;
    }
    // (codes an include lists carry what the value set says about them - a display, designations,
    // extensions: the provider selects the codes, and those are added here, as the usual path
    // adds them: see #listedConcepts)
    if (includes.some(cset => cset.concept && this.#listedCodesOverLimit(cset.concept.length))) {
      // more codes listed than the response may have, and not a page of them: the usual path
      // counts them and refuses before it reads or builds one
      return false;
    }
    // On a paged expansion of a large pure-enumerated concept list whose size far exceeds the
    // page/limit window (e.g. >100k listed codes with count=1000, offset=0), processSelection()
    // would resolve all listed codes upfront in SQLite (only to fall back to includeCodes if
    // any code is unknown, or drop total >= limitCount). Hand directly to includeCodes so
    // windowed prefetch reads only the page plus up to limitCount codes.
    if (this.paging && this.limitCount > 0 && excludes.length === 0
        && includes.length === 1 && includes[0].concept
        && !(includes[0].filter && includes[0].filter.length)
        && includes[0].concept.length > Math.max(this.limitCount, this.offset + this.count) * SELECTION_BYPASS_WINDOW_FACTOR) {
      return false;
    }
    if ([...includes, ...excludes].some(cset => (cset.filter || []).some(fc => !fc.value))) {
      // the usual path reports the error
      return false;
    }
    const cs = await this.worker.findCodeSystem(vsInfo.system, vsInfo.version, this.params, ['complete', 'fragment'],
      false, false, true, null, this.#allSupplements());
    if (cs == null || cs.contentMode() !== 'complete') {
      return false;
    }
    for (const cset of [...includes, ...excludes]) {
      Extensions.checkNoModifiers(cset, 'ValueSetExpander.processCodes', 'set', vsSrc.vurl);
      for (const fc of cset.filter || []) {
        Extensions.checkNoModifiers(fc, 'ValueSetExpander.processCodes', 'filter', vsSrc.vurl);
        if (await supplementFilter(cs, fc)) {
          // a filter on a property that a supplement in use defines: the provider doesn't know
          // it, and the usual path evaluates it from the supplement
          return false;
        }
      }
    }

    // an include of the whole code system: no filter, and no codes listed
    const wholeSystem = (cset) => !(cset.filter || []).length && !(cset.concept || []).length;
    const importBound = this.#hasImportBound() && this.count < 0 && this.offset < 0
      ? {
          pageEnd: this.#hasAlwaysRelevantGlobalSupplement(cs) ? this.importBound.totalCutoff : this.importBound.pageEnd,
          totalCutoff: this.importBound.totalCutoff
        }
      : null;
    const selection = await cs.processSelection(this.params, includes, excludes, excludeInactive, this.offset, this.count,
      { valueSet: { url: vsSrc.url, version: vsSrc.version }, ...(importBound ? { importBound } : {}) });
    if (selection == null) {
      return false;
    }
    this.worker.opContext.log('compose handled by the code system provider');
    // the first rows of the expansion, expanded to slice pages from (pageOfRows), are only kept
    // when they are the whole of it: the provider's total says whether they are, before any of
    // them is read (see includeCodes, for a filter set on the usual path)
    if (this.params.rowsForPages > 0 && selection.total != null && selection.total >= this.params.rowsForPages) {
      this.worker.opContext.log('rows for pages: the selection has more codes than the rows, so they are not the whole expansion');
      throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyMessage(vsSrc.url, '>=' + this.params.rowsForPages), null, 422);
    }
    // checkSource's up-front refusal of a whole-system include is skipped for a compose handed to
    // the provider (it is told the paging). Apply it here, now that the selection's total is known,
    // with the same message: it names the versioned url, where includeCode's refusal would name the
    // plain url. Only the page counts against the limit: the provider pages itself, so a deep page
    // costs no more than the first one (on the usual path offset + count must fit, because the
    // codes before the page are built too)
    const wholeSystemInclude = includes.some(wholeSystem);
    if (wholeSystemInclude && !selection.truncatedByBound && this.count !== 0 && this.limitCount > 0 && selection.total > this.limitCount
        && !(this.count > 0 && this.count <= this.limitCount)) {
      throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyCountMessage(vsSrc.vurl || vsSrc.url, selection.total, this.limitCount), null, 422).withDiagnostics(this.worker.opContext.diagnostics());
    }
    // count=0 with a filter: the usual path walks the selection to count it, and refuses at the walk
    // limit (#checkLimit); only a whole-system include is counted without a walk (countAllCodes)
    if (!wholeSystemInclude && this.count === 0 && this.walkLimit > 0 && selection.total > this.walkLimit) {
      throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyMessage(vsSrc.url, '>' + this.walkLimit), null, 422).withDiagnostics(this.worker.opContext.diagnostics());
    }

    for (const cset of [...includes, ...excludes]) {
      this.worker.checkSupplements(cs, cset, this.#allSupplements(), this.usedSupplements);
    }
    this.checkProviderCanonicalStatus(expansion, cs, this.valueSet);
    this.addParamUri(expansion, 'used-codesystem', this.canonical(cs.system(), cs.version()));
    if (selection.notClosed) {
      notClosed.value = true;
      if (wholeSystemInclude && cs.isNotClosed() && !Extensions.has(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason")) {
        // as the usual path says for a whole grammar-based code system, in its order: unclosed,
        // then the reason
        if (!Extensions.has(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed")) {
          Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
        }
        Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members");
      }
    }

    // the provider has applied offset and count: every code it returns is in the page
    vsInfo.csDoOffset = true;
    this.paging = false;
    this.providerPaged = true;
    // rows nest under their parent as on the usual path (includeCodes, excludeCodes): a code system
    // with parents, each include and exclude with exactly one filter (a whole-system include, with
    // none, is walked there, not nested by parent: flat here)
    const nests = cs.hasParents() && [...includes, ...excludes].every(cset => !cset.valueSet && (cset.filter || []).length === 1);
    if (!nests) {
      this.canBeHierarchy = false;
    }
    const csSystem = cs.system();
    const csVersion = cs.version();
    const syncInclude = this.excludedProviders.length === 0;
    const parentOf = async (c) => (this.canBeHierarchy && !this.noDetails ? this.map.get(this.keyS(csSystem, csVersion, await cs.parent(c))) || null : null);
    const listed = this.#listedConcepts(cs, includes, wholeSystem, vsSrc);
    const cds = new Designations(this.worker.i18n.languageDefinitions);
    for (const set of selection.sets || []) {
      while (await cs.filterMore(null, set)) {
        const _y = this.worker.maybeYield('processCodes#selection');
        if (_y) await _y;
        const c = await cs.filterConcept(null, set);
        const code = await cs.code(c);
        const isAbstract = await cs.isAbstract(c);
        const isInactive = await cs.isInactive(c);
        cds.clear();
        if (this.noDetails) {
          if (syncInclude) {
            this.#includeCodeSync(cs, null, csSystem, csVersion, code, isAbstract, isInactive,
              null, null, cds, null, null, expansion, null, null, null, null, null, excludeInactive, vsSrc.url);
          } else {
            await this.includeCode(cs, null, csSystem, csVersion, code, isAbstract, isInactive,
              null, null, cds, null, null, expansion, null, null, null, null, null, excludeInactive, vsSrc.url);
          }
          continue;
        }
        // what the value set says about the code, where it is in the expansion because the
        // value set lists it (the display, designations, extensions and item weight it gives)
        const cc = listed ? await listed(code) : null;
        if (this.#defers(cs, code, c)) {
          const parent = await parentOf(c);
          if (syncInclude) {
            this.#includeCodeSync(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
              null, null, cds, null, null, expansion, null, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, c, cc, cc ? vsSrc : null));
          } else {
            await this.includeCode(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
              null, null, cds, null, null, expansion, null, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, c, cc, cc ? vsSrc : null));
          }
        } else {
          await this.listDisplaysFromProvider(cds, cs, c);
          let weight = null;
          if (cc) {
            this.listDisplaysFromIncludeConcept(cds, cc, vsSrc);
            weight = Extensions.readString(cc, 'http://hl7.org/fhir/StructureDefinition/itemWeight');
          }
          if (!weight) {
            weight = await cs.itemWeight(c);
          }
          const parent = await parentOf(c);
          const isDeprecated = await cs.isDeprecated(c);
          const status = await cs.getStatus(c);
          const def = await cs.definition(c);
          const exts = await cs.extensions(c);
          const props = await this.#conceptProperties(cs, c);
          if (syncInclude) {
            this.#includeCodeSync(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
              isDeprecated, status, cds, def, weight,
              expansion, null, exts, cc ? cc.extension : null, props, null, excludeInactive, vsSrc.url);
          } else {
            await this.includeCode(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
              isDeprecated, status, cds, def, weight,
              expansion, null, exts, cc ? cc.extension : null, props, null, excludeInactive, vsSrc.url);
          }
        }
      }
    }
    // the total as the usual path reports it: always for count=0; otherwise only for a selection
    // within the response limit (#finishIfPageFilled: a paged walk that reaches the limit has no
    // total, so the whole of LOINC or SNOMED CT with count=3 has none), or one whose page is never
    // filled (the walk then runs to the end and counts everything: an offset past the last page)
    if (selection.truncatedByBound) {
      this.importBoundReached = true;
      this.noTotal();
    } else if (selection.total != null && selection.total >= 0 && (this.count === 0 || this.limitCount <= 0 || selection.total < this.limitCount
        || (this.count > 0 && selection.total - Math.max(this.offset, 0) < this.count))) {
      this.addToTotal(selection.total);
    } else {
      this.noTotal();
    }
    // where the walk ends with the expansion finished (#finishIfPageFilled), it skips what follows
    // the compose in expand(), such as the required-supplement check: the same here, so a value set
    // naming a supplement that no code system takes gets the walk's answer
    if (this.#walkFinishesAfterPage(compose, cs, excludeInactive, selection.total)) {
      throw new Issue('information', 'informational', null, null, null, null).setFinished();
    }
    return true;
  }

  /**
   * For a compose handed to the provider (processCodes), which returns the codes of all the
   * includes as one list: the include concept (ValueSet.compose.include.concept) that put a code
   * in the expansion, if one did - the usual path takes a code from the first include that has
   * it, and gives it what the value set says about it only when that include lists it. So: the
   * first listing of the code, unless an include before it has the code anyway (the whole code
   * system, or filters that select it - asked of the provider, for the few codes on the page
   * that are listed after a filter).
   * @returns {function(string): Promise<Object|null>|null} null when no include lists codes
   */
  #listedConcepts(cs, includes, wholeSystem, vsSrc) {
    // (each list read once: an include's concept may be read from a store when it is asked for)
    const lists = includes.map(cset => cset.concept || []);
    if (!lists.some(list => list.length > 0)) {
      return null;
    }
    // the first listing of a code: looked up in each include's list (indexed, when a page of
    // more than a few codes is going to ask: stored-concepts.js listedIn), not gathered from
    // every list for every request
    const many = !(this.count > 0 && this.count <= INDEX_AFTER);
    const firstListing = (code) => {
      for (const [at, list] of lists.entries()) {
        const found = listedIn(list, code, many);
        if (found.length > 0) {
          return { cc: found[0], at };
        }
      }
      return null;
    };
    // an include's filter sets, to ask whether they select a code (made when first asked)
    const prepared = new Map();
    const selects = async (at, code) => {
      const cset = includes[at];
      if (wholeSystem(cset)) {
        return true;
      }
      if (!(cset.filter || []).length) {
        return false;
      }
      if (!prepared.has(at)) {
        const prep = await cs.getPrepContext(false, this.params.requestedLanguages());
        for (const [i, fc] of cset.filter.entries()) {
          await cs.filter(prep, i === 0, fc.property, fc.op, fc.value, vsSrc.isCached ? fc : null);
        }
        prepared.set(at, { prep, fset: await cs.executeFilters(prep) });
      }
      const { prep, fset } = prepared.get(at);
      const found = await cs.filterLocate(prep, fset[0], code);
      return !!found && typeof found === 'object' && await this.passesFilters(cs, found, prep, fset, 1);
    };
    return async (code) => {
      const entry = firstListing(code);
      if (!entry) {
        return null;
      }
      for (let at = 0; at < entry.at; at++) {
        if (await selects(at, code)) {
          return null;
        }
      }
      return entry.cc;
    };
  }

  /**
   * Whether the usual path's paged walk of this compose would stop with the expansion finished
   * (#finishIfPageFilled, after each code it adds or counts): its page is full, and either the
   * walk took the provider's size as the total (#useProviderSize: one include, the whole system or
   * one filter, #sizeIsTotal), or the codes it has walked reach the response limit. Otherwise it
   * counts every code to the end, and the expansion goes on as an unpaged one does.
   * @param {number} total - the selection's total (null or -1: not counted)
   */
  #walkFinishesAfterPage(compose, cs, excludeInactive, total) {
    if (!(this.count > 0 && this.offset >= 0) || this.fullList.length < this.count) {
      return false;
    }
    if (total == null || total < 0 || this.limitCount <= 0 || total >= this.limitCount) {
      return true;
    }
    const includes = compose.include || [];
    if (includes.length !== 1 || !this.#sizeIsTotal(compose, cs, excludeInactive)) {
      return false;
    }
    const filters = includes[0].filter || [];
    return filters.length === 0 ? !this.params.excludeNotForUI && !cs.isNotClosed() : filters.length === 1;
  }

  async includeCodes(cset, path, vsSrc, compose, filter, expansion, excludeInactive, notClosed) {
    await this.worker.checkAndYield('processCodes#1');
    const valueSets = [];

    Extensions.checkNoModifiers(cset, 'ValueSetExpander.processCodes', path, vsSrc.vurl);

    if (cset.valueSet || cset.concept || (cset.filter || []).length > 1) {
      this.canBeHierarchy = false;
    }

    if (!cset.system) {
      const importBound = this.#importBoundFor(cset, filter);
      for (const u of cset.valueSet) {
        await this.worker.checkAndYield('processCodes#2');
        const s = this.worker.pinValueSet(u);
        this.worker.opContext.log('import value set ' + s);
        let vs = await this.worker.findValueSet(s, '', vsSrc);
        // the first value set's codes are this include's; the others' only test membership
        const expanded = await this.expandValueSet(s, '', vs, filter, notClosed, valueSets.length > 0 || this.#importDefers(), valueSets.length === 0 ? importBound : null);
        const ivs = new ImportedValueSet(expanded, { index: valueSets.length > 0 });
        this.checkResourceCanonicalStatus(expansion, ivs.valueSet, this.valueSet);
        const ivsVurl = this.worker.makeVurl(ivs.valueSet);
        if (!vs.isContained && ivsVurl) {
          this.addParamUri(expansion, 'used-valueset', ivsVurl);
        }
        valueSets.push(ivs);
      }
      this.addToTotal(await this.importValueSet(valueSets[0].valueSet, expansion, valueSets, 1));
    } else {
      const filters = [];
      const prep = null;
      const cs = await this.worker.findCodeSystem(cset.system, cset.version, this.params, ['complete', 'fragment'],
        false, false, true, null, this.#allSupplements());

      if (cs == null) {
        // nothing
      } else {
        this.worker.checkSupplements(cs, cset, this.#allSupplements(), this.usedSupplements);
        this.checkProviderCanonicalStatus(expansion, cs, this.valueSet);
        const sv = this.canonical(await cs.system(), await cs.version());
        this.addParamUri(expansion, 'used-codesystem', sv);
        if (!this.noDetails && typeof cs.listSupplements === 'function') {
          for (const supp of cs.listSupplements(false)) {
            this.reportedSupplements.add(supp);
          }
        }

        for (const u of cset.valueSet || []) {
          await this.worker.checkAndYield('processCodes#2');
          const s = this.worker.pinValueSet(u);
          this.worker.opContext.log('import value set ' + s);
          let vs = await this.worker.findValueSet(s, '', vsSrc);
          // (only for which codes it has: the include's codes come from the code system)
          const ivs = new ImportedValueSet(await this.expandValueSet(s, '', vs, filter, notClosed, true));
          this.checkResourceCanonicalStatus(expansion, ivs.valueSet, this.valueSet);
          const ivsVurl = this.worker.makeVurl(ivs.valueSet);
          if (!vs.isContained && ivsVurl) {
            this.addParamUri(expansion, 'used-valueset', ivsVurl);
          }
          valueSets.push(ivs);
        }

        if (!cset.concept && !cset.filter) {
          if (cs.specialEnumeration() && filters.length === 0) {
            this.worker.opContext.log('import special value set ' + cs.specialEnumeration());
            let vs = await this.worker.findValueSet(cs.specialEnumeration(), '', null);
            const base = await this.expandValueSet(cs.specialEnumeration(), '', vs, filter, notClosed, this.#importDefers());
            Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
            Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members. This extension is based on " + cs.specialEnumeration());
            await this.importValueSet(base, expansion, valueSets, 0);
            // infinite members: there's no total, whatever the other includes add (#488)
            this.noTotal();
            notClosed.value = true;
          } else if (!cs.canBeExpanded()) {
            throw new Issue("error", "not-supported", null, 'CODESYSTEM_NOT_ENUMERABLE', this.worker.i18n.translate('CODESYSTEM_NOT_ENUMERABLE', this.params.httpLanguages, [cs.system()]), null, 422).withDiagnostics(this.worker.opContext.diagnostics());
          } else if (filter.isNull) {
            this.worker.opContext.log('add whole code system');
            if (cs.isNotClosed()) {
              if (cs.specialEnumeration()) {
                Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
                Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members. This extension is based on " + cs.specialEnumeration());
              } else {
                // Grammar code system with no special enumeration (e.g. SNOMED CT):
                // enumerate the precoordinated concepts we can, and mark the
                // expansion incomplete rather than refusing it.
                Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
                Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members");
              }
              notClosed.value = true;
            } else if (cs.openCodeSpaceReason()) {
              // all the codes the code system defines are listed, but not the ones users define in its
              // reserved code spaces: $validate-code accepts those as members, so the expansion isn't closed
              if (!Extensions.has(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed")) {
                Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
                Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", cs.openCodeSpaceReason());
              }
              notClosed.value = true;
            }

            let counted = null;
            if (this.count === 0 && filters.length === 0 && valueSets.length === 0 && !this.hasExclusions
                && (compose.include || []).length === 1 && !this.params.excludeNotForUI) {
              // count=0 (count only) with a single whole-code-system include and no
              // additional filters: report the code count directly rather than
              // enumerating - which for a poly-hierarchy (e.g. SNOMED) is both
              // expensive and pointless when no codes are being materialised. Only when it is
              // the value set's only include (another could include the same codes again), and
              // nothing but inactive codes is left out (activeOnly: the provider counts those) (A9)
              // (null: the provider can't count without the inactive codes, so walk them; negative:
              // it doesn't know how many codes it has (#487), so walk them too)
              counted = await cs.countAllCodes(excludeInactive || this.params.activeOnly);
            }
            if (counted != null && counted >= 0) {
              this.addToTotal(counted);
            } else {
              const iter = await cs.iterator(null);
              if (valueSets.length === 0 && this.count !== 0 && this.limitCount > 0 && (iter && iter.total > this.limitCount) && this.offset < 0 && !this.#hasImportBound()) {
                throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyCountMessage(vsSrc.vurl, filters.length === 0 && filter.isNull ? this.#exactSize(compose, cs, excludeInactive, iter.total) : null, this.limitCount), null, 422).withDiagnostics(this.worker.opContext.diagnostics());

              }
              if (this.paging && valueSets.length === 0 && filters.length === 0 && this.#sizeIsTotal(compose, cs, excludeInactive) && !this.params.excludeNotForUI
                  && !cs.isNotClosed()) {
                // the walk would count every code of the code system (excludeNotForUI would skip the
                // abstract ones; a grammar's walk lists only some): its size is the total
                this.#useProviderSize(await cs.countAllCodes(excludeInactive));
              }
              let tcount = 0;
              // One visited set across all roots: in a poly-hierarchy the walks
              // from different roots can reach the same concepts.
              const visited = new Set();
              let c = await cs.nextContext(iter);
              while (c) {
                const _y = this.worker.maybeYield('processCodes#3a');
                if (_y) await _y;
                if (this.#capReached(cs)) {
                  // the code system's cap is reached: nothing more of it can be added
                  this.#noteCapCut(cs);
                  break;
                }
                if (await this.passesFilters(cs, c, prep, filters, 0)) {
                  tcount += await this.includeCodeAndDescendants(cs, c, expansion, valueSets, null, excludeInactive, vsSrc.vurl, visited);
                }
                c = await cs.nextContext(iter);
              }
              if (cs.expandLimitation() > 0 && filters.length === 0 && valueSets.length === 0 && !this.hasExclusions) {
                // a code system that caps how many of its codes an expansion may list (e.g. CPT): the
                // cap limits which codes can be on a page, not how many the value set has, so the
                // total is all of them, as for count=0 (and the walk stopped at the cap)
                const all = await cs.countAllCodes(excludeInactive);
                this.addToTotal(all != null && all >= 0 ? all : tcount);
              } else {
                this.addToTotal(tcount);
              }
            }
          } else {
            this.worker.opContext.log('prepare filters');
            if (cs.isNotClosed(filter)) {
              notClosed.value = true;
            }
            const prep = await cs.getPrepContext(true, this.params.requestedLanguages()); // the text filter's language
            const ctxt = await cs.searchFilter(prep, filter, true);
            this.#reportSearchSupplements(prep);
            let set = await cs.executeFilters(prep);
            if (this.count === 0 && valueSets.length === 0 && (compose.include || []).length === 1 && !this.hasExclusions
                && !excludeInactive && !this.params.activeOnly && !this.params.excludeNotForUI) {
              // count=0 (count only): report the filtered size directly without
              // materialising the codes - when that size is the answer: the only include, and
              // nothing left out of it (A9)
              this.addToTotal(await cs.filterSize(ctxt, set[0]));
            } else {
            if (this.count > 0) {
              // a page of the matches: the rest aren't read, so there's no total. Unpaged, or count=0
              // (which asks for the total), the matches that pass are all counted below (A9)
              this.noTotal();
            }
            this.worker.opContext.log('iterate filters');
            const csSystem = cs.system();
            const csVersion = cs.version();
            const needStatusCheck = !!(this.params.activeOnly || this.params.excludeNotForUI);
            const hasExtraFilters = set.length > 1;
            const syncInclude = this.excludedProviders.length === 0;
            const cds = new Designations(this.worker.i18n.languageDefinitions);
            while (await cs.filterMore(ctxt, set[0])) {
              const _y = this.worker.maybeYield('processCodes#4');
              if (_y) await _y;
              const c = await cs.filterConcept(ctxt, set[0]);
              if ((!needStatusCheck || await this.#passesStatus(cs, c)) && (!hasExtraFilters || await this.passesFilters(cs, c, prep, set, 1))) {
                const code = await cs.code(c);
                const isInactive = await cs.isInactive(c);
                const walked = this.paging && (this.walked < this.offset || this.pageFilled())
                  ? await this.#beforePage(cs, csSystem, csVersion, code, isInactive, excludeInactive, valueSets)
                  : null;
                if (walked !== null) {
                  // (no total on this path: once the page is full there's nothing to count)
                  if (this.pageFilled()) {
                    break;
                  }
                  continue;
                }
                cds.clear();
                const isAbstract = await cs.isAbstract(c);
                let added;
                if (!this.noDetails && this.#outsidePage()) {
                  added = syncInclude
                    ? this.#includeCodeSync(cs, null, csSystem, csVersion, code, isAbstract, isInactive, false, null,
                        cds, null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url)
                    : await this.includeCode(cs, null, csSystem, csVersion, code, isAbstract, isInactive, false, null,
                        cds, null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url);
                } else if (this.noDetails) {
                  await this.listDisplaysFromProvider(cds, cs, c);
                  added = syncInclude
                    ? this.#includeCodeSync(cs, null, csSystem, csVersion, code, isAbstract, isInactive, false, null,
                        cds, null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url)
                    : await this.includeCode(cs, null, csSystem, csVersion, code, isAbstract, isInactive, false, null,
                        cds, null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url);
                } else if (this.#defers(cs, code, c)) {
                  added = syncInclude
                    ? this.#includeCodeSync(cs, null, csSystem, csVersion, code, isAbstract, isInactive, false, null,
                        cds, null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, c))
                    : await this.includeCode(cs, null, csSystem, csVersion, code, isAbstract, isInactive, false, null,
                        cds, null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, c));
                } else {
                  await this.listDisplaysFromProvider(cds, cs, c);
                  const isDeprecated = await cs.isDeprecated(c);
                  const status = await cs.getStatus(c);
                  const def = await cs.definition(c);
                  const weight = await cs.itemWeight(c);
                  const exts = await cs.extensions(c);
                  const props = await this.#conceptProperties(cs, c);
                  added = syncInclude
                    ? this.#includeCodeSync(cs, null, csSystem, csVersion, code, isAbstract, isInactive, isDeprecated, status,
                        cds, def, weight, expansion, valueSets, exts, null, props, null, excludeInactive, vsSrc.url)
                    : await this.includeCode(cs, null, csSystem, csVersion, code, isAbstract, isInactive, isDeprecated, status,
                        cds, def, weight, expansion, valueSets, exts, null, props, null, excludeInactive, vsSrc.url);
                }
                if (added) {
                  this.addToTotal();
                }
              }
              if (this.pageFilled()) {
                // No total is reported for this path (noTotal above), so once
                // the requested page is full there is nothing left to learn
                // from the rest of the matches - and a text filter on a large
                // code system can match tens of thousands of them, each
                // costing a designations/properties lookup.
                break;
              }
            }
            this.worker.opContext.log('iterate filters done');
            }
          }
        }

        // A value set that lists its codes: count them first - locating each code is cheap,
        // building it (displays, properties) is not. count=0 asks only for the total, so when
        // every include lists its codes, the count is the answer; otherwise, if the codes
        // would take the expansion over the limit, refuse now rather than after building them
        // (only worth a pass when it could change anything: the list alone could be over the limit)
        const countFirst = cset.concept && filter.isNull
          && ((this.count === 0 && this.composeOnlyListsCodes) || this.#listedCodesOverLimit(cset.concept.length));
        const counted = countFirst ? await this.#countListedCodes(cs, cset, valueSets, filters, prep, excludeInactive) : null;
        if (counted && this.count === 0 && this.composeOnlyListsCodes) {
          this.worker.opContext.log('count only: counted the listed codes');
          for (const key of counted) {
            this.countedKeys.add(key);
          }
          if (counted.size > 0 && !this.noDetails) {
            this.addParamUri(expansion, 'used-codesystem', this.canonical(cs.system(), cs.version()));
            for (const vs of cs.listSupplements(false)) {
              this.reportedSupplements.add(vs);
            }
          }
          this.addToTotal(counted.size);
        } else if (cset.concept) {
          if (counted && this.#listedCodesOverLimit(counted.size)) {
            throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyMessage(vsSrc.url, '>' + this.limitCount), null, 422).withDiagnostics(this.worker.opContext.diagnostics());
          }
          this.worker.opContext.log('iterate concepts');
          const cds = new Designations(this.worker.i18n.languageDefinitions);
          // a text filter matches designations in one language (see CodeSystemProvider.searchLanguage)
          const searchLang = filter.isNull ? null : cs.searchLanguage(this.params.requestedLanguages());

          const concepts = cset.concept;
          const totalListed = concepts.length;
          const displayOnlyHint = { displayOnly: this.#showsDisplayOnly(filter) };
          const needStatusCheck = !!(this.params.activeOnly || this.params.excludeNotForUI);
          const hasFilters = filters.length > 0;
          const syncInclude = this.excludedProviders.length === 0;
          const canIdsOnlyCount = !needStatusCheck && !excludeInactive && !hasFilters;
          const countHint = canIdsOnlyCount ? { ...displayOnlyHint, idsOnly: true } : displayOnlyHint;
          const wantDesigsBase = !this.noDetails && !(filter.isNull && this.#defers(cs));
          const useWindowedPrefetch = this.paging && filter.isNull
            && !this.#pageHolds(totalListed)
            && totalListed > PAGED_PREFETCH_WINDOW_THRESHOLD;
          const canFastCountSync = useWindowedPrefetch && syncInclude && !hasFilters && !needStatusCheck;

          // each listed code is located next: a provider may read them together, and hand back what it read
          // (paging: most of them may only be counted, and those on the page are read at locate -
          // unless the page holds the whole list, when every one is built. For very large paged
          // lists, prefetch in bounded windows so codes past limitCount are never read and the
          // page itself gets batched designations. And not when details are deferred: see deferDetails)
          let prefetched = null;
          let prefetchEnd = 0;
          let prefetchHasDesigs = false;
          let prefetchRequestedIdsOnly = false;
          if (!useWindowedPrefetch) {
            prefetched = await cs.prefetchCodes(concepts.map(cc => cc.code),
              wantDesigsBase && (!this.paging || this.#pageHolds(totalListed)),
              displayOnlyHint);
            prefetchEnd = totalListed;
          }
          const csSystem = cs.system();
          const csVersion = cs.version();
          for (let ci = 0; ci < totalListed; ci++) {
            const _y = this.worker.maybeYield('processCodes#3');
            if (_y) await _y;
            const inPage = this.paging && this.walked >= this.offset && !this.pageFilled();
            if (useWindowedPrefetch) {
              if (ci >= prefetchEnd || (inPage && (prefetchRequestedIdsOnly || (wantDesigsBase && !prefetchHasDesigs)))) {
                let winSize;
                let winDesigs;
                let winHint;
                if (this.walked < this.offset) {
                  winSize = Math.min(totalListed - ci, Math.min(this.offset - this.walked, PAGED_PREFETCH_COUNT_CHUNK));
                  winDesigs = false;
                  winHint = countHint;
                } else if (inPage) {
                  const remainingInPage = Math.max(1, this.count - this.fullList.length);
                  winSize = Math.min(totalListed - ci, remainingInPage);
                  winDesigs = wantDesigsBase;
                  winHint = displayOnlyHint;
                } else {
                  const remainingToLimit = this.limitCount > 0
                    ? Math.max(1, this.limitCount - (this.walked + this.fullList.length + this.counted))
                    : PAGED_PREFETCH_COUNT_CHUNK;
                  winSize = Math.min(totalListed - ci, Math.min(remainingToLimit, PAGED_PREFETCH_COUNT_CHUNK));
                  winDesigs = false;
                  winHint = countHint;
                }
                const winCodes = new Array(winSize);
                for (let wi = 0; wi < winSize; wi++) {
                  winCodes[wi] = concepts[ci + wi].code;
                }
                prefetched = await cs.prefetchCodes(winCodes, winDesigs, winHint);
                prefetchEnd = ci + winSize;
                prefetchHasDesigs = winDesigs;
                prefetchRequestedIdsOnly = !!(winHint && winHint.idsOnly);
              }
            }
            const cc = concepts[ci];
            if (cc.modifierExtension) {
              Extensions.checkNoModifiers(cc, 'ValueSetExpander.processCodes', path + '.concept[' + ci + ']', vsSrc.vurl);
            }
            if (canFastCountSync && !inPage) {
              const fast = cs.locatePrefetchedSync(cc.code, prefetched);
              if (fast === null) {
                this.#unknownListedCode(cs, cc.code);
                continue;
              }
              if (fast !== undefined && (!excludeInactive || fast.inactive !== undefined)) {
                const walked = this.#beforePageSync(cs, csSystem, csVersion, cc.code, !!fast.inactive, excludeInactive, valueSets);
                if (walked !== null) {
                  if (walked) {
                    this.addToTotal();
                  }
                  continue;
                }
              }
            }
            cds.clear();
            const cctxt = await cs.locate(cc.code, prefetched);
            if (!cctxt || !cctxt.context) {
              this.#unknownListedCode(cs, cc.code);
              continue;
            }
            const ctx = cctxt.context;
            if ((!needStatusCheck || await this.#passesStatus(cs, ctx)) && (!hasFilters || await this.passesFilters(cs, ctx, prep, filters, 0))) {
              let added;
              const ecode = await cs.expansionCode(ctx, cc.code);
              const isInactive = await cs.isInactive(ctx);
              let walked = null;
              if (this.paging && (this.walked < this.offset || this.pageFilled())) {
                walked = syncInclude
                  ? this.#beforePageSync(cs, csSystem, csVersion, ecode, isInactive, excludeInactive, valueSets)
                  : await this.#beforePage(cs, csSystem, csVersion, ecode, isInactive, excludeInactive, valueSets);
              }
              if (walked !== null) {
                if (walked) {
                  this.addToTotal();
                }
                continue;
              }
              if (this.noDetails) {
                const isAbstract = await cs.isAbstract(ctx);
                added = syncInclude
                  ? this.#includeCodeSync(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, null, null, cds,
                      null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url)
                  : await this.includeCode(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, null, null, cds,
                      null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url);
              } else if (filter.isNull && this.#outsidePage()) {
                const isAbstract = await cs.isAbstract(ctx);
                added = syncInclude
                  ? this.#includeCodeSync(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, null, null, cds,
                      null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url)
                  : await this.includeCode(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, null, null, cds,
                      null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url);
                if (added) {
                  this.addToTotal();
                }
              } else if (filter.isNull && this.#defers(cs, ecode, ctx)) {
                const isAbstract = await cs.isAbstract(ctx);
                added = syncInclude
                  ? this.#includeCodeSync(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, null, null, cds,
                      null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, ctx, cc, vsSrc))
                  : await this.includeCode(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, null, null, cds,
                      null, null, expansion, valueSets, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, ctx, cc, vsSrc));
                if (added) {
                  this.addToTotal();
                }
              } else {
                await this.listDisplaysFromProvider(cds, cs, ctx);
                this.listDisplaysFromIncludeConcept(cds, cc, vsSrc);
                if (filter.passesDesignations(cds, searchLang, cs.defLang()) || filter.passesCode(cc.code)) {
                  let ov = Extensions.readString(cc, 'http://hl7.org/fhir/StructureDefinition/itemWeight');
                  if (!ov) {
                    ov = await cs.itemWeight(ctx);
                  }
                  const isAbstract = await cs.isAbstract(ctx);
                  const isDeprecated = await cs.isDeprecated(ctx);
                  const status = await cs.getStatus(ctx);
                  const def = await cs.definition(ctx);
                  const exts = await cs.extensions(ctx);
                  const props = await this.#conceptProperties(cs, ctx);
                  added = syncInclude
                    ? this.#includeCodeSync(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, isDeprecated, status, cds,
                        def, ov, expansion, valueSets, exts, cc.extension, props, null, excludeInactive, vsSrc.url)
                    : await this.includeCode(cs, null, csSystem, csVersion, ecode, isAbstract, isInactive, isDeprecated, status, cds,
                        def, ov, expansion, valueSets, exts, cc.extension, props, null, excludeInactive, vsSrc.url);
                }
                if (added) {
                  this.addToTotal();
                }
                this.#finishIfPageFilled();
              }
            }
          }
          this.worker.opContext.log('iterate concepts done');
        }

        if (cset.filter && cset.filter.length > 0 && !(await this.#filterNamesUnknownCode(cs, cset.filter))) {
          this.worker.opContext.log('prepare filters');
          const fcl = cset.filter;
          const prep = await cs.getPrepContext(true, this.params.requestedLanguages());

          if (!filter.isNull) {
            await cs.searchFilter(prep, filter, true);
            this.#reportSearchSupplements(prep);
          }

          if (cs.specialEnumeration()) {
            Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
            Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members. This extension is based on " + cs.specialEnumeration());
            notClosed.value = true;
          }

          for (let i = 0; i < fcl.length; i++) {
            const fc = fcl[i];
            if (!fc.value) {
              throw new Issue('error', 'invalid', path + ".filter[" + i + "]", 'UNABLE_TO_HANDLE_SYSTEM_FILTER_WITH_NO_VALUE', this.worker.i18n.translate('UNABLE_TO_HANDLE_SYSTEM_FILTER_WITH_NO_VALUE', this.params.httpLanguages, [cs.system(), fc.property, fc.op]), 'vs-invalid', 400);
            }
            Extensions.checkNoModifiers(fc, 'ValueSetExpander.processCodes', path + '.filter[' + i + ']', vsSrc.vurl);
          }
          // filters on properties that supplements in use define are evaluated from the
          // supplements; the code system does the rest
          const { base: baseFilters, supplement: suppFilters } = await splitFilters(cs, fcl);
          for (let i = 0; i < baseFilters.length; i++) {
            await this.worker.checkAndYield('processCodes#4a');
            const fc = baseFilters[i];
            await cs.filter(prep, i == 0, fc.property, fc.op, fc.value, vsSrc.isCached ? fc : null);
          }

          const fset = baseFilters.length > 0 ? await cs.executeFilters(prep) : [];
          const filtersOpen = baseFilters.length > 0 && await cs.filtersNotClosed(prep);
          if (filtersOpen) {
            notClosed.value = true;
          }

          // count=0 asks only for the total. When this include is the whole value set and its one
          // filter set is the whole answer - nothing else to add, overlap, exclude or skip - the
          // total is the set's size, and walking it would only end in VALUESET_TOO_COSTLY once
          // the set is bigger than the limit. Anything less certain is counted by walking, as
          // before: an earlier version added filterSize *and* walked, and double counted (#91, #93).
          // The same holds for a page: once it is full, the walk would only count the rest of the set
          const sizeIsTotal = !filtersOpen && fset.length === 1 && suppFilters.length === 0 && filter.isNull
            && !(cset.concept && cset.concept.length) && !(cset.valueSet && cset.valueSet.length) && this.#sizeIsTotal(compose, cs, excludeInactive);
          const countOnly = this.count === 0 && sizeIsTotal;
          if (countOnly) {
            this.worker.opContext.log('count only: the filter size is the total');
            this.addToTotal(await cs.filterSize(prep, fset[0]));
          } else if (this.paging && sizeIsTotal) {
            this.#useProviderSize(await cs.filterSize(prep, fset[0]));
          }

          // The first rows of the expansion, expanded to slice pages from (pageOfRows), are only
          // kept when they are the whole of it. A filter set with that many members, none of
          // them left out, says they won't be, whatever the other includes add: stop now, rather
          // than build the rows to find that out (10,000 concepts read and built, then dropped,
          // for the first page past the first of every large value set)
          if (this.params.rowsForPages > 0 && fset.length === 1 && suppFilters.length === 0 && filter.isNull
              && !(cset.concept && cset.concept.length) && !(cset.valueSet && cset.valueSet.length) && this.#nothingLeftOut(compose, cs, excludeInactive)
              && await cs.filterSize(prep, fset[0]) >= this.params.rowsForPages) {
            this.worker.opContext.log('rows for pages: the filter set has more members than the rows, so they are not the whole expansion');
            throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyMessage(vsSrc.url, '>=' + this.params.rowsForPages), null, 422);
          }

          this.worker.opContext.log('iterate filters');
          this.addToTotal(0);
          const csSystem = cs.system();
          const csVersion = cs.version();
          const hasParents = cs.hasParents();
          const needStatusCheck = !!(this.params.activeOnly || this.params.excludeNotForUI);
          const hasExtraFilters = fset.length > 1;
          const hasSuppFilters = suppFilters.length > 0;
          const syncInclude = this.excludedProviders.length === 0;
          const cds = new Designations(this.worker.i18n.languageDefinitions);
          const addFound = async (c) => {
            cds.clear();
            const code = await cs.code(c);
            if (this.passesImports(valueSets, csSystem, code, 0)) {
              const isInactive = await cs.isInactive(c);
              const walked = this.paging && (this.walked < this.offset || this.pageFilled())
                ? await this.#beforePage(cs, csSystem, csVersion, code, isInactive, excludeInactive, null)
                : null;
              if (walked !== null) {
                if (walked) {
                  this.addToTotal();
                }
                return;
              }
              const isAbstract = await cs.isAbstract(c);
              let added;
              if (this.noDetails || this.#outsidePage()) {
                added = syncInclude
                  ? this.#includeCodeSync(cs, null, csSystem, csVersion, code, isAbstract, isInactive,
                      null, null, cds, null, null,
                      expansion, null, null, null, null, null, excludeInactive, vsSrc.url)
                  : await this.includeCode(cs, null, csSystem, csVersion, code, isAbstract, isInactive,
                      null, null, cds, null, null,
                      expansion, null, null, null, null, null, excludeInactive, vsSrc.url);
              } else if (this.#defers(cs, code, c)) {
                // (the parent as below: the hierarchy decides the order an importing expansion takes the codes in)
                let parent = null;
                if (hasParents) {
                  parent = this.map.get(this.keyS(csSystem, csVersion, await cs.parent(c)));
                } else {
                  this.canBeHierarchy = false;
                }
                added = syncInclude
                  ? this.#includeCodeSync(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
                      null, null, cds, null, null,
                      expansion, null, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, c))
                  : await this.includeCode(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
                      null, null, cds, null, null,
                      expansion, null, null, null, null, null, excludeInactive, vsSrc.url, () => this.#readDetails(cs, c));
              } else {
                await this.listDisplaysFromProvider(cds, cs, c);
                let parent = null;
                if (hasParents) {
                  parent = this.map.get(this.keyS(csSystem, csVersion, await cs.parent(c)));
                } else {
                  this.canBeHierarchy = false;
                }
                const isDeprecated = await cs.isDeprecated(c);
                const status = await cs.getStatus(c);
                const def = await cs.definition(c);
                const weight = await cs.itemWeight(c);
                const exts = await cs.extensions(c);
                const props = await this.#conceptProperties(cs, c);
                added = syncInclude
                  ? this.#includeCodeSync(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
                      isDeprecated, status, cds, def, weight,
                      expansion, null, exts, null, props, null, excludeInactive, vsSrc.url)
                  : await this.includeCode(cs, parent, csSystem, csVersion, code, isAbstract, isInactive,
                      isDeprecated, status, cds, def, weight,
                      expansion, null, exts, null, props, null, excludeInactive, vsSrc.url);
              }
              if (added) {
                this.addToTotal();
              }
              this.#finishIfPageFilled();
            }
          };
          if (baseFilters.length > 0) {
            // a page: once it is full, the rest of the set is counted without being read, where
            // every member would be counted (#restIsNew)
            let mayCountRest = this.paging && this.providerSize == null && fset.length === 1 && suppFilters.length === 0 && filter.isNull
              && !(cset.concept && cset.concept.length) && !(cset.valueSet && cset.valueSet.length) && this.#nothingLeftOut(compose, cs, excludeInactive);
            let reached = 0;
            while (!countOnly && await cs.filterMore(prep, fset[0])) {
              if (mayCountRest && this.pageFilled()) {
                // (asked once: the answer is the same for the rest of the set, apart from the
                // limit, which the walk itself stops at)
                mayCountRest = false;
                const rest = await cs.filterSize(prep, fset[0]) - reached;
                if (this.#restIsNew(cset, cs, true, rest)) {
                  this.worker.opContext.log('paged: the page is full, the rest of the filter set is counted from its size (' + rest + ')');
                  this.counted += rest;
                  this.addToTotal(rest);
                  this.#finishIfPageFilled();
                  break;
                }
              }
              reached++;
              const _y = this.worker.maybeYield('processCodes#5');
              if (_y) await _y;
              const c = await cs.filterConcept(prep, fset[0]);
              const ok = (!needStatusCheck || await this.#passesStatus(cs, c))
                && (!hasExtraFilters || await this.passesFilters(cs, c, prep, fset, 1))
                && (!hasSuppFilters || await this.#passesSupplementFilters(cs, c, suppFilters));
              if (ok) {
                await addFound(c);
              }
            }
          } else {
            // only filters on supplement properties: the codes are those the supplements list
            for (const c of await this.#supplementFilterConcepts(cs, suppFilters, path)) {
              const _y = this.worker.maybeYield('processCodes#5');
              if (_y) await _y;
              if ((!needStatusCheck || await this.#passesStatus(cs, c)) && (filter.isNull || filter.passesCode(await cs.code(c)) || await this.#displayPasses(filter, cs, c))) {
                await addFound(c);
              }
            }
          }
          this.worker.opContext.log('iterate filters done');
        }
      }
    }
  }

  /**
   * The supplements in use that gave a text filter some of its codes (noted on the filter context
   * by the provider: CodeSystemProvider.noteSupplementUsed) are reported as used: they decided
   * what the expansion has, whatever language its displays are in
   */
  #reportSearchSupplements(prep) {
    for (const s of (prep && prep.usedSupplements) || []) {
      this.reportedSupplements.add(s);
    }
  }

  // whether a concept's display passes a text filter (in the code system's language)
  async #displayPasses(filter, cs, c) {
    const display = await cs.display(c);
    return !!display && filter.passes(display, false, cs.defLang());
  }

  async #passesSupplementFilters(cs, c, suppFilters) {
    if (suppFilters.length === 0) {
      return true;
    }
    const code = await cs.code(c);
    return suppFilters.every(sf => sf.matches(code));
  }

  /**
   * The concepts selected by filters that are all on supplement properties: the codes a
   * supplement lists that pass them all, and that the code system has (a supplement can list
   * a code the code system doesn't)
   */
  async #supplementFilterConcepts(cs, suppFilters, path) {
    const driver = suppFilters.find(sf => sf.enumerable);
    if (!driver) {
      // not-in / exists = false select codes by what the supplement doesn't say, which needs the
      // rest of the code system to select from
      const sf = suppFilters[0];
      throw new Issue('error', 'not-supported', path + '.filter', 'FILTER_NOT_UNDERSTOOD',
        this.worker.i18n.translate('FILTER_NOT_UNDERSTOOD', this.params.HTTPLanguages, [sf.property, sf.op, sf.value]), 'vs-invalid', 422);
    }
    const result = [];
    for (const code of driver.codes()) {
      await this.worker.checkAndYield('supplementFilterConcepts');
      if (suppFilters.every(sf => sf === driver || sf.matches(code))) {
        const loc = await cs.locate(code);
        if (loc && loc.context) {
          result.push(loc.context);
        }
      }
    }
    return result;
  }

  async passesFilters(cs, c, prep, filters, offset) {
    for (let j = offset; j < filters.length; j++) {
      const f = filters[j];
      let ok = await cs.filterCheck(prep, f, c);
      if (ok != true) {
        return false;
      }
    }
    return true;
  }

  async excludeCodes(cset, path, vsSrc, filter, expansion, excludeInactive, notClosed) {
    await this.worker.checkAndYield('processCodes#1');
    const valueSets = [];

    Extensions.checkNoModifiers(cset, 'ValueSetExpander.processCodes', path, vsSrc.vurl);

    if (cset.valueSet || cset.concept || (cset.filter || []).length > 1) {
      this.canBeHierarchy = false;
    }

    if (!cset.system) {
      if (cset.valueSet) {
        this.noTotal();
        for (const u of cset.valueSet) {
          const s = this.worker.pinValueSet(u);
          await this.worker.checkAndYield('processCodes#2');
          let vs = await this.worker.findValueSet(s, '', vsSrc);
          // (only for which codes it has, as for the excludes below; the first is only iterated)
          const ivs = new ImportedValueSet(await this.expandValueSet(s, '',  vs, filter, notClosed, true), { index: valueSets.length > 0 });
          this.checkResourceCanonicalStatus(expansion, ivs.valueSet, this.valueSet);
          // ivs.valueSet is the expansion (plain JSON), so it has no vurl - as for the
          // includes, build it
          if (!vs.isContained && this.worker.makeVurl(ivs.valueSet)) {
            this.addParamUri(expansion, 'used-valueset', this.worker.makeVurl(ivs.valueSet));
          }
          valueSets.push(ivs);
        }
        this.excludeValueSet(valueSets[0].valueSet, expansion, valueSets, 1);
      }
    } else {
      const filters = [];
      const prep = null;
      // an exclude from a code system, or a version of one, that this server doesn't have can't be
      // applied, so what's in the value set can't be said: refused (422) as for an include, and as
      // $validate-code does (validate.js unknownExcludeSystem)
      const cs = await this.worker.findCodeSystem(cset.system, cset.version, this.params, ['complete', 'fragment'], false,
        false, true, null, this.#allSupplements());

      if (cs == null) {
        // no system: nothing
      } else {
        this.worker.checkSupplements(cs, cset, this.#allSupplements(), this.usedSupplements);
        this.checkResourceCanonicalStatus(expansion, cs, this.valueSet);
        const sv = this.canonical(await cs.system(), await cs.version());
        this.addParamUri(expansion, 'used-codesystem', sv);
        if (!this.noDetails && typeof cs.listSupplements === 'function') {
          for (const supp of cs.listSupplements(false)) {
            this.reportedSupplements.add(supp);
          }
        }

        for (const u of cset.valueSet || []) {
          await this.worker.checkAndYield('processCodes#3');
          const s = this.worker.pinValueSet(u);
          this.worker.opContext.log('import value set ' + s);
          let vs = await this.worker.findValueSet(s, '', vsSrc);
          const ivs = new ImportedValueSet(await this.expandValueSet(s, '', vs, filter, notClosed, true));
          this.checkResourceCanonicalStatus(expansion, ivs.valueSet, this.valueSet);
          const ivsVurl = this.worker.makeVurl(ivs.valueSet);
          if (!vs.isContained && ivsVurl) {
            this.addParamUri(expansion, 'used-valueset', ivsVurl);
          }
          valueSets.push(ivs);
        }

        if (!cset.concept && !cset.filter) {
          this.worker.opContext.log('handle system');
          if (!cset.valueSet) {
            if (!this.excludeSpecialCase) {
              // excluding a whole system - we don't list the codes in this case
              this.excludedSystems.add(cset.system + (this.doingVersion && cset.version ? '|' + cset.version : ''));
            } else {
              // include one version, exclude another whole version: a code is
              // excluded if it exists in the excluded version. We don't list
              // the excluded version's codes (most providers can't - e.g.
              // SNOMED CT, LOINC); we ask it about each included code instead
              this.excludedProviders.push({ system: cs.system(), cs });
            }
          } else {
            if (cs.isNotClosed(filter)) {
              if (cs.specialEnumeration()) {
                Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
                Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members. This extension is based on " + cs.specialEnumeration());
              } else {
                // Grammar code system with no special enumeration (e.g. SNOMED CT):
                // enumerate the precoordinated concepts we can, and mark the
                // expansion incomplete rather than refusing it.
                Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
                Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members");
              }
            }

            // the codes of this system that are in all the value sets. Walk the
            // first value set's codes, not the code system (most providers
            // can't list theirs - e.g. SNOMED CT, LOINC); excludeCode checks
            // the other value sets
            const system = cs.system();
            for (const entry of valueSets[0].codeMap.values()) {
              await this.worker.checkAndYield('processCodes#3a');
              if (entry.system === system && await this.#knownTo(cs, entry.code)) {
                this.excludeCode(cs, system, cs.version(), entry.code, expansion, valueSets);
              }
            }
          }
        }

        if (cset.concept) {
          this.worker.opContext.log('iterate concepts');
          // each listed code is located next: a provider may read them together, and hand back what it read
          const prefetched = await cs.prefetchCodes(cset.concept.map(cc => cc.code), false);
          for (const [ci, cc] of cset.concept.entries()) {
            const _y = this.worker.maybeYield('processCodes#3');
            if (_y) await _y;
            Extensions.checkNoModifiers(cc, 'ValueSetExpander.processCodes', path + '.concept[' + ci + ']', vsSrc.vurl);
            const cctxt = await cs.locate(cc.code, prefetched);
            // a listed code is excluded whatever the text filter: the filter narrows what is
            // included, so excluding a code it does not match changes nothing
            if (cctxt && cctxt.context && (!this.params.activeOnly || !await cs.isInactive(cctxt.context)) && await this.passesFilters(cs, cctxt.context, prep, filters, 0)) {
              // excluded as the include puts it in the expansion (expansionCode): the code system's
              // form, when the value set writes it in another case (#434) or form
              this.excludeCode(cs, await cs.system(), await cs.version(), await cs.expansionCode(cctxt.context, cc.code), expansion, valueSets);
            }
          }
        }

        if (cset.filter) {
          this.worker.opContext.log('prep filters');
          const prep = await cs.getPrepContext(true, this.params.requestedLanguages());
          if (!filter.isNull) {
            await cs.searchFilter(prep, filter, true);
          }

          if (cs.specialEnumeration()) {
            await cs.specialFilter(prep, true);
            Extensions.addBoolean(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed", true);
            Extensions.addString(expansion, "http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason", "The code System '" + cs.system() + "' has a grammar and so has infinite members. This extension is based on " + cs.specialEnumeration());
          }

          for (const [i, fc] of cset.filter.entries()) {
            Extensions.checkNoModifiers(fc, 'ValueSetExpander.processCodes', path + '.filter[' + i + ']', vsSrc.vurl);
          }
          // as for an include: filters on properties that supplements define are evaluated from them
          const { base: baseFilters, supplement: suppFilters } = await splitFilters(cs, cset.filter);
          let first = true;
          for (let fc of baseFilters) {
            await this.worker.checkAndYield('processCodes#4a');
            await cs.filter(prep, first, fc.property, fc.op, fc.value, vsSrc.isCached ? fc : null);
            first = false;
          }

          this.worker.opContext.log('iterate filters');
          const excludeFound = async (c) => {
            if (this.passesImports(valueSets, await cs.system(), await cs.code(c), 0)) {
              this.excludeCode(cs, await cs.system(), await cs.version(), await cs.code(c), expansion, null);
            }
          };
          if (baseFilters.length > 0) {
            const fset = await cs.executeFilters(prep);
            if (await cs.filtersNotClosed(prep)) {
              notClosed.value = true;
            }
            while (await cs.filterMore(prep, fset[0])) {
              const _y = this.worker.maybeYield('processCodes#5');
              if (_y) await _y;
              const c = await cs.filterConcept(prep, fset[0]);
              const ok = (!this.params.activeOnly || !await cs.isInactive(c)) && (await this.passesFilters(cs, c, prep, fset, 1))
                && (await this.#passesSupplementFilters(cs, c, suppFilters));
              if (ok) {
                await excludeFound(c);
              }
            }
          } else {
            for (const c of await this.#supplementFilterConcepts(cs, suppFilters, 'ValueSet.compose.exclude')) {
              await excludeFound(c);
            }
          }
          this.worker.opContext.log('iterate filters finished');
        }
      }
    }
  }

  async includeCodeAndDescendants(cs, context, expansion, imports, parent, excludeInactive, srcUrl, visited = null) {
    let result = 0;
    const _y0 = this.worker.maybeYield('processCodeAndDescendants');
    if (_y0) await _y0;

    // In a poly-hierarchy (e.g. SNOMED CT) a concept is reachable through every
    // one of its parents; without a visited set the recursion walks every *path*
    // rather than every *node* - for the full SNOMED International edition that
    // is ~15.8M visits for ~520k concepts, which is what turned an aborted
    // expansion into a 30-second event-loop stall. Reaching a concept a second
    // time means it has multiple parents, so (as when includeCode detects a
    // duplicate) the expansion cannot be represented as a tree.
    if (visited == null) {
      visited = new Set();
    }
    // NB: contexts do not reliably carry a .code property (SnomedExpressionContext
    // does not) - cs.code(context) is the accessor. Reading context.code here
    // used to yield undefined for every SNOMED concept, collapsing the whole
    // expansion onto one map key so no size guard could ever fire.
    const code = await cs.code(context);
    if (visited.has(code)) {
      this.canBeHierarchy = false;
      return 0;
    }
    visited.add(code);
    if (this.#capReached(cs)) {
      // the code system's cap is reached: nothing more of it can be added, so don't walk it further
      this.#noteCapCut(cs);
      return 0;
    }

    const csSystem = cs.system();
    const csVersion = cs.version();
    if (expansion) {
      this.#noteUsedCodeSystem(expansion, cs, csSystem, csVersion);
    }

    let n = null;
    const isAbstract = await cs.isAbstract(context);
    const isInactive = await cs.isInactive(context);
    const allowed = (!this.params.excludeNotForUI || !isAbstract) && (!this.params.activeOnly || !isInactive);
    const walked = allowed && this.paging && (this.walked < this.offset || this.pageFilled())
      ? await this.#beforePage(cs, csSystem, csVersion, code, isInactive, excludeInactive, imports)
      : null;
    if (walked !== null) {
      // before the page: counted (or not), and its descendants are walked below
      if (walked) {
        result++;
      }
      n = parent;
    } else if (allowed) {
      const syncInclude = this.excludedProviders.length === 0;
      let t;
      if (this.noDetails || this.#outsidePage()) {
        t = syncInclude
          ? this.#includeCodeSync(cs, null, csSystem, csVersion, code, isAbstract, isInactive, null, null, null,
              null, null, expansion, imports, null, null, null, null, excludeInactive, srcUrl)
          : await this.includeCode(cs, null, csSystem, csVersion, code, isAbstract, isInactive, null, null, null,
              null, null, expansion, imports, null, null, null, null, excludeInactive, srcUrl);
      } else if (this.#defers(cs, code, context)) {
        t = syncInclude
          ? this.#includeCodeSync(cs, parent, csSystem, csVersion, code, isAbstract, isInactive, null, null, null,
              null, null, expansion, imports, null, null, null, null, excludeInactive, srcUrl, () => this.#readDetails(cs, context))
          : await this.includeCode(cs, parent, csSystem, csVersion, code, isAbstract, isInactive, null, null, null,
              null, null, expansion, imports, null, null, null, null, excludeInactive, srcUrl, () => this.#readDetails(cs, context));
      } else {
        const cds = new Designations(this.worker.i18n.languageDefinitions);
        await this.listDisplaysFromProvider(cds, cs, context);
        const isDeprecated = await cs.isDeprecated(context);
        const status = await cs.getStatus(context);
        const def = await cs.definition(context);
        const weight = await cs.itemWeight(context);
        const exts = await cs.extensions(context);
        const props = await this.#conceptProperties(cs, context);
        t = syncInclude
          ? this.#includeCodeSync(cs, parent, csSystem, csVersion, code, isAbstract, isInactive, isDeprecated, status, cds, def,
              weight, expansion, imports, exts, null, props, null, excludeInactive, srcUrl)
          : await this.includeCode(cs, parent, csSystem, csVersion, code, isAbstract, isInactive, isDeprecated, status, cds, def,
              weight, expansion, imports, exts, null, props, null, excludeInactive, srcUrl);
      }
      if (t != null) {
        result++;
      }
      if (n == null) {
        n = t;
      }
      this.#finishIfPageFilled();
    } else {
      n = parent;
    }

    const iter = await cs.iterator(context);
    if (iter) {
      let c = await cs.nextContext(iter);
      if (c && !cs.hasParents()) {
        // a code system without parents for an expansion (as the filter path above): the rows are flat
        this.canBeHierarchy = false;
      }
      while (c) {
        const _y = this.worker.maybeYield('processCodeAndDescendants#3');
        if (_y) await _y;
        result += await this.includeCodeAndDescendants(cs, c, expansion, imports, n, excludeInactive, srcUrl, visited);
        c = await cs.nextContext(iter);
      }
    }
    return result;
  }

  async excludeCodeAndDescendants(cs, context, expansion, imports, excludeInactive, srcUrl, visited = null) {
    const _y0 = this.worker.maybeYield('processCodeAndDescendants');
    if (_y0) await _y0;

    // Same visited-set protection as includeCodeAndDescendants: walk nodes, not
    // paths (see that method for why), and same accessor fix - context.code is
    // not reliably present, and passing the raw context as the code produced
    // useless "[object Object]" exclusion keys.
    if (visited == null) {
      visited = new Set();
    }
    const code = await cs.code(context);
    if (visited.has(code)) {
      return;
    }
    visited.add(code);

    if (expansion) {
      const vs = this.canonical(await cs.system(), await cs.version());
      this.addParamUri(expansion, 'used-codesystem', vs);
      const ts= cs.listSupplements(false);
      for (const v of ts) {
        this.reportedSupplements.add(v);
      }
    }

    if ((!this.params.excludeNotForUI || !await cs.isAbstract(context)) && (!this.params.activeOnly || !await cs.isInactive(context))) {
      const cds = new Designations(this.worker.i18n.languageDefinitions);
      await this.listDisplaysFromProvider(cds, cs, context);
      const _y2 = this.worker.maybeYield('processCodeAndDescendants#2');
      if (_y2) await _y2;
      this.excludeCode(cs, await cs.system(), await cs.version(), code, expansion, imports);
    }

    const iter = await cs.iterator(context);
    let c = await cs.nextContext(iter);
    while (c) {
      const _y3 = this.worker.maybeYield('processCodeAndDescendants#3');
      if (_y3) await _y3;
      await this.excludeCodeAndDescendants(cs, c, expansion, imports, excludeInactive, srcUrl, visited);
      c = await cs.nextContext(iter);
    }
  }

  async handleCompose(source, filter, expansion, notClosed, vsInfo) {
    this.worker.opContext.log('compose #1');

    this.doingVersion = false;
    // count=0 can be answered by counting listed codes when that's all the value set is
    this.composeOnlyListsCodes = (source.jsonObj.compose.include || []).every(inc => inc.system && inc.concept && inc.concept.length > 0
      && !(inc.filter && inc.filter.length) && !(inc.valueSet && inc.valueSet.length));
    // A page (count, and offset - 0 when not given) is the only part of the expansion built: the
    // walk passes the codes before it keeping only their keys (#beforePage), so a page can be
    // further in than the limit on what is built, and after it only counts codes, for the total
    // (#finishIfPageFilled). With exclusions too: they are all processed before any include, so a
    // code's place in the list is final once it is added. Not with a text filter, which is matched
    // against the codes' designations, so each must be read. (A hierarchy is
    // only shown when the whole expansion fits in count: then every code is on the page)
    this.paging = this.count > 0 && this.offset >= 0 && filter.isNull;
    const ts = new Map();
    for (const [i, c] of (source.jsonObj.compose.include || []).entries()) {
      await this.worker.checkAndYield('handleCompose#2');
      await this.checkSource(c, expansion, filter, source.url, ts, vsInfo, source, 'ValueSet.compose.include[' + i + ']');
    }
    for (const [i, c] of (source.jsonObj.compose.exclude || []).entries()) {
      await this.worker.checkAndYield('handleCompose#3');
      this.hasExclusions = true;
      await this.checkSource(c, expansion, filter, source.url, ts, null, source, 'ValueSet.compose.exclude[' + i + ']');
    }

    this.worker.opContext.log('compose #2');

    if (vsInfo.handleByCS && await this.processCodes("ValueSet.compose", source, source.jsonObj.compose, filter, expansion, this.excludeInactives(source), notClosed, vsInfo)) {
      // the code system provider selected the codes (processSelection)
    } else {
      this.checkForExclusionVersionSpecialCase(source, expansion);

      let i = 0;
      for (const c of source.jsonObj.compose.exclude || []) {
        await this.worker.checkAndYield('handleCompose#4');
        await this.excludeCodes(c, "ValueSet.compose.exclude[" + i + "]", source, filter, expansion, this.excludeInactives(source), notClosed);
      }

      i = 0;
      const includes = [...(source.jsonObj.compose.include || [])];
      includes.sort((a, b) => {
        if (a.system === b.system && a.version && b.version) {
          return -VersionUtilities.compareVersionsGeneral(a.version, b.version);
        }
        return 0;
      });
      for (const c of includes) {
        await this.worker.checkAndYield('handleCompose#5');
        this.includesToCome = includes.slice(i + 1);
        await this.includeCodes(c, "ValueSet.compose.include[" + i + "]", source, source.jsonObj.compose, filter, expansion, this.excludeInactives(source), notClosed);
        if (c.system) {
          this.systemsIncluded.add(c.system);
        }
        if (c.valueSet && c.valueSet.length > 0) {
          this.importsIncluded = true;
        }
        i++;
      }
    }
  }

  /**
   * Whether a value set's stored expansion is the answer. When it has a compose, the compose is
   * what's expanded - a stored expansion may have been made from other code system versions, or
   * just be wrong, and there's no telling without expanding the compose - unless a code system the
   * compose includes isn't available here (not loaded, or not the version the include names), or
   * a value set it imports isn't: then
   * the compose can't be expanded, and the stored expansion is the best answer there is
   * @param {Object} vs - the value set (JSON)
   * @returns {Promise<boolean>}
   */
  async useStoredExpansion(vs) {
    if (!vs.compose) {
      return true;
    }
    // finding the code systems records the version parameters it applied; this is only a look
    const found = this.worker.foundParameters.length;
    try {
      for (const inc of [...(vs.compose.include || []), ...(vs.compose.exclude || [])]) {
        if (inc.system) {
          const cs = await this.worker.findCodeSystem(inc.system, inc.version || '', this.params, ['complete', 'fragment'], null, true);
          if (!cs) {
            this.worker.opContext.log(`${inc.system}${inc.version ? '|' + inc.version : ''} isn't available: using the stored expansion of ${vs.url}`);
            return true;
          }
        }
        // the same goes for a value set it imports
        for (const u of inc.valueSet || []) {
          if (!(await this.worker.findValueSet(this.worker.pinValueSet(u), '', vs))) {
            this.worker.opContext.log(`${u} isn't available: using the stored expansion of ${vs.url}`);
            return true;
          }
        }
      }
    } catch (error) {
      return false; // expanding the compose will report the problem properly
    } finally {
      this.worker.foundParameters.length = found;
    }
    return false;
  }

  /**
   * The codes of a stored expansion, as handleCompose adds a compose's: the request's filter,
   * activeOnly and excludeNotForUI applied (a code that doesn't pass is left out, and what's
   * under it moves up to its parent); the rest - count, offset, excludeNested, the total - as for
   * any expansion. The parameters it was made with are carried over (what this request sets is
   * this request's), and so are its extensions and property declarations
   * (storedExpansionIssue has already said it can answer the request)
   * @param {ValueSet} source
   * @param {Object} stored - its expansion
   * @param {SearchFilterText} filter
   * @param {Object} exp - the expansion being made
   * @param {{value: boolean}} notClosed
   */
  async handleStored(source, stored, filter, exp, notClosed) {
    const own = new Set(['count', 'offset', 'filter', ...(exp.parameter || []).map(p => p.name)]);
    for (const p of stored.parameter || []) {
      const vn = getValueName(p);
      if (vn && !own.has(p.name)) {
        this.addParam(exp, p.name, vn, getValuePrimitive(p));
      }
    }
    for (const ext of stored.extension || []) {
      if (ext.url === 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed') {
        notClosed.value = true;
      } else {
        exp.extension = [...(exp.extension || []), ext];
      }
    }
    if (Array.isArray(stored.property) && stored.property.length > 0) {
      exp.property = structuredClone(stored.property);
    }
    // the supplements it was made with are used: a required one is (storedExpansionIssue checked
    // it was), though no code system is read here
    const madeWith = (stored.parameter || []).filter(p => p.name === 'used-supplement').map(p => String(getValuePrimitive(p)));
    for (const s of this.#allSupplements()) {
      if (madeWith.some(u => u === s || u.split('|')[0] === s.split('|')[0])) {
        this.usedSupplements.add(s);
      }
    }
    const passes = (c) => {
      if (this.params.activeOnly && c.inactive) {
        return false;
      }
      if (this.params.excludeNotForUI && c.abstract) {
        return false;
      }
      if (filter && !filter.isNull) {
        const names = [c.display, ...(c.designation || []).map(d => d.value)].filter(v => typeof v === 'string' && v);
        return (c.code && filter.passesCode(c.code)) || names.some(v => filter.passes(v));
      }
      return true;
    };
    const walk = async (list, parent) => {
      for (const c of list || []) {
        await this.worker.checkAndYield('handleStored');
        let under = parent;
        if (c.code && passes(c)) {
          const key = this.keyC(c);
          if (!this.map.has(key)) {
            this.#checkLimit(source.vurl);
            const n = structuredClone({ ...c, contains: undefined });
            delete n.contains;
            this.fullList.push(n);
            this.map.set(key, n);
            if (parent != null && !this.noDetails) {
              if (!parent.contains) {
                parent.contains = [];
              }
              parent.contains.push(n);
            } else {
              this.rootList.push(n);
            }
            under = n;
          } else {
            this.canBeHierarchy = false;
          }
        }
        await walk(c.contains, under);
      }
    };
    await walk(stored.contains, null);
  }

  /**
   * How a value set is named in a message: by the url (|version) given, else as the value set this
   * expander is expanding - its url|version, else its id - else null, for one with neither (a value
   * set passed inline in the request)
   * @param {string} [name] - the url (|version) the caller has, if any
   * @returns {string}
   */
  vsLabel(name) {
    if (name && !String(name).startsWith('undefined')) { // (a vurl with no url is 'undefined|version')
      return name;
    }
    const json = this.valueSet ? (this.valueSet.jsonObj || this.valueSet) : null;
    if (json && json.url) {
      return json.version ? json.url + '|' + json.version : json.url;
    }
    if (json && json.id) {
      return json.id;
    }
    return null;
  }

  /**
   * The VALUESET_TOO_COSTLY message for a value set (see vsLabel), or for one passed in the
   * request with no url or id, which it can't name, VALUESET_TOO_COSTLY_REQUEST - the message
   * id reported is VALUESET_TOO_COSTLY either way
   */
  tooCostlyMessage(name, limit) {
    const label = this.vsLabel(name);
    return label ? this.worker.i18n.translate('VALUESET_TOO_COSTLY', this.params.httpLanguages, [label, limit])
      : this.worker.i18n.translate('VALUESET_TOO_COSTLY_REQUEST', this.params.httpLanguages, [limit]);
  }

  /**
   * The VALUESET_TOO_COSTLY_COUNT message, for where the expansion's size is known (the
   * provider's total for the selection, the list built, or a whole code system that is the whole
   * value set - see #exactSize): says how many codes there are, as well as the limit. With no
   * size (null), or for a value set passed in the request with no url or id, it is
   * tooCostlyMessage's. The message id reported is VALUESET_TOO_COSTLY either way
   * @param {string} name - the url (|version) the caller has, if any
   * @param {number|null} total - how many codes the expansion has, if known exactly
   * @param {number} limit - the limit they are over
   */
  tooCostlyCountMessage(name, total, limit) {
    const label = this.vsLabel(name);
    return label && typeof total === 'number' && total >= 0
      ? this.worker.i18n.translate('VALUESET_TOO_COSTLY_COUNT', this.params.httpLanguages, [label, limit, total])
      : this.tooCostlyMessage(name, '>' + limit);
  }

  /**
   * A code system's size, when it is the expansion's size: the code system is the whole value
   * set (#sizeIsTotal), nothing would be left out for the UI, and it isn't a grammar (whose
   * count isn't the codes it has). Else null - an exclude, say, would make the size overstate
   * it, and another include understate it
   */
  #exactSize(compose, cs, excludeInactive, size) {
    return compose && this.#sizeIsTotal(compose, cs, excludeInactive) && !this.params.excludeNotForUI && !cs.isNotClosed() ? size : null;
  }

  excludeInactives(source) {
    return source.jsonObj.compose && source.jsonObj.compose.inactive != undefined && !source.jsonObj.compose.inactive;
  }

  async expand(source, filter, noCacheThisOne) {
    Extensions.checkNoImplicitRules(source, 'VALUESET_IMPLICIT_RULES_UNKNOWN', 'value set', source.vurl);
    // the whole value set: there's nowhere in it a modifier extension doesn't matter
    Extensions.checkNoModifiersAnywhere(source, 'VALUESET_MODIFIER_EXTENSION_UNKNOWN', 'value set', source.vurl);
    // circular reference detection: this value set is in the chain being processed until
    // its expansion is done
    this.worker.seeValueSet(source, this.params);
    try {
      return await this.expandSeen(source, filter, noCacheThisOne);
    } finally {
      this.worker.unseeValueSet(source);
    }
  }

  async expandSeen(source, filter, noCacheThisOne) {
    this.noCacheThisOne = noCacheThisOne;
    this.totalStatus = 'uninitialised';
    this.total = 0;
    this.valueSet = source;
    this.importBoundReached = false;
    this.#workingLangInfoCache = undefined;
    this.#relevantGlobalsCache = null;

    const src = source.jsonObj;
    const includeDef = this.params.includeDefinition;
    const keepText = includeDef && this.params.generateNarrative && !this.noDetails;
    const result = {};
    for (const k of Object.keys(src)) {
      if (k === 'id' || k === 'expansion') {
        continue;
      }
      if (!includeDef && DEFINITION_ONLY_FIELDS.has(k)) {
        continue;
      }
      if (k === 'text' && !keepText) {
        continue;
      }
      const v = src[k];
      if (v !== undefined) {
        result[k] = (v !== null && typeof v === 'object') ? structuredClone(v) : v;
      }
    }
    let table = null;
    let div_ = null;

    for (let s of this.params.supplements) this.requiredSupplements.add(s);
    for (const ext of Extensions.list(src, 'http://hl7.org/fhir/StructureDefinition/valueset-supplement')) {
      this.requiredSupplements.add(getValuePrimitive(ext));
    }

    // A stored expansion is used when the compose can't be (see useStoredExpansion) - as an
    // expansion made with the parameters it records: the request's count, offset, filter,
    // activeOnly, excludeNotForUI and excludeNested are applied to it, and the rest must match
    // (stored-expansion.js). If they don't, there's no answer: the request is refused
    let stored = null;
    if (src.expansion) {
      if (await this.useStoredExpansion(src)) {
        const issue = storedExpansionIssue(src, this.vsLabel(source.vurl) || 'in the request', this.params, 'expand', this.worker.i18n,
          filter && !filter.isNull ? filter.filter : null);
        if (issue) {
          throw issue;
        }
        stored = src.expansion;
      }
    }
    if (!src.compose && !stored) {
      throw new Issue('error', 'invalid', null, 'VALUESET_NO_COMPOSE',
        this.worker.i18n.translate('VALUESET_NO_COMPOSE', this.params.httpLanguages, [source.contextKey || source.vurlOrMsg]), 'vs-invalid', 422);
    }

    if (this.params.generateNarrative && !this.noDetails) {
      div_ = div();
      table = div_.table("grid");
    }

    this.map = new Map();
    this.rootList = [];
    this.fullList = [];
    this.canBeHierarchy = !this.params.excludeNested;

    if (this.params.limit <= 0) {
      this.limitCount = this.externalLimit;
    } else if (this.externalLimit) {
      this.limitCount = Math.min(this.params.limit, this.externalLimit);
    } else {
      this.limitCount = this.params.limit;
    }
    this.offset = this.params.offset;
    this.count = this.params.count;

    if (this.params.offset > 0) {
      this.canBeHierarchy = false;
    }

    const exp = {};
    exp.timestamp = new Date().toISOString();
    exp.identifier = 'urn:uuid:' + crypto.randomUUID();
    result.expansion = exp;

    if (!filter.isNull) {
      this.addParamStr(exp, 'filter', filter.filter);
    }

    if (this.params.DisplayLanguages) {
      this.addParamCode(exp, 'displayLanguage', this.params.DisplayLanguages.asParameter());
    } else if (this.params.HTTPLanguages) {
      this.addParamCode(exp, 'displayLanguage', this.params.HTTPLanguages.asParameter());
    }
    if (this.params.designations) {
      for (const s of this.params.designations) {
        this.addParamStr(exp, 'designation', s);
      }
    }
    if (this.params.hasExcludeNested) {
      this.addParamBool(exp, 'excludeNested', this.params.excludeNested);
    }
    if (this.params.versionsMatch) {
      this.addParamBool(exp, 'versionsMatch', this.params.versionsMatch);
    }
    if (this.params.hasActiveOnly) {
      this.addParamBool(exp, 'activeOnly', this.params.activeOnly);
    }
    if (this.params.hasIncludeDesignations) {
      this.addParamBool(exp, 'includeDesignations', this.params.includeDesignations);
    }
    if (this.params.hasIncludeDefinition) {
      this.addParamBool(exp, 'includeDefinition', this.params.includeDefinition);
    }
    if (this.params.hasExcludeNotForUI) {
      this.addParamBool(exp, 'excludeNotForUI', this.params.excludeNotForUI);
    }
    if (this.params.hasExcludePostCoordinated) {
      this.addParamBool(exp, 'excludePostCoordinated', this.params.excludePostCoordinated);
    }

    this.checkResourceCanonicalStatus(exp, source, source);

    if (this.offset > -1) {
      this.addParamInt(exp,'offset', this.offset);
      exp.offset = this.offset;
    }
    if (this.count > -1) {
      this.addParamInt(exp, 'count', this.count);
    }
    if (this.count > 0 && this.offset === -1) {
      this.offset = 0;
    }

    this.worker.opContext.log('start working');
    await this.worker.checkAndYield('expand');

    let notClosed = { value :  false};

    let vsInfo = stored ? { isSimple: false, hasExcludes: false, csset: new Set(), csDoExcludes: false, csDoOffset: false }
      : this.scanValueSet(source.jsonObj.compose);
    try {
      if (stored) {
        await this.handleStored(source, stored, filter, exp, notClosed);
      } else if (source.jsonObj.compose && Extensions.checkNoModifiers(source.jsonObj.compose, 'ValueSetExpander.Expand', 'ValueSet.compose', source.vurl)
          && this.worker.checkNoLockedDate(source.url, source.jsonObj.compose)) {
        await this.handleCompose(source, filter, exp, notClosed, vsInfo);
      }

      const unused = new Set([...this.requiredSupplements].filter(s => !this.usedSupplements.has(s)));
      if (unused.size > 0) {
        throw new Issue('error', 'not-found', null, 'VALUESET_SUPPLEMENT_MISSING', this.worker.i18n.translatePlural(unused.size, 'VALUESET_SUPPLEMENT_MISSING', this.params.HTTPLanguages, [[...unused].join(',')]), 'not-found').handleAsOO(422);
      }
    } catch (e) {
      if (e instanceof Issue) {
        if (e.finished) {
          // nothing - we're just trapping this
          if (this.totalStatus === 'uninitialised') {
            this.totalStatus = 'off';
          } else if (e.toocostly) {
            Extensions.addBoolean(exp, 'http://hl7.org/fhir/StructureDefinition/valueset-toocostly', 'value', true);
            if (table != null) {
              div_.p().style('color: Maroon').tx(e.message);
            }
          } else {
            // nothing- swallow it
          }
        } else {
          throw e;
        }
      } else {
        throw e;
      }
    }

    const ts = this.reportedSupplements;
    for (const v of ts) {
      this.addParamUri(exp, 'used-supplement', v);
    }
    if (this.unknownCodes && this.unknownCodes.size > 0) {
      this.addExpansionIssue(result, exp, [...this.unknownCodes.values()].map(u =>
        new Issue('warning', 'code-invalid', null, u.msgId,
          this.worker.i18n.translate(u.msgId, this.params.HTTPLanguages, u.params), 'invalid-code')));
    }
    if (this.capCut) {
      this.addExpansionIssue(result, exp, new Issue('warning', 'business-rule', null, 'VALUESET_EXPANSION_CODESYSTEM_LIMITED',
        this.worker.i18n.translate('VALUESET_EXPANSION_CODESYSTEM_LIMITED', this.params.httpLanguages, [this.capCut.system, this.capCut.limit]), 'business-rule'));
    }
    this.#addImportedIssues(result, exp);

    this.worker.opContext.log('finish up');

    this.#singleUnclosed(exp);
    let list;
    if (notClosed.value) {
      if (!Extensions.has(exp, 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed')) {
        Extensions.addBoolean(exp, 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed', true);
      }
      if (this.totalStatus === 'set' && this.total > -1) {
        exp.total = this.total;
      }
      list = this.fullList;
      if (!this.noDetails) {
        for (const c of this.fullList) {
          c.contains = undefined;
        }
      }
      if (table != null) {
        div_.addTag('p').setAttribute('style', 'color: Navy').tx('Because of the way that this value set is defined, not all the possible codes can be listed in advance');
      }
    } else {
      if (this.totalStatus === 'off' || this.total === -1) {
        this.canBeHierarchy = false;
      } else if (this.total > 0) {
        exp.total = this.total;
      } else {
        exp.total = this.fullList.length;
      }

      if (this.canBeHierarchy && (this.count < 0 || this.count > this.fullList.length)) {
        list = this.rootList;
      } else {
        list = this.fullList;
        for (const c of this.fullList) {
          c.contains = undefined;
        }
      }
    }

    if (this.count < 0 && this.limitCount > 0 && this.fullList.length > this.limitCount) {
      // a backstop for an unpaged expansion: every path that adds a code checks the limit first
      // (#checkLimit). Not for count=0, which only counts, as far as the walk limit allows
      throw new Issue("error", "too-costly", null, 'VALUESET_TOO_COSTLY', this.tooCostlyCountMessage(source.vurl, this.fullList.length, this.limitCount), null, 422).withDiagnostics(this.worker.opContext.diagnostics());
    } else {
      let t = 0;
      let o = 0;
      for (let i = 0; i < list.length; i++) {
        const _y = this.worker.maybeYield('expand#1');
        if (_y) await _y;
        const c = list[i];
        if (this.map.has(this.keyC(c))) {
          o++;
          // (the provider paged it, or the walk passed the codes before the page: all that's here is the page)
          if ((vsInfo.csDoOffset) || (o > (this.paging ? 0 : this.offset) && (this.count < 0 || t < this.count))) {
            t++;
            if (!exp.contains) {
              exp.contains = [];
            }
            exp.contains.push(c);
            if (table != null) {
              const tr = table.tr();
              tr.td().tx(c.system);
              tr.td().tx(c.code);
              tr.td().tx(c.display);
            }
          }
        }
      }
    }

    for (const s of this.worker.foundParameters) {
      const [l, r] = s.split('=');
      if (r != source.vurl) {
        this.addParamUri(exp, l, r);
      }
    }

    // declare only the properties the returned codes use: codes outside the page (or a count=0
    // expansion) declared theirs as they were added, and a declaration nothing uses is noise
    this.#pruneUnusedPropertyDeclarations(exp);

    if (result.expansion.contains && result.expansion.contains.length > 0) {
      let hasChildren = false;
      for (let c of result.expansion.contains) {
        if (c.contains) {
          hasChildren = true;
          break;
        }
      }

      if (!hasChildren) {
        let sort = this.params.sort;
        let order = 1;
        if (sort.startsWith('-')) {
          order = -1;
          sort = sort.substring(1);
        }
        switch (sort) {
          case "design":
            break; // do nothing - that's the natural order of this class
          case "code" :
            result.expansion.contains.sort((a, b) => order * (a.code ?? 'zzz').localeCompare(b.code ?? 'zzz'));
            break;
          case "display" :
            result.expansion.contains.sort((a, b) => order * (a.display ?? 'zzz').localeCompare(b.display ?? 'zzz'));
            break;
          case "codesystem" :
            // do nothing about that here
            break;
          default:
            if (sort.startsWith("prop:")) {
              result.expansion.contains.sort((a, b) => order * this.sortByProp(a, b, sort.substring(5)));
            } else {
              // do nothing?
            }
        }
      }
    }
    if (this.importBoundReached) {
      Object.defineProperty(exp, IMPORT_BOUND_REACHED, { value: true, configurable: true });
    }
    return result;
  }

  checkResourceCanonicalStatus(exp, resource, source) {
    if (resource.jsonObj) {
      resource = resource.jsonObj;
    }
    this.checkCanonicalStatus(exp, this.worker.makeVurl(resource), resource.status, Extensions.readString(resource, 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status'), resource.experimental, source);
  }

  checkProviderCanonicalStatus(exp, cs, source) {
    let status = cs.status();
    this.checkCanonicalStatus(exp, cs.vurl(), status.status, status.standardsStatus, status.experimental, source);
  }

  checkCanonicalStatus(exp, vurl, status, standardsStatus, experimental, source) {
    if (!vurl) {
      return;
    }
    let sourceStandardsStatus = source ? Extensions.readString(source, 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status') : undefined;
    if (standardsStatus == 'deprecated') {
      if (sourceStandardsStatus != 'deprecated') {
        this.addParamUri(exp, 'warning-deprecated', vurl);
      }
    } else if (standardsStatus == 'withdrawn') {
      if (sourceStandardsStatus != 'withdrawn') {
        this.addParamUri(exp, 'warning-withdrawn', vurl);
      }
    } else if (status == 'retired') {
      // the same check as for withdrawn, so that retired content is reported wherever withdrawn
      // content is (it used to be compared with the source's status, and a retired value set
      // said nothing about itself where a withdrawn one did)
      if (sourceStandardsStatus != 'withdrawn' && vurl) {
        this.addParamUri(exp, 'warning-retired', vurl);
      }
    } else if (experimental) {
      if (!source || !source.experimental) {
        this.addParamUri(exp, 'warning-experimental', vurl);
      }
    } else if (((status == 'draft') || (standardsStatus == 'draft'))) {
      if (!source || !((source.status == 'draft') || (Extensions.readString(source, 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status') == 'draft'))) {
        this.addParamUri(exp, 'warning-draft', vurl);
      }
    }
  }

  addParamStr(exp, name, value) {
    if (!this.hasParam(exp, name, value)) {
      if (!exp.parameter) {
        exp.parameter = [];
      }
      exp.parameter.push({name: name, valueString: value});
    }
  }

  addParamBool(exp, name, value) {
    if (!this.hasParam(exp, name, value)) {
      if (!exp.parameter) {
        exp.parameter = [];
      }
      exp.parameter.push({name: name, valueBoolean: value});
    }
  }

  addParamCode(exp, name, value) {
    if (!this.hasParam(exp, name, value)) {
      if (!exp.parameter) {
        exp.parameter = [];
      }
      exp.parameter.push({name: name, valueCode: value});
    }
  }

  addParamInt(exp, name, value) {
    if (!this.hasParam(exp, name, value)) {
      if (!exp.parameter) {
        exp.parameter = [];
      }
      exp.parameter.push({name: name, valueInteger: value});
    }
  }

  addParamUri(exp, name, value) {
    validateParameter(name, 'name', String);
    validateParameter(value, 'value', String);

    if (!this.hasParam(exp, name, value)) {
      if (!exp.parameter) {
        exp.parameter = [];
      }
      exp.parameter.push({name: name, valueUri: value});
    }
  }

  addParam(exp, name, valueName, value) {
    if (!this.hasParam(exp, name, value)) {
      if (!exp.parameter) {
        exp.parameter = [];
      }
      let p = {name: name}
      exp.parameter.push(p);
      p[valueName] = value;
    }
  }


  #pruneUnusedPropertyDeclarations(exp) {
    if (!exp.property || exp.property.length === 0) {
      return;
    }
    const used = new Set();
    const walk = (list) => {
      for (const c of list || []) {
        for (const p of c.property || []) {
          used.add(p.code);
        }
        walk(c.contains);
      }
    };
    walk(exp.contains);
    exp.property = exp.property.filter(pd => used.has(pd.code));
    if (exp.property.length === 0) {
      delete exp.property;
    }
  }

  hasParam(exp, name, value) {
    return (exp.parameter || []).find((ex => ex.name == name && getValuePrimitive(ex) == value));
  }

  async isExcluded(system, version, code) {
    if (this.#isExcludedSync(system, version, code)) {
      return true;
    }
    for (const ep of this.excludedProviders) {
      if (ep.system === system && await this.#knownTo(ep.cs, code)) {
        return true;
      }
    }
    return false;
  }

  /**
   * @returns {Promise<boolean>} whether the code exists in that provider's code system (version)
   */
  async #knownTo(cs, code) {
    try {
      const loc = await cs.locate(code);
      return !!(loc && loc.context);
    } catch (e) {
      return false;
    }
  }

  keyS(system, version, code) {
    return system+"~"+(this.doingVersion && !this.params.versionsMatch ? version+"~" : "")+code;
  }

  keyC(contains) {
    return this.keyS(contains.system, contains.version, contains.code);
  }

  /**
   * Record a property definition in expansion.property, and return the code to
   * use for the per-concept value (an existing definition's code wins).
   *
   * @param {Object} expansion
   * @param {string} url
   * @param {string} code
   * @returns {string}
   */
  declareProperty(expansion, url, code) {
    if (!expansion.property) {
      expansion.property = [];
    }
    // match on the uri only when there is one. A code system may declare several properties with
    // no uri at all, and those are told apart by their code - matching on an undefined uri would
    // collapse all of them into whichever one was declared first
    let pd = url
      ? expansion.property.find(t1 => t1.uri == url || t1.code == code)
      : expansion.property.find(t1 => t1.code == code);
    if (!pd) {
      pd = {};
      expansion.property.push(pd);
      pd.code = code;
      if (url) {
        pd.uri = url;
      }
    } else if (url && !pd.uri) {
      pd.uri = url;
    }
    if (url && pd.uri != url) {
      // content on the server that can't be put together (a code system and a supplement, say,
      // that give the property different URIs), not a problem with the request
      throw new Issue('error', 'invalid', null, 'VS_EXP_PROPERTY_URI_MISMATCH',
        this.worker.i18n.translate('VS_EXP_PROPERTY_URI_MISMATCH', this.params.HTTPLanguages, [code, pd.uri, url]), 'invalid-data').handleAsOO(422);
    }
    return pd.code;
  }

  /**
   * Carry the property definitions of an imported expansion across to this one.
   *
   * Imported concepts are copied whole (see importValueSetItem), properties and
   * all, but the definitions that give those properties a uri live on the
   * imported expansion, so without this the outer expansion has concepts
   * carrying a property that it never declares. Only definitions for properties
   * that survived the import are copied.
   *
   * @param {Object} expansion - the expansion being built
   * @param {Array} definitions - the imported expansion's `property`
   * @param {Array} items - the concepts actually taken from the import
   */
  importPropertyDefinitions(expansion, definitions, items) {
    if (!expansion || !definitions || definitions.length === 0 || items.length === 0) {
      return;
    }
    const used = new Set();
    for (const item of items) {
      for (const property of item.property || []) {
        used.add(property.code);
      }
    }
    for (const definition of definitions) {
      if (used.has(definition.code)) {
        this.declareProperty(expansion, definition.uri, definition.code);
      }
    }
  }

  /**
   * @param {boolean} [repeatable] - true when the code system may carry more than
   *   one value for this property on one concept (only the code system property
   *   loop passes this). Single-valued properties keep last-one-wins, so a status
   *   derived from two sources still yields one entry.
   */
  defineProperty(expansion, contains, url, code, valueName, value, repeatable) {
    if (value === undefined || value == null) {
      return;
    }
    // every property that appears in contains.property has to be declared in expansion.property,
    // whether or not the code system gave it a uri
    code = this.declareProperty(expansion, url, code);

    if (!contains.property) {
      contains.property = [];
    }
    // found through an index of the entry's properties: a linear find for each value made a
    // concept with 100,000 values (LOINC Part LP432695-7's links, with property=*) quadratic -
    // 21-30 s blocks on tx.fhir.org (2026-12). The same answers as the find: the first property
    // with the code (and, repeatable, that value, ===)
    const idx = this.#propertyIndex(contains);
    const key = String(code);
    let pdv;
    if (repeatable) {
      pdv = Number.isNaN(value) ? undefined : this.#valuesOf(contains, idx, key, valueName).get(value);
    } else {
      pdv = idx.first.get(key);
    }
    if (!pdv) {
      pdv = {};
      contains.property.push(pdv);
      idx.count++;
      pdv.code = code;
      if (!idx.first.has(key)) idx.first.set(key, pdv);
    } else if (pdv[valueName] !== value) {
      // a value changed: what the code's values are is read again when next wanted
      idx.values.delete(key);
    }
    pdv[valueName] = value;
    const vals = idx.values.get(key);
    if (vals) {
      let m = vals.get(valueName);
      if (!m) vals.set(valueName, m = new Map());
      if (!Number.isNaN(value) && !m.has(value)) m.set(value, pdv);
    }
  }

  // contains -> { count, first: code -> its first property, values: code -> valueName -> value -> first property }
  #propertyIndexes = new WeakMap();

  /** the index of an entry's properties (made again if the list changed some other way) */
  #propertyIndex(contains) {
    let idx = this.#propertyIndexes.get(contains);
    if (!idx || idx.count !== contains.property.length) {
      idx = { count: contains.property.length, first: new Map(), values: new Map() };
      for (const pd of contains.property) {
        const k = String(pd.code);
        if (!idx.first.has(k)) idx.first.set(k, pd);
      }
      this.#propertyIndexes.set(contains, idx);
    }
    return idx;
  }

  /** value -> the first property with the code and that value (valueName), read from the list once */
  #valuesOf(contains, idx, key, valueName) {
    let vals = idx.values.get(key);
    if (!vals) {
      vals = new Map();
      for (const pd of contains.property) {
        if (String(pd.code) !== key) continue;
        for (const vn of Object.keys(pd)) {
          if (vn === 'code') continue;
          let m = vals.get(vn);
          if (!m) vals.set(vn, m = new Map());
          const v = pd[vn];
          if (!Number.isNaN(v) && !m.has(v)) m.set(v, pd);
        }
      }
      idx.values.set(key, vals);
    }
    let m = vals.get(valueName);
    if (!m) vals.set(valueName, m = new Map());
    return m;
  }

  /**
   * True when the requested page (offset + count) has been filled, so an
   * iteration that is not counting a total can stop. (Exclusions are processed
   * before any include, so they never remove a code already collected.)
   * @returns {boolean}
   */
  pageFilled() {
    return this.count > 0 && this.offset > -1
        && this.walked + this.fullList.length >= this.count + this.offset;
  }

  /**
   * Whether the next code added falls outside the page asked for (offset, count) on an expansion
   * that builds every code it includes - one with an exclude, or a text filter, which don't walk
   * past the codes before the page (see handleCompose): it is counted and kept for deduplication,
   * but never returned, so there's no point reading its displays, definition and properties.
   * Excludes don't move a code once it is added: every exclude is processed before the includes,
   * and includeCode refuses an excluded code before adding it. Not when paging (the walk counts
   * the codes outside the page without adding them), nor when the provider paged the compose
   * (every code it returns is on the page)
   * @returns {boolean}
   */
  #outsidePage() {
    if (this.paging || this.providerPaged || !(this.offset > 0 || this.count > -1)) {
      return false;
    }
    const start = Math.max(this.offset, 0);
    const i = this.fullList.length;
    return i < start || (this.count > -1 && i >= start + this.count);
  }

  // Cached working language primary subtags and per-supplement relevance for #defers
  #workingLangInfoCache = undefined;
  #relevantGlobalsCache = null;

  #workingLangInfo() {
    if (this.#workingLangInfoCache !== undefined) {
      return this.#workingLangInfoCache;
    }
    const langs = this.params.workingLanguages();
    if (!langs || !langs.languages || langs.languages.length === 0) {
      this.#workingLangInfoCache = { hasFallback: true, primaries: new Set() };
      return this.#workingLangInfoCache;
    }
    const primaries = new Set();
    let hasFallback = false;
    const langDefs = this.worker.i18n.languageDefinitions;
    for (const entry of langs.languages) {
      if (entry.quality <= 0) {
        continue;
      }
      if (entry.code === '*') {
        hasFallback = true;
        continue;
      }
      const parsed = langDefs.parse(entry.code);
      if (parsed && parsed.language) {
        primaries.add(parsed.language);
      }
    }
    this.#workingLangInfoCache = { hasFallback, primaries };
    return this.#workingLangInfoCache;
  }

  /**
   * Whether a global supplement could still cause itself to be added to reportedSupplements
   * (used-supplement) by #addDetails under this expansion's parameters:
   *  - 'none': already reported, or cannot contribute any display or designation here
   *  - 'always': could match an explicit working language, untagged fallback, or requested designations
   *  - 'onlyIfNoBaseDisplay': can only be chosen via wildcard/empty-language fallback when the base
   *    concept has no display of its own (a non-empty base display always wins first on '*' fallback)
   */
  #globalSupplementRelevance(sp) {
    if (sp.vurl && this.reportedSupplements.has(sp.vurl)) {
      return 'none';
    }
    if (this.#relevantGlobalsCache && this.#relevantGlobalsCache.has(sp)) {
      return this.#relevantGlobalsCache.get(sp);
    }
    const summary = getSupplementDesigSummary(sp, this.worker.i18n.languageDefinitions);
    let relevance = 'none';
    if (!summary) {
      relevance = 'always';
    } else if (summary.hasAny) {
      const working = this.#workingLangInfo();
      if (summary.hasUntagged) {
        relevance = 'always';
      } else {
        for (const p of working.primaries) {
          if (summary.langs.has(p)) {
            relevance = 'always';
            break;
          }
        }
      }
      if (relevance === 'none' && this.params.includeDesignations) {
        if (!this.params.hasDesignations) {
          relevance = 'always';
        } else {
          for (const s of this.params.designations) {
            const bar = s.indexOf('|');
            const system = bar < 0 ? '' : s.substring(0, bar);
            const code = bar < 0 ? s : s.substring(bar + 1);
            if (!system) {
              if (summary.langCodes.has(code) || summary.useCodes.has(code)) {
                relevance = 'always';
                break;
              }
            } else if (summary.usePairs.has(s) || (system === 'urn:ietf:bcp:47' && summary.langCodes.has(code))) {
              relevance = 'always';
              break;
            }
          }
        }
      }
      if (relevance === 'none' && working.hasFallback) {
        relevance = 'onlyIfNoBaseDisplay';
      }
    }
    if (!this.#relevantGlobalsCache) {
      this.#relevantGlobalsCache = new Map();
    }
    this.#relevantGlobalsCache.set(sp, relevance);
    return relevance;
  }

  /**
   * Whether this code's details are left to be read later (deferDetails). Not when a supplement
   * that applies to every value set (a global one, such as a language pack) has the code and
   * could still be reported as used (used-supplement) under this expansion's parameters: that
   * supplement is reported only when it gives the code's display or a designation, and this
   * expansion's parameters are made before the importing expansion reads the details. Once a
   * global supplement has already been reported (or cannot match the requested languages or
   * designations), remaining codes can be deferred. (A supplement the value set names is
   * reported for every code, read or not)
   * @param {string} [code] - the code; without one, whether no relevant unreported global supplement could have it
   * @param {Object} [context] - the provider's concept context, if available
   */
  #defers(cs, code = null, context = null) {
    if (!this.deferDetails || this.noDetails || cs == null) {
      return false;
    }
    if (!Array.isArray(cs.supplements)) {
      return cs.listSupplements(true).length === cs.listSupplements(false).length;
    }
    if (cs.supplements.length === 0) {
      return true;
    }
    for (const sp of cs.supplements) {
      if (!sp.isGlobalSupplement()) {
        continue;
      }
      const rel = this.#globalSupplementRelevance(sp);
      if (rel === 'none') {
        continue;
      }
      if (rel === 'onlyIfNoBaseDisplay' && typeof cs.hasBaseDisplay === 'function' && cs.hasBaseDisplay(context)) {
        continue;
      }
      if (code == null || sp.getConceptByCode(code, cs.isCaseSensitive())) {
        return false;
      }
    }
    return true;
  }

  /**
   * A concept's details, read as includeCode's callers read them: displays and designations from
   * the provider, then those the value set lists for the code (cc, an include's concept), and the
   * concept's status, definition, extensions and properties
   */
  async #readDetails(cs, context, cc = null, vsSrc = null) {
    const displays = new Designations(this.worker.i18n.languageDefinitions);
    await this.listDisplaysFromProvider(displays, cs, context);
    if (cc) {
      this.listDisplaysFromIncludeConcept(displays, cc, vsSrc);
    }
    return {
      displays, deprecated: await cs.isDeprecated(context), status: await cs.getStatus(context), definition: await cs.definition(context),
      csExtList: await cs.extensions(context), vsExtList: cc ? cc.extension : null, csProps: await this.#conceptProperties(cs, context)
    };
  }

  /**
   * An imported code that this expansion returns: if its details were left to be read
   * (deferDetails), read and add them now - by the expander that added the code, into its own
   * expansion, as it would have when it added it. Its property declarations are then on that
   * expansion, which is added to sources (see importValueSet)
   */
  async #buildDeferred(n, sources) {
    const d = n[DEFERRED_DETAILS];
    if (!d) {
      return;
    }
    delete n[DEFERRED_DETAILS];
    const r = await d.read();
    d.expander.#addDetails(n, d.cs, n.code, r.status, r.deprecated, r.displays, r.definition, d.expansion, r.csExtList, r.vsExtList, r.csProps);
    sources.add(d.expansion);
  }

  /**
   * Whether cs has an unreported global supplement that can match unconditionally (explicit
   * working language, untagged fallback, or requested designations) regardless of base display.
   */
  #hasAlwaysRelevantGlobalSupplement(cs) {
    if (!cs || !Array.isArray(cs.supplements) || cs.supplements.length === 0) {
      return false;
    }
    for (const sp of cs.supplements) {
      if (sp.isGlobalSupplement() && this.#globalSupplementRelevance(sp) === 'always') {
        return true;
      }
    }
    return false;
  }

  /**
   * Whether this expander's own required supplements (from valueset-supplement extensions or
   * explicit request parameters) have all been satisfied so far.
   */
  #requiredSupplementsSatisfied() {
    if (this.requiredSupplements.size === 0) {
      return true;
    }
    for (const s of this.requiredSupplements) {
      if (!this.usedSupplements.has(s)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Whether a propagated importBound is active on this child expander (disabled if the child's
   * own sort reorders codes before returning them, or if the child includes multiple versions of
   * the same code system whose keys could collapse when imported into a single-version outer).
   */
  #hasImportBound() {
    if (!this.importBound || (this.doingVersion && !this.params.versionsMatch)) {
      return false;
    }
    const sort = (this.params.sort || 'design').replace(/^-/, '');
    return sort === 'design' || sort === 'codesystem';
  }

  /**
   * Stop bound to propagate into a single-ValueSet union include (`!cset.system && valueSet.length === 1`).
   * Safe only when there are no exclusions, no text filter, no code/display/property sorting, and
   * this expansion is paged (or itself carries a propagated bound): by the pigeonhole principle,
   * once a child has at least `totalCutoff = max(limitCount, offset + count + 1)` distinct codes,
   * the outer union is guaranteed to exceed `limitCount` (no total) and its first `pageEnd` codes
   * suffice to fill the outer page even in the presence of duplicates from earlier includes.
   */
  #importBoundFor(cset, filter) {
    if (cset.system || !cset.valueSet || cset.valueSet.length !== 1) {
      return null;
    }
    if (this.hasExclusions || !filter.isNull || this.noDetails) {
      return null;
    }
    const sort = (this.params.sort || 'design').replace(/^-/, '');
    if (sort !== 'design' && sort !== 'codesystem') {
      return null;
    }
    if (this.paging && this.limitCount > 0) {
      const totalCutoff = Math.max(this.limitCount, this.offset + this.count + 1);
      if (totalCutoff <= this.internalLimit) {
        const pageEnd = this.pageFilled() ? 1 : this.offset + this.count;
        return { pageEnd, totalCutoff };
      }
      return null;
    }
    if (this.#hasImportBound()) {
      return this.importBound;
    }
    return null;
  }

  /**
   * Whether a value set this expansion imports, for its codes, can be expanded leaving their
   * details to be read later (deferDetails): when this expansion returns only some of them - a
   * page, a count, or none at all (count=0) - or is itself expanded so. Not when the expansion is
   * sorted by display or property, which needs every code's details; nor for a $compare
   * (noDetails), which takes the imported codes as they come
   */
  #importDefers() {
    return !this.noDetails && !this.#sortsByDetails()
      && (this.deferDetails || this.paging || this.count > -1 || this.offset > 0);
  }

  /**
   * Whether the expansion is sorted by something read with a code's details (its display, a property)
   */
  #sortsByDetails() {
    const sort = (this.params.sort || '').replace(/^-/, '');
    return sort === 'display' || sort.startsWith('prop:');
  }

  addToTotal(t = 1) {
    if (this.total > -1 && this.totalStatus != "off") {
      this.total = this.total + t;
      this.totalStatus = 'set';
    }
  }

  decTotal(t= 1) {
    if (this.total > -1 && this.totalStatus != "off") {
      this.total = this.total - t;
      this.totalStatus = 'set';
    }
  }

  noTotal() {
    this.total = -1;
    this.totalStatus = 'off';
  }

  /**
   * The codes an include that lists them would add to the expansion, without building them:
   * the same checks, in the same order, as the concept loop and includeCode make (located,
   * active if asked, imports, exclusions, the code system's own cap on how many codes it
   * contributes, not already in the expansion). Nothing is changed - the cap's counter is
   * simulated - so the include can still be walked afterwards
   * @returns {Promise<Set<string>>} the keys (see keyS) of the codes that would be added
   */
  async #countListedCodes(cs, cset, valueSets, filters, prep, excludeInactive) {
    const keys = new Set();
    const expandLimit = cs.expandLimitation();
    let capCount = expandLimit > 0 && this.csCounter.has(cs.system()) ? this.csCounter.get(cs.system()).count : 0;
    // each listed code is located next: a provider may read them together, and hand back what it
    // read; counting builds nothing, so designations aren't wanted
    const prefetched = await cs.prefetchCodes(cset.concept.map(cc => cc.code), false);
    for (const cc of cset.concept) {
      const _y = this.worker.maybeYield('countListedCodes');
      if (_y) await _y;
      const cctxt = await cs.locate(cc.code, prefetched);
      if (!cctxt || !cctxt.context) {
        this.#unknownListedCode(cs, cc.code);
        continue;
      }
      const inactive = await cs.isInactive(cctxt.context);
      if ((this.params.activeOnly && inactive) || (this.params.excludeNotForUI && await cs.isAbstract(cctxt.context))
          || !(await this.passesFilters(cs, cctxt.context, prep, filters, 0))) {
        continue;
      }
      const code = await cs.expansionCode(cctxt.context, cc.code);
      if (!this.passesImports(valueSets, cs.system(), code, 0) || (inactive && excludeInactive)
          || await this.isExcluded(cs.system(), cs.version(), code)) {
        continue;
      }
      if (expandLimit > 0 && ++capCount > expandLimit) {
        continue;
      }
      const key = this.keyS(cs.system(), cs.version(), code);
      if (!this.map.has(key) && !this.countedKeys.has(key) && !this.walkedKeys.has(key)) {
        keys.add(key);
      }
    }
    return keys;
  }

  /**
   * Whether adding this many codes would end in VALUESET_TOO_COSTLY in includeCode: over the
   * limit, and not a page that the limit leaves room for
   */
  #listedCodesOverLimit(n) {
    // (limitCount is only set by expand(): an expander used for something else - $related - has no limit)
    if (!(this.limitCount > 0) || this.fullList.length + n <= this.limitCount) {
      return false;
    }
    return !this.#pageFits() && !this.#hasImportBound();
  }

  /**
   * Whether the expansion shows nothing of a listed concept's designations but its display
   * (TxParameters.showsDisplayOnly), with no text filter matched against them: told to prefetchCodes.
   */
  #showsDisplayOnly(filter) {
    return filter.isNull && this.params.showsDisplayOnly(this.worker.opContext.langs);
  }

  /**
   * The properties of a concept that this expansion might report: providers that compute their
   * properties (from a database, from a lookup) are told which ones are wanted - the requested
   * names, and those the code system always reports - so that an expansion that asks for none
   * does not compute any
   */
  async #conceptProperties(cs, context) {
    const names = [...this.params.properties];
    for (const pn of cs.mandatoryExpansionProperties()) {
      if (!names.includes(pn)) {
        names.push(pn);
      }
    }
    const props = await cs.properties(context, names);
    // and the properties the supplements in use give the code, whatever the provider (A12): which
    // of these are reported is decided as for the provider's (#addDetails)
    if (cs.supplements && cs.supplements.length > 0) {
      const extra = supplementProperties(cs.supplements, await cs.code(context), cs.isCaseSensitive());
      if (extra.length > 0) {
        return [...(props || []), ...extra];
      }
    }
    return props;
  }

  getPropUrl(cs, pn, cp) {
    if (cp.definition?.uri) {
      return cp.definition.uri;
    }
    // a provider need not declare its properties (propertyDefinitions() is null by default)
    for (let p of cs.propertyDefinitions() || []) {
      if (pn == p.code) {
        return p.uri;
      }
    }
    return undefined;
  }

  /**
   * we have a look at the value set compose to see what we have.
   * If it's all one code system(|version), and has no value set dependencies,
   * then we call it simple - this will affect how it can be handled later
   *
   * @param compose
   * @returns {undefined}
   */
  scanValueSet(compose) {
    let result = { isSimple : false, hasExcludes : true, csset : new Set(), csDoExcludes : false, csDoOffset : false};
    let simple = true;
    for (let inc of compose.include || {}) {
      if (!this.isSimpleSelect(inc, result.csset)) {
        simple = false;
      }
    }
    for (let exc of compose.exclude || []) {
      if (!this.isSimpleSelect(exc, result.csset)) {
        simple = false;
      }
      result.hasExcludes = true;
    }
    if (simple && result.csset.size == 1) {
      result.isSimple = true;
      const first = (compose.include || [])[0] || (compose.exclude || [])[0];
      if (first) {
        result.system = first.system;
        result.version = first.version;
      }
    }
    return result;
  }

  isSimpleSelect(inc, set) {
    set.add(inc.system+"|"+inc.version);
    // (the element is valueSet: the lowercase spelling never matched, which was harmless only
    // while processCodes did nothing)
    return !!inc.system && (!inc.valueSet || inc.valueSet.length == 0);
  }

  excludeFilterList(exc) {
    const results = [];

    for (const f of exc.filter || []) {
      results.push({ prop: f.property, op: f.op, value: f.value });
    }

    return results;
  }

  sortByProp(a, b, name) {
    let pA = this.getPropValue(a, name);
    let pB = this.getPropValue(b, name);

    // nulls sort last
    if (pA == null && pB == null) return 0;
    if (pA == null) return 1;
    if (pB == null) return -1;

    // unwrap objects with a code property
    if (typeof pA === 'object') pA = pA.code ?? '';
    if (typeof pB === 'object') pB = pB.code ?? '';

    // numbers and booleans: subtract
    if (typeof pA === 'number' || typeof pA === 'boolean') {
      return pA - pB;
    } else {
      // strings
      return pA.localeCompare(pB);
    }
  }

  getPropValue(cc, name) {
    // a code only has a property array when one of the properties asked for has a value for it
    for (let p of cc.property || []) {
      if (p.code == name) {
        return getValuePrimitive(p);
      }
    }
    return null;
  }


  // special case: excluding a different version from the include
  checkForExclusionVersionSpecialCase(source, exp) {
    if (!this.params.hasVersionsMatch) {


      const includes = source.jsonObj.compose.include || [];
      const excludes = source.jsonObj.compose.exclude || [];

      if (includes.length > 0 && excludes.length > 0) {
        const system = includes[0].system;
        const allSameSystem = includes.every(i => i.system === system && i.version)
          && excludes.every(e => e.system === system && e.version);
        const noOverlap = !includes.some(i => excludes.some(e => e.version === i.version));

        if (allSameSystem && noOverlap) {
          this.params.versionsMatch = true;
          this.excludeSpecialCase = true;
          this.addParamBool(exp, 'versionsMatch', this.params.versionsMatch);

        }
      }
    }
  }
}

class ExpandWorker extends TerminologyWorker {
  internalLimit = INTERNAL_DEFAULT_LIMIT;
  externalLimit = EXTERNAL_DEFAULT_LIMIT;
  // how far a paged expansion may walk to reach its page (null: WALK_LIMIT_FACTOR x internalLimit)
  walkLimit = null;


  /**
   * @param {OperationContext} opContext - Operation context
   * @param {Logger} log - Logger instance
   * @param {Provider} provider - Provider for code systems and resources
   * @param {LanguageDefinitions} languages - Language definitions
   * @param {I18nSupport} i18n - Internationalization support
   * @param {number} [internalLimit] - the most codes an expansion builds
   * @param {number} [externalLimit] - the most codes a response holds
   * @param {number} [walkLimit] - the furthest a paged expansion walks to reach its page (offset +
   *   count); by default WALK_LIMIT_FACTOR x internalLimit
   */
  constructor(opContext, log, provider, languages,
              i18n, internalLimit = INTERNAL_DEFAULT_LIMIT, externalLimit = EXTERNAL_DEFAULT_LIMIT, walkLimit = null) {
    super(opContext, log, provider, languages, i18n);
    this.externalLimit = externalLimit;
    this.internalLimit = internalLimit;
    this.walkLimit = walkLimit;
    // a code listed in an include that isn't in its code system: an error (the value set can't
    // be expanded), or left out with a warning (modules.tx.errorsForInvalidCodes; false)
    this.errorsForInvalidCodes = false;
  }

  /**
   * Get operation name
   * @returns {string}
   */
  opName() {
    return 'expand';
  }

  /**
   * Handle a type-level $expand request
   * GET/POST /ValueSet/$expand
   * @param {express.Request} req - Express request
   * @param {express.Response} res - Express response
   */
  async handle(req, res) {
    try {
      await this.handleTypeLevelExpand(req, res);
    } catch (error) {
      this.log.error(error);
      debugLog(error);
      req.logInfo = this.usedSources.join("|")+" - error"+(error.msgId  ? " "+error.msgId : "");
      return res.status(error.statusCode || 500).json(this.errorOutcome(error));
    }
  }

  /**
   * Handle an instance-level $expand request
   * GET/POST /ValueSet/{id}/$expand
   * @param {express.Request} req - Express request
   * @param {express.Response} res - Express response
   */
  async handleInstance(req, res) {
    try {
      await this.handleInstanceLevelExpand(req, res);
    } catch (error) {
      this.log.error(error);
      debugLog(error);
      req.logInfo = this.usedSources.join("|")+" - error"+(error.msgId  ? " "+error.msgId : "");
      return res.status(error.statusCode || 500).json(this.errorOutcome(error));
    }
  }

  /**
   * Handle type-level expand: /ValueSet/$expand
   * ValueSet identified by url, or provided directly in body
   */
  async handleTypeLevelExpand(req, res) {
    this.deadCheck('expand-type-level');

    // Determine how the request is structured
    let valueSet = null;
    let params = null;

    if (req.method === 'POST' && req.body) {
      if (req.body.resourceType === 'ValueSet') {
        // Body is directly a ValueSet resource
        valueSet = new ValueSet(req.body);
        params = this.queryToParameters(req.query);
        this.seeSourceVS(valueSet);

      } else if (req.body.resourceType === 'Parameters') {
        // Body is a Parameters resource
        params = req.body;

        // Check for valueSet parameter
        const valueSetParam = this.findParameter(params, 'valueSet');
        if (valueSetParam && valueSetParam.resource) {
          valueSet = getCachedWrapper(valueSetParam.resource, 'R5', 'ValueSet');
          if (!valueSet) {
            valueSet = new ValueSet(valueSetParam.resource);
            setCachedWrapper(valueSetParam.resource, valueSet);
          }
          this.seeSourceVS(valueSet);
        }

      } else {
        // Assume form body - convert to Parameters
        params = this.formToParameters(req.body, req.query);
      }
    } else {
      // GET request - convert query to Parameters
      params = this.queryToParameters(req.query);
    }
    this.addHttpParams(req, params);

    // Check for context parameter - not supported yet
    const contextParam = this.findParameter(params, 'context');
    if (contextParam) {
      return res.status(400).json(this.operationOutcome('error', 'not-supported',
        'The context parameter is not yet supported'));
    }

    // Handle tx-resource and cache-id parameters
    await this.setupAdditionalResources(params);
    const logExtraOutput = this.findParameter(params, 'logExtraOutput');

    let txp = new TxParameters(this.opContext.i18n.languageDefinitions, this.opContext.i18n, false);
    txp.readParams(params);
    // set now, not only in performExpansion: finding the value set by url can depend on them
    // (an implicit value set is drawn from the code system version the request asks for)
    this.params = txp;

    // If no valueSet yet, try to find by url
    if (!valueSet) {
      const urlParam = this.findParameter(params, 'url');
      const versionParam = this.findParameter(params, 'valueSetVersion');

      if (!urlParam) {
        return res.status(400).json(this.operationOutcome('error', 'invalid',
          'Must provide either a ValueSet resource or a url parameter'));
      }

      const url = this.getParameterValue(urlParam);
      const version = versionParam ? this.getParameterValue(versionParam) : null;

      valueSet = await this.findValueSet(url, version, null);
      this.seeSourceVS(valueSet, url);
      if (!valueSet) {
        return res.status(422).json(this.operationOutcome('error', 'not-found',
          version ? `ValueSet not found: ${url} version ${version}` : `ValueSet not found: ${url}`));
      }
    }

    // Perform the expansion
    const result = await this.doExpand(valueSet, txp, logExtraOutput);
    req.logInfo = this.usedSources.join("|")+txp.logInfo();
    return res.json(result);
  }

  /**
   * Handle type-level expand: /ValueSet/$expand
   * ValueSet identified by url, or provided directly in body
   */
  async handleInternalExpand(valueSet, req) {
    this.deadCheck('expand-internal');

    if (!valueSet.jsonObj) {
      valueSet = new ValueSet(valueSet);
    }
    // Determine how the request is structured
    let params = null;
    this.seeSourceVS(valueSet);

    if (req.method === 'POST' && req.body) {
      if (req.body.resourceType === 'ValueSet') {
        params = this.queryToParameters(req.query);
      } else if (req.body.resourceType === 'Parameters') {
        // Body is a Parameters resource
        params = req.body;
      } else {
        // Assume form body - convert to Parameters
        params = this.formToParameters(req.body, req.query);
      }
    } else {
      // GET request - convert query to Parameters
      params = this.queryToParameters(req.query);
    }
    this.addHttpParams(req, params);

    // Handle tx-resource and cache-id parameters
    await this.setupAdditionalResources(params);
    const logExtraOutput = this.findParameter(params, 'logExtraOutput');

    let txp = new TxParameters(this.opContext.i18n.languageDefinitions, this.opContext.i18n, false);
    txp.readParams(params);
    // set now, not only in performExpansion: finding the value set by url can depend on them
    // (an implicit value set is drawn from the code system version the request asks for)
    this.params = txp;

    // Perform the expansion
    return await this.doExpand(valueSet, txp, logExtraOutput);
  }

  /**
   * Handle instance-level expand: /ValueSet/{id}/$expand
   * ValueSet identified by resource ID
   */
  async handleInstanceLevelExpand(req, res) {
    this.deadCheck('expand-instance-level');

    const { id } = req.params;

    // Find the ValueSet by ID
    const valueSet = await this.provider.getValueSetById(this.opContext, id);

    if (!valueSet) {
      return res.status(422).json(this.operationOutcome('error', 'not-found',
        `ValueSet/${id} not found`));
    }

    // Parse parameters
    let params;
    if (req.method === 'POST' && req.body) {
      if (req.body.resourceType === 'Parameters') {
        params = req.body;
      } else {
        // Form body
        params = this.formToParameters(req.body, req.query);
      }
    } else {
      params = this.queryToParameters(req.query);
    }
    this.addHttpParams(req, params);

    // Check for context parameter - not supported yet
    const contextParam = this.findParameter(params, 'context');
    if (contextParam) {
      return res.status(400).json(this.operationOutcome('error', 'not-supported',
        'The context parameter is not yet supported'));
    }

    // Handle tx-resource and cache-id parameters
    await this.setupAdditionalResources(params);
    const logExtraOutput = this.findParameter(params, 'logExtraOutput');

    let txp = new TxParameters(this.opContext.i18n.languageDefinitions, this.opContext.i18n, false);
    txp.readParams(params);
    // set now, not only in performExpansion: finding the value set by url can depend on them
    // (an implicit value set is drawn from the code system version the request asks for)
    this.params = txp;

    // Perform the expansion
    const result = await this.doExpand(valueSet, txp, logExtraOutput);
    req.logInfo = this.usedSources.join("|")+txp.logInfo();
    return res.json(result);
  }

  // Note: setupAdditionalResources, queryToParameters, formToParameters,
  // findParameter, getParameterValue, and wrapRawResource are inherited
  // from TerminologyWorker base class

  /**
   * Perform the actual expansion operation
   * Uses expansion cache for expensive operations
   * @param {Object} valueSet - ValueSet resource to expand
   * @param {Object} params - Parameters resource with expansion options
   * @returns {Object} Expanded ValueSet resource
   */
  async doExpand(valueSet, params, logExtraOutput) {
    this.deadCheck('doExpand');
    // a web page for someone not logged in (auth.loginForExpensive) that names no count shows at
    // most this many rows (tx.js, webLoginNeeded): before the cache key, which has the count in it
    const anonymousMaxRows = this.opContext.anonymousMaxRows;
    if (anonymousMaxRows > 0 && !(params.count >= 0)) {
      params.count = anonymousMaxRows;
    }

    const expansionCache = this.opContext.expansionCache;
    if (!expansionCache || (!CACHE_WHEN_DEBUGGING && this.opContext.debugging)) {
      return await this.performExpansion(valueSet, params, logExtraOutput);
    }
    // Kept by what the expansion used of the request's resources (tx-resource, or its client
    // cache: getScoped). The response limit is in the key: a request with a lower
    // x-too-costly-threshold mustn't be answered with an expansion made under a higher one
    const baseKey = expansionCache.computeKey(valueSet, params, [], this.externalLimit);
    const resources = this.additionalResources || [];
    const cached = expansionCache.getScoped(baseKey, resources);
    if (cached) {
      this.log.debug('Using cached expansion');
      this.restoreStatements(cached);
      return cached;
    }
    const page = await this.pageOfRows(expansionCache, valueSet, params, logExtraOutput);
    if (page) {
      return page;
    }

    const { result, dependencies, durationMs } = await this.expandLogged(valueSet, params, logExtraOutput);
    if (expansionCache.setScoped(baseKey, dependencies, result, durationMs)) {
      this.log.debug(`Cached expansion (took ${Math.round(durationMs)}ms)`);
    }
    return result;
  }

  /**
   * An expansion from the expansion cache: the statements the providers that made it asked for
   * are made to this client too (see EXPANSION_STATEMENTS)
   * @param {Object} expansion
   */
  restoreStatements(expansion) {
    const statements = EXPANSION_STATEMENTS.get(expansion);
    if (statements) {
      for (const s of statements) {
        this.opContext.addClientStatement(s);
      }
    }
  }

  /**
   * performExpansion, logging what it looks for in the request's resources (tx/library/scope-log.js):
   * the workers it makes (for imported value sets) are handed the same view, so what they look
   * for is logged too
   * @returns {Promise<{result: Object, dependencies: Object[], durationMs: number}>}
   */
  async expandLogged(valueSet, params, logExtraOutput) {
    const raw = this.additionalResources;
    const log = new ScopeLog(raw);
    this.additionalResources = log.view;
    const startTime = performance.now();
    try {
      const { result, statements } = await this.opContext.recordClientStatements(
        () => this.performExpansion(valueSet, params, logExtraOutput));
      if (result && typeof result === 'object' && statements.length > 0) {
        EXPANSION_STATEMENTS.set(result, statements);
      }
      return { result, dependencies: log.dependencies(), durationMs: performance.now() - startTime };
    } finally {
      this.additionalResources = raw;
    }
  }

  /**
   * A page past the first (offset > 0, count > 0): a slice of the whole expansion, from the
   * expansion cache, or expanded now (and kept, if that took long enough) when it has fewer than
   * PAGE_ROWS rows. Null when it is bigger, or can't be sliced (a hierarchy, something said about
   * it), or expanding it failed: the page is then expanded on its own, as before
   * (tx/library/expansion-pages.js)
   */
  async pageOfRows(expansionCache, valueSet, params, logExtraOutput) {
    const offset = params ? params.offset : -1;
    const count = params ? params.count : -1;
    const rows = this.externalLimit > 0 ? Math.min(pageSettings.rows, this.externalLimit) : pageSettings.rows;
    if (!pageSettings.enabled || !(offset > 0 && count > 0) || offset + count > rows) {
      return null;
    }
    const key = expansionCache.computeKey(valueSet, params, [], this.externalLimit, true);
    let first = expansionCache.getScoped(key, this.additionalResources || []);
    const cached = !!first;
    if (!first && isUnsliced(key)) {
      return null;
    }
    if (!first) {
      let dependencies = null;
      let durationMs = 0;
      try {
        params.offset = 0;
        params.count = rows;
        // (the expansion stops, as too costly, as soon as it can tell it has more than the
        // rows: see includeCodes)
        params.rowsForPages = rows;
        ({ result: first, dependencies, durationMs } = await this.expandLogged(valueSet, params, logExtraOutput));
      } catch (e) {
        if (e && e.abandoned) {
          throw e;
        }
        // (too costly as a whole, say): the page on its own, as before
        first = null;
      } finally {
        params.offset = offset;
        params.count = count;
        delete params.rowsForPages;
      }
      if (!first || !sliceable(first) || !whole(first, rows)) {
        noteUnsliced(key);
        return null;
      }
      expansionCache.setScoped(key, dependencies, first, durationMs);
    }
    if (offset >= (first.expansion.contains || []).length) {
      // past the end: an empty page says nothing about the codes it doesn't have (the properties
      // they use), so it is expanded on its own, as before
      return null;
    }
    if (cached) {
      // (only for a page it gives: #546)
      this.restoreStatements(first);
    }
    this.log.debug(`Page ${offset}+${count} from the whole expansion`);
    return slicePage(first, offset, count);
  }

  /**
   * Perform the actual expansion logic
   * @param {Object} valueSet - ValueSet resource to expand
   * @param {Object} params - Parameters resource with expansion options
   * @returns {Object} Expanded ValueSet resource
   */
  async performExpansion(valueSet, params, logExtraOutput) {
    this.deadCheck('performExpansion');

    // Store params for worker methods
    this.params = params;

    if (params.limit < -1) {
      params.limit = -1;
    } else if (params.limit > this.externalLimit) {
      params.limit = this.externalLimit; // can't ask for more than this externally, though you can internally
    }

    const filter = new SearchFilterText(params.filter);
    const expander = new ValueSetExpander(this, params);
    expander.logExtraOutput = logExtraOutput;
    return await expander.expand(valueSet, filter);
  }

  /**
   * Generate a UUID
   * @returns {string} UUID
   */
  generateUuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /**
   * Build an OperationOutcome
   * @param {string} severity - error, warning, information
   * @param {string} code - Issue code
   * @param {string} message - Diagnostic message
   * @returns {Object} OperationOutcome resource
   */
  operationOutcome(severity, code, message, txIssueType = null) {
    // the shared builder, so that every outcome has details.text and a tx-issue-type coding
    return buildOperationOutcome(severity, code, message, txIssueType);
  }

}

module.exports = {
  filterConceptCodes,
  ExpandWorker,
  ValueSetExpander,
  ValueSetCounter,
  ImportedValueSet,
  ValueSetFilterContext,
  EmptyFilterContext,
  INTERNAL_DEFAULT_LIMIT,
  WALK_LIMIT_FACTOR,
  EXTERNAL_DEFAULT_LIMIT,
  TotalStatus,
  DEFERRED_DETAILS,
  UNKNOWN_CONCEPT_FILTER_PROPS,
  UNKNOWN_CONCEPT_FILTER_OPS
};