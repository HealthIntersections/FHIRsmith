const { isStringParameter } = require('../library/parameter-types');
const { TerminologyError} = require('../library/errors');
const { parseVCL, vclFromImplicitUrl, VCL_URI } = require('../../vcl/vcl-parser');
const { CodeSystem } = require('../library/codesystem');
const { ScopeLog, findIn, supplementsIn, versionsIn, sameUrlSupplementsIn, resourceHash, resourceIndexIdentity } = require('../library/scope-log');
const ValueSet = require('../library/valueset');
const {VersionUtilities} = require("../../library/fhir/version-utilities");
const {getValuePrimitive} = require("../../library/utils/utilities");
const {Issue, OperationOutcome, outcomeFromError} = require("../library/operation-outcome");
const {Languages} = require("../../library/i18n/languages");
const {ConceptMap} = require("../library/conceptmap");
const {Renderer} = require("../library/renderer");
const {editionName} = require("../sct/editions");
const { getCachedWrapper, setCachedWrapper } = require("../library/raw-upload-cache");

// The cache-id travels as an HTTP header (not an operation parameter) so proxies /
// load-balancers can act on it and the server can reject it before parsing the body.
// Defined here (the base worker) so both the worker and cache-control share one
// source of truth without a circular require. Express lower-cases header names.
const CACHE_ID_HEADER = 'x-cache-id';
const auth = require('../../library/security/auth');
// the tx role that lets a client send a code system the server supports itself (refuseSpecialCodeSystem)
const SPECIAL_CODE_SYSTEM_ROLE = 'upload-special-code-systems';
// the cache limit issues, to which a client not logged in is told it could have a bigger cache
const LIMIT_ISSUES = new Set(['CACHE_ID_DISCARDED_TOO_BIG', 'CACHE_REQUEST_TOO_BIG', 'CACHE_START_TOO_BIG']);
// WeakMap sentinel for supplement memoization when additionalResources is empty
const EMPTY_RESOURCES_KEY = {};

function supplementsKey(statedSupplements) {
  if (!statedSupplements || statedSupplements.size === 0) {
    return '';
  }
  if (statedSupplements.size === 1) {
    return statedSupplements.values().next().value;
  }
  return [...statedSupplements].sort().join('\x01');
}

function kindsKey(kinds) {
  if (kinds.length === 1) {
    return kinds[0];
  }
  if (kinds.length === 2 && kinds[0] === 'complete' && kinds[1] === 'fragment') {
    return 'complete|fragment';
  }
  return kinds.join('|');
}

/**
 * Custom error for terminology setup issues
 */
class TerminologySetupError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TerminologySetupError';
  }
}

/**
 * Abstract base class for terminology operations
 */
class TerminologyWorker {
  usedSources = [];
  additionalResources = []; // Resources provided via tx-resource parameter or cache
  // Whether the value sets and concept maps a request sends are hashed as they are wrapped
  // (wrapRawResourceAsync): the hash is what the expansion cache knows them by. A worker that
  // doesn't use the expansion cache says false, and they are only hashed when the client has a
  // cache to keep them in (setupAdditionalResources) - or if something asks after all
  hashesSuppliedResources = true;
  foundParameters = [];
  renderer;

  // ValueSetChecker reads both of these off whatever worker it is given, so they belong to
  // every worker that can construct one - not just the validate and expand workers that
  // happen to have declared them first. A worker without them fails inside the checker with
  // "Cannot read properties of undefined (reading 'size')", a long way from the cause.
  // ValidateWorker and ExpandWorker redeclare them; a subclass field initialiser overrides
  // the base one, so their behaviour is unchanged.
  requiredSupplements = new Set();
  usedSupplements = new Set();

  // modules.tx.conceptMapValueSetMatching: whether a ConceptMap element (or, in reverse, target)
  // that names a value set rather than a code is matched by checking the code against the value
  // set. Set from the configuration on the workers that use ConceptMaps ($translate, $validate-code)
  conceptMapValueSetMatching = false;

  /**
   * @param {OperationContext} opContext - Operation context
   * @param {Logger} log - Provider for code systems and resources
   * @param {Provider} provider - Provider for code systems and resources
   * @param {LanguageDefinitions} languages - Language definitions
   * @param {I18nSupport} i18n - Internationalization support
   */
  constructor(opContext, log, provider, languages, i18n) {
    this.opContext = opContext;
    this.log = log;
    this.provider = provider;
    this.languages = languages;
    this.i18n = i18n;
    this.noCacheThisOne = false;
    this.params = null; // Will be set by subclasses
    this.renderer = new Renderer(i18n, languages, provider);
  }

  /**
   * Abstract method to get operation name
   * @returns {string} Operation name
   */
  opName() {
    return '??';
  }

  /**
   * Abstract method to get value set handle
   * @returns {ValueSet} Value set being processed
   */
  vsHandle() {
    throw new Error('vsHandle() must be implemented by subclass');
  }

  /**
   * Check if operation should be terminated due to time/cost limits
   * @param {string} place - Location identifier for debugging
   */
  deadCheck(place = 'unknown') {
    this.opContext.deadCheck(place);
  }

  /**
   * deadCheck plus a cooperative event-loop yield (see OperationContext.checkAndYield).
   * Use this (awaited) from long-running loops in async code.
   * @param {string} place - Location identifier for debugging
   */
  checkAndYield(place = 'unknown') {
    return this.opContext.checkAndYield(place);
  }

  /**
   * Synchronous fast-path checkAndYield for tight per-concept loops: returns a Promise
   * only when a yield is actually due, otherwise null (zero Promise/microtask overhead).
   * @param {string} place - Location identifier for debugging
   * @returns {Promise<void>|null}
   */
  maybeYield(place = 'unknown') {
    return this.opContext.maybeYield(place);
  }

  /**
   * Add cost diagnostics to an error
   * @param {TooCostlyError} e - The error to enhance
   * @returns {TooCostlyError} Enhanced error
   */
  costDiags(e) {
    e.diagnostics = this.opContext.diagnostics();
    return e;
  }

  /**
   * Find a resource in additional resources by URL and version
   * @param {string} url - Resource URL
   * @param {string} version - Resource version (optional)
   * @param {string} resourceType - Expected resource type
   * @param {boolean} error - Whether to throw error if type mismatch
   * @returns {CodeSystem|ValueSet|null} Found resource or null
   */
  findInAdditionalResources(url, version = '', resourceType, error = true) {
    const { resources, log } = this.#scope();
    const found = findIn(resources, url, version, resourceType, error, () => this.deadCheck('findInAdditionalResources'));
    if (log) {
      log.record('find', [url || '', version || '', resourceType, !!error], found ? resourceHash(found) : '');
    }
    return found;
  }

  /**
   * The resources the request brought (tx-resource, or its client cache), and, while an expansion
   * that may be cached is running, the log of what it looks for in them (tx/library/scope-log.js):
   * the queries here read the list itself, and log what they find
   * @returns {{resources: Object[], log: ScopeLog|null}}
   */
  #scope() {
    const log = ScopeLog.of(this.additionalResources);
    return log ? { resources: log.raw, log } : { resources: this.additionalResources || [], log: null };
  }

  /**
   * Find and load a code system provider
   * @param {string} url - Code system URL
   * @param {string} version - Code system version (optional)
   * @param {TxParameters} params - Operation parameters
   * @param {Array<string>} kinds - Allowed content modes
   * @param {OperationOutcome} op - Op for errors
   * * @param {boolean} nullOk - Whether null result is acceptable
   * @param {Set<string>} statedSupplements - Supplements invoked in context
   * @returns {CodeSystemProvider|null} Code system provider or null
   */
  /**
   * Seed the per-worker resolved CodeSystemProvider memo with a provider already resolved
   * for this operation (e.g. from CodeSystem/$validate-code's resolveCodeSystem), so
   * subsequent ValueSetChecker.findCodeSystem calls for the same system/version/supplements
   * reuse it in O(1) without repeating supplement resolution and provider construction.
   * @param {CodeSystemProvider} codeSystem
   * @param {Set<string>|null} statedSupplements
   */
  seedResolvedCodeSystem(codeSystem, statedSupplements) {
    if (!codeSystem || ScopeLog.of(this.additionalResources)) {
      return;
    }
    const url = typeof codeSystem.system === 'function' ? codeSystem.system() : null;
    if (!url) {
      return;
    }
    const mode = typeof codeSystem.contentMode === 'function' ? codeSystem.contentMode() : null;
    if (mode !== 'complete' && mode !== 'fragment') {
      return;
    }
    if (!this._findCsMemo || this._findCsMemoRes !== this.additionalResources) {
      this._findCsMemo = new Map();
      this._findCsMemoRes = this.additionalResources;
    }
    const ver = (typeof codeSystem.version === 'function' ? codeSystem.version() : '') || '';
    const key = `${url}\0${ver}\0complete|fragment\0${supplementsKey(statedSupplements)}`;
    this._findCsMemo.set(key, codeSystem);
  }

  async findCodeSystem(url, version = '', params, kinds = ['complete'], op, nullOk = false, checkVer = false, noVParams = false, statedSupplements = null) {
    if (!url) {
      return null;
    }
    this.noteSupplementsWithCodeSystemUrl(url);

    if (!noVParams) {
      version = this.determineVersionBase(url, version, params);
    }

    const canMemo = !ScopeLog.of(this.additionalResources);
    let memoKey = null;
    if (canMemo) {
      if (!this._findCsMemo || this._findCsMemoRes !== this.additionalResources) {
        this._findCsMemo = new Map();
        this._findCsMemoRes = this.additionalResources;
      }
      memoKey = `${url}\0${version || ''}\0${kindsKey(kinds)}\0${supplementsKey(statedSupplements)}`;
      const cached = this._findCsMemo.get(memoKey);
      if (cached !== undefined) {
        if (checkVer) {
          this.checkVersion(url, cached.version(), params, cached.versionAlgorithm(), op,
            typeof cached.versionMatches === 'function' ? (criteria, v) => cached.versionMatches(criteria, v) : null);
        }
        return cached;
      }
    }

    // First check additional resources
    const codeSystemResource = this.findInAdditionalResources(url, version, 'CodeSystem', !nullOk);

    const build = async (supplements) => {
      let provider = null;
      if (codeSystemResource && codeSystemResource.content === 'complete') {
        // Create provider from complete code system
        provider = await this.provider.createCodeSystemProvider(this.opContext, codeSystemResource, supplements);
      }
      // If no provider from additional resources, try main provider
      if (!provider) {
        provider = await this.provider.getCodeSystemProvider(this.opContext, url, version, supplements);
      }
      // If still no provider but we have a code system with allowed content mode
      if (!provider && codeSystemResource && kinds.includes(codeSystemResource.content)) {
        provider = await this.provider.createCodeSystemProvider(this.opContext, codeSystemResource, supplements);
      }
      // Track for lifecycle cleanup at end of request, at once: what follows can throw (a client
      // that has gone, in loadSupplements). Providers built from a factory open a fresh sqlite
      // connection that needs releasing; resource-built providers and others are no-ops.
      this.opContext.registerProvider(provider);
      return provider;
    };

    let provider = await this.buildWithSupplements(url, version, statedSupplements, build);

    if (!provider && !nullOk) {
      if (!version) {
        throw new Issue("error", "not-found", null, "UNKNOWN_CODESYSTEM_EXP", this.i18n.translate("UNKNOWN_CODESYSTEM_EXP", params.FHTTPLanguages, [url]), "not-found", 422);
      } else {
        const versions = await this.listVersions(url);
        if (versions.length === 0) {
          throw new Issue("error", "not-found", null, "UNKNOWN_CODESYSTEM_VERSION_EXP_NONE", this.i18n.translate("UNKNOWN_CODESYSTEM_VERSION_EXP_NONE", params.FHTTPLanguages, [url, version]), "not-found", 422);
        } else {
          throw new Issue("error", "not-found", null, "UNKNOWN_CODESYSTEM_VERSION_EXP", this.i18n.translate("UNKNOWN_CODESYSTEM_VERSION_EXP", params.FHTTPLanguages, [url, version, this.presentVersionList(versions)]), "not-found", 422);
        }
      }
    }
    if (provider && memoKey !== null && this._findCsMemo) {
      this._findCsMemo.set(memoKey, provider);
    }
    if (provider && checkVer) {
      this.checkVersion(url, provider.version(), params, provider.versionAlgorithm(), op,
        typeof provider.versionMatches === 'function' ? (criteria, v) => provider.versionMatches(criteria, v) : null);
    }

    return provider;
  }

  /**
   * Build a code system provider with the supplements that apply to it.
   *
   * The supplements are first chosen for the version asked for. When no version was asked for
   * (or only part of one), it's the version the provider turned out to be that decides which
   * apply: a supplement pinned to another version of the code system (supplements = url|2.80 on
   * LOINC 2.83) is not used - so an operation that requires it fails - and one pinned to this
   * version is (the server's own supplements aren't found at all when there's no version to
   * match them against - #387)
   *
   * @param {string} url - Code system URL
   * @param {string} version - the version asked for, if any
   * @param {Set<string>} statedSupplements - Supplements invoked in context
   * @param {function(CodeSystem[]): Promise<CodeSystemProvider|null>} build - makes the provider
   *   with the given supplements (and registers it for release at the end of the operation)
   * @returns {Promise<CodeSystemProvider|null>}
   */
  async buildWithSupplements(url, version, statedSupplements, build) {
    const supplements = this.loadSupplements(url, version, statedSupplements);
    let provider = await build(supplements);
    const actual = provider ? provider.version() : null;
    if (actual && actual !== version) {
      const fitting = this.loadSupplements(url, actual, statedSupplements);
      let same = fitting.length === supplements.length;
      if (same && fitting.length === 1) {
        same = (fitting[0].vurl || fitting[0].url) === (supplements[0].vurl || supplements[0].url);
      } else if (same && fitting.length > 1) {
        const key = (list) => list.map(cs => cs.vurl || cs.url).sort().join(' ');
        same = key(fitting) === key(supplements);
      }
      if (!same) {
        provider = await build(fitting);
      }
    }
    return provider;
  }

  /**
   * List available versions for a code system
   * @param {string} url - Code system URL
   * @returns {Array<string>} Available versions
   */
  async listVersions(url) {
    const versions = new Set();
    // the ones that are known but can't be used for codes (content example or not-present): still
    // listed, and presentVersionList says so (triage B12)
    const unusable = this.provider.unusableCodeSystemVersions ? this.provider.unusableCodeSystemVersions(url) : new Map();

    // Check additional resources (a supplement can have the url of the code system it supplements,
    // but its version is not a version of that code system)
    const { resources, log } = this.#scope();
    const additional = versionsIn(resources, url, () => this.deadCheck('listVersions-additional'));
    if (log) {
      log.record('versions', [url], additional.map(v => `${v.version}|${v.content}`).join(','));
    }
    for (const { version, content } of additional) {
      versions.add(version);
      if (['example', 'not-present'].includes(content)) {
        unusable.set(version, content);
      } else {
        unusable.delete(version);
      }
    }

    // Check main provider
    const providerVersions = await this.provider.listCodeSystemVersions(url);
    for (const version of providerVersions) {
      this.deadCheck('listVersions-provider');
      versions.add(version);
    }

    const result = Array.from(versions).sort();
    // not enumerable: the list is still a list of versions to compare with
    Object.defineProperty(result, 'unusable', { value: unusable, enumerable: false });
    return result;
  }

  async listDisplaysFromCodeSystem(displays, cs, c) {
    // list all known language displays
    await cs.designations(c, displays);
    displays.source = cs;
  }

  listDisplaysFromConcept(displays, c) {
    // list all known provided displays
    // todo: supplements
    for (let ccd of c.designation || []) {
      displays.addDesignationFromConcept(ccd);
    }
  }

  listDisplaysFromIncludeConcept(displays, c, vs) {
    if (c.display) {
      displays.baseLang = this.languages.parse(vs.language);
      displays.addDesignation(true, "active", '', '', c.display.trim());
    }
    for (let cd of c.designation || []) {
      // see https://chat.fhir.org/#narrow/stream/179202-terminology/topic/ValueSet.20designations.20and.20languages
      displays.addDesignationFromConcept(cd);
    }
  }

  /**
   * Load supplements for a code system
   * @param {string} url - Code system URL
   * @param {string} version - Code system version
   * @param {Set<string>} statedSupplements - Supplements invoked in context
   * @returns {Array<CodeSystem>} Supplement code systems
   */
  loadSupplements(url, version = '', statedSupplements) {
    if (!ScopeLog.of(this.additionalResources)) {
      const owner = (this.opContext && this.opContext.batch) || this;
      const resKey = resourceIndexIdentity(this.additionalResources) || EMPTY_RESOURCES_KEY;
      if (!owner._supplementCache) {
        owner._supplementCache = new WeakMap();
      }
      let byLookup = owner._supplementCache.get(resKey);
      if (!byLookup) {
        byLookup = new Map();
        owner._supplementCache.set(resKey, byLookup);
      }
      const suppPart = supplementsKey(statedSupplements);
      const lookupKey = suppPart
        ? `${url || ''}\0${version || ''}\0${suppPart}`
        : `${url || ''}\0${version || ''}`;
      const cached = byLookup.get(lookupKey);
      if (cached !== undefined) {
        return cached.length === 0 ? [] : cached.slice();
      }
      const resolved = Object.freeze(this.#oneVersionEach(this.#findSupplements(url, version, statedSupplements), statedSupplements));
      byLookup.set(lookupKey, resolved);
      return resolved.length === 0 ? [] : resolved.slice();
    }
    return this.#oneVersionEach(this.#findSupplements(url, version, statedSupplements), statedSupplements);
  }

  /**
   * Only one version of a supplement applies. When more than one is in scope (the server has
   * one, and the request passes another in tx-resource), the one the request names by version
   * (useSupplement url|version, or a value set's supplement extension) wins; failing that, the
   * request's own over the server's; failing that, the latest
   *
   * @param {CodeSystem[]} supplements - server ones first, then the request's
   * @param {Set<string>} statedSupplements
   * @returns {CodeSystem[]}
   */
  #oneVersionEach(supplements, statedSupplements) {
    if (supplements.length <= 1) {
      return supplements;
    }
    const byUrl = new Map();
    for (const cs of supplements) {
      if (!byUrl.has(cs.url)) {
        byUrl.set(cs.url, []);
      }
      byUrl.get(cs.url).push(cs);
    }
    if ([...byUrl.values()].every(list => list.length === 1)) {
      return supplements;
    }
    const result = [];
    for (const list of byUrl.values()) {
      if (list.length === 1) {
        result.push(list[0]);
        continue;
      }
      let chosen = statedSupplements ? list.find(cs => cs.version && statedSupplements.has(cs.vurl)) : null;
      if (!chosen) {
        const { resources } = this.#scope(); // (which were the request's: the supplements query logged them)
        chosen = list.find(cs => resources.includes(cs));
      }
      if (!chosen) {
        chosen = list.reduce((a, b) => (VersionUtilities.compareVersionsGeneral(b.version, a.version) > 0 ? b : a));
      }
      result.push(chosen);
    }
    return result;
  }

  #findSupplements(url, version, statedSupplements) {
    const supplements = [];

    supplements.push(...this.provider.loadSupplements(url, version, statedSupplements));

    const { resources, log } = this.#scope();
    const additional = supplementsIn(resources, url, version, statedSupplements, () => this.deadCheck('loadSupplements'));
    if (log) {
      log.record('supplements', [url || '', version || '', statedSupplements ? [...statedSupplements].sort() : null],
        additional.map(resourceHash).join(','));
    }
    for (const cs of additional) {
      if (!this.hasSupplement(cs, supplements)) {
        supplements.push(cs);
      }
    }

    return supplements;
  }

  /**
   * Check supplements for a code system provider
   * @param {CodeSystemProvider} cs - Code system provider
   * @param {Object} src - Source element (for extensions)
   */
  checkSupplements(cs, src, requiredSupplements, usedSupplements = null, reportedSupplements = null) {
    // Check for required supplements in extensions
    if (src && src.extension) {
      const supplementExtensions = src.extension.filter(x => x.url == 'http://hl7.org/fhir/StructureDefinition/valueset-supplement');
      for (const ext of supplementExtensions) {
        const supplementUrl = ext.valueString || ext.valueUri;
        if (supplementUrl && !cs.hasSupplement(this.opContext, supplementUrl)) {
          throw new TerminologyError(`ValueSet depends on supplement '${supplementUrl}' on ${cs.system} that is not known`);
        }
      }
    }

    if (reportedSupplements) {
      for (let s of cs.listSupplements(true)) {
        reportedSupplements.add(s);
      }
    }
    // Note required supplements that are satisfied - and might be version independent
    if (usedSupplements) {
      for (const s of requiredSupplements) {
        if (cs.hasSupplement(s)) {
          usedSupplements.add(s);
        }
      }
    }
  }

  /**
   * Find a ValueSet by URL and optional version
   * @param {string} url - ValueSet URL (may include |version)
   * @param {string} version - ValueSet version (optional, overrides URL version)
   * @returns {ValueSet|null} Found ValueSet or null
   */
  async findValueSet(url, version, source = '') {
    if (!url) {
      return null;
    }
    if (url.startsWith("#")) {
      // A local reference: per FHIR, #id is resolved against the contained resources of
      // the resource being processed - which, when that is itself a contained value set,
      // means its container's (contained resources are all siblings in one list)
      if (source) {
        const container = source.container || source;
        const json = container.jsonObj || container;
        for (const contained of json.contained || []) {
          if (contained && contained.id === url.substring(1)) {
            if (contained.resourceType !== 'ValueSet') {
              // the resource wrappers already reject this; this is the second line of defence
              throw new Issue('error', 'not-supported', null, 'CONTAINED_RESOURCE_NOT_SUPPORTED',
                `The reference '${url}' is to a contained ${contained.resourceType}, not a ValueSet`, 'not-supported', 400);
            }
            const ret = this.wrapRawResource(contained);
            ret.isContained = true;
            ret.container = container.jsonObj ? container : this.wrapRawResource(container);
            return ret;
          }
        }
      }
      return null;
    }

    // an implicit VCL value set (http://fhir.org/VCL?v1={expression}): the value set the expression is.
    // Before the url|version split: the expression is percent-encoded, but a client may not have
    if (url.startsWith(VCL_URI) && !this.findInAdditionalResources(url, version, 'ValueSet', false)) {
      return this.implicitVclValueSet(url);
    }

    // Parse URL|version format
    let effectiveUrl = url;
    let effectiveVersion = version;

    if (!effectiveVersion && url.includes('|')) {
      const parts = url.split('|');
      effectiveUrl = parts[0];
      effectiveVersion = parts[1];
    }

    // First check additional resources
    const fromAdditional = this.findInAdditionalResources(effectiveUrl, effectiveVersion, 'ValueSet', false);
    if (fromAdditional) {
      return fromAdditional;
    }

    // Then try the provider
    if (this.provider && this.provider.findValueSet) {
      // an implicit value set in the generic form (http://snomed.info/sct?fhir_vs...) is drawn
      // from the code system version the request asks for, if it asks for one
      const systemVersionFor = this.params && this.params.requestedSystemVersion
        ? (system) => this.params.requestedSystemVersion(system)
        : null;
      const vs = await this.provider.findValueSet(this.opContext, effectiveUrl, effectiveVersion, systemVersionFor);
      if (vs) {
        return vs;
      }
    }

    return null;
  }

  /**
   * The value set an implicit VCL value set URL is: its compose, from the expression (A16)
   * @param {string} url - http://fhir.org/VCL?v1={percent-encoded expression}
   */
  implicitVclValueSet(url) {
    let vs;
    try {
      vs = parseVCL(vclFromImplicitUrl(url));
    } catch (e) {
      const langs = this.params && this.params.httpLanguages ? this.params.httpLanguages : this.opContext.langs;
      throw new Issue('error', 'invalid', null, 'VALUESET_VCL_INVALID',
        this.i18n.translate('VALUESET_VCL_INVALID', langs, [url, e.message]), 'vs-invalid', 400);
    }
    vs.url = url;
    vs.status = 'active';
    vs.name = 'VCL';
    return this.wrapRawResource(vs);
  }

  /**
   * Apply version pinning rules from parameters
   * @param {string} url - ValueSet URL
   * @returns {string} Potentially versioned URL
   */
  pinValueSet(url) {
    if (!url || !this.params) {
      return url;
    }

    let baseUrl = url.includes("|") ? url.substring(0, url.indexOf("|")) : url;
    let version = url.includes("|") ? url.substring(url.indexOf("|") + 1) : null;
    version = this.determineVersionBase(url, version, this.params);
    return version ? baseUrl+"|"+version : url;
  }

  /**
   * Build a canonical URL from system and version
   * @param {string} system - System URL
   * @param {string} version - Version (optional)
   * @returns {string} Canonical URL (system|version or just system)
   */
  canonical(system, version = '') {
    if (!system) return '';
    if (!version) return system;
    return `${system}|${version}`;
  }

  /**
   * Parse a canonical URL into system and version parts
   * @param {string} canonical - Canonical URL (may include |version)
   * @returns {{system: string, version: string}}
   */
  parseCanonical(canonical) {
    if (!canonical) {
      return { system: '', version: '' };
    }

    const pipeIndex = canonical.indexOf('|');
    if (pipeIndex < 0) {
      return { system: canonical, version: '' };
    }

    return {
      system: canonical.substring(0, pipeIndex),
      version: canonical.substring(pipeIndex + 1)
    };
  }

  /**
   * Process a ValueSet, recording context and extracting embedded expansion parameters
   * @param {Object} vs - ValueSet resource (raw JSON)
   * @param {TxParameters} params - the parameters to add what the ValueSet declares to.
   *   Note: this is the caller's parameters, not this.params - the worker's own
   *   params is null when expanding an imported ValueSet
   */
  /** The circular reference key seeValueSet tracks for a value set */
  valueSetContextKey(vs) {
    return vs.contextKey !== undefined ? vs.contextKey : (vs.url ? (vs.url + (vs.version ? '|' + vs.version : '')) : null);
  }

  /** Finished processing a value set: see OperationContext.unseeContext */
  unseeValueSet(vs) {
    const key = this.valueSetContextKey(vs);
    if (key) {
      this.opContext.unseeContext(key);
    }
  }

  seeValueSet(vs, params) {
    // Build canonical URL from url and version
    const key = this.valueSetContextKey(vs);
    if (key) {
      this.opContext.seeContext(key);
    }
    // Check for expansion parameter extensions on compose
    if (vs.jsonObj.compose && vs.jsonObj.compose.extension) {
      for (const ext of vs.jsonObj.compose.extension) {
        if (ext.url === 'http://hl7.org/fhir/StructureDefinition/valueset-expansion-parameter' ||
          ext.url === 'http://hl7.org/fhir/tools/StructureDefinition/valueset-expansion-parameter') {
          // Get name and value from nested extensions
          const nameExt = ext.extension?.find(e => e.url === 'name');
          const valueExt = ext.extension?.find(e => e.url === 'value');

          if (nameExt && valueExt) {
            const name = nameExt.valueString || nameExt.valueCode;
            if (name) {
              params.seeParameter(name, valueExt, false);
            }
          }
        }
      }
    }
    // R6's ValueSet.compose.property
    params.seeCompose(vs.jsonObj.compose);
    if (!params.FHTTPLanguages && vs.jsonObj.language) {
      params.HTTPLanguages = Languages.fromAcceptLanguage(vs.jsonObj.language, this.languages, !this.isValidating());
    }
  }

  isValidating() {
    return false;
  }

  // ========== Parameter Handling ==========

  /**
   * Refuse a POST whose body is a resource other than Parameters
   * @param {express.Request} req
   */
  checkBodyIsParameters(req) {
    if (req.method === 'POST' && req.body && req.body.resourceType && req.body.resourceType !== 'Parameters') {
      let langs = Languages.fromAcceptLanguage(req.headers?.['accept-language'], this.languages, true, true);
      throw new Issue('error', 'invalid', null, 'Wrong_type_for_resource_expected', this.i18n.translate('Wrong_type_for_resource_expected', langs, ["Parameters", req.body.resourceType])).handleAsOO(400);
    }
  }

  /**
   * Build a Parameters resource from the request
   * Handles GET query params, POST form body, and POST Parameters resource
   * @param {express.Request} req
   * @returns {Object} Parameters resource
   */
  buildParameters(req) {
    let params;

    this.checkBodyIsParameters(req);
    // If POST with Parameters resource, use directly
    if (req.method === 'POST' && req.body && req.body.resourceType === 'Parameters') {
      params = req.body;
    } else {
      // Convert query params or form body to Parameters
      const source = req.method === 'POST' ? {...req.query, ...req.body} : req.query;
      params = {
        resourceType: 'Parameters',
        parameter: []
      };

      for (const [name, value] of Object.entries(source)) {
        if (value === undefined || value === null) continue;

        if (Array.isArray(value)) {
          // Repeating parameter
          for (const v of value) {
            params.parameter.push({name, valueString: String(v)});
          }
        } else if (typeof value === 'object') {
          // Could be a resource or complex type - check resourceType
          if (value.resourceType) {
            params.parameter.push({name, resource: value});
          } else {
            // Assume it's a complex type like Coding or CodeableConcept
            params.parameter.push(this.buildComplexParameter(name, value));
          }
        } else if (value == 'true' && !isStringParameter(name)) {
          params.parameter.push({name, valueBoolean: true});
        } else if (value == 'false' && !isStringParameter(name)) {
          params.parameter.push({name, valueBoolean: false});
        } else {
          params.parameter.push({name, valueString: String(value)});
        }
      }
    }

    this.applyCacheIdHeader(req, params);
    this.addHttpParams(req, params);
    return params;
  }

  /**
   * Normalise the cache-id from the `${CACHE_ID_HEADER}` header into a `cache-id`
   * parameter, so all downstream code can read the cache-id the same way. A client
   * can't send the cache-id parameter itself: it's withdrawn, and the request is
   * refused before it gets here (parameter-types.js)
   * @param {express.Request} req
   * @param {Object} params - Parameters resource (mutated in place)
   */
  applyCacheIdHeader(req, params) {
    const headerVal = req && req.headers ? req.headers[CACHE_ID_HEADER] : null;
    if (!headerVal) {
      return;
    }
    if (!params.parameter) {
      params.parameter = [];
    }
    if (params.parameter.some(p => p.name === 'cache-id')) {
      return;
    }
    params.parameter.push({ name: 'cache-id', valueId: String(headerVal) });
  }

  /**
   * Build a parameter for complex types
   */
  buildComplexParameter(name, value) {
    // Detect type based on structure
    if (value.system !== undefined || value.code !== undefined || value.display !== undefined) {
      return {name, valueCoding: value};
    }
    if (value.coding !== undefined || value.text !== undefined) {
      return {name, valueCodeableConcept: value};
    }
    // Fallback - stringify
    return {name, valueString: JSON.stringify(value)};
  }


  /**
   * Carry the Accept-Language and Content-Language headers into the parameters, as
   * __Accept-Language and __Content-Language, which is how TxParameters sees them. Every
   * operation that reads its parameters from the request needs this (buildParameters does it):
   * one that doesn't ignores the header (#455). Safe to call twice.
   * @param {express.Request} req
   * @param {Object} params - Parameters resource (mutated in place)
   */
  addHttpParams(req, params) {
    if (!req.headers || !params) {
      return;
    }
    if (!Array.isArray(params.parameter)) {
      params.parameter = [];
    }
    for (const [header, name] of [['accept-language', '__Accept-Language'], ['content-language', '__Content-Language']]) {
      if (req.headers[header] && !params.parameter.some(p => p.name === name)) {
        params.parameter.push({name, valueCode: req.headers[header]});
      }
    }
  }

  // ========== Additional Resources Handling ==========

  /**
   * Collect the resources supplied inline in a Parameters resource: the
   * `tx-resource` parameters, and the primary `valueSet`/`codeSystem` parameters.
   *
   * The primary resource is collected separately because the cache-id protocol
   * needs it retained too: fhir-core sends the main ValueSet as `valueSet` (not
   * `tx-resource`), so if it isn't cached, a later by-reference call can't resolve
   * it ("value set ... could not be found"). A primary resource is only usable by
   * reference if it has a url to key on, so url-less ones are skipped.
   *
   * The resources are built letting other requests run (wrapRawResourceAsync): a client can
   * send a code system of 100,000 concepts or more.
   *
   * @param {Object} params - Parameters resource
   * @param {boolean} [hash] - whether to work out each resource's expansion-key hash now (see
   *   wrapRawResourceAsync)
   * @returns {Promise<{txResources: Array, primaryResources: Array}>} wrapped resources
   */
  async collectSuppliedResources(params, hash = true) {
    const txResources = [];
    const primaryResources = [];
    if (!params || !params.parameter) {
      return { txResources, primaryResources };
    }
    for (const param of params.parameter) {
      this.deadCheck('collectSuppliedResources');
      if (param.name === 'tx-resource' && param.resource) {
        await this.refuseSpecialCodeSystem(param.resource);
        const res = await this.wrapRawResourceAsync(param.resource, hash);
        if (res) {
          txResources.push(res);
        }
      } else if ((param.name === 'valueSet' || param.name === 'codeSystem') && param.resource && param.resource.url) {
        await this.refuseSpecialCodeSystem(param.resource);
        const res = await this.wrapRawResourceAsync(param.resource, hash);
        if (res) {
          primaryResources.push(res);
        }
      }
    }
    return { txResources, primaryResources };
  }

  /**
   * A client may send a code system this server supports itself (Provider.specialCodeSystem: a
   * provider of its own like LOINC or SNOMED CT; or one listed in modules.tx.specialCodeSystems) only when it is logged in with the tx role
   * 'upload-special-code-systems', which an administrator gives: otherwise 403, saying to leave it
   * out (the server uses its own), or to ask the server's administrator. Clients sent their own
   * copies (all of LOINC from a national package, the 11073 code system), which then took the
   * place of the server's, and cost seconds to read (tx.fhir.org, 2026-12)
   * @param {Object} resource - as sent (JSON)
   */
  async refuseSpecialCodeSystem(resource) {
    if (!resource || resource.resourceType !== 'CodeSystem' || typeof resource.url !== 'string') {
      return;
    }
    const ctx = this.opContext || {};
    const url = resource.url.split('|')[0];
    const why = ctx.specialCodeSystems && ctx.specialCodeSystems.has(url) ? 'configuration'
      : (this.provider && typeof this.provider.specialCodeSystem === 'function' ? this.provider.specialCodeSystem(url) : null);
    if (!why) {
      return;
    }
    if (ctx.mayUploadSpecial === undefined) {
      // asked once per request
      ctx.mayUploadSpecial = typeof ctx.mayUploadSpecialCheck === 'function' ? !!(await ctx.mayUploadSpecialCheck()) : false;
    }
    if (ctx.mayUploadSpecial) {
      return;
    }
    const what = url + (resource.version ? '|' + resource.version : '');
    const params = [what, SPECIAL_CODE_SYSTEM_ROLE, ctx.administratorEmail || 'the administrator of this server'];
    if (this.log) {
      this.log.info(`[${ctx.id || '-'}] refused: ${what} sent as a tx-resource (special: ${why}) without the ${SPECIAL_CODE_SYSTEM_ROLE} role`);
    }
    const err = new Issue('error', 'forbidden', null, 'TX_SPECIAL_CODE_SYSTEM_SENT',
      this.i18n.translate('TX_SPECIAL_CODE_SYSTEM_SENT', ctx.langs, params), null, 403).handleAsOO(403);
    err.msgParams = params;
    throw err;
  }

  /**
   * Set up additional resources from tx-resource parameters and cache
   * @param {Object} params - Parameters resource
   */
  async setupAdditionalResources(params) {
    if (!params || !params.parameter) return;

    // Fast path for batch entries (and simple requests) that supply no inline
    // resources and no cache-id parameter: reuse the batch's verified cache snapshot
    // (or empty array when no cache is active) without re-scanning/re-checking.
    const paramList = params.parameter;
    let hasResourceOrCacheId = false;
    for (let i = 0; i < paramList.length; i++) {
      const p = paramList[i];
      if (p && (p.resource || p.name === 'cache-id')) {
        hasResourceOrCacheId = true;
        break;
      }
    }
    if (!hasResourceOrCacheId) {
      const ctxCacheId = this.opContext ? this.opContext.cacheId : null;
      if (!ctxCacheId || !this.opContext.resourceCache) {
        this.additionalResources = [];
        return;
      }
      const batch = this.opContext.batch;
      if (batch && batch._cachedResourcesId === ctxCacheId && batch._cachedResources) {
        this.additionalResources = batch._cachedResources;
        this.additionalResourcesCacheId = ctxCacheId;
        return;
      }
    }

    // Check for cache-id: the parameter applyCacheIdHeader made from the X-Cache-Id
    // header, or the cache-id the middleware lifted off the header onto the operation
    // context (a client's own cache-id parameter is refused before this). The context
    // is what makes the header work on the
    // op paths that don't route their Parameters through buildParameters
    // (expand, related, batch-validate) or that hand setupAdditionalResources a
    // raw req.body (lookup) - previously those silently ignored a front-loaded
    // cache and failed to resolve by-reference resources.
    const cacheIdParam = this.findParameter(params, 'cache-id');
    const cacheId = (cacheIdParam ? this.getParameterValue(cacheIdParam) : null)
      || (this.opContext ? this.opContext.cacheId : null)
      || null;

    // Collect the resources supplied inline on this request (tx-resource plus the
    // primary valueSet/codeSystem). See collectSuppliedResources for why the
    // primary resource is included. Hashed as they are made when something will ask for the
    // hash: the client's cache keeps them by it, and so does an operation that uses the
    // expansion cache (hashesSuppliedResources)
    const { txResources, primaryResources } = await this.collectSuppliedResources(params,
      this.hashesSuppliedResources || !!(cacheId && this.opContext && this.opContext.resourceCache));

    if (cacheId && this.opContext.resourceCache) {
      // The cache must already exist: caches are created explicitly via
      // $cache-control?mode=start, which is the only thing that mints a cache-id.
      // A cache-id the server doesn't know is an unambiguous, server-authoritative
      // error condition - report it with a specific coded issue rather than silently
      // auto-creating a fresh cache and then failing obscurely later when a
      // by-reference resource can't be found. The cache keeps a tombstone for every
      // id it has retired, so describeMissing() names which fate this id met
      // (never issued here / closed by the client / idle-expired) instead of
      // offering the client a list of possibilities to guess between.
      if (!this.opContext.resourceCache.has(cacheId)) {
        // A comma in the cache-id means the request carried multiple X-Cache-Id
        // headers (Node joins duplicate headers with ", "): server-minted ids are
        // single uuids. This happens when a client attaches a new cache-id header
        // without clearing the old one (e.g. IG publisher builds where a second
        // client context wrapped the same HTTP client) - report that specifically,
        // because the generic "unknown cache" message sends people looking for an
        // expiry problem that isn't there.
        if (cacheId.includes(',')) {
          throw new Issue('error', 'invalid', null, 'CACHE_ID_DUPLICATE',
            `The request carried multiple ${CACHE_ID_HEADER} headers (combined value '${cacheId}'). ` +
            'This is a client error: each request must carry exactly one cache-id. It usually means the client ' +
            'started a second cache on a connection that already had one, without removing the first header.',
            'cache-id-duplicate', 400);
        }
        // The issue *code* stays cache-id-unknown for every fate: clients switch on
        // the coding, and all three mean the same thing to them (this cache is gone,
        // don't retry). Only the human-readable diagnostics differ.
        const { messageId, params } = this.opContext.resourceCache.describeMissing(cacheId);
        throw new Issue('error', 'not-found', null, messageId,
          this.i18n.translate(messageId, this.opContext.langs, params),
          'cache-id-unknown', 404);
      }

      // The cache exists. If it is unsealed, merge any resources supplied on this
      // request into it (incremental population). If it is sealed, the cache is
      // fixed at what it was created with: resources supplied now are still used
      // for this request (via additionalResources below) but are NOT added to the
      // shared cache, so a sealed cache never grows.
      this.refuseResent(cacheId, txResources, primaryResources);
      const batch = this.opContext.batch;
      if (!this.opContext.resourceCache.isSealed(cacheId)) {
        const toCache = txResources.concat(primaryResources);
        if (toCache.length > 0) {
          this.addToClientCache(cacheId, toCache);
        }
        if (batch && toCache.length === 0 && batch._cachedResourcesId === cacheId && batch._cachedResources) {
          this.additionalResources = batch._cachedResources;
        } else {
          const got = this.opContext.resourceCache.get(cacheId);
          this.additionalResources = got;
          if (batch) {
            batch._cachedResourcesId = cacheId;
            batch._cachedResources = got;
          }
        }
      } else {
        // Sealed: expose the cache contents plus this request's own inline
        // resources (used for this call only), without mutating the cache.
        let cached;
        if (batch && batch._cachedResourcesId === cacheId && batch._cachedResources) {
          cached = batch._cachedResources;
        } else {
          cached = this.opContext.resourceCache.get(cacheId);
          if (batch) {
            batch._cachedResourcesId = cacheId;
            batch._cachedResources = cached;
          }
        }
        this.additionalResources = (txResources.length === 0 && primaryResources.length === 0)
          ? cached
          : cached.concat(txResources, primaryResources);
      }
      this.additionalResourcesCacheId = cacheId;
    } else {
      // No cache-id, use both tx-resources and primary inline resources directly
      this.additionalResources = txResources.concat(primaryResources);
    }
  }

  /**
   * A client with a cache that sends a tx-resource the cache already holds (the same type, url
   * and version), when the one held has more than cacheResendMaxConcepts concepts, is refused
   * (422 too-costly, CACHE_RESOURCE_RESENT), and the cache is kept as it is: a client that keeps
   * track of what it has sent (fhir-core does) never sends a resource twice, and one that doesn't
   * sent the same 12-40 MB again and again (tx.fhir.org, 2026-11). With cacheResendPrimary, the
   * operation's own valueSet or codeSystem is checked too (the cache keeps those as well):
   * fhir-core before 7.0.9 sends the value set of an $expand every time, so that is off by default
   * @param {string} cacheId
   * @param {Object[]} txResources - this request's tx-resources
   * @param {Object[]} [primaryResources] - its valueSet or codeSystem, if it sends one
   */
  refuseResent(cacheId, txResources, primaryResources = []) {
    const cache = this.opContext.resourceCache;
    const max = cache.maxResendConcepts;
    if (!(max < Infinity)) {
      return;
    }
    const checked = cache.resendCheckPrimary ? txResources.concat(primaryResources) : txResources;
    for (const resource of checked) {
      const held = cache.heldConcepts(cacheId, resource);
      if (held !== null && held > max) {
        const what = `${resource.resourceType}/${resource.url || resource.id || ''}${resource.version ? '|' + resource.version : ''}`;
        const params = [what, held, cacheId, max];
        const err = new Issue('error', 'too-costly', null, 'CACHE_RESOURCE_RESENT',
          this.i18n.translate('CACHE_RESOURCE_RESENT', this.opContext.langs, params), 'too-costly', 422).handleAsOO(422);
        err.msgParams = params;
        if (this.log) {
          this.log.info(`cache-id '${cacheId}': refused, ${what} (${held} concepts) sent again`);
        }
        throw err;
      }
    }
  }

  /**
   * Add resources to the client side cache cacheId. If that would take the cache over
   * cacheMaxConcepts, the cache is dropped and this throws the 404 cache-id-unknown
   * (CACHE_ID_DISCARDED_TOO_BIG), in the request's language: the operation is not performed.
   * @param {string} cacheId
   * @param {Object[]} resources
   */
  addToClientCache(cacheId, resources) {
    const cache = this.opContext.resourceCache;
    try {
      // a client logged in may have a bigger cache (cacheMaxConceptsLoggedIn: see tx.js checkLogin)
      cache.withConceptLimit(this.opContext.cacheMaxConcepts, () => cache.add(cacheId, resources));
      // all of them are in the cache now (add takes them all or none): the client is told so
      // (X-Cache-Added), and doesn't have to guess from the status
      this.opContext.markCacheAdded();
      if (this.opContext.batch && this.opContext.batch._cachedResourcesId === cacheId) {
        this.opContext.batch._cachedResources = null;
      }
    } catch (e) {
      throw this.translateCacheIssue(e);
    }
  }

  /**
   * The resource cache raises its limits (CACHE_ID_DISCARDED_TOO_BIG, CACHE_REQUEST_TOO_BIG,
   * CACHE_START_TOO_BIG) in English, with their parameters: put the message in the request's language
   * @param {Error} e
   * @returns {Error} e
   */
  translateCacheIssue(e) {
    if (e && e.msgId && e.msgParams) {
      e.message = this.i18n.translate(e.msgId, this.opContext.langs, e.msgParams);
      // a client not logged in that could have a bigger cache with a login is told so
      const bigger = this.opContext.cacheMaxConceptsLoggedIn;
      const usual = this.opContext.resourceCache ? this.opContext.resourceCache.maxConceptsPerCache : Infinity;
      if (!this.opContext.loggedIn && bigger > usual && LIMIT_ISSUES.has(e.msgId)) {
        e.message += '. ' + this.i18n.translate('CACHE_LOGIN_FOR_MORE', this.opContext.langs,
          [bigger === Infinity ? 'any number of' : bigger.toLocaleString('en-US'), auth.whyLoginUrl(null)]);
      }
    }
    return e;
  }

  /**
   * wrapRawResource, letting other requests run while it's done: a resource a client sends
   * (tx-resource) can be large - the full ICD-10-CM, 98,505 concepts, 28 MB, held tx.fhir.org's
   * event loop for 2 seconds (2026-11-20) - and it's checked, indexed and hashed (for the
   * expansion cache key) here, a step at a time (CodeSystem.createAsync, prepareExpansionKeyHash)
   * @param {Object} resource - Raw resource object
   * @returns {Promise<CodeSystem|ValueSet|ConceptMap|null>}
   */
  async wrapRawResourceAsync(resource, hash = true) {
    // An entry of a $batch-validate-code is given the batch's resources (its tx-resources, when
    // they weren't put in a cache first: BatchValidateWorker.frontLoadBatch), and every entry
    // wrapped each of them again: checked, indexed and hashed once for every code of the batch
    // (4.5 ms an entry for a value set listing 100,000 codes - 91% of the batch's time). The
    // entries share what the first of them made, as they share a cached resource: kept against
    // the resource as the client sent it, on the batch's context, for as long as the batch runs
    const batch = this.opContext ? this.opContext.batch : null;
    if (!batch) {
      return this.#wrapRawResourceNow(resource, hash);
    }
    if (!batch.wrappedResources) {
      batch.wrappedResources = new WeakMap();
    }
    let wrapped = batch.wrappedResources.get(resource);
    if (!wrapped) {
      // (the promise: a resource that can't be wrapped fails for every entry, as it did)
      wrapped = this.#wrapRawResourceNow(resource, hash);
      batch.wrappedResources.set(resource, wrapped);
    }
    return wrapped;
  }

  /**
   * The expansion-key hash of a value set or concept map (the sha256 of its JSON) is what the
   * expansion cache, the client's cache of resources and the record of what an expansion used
   * know it by. It is worked out here, a piece at a time, so that none of them has to in one
   * go - unless the caller says nothing will ask (hash false: a $validate-code with no cache
   * of the client's keeps nothing, and expands nothing through the expansion cache, and the
   * hash was a tenth of validating against a value set of 2 MB). If something does ask after
   * all, the resource works it out then (CanonicalResource.expansionKeyHash).
   * A code system is always hashed: its supplements' layers are kept by it (CodeSystem.createAsync)
   */
  async #wrapRawResourceNow(resource, hash) {
    const fhirVersion = this.provider.getFhirVersion();
    const pause = () => this.checkAndYield('tx-resource');
    const cached = getCachedWrapper(resource, fhirVersion);
    if (cached) {
      if (hash && typeof cached.prepareExpansionKeyHash === 'function') {
        await cached.prepareExpansionKeyHash(pause);
      }
      return cached;
    }
    if (resource.resourceType === 'CodeSystem') {
      const cs = await CodeSystem.createAsync(resource, fhirVersion, pause);
      setCachedWrapper(resource, cs);
      return cs;
    }
    const res = this.wrapRawResource(resource);
    if (hash && res && typeof res.prepareExpansionKeyHash === 'function') {
      await res.prepareExpansionKeyHash(pause);
    }
    return res;
  }

  /**
   * Wrap a raw resource in its appropriate class wrapper
   * @param {Object} resource - Raw resource object
   * @returns {CodeSystem|ValueSet|ConceptMap|null} Wrapped resource or null
   */
  wrapRawResource(resource) {
    const fhirVersion = this.provider.getFhirVersion();
    const cached = getCachedWrapper(resource, fhirVersion);
    if (cached) {
      return cached;
    }
    let wrapped = null;
    if (resource.resourceType === 'CodeSystem') {
      wrapped = new CodeSystem(resource, fhirVersion);
    } else if (resource.resourceType === 'ValueSet') {
      wrapped = new ValueSet(resource, fhirVersion);
    } else if (resource.resourceType === 'ConceptMap') {
      wrapped = new ConceptMap(resource, fhirVersion);
    }
    if (wrapped) {
      setCachedWrapper(resource, wrapped);
    }
    return wrapped;
  }

  // ========== Parameters Handling ==========

  /**
   * Convert query parameters to a Parameters resource
   * @param {Object} query - Query parameters
   * @returns {Object} Parameters resource
   */
  queryToParameters(query) {
    const params = {
      resourceType: 'Parameters',
      parameter: []
    };

    if (!query) return params;

    for (const [name, value] of Object.entries(query)) {
      if (Array.isArray(value)) {
        // Repeating parameter
        for (const v of value) {
          params.parameter.push({ name, valueString: v });
        }
      } else {
        params.parameter.push({ name, valueString: value });
      }
    }

    return params;
  }

  /**
   * Convert form body to a Parameters resource, merging with query params
   * @param {Object} body - Form body
   * @param {Object} query - Query parameters
   * @returns {Object} Parameters resource
   */
  formToParameters(body, query) {
    const params = {
      resourceType: 'Parameters',
      parameter: []
    };

    // Add query params first
    if (query) {
      for (const [name, value] of Object.entries(query)) {
        if (Array.isArray(value)) {
          for (const v of value) {
            params.parameter.push({ name, valueString: v });
          }
        } else {
          params.parameter.push({ name, valueString: value });
        }
      }
    }

    // Add/override with body params
    if (body) {
      for (const [name, value] of Object.entries(body)) {
        if (Array.isArray(value)) {
          for (const v of value) {
            params.parameter.push({ name, valueString: v });
          }
        } else {
          params.parameter.push({ name, valueString: value });
        }
      }
    }

    return params;
  }

  /**
   * Find a parameter in a Parameters resource
   * @param {Object} params - Parameters resource
   * @param {string} name - Parameter name
   * @returns {Object|null} Parameter object or null
   */
  findParameter(params, name) {
    if (!params || !params.parameter) return null;
    return params.parameter.find(p => p.name === name) || null;
  }

  /**
   * Get the value from a parameter (handles various value types)
   * @param {Object} param - Parameter object
   * @returns {*} Parameter value
   */
  getParameterValue(param) {
    if (!param) return null;

    // Check for resource
    if (param.resource) return param.resource;

    // Check for various value types
    const valueTypes = [
      'valueString', 'valueCode', 'valueUri', 'valueCanonical', 'valueUrl',
      'valueBoolean', 'valueInteger', 'valueDecimal', 'valueId',
      'valueDateTime', 'valueDate', 'valueTime',
      'valueCoding', 'valueCodeableConcept',
      'valueIdentifier', 'valueQuantity'
    ];

    for (const vt of valueTypes) {
      if (param[vt] !== undefined) {
        return param[vt];
      }
    }

    return null;
  }

  /**
   * Get a string parameter value
   * @param {Object} params - Parameters resource
   * @param {string} name - Parameter name
   * @returns {string|null} Parameter value or null
   */
  getStringParam(params, name) {
    const p = this.findParameter(params, name);
    if (!p) return null;
    return getValuePrimitive(p);
  }

  /**
   * Get a resource parameter value
   * @param {Object} params - Parameters resource
   * @param {string} name - Parameter name
   * @returns {Object|null} Resource or null
   */
  getResourceParam(params, name) {
    const p = this.findParameter(params, name);
    return p?.resource || null;
  }

  /**
   * Get a Coding parameter value
   * @param {Object} params - Parameters resource
   * @param {string} name - Parameter name
   * @returns {Object|null} Coding or null
   */
  getCodingParam(params, name) {
    const p = this.findParameter(params, name);
    return p?.valueCoding || null;
  }

  /**
   * Get a CodeableConcept parameter value
   * @param {Object} params - Parameters resource
   * @param {string} name - Parameter name
   * @returns {Object|null} CodeableConcept or null
   */
  getCodeableConceptParam(params, name) {
    const p = this.findParameter(params, name);
    return p?.valueCodeableConcept || null;
  }

  /**
   * Render a coded value as string for debugging/logging
   * @param {string|Object} system - System URI or coding object
   * @param {string} version - Version (optional)
   * @param {string} code - Code (optional)
   * @param {string} display - Display (optional)
   * @returns {string} Rendered string
   */
  displayCoded(system, version = '', code = '', display = '') {
    if (typeof system === 'object') {
      // Handle coding or codeable concept objects
      if (system.system !== undefined) {
        // Coding object
        return this.renderer.displayCoded(system.system, system.version, system.code, system.display);
      } else if (system.codings) {
        // Codeable concept object
        const rendered = system.codings.map(c => this.displayCoded(c)).join(', ');
        return `[${rendered}]`;
      }
    }

    let result = system;
    if (version) {
      result += `|${version}`;
    }
    if (code) {
      result += `#${code}`;
    }
    if (display) {
      result += ` ("${display}")`;
    }

    return result;
  }
  determineVersionBase(url, version, params) {
    if (params === null) {
      return version;
    }
    let result = version;
    let list = params.rulesForSystem(url);
    let b = false;
    for (let t of list) {
      if (t.mode === 'override') {
        if (!b) {
          result = t.version;
          this.foundParameters.push(t.asParam());
          b = true;
        } else if (result !== t.version) {
          // the same version given twice is fine; two different ones are the client's error
          throw new Issue("error", "exception", null, 'SYSTEM_VERSION_MULTIPLE_OVERRIDE', this.i18n.translate('SYSTEM_VERSION_MULTIPLE_OVERRIDE', params.FHTTPLanguages, [url, result, t.version]), 'version-error', 400).handleAsOO(400);
        }
      }
    }
    if (!result) {
      b = false;
      for (let t of list) {
        if (t.mode === 'default') {
          if (!b) {
            result = t.version;
            this.foundParameters.push(t.asParam());
            b = true;
          } else if (result !== t.version) {
            throw new Issue("error", "exception", null, 'SYSTEM_VERSION_MULTIPLE_DEFAULT', this.i18n.translate('SYSTEM_VERSION_MULTIPLE_DEFAULT', params.FHTTPLanguages, [url, result, t.version]), 'version-error', 400).handleAsOO(400);
          }
        }
      }
    }
    // check-system-version never influences which version of the code system is used: the
    // version is chosen as if it weren't there, and then checkVersion fails the operation if
    // the chosen version doesn't match (community decision, Dec 2026: Zulip, Terminology Service
    // Test Cases, 'check-system-version semantics'). check-valueset-version still names the
    // value set version when nothing else does - nothing checks a value set version afterwards
    if (!result) {
      for (let t of list) {
        if (t.mode === 'check' && t.vs) {
          result = t.version;
          this.foundParameters.push(t.asParam());
          break;
        }
      }
    }
    return result;
  }

  /**
   * @param {Function} [matches] (criteria, version) -> whether a requested version matches: the
   *   provider's own rule where it has one (versionMatches), else versionMatchesByAlgorithm
   */
  checkVersion(url, version, params, versionAlgorithm, op, matches = null) {
    if (params) {
      let list = params.rulesForSystem(url);
      for (let t of list) {
        if (t.mode === 'check' && !t.vs) {
          if (!(matches ? matches(t.version, version) : VersionUtilities.versionMatchesByAlgorithm(t.version, version, versionAlgorithm))) {
            const displayVersion = (version === null || version === undefined || version === '')
              ? this.i18n.translate('TX_NO_VERSION', params.FHTTPLanguages)
              : version;
            let issue = new Issue("error", "exception", null, 'VALUESET_VERSION_CHECK', this.i18n.translate('VALUESET_VERSION_CHECK', params.FHTTPLanguages, [url, displayVersion, t.version]), 'version-error', 400);
            if (op) {
              op.addIssueIfNew(issue);
            } else {
              throw issue;
            }
          }
        }
      }
    }
  }

  makeVurl(resource) {
    let result = resource.vurl;
    if (!result && resource.url) {
      if (resource.version) {
        result =  resource.url+"|"+resource.version;
      } else {
        result =  resource.url;
      }
    }
    return result;
  }

  seeSourceVS(vs, url) {
    let s = url;
    if (vs) {
      if (vs.jsonObj) vs = vs.jsonObj;
      s = vs.name || vs.title || vs.id || vs.url;
    }
    if (!this.usedSources.find(u => u == s)) {
      this.usedSources.push(s);
    }
  }

  seeSourceProvider(cs, url) {
    let s = url;
    if (cs) {
      if (cs instanceof CodeSystem) {
        cs = cs.jsonObj;
        s = cs.name || cs.title || cs.id || cs.url;
      } else {
        s = cs.name() || cs.system();
      }
    }
    if (!this.usedSources.find(u => u == s)) {
      this.usedSources.push(s);
    }
  }

  /**
   * Issues for the code systems in systems (url or url|version, as x-unknown-system has them)
   * that weren't found because a server in the ecosystem that should have them couldn't be asked
   * (see OperationContext.noteEcosystemProblem)
   *
   * @param {string[]} systems
   * @param {string} severity
   * @returns {Issue[]}
   */
  ecosystemIssues(systems, severity) {
    const problems = this.opContext.ecosystemProblems();
    if (problems.length === 0 || systems.length === 0) {
      return [];
    }
    const urls = new Set(systems.filter(s => s).map(s => s.split('|')[0]));
    const result = [];
    for (const p of problems) {
      if (urls.has(p.vurl.split('|')[0])) {
        const m = this.i18n.translate('ECOSYSTEM_SERVER_UNAVAILABLE', this.opContext.HTTPLanguages, [p.vurl, p.why]);
        result.push(new Issue(severity, 'transient', null, 'ECOSYSTEM_SERVER_UNAVAILABLE', m, 'not-found'));
      }
    }
    return result;
  }

  /**
   * A supplement needs a canonical url of its own. One with the url of the code system it
   * supplements claims, with url|version, to be a version of that code system. Such supplements
   * are in published packages, so a request that carries one is not failed, but when the
   * operation looks up that code system it is told so (see sameUrlSupplementIssues). The
   * supplement is otherwise used as any other (and is not a version of the code system: listVersions)
   *
   * @param {string} url - the code system the operation is looking up
   */
  noteSupplementsWithCodeSystemUrl(url) {
    const { resources, log } = this.#scope();
    const found = sameUrlSupplementsIn(resources, url);
    if (log) {
      log.record('same-url-supplements', [url], found.join(','));
    }
    for (const vurl of found) {
      this.opContext.noteSameUrlSupplement(vurl);
    }
  }

  /**
   * The warnings for the supplements noted by noteSupplementsWithCodeSystemUrl
   * @returns {Issue[]}
   */
  sameUrlSupplementIssues() {
    const result = [];
    for (const vurl of (this.opContext && this.opContext.sameUrlSupplements) || []) {
      result.push(new Issue('warning', 'invalid', null, 'CODESYSTEM_CS_SUPP_SAME_URL',
        this.i18n.translate('CODESYSTEM_CS_SUPP_SAME_URL', this.opContext.HTTPLanguages, [vurl]), 'version-error'));
    }
    return result;
  }

  /**
   * The OperationOutcome an operation that failed answers with: the error, and the warnings
   * of sameUrlSupplementIssues (the failure may well be because of the supplement)
   * @param {Error} error
   * @returns {Object} OperationOutcome json
   */
  errorOutcome(error) {
    const oo = new OperationOutcome(outcomeFromError(error));
    for (const iss of this.sameUrlSupplementIssues()) {
      oo.addIssue(iss);
    }
    return oo.jsonObj;
  }

  presentVersionList(items) {
    // a code system with no version is listed as one (null): say so, rather than 'null'; and a
    // version that is known but can't be used (listVersions) says why
    const unusable = items.unusable || new Map();
    const list = items.map(v => (v === null || v === undefined || v === '') ? '(no version)'
      : unusable.has(v) ? this.i18n.translate('CODESYSTEM_VERSION_NOT_USABLE', this.opContext ? this.opContext.langs : null, [v, unusable.get(v)]) : v);
    if (list.length === 0) return '';
    if (list.length === 1) return list[0];
    if (list.length === 2) return `${list[0]} or ${list[1]}`;
    return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  }

  checkNoLockedDate(url, compose) {
    if (compose.lockedDate) {
      throw new Issue("error", "business-rule", null, null, `Cannot process ValueSet ${url} due to the presence of a lockedDate on the compose`, null, 422);
    }
    return true;
  }

  hasSupplement(cs, supplements) {
    for (let t of supplements) {
      if (t.vurl == cs.vurl) {
        return true;
      }
    }
    return false;
  }
}


/**
 * Choose the message id to use when reporting an unknown code, based on the
 * code system and whether a version is known. SNOMED CT gets its own message
 * because the edition is named in the message (see SCTVersion below)
 * @param {string} url - code system url
 * @param {string} version - code system version (may be null)
 * @returns {string} message id
 */
function Unknown_Code_in_VersionSCT(url, version) {
  if (url === 'http://snomed.info/sct') {
    return 'Unknown_Code_in_Version_SCT';
  } else if (version) {
    return 'Unknown_Code_in_Version';
  } else {
    return 'Unknown_Code_in';
  }
}

/**
 * Human readable name for the SNOMED CT edition in a SNOMED CT version URI.
 * Returns '' for anything that isn't a versioned SNOMED CT reference
 * @param {string} url - code system url
 * @param {string} ver - code system version
 * @returns {string} edition name, or ''
 */
function SCTVersion(url, ver) {
  if (url !== 'http://snomed.info/sct' || !ver) {
    return '';
  }
  const s = ver.split('/');
  return (s.length >= 5 && editionName(s[4])) || 'unknown';
}

module.exports = {
  TerminologyWorker,
  TerminologySetupError,
  CACHE_ID_HEADER,
  SPECIAL_CODE_SYSTEM_ROLE,
  Unknown_Code_in_VersionSCT,
  SCTVersion
};