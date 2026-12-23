const { chooseImplicitValueSetFactory } = require('./library/implicit-valuesets');
const { CodeSystem } = require("./library/codesystem");
const { assertNoActiveContent } = require('../library/fhir/narrative-check');
const {VersionUtilities} = require("../library/fhir/version-utilities");
const { FhirCodeSystemProvider} = require("./cs/cs-cs");
const { CodeSystemFactoryProvider } = require("./cs/cs-api");
const {OperationContext} = require("./operation-context");
const {TerminologyError} = require("./library/errors");
const {validateParameter, validateOptionalParameter, validateArrayParameter} = require("../library/utils/utilities");
const path = require("path");
const {PackageContentLoader} = require("../library/fhir/package-manager");
const {PackageValueSetProvider} = require("./vs/vs-package");
const ValueSet = require("./library/valueset");
const {PackageConceptMapProvider} = require("./cm/cm-package");
const { applyIdPrefix, CORE_PREFIX } = require("./library/resource-ids");
const { thoVersionsOf } = require("./library/tho-precedence");
const { VirtualCodeSystemProvider } = require("./cs/cs-virtual");

/**
 * How many codes resolveCodes() locates at once. Enough to keep a database-backed code
 * system busy without queueing a whole page's worth of queries at the same time.
 */
const RESOLVE_CODES_CONCURRENCY = 8;

/**
 * How long resolveCodes() goes before it lets other work run (a real turn of the event loop).
 * A code system held in memory (LOINC, CodeSystem resources) locates a code without any I/O,
 * so its awaits resolve at once, and the codes of a whole include - with ?_showAll=true, tens
 * of thousands of them - were located in one unbroken piece of compute: 4.4 s on tx.fhir.org
 * (2026-11-24). As the renderer's RENDER_YIELD_MS
 */
const RESOLVE_CODES_YIELD_MS = 25;

/**
 * fn over items, at most `limit` at a time, with the results in the order of the items.
 */
async function mapConcurrently(items, limit, fn) {
  // a real array: its length is its items', not a value someone sent
  if (!Array.isArray(items)) {
    throw new TypeError('mapConcurrently: items must be an array');
  }
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
}

/**
 * This class holds what information is in context
 *
 * It is prepared for each operation, and carries 4 sets of information:
 *
 * - The special code system classes supported natively by the system
 * - A list of all the code system resources in scope
 * - a list of value set providers that can provide value set instances
 * - a list of concept map providers that can provide concept map instances
 *
 */
/**
 * The provider's CodeSystem map (keys url and url|version), with an index of the CodeSystems it
 * holds by the url they supplement, so that loadSupplements() looks only at those instead of
 * every loaded CodeSystem on every code-system lookup.
 *
 * The index is part of the map, not a cache: set, delete and clear are the only ways to change a
 * Map, and each updates the index in the same call. Provider.addCodeSystem and deleteCodeSystem
 * are the only callers that change this map.
 *
 * supplementsOf(url) gives every value whose CodeSystem.isSupplementFor(url, version) can be
 * true, in the map's own order, and possibly some for which it is false; loadSupplements still
 * asks isSupplementFor of each. isSupplementFor is true only when `supplements` equals url or
 * starts with url + '|', and then the part of `supplements` before any '|' is the part of url
 * before any '|': that is the index key.
 */
class CodeSystemMap extends Map {
  constructor(entries) {
    super();
    this.supplementIndex = new Map(); // key used by supplementsOf -> Set of map keys
    this.indexedUnder = new Map();    // map key -> its key in supplementIndex
    this.idIndex = new Map();         // jsonObj.id -> Set of map keys
    this.idIndexedUnder = new Map();  // map key -> its id in idIndex
    this.urlIndex = new Map();        // the value's url -> Set of map keys
    this.urlIndexedUnder = new Map(); // map key -> its url in urlIndex
    this.position = new Map();        // map key -> insertion number, to keep the map's order
    this.nextPosition = 0;
    this.revision = 0;
    this._supplementsCache = new Map(); // indexKey -> cached sorted CodeSystem[]
    if (entries) {
      for (const [k, v] of entries) this.set(k, v);
    }
  }

  /** the index key for a url, or for a CodeSystem's supplements value: the part before any '|' */
  static indexKey(url) {
    const s = String(url);
    const bar = s.indexOf('|');
    return bar >= 0 ? s.substring(0, bar) : s;
  }

  set(k, v) {
    if (!super.has(k)) {
      this.position.set(k, this.nextPosition++); // a Map keeps a replaced key where it was
    }
    this.#unindex(k);
    super.set(k, v);
    this.revision++;
    this._supplementsCache.clear();
    const supplements = v && v.jsonObj ? v.jsonObj.supplements : null;
    if (supplements) {
      const u = CodeSystemMap.indexKey(supplements);
      let keys = this.supplementIndex.get(u);
      if (!keys) this.supplementIndex.set(u, keys = new Set());
      keys.add(k);
      this.indexedUnder.set(k, u);
    }
    const id = v && v.jsonObj ? v.jsonObj.id : null;
    if (id !== undefined && id !== null) {
      let idKeys = this.idIndex.get(id);
      if (!idKeys) this.idIndex.set(id, idKeys = new Set());
      idKeys.add(k);
      this.idIndexedUnder.set(k, id);
    }
    const url = v ? v.url : null;
    if (url !== undefined && url !== null) {
      let urlKeys = this.urlIndex.get(url);
      if (!urlKeys) this.urlIndex.set(url, urlKeys = new Set());
      urlKeys.add(k);
      this.urlIndexedUnder.set(k, url);
    }
    return this;
  }

  delete(k) {
    this.#unindex(k);
    this.position.delete(k);
    const deleted = super.delete(k);
    if (deleted) {
      this.revision++;
      this._supplementsCache.clear();
    }
    return deleted;
  }

  clear() {
    this.supplementIndex.clear();
    this.indexedUnder.clear();
    this.idIndex.clear();
    this.idIndexedUnder.clear();
    this.urlIndex.clear();
    this.urlIndexedUnder.clear();
    this.position.clear();
    this.revision++;
    this._supplementsCache.clear();
    super.clear();
  }

  // removes k from the index under the key it was indexed under when it was set
  #unindex(k) {
    const u = this.indexedUnder.get(k);
    if (u !== undefined) {
      this.indexedUnder.delete(k);
      const keys = this.supplementIndex.get(u);
      if (keys) {
        keys.delete(k);
        if (keys.size === 0) this.supplementIndex.delete(u);
      }
    }
    const id = this.idIndexedUnder.get(k);
    if (id !== undefined) {
      this.idIndexedUnder.delete(k);
      const idKeys = this.idIndex.get(id);
      if (idKeys) {
        idKeys.delete(k);
        if (idKeys.size === 0) this.idIndex.delete(id);
      }
    }
    const url = this.urlIndexedUnder.get(k);
    if (url !== undefined) {
      this.urlIndexedUnder.delete(k);
      const urlKeys = this.urlIndex.get(url);
      if (urlKeys) {
        urlKeys.delete(k);
        if (urlKeys.size === 0) this.urlIndex.delete(url);
      }
    }
  }

  /**
   * The values whose url is url (each version, and the entry for the url itself, which is one
   * of them again), in the order values() gives them: what a scan of values() for that url finds
   */
  ofUrl(url) {
    const keys = this.urlIndex.get(url);
    return keys ? [...keys].sort((a, b) => this.position.get(a) - this.position.get(b)).map(k => super.get(k)) : [];
  }

  /** O(1) lookup by jsonObj.id in map insertion order (matching values() scan) */
  getById(id) {
    const keys = this.idIndex.get(id);
    if (!keys || keys.size === 0) return undefined;
    let bestKey = null;
    let bestPos = Infinity;
    for (const k of keys) {
      const pos = this.position.get(k);
      if (pos < bestPos) {
        bestPos = pos;
        bestKey = k;
      }
    }
    return bestKey !== null ? super.get(bestKey) : undefined;
  }

  /** the values that may supplement url (any version), in the order values() gives them */
  supplementsOf(url) {
    const key = CodeSystemMap.indexKey(url);
    const cached = this._supplementsCache.get(key);
    if (cached !== undefined) return cached;
    const keys = this.supplementIndex.get(key);
    if (!keys) return [];
    const list = [...keys].sort((a, b) => this.position.get(a) - this.position.get(b)).map(k => super.get(k));
    this._supplementsCache.set(key, list);
    return list;
  }
}

class Provider {
  i18n;
  fhirVersion;
  context;

  /**
   * {Map<String, CodeSystemFactoryProvider>} A list of code system factories that contains all the preloaded native code systems
   */
  codeSystemFactories;

  /**
   * {Map<String, CodeSystem>} A list of preloaded FHIR code systems
   */
  codeSystems;

  /**
   * {List<AbstractCodeSystemProvider>} code system providers, for maintaing the code system list
   */
  codeSystemProviders

  /**
   * {List<AbstractValueSetProvider>} A list of value set providers that know how to provide value sets by request
   */
  valueSetProviders;
  /**
   * {List<AbstractConceptMapProvider>} A list of value set providers that know how to provide value sets by request
   */
  conceptMapProviders;

  packageSources;
  externalSources;

  baseUrl = null;
  path;
  /**
   * {EcosystemResolver|null} finds other servers for code systems that aren't held here (modules.tx.ecosystem)
   */
  ecosystem = null;
  cacheFolder = null;
  startTime = Date.now();
  startMemory = process.memoryUsage();
  lastTime = null;
  requestCount = 0;
  totalDownloaded = 0;

  /**
   * get a code system provider for a known code system
   *
   * @param {OperationContext} opContext - The code system resource
   * @param {String} system - The URL - might include a |version
   * @param {String} version - The version, if seperate from the system
   * @param {String[]} supplements - Applicable supplements
   * @returns {CodeSystemProvider} Provider instance
   */
  async getCodeSystemProvider(opContext, system, version, supplements) {
    validateParameter(opContext, "opContext", OperationContext);
    validateParameter(system, "system", String);
    validateArrayParameter(supplements, "supplements", CodeSystem);
    validateOptionalParameter(version, "version", String);

    if (system.includes("|")) {
      const url = system.substring(0, system.indexOf("|"));
      const v = system.substring(system.indexOf("|")+1);
      if (!version || v === version) {
        version = v;
      } else {
        throw new TerminologyError(`Version inconsistent in ${system}: ${v} vs ${version}`);
      }
      system = url;
    } else if (!version) {
      version = null;
    }
    const vurl = system+(version ? "|"+version : "");
    const vurlMM = VersionUtilities.isSemVer(version) ? system+"|"+VersionUtilities.getMajMin(version) : null;
    const factory = this.codeSystemFactory(system, version);
    if (factory != null) {
      return this.buildOnce(opContext, factory, supplements);
    }
    let cs = this.codeSystems.get(vurl);
    if (cs == null && vurlMM) {
      cs = this.codeSystems.get(vurlMM);
    }
    if (cs != null) {
      return this.createCodeSystemProvider(opContext, cs, supplements);
    }
    return await this.findInEcosystem(opContext, system, version, supplements);
  }

  /**
   * The factory held here for a code system and version (null: the default version), or null.
   * Only this server's own factories: not code system resources, nor the ecosystem.
   *
   * @param {string} system - the url, without a version
   * @param {string|null} version
   * @returns {Object|null}
   */
  codeSystemFactory(system, version) {
    const factory = this.codeSystemFactories.get(system + (version ? "|" + version : ""));
    if (factory == null && VersionUtilities.isSemVer(version)) {
      return this.codeSystemFactories.get(system + "|" + VersionUtilities.getMajMin(version)) || null;
    }
    return factory || null;
  }

  /**
   * A code system (and version) that isn't held here, provided by another server in the
   * ecosystem, if modules.tx.ecosystem.use is true, and the request didn't come from
   * another server doing the same thing (see EcosystemResolver)
   *
   * @returns {Promise<VirtualCodeSystemProvider|null>}
   */
  async findInEcosystem(opContext, system, version, supplements) {
    if (!this.ecosystem || opContext.ecosystemForwarded) {
      return null;
    }
    const servers = await this.ecosystem.findServers(system, version, this.fhirVersion, opContext);
    const vurl = system + (version ? '|' + version : '');
    if (servers == null) {
      const why = this.ecosystem.whyNoServers(system, version, this.fhirVersion);
      if (why) {
        // the registry couldn't be asked: not the same as no server having it
        opContext.noteEcosystemProblem(vurl, why);
      }
    }
    // a server has to have the content of the code system (complete or fragment, unless it's
    // authoritative for it: see EcosystemResolver.listVersions) - and the version: the one asked
    // for, or, for a version that is a url, the latest release of it (a SNOMED CT edition asked
    // for without a release date). A partial semver is not completed this way. A server that
    // doesn't is passed over for the next
    let problem = null;
    for (const s of servers || []) {
      const server = s.url;
      const versions = await this.ecosystem.listVersions(server, system, opContext, s.authoritative);
      if (versions == null) {
        const why = this.ecosystem.whyUnavailable(server, system, s.authoritative);
        if (why) {
          // it couldn't be asked: if nothing else answers for the code system, the operation
          // says so (see OperationContext.noteEcosystemProblem), not just that it isn't known
          opContext.log('Not using ' + server + ' for ' + system + ': ' + why);
          opContext.noteEcosystemProblem(vurl, why);
        } else {
          opContext.log('Not using ' + server + ' for ' + system + ': it doesn\'t have the content');
        }
        continue;
      }
      const codes = versions.map(v => v.code);
      let actual = version;
      if (!version) {
        // no version asked for: it's the server's default version - the only version it has, or
        // the one it says is the default
        const defaults = versions.length === 1 ? versions : versions.filter(v => v.isDefault);
        if (defaults.length !== 1) {
          problem = problem || `Unable to use ${server} for ${system}: it has more than one version, and doesn't say which is the default`;
          continue;
        }
        actual = defaults[0].code;
      } else if (!codes.includes(version)) {
        const matches = codes.filter(v => v.startsWith(version + '/')).sort();
        if (matches.length === 0) {
          continue;
        }
        actual = matches[matches.length - 1];
      }
      opContext.log('Using ' + server + ' for ' + system + (actual ? '|' + actual : ''));
      return new VirtualCodeSystemProvider(opContext, supplements, server, system, actual, this.ecosystem);
    }
    if (problem) {
      throw new TerminologyError(problem);
    }
    return null;
  }

  /**
   * factory.build(), once per operation, factory and set of supplements (see
   * OperationContext.buildProviderOnce). The caller registers the provider for closing.
   */
  buildOnce(opContext, factory, supplements) {
    // the factory is the code system and version; the supplements make a different provider
    const variant = !supplements || supplements.length === 0 ? ''
      : supplements.length === 1 ? (supplements[0].vurl || supplements[0].url)
      : supplements.map(cs => cs.vurl || cs.url).sort().join(' ');
    return opContext.buildProviderOnce(factory, variant, async () => {
      const provider = await factory.build(opContext, supplements);
      if (provider && typeof provider._validateSupplementCaseSensitivity === 'function') {
        try {
          provider._validateSupplementCaseSensitivity();
        } catch (e) {
          await provider.close?.();
          throw e;
        }
      }
      return provider;
    });
  }

  loadSupplements(url, version, statedSupplements) {
    let supplements = null;
    if (this._supplementFactories === undefined || this._supplementFactoriesSize !== this.codeSystemFactories.size) {
      const list = [];
      for (let csp of this.codeSystemFactories.values()) {
        if (csp.listSupplements !== CodeSystemFactoryProvider.prototype.listSupplements) {
          list.push(csp);
        }
      }
      this._supplementFactories = list;
      this._supplementFactoriesSize = this.codeSystemFactories.size;
    }
    for (let i = 0; i < this._supplementFactories.length; i++) {
      if (!supplements) {
        supplements = new Map();
      }
      this._supplementFactories[i].listSupplements(supplements, url, version, statedSupplements);
    }
    // the index gives the same candidates in the same order as values(), less the ones that
    // can't be supplements of url (see CodeSystemMap)
    const candidates = this.codeSystems instanceof CodeSystemMap ? this.codeSystems.supplementsOf(url) : this.codeSystems.values();
    for (let cs of candidates) {
      if (cs.isSupplementFor(url, version)) {
        if (cs.isGlobalSupplement() || this.isStatedSupplement(cs, statedSupplements)) {
          if (!supplements) {
            supplements = new Map();
          }
          supplements.set(cs.vurl, cs);
        }
      }
    }
    return supplements ? [...supplements.values()] : [];
  }

  isStatedSupplement(cs, statedSupplements) {
    if (statedSupplements == null) {
      return false;
    }
    for (let suppU of statedSupplements) {
      if (suppU === cs.url) {
        return true;
      }
      if (suppU.startsWith(cs.url+"|")) {
        let suppV = suppU.substring(suppU.indexOf('|') + 1);
        return VersionUtilities.versionMatchesByAlgorithm(suppV, cs.version, VersionUtilities.guessVersionAlgorithmFromVersion(cs.version));
      }
    }
    return false;
  }
  /**
   * Create a code system provider from a CodeSystem resource
   * @param {OperationContext} opContext - The code system resource
   * @param {CodeSystem} codeSystem - The code system resource
   * @param {CodeSystem[]} supplements - The code system resource
   * @returns {CodeSystemProvider} Provider instance
   */
  async createCodeSystemProvider(opContext, codeSystem, supplements) {
    validateParameter(opContext, "opContext", OperationContext);
    validateParameter(codeSystem, "codeSystem", CodeSystem);
    validateArrayParameter(supplements, "supplements", CodeSystem);
    const variant = !supplements || supplements.length === 0 ? ''
      : supplements.length === 1 ? (supplements[0].vurl || supplements[0].url)
      : supplements.map(cs => cs.vurl || cs.url).sort().join(' ');
    return opContext.buildProviderOnce(codeSystem, variant, async () => FhirCodeSystemProvider.create(opContext, codeSystem, supplements));
  }


  /**
   * Load the FHIR core package for this endpoint. Its resources are served in the 'core' id
   * space (CodeSystem/core-v3-MaritalStatus): the core packages for different FHIR versions
   * share ids, and so does other content (hl7.terminology), so no endpoint can serve them on
   * their own ids (see tx/library/resource-ids.js)
   *
   * @param {Object} [options]
   * @param {boolean} [options.readOnly] - a tx-worker (cluster.md): the package's value set and
   *   concept map caches are the master's, opened read-only (see Library.packageCachesReadOnly)
   * @returns {Promise<PackageContentLoader|undefined>} the loaded package (mode "npm")
   */
  async loadNpm(packageManager, cacheFolder,  details, isDefault, mode, options = {}) {
    // Parse packageId and version from details (e.g., "hl7.terminology.r4#6.0.2")
    let packageId = details;
    let version = null;
    if (details.includes('#')) {
      const parts = details.split('#');
      packageId = parts[0];
      version = parts[1];
    }
    const packagePath = await packageManager.fetch(packageId, version);
    if (mode === "fetch" || mode === "cs") {
      return;
    }
    const fullPackagePath = path.join(cacheFolder, packagePath);
    const contentLoader = new PackageContentLoader(fullPackagePath);
    await contentLoader.initialize();

    const resources = await contentLoader.getResourcesByType("CodeSystem");
    const added = [];
    let i = 0;
    // the index has the urls as they are in the package; the version is taken out of the url
    // when the code system is loaded (see normalizeVersionedCanonicals in package-manager.js)
    for (const resource of resources) {
      let cs;
      try {
        const json = await contentLoader.loadFile(resource, contentLoader.fhirVersion());
        // narrative is shown as-is in a page, so it must not carry script (see narrative-check.js)
        assertNoActiveContent(json);
        // R3 code systems are converted (codesystem-subsumes becomes a child property); the others
        // are read as they are
        cs = new CodeSystem(json, VersionUtilities.isR3Ver(contentLoader.fhirVersion()) ? contentLoader.fhirVersion() : undefined);
      } catch (e) {
        // one unacceptable resource (e.g. contained resources the server doesn't support)
        // must not stop the rest of the package loading
        require('../library/server/logger').getInstance().child({ module: 'tx' })
          .warn(`Package ${contentLoader.pid()}: skipping CodeSystem ${resource.id || resource.filename || ''}: ${e.message}`);
        continue;
      }
      cs.sourcePackage = contentLoader.pid();
      if (typeof resource.url === 'string' && resource.url.includes('|')) {
        cs.urlHadVersion = true; // see addCodeSystem
      }
      // these objects belong to this endpoint, so they can be given ids here
      i++;
      if (!cs.id) {
        cs.id = String(i);
      }
      applyIdPrefix(cs, CORE_PREFIX);
      this.addCodeSystem(cs);
      added.push(cs);
    }
    const vs = new PackageValueSetProvider(contentLoader, { readOnly: !!options.readOnly });
    await vs.initialize();
    vs.assignIds(CORE_PREFIX);
    this.valueSetProviders.push(vs);
    const cm = new PackageConceptMapProvider(contentLoader, { readOnly: !!options.readOnly });
    await cm.initialize();
    cm.assignIds(CORE_PREFIX);
    this.conceptMapProviders.push(cm);
    if (typeof options.onLoaded === 'function') {
      // (the library's modifier extension scan: library/modifier-scan.js)
      options.onLoaded(contentLoader, { codeSystems: added, valueSets: vs, conceptMaps: cm });
    }
    return contentLoader;
  }

  getCodeSystemById(opContext, id) {
    if (opContext) opContext.deadCheck('getCodeSystemById');
    if (this.codeSystems instanceof CodeSystemMap) {
      return this.codeSystems.getById(id);
    }
    // Search through codeSystems map for matching id (plain Map test fixtures)
    for (const cs of this.codeSystems.values()) {
      if (opContext) opContext.deadCheck('getCodeSystemById');
      if (cs.jsonObj.id === id) {
        return cs;
      }
    }
    return undefined;
  }

  getCodeSystemFactoryById(opContext, id) {
    // Search through codeSystems map for matching id
    for (const cs of this.codeSystemFactories.values()) {
      if (cs.id() == id) {
        return cs;
      }
    }
    return undefined;
  }

  async getValueSetById(opContext, id) {
    for (const vp of this.valueSetProviders) {
      if (opContext) opContext.deadCheck('getValueSetById');
      let vs = await vp.fetchValueSetById(id);
      if (vs) {
        return vs;
      }
    }
    return null;
  }

  async findValueSet(opContext, url, version, systemVersionFor = null) {
    for (const vp of this.valueSetProviders) {
      if (opContext) opContext.deadCheck('findValueSet');
      // the request goes along: a provider may share work between the lookups of one request
      let vs = await vp.fetchValueSet(url, version, opContext);
      if (vs) {
        return vs;
      }
    }
    let vs1 = await this.findKnownValueSet(url, version, systemVersionFor);
    return vs1;
  }

  async getConceptMapById(opContext, id) {
    for (const cmp of this.conceptMapProviders) {
      if (opContext) opContext.deadCheck('getConceptMapById');
      let cm = await cmp.fetchConceptMapById(id);
      if (cm) {
        return cm;
      }
    }
    return null;
  }

  async findConceptMap(opContext, url, version) {
    for (const cmp of this.conceptMapProviders) {
      if (opContext) opContext.deadCheck('findConceptMap');
      let cm = await cmp.fetchConceptMap(url, version);
      if (cm) {
        return cm;
      }
    }

    // Ask each code system version once: an implicit map can belong to one version
    // only (a SNOMED CT edition's maps are named by its edition URI). A version used only
    // when named (library `?`) answers only when the map's version is given
    let uris = new Set();
    for (let csp of this.codeSystemFactories.values()) {
      const key = csp.system() + '|' + csp.version();
      if (csp.namedOnly && !version) {
        continue;
      }
      if (!uris.has(key)) {
        uris.add(key);
        let cm = await csp.findImplicitConceptMap(url, version);
        if (cm) {
          return cm;
        }
      }
    }
  }

  listValueSetSourceCodes() {
    let result = [];
    for (let vsp of this.valueSetProviders) {
      result.push(vsp.sourcePackage());
    }
    result.sort((a, b) => {a.localeCompare(b)});
    return result;
  }

  /**
   * The versions of a code system the library has as a resource that can't be used for codes:
   * its content is example or not-present (see listCodeSystemVersions)
   * @param {string} url
   * @returns {Map<string, string>} version -> content
   */
  unusableCodeSystemVersions(url) {
    const result = new Map();
    for (const cs of this.codeSystemsWithUrl(url)) {
      if (cs.url == url && cs.version && ['example', 'not-present'].includes(cs.content)) {
        result.set(cs.version, cs.content);
      }
    }
    return result;
  }

  /**
   * The code systems in codeSystems that may have url as their url (from the CodeSystemMap's
   * index; every one, for the plain Maps of test fixtures): callers still check the url
   * @param {string} url
   * @returns {Iterable<CodeSystem>}
   */
  codeSystemsWithUrl(url) {
    return this.codeSystems instanceof CodeSystemMap ? this.codeSystems.ofUrl(url) : this.codeSystems.values();
  }

  async listCodeSystemVersions(url) {
    let result = new Set();
    for (let cs of this.codeSystemsWithUrl(url)) {
      if (cs.url == url && cs.version) {
        result.add(cs.version);
      }
    }
    for (let cp of this.codeSystemFactories.values()) {
      if (cp.system() == url) {
        result.add(cp.version());
      }
    }
    return result;
  }

  async findKnownValueSet(url, version, systemVersionFor = null) {
    // A code system with several versions loaded (SNOMED CT editions) says which form of
    // implicit value set url is: the generic form comes from the version the request asks
    // for (systemVersionFor, from system-version and the like) or else the default version
    // (the one registered under the bare system), the edition form from the latest version
    // of that edition, and the version form from that version alone - not from whichever
    // version happens to be asked first.
    const chosen = chooseImplicitValueSetFactory(this.codeSystemFactories.values(), system => this.codeSystemFactories.get(system), url, systemVersionFor);
    if (chosen) {
      const vs = await chosen.buildKnownValueSet(url, version);
      return vs != null ? new ValueSet(vs) : null;
    }
    // A version the request names for its system (system-version and the like) is asked first,
    // so the value set is that version's (an OMOP domain value set, say); a version used only
    // when named (library `?`) answers only when the value set's version or system-version names it
    const named = (csp) => systemVersionFor != null && systemVersionFor(csp.system()) === csp.version();
    const factories = [...new Set(this.codeSystemFactories.values())];
    for (let csp of [...factories.filter(named), ...factories.filter(csp => !named(csp))]) {
      if (csp.namedOnly && version !== csp.version() && !named(csp)) {
        continue;
      }
      let vs = await csp.buildKnownValueSet(url, version);
      if (vs != null) {
        return new ValueSet(vs);
      }
    }
    return null;
  }



  async findConceptMapForTranslation(opContext, conceptMaps, sourceSystem, sourceVersion, sourceScope, targetScope, targetSystem, sourceCode = null) {
    for (let cmp of this.conceptMapProviders) {
      await cmp.findConceptMapForTranslation(opContext, conceptMaps, sourceSystem, sourceScope, targetScope, targetSystem, sourceCode);
    }
    if (sourceSystem && targetSystem) {
      // Each code system is asked once - except the source system itself, where every
      // version (every SNOMED edition, say) is asked, since whether a map exists and what
      // it says can depend on which version the source coding is in. The factory decides
      // from sourceVersion whether it is the one being asked about.
      // The same goes for the target system: a map from another system into one SNOMED
      // edition (LOINC codes to the concepts that carry them, say) belongs to that edition.
      const bar = targetSystem.indexOf('|');
      const targetBase = bar < 0 ? targetSystem : targetSystem.substring(0, bar);
      let uris = new Set();
      let asked = new Set(); // a factory is registered under several keys (system, system|version...)
      // A source version that names a version without a date (a SNOMED CT edition URI, say)
      // matches every version of it the server holds; it means the one it resolves to, as it
      // does everywhere else - asking each would give the same translation once per release
      const chosen = sourceVersion ? this.codeSystemFactories.get(sourceSystem + '|' + sourceVersion) : null;
      // the same for a version given with the target system (targetSystem|version) - except
      // within one system when the source names a version: the source's version answers, and
      // says what it has in the target version (one SNOMED CT edition to another)
      const targetVersion = bar < 0 ? null : targetSystem.substring(bar + 1);
      const chosenTarget = targetVersion && !(chosen && targetBase === sourceSystem)
        ? this.codeSystemFactories.get(targetBase + '|' + targetVersion) : null;
      const baseFindImplicit = CodeSystemFactoryProvider.prototype.findImplicitConceptMaps;
      for (let csp of this.codeSystemFactories.values()) {
        if (asked.has(csp) || csp.findImplicitConceptMaps === baseFindImplicit) {
          continue;
        }
        if (chosen && csp !== chosen && csp.system() === sourceSystem) {
          continue;
        }
        if (chosenTarget && csp !== chosenTarget && csp.system() === targetBase) {
          continue;
        }
        // a version used only when named (library `?`): only when the source or target names it
        if (csp.namedOnly && csp !== chosen && csp !== chosenTarget) {
          continue;
        }
        if (csp.system() === sourceSystem || csp.system() === targetBase || !uris.has(csp.system())) {
          uris.add(csp.system());
          asked.add(csp);
          if (typeof csp.hasImplicitConceptMaps === 'function' && !csp.hasImplicitConceptMaps(sourceSystem, targetBase)) {
            continue;
          }
          await csp.findImplicitConceptMaps(conceptMaps, sourceSystem, sourceVersion, targetSystem, sourceCode);
        }
      }
    }
  }

  getFhirVersion() {
    switch (this.fhirVersion) {
      case 5: return "R5";
      case 4: return "R4";
      case 3: return "R3";
      default: return "R5";
    }
  }

  async listAllValueSets() {
    let result = [];
    for (let vsp of this.valueSetProviders) {
      result.push(... await vsp.listAllValueSets());
    }
    return result;

  }

  async resolveURL(opContext, system, version) {
    validateParameter(opContext, "opContext", OperationContext);
    validateParameter(system, "system", String);
    validateOptionalParameter(version, "version", String);

    if (system.includes("|")) {
      const url = system.substring(0, system.indexOf("|"));
      const v = system.substring(system.indexOf("|")+1);
      if (!version || v === version) {
        version = v;
      } else {
        throw new TerminologyError(`Version inconsistent in ${system}: ${v} vs ${version}`);
      }
      system = url;
    } else if (!version) {
      version = null;
    }
    const vurl = system+(version ? "|"+version : "");
    const vurlMM = VersionUtilities.isSemVer(version) ? system+"|"+VersionUtilities.getMajMin(version) : null;
    const factory = this.codeSystemFactory(system, version);
    if (factory != null) {
      let vdesc = version == null ? "" : factory.describeVersion(version);
      return {
        link: this.path+"/CodeSystem/x-"+factory.id(),
        description: factory.nameBase()+' '+vdesc
      };
    }
    let cs = this.codeSystems.get(vurl);
    if (cs == null && vurlMM) {
      cs = this.codeSystems.get(vurlMM);
    }
    if (cs != null) {
      return {
        link: this.path+"/CodeSystem/"+cs.id,
        description: (cs.title ? cs.title : cs.name)+(version ? " v"+version : "")
      };
    }

    let vs = await this.findValueSet(opContext, system, version);
    if (vs) {
      return {
        link: this.path+"/ValueSet/"+vs.id,
        description: (vs.title ? vs.title : vs.name)+(version ? " v"+version : vs.version ?  " v"+vs.version : "")
      };
    }
    let cm = await this.findConceptMap(opContext, system, version);
    if (cm) {
      return {
        link: this.path+"/ConceptMap/"+cm.id,
        description: (cm.title ? cm.title : cm.name)+(version ? " v"+version : "")
      };
    }
    return null;
  }

  async resolveCode(opContext, system, version, code) {
    validateParameter(code, "code", String);
    return (await this.resolveCodes(opContext, system, version, [code]))[0];
  }

  /**
   * resolveCode() for many codes of one code system: where each code lives (a link) and
   * its display, or null, in the order of the codes.
   *
   * The code system is found and its provider built once for all of them, and the codes
   * are located RESOLVE_CODES_CONCURRENCY at a time rather than one after another.
   *
   * @param {OperationContext} opContext
   * @param {string} system
   * @param {string|null} version
   * @param {string[]} codes
   * @returns {Promise<Array<{link: string, description: string}|null>>}
   */
  async resolveCodes(opContext, system, version, codes) {
    validateParameter(opContext, "opContext", OperationContext);
    validateParameter(system, "system", String);
    validateOptionalParameter(version, "version", String);
    validateArrayParameter(codes, "codes", String);
    if (codes.length === 0) {
      return [];
    }

    if (system.includes("|")) {
      const url = system.substring(0, system.indexOf("|"));
      const v = system.substring(system.indexOf("|")+1);
      if (!version || v === version) {
        version = v;
      } else {
        throw new TerminologyError(`Version inconsistent in ${system}: ${v} vs ${version}`);
      }
      system = url;
    } else if (!version) {
      version = null;
    }
    const vurl = system+(version ? "|"+version : "");
    const vurlMM = VersionUtilities.isSemVer(version) ? system+"|"+VersionUtilities.getMajMin(version) : null;
    let factory = this.codeSystemFactories.get(vurl);
    if (factory == null && vurlMM) {
      factory = this.codeSystemFactories.get(vurlMM);
    }
    // A code from a factory's code system is checked with locate(), and one that is there gets
    // a link: the code system page for an iteratable one (US states), the factory's own
    // codeLink() where it has one (the SNOMED browser, loinc.org, the ICD-11 browser...), and
    // $lookup on this server for the rest. A code that isn't there gets none - a link to a code
    // that doesn't exist is worse than no link. Checking costs a locate() a code, which a
    // database-backed code system keeps cheap, except where locate() goes to another server
    // (HGVS, OCL): those codes aren't checked, and get no link.
    const checksCodes = factory != null && !(factory.locateCallsOut && factory.locateCallsOut());
    const csp = checksCodes ? await this.resolveCodeProvider(opContext, factory) : null;
    let cs = this.codeSystems.get(vurl);
    if (cs == null && vurlMM) {
      cs = this.codeSystems.get(vurlMM);
    }

    // one pause for all the workers: each with its own setImmediate, they'd resume one after
    // another in the same turn, each computing another RESOLVE_CODES_YIELD_MS before the event
    // loop got round to anything else
    let lastYield = performance.now();
    let pause = null;
    const yieldIfDue = () => {
      if (!pause && performance.now() - lastYield >= RESOLVE_CODES_YIELD_MS) {
        pause = new Promise(resolve => setImmediate(resolve)).then(() => {
          pause = null;
          lastYield = performance.now();
        });
      }
      return pause;
    };
    return mapConcurrently(codes, RESOLVE_CODES_CONCURRENCY, async (code) => {
      const due = yieldIfDue();
      if (due) {
        await due;
      }
      if (csp) {
        const located = await csp.locate(code);
        const c = located ? located.context : null;
        if (c) {
          if (factory.iteratable()) {
            return {
              link: this.path + "/CodeSystem/x-" + factory.id(),
              description: await csp.display(c)
            }
          } else {
            return {
              link: factory.codeLink(c) || this.lookupLink(system, version, code),
              description: await csp.display(c)
            };
          }
        }
      }
      if (cs != null) {
        const c = cs.codeMap.get(code);
        if (c) {
          return {
            link: this.path + "/CodeSystem/" + cs.id + '#' + code,
            description: c.display
          };
        }
      }
      return null;
    });
  }

  /**
   * The provider resolveCode() uses for a code system factory in this operation: built
   * the first time it is asked for (see buildOnce), registered for closing when the
   * operation ends, and reused after that. A page asks resolveCode about every code it shows.
   *
   * @param {OperationContext} opContext
   * @param {CodeSystemFactoryProvider} factory
   * @returns {Promise<CodeSystemProvider|null>}
   */
  resolveCodeProvider(opContext, factory) {
    // the same provider getCodeSystemProvider() builds for this code system with no supplements
    return this.buildOnce(opContext, factory, []).then(p => {
      opContext.registerProvider(p);
      return p;
    });
  }

  /**
   * A checker for codes in one code system, so that a page can ask about many codes
   * without paying to build the code system each time.
   *
   * This is for deciding whether to offer a link. A property value that came back from
   * $lookup as a code is, by the definition of CodeSystem.property.type, a concept in the
   * same code system - but a provider can declare a property that way and then put
   * something else in it (ICD-11's classKind is chapter|block|window|category, none of
   * which is an ICD-11 concept), and a link to a code that is not there is worse than no
   * link. So the codes are checked, once each, against the code system itself.
   *
   * @param {OperationContext} opContext
   * @param {string} system
   * @param {string|null} version
   * @returns {Promise<function(string): Promise<string|null>>|null} a function returning
   *   the code's display (possibly empty) if it exists and null if it does not, or null
   *   when this server does not have that code system at all
   */
  async codeChecker(opContext, system, version) {
    validateParameter(opContext, "opContext", OperationContext);
    if (!system) {
      return null;
    }
    if (system.includes("|")) {
      version = version || system.substring(system.indexOf("|") + 1);
      system = system.substring(0, system.indexOf("|"));
    }
    const vurl = system + (version ? "|" + version : "");
    const vurlMM = VersionUtilities.isSemVer(version) ? system + "|" + VersionUtilities.getMajMin(version) : null;

    let factory = this.codeSystemFactories.get(vurl);
    if (factory == null && vurlMM) {
      factory = this.codeSystemFactories.get(vurlMM);
    }
    if (factory != null) {
      const csp = await factory.build(opContext, []);
      if (csp) {
        opContext.registerProvider(csp);
        return async (code) => {
          const located = await csp.locate(code);
          return located && located.context ? (await csp.display(located.context)) || '' : null;
        };
      }
    }

    let cs = this.codeSystems.get(vurl);
    if (cs == null && vurlMM) {
      cs = this.codeSystems.get(vurlMM);
    }
    if (cs != null) {
      return async (code) => {
        const c = cs.codeMap.get(code);
        return c ? (c.display || '') : null;
      };
    }
    return null;
  }

  /**
   * A link to $lookup for a code on this server.
   *
   * resolveCode() answers "where does this code live" - a code system page, or the
   * publisher's own browser - which is the right answer in prose. In an expansion the
   * question is different: the reader has a list of codes in front of them and wants to
   * know what one of them actually is, which is what $lookup answers, here, in the
   * version the expansion used.
   *
   * @param {string} system
   * @param {string|null} version - may also be carried on system as system|version
   * @param {string} code
   * @returns {string|null} the URL, or null if there is not enough to build one
   */
  lookupLink(system, version, code) {
    if (!system || !code) {
      return null;
    }
    if (system.includes("|")) {
      version = version || system.substring(system.indexOf("|") + 1);
      system = system.substring(0, system.indexOf("|"));
    }
    return this.path + "/CodeSystem/$lookup?system=" + encodeURIComponent(system)
      + (version ? "&version=" + encodeURIComponent(version) : "")
      + "&code=" + encodeURIComponent(code);
  }

  async hasCsVersion(system, version) {
    for (let cs of this.codeSystemsWithUrl(system)) {
      if (cs.url == system && cs.version == version) {
        return true;
      }
    }
    for (let cp of this.codeSystemFactories.values()) {
      if (cp.system() == system && cp.version() == version) {
        return true;
      }
    }
    return false;
  }

  async updateCodeSystemList() {
    for (let csp of this.codeSystemProviders) {
      let changes = await csp.getCodeSystemChanges(this.fhirVersion, this.context);
      if (changes) {
        for (let cs of changes.added || []) {
          this.addCodeSystem(cs);
        }
        for (let cs of changes.changed || []) {
          this.addCodeSystem(cs);
        }
        for (let cs of changes.deleted || []) {
          this.deleteCodeSystem(cs);
        }
      }
    }
  }

  /**
   * True if the source package id (e.g. "hl7.terminology.r4#6.0.2") is a
   * terminology.hl7.org (THO/UTG) package.
   */
  static #isTHOPackage(pid) {
    return pid != null && pid.startsWith("hl7.terminology");
  }

  /**
   * Does this server support the code system itself with a provider of its own (cs-loinc,
   * cs-snomed...: not an ordinary CodeSystem resource)? (A client sends such a code system as a
   * tx-resource only with a role: see TerminologyWorker.refuseSpecialCodeSystem.
   * modules.tx.specialCodeSystems adds others. CodeSystem resources, fhir.tx.support's included,
   * aren't special unless listed there: other packages have copies of some of them, with other
   * versions - US Core 3.1.1 has CDC race and ethnicity as 3.1.1 - and clients send those.)
   * @param {string} url - with or without |version
   * @returns {string|null} why: 'provider', or null if it isn't
   */
  specialCodeSystem(url) {
    const u = String(url || '').split('|')[0];
    if (!u) {
      return null;
    }
    if (this.codeSystemFactories && this.codeSystemFactories.has(u)) {
      return 'provider';
    }
    // a code system held only in versions used when named (library `?`) has no default entry
    return this.namedOnlySystems().has(u) ? 'provider' : null;
  }

  /**
   * The systems of the versions used only when named (library `?`): worked out again only when the
   * factories change (this is asked for every code system a request sends)
   * @returns {Set<string>}
   */
  namedOnlySystems() {
    const factories = this.codeSystemFactories;
    if (!factories) {
      return new Set();
    }
    if (this._namedOnlySystems === undefined || this._namedOnlySystemsSize !== factories.size) {
      const systems = new Set();
      for (const csp of factories.values()) {
        if (csp.namedOnly) {
          systems.add(csp.system());
        }
      }
      this._namedOnlySystems = systems;
      this._namedOnlySystemsSize = factories.size;
    }
    return this._namedOnlySystems;
  }

  /**
   * Add a code system to the ones this endpoint knows, by url and by url|version.
   *
   * THO precedence, as in CanonicalResourceManager.see() in the Java core: content that
   * moved from the FHIR core packages to terminology.hl7.org has been QA'd there since, and
   * its versions went backwards (coverage-selfpay is 4.0.1 in hl7.fhir.r4.core but 1.0.1 in
   * hl7.terminology), so version precedence can't decide between them. Instead, a code system
   * from an hl7.terminology package is always the default for its url - what a reference with
   * no version gets - whatever versions the FHIR core packages have.
   *
   * The core versions stay available by url|version, where THO doesn't provide that version
   * itself: a reference that names its version (url|5.0.0) means the core one, and there's
   * nothing else it can mean. They are never the default while THO provides the url (see also
   * deleteCodeSystem).
   */
  addCodeSystem(cs) {
    // one that takes precedence (a rest: source's, tx/rest/rest-source.js) is the default for
    // its url, and its url|version, whatever else provides them; the others only fill gaps
    const current = this.codeSystems.get(cs.url);
    if (cs.versionPrecedence && !cs.takesPrecedence) {
      // one that takes precedence for its version only (the mappings module's,
      // tx/mappings/mappings-source.js) wins its url|version (unless one that takes precedence
      // has it), but is the default for its url only where nothing else provides the url: the
      // mappings module may hold old versions (hl7.fhir.r4.core's on an R5 endpoint, an old
      // hl7.terminology) that must not change what a reference with no version gets
      if (!current || (current.versionPrecedence && !current.takesPrecedence && (current.vurl === cs.vurl || cs.isMoreRecent(current)))) {
        this.codeSystems.set(cs.url, cs);
      }
      if (cs.version) {
        Provider.#takeVersion(this, cs, this.codeSystems.get(cs.vurl));
      }
      return;
    }
    if (cs.takesPrecedence || (current && current.takesPrecedence)) {
      if (cs.takesPrecedence && (!current || !current.takesPrecedence || current.vurl === cs.vurl || cs.isMoreRecent(current))) {
        this.codeSystems.set(cs.url, cs);
      }
      if (cs.version) {
        const v = this.codeSystems.get(cs.vurl);
        if (cs.takesPrecedence) {
          Provider.#takeVersion(this, cs, v);
        } else if (!v) {
          this.codeSystems.set(cs.vurl, cs);
        } else if (Provider.#versionOnly(v)) {
          Provider.#shadow(this, cs);
        }
      }
      return;
    }
    if (Provider.#versionOnly(current)) {
      // the default only while nothing else provided the url: this one does
      this.codeSystems.delete(cs.url);
    }
    if (Provider.#isTHOPackage(cs.sourcePackage)) {
      // THO's code system takes over the default from a core one; the core versions stay
      const t = this.codeSystems.get(cs.url);
      if (t && t.url === cs.url && VersionUtilities.isCorePackage(t.sourcePackage)) {
        this.codeSystems.delete(cs.url);
      }
    }
    const existing = this.codeSystems.get(cs.url);
    // a core-package resource never displaces a THO one as the default
    const yieldsToTHO = existing && Provider.#isTHOPackage(existing.sourcePackage)
      && VersionUtilities.isCorePackage(cs.sourcePackage);
    if (!existing || (!yieldsToTHO && cs.isMoreRecent(existing))) {
      this.codeSystems.set(cs.url, cs);
    }
    if (cs.version) {
      // where one that takes precedence for its version has that version, this one is kept
      // aside (shadowed), and is back if that one goes
      const held = this.codeSystems.get(cs.vurl);
      const aside = Provider.#versionOnly(held);
      // a versioned entry only yields to THO when THO itself provides that exact version
      const vExisting = aside ? Provider.#shadowed(this).get(cs.vurl) : held;
      const vYieldsToTHO = vExisting && Provider.#isTHOPackage(vExisting.sourcePackage)
        && VersionUtilities.isCorePackage(cs.sourcePackage);
      if (!vYieldsToTHO) {
        if (aside) {
          Provider.#shadowed(this).set(cs.vurl, cs);
        } else {
          this.codeSystems.set(cs.vurl, cs);
        }
      }
    }
  }

  /** takes precedence for its url|version only (see addCodeSystem) */
  static #versionOnly(cs) {
    return !!(cs && cs.versionPrecedence && !cs.takesPrecedence);
  }

  /**
   * The code systems an url|version entry was taken from by one that takes precedence (as
   * addCodeSystem would have it if that one weren't there): back when that one is deleted.
   * Map(vurl -> cs). (A property and static methods, not private members: tests make providers
   * with Object.create)
   */
  static #shadowed(p) {
    if (!p.shadowedCodeSystems) {
      p.shadowedCodeSystems = new Map();
    }
    return p.shadowedCodeSystems;
  }

  /** keep cs aside for its url|version, unless something is there already */
  static #shadow(p, cs) {
    if (!Provider.#shadowed(p).has(cs.vurl)) {
      Provider.#shadowed(p).set(cs.vurl, cs);
    }
  }

  /** cs, which takes precedence, takes its url|version from v (what has it now, if anything) */
  static #takeVersion(p, cs, v) {
    if (v && v.takesPrecedence && !cs.takesPrecedence) {
      // one that takes precedence for its version yields to one that takes precedence: kept aside,
      // in place of any it updates, to be back when that one goes (#546)
      Provider.#shadowedVersionOnly(p).set(cs.vurl, cs);
      return;
    }
    if (v && v !== cs && !v.takesPrecedence && !v.versionPrecedence) {
      Provider.#shadowed(p).set(cs.vurl, v);
    } else if (v && v !== cs && cs.takesPrecedence && Provider.#versionOnly(v)) {
      // a mappings module version under a rest endpoint's: back when that goes. (Kept apart
      // from the shadowed entries: one may be there already, kept aside by v itself)
      Provider.#shadowedVersionOnly(p).set(cs.vurl, v);
    }
    p.codeSystems.set(cs.vurl, cs);
  }

  /**
   * The code systems that take precedence for their version only (the mappings module's) that one
   * that takes precedence took their url|version from: Map(vurl -> cs), back when that one goes
   */
  static #shadowedVersionOnly(p) {
    if (!p.shadowedVersionOnlyCodeSystems) {
      p.shadowedVersionOnlyCodeSystems = new Map();
    }
    return p.shadowedVersionOnlyCodeSystems;
  }

  /**
   * THO precedence for value sets and concept maps, as for code systems (see addCodeSystem):
   * once the library's providers have been added after this endpoint's core package, the core
   * package's value sets and concept maps whose urls an hl7.terminology package also provides
   * are only available to a reference that names their version (and THO doesn't provide that
   * version itself). They are never what a reference with no version gets, and they aren't
   * read by id, found by search, or used for translation unless asked for.
   */
  async applyTHOPrecedence() {
    // THO's side is asked the way any reference asks it - fetchValueSet / fetchConceptMap of each
    // url the core package provides - so it doesn't matter how a THO provider keeps its resources
    const thoValueSetProviders = this.valueSetProviders.filter(vp => Provider.#isTHOPackage(vp.sourcePackage()));
    const thoConceptMapProviders = this.conceptMapProviders.filter(cmp => Provider.#isTHOPackage(cmp.sourcePackage()));
    for (const vp of this.valueSetProviders) {
      if (vp instanceof PackageValueSetProvider && VersionUtilities.isCorePackage(vp.sourcePackage())) {
        vp.keepPinnedOnly(await thoVersionsOf(vp.valueSetMap.values(), thoValueSetProviders, (p, url, version) => p.fetchValueSet(url, version)));
      }
    }
    for (const cmp of this.conceptMapProviders) {
      if (cmp instanceof PackageConceptMapProvider && VersionUtilities.isCorePackage(cmp.sourcePackage())) {
        cmp.keepPinnedOnly(await thoVersionsOf(cmp.conceptMapMap.values(), thoConceptMapProviders, (p, url, version) => p.fetchConceptMap(url, version)));
      }
    }
  }

  deleteCodeSystem(cs) {
    const shadowed = this.shadowedCodeSystems;
    const versionOnlyAside = this.shadowedVersionOnlyCodeSystems;
    if (versionOnlyAside && versionOnlyAside.get(cs.vurl) === cs) {
      // a mappings module version under a rest endpoint's (see #takeVersion): that one stays
      versionOnlyAside.delete(cs.vurl);
    } else if (versionOnlyAside && versionOnlyAside.has(cs.vurl) && this.codeSystems.get(cs.vurl) === cs) {
      // the rest endpoint's goes: the mappings module version it was over is back
      this.codeSystems.set(cs.vurl, versionOnlyAside.get(cs.vurl));
      versionOnlyAside.delete(cs.vurl);
    } else if (shadowed && shadowed.get(cs.vurl) === cs) {
      // one kept aside for its version (see addCodeSystem): the one that has the version stays
      shadowed.delete(cs.vurl);
    } else if (Provider.#versionOnly(this.codeSystems.get(cs.vurl)) && !cs.versionPrecedence) {
      // not the one that has the version (that one takes precedence for it): nothing to do there
    } else {
      // what it took the url|version from (see addCodeSystem) is back
      const back = shadowed && shadowed.get(cs.vurl);
      if (back) {
        shadowed.delete(cs.vurl);
        this.codeSystems.set(cs.vurl, back);
      } else {
        this.codeSystems.delete(cs.vurl);
      }
    }
    const atUrl = this.codeSystems.get(cs.url);
    if (atUrl && atUrl !== cs && atUrl.vurl !== cs.vurl) {
      // another version is the default: it stays (one with no version has only that entry: #546)
      return;
    }
    this.codeSystems.delete(cs.url);
    // If other versions of the SAME url survive, re-point the unversioned [url]
    // entry at the most-recent surviving version. Otherwise leave it deleted.
    // THO precedence (see addCodeSystem): while a THO version survives, a core one
    // can't become the default, however recent its (reset) version looks
    const survivors = [...new Set(this.codeSystems.values())].filter(t => t.url === cs.url && t !== cs);
    for (const aside of [shadowed, versionOnlyAside]) {
      if (!aside) {
        continue;
      }
      // (one kept aside for its version is still there to be the default)
      for (const t of aside.values()) {
        if (t.url === cs.url && !survivors.includes(t)) {
          survivors.push(t);
        }
      }
    }
    // (one that takes precedence first: see addCodeSystem; one that takes precedence for its
    // version only, last)
    const first = survivors.filter(t => t.takesPrecedence);
    const tho = survivors.filter(t => Provider.#isTHOPackage(t.sourcePackage));
    const others = survivors.filter(t => !Provider.#versionOnly(t));
    let existing = null;
    for (let t of (first.length > 0 ? first : tho.length > 0 ? tho : others.length > 0 ? others : survivors)) {
      if (!existing || t.isMoreRecent(existing)) {
        existing = t;
      }
    }
    if (existing) {
      this.codeSystems.set(existing.url, existing);
    }
  }

}

module.exports = { CodeSystemMap, Provider };
