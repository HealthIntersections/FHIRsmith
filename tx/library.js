const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const yaml = require('yaml'); // npm install yaml
const { PackageManager, PackageContentLoader } = require('../library/fhir/package-manager');
const { FolderContentLoader, FileContentLoader } = require('../library/fhir/folder-content-loader');
const { CodeSystem } = require("./library/codesystem");
const { assertNoActiveContent } = require('../library/fhir/narrative-check');
const {CountryCodeFactoryProvider} = require("./cs/cs-country");
const {Iso4217FactoryProvider} = require("./cs/cs-currency");
const {AreaCodeFactoryProvider} = require("./cs/cs-areacode");
const {MimeTypeServicesFactory} = require("./cs/cs-mimetypes");
const {USStateFactoryProvider} = require("./cs/cs-usstates");
const {HGVSServicesFactory} = require("./cs/cs-hgvs");
const {UcumCodeSystemFactory} = require("./cs/cs-ucum");
const {UcumService} = require("./library/ucum-service");
const {readFileSync} = require("fs");
const https = require('https');
const http = require('http');
const { pipeline } = require('stream');
const {NdcServicesFactory} = require("./cs/cs-ndc");
const {UniiServicesFactory} = require("./cs/cs-unii");
const {ICD11ServicesFactory} = require("./cs/cs-icd11");
const {PackageValueSetProvider} = require("./vs/vs-package");
const {PackageConceptMapProvider} = require("./cm/cm-package");
const {IETFLanguageCodeFactory} = require("./cs/cs-lang");
const {LanguageDefinitions} = require("../library/i18n/languages");
const {VersionUtilities} = require("../library/fhir/version-utilities");
const {ListCodeSystemProvider} = require("./cs/cs-provider-list");
const { Provider, CodeSystemMap } = require("./provider");
const {I18nSupport} = require("../library/i18n/i18nsupport");
const folders = require('../library/server/folder-setup');
const {VSACValueSetProvider} = require("./vs/vs-vsac");
const { OCLCodeSystemProvider, OCLSourceCodeSystemFactory } = require('./ocl/cs-ocl');
const { OCLValueSetProvider } = require('./ocl/vs-ocl');
const { OCLConceptMapProvider } = require('./ocl/cm-ocl');
const {UriServicesFactory} = require("./cs/cs-uri");
const {debugLog} = require("./operation-context");
const { checkIdPrefix } = require("./library/resource-ids");

// folder:/file: sources keep their SQLite caches in <terminology-cache>/folder-source-<hash>
const LOCAL_SOURCE_CACHE_PREFIX = 'folder-source-';
// how long an unused folder-source-* cache is kept, in case another Library is using it
const LOCAL_SOURCE_CACHE_MAX_AGE = 24 * 60 * 60 * 1000;
// where packages come from when modules.tx.packageServers isn't set
const DEFAULT_PACKAGE_SERVERS = ['https://packages2.fhir.org/packages'];
// an unused .db or .cache file or package folder changed more recently than this isn't pruned
// (see pruneUnusedCaches)
const PRUNE_MIN_AGE = 24 * 60 * 60 * 1000;

/**
 * The bytes in the files under a folder
 * @param {string} dir
 * @returns {Promise<number>}
 */
async function folderSize(dir) {
  let total = 0;
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      total += await folderSize(p);
    } else if (entry.isFile()) {
      total += (await fs.stat(p)).size;
    }
  }
  return total;
}

/**
 * This class holds all the loaded content ready for processing
 *
 * At the start of every service call, this is turned into a
 * provider structure that holds what's actually in context,
 * based on the stated FHIR version, and the other (optional) context information
 *
 */
// the code system each sqlite-v2 source type's file must hold (loadSqliteV2); `sqlite-v2`: any,
// the one the file names
const memoryGuard = require('../library/monitor/memory-guard');
const { SQLITE_V2_SYSTEMS, SQLITE_V2_ALIASES, classicFileHint, isNotV2FileError, parseSourceType } = require('./library/terminology-file-sources');
const { ModifierScan } = require('./library/modifier-scan');

// beside a terminology file in the cache folder while it is being downloaded (getOrDownloadFile)
const DOWNLOADING = '.downloading';

class Library {
  /**
   * {Map<String, CodeSystemFactoryProvider>} A list of code system factories that contains all the preloaded native code systems
   */
  codeSystemFactories;

  /**
   * {Lisr<AbstractCodeSystemProvider>} A list of preloaded FHIR code systems
   */
  codeSystemProviders;

  /**
   * {List<AbstractValueSetProvider>} A list of value set providers that know how to provide value sets by request
   */
  valueSetProviders;

  /**
   * {List<AbstractConceptMapProvider>} A list of value set providers that know how to provide value sets by request
   */
  conceptMapProviders;

  packageSources = [];
  externalSources = [];

  /**
   * {Map<Object, string>} the id prefix the library YAML gives for the source a provider was
   * loaded from (npm:hl7.terminology=tho), by provider
   */
  #sourcePrefixes = new Map();

  /**
   * {Set<string>} every id prefix the library YAML gives - autonumbered prefixes skip them
   */
  #givenPrefixes = new Set();

  /**
   * {Map<string, Object<string, string>>} the library YAML's defaultVersions: by a source's id
   * prefix, the version its value sets mean by a code system they name without one
   */
  #defaultVersions = new Map();

  /**
   * {boolean} the source being loaded is marked `?` (#parseSource): the code system versions it
   * registers are used only when a request names their version
   */
  #loadingNamedOnly = false;

  /**
   * {number} the code system versions registered so far - processSource checks that a `?` source
   * registered some
   */
  #registered = 0;

  /**
   * {Set<string>} the folder-source-* cache folders this load used - the rest are pruned
   * once they're stale (see #pruneLocalSourceCaches)
   */
  #localSourceCaches = new Set();

  /**
   * {Set<string>} the names of the files in the cache folder that this load used (see
   * getOrDownloadFile) - with pruneTerminologyCache, the other .db and .cache files there are
   * deleted once the library has loaded (see pruneTerminologyCache)
   */
  #usedCacheFiles = new Set();

  /**
   * {boolean} once the library and the endpoints' core packages are loaded, delete the .db and
   * .cache files and the package folders in the cache folder that weren't used (the tx module's
   * pruneTerminologyCache setting; see pruneUnusedCaches). Off by default: the cache folder is
   * shared by everything that runs from the same data directory - a development server and the
   * tests, say - and what one doesn't use, another may
   */
  pruneTerminologyCacheFiles = false;

  baseUrl = null;
  cacheFolder = null;
  startTime = Date.now();
  startMemory = process.memoryUsage();
  lastTime = null;
  totalDownloaded = 0;
  vsacCfg = undefined;

  /**
   * {Object[]} modules.rest.endpoints (set by tx.js): a rest endpoint whose txServer (in its
   * initialSettings) is a tx endpoint's path is published by that tx endpoint (restSetsFor);
   * restDatabasesDir: where their relative SQLite files are; restDatabases: open databases to
   * use instead, by rest endpoint path (tests)
   */
  restEndpoints = [];
  restDatabasesDir = null;
  restDatabases = null;
  /**
   * {Object|null} modules.mappings (set by tx.js, when the module is enabled): the tx endpoint
   * that is its txServer publishes the code systems it loaded (mappingsSetFor);
   * mappingsDatabase: an open database to use instead (tests)
   */
  mappingsConfig = null;
  mappingsDatabase = null;
  mappingsProviderSet = null;
  /**
   * {string|null} with several processes on one data directory (cluster.md), a name every
   * process in the cluster shares (the master's role): the folder-source-* caches are the
   * master's, named folder-source-<tag>-<hash>. The master builds each in a temporary sibling
   * and renames it into place, so a worker never sees one half built; a worker
   * (packageCachesReadOnly) only reads them, waiting for the master as for package caches,
   * and never prunes
   */
  localSourceTag = null;

  /**
   * {boolean} a tx-worker (cluster.md): the package value set and concept map caches are the
   * master's. This process opens them read-only, waits for the master to have finished one,
   * and never builds, rebuilds or migrates one
   */
  packageCachesReadOnly = false;

  /**
   * {boolean} a tx-worker (cluster.md): the cached IANA media types registry is the master's.
   * This process reads it and never downloads or writes it
   */
  mimeTypesReadOnly = false;

  /**
   * {boolean} a tx-worker (cluster.md): the NDC and UNII databases are the master's,
   * which sets them up before the workers start. This process opens them read-only
   */
  terminologyDatabasesReadOnly = false;

  /**
   * {string|null} 'leader', 'follower', or null (no cluster): how the OCL providers behave.
   * Set by tx.js after construction, analogous to the VSAC provider's config.cluster
   */
  oclCluster = null;

  /**
   * {SyndicationStore|null} where the content this library loads is recorded for the
   * syndication feed, when the server has one (see tx/syndication)
   */
  syndication = null;

  /**
   * Register a code system version under its system (when it is the default: the first listed,
   * or the one marked `!`), its system|version and its partial version (a SNOMED CT edition, a
   * semver major.minor).
   *
   * A version from a source marked `?` (namedOnly) is used only when a request names it: it is
   * never registered under the bare system, so a request without a version never reaches it,
   * and it doesn't take a partial version from a version that isn't named-only. The factory is
   * marked (factory.namedOnly) for the places that walk every version (Provider: implicit maps
   * and implicit value sets)
   */
  registerProvider(source, factory, isDefault = false) {
    const namedOnly = this.#loadingNamedOnly;
    this.#logSystem(factory.system(), factory.version(), namedOnly ? source + ' (only when named)' : source);
    this.#registered++;
    if (namedOnly) {
      factory.namedOnly = true;
    } else if (isDefault || !this.codeSystemFactories.has(factory.system())) {
      this.codeSystemFactories.set(factory.system(), factory);
    }
    const ver = factory.version() ?? "";
    this.codeSystemFactories.set(factory.system()+"|"+ver, factory);
    const verMin = factory.getPartialVersion();
    if (verMin) {
      const key = factory.system() + "|" + verMin;
      const previous = this.codeSystemFactories.get(key);
      if (namedOnly && previous && !previous.namedOnly) {
        return;
      }
      if (!(previous && previous.namedOnly)) {
        this.#warnIfOlder(key, previous, factory);
      }
      this.codeSystemFactories.set(key, factory);
    }
  }

  /**
   * The library's order decides which release a partial version (a SNOMED CT edition without
   * its release, a semver major.minor) means: the one loaded last. That is deliberate - it's how
   * the library file controls version resolution - but when the one loaded last is older than one
   * loaded before it, it may not be what was meant, so say so
   */
  #warnIfOlder(key, previous, factory) {
    if (!previous || previous === factory) {
      return;
    }
    const was = previous.version();
    const now = factory.version();
    if (was && now && was !== now && VersionUtilities.compareVersionsGeneral(was, now) > 0) {
      const msg = `Library order: ${key} now means ${now}, though ${was}, which is newer, was loaded before it. ` +
        `A request for ${key} gets the older one: if that isn't what was meant, list ${was} after ${now} in the library`;
      if (this.log) {
        this.log.warn(msg);
      } else {
        console.warn(msg);
      }
    }
  }

  /**
   * @param {string} configFile - the library yml
   * @param {object} vsacCfg
   * @param {object} log
   * @param {object} stats
   * @param {object} [packageCfg] - where npm: sources and the endpoints' core packages come from:
   *   {servers} - the tx module's "packageServers", in order (default packages2.fhir.org); and
   *   {timeout} - its "packageServerTimeout", in seconds (default: no limit)
   */
  constructor(configFile, vsacCfg, log, stats, packageCfg = {}) {
    this.configFile = configFile;
    this.vsacCfg = vsacCfg;
    this.log = log;
    this.stats = stats;

    // Only synchronous initialization here
    this.codeSystemFactories = new Map();
    this.codeSystemProviders = [];
    this.sctSemanticTags = []; // {version, tags} for each SNOMED CT file loaded
    this.valueSetProviders = [];
    this.conceptMapProviders = [];
    this.oclProviderSets = new Map();
    // rest endpoints' terminology (restSetsFor), by rest endpoint path
    this.restProviderSets = new Map();
    this.oclConfig = {};
    this.ignored = new Set();
    // the packages' resources, checked for modifier extensions in the background once everything
    // is loaded (modifier-scan.js; started by the tx module)
    this.modifierScan = new ModifierScan({ log });

    // Create package manager for FHIR packages
    this.cacheFolder = folders.subDir('terminology-cache');  // <-- CHANGE
    this.packageManager = new PackageManager(Library.packageServersFrom(packageCfg.servers), this.cacheFolder,
      { lookupTimeoutMs: Library.packageServerTimeoutFrom(packageCfg.timeout) });
  }

  /**
   * The tx module's packageServerTimeout, in ms
   * @param {number|undefined} timeout - seconds
   * @returns {number|undefined} undefined: no limit
   */
  static packageServerTimeoutFrom(timeout) {
    if (timeout === undefined || timeout === null) {
      return undefined;
    }
    if (typeof timeout !== 'number' || !(timeout > 0)) {
      throw new Error(`modules.tx.packageServerTimeout must be a number of seconds above 0, not '${timeout}'`);
    }
    return timeout * 1000;
  }

  /**
   * The package servers to use: the tx module's packageServers, or packages2.fhir.org if it
   * isn't set
   * @param {string[]|undefined} packageServers
   * @returns {string[]}
   */
  static packageServersFrom(packageServers) {
    if (packageServers === undefined || packageServers === null) {
      return DEFAULT_PACKAGE_SERVERS;
    }
    if (!Array.isArray(packageServers) || packageServers.length === 0 ||
      packageServers.some(s => typeof s !== 'string' || !(s.startsWith('http://') || s.startsWith('https://')))) {
      throw new Error('modules.tx.packageServers must be a list of one or more http:// or https:// urls');
    }
    return packageServers;
  }

  #logSystemHeader() {
    let time = "Time".padEnd(6);
    // let memory = " MB".padEnd(6);
    let system = "System".padEnd(50);
    let version = "Version".padEnd(62);
    let source = "Source"
    this.log.info(`${time}${system}${version}${source}`);
    this.lastTime = Date.now();
    // this.lastMemory = process.memoryUsage();
  }

  #logSystem(url, ver, source) {
    //const mem = process.memoryUsage();
    let time = Math.floor(Date.now() - this.lastTime).toString().padStart(5)+" ";
    let system = url.padEnd(50);
    let version = (ver == null ? "" : ver).padEnd(62);
    this.log.info(`${time}${system}${version}${source}`);
    this.lastTime = Date.now();
  }

  #logPackagesHeader() {
    let time = "Time".padEnd(6);
    //let memory = " MB".padEnd(6);
    let id = "ID".padEnd(20);
    let ver = "Version".padEnd(20);
    let cs = "CS".padEnd(6);
    let vs = "VS".padEnd(6);
    this.log.info(`${time}${id}${ver}${cs}${vs}`);
    this.lastTime = Date.now();
  }

  #logPackage(idp, verp, csp, vsp) {
    let time = Math.floor(Date.now() - this.lastTime).toString().padStart(5)+" ";
    let id = idp.padEnd(20);
    let ver = verp.padEnd(20);
    let cs = csp.toString().padEnd(6);
    let vs = vsp.toString().padEnd(6);
    this.log.info(`${time}${id}${ver}${cs}${vs}`);
    this.lastTime = Date.now();
  }

  async load() {
    this.startTime = Date.now();
    this.languageDefinitions = await LanguageDefinitions.fromFiles(path.join(__dirname, '../tx/data'));
    this.i18n = new I18nSupport(path.join(__dirname, '../translations'), this.languageDefinitions);
    await this.i18n.load();

    // Read and parse YAML configuration
    const yamlPath = this.configFile ? this.configFile :  path.join(__dirname, '..', 'tx', 'tx.fhir.org.yml');
    const yamlContent = await fs.readFile(yamlPath, 'utf8');
    const config = yaml.parse(yamlContent);
    this.baseUrl = config.base.url;
    this.oclConfig = config.ocl && typeof config.ocl === 'object' ? config.ocl : {};
    this.ignored = new Set(Array.isArray(config.ignored) ? config.ignored : []);
    this.#defaultVersions = Library.readDefaultVersions(config.defaultVersions);

    this.log.info('Fetching Data from '+this.baseUrl);

    this.#checkSourcePrefixes(config.sources);

    for (const source of config.sources) {
      try {
        await this.processSource(source, this.packageManager, "fetch");
      } catch (error) {
        console.error(`Failed to fetch source '${source}': ${error.message}`);
        throw error;
      }
    }

    this.log.info("Downloaded "+((this.totalDownloaded + this.packageManager.totalDownloaded)/ 1024)+" kB");

    this.log.info('Loading Code Systems');
    this.#logSystemHeader();

    for (const source of config.sources) {
      try {
        await this.processSource(source, this.packageManager, "cs");
      } catch (error) {
        debugLog(error);
        console.error(`Failed to load code systems from '${source}': ${error.message}`);
        throw error;
      }
    }
    this.#addSemanticTagCodeSystem();

    this.log.info('Loading Packages');
    this.#logPackagesHeader();

    for (const source of config.sources) {
      try {
        await this.processSource(source, this.packageManager, "npm");
      } catch (error) {
        debugLog(error);
        console.error(`Failed to load package '${source}': ${error.message}`);
        throw error;
      }
    }

    this.#checkDefaultVersions();

    const endMemory = process.memoryUsage();
    const totalTime = Date.now() - this.startTime;

    const memoryIncrease = {
      rss: endMemory.rss - this.startMemory.rss,
      heapUsed: endMemory.heapUsed - this.startMemory.heapUsed,
      heapTotal: endMemory.heapTotal - this.startMemory.heapTotal,
      external: endMemory.external - this.startMemory.external
    };

    if (!this.packageCachesReadOnly) {
      // the master, or no role: a worker leaves the master's caches alone
      await this.#pruneLocalSourceCaches();
    }

    this.log.info(`Loading Time: ${(totalTime / 1000).toLocaleString()}s`);
    this.log.info(`Memory Used: ${(memoryIncrease.rss / 1024 / 1024).toFixed(2)} MB`);

    this.assignIds();
  }

  /**
   * Parse a source entry from the library YAML: type[!|?]:details[=prefix]. `!`: the default
   * version of its code system; `?`: used only when a request names its version
   *
   * @param {string} source
   * @returns {{type: string, details: string, isDefault: boolean, namedOnly: boolean, prefix: string|null}}
   */
  #parseSource(source) {
    const colonIndex = source.indexOf(':');
    if (colonIndex === -1) {
      throw new Error(`Invalid source format: ${source}`);
    }

    // the markers: ! for the default, ? for only when named
    const { type, details: rest, isDefault, namedOnly, bothMarkers } = parseSourceType(source);
    let details = rest;
    if (bothMarkers) {
      throw new Error(`Invalid source '${source}': a source is either the default (!) or used only when named (?), not both`);
    }
    if (namedOnly && type === 'internal') {
      throw new Error(`Invalid source '${source}': ? (used only when named) doesn't apply to the internal code systems`);
    }

    // the id prefix for the resources the source provides: everything after the last '='
    let prefix = null;
    const eqIndex = details.lastIndexOf('=');
    if (eqIndex > -1) {
      prefix = details.substring(eqIndex + 1);
      details = details.substring(0, eqIndex);
      const problem = checkIdPrefix(prefix);
      if (problem) {
        throw new Error(`Invalid source '${source}': ${problem}`);
      }
    }
    return { type, details, isDefault, namedOnly, prefix };
  }

  /**
   * Check the id prefixes the library YAML gives before anything is loaded - each id space
   * must belong to one source
   *
   * @param {string[]} sources
   */
  #checkSourcePrefixes(sources) {
    const seen = new Map();
    for (const source of sources) {
      const { prefix } = this.#parseSource(source);
      if (prefix) {
        if (seen.has(prefix)) {
          throw new Error(`The id prefix '${prefix}' is given for both '${seen.get(prefix)}' and '${source}'`);
        }
        seen.set(prefix, source);
      }
    }
  }

  /**
   * The code system of SNOMED CT semantic tags, derived from the SNOMED CT files that were loaded
   * (tx/sqlite-v2/sct-semantic-tags.js). Nothing is added if no SNOMED CT file was loaded
   */
  #addSemanticTagCodeSystem() {
    if (this.sctSemanticTags.length === 0) {
      return; // (and nothing of sqlite-v2 is loaded for a library that doesn't use it)
    }
    const json = require('./sqlite-v2/sct-semantic-tags').semanticTagCodeSystem(this.sctSemanticTags);
    if (!json) {
      return;
    }
    const cp = new ListCodeSystemProvider();
    cp.codeSystems.push(new CodeSystem(json));
    this.codeSystemProviders.push(cp);
    this.log.info(`SNOMED CT semantic tags: ${json.concept.length} from ${this.sctSemanticTags.length} file(s)`);
  }

  /**
   * The library YAML's defaultVersions: for a source (by its id prefix), the version its value
   * sets mean when they name a code system without one:
   *
   *   defaultVersions:
   *     vsac:
   *       http://snomed.info/sct: http://snomed.info/sct/731000124108
   *
   * @param {*} section - as the YAML has it
   * @returns {Map<string, Object<string, string>>} by id prefix, then by code system URL
   */
  static readDefaultVersions(section) {
    const read = new Map();
    if (section === undefined || section === null) {
      return read;
    }
    const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    if (!isMap(section)) {
      throw new Error('defaultVersions must be a map: a source\'s id prefix, then code system URL: version');
    }
    for (const [prefix, systems] of Object.entries(section)) {
      if (!isMap(systems)) {
        throw new Error(`defaultVersions.${prefix} must be a map of code system URL: version`);
      }
      const versions = {};
      for (const [system, version] of Object.entries(systems)) {
        if (typeof version !== 'string' || !version || version.length > 200 || !system || system.length > 1024) {
          throw new Error(`defaultVersions.${prefix}: the version for ${system} must be text (at most 200 characters)`);
        }
        versions[system] = version;
      }
      read.set(prefix, versions);
    }
    return read;
  }

  /**
   * Every id prefix the library's defaultVersions names is a source's (one that isn't loaded
   * here, VSAC where vsacCfg.enabled is false, has nothing to take them)
   */
  #checkDefaultVersions() {
    for (const prefix of this.#defaultVersions.keys()) {
      if (!this.#givenPrefixes.has(prefix)) {
        throw new Error(`defaultVersions names '${prefix}', but no source has that id prefix`);
      }
    }
  }

  async processSource(source, packageManager, mode) {
    const { type, details, isDefault, namedOnly, prefix } = this.#parseSource(source);

    // the providers this source adds, so they can be given its id prefix
    const csCount = this.codeSystemProviders.length;
    const vsCount = this.valueSetProviders.length;
    const cmCount = this.conceptMapProviders.length;

    const registered = this.#registered;
    this.#loadingNamedOnly = namedOnly;
    try {
      await this.#loadSource(type, details, isDefault, mode, packageManager);
    } finally {
      this.#loadingNamedOnly = false;
    }
    if (namedOnly && mode === 'cs' && this.#registered === registered) {
      throw new Error(`Invalid source '${source}': ? (used only when named) applies to a source that loads a code system version (a terminology file), and this one loads none`);
    }

    // the code system versions this source's value sets mean when they name none (defaultVersions)
    const defaults = prefix ? this.#defaultVersions.get(prefix) : null;
    if (defaults) {
      for (const provider of this.valueSetProviders.slice(vsCount)) {
        try {
          provider.setDefaultVersions(defaults);
        } catch (e) {
          throw new Error(`defaultVersions is given for '${prefix}' ('${source}'): ${e.message}`);
        }
      }
    }

    if (prefix) {
      this.#givenPrefixes.add(prefix);
      for (const provider of [...this.codeSystemProviders.slice(csCount),
        ...this.valueSetProviders.slice(vsCount), ...this.conceptMapProviders.slice(cmCount)]) {
        this.#sourcePrefixes.set(provider, prefix);
      }
    }
  }

  async #loadSource(type, details, isDefault, mode, packageManager) {
    // Switch statement for different source types
    switch (type) {
      case 'internal':
        await this.loadInternal(details, isDefault, mode);
        break;

      case 'ucum':
        await this.loadUcum(details, isDefault, mode);
        break;


      case 'ndc':
        await this.loadNdc(details, isDefault, mode);
        break;

      case 'unii':
        await this.loadUnii(details, isDefault, mode);
        break;

      case 'cpt':
        throw new Error(`The library source '${type}:${details}' is no longer used: the classic CPT database isn't served any more. Use a cpt-v2: source (tx-import cpt-v2 makes the file from an AMA release; tx-import cpt-v2-classic converts a classic CPT .db)`);

      case 'icd11':
        await this.loadIcd11(details, isDefault, mode);
        break;

      case 'sqlite-v2':
      case 'snomed-v2':
      case 'loinc-v2':
      case 'rxnorm-v2':
      case 'ndc-v2':
      case 'unii-v2':
      case 'cpt-v2':
      case 'omop-v2':
        await this.loadSqliteV2(type, details, isDefault, mode);
        break;

      case 'snomed':
      case 'loinc':
      case 'rxnorm':
      case 'omop':
        await this.loadSqliteV2(SQLITE_V2_ALIASES[type], details, isDefault, mode);
        break;

      case 'npm':
        await this.loadNpm(packageManager, details, isDefault, mode, false);
        break;

      case 'npm/cs':
        await this.loadNpm(packageManager, details, isDefault, mode, true);
        break;

      case 'url':
        await this.loadUrl(packageManager, details, isDefault, mode, false);
        break;

      case 'url/cs':
        await this.loadUrl(packageManager, details, isDefault, mode, true);
        break;

      case 'ocl':
        await this.loadOcl(details, isDefault, mode);
        break;

      case 'folder':
        await this.loadFolder(details, isDefault, mode);
        break;

      case 'file':
        await this.loadFile(details, isDefault, mode);
        break;

      case 'rest':
        throw new Error(`The library source '${type}:${details}' is no longer used: a rest endpoint's terminology is published by the tx endpoint ` +
          'that is its txServer (its initialSettings.txServer in modules.rest.endpoints), without anything in the library. Take it out of the library');

      default:
        throw new Error(`Unknown source type: ${type}`);
    }
  }

  parseOclConfig(details) {
    const text = String(details || '').trim();
    if (!text) {
      throw new Error('OCL source requires details, e.g. ocl:https://ocl.example.org');
    }

    const parts = text.split('|').map(p => p.trim()).filter(Boolean);
    const baseUrl = this.resolveOclConfigValue(parts[0]);
    if (!baseUrl) {
      throw new Error('OCL source requires a base URL');
    }

    const config = { baseUrl };
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      const eq = part.indexOf('=');
      if (eq === -1) {
        continue;
      }
      const key = part.substring(0, eq).trim().toLowerCase();
      const value = this.resolveOclConfigValue(part.substring(eq + 1).trim());
      if (!value) {
        continue;
      }
      if (key === 'org') {
        config.org = value;
      } else if (key === 'token') {
        config.token = value;
      } else if (key === 'timeout') {
        const timeout = Number(value);
        if (Number.isFinite(timeout) && timeout > 0) {
          config.timeout = timeout;
        }
      }
    }

    return config;
  }

  resolveOclConfigValue(value) {
    const text = String(value || '').trim();
    if (!text) {
      return text;
    }

    if (this.oclConfig && Object.hasOwn(this.oclConfig, text)) {
      const resolved = this.oclConfig[text];
      if (typeof resolved === 'string') {
        return resolved.trim();
      }
    }

    return text;
  }

  async loadOcl(details, isDefault, mode) {
    const config = this.parseOclConfig(details);
    if (this.oclCluster) {
      config.cluster = this.oclCluster;
    }
    const cacheKey = `${config.baseUrl}|${config.org || ''}`;

    let providerSet = this.oclProviderSets.get(cacheKey);
    if (!providerSet) {
      const codeSystemProvider = new OCLCodeSystemProvider(config);
      const valueSetProvider = new OCLValueSetProvider(config);
      const conceptMapProvider = new OCLConceptMapProvider(config);
      this.externalSources.push(codeSystemProvider);
      this.externalSources.push(valueSetProvider);
      this.externalSources.push(conceptMapProvider);
      providerSet = {
        config,
        codeSystemProvider,
        valueSetProvider,
        conceptMapProvider,
        csRegistered: false,
        factoriesRegistered: false,
        vsRegistered: false,
        cmRegistered: false
      };
      this.oclProviderSets.set(cacheKey, providerSet);
    }

    if (mode === 'fetch') {
      return;
    }

    if (mode === 'cs') {
      if (!providerSet.csRegistered) {
        this.codeSystemProviders.push(providerSet.codeSystemProvider);
        providerSet.csRegistered = true;
      }

      if (!providerSet.factoriesRegistered) {
        await providerSet.codeSystemProvider.listCodeSystems('5.0', null);
        const metas = providerSet.codeSystemProvider.getSourceMetas();
        for (const meta of metas) {
          const factory = new OCLSourceCodeSystemFactory(this.i18n, providerSet.codeSystemProvider.httpClient, meta, config.cluster || null);
          this.registerProvider(`ocl:${config.baseUrl}`, factory, isDefault);
        }
        providerSet.factoriesRegistered = true;
      }
      return;
    }

    if (mode === 'npm') {
      if (!providerSet.vsRegistered) {
        this.valueSetProviders.push(providerSet.valueSetProvider);
        providerSet.vsRegistered = true;
      }
      // Load the value sets now, as the library loads, not on the first request: that reads
      // every cached compose (thousands of files) and, but in a cluster follower, lists the
      // collections from OCL - a minute or more, during which the first requests for OCL value
      // sets went to OCL themselves and timed out. A failure here isn't fatal: the provider is
      // initialized again on demand, as before
      if (!providerSet.vsInitialized) {
        const started = Date.now();
        try {
          await providerSet.valueSetProvider.initialize();
          providerSet.vsInitialized = true;
          this.log.info(`OCL value sets loaded at startup in ${((Date.now() - started) / 1000).toFixed(1)}s`);
        } catch (error) {
          this.log.warn(`OCL value sets not loaded at startup (they will be on first use): ${error.message}`);
        }
      }
      if (!providerSet.cmRegistered) {
        this.conceptMapProviders.push(providerSet.conceptMapProvider);
        providerSet.cmRegistered = true;
      }
    }
  }

  /**
   * The rest module endpoints a tx endpoint publishes: those whose txServer (their
   * initialSettings.txServer) is the tx endpoint's path. Each one's CodeSystems, ValueSets and
   * ConceptMaps, read from its database (tx/rest/rest-source.js), take precedence over those
   * from anywhere else, on that tx endpoint only. Their id space is from the rest endpoint's
   * path (rest.fhir.r4 for /fhir/r4), so nothing has to name it.
   *
   * @param {string} txPath - the tx endpoint's path (/tx/r4)
   * @returns {Object[]} the provider sets (restProviders), made once for each rest endpoint
   */
  restSetsFor(txPath) {
    const want = restPathKey(txPath);
    const sets = [];
    for (const ep of this.restEndpoints || []) {
      const txServer = ep && ep.initialSettings ? ep.initialSettings.txServer : null;
      // (only a path on this server: a URL is another server's, even if it is this one's address)
      if (typeof txServer !== 'string' || !txServer.trim().startsWith('/') || restPathKey(txServer) !== want || !ep.path || !ep.database) {
        continue;
      }
      const key = restPathKey(ep.path);
      let set = this.restProviderSets.get(key);
      if (!set) {
        const { restProviders, restSpaceId } = require('./rest/rest-source');
        set = restProviders(key, this.restEndpoints, { databasesDir: this.restDatabasesDir, log: this.log, db: this.restDatabases && this.restDatabases[key], txServer: want });
        let spaceId = restSpaceId(key);
        while (this.#givenPrefixes.has(spaceId)) {
          spaceId += '.rest';
        }
        for (const provider of [set.codeSystems, set.valueSets, set.conceptMaps]) {
          provider.assignIds(spaceId);
        }
        this.restProviderSets.set(key, set);
        this.log.info(`${txPath} publishes the terminology of the rest endpoint ${key} (its txServer), as ${spaceId}-*`);
      }
      sets.push(set);
    }
    return sets;
  }

  /**
   * The mappings module's code systems (tx/mappings/mappings-source.js), if this tx endpoint is
   * the module's txServer: they take precedence over those from anywhere else, on that tx
   * endpoint only, in the id space 'mappings'
   * @param {string} txPath - the tx endpoint's path (/tx/r5)
   * @returns {Object|null} the provider set, made once
   */
  mappingsSetFor(txPath) {
    const cfg = this.mappingsConfig;
    const txServer = cfg && typeof cfg.txServer === 'string' ? cfg.txServer.trim() : '';
    if (!txServer.startsWith('/') || restPathKey(txServer) !== restPathKey(txPath) || !cfg.database) {
      return null;
    }
    if (!this.mappingsProviderSet) {
      const { mappingsProviders, SPACE_ID } = require('./mappings/mappings-source');
      const set = mappingsProviders(cfg, { log: this.log, db: this.mappingsDatabase });
      let spaceId = SPACE_ID;
      while (this.#givenPrefixes.has(spaceId)) {
        spaceId += '.mappings';
      }
      set.codeSystems.assignIds(spaceId);
      this.mappingsProviderSet = set;
      this.log.info(`${txPath} publishes the mappings module's code systems (its txServer), as ${spaceId}-*`);
    }
    return this.mappingsProviderSet;
  }

  async loadInternal(details, isDefault, mode) {
    if (isDefault) {
      throw new Error("Default is not supported for internal code system providers");
    }
    if (mode === "fetch" || mode === "npm") {
      return;
    }
    switch (details) {
      case "country" : {
        const cc = new CountryCodeFactoryProvider(this.i18n);
        await cc.load();
        this.registerProvider('internal', cc);
        break;
      }
      case "lang" : {
        const langs = new IETFLanguageCodeFactory(this.i18n);
        await langs.load();
        this.registerProvider('internal', langs);
        break;
      }
      case "currency" : {
        const curr = new Iso4217FactoryProvider(this.i18n);
        await curr.load();
        this.registerProvider('internal', curr);
        break;
      }
      case "areacode" : {
        const ac = new AreaCodeFactoryProvider(this.i18n);
        await ac.load();
        this.registerProvider('internal', ac);
        break;
      }
      case "mimetypes" : {
        const mime = new MimeTypeServicesFactory(this.i18n, this.cacheFolder, this.log, { readOnly: this.mimeTypesReadOnly });
        await mime.load();
        this.registerProvider('internal', mime);
        break;
      }
      case "usstates" : {
        const uss = new USStateFactoryProvider(this.i18n);
        await uss.load();
        this.registerProvider('internal', uss);
        break;
      }
      case "hgvs" : {
        // the answers NLM's service gives are kept in the cache folder (cs-hgvs.js), by every
        // process (the workers too: SQLite in WAL mode takes their writes)
        const hgvs = new HGVSServicesFactory(this.i18n, this.cacheFolder, this.log);
        await hgvs.load();
        this.registerProvider('internal', hgvs);
        this.externalSources.push(hgvs);
        break;
      }
      case "urls" : {
        const urls = new UriServicesFactory(this.i18n);
        await urls.load();
        this.registerProvider('internal', urls);
        break;
      }
      case "vsac" : {
        // vsacCfg.enabled: false - this server doesn't load VSAC, though its library names it
        // (a library shared with servers that do, tx.fhir.org.yml say)
        if (this.vsacCfg && this.vsacCfg.enabled === false) {
          this.log.info(`${"".padStart(6)}${"vsac".padEnd(50)}${"not loaded".padEnd(62)}(modules.tx.vsacCfg.enabled is false)`);
          break;
        }
        if (!this.vsacCfg || !this.vsacCfg.apiKey) {
          throw new Error("Unable to load VSAC provider unless vsacCfg (with an apiKey) is provided in the configuration - or vsacCfg.enabled is false, so that it isn't loaded");
        }
        let vsac = new VSACValueSetProvider(this.vsacCfg, this.stats);
        // Intentionally not awaited: initialize() might run a full VSAC sync on first load,
        // which can take minutes - we don't want to block startup. But attach a handler
        // so a failed background sync surfaces as a log error rather than an unhandled
        // promise rejection.
        vsac.initialize().catch((err) => this.log.error(`VSAC initialization failed: ${err.message}`));
        this.valueSetProviders.push(vsac);
        this.externalSources.push(vsac);
        //const mem = process.memoryUsage();
        let time = Math.floor(Date.now() - this.lastTime).toString().padStart(5)+" ";
        let system = "vsac".padEnd(50);
        let version = "n/a".padEnd(62);
        this.log.info(`${time}${system}${version}${vsac.baseUrl}`);
        this.lastTime = Date.now();
        break;
      }
      default:
        throw new Error("Unknown Internal Provider "+details);
    }
  }

  async loadUcum(details, isDefault, mode) {
    if (mode === "fetch" || mode === "npm") {
      return;
    }
    const source = path.join(__dirname, '..', details);

    const ucumEssenceXml = readFileSync(source, 'utf8');
    const ucumService = new UcumService();
    await ucumService.init(ucumEssenceXml);

    const ucum = new UcumCodeSystemFactory(this.i18n, ucumService);
    await ucum.load();
    this.registerProvider(source, ucum, isDefault);
  }

  async loadNdc(details, isDefault, mode) {
    const ndcFN = await this.getOrDownloadFile(details);
    if (mode === "fetch" || mode === "npm") {
      return;
    }
    const ndc = new NdcServicesFactory(this.i18n, ndcFN, { readOnly: this.terminologyDatabasesReadOnly });
    await ndc.load();
    this.registerProvider(ndcFN, ndc, isDefault);
    this.#syndicateBinary('ndc', ndcFN, ndc);
  }

  async loadUnii(details, isDefault, mode) {
    const uniFN = await this.getOrDownloadFile(details);
    if (mode === "fetch" || mode === "npm") {
      return;
    }
    const unii = new UniiServicesFactory(this.i18n, uniFN, { readOnly: this.terminologyDatabasesReadOnly });
    await unii.load();
    this.registerProvider(uniFN, unii, isDefault);
    this.#syndicateBinary('unii', uniFN, unii);
  }

  /**
   * ICD-11 is three code systems in one database - the MMS and ICF linearizations and the
   * Foundation - so one source line registers a factory per system that the database
   * actually contains. registerProvider is keyed on system(), so they cannot share one.
   */
  async loadIcd11(details, isDefault, mode) {
    const icdFN = await this.getOrDownloadFile(details);
    if (mode === "fetch" || mode === "npm") {
      return;
    }
    // one file, so one syndication entry - identified by the MMS, if the file has it
    let main = null;
    for (const sys of await ICD11ServicesFactory.listSystems(icdFN)) {
      const factory = new ICD11ServicesFactory(this.i18n, icdFN, sys.code);
      await factory.load();
      this.registerProvider(icdFN, factory, isDefault);
      if (!main || sys.code === 'mms') {
        main = factory;
      }
    }
    if (main) {
      this.#syndicateBinary('icd11', icdFN, main);
    }
  }

  /**
   * Records a binary source file (SNOMED cache, LOINC database etc) in the syndication store,
   * if there is one. The store works in the background, and decides itself whether the file
   * is one it syndicates; nothing it does can stop the library loading.
   * @private
   */
  #syndicateBinary(sourceType, filePath, factory) {
    if (!this.syndication) {
      return;
    }
    try {
      let name = null;
      try {
        name = factory.name();
      } catch (e) {
        // not every factory has a name
      }
      void this.syndication.inductBinary({
        sourceType, filePath, baseUrl: this.baseUrl, system: factory.system(), version: factory.version(), name
      });
    } catch (error) {
      this.log.warn(`Syndication: unable to record ${filePath}: ${error.message}`);
    }
  }

  /**
   * Records a package in the syndication store, if there is one.
   * @param {PackageContentLoader} contentLoader - the loaded package
   * @param {Object} source - {requestedVersion} for an npm: source, {url} for a url: source,
   *   {fhirVersion} (major.minor) for an endpoint's core package
   */
  syndicatePackage(contentLoader, source = {}) {
    if (!this.syndication || !contentLoader || !contentLoader.package) {
      return;
    }
    const pkg = contentLoader.package;
    void this.syndication.inductPackage({
      id: contentLoader.id(),
      version: contentLoader.version(),
      canonical: pkg.canonical,
      title: pkg.title,
      description: pkg.description,
      url: source.url,
      fhirVersion: source.fhirVersion,
      requestedVersion: source.requestedVersion
    });
  }

  /**
   * Returns true if the given url/version should be excluded from npm/url package loading.
   * Matches against the ignored list using either plain url or url#version.
   */
  #isIgnored(url, version) {
    if (this.ignored.size === 0) return false;
    if (this.ignored.has(url)) return true;
    if (version && this.ignored.has(`${url}#${version}`)) return true;
    return false;
  }

  async loadNpm(packageManager, details, isDefault, mode, csOnly) {
    // Parse packageId and version from details (e.g., "hl7.terminology.r4#6.0.2")
    let packageId = details;
    let version = null;
    if (details.includes('#')) {
      const parts = details.split('#');
      packageId = parts[0];
      version = parts[1];
    }
    const packagePath = await packageManager.fetch(packageId, version);
    await this.#loadPackageFromPath(packagePath, mode, csOnly, { requestedVersion: version });
  }

  async loadUrl(packageManager, url, isDefault, mode, csOnly) {
    const packagePath = await packageManager.fetchUrl(url);
    await this.#loadPackageFromPath(packagePath, mode, csOnly, { url });
  }

  /**
   * Shared loader for npm- and url-sourced packages. Given a fetched package
   * path, loads its CodeSystems (and, unless csOnly, its ValueSets and
   * ConceptMaps) into this library. Factored out of loadNpm/loadUrl so the two
   * cannot drift apart (a past divergence here used Map-style .set() on the
   * array-backed codeSystems list, breaking url sources).
   * @private
   */
  async #loadPackageFromPath(packagePath, mode, csOnly, source) {
    if (mode === "fetch" || mode === "cs") {
      return;
    }
    const fullPackagePath = path.join(this.cacheFolder, packagePath);
    const contentLoader = new PackageContentLoader(fullPackagePath);
    await contentLoader.initialize();
    this.syndicatePackage(contentLoader, source);

    this.packageSources.push(contentLoader.id()+"#"+contentLoader.version());

    let cp = new ListCodeSystemProvider();
    const resources = await contentLoader.getResourcesByType("CodeSystem");
    let csc = 0;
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
        this.log.warn(`Package ${contentLoader.pid()}: skipping CodeSystem ${resource.id || resource.filename || ''}: ${e.message}`);
        continue;
      }
      if (this.#isIgnored(cs.url, cs.version)) {
        this.log.info(`Ignoring CodeSystem ${cs.url}${cs.version ? '#' + cs.version : ''} (excluded by config)`);
        continue;
      }
      cs.sourcePackage = contentLoader.pid();
      cp.codeSystems.push(cs);
      csc++;
    }
    this.codeSystemProviders.push(cp);
    let vs = null;
    if (!csOnly) {
      vs = new PackageValueSetProvider(contentLoader, { readOnly: this.packageCachesReadOnly });
      await vs.initialize();
      this.valueSetProviders.push(vs);
      const cm = new PackageConceptMapProvider(contentLoader, { readOnly: this.packageCachesReadOnly });
      await cm.initialize();
      this.conceptMapProviders.push(cm);
      this.modifierScan.addPackage(contentLoader, { codeSystems: cp.codeSystems, valueSets: vs, conceptMaps: cm });
    } else {
      this.modifierScan.addPackage(contentLoader, { codeSystems: cp.codeSystems });
    }

    this.#logPackage(contentLoader.id(), contentLoader.version(), csc, vs ? vs.vsCount() : 0);
  }

  /**
   * Loads CodeSystem / ValueSet / ConceptMap resources from any *.json file in a folder.
   * The folder is scanned (top level only); each JSON file is read and routed to the
   * appropriate provider based on its resourceType. Files that fail to parse or whose
   * resourceType isn't one of the three terminology types are silently skipped.
   *
   * Relative paths are resolved against the project root (same convention as loadUcum etc.).
   *
   * @param {string} details - The folder to scan
   * @param {boolean} isDefault - Unused; folder sources don't register factories
   * @param {string} mode - One of "fetch", "cs", "npm"
   */
  // eslint-disable-next-line no-unused-vars
  async loadFolder(details, isDefault, mode) {
    if (mode === "fetch" || mode === "cs") {
      return;
    }

    const folderPath = this.#resolveLocalSourcePath(details);
    const cacheSubdir = await this.#prepareLocalSourceCache(folderPath, dir => new FolderContentLoader(folderPath, dir));
    await this.#loadLocalSource(new FolderContentLoader(folderPath, cacheSubdir));
  }

  /**
   * Loads a single nominated JSON file holding a CodeSystem, ValueSet or ConceptMap
   * (source syntax: `file:<path>`). The resource is routed to the appropriate provider
   * based on its resourceType.
   *
   * Unlike a folder source, the file must exist and must be one of the three terminology
   * resource types - anything else is an error, since the config named it explicitly.
   *
   * Relative paths are resolved against the project root (same convention as loadUcum etc.).
   *
   * @param {string} details - The file to load
   * @param {boolean} isDefault - Unused; file sources don't register factories
   * @param {string} mode - One of "fetch", "cs", "npm"
   */
  // eslint-disable-next-line no-unused-vars
  async loadFile(details, isDefault, mode) {
    if (mode === "fetch" || mode === "cs") {
      return;
    }

    const filePath = this.#resolveLocalSourcePath(details);
    const cacheSubdir = await this.#prepareLocalSourceCache(filePath, dir => new FileContentLoader(filePath, dir));
    await this.#loadLocalSource(new FileContentLoader(filePath, cacheSubdir));
  }

  /**
   * A file in the sqlite-v2 format (tx/sqlite-v2; source syntax `sqlite-v2:<file>` for a file of
   * any code system, or `snomed-v2:`, `loinc-v2:`, `rxnorm-v2:`, `ndc-v2:`, `unii-v2:`, `cpt-v2:`,
   * which also check the system the file holds; with `!` as for the other types).
   * Opt-in: the engine (and its roaring dependency) is required only when a library names such a
   * file. The file is opened read-only, so tx-workers in a cluster load the same line as the master.
   */
  async loadSqliteV2(type, details, isDefault, mode) {
    const fn = await this.getOrDownloadFile(details);
    if (mode !== "cs") {
      return;
    }
    const { loadSqliteV2Factory } = require('./sqlite-v2');
    let factory;
    try {
      factory = await loadSqliteV2Factory(this.i18n, fn);
    } catch (e) {
      // not a terminology file at all (not an SQLite database, or one without the format): for
      // SNOMED CT, LOINC and RxNorm, most likely a classic file left under a source that used to
      // read it - say so, and how to replace it
      const hint = isNotV2FileError(e) ? classicFileHint(type) : '';
      if (hint) {
        throw new Error(`${type}:${details}: ${fn} is not a sqlite-v2 terminology file (${e.message}). ${hint}`, { cause: e });
      }
      throw e;
    }
    const expected = SQLITE_V2_SYSTEMS[type];
    if (expected != null && factory.system() !== expected) {
      throw new Error(`${type}:${details}: the file holds ${factory.system()}, not ${expected}`);
    }
    // the file is read through a memory map (tx/sqlite-v2/settings.js mmapMB), so RSS counts every
    // mapped page that has been read - pages the kernel drops and re-reads as it needs to. Measure
    // memory without them, or the memory guard refuses requests on a server that is fine (it can
    // only on Linux; the status page says which measure is in use)
    if (require('./sqlite-v2/settings').settings.mmapMB > 0 && !memoryGuard._state.excludeFileBacked) {
      memoryGuard.measureExcludingFileBacked();
    }
    for (const warning of factory.loadWarnings || []) {
      if (this.log) {
        this.log.warn(`${type}:${details}: ${warning}`);
      }
    }
    this.registerProvider(fn, factory, isDefault);
    this.#syndicateBinary(type, fn, factory);
    // SNOMED CT: the semantic tags of this file, for the code system of them (#addSemanticTagCodeSystem)
    const sctTags = require('./sqlite-v2/sct-semantic-tags');
    if (factory.system() === sctTags.SCT && factory.store && factory.store.db) {
      this.sctSemanticTags.push({ version: factory.version(), tags: sctTags.semanticTags(factory.store) });
    }
  }

  /**
   * Relative paths in folder:/file: sources are resolved against the project root.
   * @private
   */
  #resolveLocalSourcePath(details) {
    const text = String(details || '').trim();
    if (!text) {
      throw new Error('A local source requires a path, e.g. file:tx/data/my-valueset.json');
    }
    return path.isAbsolute(text) ? text : path.resolve(path.join(__dirname, '..', text));
  }

  /**
   * Parks the Package*Provider SQLite caches under the terminology cache rather
   * than polluting the user's source folder, and wipes between runs so edits to
   * the source are reliably picked up.
   *
   * In a cluster (localSourceTag set) every process uses the master's folder:
   * - a worker (packageCachesReadOnly) touches nothing; its providers open the caches
   *   read-only, waiting for the master to have built them
   * - the master builds the caches in a temporary sibling, then renames it into place, so a
   *   running worker never finds the folder half built
   *
   * @param {string} sourcePath
   * @param {function(string): FolderContentLoader} makeLoader - a loader with its caches in a folder
   * @returns {Promise<string>} the cache folder
   * @private
   */
  async #prepareLocalSourceCache(sourcePath, makeLoader) {
    const hash = crypto.createHash('sha1').update(sourcePath).digest('hex').substring(0, 16);
    const name = LOCAL_SOURCE_CACHE_PREFIX + (this.localSourceTag ? this.localSourceTag + '-' : '') + hash;
    const cacheSubdir = path.join(this.cacheFolder, name);
    this.#localSourceCaches.add(name);
    if (this.packageCachesReadOnly) {
      return cacheSubdir;
    }
    if (!this.localSourceTag) {
      await fs.rm(cacheSubdir, { recursive: true, force: true });
      await fs.mkdir(cacheSubdir, { recursive: true });
      return cacheSubdir;
    }
    const building = `${cacheSubdir}.building-${process.pid}`;
    const old = `${cacheSubdir}.old-${process.pid}`;
    await fs.rm(building, { recursive: true, force: true });
    await fs.rm(old, { recursive: true, force: true });
    await fs.mkdir(building, { recursive: true });
    const loader = makeLoader(building);
    await loader.initialize();
    const vs = new PackageValueSetProvider(loader);
    await vs.initialize();
    await vs.close();
    const cm = new PackageConceptMapProvider(loader);
    await cm.initialize();
    // a directory can't be renamed over a non-empty one: move the old one aside first. A
    // worker that looks in between finds no folder, and waits for it
    try {
      await fs.rename(cacheSubdir, old);
    } catch (e) {
      if (e.code !== 'ENOENT') {
        throw e;
      }
    }
    await fs.rename(building, cacheSubdir);
    await fs.rm(old, { recursive: true, force: true });
    return cacheSubdir;
  }

  /**
   * Removes the folder-source-* caches left by sources that are no longer loaded (the
   * name is a hash of the source path, so a moved or temporary folder leaves one behind).
   *
   * The cache folder can be shared by more than one Library at a time (a server and the
   * tests, run from the same checkout), so a cache this load didn't use may be another
   * one's. Every load rebuilds its caches, so a live one is always recent - only those
   * untouched for LOCAL_SOURCE_CACHE_MAX_AGE are removed.
   * @private
   */
  async #pruneLocalSourceCaches() {
    let entries;
    try {
      entries = await fs.readdir(this.cacheFolder, { withFileTypes: true });
    } catch (e) {
      return;
    }
    const cutoff = Date.now() - LOCAL_SOURCE_CACHE_MAX_AGE;
    let count = 0;
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.startsWith(LOCAL_SOURCE_CACHE_PREFIX) || this.#localSourceCaches.has(entry.name)) {
        continue;
      }
      const dir = path.join(this.cacheFolder, entry.name);
      try {
        const stat = await fs.stat(dir);
        if (stat.mtimeMs < cutoff) {
          await fs.rm(dir, { recursive: true, force: true });
          count++;
        }
      } catch (e) {
        this.log.warn(`Unable to remove stale local source cache ${dir}: ${e.message}`);
      }
    }
    if (count > 0) {
      this.log.info(`Removed ${count} stale local source cache folder${count === 1 ? '' : 's'}`);
    }
  }

  /**
   * With pruneTerminologyCacheFiles, and in a process that owns the caches (not a tx-worker):
   * delete what's in the cache folder that wasn't used - the .db and .cache files
   * (pruneTerminologyCache) and the package folders (prunePackages). Call it once everything is
   * loaded: the library (load) and every endpoint's core packages (cloneWithFhirVersion)
   * @returns {Promise<{files: string[], packages: string[]}>} what was deleted
   */
  async pruneUnusedCaches() {
    if (!this.pruneTerminologyCacheFiles || this.packageCachesReadOnly) {
      return { files: [], packages: [] };
    }
    return { files: await this.pruneTerminologyCache(), packages: await this.prunePackages() };
  }

  /**
   * Deletes the package folders (id#version) in the cache folder that the package manager
   * hasn't returned this run (see PackageManager.usedPackages): packages no longer in the
   * library, older versions of ones that are, the core packages of FHIR versions no endpoint
   * has any more, and what failed or interrupted downloads left behind. Their value set and
   * concept map caches are in them, so go with them. A folder changed in the last
   * PRUNE_MIN_AGE is kept.
   * @returns {Promise<string[]>} the names of the folders deleted
   */
  async prunePackages() {
    let entries;
    try {
      entries = await fs.readdir(this.cacheFolder, { withFileTypes: true });
    } catch (e) {
      return [];
    }
    const used = this.packageManager.usedPackages;
    const cutoff = Date.now() - PRUNE_MIN_AGE;
    const deleted = [];
    let bytes = 0;
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.includes('#') || used.has(entry.name)) {
        continue;
      }
      const dir = path.join(this.cacheFolder, entry.name);
      try {
        const stat = await fs.stat(dir);
        if (stat.mtimeMs >= cutoff) {
          this.log.info(`Not deleting unused package ${entry.name} yet: it changed in the last day`);
          continue;
        }
        const size = await folderSize(dir);
        await fs.rm(dir, { recursive: true, force: true });
        deleted.push(entry.name);
        bytes += size;
        this.log.info(`Deleted unused package ${entry.name} (${(size / 1024 / 1024).toFixed(1)} MB) from the terminology cache`);
      } catch (e) {
        this.log.warn(`Unable to delete unused package ${dir}: ${e.message}`);
      }
    }
    if (deleted.length > 0) {
      this.log.info(`Deleted ${deleted.length} unused package${deleted.length === 1 ? '' : 's'} from the terminology cache, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
    }
    return deleted;
  }

  /**
   * Deletes the .db and .cache files directly in the cache folder (terminology-cache) that this
   * load didn't use: the downloaded databases and SNOMED CT caches of sources that are no longer
   * in the library, and the fallback of an "a|b" source whose first file is there. Their SQLite
   * side files (-wal, -shm, -journal) go with them. Package folders, and the other folders and
   * files there, are left alone.
   *
   * A file changed in the last PRUNE_MIN_AGE is kept: it may be being copied in, or built,
   * for a library that doesn't name it yet.
   *
   * See pruneUnusedCaches, which calls it
   * @returns {Promise<string[]>} the names of the files deleted
   */
  async pruneTerminologyCache() {
    let entries;
    try {
      entries = await fs.readdir(this.cacheFolder, { withFileTypes: true });
    } catch (e) {
      return [];
    }
    const cutoff = Date.now() - PRUNE_MIN_AGE;
    const deleted = [];
    let bytes = 0;
    for (const entry of entries) {
      if (!entry.isFile() || !/\.(db|cache)$/i.test(entry.name) || this.#usedCacheFiles.has(entry.name)) {
        continue;
      }
      const file = path.join(this.cacheFolder, entry.name);
      try {
        const stat = await fs.stat(file);
        if (stat.mtimeMs >= cutoff) {
          this.log.info(`Not deleting unused ${entry.name} yet: it changed in the last day`);
          continue;
        }
        await fs.rm(file, { force: true });
        for (const suffix of ['-wal', '-shm', '-journal', DOWNLOADING]) {
          await fs.rm(file + suffix, { force: true });
        }
        deleted.push(entry.name);
        bytes += stat.size;
        this.log.info(`Deleted unused ${entry.name} (${(stat.size / 1024 / 1024).toFixed(1)} MB) from the terminology cache`);
      } catch (e) {
        this.log.warn(`Unable to delete unused ${file}: ${e.message}`);
      }
    }
    if (deleted.length > 0) {
      this.log.info(`Deleted ${deleted.length} unused file${deleted.length === 1 ? '' : 's'} from the terminology cache, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
    }
    return deleted;
  }

  /**
   * Shared loader for folder- and file-sourced content: registers the loader's
   * CodeSystems, ValueSets and ConceptMaps with this library.
   * @private
   */
  async #loadLocalSource(contentLoader) {
    await contentLoader.initialize();
    if (this.syndication) {
      // each resource is an entry in its own right (those without a version are skipped)
      for (const entry of contentLoader.index.files) {
        if (this.#isIgnored(entry.url, entry.version)) {
          continue;
        }
        let title = null;
        let description = null;
        try {
          const json = JSON.parse(await fs.readFile(path.join(contentLoader.sourceFolder, entry.filename), 'utf8'));
          title = json.title || json.name || null;
          description = typeof json.description === 'string' ? json.description : null;
        } catch (e) {
          // initialize() already read it; if it can't now, the store will say so
        }
        void this.syndication.inductResource({
          filePath: path.join(contentLoader.sourceFolder, entry.filename),
          resourceType: entry.resourceType, url: entry.url, version: entry.version, title, description
        });
      }
    }

    this.packageSources.push(contentLoader.id() + "#" + contentLoader.version());

    const cp = new ListCodeSystemProvider();
    const csEntries = await contentLoader.getResourcesByType("CodeSystem");
    let csc = 0;
    for (const entry of csEntries) {
      let cs;
      try {
        const json = await contentLoader.loadFile(entry, contentLoader.fhirVersion());
        // narrative is shown as-is in a page, so it must not carry script (see narrative-check.js)
        assertNoActiveContent(json);
        // R3 code systems are converted (codesystem-subsumes becomes a child property); the others
        // are read as they are
        cs = new CodeSystem(json, VersionUtilities.isR3Ver(contentLoader.fhirVersion()) ? contentLoader.fhirVersion() : undefined);
      } catch (e) {
        // one unacceptable resource must not stop the rest of the package loading
        this.log.warn(`Package ${contentLoader.pid()}: skipping CodeSystem ${entry.id || entry.filename || ''}: ${e.message}`);
        continue;
      }
      if (this.#isIgnored(cs.url, cs.version)) {
        this.log.info(`Ignoring CodeSystem ${cs.url}${cs.version ? '#' + cs.version : ''} (excluded by config)`);
        continue;
      }
      cs.sourcePackage = contentLoader.pid();
      cp.codeSystems.push(cs);
      csc++;
    }
    this.codeSystemProviders.push(cp);

    const vs = new PackageValueSetProvider(contentLoader, { readOnly: this.packageCachesReadOnly });
    await vs.initialize();
    this.valueSetProviders.push(vs);
    const cm = new PackageConceptMapProvider(contentLoader, { readOnly: this.packageCachesReadOnly });
    await cm.initialize();
    this.conceptMapProviders.push(cm);
    this.modifierScan.addPackage(contentLoader, { codeSystems: cp.codeSystems, valueSets: vs, conceptMaps: cm });

    this.#logPackage(contentLoader.id(), contentLoader.version(), csc, vs.vsCount());
  }

  /**
   * Gets a file from local folder or downloads it from URL
   * @param {string} fileName - Name of the file
   * @returns {Promise<string>} Full path to the file
   * @throws {Error} If file cannot be downloaded or accessed
   */
  async getOrDownloadFile(fileName) {
    // Ensure folder exists
    await this.ensureFolderExists(this.cacheFolder);

    if (fileName.includes("|")) {
      // in this case, we split it into two. if the first file exists, we go with that. Otherwise
      // fallback to the second.
      let firstName = fileName.substring(0, fileName.indexOf("|"));
      fileName = fileName.substring(fileName.indexOf("|")+1);

      const firstPath = path.join(this.cacheFolder, firstName);
      if (await this.fileExists(firstPath) && !(await this.fileExists(firstPath + DOWNLOADING))) {
        this.#usedCacheFiles.add(path.basename(firstPath));
        return firstPath;
      }
    }
    const filePath = path.join(this.cacheFolder, fileName);
    this.#usedCacheFiles.add(path.basename(filePath));

    // <file>.downloading is there from before a download starts until the whole file has arrived:
    // a file with one is what a download that was stopped (the process killed, a start that took
    // too long) left behind. It is fetched again, not opened
    const marker = filePath + DOWNLOADING;
    if (await this.fileExists(marker)) {
      if (this.packageCachesReadOnly) {
        // a tx-worker: the files are the master's
        throw new Error(`${fileName} in the terminology cache is from a download that didn't finish (${marker}): the master downloads it again as it starts`);
      }
      this.log.warn(`${fileName} in the terminology cache is from a download that didn't finish: downloading it again`);
      await fs.rm(filePath, { force: true });
    } else if (await this.fileExists(filePath)) {
      return filePath;
    }

    // File doesn't exist, download it
    this.log.info(`Downloading: ${fileName}`);

    const downloadUrl = this.baseUrl.endsWith('/') ? this.baseUrl + fileName : this.baseUrl + '/' + fileName;

    await fs.writeFile(marker, `${downloadUrl}\n${new Date().toISOString()}\n`);
    try {
      await this.downloadFile(downloadUrl, filePath);
    } catch (error) {
      // nothing partial is left under the file's name. If it can't be deleted the marker stays,
      // and says what it is
      try {
        await fs.rm(filePath, { force: true });
        await fs.rm(marker, { force: true });
      } catch (e) {
        this.log.warn(`Unable to delete the partly downloaded ${filePath}: ${e.message}`);
      }
      throw new Error(`Failed to download file ${fileName} from ${downloadUrl}: ${error.message}`);
    }
    await fs.rm(marker, { force: true });
    return filePath;
  }

  /**
   * Check if a file exists
   * @param {string} filePath - Path to check
   * @returns {Promise<boolean>} True if file exists
   */
  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensure a folder exists, create it if it doesn't
   * @param {string} folderPath - Path to folder
   */
  async ensureFolderExists(folderPath) {
    try {
      await fs.mkdir(folderPath, { recursive: true });
    } catch (error) {
      if (error.code !== 'EEXIST') {
        throw new Error(`Failed to create folder ${folderPath}: ${error.message}`);
      }
    }
  }

  /**
   * Download a file from URL to local path. It is all there, or this fails: the connection
   * closing early, the bytes not adding up to the Content-Length, or no data for 30 seconds
   * (what is left in filePath is the caller's to delete - getOrDownloadFile)
   * @param {string} url - URL to download from
   * @param {string} filePath - Local path to save file
   * @param {number} [redirects] - redirects that may still be followed
   * @returns {Promise<void>}
   */
  async downloadFile(url, filePath, redirects = 5) {
    return new Promise((resolve, reject) => {
      const protocol = url.startsWith('https:') ? https : http;

      const request = protocol.get(url, (response) => {
        // Handle redirects
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          response.resume();
          if (redirects <= 0) {
            reject(new Error('Too many redirects'));
            return;
          }
          this.downloadFile(new URL(response.headers.location, url).toString(), filePath, redirects - 1)
            .then(resolve)
            .catch(reject);
          return;
        }

        // Check for successful response
        if (response.statusCode !== 200) {
          response.resume();
          reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
          return;
        }

        const stated = response.headers['content-length'];
        const expected = stated === undefined ? NaN : Number(stated);
        const of = Number.isFinite(expected) ? ` of ${expected}` : '';
        const fileStream = require('fs').createWriteStream(filePath);

        // pipeline: an error on either side, or the response closing before its end, is an error
        // here (pipe() alone leaves the file as far as it got, and never says)
        pipeline(response, fileStream, (error) => {
          if (error) {
            reject(new Error(`the download stopped after ${fileStream.bytesWritten}${of} bytes: ${error.message}`));
          } else if (Number.isFinite(expected) && fileStream.bytesWritten !== expected) {
            reject(new Error(`the download is incomplete: ${fileStream.bytesWritten}${of} bytes`));
          } else {
            this.totalDownloaded = this.totalDownloaded + fileStream.bytesWritten;
            resolve();
          }
        });
      }).on('error', (error) => {
        reject(new Error(`Download request failed: ${error.message}`));
      });

      // Set timeout for request
      request.setTimeout(30000, () => {
        reject(new Error('Download timeout (30 seconds with no data)'));
        request.destroy();
      });
    });
  }

  /**
   * Creates a provider for the specified version , and context.
   *
   * @param {string} fhirVersion - FHIR version (e.g., '4.0.1', '5.0.0')
   * @param {string} context - other information from the client that sets the context
   * @returns {Promise<Provider>} New provider instance with FHIR packages loaded
   */
  async cloneWithFhirVersion(fhirVersion, context, path) {
    // Create new provider instance
    const provider = new Provider();
    provider.i18n = this.i18n;
    provider.codeSystemFactories = new Map(this.codeSystemFactories); // all of them
    provider.codeSystems = new CodeSystemMap();
    provider.valueSetProviders = [];
    provider.conceptMapProviders = [];
    provider.path = path;
    if (VersionUtilities.isR5Ver(fhirVersion)) {
      provider.fhirVersion = 5;
    } else if (VersionUtilities.isR4Ver(fhirVersion)) {
      provider.fhirVersion = 4;
    } else if (VersionUtilities.isR3Ver(fhirVersion)) {
      provider.fhirVersion = 3;
    } else {
      provider.fhirVersion = 6;
    }



    // Load FHIR core packages first
    const fhirPackages = this.#getFhirPackagesForVersion(fhirVersion);

    this.log.info(`Loading FHIR ${fhirVersion} packages`);
    this.#logPackagesHeader();

    // Load FHIR packages - these will be added to valueSetProviders first
    for (const packageId of fhirPackages) {
      const contentLoader = await provider.loadNpm(this.packageManager, this.cacheFolder, packageId, false, "npm",
        { readOnly: this.packageCachesReadOnly, onLoaded: (loader, parts) => this.modifierScan.addPackage(loader, parts) });
      // the core packages are the only version specific content in the syndication store
      this.syndicatePackage(contentLoader, { fhirVersion: VersionUtilities.getMajMin(String(fhirVersion)) });
    }


    // the rest endpoints whose txServer this endpoint is: their terminology, here only
    const rest = path ? this.restSetsFor(path) : [];
    // and the mappings module's, if this is its txServer
    const mappings = path ? this.mappingsSetFor(path) : null;
    const extra = [...rest.map(r => r.codeSystems), ...(mappings ? [mappings.codeSystems] : [])];
    provider.codeSystemProviders = extra.length ? [...this.codeSystemProviders, ...extra] : this.codeSystemProviders;
    provider.context = context;
    for (const cp of provider.codeSystemProviders) {
      const csList = await cp.listCodeSystems(fhirVersion, context);
      for (const cs of csList) {
        provider.addCodeSystem(cs);
      }
    }
    // Don't clone valueSetProviders yet - we'll build it with correct order

    // Copy other properties
    provider.baseUrl = this.baseUrl;
    provider.cacheFolder = this.cacheFolder;
    provider.startTime = this.startTime;
    provider.startMemory = this.startMemory;
    provider.lastTime = this.lastTime;
    provider.lastMemory = this.lastMemory;
    provider.totalDownloaded = this.totalDownloaded;
    provider.packageSources = this.packageSources;
    provider.externalSources = this.externalSources;


    // Now add the existing value set providers after the FHIR core packages - but those that
    // take precedence (a rest endpoint's) before everything
    const first = (p) => !!p.takesPrecedence;
    const valueSetProviders = [...this.valueSetProviders, ...rest.map(r => r.valueSets)];
    const conceptMapProviders = [...this.conceptMapProviders, ...rest.map(r => r.conceptMaps)];
    provider.valueSetProviders.unshift(...valueSetProviders.filter(first));
    provider.valueSetProviders.push(...valueSetProviders.filter(p => !first(p)));
    provider.conceptMapProviders.unshift(...conceptMapProviders.filter(first));
    provider.conceptMapProviders.push(...conceptMapProviders.filter(p => !first(p)));
    await provider.applyTHOPrecedence();

    // bind UCUM common value set. The library's UCUM factories are shared by every endpoint, and
    // each endpoint has its own ucum-common (R4's and R5's differ), so the endpoint gets its own
    // copy of each factory to hold its common units - the shared one is never changed
    let vs = await provider.findValueSet(null, "http://hl7.org/fhir/ValueSet/ucum-common", null);
    if (vs) {
      const copies = new Map();
      for (const [key, factory] of provider.codeSystemFactories) {
        if (factory instanceof UcumCodeSystemFactory) {
          if (!copies.has(factory)) {
            const copy = factory.cloneWithCommonUnits(vs);
            if (factory.namedOnly) {
              copy.namedOnly = true;
            }
            copies.set(factory, copy);
          }
          provider.codeSystemFactories.set(key, copies.get(factory));
        }
      }
    }
    return provider;
  }

  /**
   * Gets the list of FHIR packages for a specific version
   * @param {string} fhirVersion - FHIR version
   * @returns {string} Package Id
   * @private
   */
  #getFhirPackagesForVersion(ver) {
    if (VersionUtilities.isR3Ver(ver)) {
      return ["hl7.fhir.r3.core"];
    }
    if (VersionUtilities.isR4Ver(ver) ||VersionUtilities.isR4BVer(ver)) {
      return ["hl7.fhir.r4.core"];
    }
    if (VersionUtilities.isR5Ver(ver)) {
      return ["hl7.fhir.r5.core"];
    }
    throw new Error(`Unsupported FHIR version: ${ver}. Supported versions: R3, R4, R5`);
  }

  /**
   * Every loaded resource is served in the id space of the provider that loaded it: its id is
   * the provider's spaceId, '-', and the id it had in its source (see
   * tx/library/resource-ids.js). The spaceId is the prefix the library YAML gives for the
   * provider's source, or, if it gives none, a number - the next one, counting providers of
   * the same kind, that the YAML doesn't use as a prefix. Numbers depend on the order of the
   * sources, so a source whose ids should stay the same when the YAML changes needs a prefix.
   *
   * (Code system factories don't have ids - they are not available directly.)
   */
  assignIds() {
    for (const providers of [this.codeSystemProviders, this.valueSetProviders, this.conceptMapProviders]) {
      let n = 0;
      for (const provider of providers) {
        let spaceId = this.#sourcePrefixes.get(provider);
        if (!spaceId) {
          do {
            n++;
          } while (this.#givenPrefixes.has(String(n)));
          spaceId = String(n);
        }
        provider.assignIds(spaceId);
      }
    }
  }

  async close() {
    for (let csp of this.codeSystemProviders) {
      csp.close();
    }
    for (let csp of this.codeSystemFactories.values()) {
      csp.close();
    }
    for (let vsp of this.valueSetProviders) {
      vsp.close();
    }
    for (let cmp of this.conceptMapProviders) {
      cmp.close();
    }
    for (const set of this.restProviderSets.values()) {
      for (const p of [set.codeSystems, set.valueSets, set.conceptMaps]) {
        p.close();
      }
    }
    if (this.mappingsProviderSet) {
      void this.mappingsProviderSet.codeSystems.close();
    }
  }

}

// a path, as rest endpoints and tx endpoints are compared: no trailing slash
function restPathKey(p) {
  return String(p || '').trim().replace(/\/+$/, '');
}

module.exports = { Library };