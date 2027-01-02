/**
 * Checks a FHIRsmith configuration without starting anything: `node server.js --check` (or
 * -t, as nginx has it), and `node cluster.js --check`. Synchronous, and with no side effects:
 * no folder is made, no database is opened, nothing is fetched. One exception: a check that
 * fails (run from the command line: runCheck) adds its errors and warnings to the server's log
 * file, if the log folder is there - as systemd's ExecStartPre the check is why the server didn't
 * start, and the server's log is where that is looked for.
 *
 * What is checked:
 *  - config.json reads (JSON with comments: library/utils/config-reader.js)
 *  - every setting is one FHIRsmith knows: an unknown one is a warning (a typo is otherwise
 *    silently ignored). Keys starting with "_" or "x-" are taken to be parked on purpose
 *  - settings that have been replaced are errors, naming the replacement
 *  - types, ranges and allowed values (ports, sizes, cron schedules, enums)
 *  - settings the server sets itself (e.g. modules.tx.clusterRole) are not in the file
 *  - for enabled modules: files the configuration names exist (the tx library yml, the SHL
 *    certificates, the publisher's GitHub App key), and the library yml parses and its
 *    sources are well formed, with unique id prefixes
 *  - the data folder exists and is writable (or can be made), and so is its logs folder
 *  - the environment: the Node.js version, and the native SQLite modules load
 *
 * Disabled modules are checked only for being an object: their settings aren't read.
 *
 * @module library/server/config-check
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '../..');

// ---------------------------------------------------------------------------------------------
// the report

class Report {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.notes = [];
  }

  error(where, message) {
    this.errors.push({ where, message });
  }

  warn(where, message) {
    this.warnings.push({ where, message });
  }

  note(where, message) {
    this.notes.push({ where, message });
  }

  get ok() {
    return this.errors.length === 0;
  }

  /**
   * nginx -t style: one line a problem, then a verdict
   * @param {string} configPath
   * @returns {string}
   */
  format(configPath) {
    const line = (level, e) => `fhirsmith: [${level}] ${e.where ? e.where + ': ' : ''}${e.message}`;
    const lines = [
      ...this.notes.map(e => line('info', e)),
      ...this.warnings.map(e => line('warn', e)),
      ...this.errors.map(e => line('error', e))
    ];
    const counts = `${this.errors.length} error${this.errors.length === 1 ? '' : 's'}, ` +
      `${this.warnings.length} warning${this.warnings.length === 1 ? '' : 's'}`;
    lines.push(this.ok
      ? `fhirsmith: the configuration file ${configPath} test is successful (${counts})`
      : `fhirsmith: the configuration file ${configPath} test failed (${counts})`);
    return lines.join('\n');
  }
}

// ---------------------------------------------------------------------------------------------
// the specification of the settings. Each setting is one of these; every one may be absent,
// and null (the default) unless it says required

const bool = (o = {}) => ({ t: 'bool', ...o });
const num = (o = {}) => ({ t: 'num', ...o }); // min, max, above (exclusive), int, values
const int = (o = {}) => ({ t: 'num', int: true, ...o });
const count = (o = {}) => int({ min: 0, ...o }); // 0 is usually "no limit"
const positive = (o = {}) => num({ above: 0, ...o });
const port = (o = {}) => int({ min: 1, max: 65535, ...o });
const str = (o = {}) => ({ t: 'str', ...o }); // values, pattern, nonEmpty
const url = (o = {}) => str({ pattern: /^https?:\/\/\S+$/, patternText: 'an http(s) URL', ...o });
const cron = (o = {}) => ({ t: 'cron', ...o });
const arr = (of, o = {}) => ({ t: 'arr', of, ...o });
const obj = (keys, o = {}) => ({ t: 'obj', keys, ...o }); // open: any other key is fine
const map = (of, o = {}) => ({ t: 'map', of, ...o }); // an object whose keys are names chosen by the user
const any = (o = {}) => ({ t: 'any', ...o });
const either = (...specs) => ({ t: 'either', specs });
// a MySQL database's TLS settings (mysql.md): true, or the files and whether the host name is checked
const mysqlSsl = () => either(bool(), obj({
  caFile: str({ nonEmpty: true }),
  certFile: str({ nonEmpty: true }),
  keyFile: str({ nonEmpty: true }),
  verifyHostname: bool()
}));
const retired = (message) => ({ t: 'retired', message });
// a setting the server no longer reads: a warning, so a configuration from before still runs
const obsolete = (message) => ({ t: 'obsolete', message });
const NO_LOGIN = 'is no longer used: users and logins are the server\'s ("auth" - library/security/auth/README.md)';
const internal = () => ({ t: 'internal' }); // set by the server itself
const custom = (check) => ({ t: 'custom', check }); // (value, where, report) => void

const LOG_LEVELS = ['error', 'warn', 'info', 'debug', 'verbose'];

const validatorSpec = obj({
  enabled: bool(),
  version: str({ nonEmpty: true }),
  txServer: str(),
  txLog: str(),
  port: port(),
  packages: arr(str({ nonEmpty: true })),
  timeout: positive(),
  autoLoadPackages: bool(),
  profiles: arr(str({ nonEmpty: true })),
  jar: str()
});

const rateLimitWindow = obj({ windowMinutes: positive(), max: count() });

// an email address (server.administratorEmail), as server.js checks it
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SERVER = obj({
  port: port(),
  // who to ask (the tx module names it when it refuses a special code system): required to run tx
  administratorEmail: str({ pattern: EMAIL, patternText: 'an email address' }),
  cors: any(), // handed to the cors package as is
  maxBodyMB: positive(),
  webBase: str(),
  staticMaxAge: count(), // seconds browsers keep static files
  unavailablePages: str(), // the folder nginx shows its 502 pages from (unavailable-pages.js)
  trustProxy: any(), // Express's "trust proxy": true, a number, an address list...
  htmlBotChallenge: obj({
    enabled: bool(),
    difficulty: int({ min: 1, max: 28 }),
    cookieTtlSeconds: int({ min: 60 }),
    cookieName: str({ pattern: /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/, patternText: 'a valid HTTP cookie name' }),
    protectedPathPattern: custom((value, where, report) => {
      if (typeof value !== 'string' || value.length === 0) {
        report.error(where, 'must be a non-empty regular expression string');
        return;
      }
      try {
        new RegExp(value);
      } catch (e) {
        report.error(where, `is not a valid regular expression: ${e.message}`);
      }
    }),
    exemptPaths: arr(str({ nonEmpty: true }))
  }),
  memory: obj({
    rejectFraction: num({ above: 0, max: 1 }),
    abortFraction: num({ above: 0, max: 1 }),
    trimAllocator: bool(),
    group: internal()
  }),
  // cluster.md, "Configuration" and "Options"
  cluster: obj({
    workers: count(),
    cores: int({ min: 1 }),
    workerRule: str({ nonEmpty: true }),
    memoryHeadroomGB: num({ min: 0 }),
    masterServesTx: bool(),
    internalPort: port(),
    bindAddress: str({ nonEmpty: true }),
    drainSeconds: num({ min: 0 }),
    maxOutstanding: count(),
    queueSeconds: num({ min: 0 }),
    ownerQueueSeconds: num({ min: 0 }),
    cooldownSeconds: num({ min: 0 }),
    upstreamTimeoutSeconds: num({ min: 0 }),
    writeTimeoutSeconds: num({ min: 0 }),
    maxStartFailures: count(),
    recycleSeconds: num({ min: 0 }),
    fastLaneExtra: count(),
    normalMinSlots: count(),
    fastLaneMaxBytes: count(),
    heavyLaneMinBytes: count(),
    heavyLaneProcesses: count(),
    heavyLaneXml: bool(),
    statusSeconds: positive(),
    sharedCache: bool(),
    sharedCacheMaxMB: num({ min: 0 }),
    cacheAffinity: bool(),
    sharedClosure: bool(),
    // the modules the workers run besides tx (library/cluster/role.js)
    workerModules: arr(str({ values: ['tx', 'rest'] }))
  })
});

// the modules' panels on the home page (server.js, modulePanels): homePage.order and
// homePage.modules name them so
const HOME_MODULES = ['packages', 'keys', 'xig', 'shl', 'vcl', 'registry', 'publisher', 'ext-tracker', 'mappings', 'testing', 'tester', 'ips', 'rest', 'tracker', 'folder', 'tx'];
const HOME_PANEL = obj({ title: str({ nonEmpty: true }), description: str({ nonEmpty: true }), hide: bool() });

const TOP = obj({
  hostName: str(),
  sponsorMessage: str(),
  homePage: obj({
    order: arr(str({ values: HOME_MODULES })),
    modules: obj(Object.fromEntries(HOME_MODULES.map(m => [m, HOME_PANEL])))
  }),
  server: SERVER,
  stats: obj({ enabled: bool(), database: str({ nonEmpty: true }), intervalMinutes: positive(), sampleSeconds: positive() }),
  npmAudit: obj({ enabled: bool(), intervalHours: positive(), url: url(), latestUrl: url(), timeout: positive() }),
  email: obj({
    host: str({ nonEmpty: true, required: true }),
    port: port(),
    secure: bool(),
    user: str(),
    password: str(),
    from: str({ nonEmpty: true })
  }),
  dailyReport: obj({ enabled: bool(), to: either(str({ nonEmpty: true }), arr(str({ nonEmpty: true }))) }),
  // the one login system (library/security/auth)
  auth: obj({
    database: str({ nonEmpty: true }),
    sessionSecret: str({ nonEmpty: true }),
    administrators: arr(str({ pattern: /^(github:[A-Za-z0-9-]{1,39}|github:#\d+|google:#\S+|hl7:#[A-Za-z0-9]+|((google|hl7):)?[^\s@]+@[^\s@]+)$/, patternText: 'an email address, github:{name}, google:{email}, hl7:{email}, or {provider}:#{id}' })),
    publicUrl: url(),
    github: obj({ clientId: str({ nonEmpty: true, required: true }), clientSecret: str({ nonEmpty: true, required: true }), callbackUrl: url() }),
    google: obj({ clientId: str({ nonEmpty: true, required: true }), clientSecret: str({ nonEmpty: true, required: true }), callbackUrl: url() }),
    // HL7's member portal (Salesforce); issuer only to point at another site, e.g. a sandbox
    hl7: obj({ clientId: str({ nonEmpty: true, required: true }), clientSecret: str({ nonEmpty: true, required: true }), callbackUrl: url(), issuer: url() }),
    cookieSecure: bool(),
    sessionHours: positive(),
    linkMinutes: int({ min: 1 }),
    loginAttemptsPerWindow: count(),
    requestsPerMinute: positive(),
    afterLogout: str({ pattern: /^\/(?![/\\])\S*$/, patternText: 'a path on this server, starting with /' }),
    bcryptCost: int({ min: 4, max: 15 }),
    loginForExpensive: bool(),
    anonymousMaxRows: int({ min: 1 }),
    loginForOldTools: either(bool(), str({ pattern: /^\d+\.\d+(\.\d+)?$/, patternText: 'a version, such as "7.0.8"' })),
    loginForOtherClients: bool(),
    scim: bool()
  }),
  // the key store (library/security/keystore)
  keystore: obj({
    enabled: bool(),
    database: str({ nonEmpty: true }),
    privateDatabase: str({ nonEmpty: true }),
    uploadAllowance: count(),
    uploadsPerDay: count(),
    createsPerDay: count(),
    rsaBits: int({ values: [2048, 3072, 4096] })
  }),
  // FHIRsmith as a SMART on FHIR client (library/security/smart)
  smart: obj({
    enabled: bool(),
    database: str({ nonEmpty: true }),
    allowPrivateAddresses: bool(),
    timeout: count(),
    scope: str({ nonEmpty: true })
  }),
  accessibility: obj({ checkPanel: bool() }),
  // posting this server's existence to the server tracker (library/server/tracker-post.js)
  tracker: obj({ post: bool(), url: url() }),
  logging: obj({
    level: str({ values: LOG_LEVELS }),
    console: bool(),
    consoleErrors: bool(),
    maxFiles: count(),
    maxSize: either(count(), str({ pattern: /^\d+\s*[kmg]?b?$/i, patternText: 'a size such as "50m"' })),
    flushInterval: positive(),
    flushSize: int({ min: 1 }),
    logDir: str({ nonEmpty: true }),
    stallReportSeconds: num({ min: 0 })
  }),
  modules: any() // checked module by module, below
});

const MODULES = {
  shl: obj({
    enabled: bool(),
    database: str({ nonEmpty: true }),
    password: obsolete('is no longer used: /shl/create is for users with the shl "create" role (an API token), and the ips module'),
    // "any": any logged in account may make, sign and validate links, not only the "create" role
    users: str({ values: ['any', 'role'] }),
    // relative to the data folder's shl directory
    certificates: obj({ certFile: str({ nonEmpty: true }), keyFile: str({ nonEmpty: true }), kid: str() }),
    vhl: obj({ issuer: str() }),
    cleanup: obj({ schedule: cron() }),
    validator: validatorSpec
  }),
  vcl: obj({ enabled: bool() }),
  xig: obj({ enabled: bool(), autoUpdate: bool(), updateToken: obsolete('is no longer used: the server\'s administrators start an update - on /xig/stats, logged in, or with an API token (POST /xig/update)'), connections: int({ min: 1 }), baseUrl: str({ nonEmpty: true }), listCacheMB: num({ min: 0 }) }),
  packages: obj({
    enabled: bool(),
    database: str({ nonEmpty: true, required: true }),
    readConnections: int({ min: 0 }),
    mirrorPath: str(),
    bucketPath: str(),
    masterUrl: str({ nonEmpty: true }),
    crawlToken: obsolete('is no longer used: an administrator, logged in, starts a crawl on /packages/log'),
    localFeedDirs: arr(str({ nonEmpty: true })),
    allowPrivateAddresses: bool(),
    crawler: obj({
      enabled: bool(),
      schedule: cron(),
      maxDownloadMB: positive(),
      maxUnpackedMB: positive(),
      maxFileMB: positive(),
      maxFiles: int({ min: 1 }),
      maxFeedMB: positive(),
      maxRequestSeconds: positive(),
      signatures: str({ values: ['ignore', 'check', 'require'] })
    }),
    npmSigning: obj({ enabled: bool(), keyFile: str({ nonEmpty: true }) }),
    feedCheck: obj({ enabled: bool(), maxItems: int({ min: 1 }), maxTotalMB: positive(), keepMinutes: positive() }),
    npmCheck: obsolete('is no longer used: the npm registry check is part of the tester module now (/tester?kind=npm), and its settings are modules.tester.npm')
  }),
  registry: obj({
    enabled: bool(),
    masterUrl: url(),
    releasesUrl: url(),
    crawlInterval: positive(),
    timeout: positive(),
    userAgent: str(),
    apiKeys: map(str()),
    oauth: map(obj({ tokenEndpoint: url({ required: true }), clientId: str({ required: true }), clientSecret: str({ required: true }), scope: str() })),
    maxResponseMB: positive(),
    maxRequestSeconds: positive(),
    uptimeWindowDays: positive(),
    uptimeRetentionDays: positive(),
    allowPrivateAddresses: bool(),
    security: obj({
      required: bool(),
      database: str({ nonEmpty: true }),
      apiToken: obsolete('is no longer a credential (the API stays closed while it is set): set required, and give the clients\' users the registry "member" role and an API token'),
      users: obsolete('is no longer used (the API stays closed while it is set): users and logins are the server\'s ("auth"); set required'),
      oidc: obj({
        issuer: url({ required: true }),
        audience: str({ required: true }),
        requiredScope: str(),
        jwksUri: url(),
        algorithms: arr(str({ nonEmpty: true }))
      }),
      failedAuthPerWindow: count()
    })
  }),
  publisher: obj({
    enabled: bool(),
    database: str({ nonEmpty: true, required: true }),
    sessionSecret: obsolete(NO_LOGIN),
    adminPassword: obsolete(NO_LOGIN),
    cookieSecure: obsolete(NO_LOGIN),
    loginAttemptsPerWindow: obsolete(NO_LOGIN),
    taskActionsPerMinute: count(),
    taskReadsPerMinute: count(),
    workspaceRoot: str({ nonEmpty: true, required: true }),
    igPublisherTimeoutMinutes: positive(),
    pollInterval: positive(),
    'large-file-archive': str({ nonEmpty: true }),
    'ig-registry-url': str({ nonEmpty: true }),
    'github-app': obj({
      'app-id': either(str({ nonEmpty: true }), int({ min: 1 })),
      'private-key': str({ nonEmpty: true, file: 'as given' }),
      installations: map(int({ min: 1 }))
    })
  }),
  // removed: serving a package's resources is the rest module's (load the package into an endpoint)
  npmprojector: obsolete('the npm projector module has been removed: the rest module serves FHIR resources, with the packages loaded into an endpoint (initialSettings.loadPackages)'),
  // removed: logging in with Google, Facebook or GitHub, and API keys, are the server's (library/security/auth)
  token: obsolete('the token module has been removed: logins (GitHub included) and API tokens are the server\'s ("auth")'),
  tx: obj({
    enabled: bool(),
    librarySource: str({ nonEmpty: true, required: true }),
    publishLibrarySource: bool(),
    // where npm: sources and the core packages come from (default packages2.fhir.org)
    packageServers: arr(url(), { nonEmpty: true }),
    // seconds a package server may take to answer for a package's versions (default: no limit)
    packageServerTimeout: positive(),
    // (how the classic SNOMED CT .cache files were loaded)
    snomed: obsolete('is no longer used: SNOMED CT is served from sqlite-v2 files (snomed-v2: sources)'),
    cacheTimeout: positive(),
    cacheMaxConcepts: count(),
    cacheMaxTotalConcepts: count(),
    cacheMaxConceptsLoggedIn: count(),
    cacheResendMaxConcepts: count(),
    cacheResendPrimary: bool(),
    uncachedMaxBodyMB: num({ min: 0 }),
    asyncParseMB: num({ min: 0 }),
    // more code systems that a client may send only with the upload-special-code-systems role
    specialCodeSystems: arr(str({ nonEmpty: true })),
    usageTrackerMaxCodes: count(),
    usageTrackerMaxCodeLength: count(),
    languageTagCacheSize: count(),
    filterMemoMaxConcepts: count(),
    eclCacheMaxConcepts: count(),
    eclTimeLimit: num({ min: 0 }), // seconds of SNOMED CT ECL a request may use; 0 = no limit
    instanceCode: str({ pattern: /^[A-Za-z0-9]{1,16}$/, patternText: '1-16 letters and digits' }),
    syndication: obj({ enabled: bool() }),
    closure: obj({
      enabled: bool(),
      database: str({ nonEmpty: true }),
      requireUuidNames: bool(),
      maxTables: count(),
      maxConceptsPerTable: count(),
      maxConceptsPerRequest: count(),
      maxEntriesPerTable: count(),
      maxEntriesPerRequest: count(),
      maxConfigSize: count(),
      maxQueue: count(),
      lockTimeout: num({ min: 0 }),
      retentionDays: positive()
    }),
    expansionCacheSize: count(),
    expansionCacheMemoryThreshold: num({ min: 0 }),
    expansionCacheMaxCodes: count(),
    expansionCacheMinMs: num({ min: 0 }),
    xmlCacheMB: num({ min: 0 }),
    textIndexStore: either(bool(), str({ nonEmpty: true })), // false: not used; or the file to use
    rawUploadCacheMB: num({ min: 0 }),
    xmlConverter: str({ values: ['legacy', 'model', 'compare'] }),
    // the caches page's actions (/caches) are for the server's administrators
    adminPassword: obsolete('is no longer used: the server\'s administrators, logged in, empty the caches'),
    loincConnections: obsolete('is no longer used: LOINC is served from a sqlite-v2 file (loinc-v2: source)'),
    // an include that names a code the code system doesn't have: an error, rather than a warning
    errorsForInvalidCodes: bool(),
    // a ConceptMap element that names a value set: match codes against it
    conceptMapValueSetMatching: bool(),
    // the expansion limits: checked together below (TXModule.expansionLimits)
    internalLimit: int({ min: 1 }),
    externalLimit: int({ min: 1 }),
    walkLimit: int({ min: 1 }),
    operationTimeLimit: positive(),
    slowRequestSeconds: num({ min: 0 }),
    consoleErrors: bool(),
    telnetErrors: bool(),
    pruneTerminologyCache: bool(),
    // a browser for an endpoint's code systems and concept maps, at <endpoint>/browse (tx/view/README.md)
    view: obj({ enabled: bool(), endpoint: str({ pattern: /^\/\S*$/, patternText: 'a path starting with /' }), file: str({ nonEmpty: true }), maxClosurePerConcept: positive(), baseUrl: url() }),
    endpoints: arr(obj({
      path: str({ required: true, pattern: /^\/\S*$/, patternText: 'a path starting with /' }),
      fhirVersion: either(str({ required: true, nonEmpty: true }), num()),
      context: any()
    }), { required: true }),
    ecosystem: custom(checkEcosystem),
    vsacCfg: custom(checkVsacCfg),
    // what the server says about itself (metadata, TerminologyCapabilities)
    baseUrl: str(),
    host: str(),
    softwareName: str(),
    name: str(),
    title: str(),
    description: str(),
    contact: any(),
    contactUrl: str(),
    releaseDate: str(),
    ecosystemResolution: retired('replaced by modules.tx.ecosystem (see tx/README.md)'),
    ecosystemExcludedServers: retired('replaced by modules.tx.ecosystem.excludedServers (see tx/README.md)'),
    // set from server.cluster when the server runs with a role (library/cluster/role.js)
    clusterRole: internal(),
    sharedCache: internal(),
    sharedCacheMaxBytes: internal(),
    sharedClosure: internal()
  }),
  folder: obj({
    enabled: bool(),
    folders: arr(obj({ name: str({ nonEmpty: true }), folder: str({ nonEmpty: true, required: true }), url: str({ required: true }), enabled: bool() }))
  }),
  // the server tracker's receiving end (tracker/readme.md)
  tracker: obj({ enabled: bool(), file: str({ nonEmpty: true }), keepHours: positive(), maxServers: int({ min: 1 }), postsPerHour: count() }),
  'ext-tracker': obj({ enabled: bool(), database: str({ nonEmpty: true }), url: str({ nonEmpty: true }), token: str(), connections: int({ min: 1 }) }),
  // mappings/readme.md: MySQL only
  mappings: obj({
    enabled: bool(),
    database: obj({
      // optional: the rest module's database settings have it, and these are written the same way
      type: str({ values: ['mysql'] }),
      host: str({ nonEmpty: true }),
      port: port(),
      socketPath: str({ nonEmpty: true }),
      database: str({ nonEmpty: true, required: true }),
      user: str({ nonEmpty: true, required: true }),
      password: retired('MySQL passwords don\'t go in config.json: use passwordEnv (an environment variable) or passwordFile'),
      passwordEnv: str({ nonEmpty: true }),
      passwordFile: str({ nonEmpty: true }),
      ssl: mysqlSsl(),
      serverPublicKeyFile: str({ nonEmpty: true }),
      allowPublicKeyRetrieval: bool(),
      connections: int({ min: 1 })
    }),
    tasks: obj({ pollSeconds: positive(), staleSeconds: positive(), concurrency: int({ min: 1 }) }),
    // the largest upload, and file read from a package (MB)
    maxUploadMB: positive(),
    // the largest closure a version may have, in rows a concept
    maxClosurePerConcept: positive(),
    // the tx endpoint (an R5 one on this server) that publishes its code systems
    txServer: str({ nonEmpty: true })
  }),
  testing: obj({
    enabled: bool(),
    database: str({ nonEmpty: true }),
    requireToken: bool(),
    token: obsolete('is no longer a credential (posting stays closed while it is set): set requireToken, and give the submitters\' users the testing "submit" role and an API token'),
    tokenHeader: str({ nonEmpty: true }),
    adminToken: obsolete('is no longer used: deleting needs an API token of a user with the testing "delete-reports" role'),
    adminPassword: obsolete(NO_LOGIN),
    sessionSecret: obsolete(NO_LOGIN),
    cookieSecure: obsolete(NO_LOGIN),
    maxSize: int({ min: 1 }),
    rateLimit: rateLimitWindow,
    retentionDays: positive()
  }),
  tester: obj({
    enabled: bool(),
    database: str({ nonEmpty: true }),
    allowPrivateAddresses: bool(),
    keepDays: positive(),
    detailDays: positive(),
    reportServer: url(),
    reportTokenEnv: str({ nonEmpty: true }),
    reportTokenFile: str({ nonEmpty: true }),
    reportTokenHeader: str({ nonEmpty: true }),
    packageServers: arr(url()),
    npm: obj({
      enabled: bool(),
      requestTimeout: positive(),
      maxDownloadMB: positive(),
      control: either(bool(), obj({ registry: url(), package: str({ nonEmpty: true }), version: str({ nonEmpty: true }) }))
    }),
    tx: obj({
      enabled: bool(),
      jar: str({ nonEmpty: true }),
      port: int({ min: 1 }),
      idleMinutes: positive(),
      limitMinutes: positive(),
      timeout: positive(),
      testsVersion: str({ nonEmpty: true })
    }),
    ipa: obj({
      enabled: bool(),
      jar: str({ nonEmpty: true }),
      port: int({ min: 1 }),
      idleMinutes: positive(),
      limitMinutes: positive(),
      timeout: positive(),
      txServer: url(),
      packages: arr(str({ nonEmpty: true }))
    })
  }),
  ips: obj({
    enabled: bool(),
    database: str({ nonEmpty: true }),
    // where the R4 core package the reports run on comes from (default packages2.fhir.org)
    packageServers: arr(url()),
    adminUsername: obsolete(NO_LOGIN),
    adminPassword: obsolete(NO_LOGIN),
    // only for the projects' AI keys, if there is no aiKeySecret: they were encrypted with it
    sessionSecret: str({ nonEmpty: true }),
    cookieSecure: obsolete(NO_LOGIN),
    loginAttemptsPerWindow: obsolete(NO_LOGIN),
    maxSize: int({ min: 1 }),
    rateLimit: obj({ windowMinutes: positive(), max: count(), lookupMax: count() }),
    processing: obj({ enabled: bool(), intervalSeconds: positive() }),
    // signing documents (the source view's Sign choices): how far apart the system signs for any one address
    signing: obj({ systemSeconds: num({ min: 0 }) }),
    txServer: str({ nonEmpty: true }),
    summarySource: str({ values: ['modified', 'original'] }),
    reports: obj({ database: str({ nonEmpty: true }), package: str({ nonEmpty: true }), profile: str({ nonEmpty: true }), queryTimeoutSeconds: positive(), maxRows: int({ min: 1 }), csvMaxRows: int({ min: 1 }), buildBudgetMs: positive() }),
    ai: obj({
      provider: str({ values: ['openai', 'anthropic'] }),
      model: str({ nonEmpty: true }),
      apiKey: str({ nonEmpty: true }),
      baseUrl: url(),
      dailyCap: count(),
      maxBytes: int({ min: 1 }),
      maxTokens: int({ min: 1 }),
      timeout: positive(),
      sendNarrative: bool(),
      prices: map(obj({ input: num({ min: 0 }), output: num({ min: 0 }) }))
    }),
    aiKeySecret: str({ nonEmpty: true }),
    shl: obj({ server: str({ nonEmpty: true }), token: str({ nonEmpty: true }), password: obsolete('is no longer used: an SHL server elsewhere takes a token (an API token there with the shl "create" role); this server\'s own needs nothing'), days: positive(), viewer: str() }),
    viewer: obj({
      enabled: bool(),
      keepMinutes: positive(),
      allowPrivateAddresses: bool(),
      timeout: positive(),
      maxMB: positive(),
      recipient: str({ nonEmpty: true }),
      trustOwnShl: bool(),
      trust: arr(obj({ kid: str({ nonEmpty: true }), name: str(), certFile: str({ nonEmpty: true }), certificate: str({ nonEmpty: true }) }))
    }),
    summary: obj({
      servers: arr(obj({ name: str(), url: url({ required: true }), token: str({ nonEmpty: true }), username: str({ nonEmpty: true }), password: str() })),
      allowPrivateAddresses: bool(),
      timeout: positive(),
      maxMB: positive()
    }),
    validator: validatorSpec
  }),
  // rest/README.md: where each endpoint is and which database it uses; the rest of an
  // endpoint's settings are in its database
  rest: obj({
    enabled: bool(),
    packageServers: arr(url()),
    endpoints: arr(obj({
      path: str({ required: true, pattern: /^\/[A-Za-z0-9/_-]*$/, patternText: 'a path like /fhir/r4' }),
      fhirVersion: str({ pattern: /^\d+\.\d+(\.\d+)?(-[A-Za-z0-9.]+)?$/, patternText: 'a FHIR version like 4.0.1' }),
      baseUrl: url(),
      database: obj({
        type: str({ values: ['sqlite', 'mysql'], required: true }),
        file: str({ nonEmpty: true }),
        host: str({ nonEmpty: true }),
        port: port(),
        database: str({ nonEmpty: true }),
        user: str({ nonEmpty: true }),
        password: retired('MySQL passwords don\'t go in config.json: use passwordEnv (an environment variable) or passwordFile'),
        passwordEnv: str({ nonEmpty: true }),
        passwordFile: str({ nonEmpty: true }),
        socketPath: str({ nonEmpty: true }),
        ssl: mysqlSsl(),
        serverPublicKeyFile: str({ nonEmpty: true }),
        allowPublicKeyRetrieval: bool(),
        connections: int({ min: 1 })
      }, { required: true }),
      initialSettings: any(),
      types: any(),
      // rest/authorization: the administrator's scripts that say who may read and write what
      authorization: obj({
        scripts: arr(str({ nonEmpty: true })),
        default: str({ values: ['allow', 'deny'], required: true }),
        timeoutMs: int({ min: 1, max: 10000 }),
        track: bool()
      })
    }))
  })
};

// ---------------------------------------------------------------------------------------------
// checking a value against its specification

// settings whose values are secrets: what's wrong with one is said without its value (the startup
// check writes these messages to the server's log)
const SECRET_SETTING = /password|secret|token|apikey|api-key|private|credential/i;

/**
 * A value, for a message about it: never a secret's (by the setting's name, where), nor what is
 * inside an object or a list (which can hold secrets: an oauth entry's clientSecret, say)
 */
function describe(value, where = '') {
  if (Array.isArray(value)) {
    return 'a list';
  }
  if (value !== null && typeof value === 'object') {
    return 'an object';
  }
  if (SECRET_SETTING.test(where)) {
    return value === null ? 'null' : `a ${typeof value} (not shown)`;
  }
  return brief(value);
}

/** A value as it is, shortened: for what isn't a setting (an entry in the tx library) */
function brief(value) {
  const s = JSON.stringify(value);
  return s === undefined ? String(value) : s.length > 60 ? s.substring(0, 57) + '...' : s;
}

// The fields of a cron schedule as node-cron takes them: minute hour day-of-month month
// day-of-week, with an optional seconds field first. Checked here, not by node-cron, so the check
// doesn't depend on how (or whether) node-cron loads
const CRON_FIELDS = [
  { name: 'second', min: 0, max: 59 },
  { name: 'minute', min: 0, max: 59 },
  { name: 'hour', min: 0, max: 23 },
  { name: 'day-of-month', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12, names: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], base: 1 },
  { name: 'day-of-week', min: 0, max: 7, names: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], base: 0 }
];

/**
 * Why a cron schedule isn't one, or null: each field is *, a value, a range a-b, any of those
 * with /step, or a list of them separated by commas; months and weekdays may be names
 */
function cronProblem(schedule) {
  const parts = schedule.trim().split(/\s+/);
  if (parts.length !== 5 && parts.length !== 6) {
    return `is not a cron schedule: it has ${parts.length} field${parts.length === 1 ? '' : 's'}, not 5 (minute hour day-of-month month day-of-week), or 6 with seconds first`;
  }
  const fields = parts.length === 6 ? CRON_FIELDS : CRON_FIELDS.slice(1);
  for (let i = 0; i < parts.length; i++) {
    const f = fields[i];
    const number = (text) => {
      const lower = text.toLowerCase();
      if (f.names && f.names.includes(lower)) {
        return f.names.indexOf(lower) + f.base;
      }
      return /^\d+$/.test(text) ? Number(text) : NaN;
    };
    for (const item of parts[i].split(',')) {
      const m = /^(\*|[a-z0-9]+(?:-[a-z0-9]+)?)(?:\/(\d+))?$/i.exec(item);
      const bad = `is not a cron schedule: '${parts[i]}' is not a ${f.name} (${f.min}-${f.max}${f.names ? ' or a name' : ''})`;
      if (!m || (m[2] !== undefined && Number(m[2]) < 1)) {
        return bad;
      }
      if (m[1] !== '*') {
        const [from, to] = m[1].split('-').map(number);
        if (!(from >= f.min && from <= f.max) || (to !== undefined && !(to >= from && to <= f.max))) {
          return bad;
        }
      }
    }
  }
  return null;
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const parked = (key) => key.startsWith('_') || key.startsWith('x-');

/**
 * Whether a value fits a specification, as a reason why not (or null). For the specs that
 * aren't containers; containers are walked by check()
 */
function mismatch(value, spec) {
  switch (spec.t) {
    case 'bool':
      return typeof value === 'boolean' ? null : 'must be true or false';
    case 'num': {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return spec.int ? 'must be a whole number' : 'must be a number';
      }
      if (spec.int && !Number.isInteger(value)) {
        return 'must be a whole number';
      }
      if (spec.min !== undefined && value < spec.min) {
        return `must be at least ${spec.min}`;
      }
      if (spec.above !== undefined && value <= spec.above) {
        return `must be more than ${spec.above}`;
      }
      if (spec.max !== undefined && value > spec.max) {
        return `must be at most ${spec.max}`;
      }
      if (spec.values && !spec.values.includes(value)) {
        return `must be one of ${spec.values.join(', ')}`;
      }
      return null;
    }
    case 'str':
      if (typeof value !== 'string') {
        return 'must be a string';
      }
      if (spec.nonEmpty && !value.trim()) {
        return 'must not be empty';
      }
      if (spec.values && !spec.values.includes(value)) {
        return `must be one of ${spec.values.map(v => JSON.stringify(v)).join(', ')}`;
      }
      if (spec.pattern && !spec.pattern.test(value)) {
        return `must be ${spec.patternText}`;
      }
      return null;
    case 'cron':
      if (typeof value !== 'string' || !value.trim()) {
        return 'must be a cron schedule, e.g. "0 * * * *"';
      }
      return cronProblem(value);
    default:
      return null;
  }
}

/**
 * @param {*} value
 * @param {Object} spec
 * @param {string} where - the setting's path, e.g. modules.tx.cacheTimeout
 * @param {Report} report
 */
function check(value, spec, where, report) {
  if (value === undefined || value === null) {
    if (spec.required) {
      report.error(where, 'is required');
    }
    return;
  }
  switch (spec.t) {
    case 'any':
      return;
    case 'internal':
      report.error(where, 'is set by the server itself, and can\'t be set in config.json');
      return;
    case 'retired':
      report.error(where, spec.message);
      return;
    case 'obsolete':
      report.warn(where, spec.message);
      return;
    case 'custom':
      spec.check(value, where, report);
      return;
    case 'either': {
      if (spec.specs.some(s => fits(value, s))) {
        // check the one it fits, for the details of containers
        check(value, spec.specs.find(s => fits(value, s)), where, report);
      } else {
        report.error(where, `${spec.specs.map(s => mismatch(value, s) || 'must be ' + kindName(s)).join(', or ')}, not ${describe(value, where)}`);
      }
      return;
    }
    case 'arr':
      if (!Array.isArray(value)) {
        report.error(where, `must be a list, not ${describe(value, where)}`);
        return;
      }
      if (spec.nonEmpty && value.length === 0) {
        report.error(where, 'must not be empty');
        return;
      }
      value.forEach((item, i) => check(item, spec.of, `${where}[${i}]`, report));
      return;
    case 'map':
      if (!isObject(value)) {
        report.error(where, `must be an object, not ${describe(value, where)}`);
        return;
      }
      for (const [k, v] of Object.entries(value)) {
        check(v, spec.of, `${where}.${k}`, report);
      }
      return;
    case 'obj':
      if (!isObject(value)) {
        report.error(where, `must be an object, not ${describe(value, where)}`);
        return;
      }
      for (const [k, s] of Object.entries(spec.keys)) {
        check(value[k], s, `${where}.${k}`, report);
      }
      if (!spec.open) {
        for (const k of Object.keys(value)) {
          if (!(k in spec.keys) && !parked(k)) {
            report.warn(`${where}.${k}`, unknownSetting(k, Object.keys(spec.keys)));
          }
        }
      }
      return;
    default: {
      const why = mismatch(value, spec);
      if (why) {
        report.error(where, `${why}, not ${describe(value, where)}`);
      }
    }
  }
}

function fits(value, spec) {
  if (spec.t === 'obj' || spec.t === 'map') {
    return isObject(value);
  }
  if (spec.t === 'arr') {
    return Array.isArray(value);
  }
  return mismatch(value, spec) === null;
}

function kindName(spec) {
  return { obj: 'an object', map: 'an object', arr: 'a list' }[spec.t] || 'something else';
}

const vsacCfgSpec = obj({
  enabled: bool(),
  apiKey: str({ nonEmpty: true }),
  baseUrl: url(),
  refreshIntervalHours: positive(),
  timeoutMs: positive(),
  resync: bool(),
  resyncPassword: obsolete('is no longer used: the server\'s administrators, logged in, can resync a ValueSet (resync: false turns it off)'),
  valueSetCacheMB: num({ min: 0 }),
  cluster: internal() // leader or follower, from the role
});

/**
 * modules.tx.vsacCfg: an apiKey is needed unless enabled is false (then VSAC isn't loaded,
 * whether or not the library names it, and the rest is ignored)
 */
function checkVsacCfg(value, where, report) {
  if (value === undefined) {
    return;
  }
  check(value, vsacCfgSpec, where, report);
  if (isObject(value) && value.enabled !== false && (value.apiKey === undefined || value.apiKey === null)) {
    report.error(`${where}.apiKey`, 'is required (or set enabled: false, so that VSAC isn\'t loaded)');
  }
}

function checkEcosystem(value, where, report) {
  try {
    // as the tx module checks it at startup
    require('../../tx/ecosystem-resolver').EcosystemResolver.checkConfig(value);
  } catch (error) {
    report.error(where, error.message.replace(/^modules\.tx\.ecosystem:\s*/, ''));
  }
  if (isObject(value)) {
    const known = ['use', 'registry', 'allowPrivateAddresses', 'excludedServers', 'excludedPatterns', 'apiKeys', 'oauth'];
    for (const k of Object.keys(value)) {
      if (!known.includes(k) && !parked(k)) {
        report.warn(`${where}.${k}`, unknownSetting(k, known));
      }
    }
  }
}

/** Levenshtein distance, case-insensitive */
function distance(a, b) {
  a = a.toLowerCase();
  b = b.toLowerCase();
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

function unknownSetting(key, known) {
  const close = known
    .filter(k => k !== key)
    .map(k => ({ k, d: distance(key, k) }))
    .filter(x => x.d <= Math.max(1, Math.floor(key.length / 4)))
    .sort((x, y) => x.d - y.d)[0];
  return close
    ? `is not a setting FHIRsmith knows: did you mean ${close.k}? It is ignored`
    : 'is not a setting FHIRsmith knows: it is ignored';
}

// ---------------------------------------------------------------------------------------------
// beyond the shape: the files the configuration names, the folders the server writes to

/** The data folder, as library/server/folder-setup.js finds it - without making it */
function dataDir(env) {
  return path.resolve(env.FHIRSMITH_DATA_DIR || path.join(ROOT, '..', 'data'));
}

/** The nearest folder that exists at or above p */
function existingAncestor(p) {
  let dir = p;
  while (!fs.existsSync(dir)) {
    const up = path.dirname(dir);
    if (up === dir) {
      return null;
    }
    dir = up;
  }
  return dir;
}

function checkWritableFolder(dir, where, report, what) {
  if (fs.existsSync(dir)) {
    let stat;
    try {
      stat = fs.statSync(dir);
    } catch (error) {
      report.error(where, `${what} ${dir} can't be read: ${error.message}`);
      return;
    }
    if (!stat.isDirectory()) {
      report.error(where, `${what} ${dir} is not a folder`);
      return;
    }
    try {
      fs.accessSync(dir, fs.constants.W_OK);
    } catch {
      report.error(where, `${what} ${dir} is not writable by this user`);
    }
    return;
  }
  const parent = existingAncestor(dir);
  try {
    fs.accessSync(parent, fs.constants.W_OK);
    report.note(where, `${what} ${dir} doesn't exist yet: the server will make it`);
  } catch {
    report.error(where, `${what} ${dir} doesn't exist, and can't be made (${parent} is not writable by this user)`);
  }
}

function checkFile(file, where, report, what) {
  if (!fs.existsSync(file)) {
    report.error(where, `${what} ${file} doesn't exist`);
    return false;
  }
  try {
    fs.accessSync(file, fs.constants.R_OK);
  } catch {
    report.error(where, `${what} ${file} is not readable by this user`);
    return false;
  }
  return true;
}

const SOURCE_TYPES = ['internal', 'ucum', 'ndc', 'unii', 'icd11',
  'sqlite-v2', 'snomed-v2', 'loinc-v2', 'rxnorm-v2', 'ndc-v2', 'unii-v2', 'cpt-v2', 'omop-v2',
  // the same as snomed-v2, loinc-v2, rxnorm-v2, omop-v2
  'snomed', 'loinc', 'rxnorm', 'omop',
  'npm', 'npm/cs', 'url', 'url/cs', 'ocl', 'folder', 'file'];

// the source types that load no code system version of their own (resources, or the internal
// code systems), which ? (used only when named) can't mark
const NOT_NAMED_ONLY = ['internal', 'npm', 'npm/cs', 'url', 'url/cs', 'folder', 'file'];

/**
 * The tx library yml: it parses, has a base url, and its sources are type[!|?]:details[=prefix]
 * with a known type and a valid, unique prefix (as Library.load checks them, before it loads
 * anything); folder: and file: sources exist
 */
/**
 * A library file that's in the terminology cache, where a sqlite-v2 terminology file is expected,
 * and isn't one (one that isn't there yet, or is only partly downloaded, is downloaded at
 * start-up: nothing to check)
 */
function checkSqliteV2File(type, details, cacheDir, here, report) {
  const { classicFileHint, isNotV2FileError } = require('../../tx/library/terminology-file-sources');
  // first|second: the first if it's there, else the second
  const name = details.split('|').map(n => n.trim()).find(n => n && path.basename(n) === n && fs.existsSync(path.join(cacheDir, n)));
  if (!name) {
    return;
  }
  const file = path.join(cacheDir, name);
  if (fs.existsSync(file + '.downloading')) {
    // what a download that didn't finish left (Library.getOrDownloadFile): fetched again at start-up
    return;
  }
  let db = null;
  try {
    const Database = require('../sql/better-sqlite3');
    db = new Database(file, { readonly: true, fileMustExist: true });
    require('../../tx/sqlite-v2/store').checkFormat(db, file);
  } catch (e) {
    const hint = isNotV2FileError(e) ? classicFileHint(type) : '';
    report.error(here, hint ? `${file} is not a sqlite-v2 terminology file (${e.message}). ${hint}` : e.message);
  } finally {
    if (db) {
      db.close();
    }
  }
}

function checkLibrary(file, where, report, cacheDir = null) {
  let library;
  try {
    library = require('yaml').parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    report.error(where, `the library ${file} can't be read: ${error.message}`);
    return;
  }
  if (!isObject(library)) {
    report.error(where, `the library ${file} is not a YAML map (base:, sources:)`);
    return;
  }
  if (!isObject(library.base) || typeof library.base.url !== 'string' || !library.base.url) {
    report.error(where, `the library ${file} has no base: url: (where the databases are downloaded from)`);
  }
  if (!Array.isArray(library.sources) || library.sources.length === 0) {
    report.error(where, `the library ${file} has no sources:`);
    return;
  }
  const { checkIdPrefix } = require('../../tx/library/resource-ids');
  const prefixes = new Map();
  for (const source of library.sources) {
    const here = `${where} (${path.basename(file)}: ${typeof source === 'string' ? source : brief(source)})`;
    if (typeof source !== 'string') {
      report.error(here, 'a source must be a string, type:details');
      continue;
    }
    const colon = source.indexOf(':');
    if (colon < 0) {
      report.error(here, 'a source is type:details (e.g. npm:hl7.terminology=tho)');
      continue;
    }
    const parsed = require('../../tx/library/terminology-file-sources').parseSourceType(source);
    const type = parsed.type;
    let details = parsed.details;
    if (parsed.bothMarkers) {
      report.error(here, 'a source is either the default (!) or used only when named (?), not both');
      continue;
    }
    if (parsed.namedOnly && NOT_NAMED_ONLY.includes(type)) {
      report.error(here, `? (used only when named) applies to a source that loads a code system version (a terminology file), not to ${type}:`);
      continue;
    }
    if (type === 'cpt') {
      report.error(here, '\'cpt\' is no longer a source type: the classic CPT database isn\'t served any more. Use a cpt-v2: source '
        + '(tx-import cpt-v2 makes the file from an AMA release; tx-import cpt-v2-classic converts a classic CPT .db)');
      continue;
    }
    if (!SOURCE_TYPES.includes(type)) {
      report.error(here, `'${type}' is not a source type (${SOURCE_TYPES.join(', ')})`);
      continue;
    }
    const eq = details.lastIndexOf('=');
    if (eq > -1) {
      const prefix = details.substring(eq + 1);
      details = details.substring(0, eq);
      const problem = checkIdPrefix(prefix);
      if (problem) {
        report.error(here, problem);
      } else if (prefixes.has(prefix)) {
        report.error(here, `the id prefix '${prefix}' is also given for '${prefixes.get(prefix)}'`);
      } else {
        prefixes.set(prefix, source);
      }
    }
    if (cacheDir && require('../../tx/library/terminology-file-sources').sqliteV2SourceType(type)) {
      checkSqliteV2File(type, details, cacheDir, here, report);
    }
    if ((type === 'folder' || type === 'file') && details.trim()) {
      // Library resolves these against the project root
      const local = path.isAbsolute(details.trim()) ? details.trim() : path.resolve(ROOT, details.trim());
      if (!fs.existsSync(local)) {
        report.error(here, `${local} doesn't exist`);
      }
    }
  }
}

/** Checks for the enabled modules beyond the shape of their settings */
const MODULE_CHECKS = {
  tx(cfg, where, report, data) {
    if (typeof cfg.librarySource === 'string' && cfg.librarySource) {
      // read by fs, so relative to the folder the server is started in
      const file = path.resolve(cfg.librarySource);
      if (checkFile(file, `${where}.librarySource`, report, 'the library')) {
        checkLibrary(file, `${where}.librarySource`, report, path.join(data, 'terminology-cache'));
      }
    }
    if (Array.isArray(cfg.endpoints)) {
      const seen = new Set();
      for (const e of cfg.endpoints) {
        const p = e && typeof e.path === 'string' ? e.path.replace(/\/+$/, '') : null;
        if (p && seen.has(p)) {
          report.error(`${where}.endpoints`, `the path ${e.path} is given twice`);
        }
        seen.add(p);
      }
      if (cfg.endpoints.length === 0) {
        report.warn(`${where}.endpoints`, 'is empty: the tx module serves nothing');
      }
    }
    // as TXModule.expansionLimits has them: external <= internal <= walk
    const lim = (n) => (Number.isInteger(cfg[n]) && cfg[n] > 0 ? cfg[n] : null);
    const internalLimit = lim('internalLimit') ?? 100000;
    const externalLimit = lim('externalLimit') ?? Math.min(10000, internalLimit);
    const walkLimit = lim('walkLimit') ?? internalLimit * 10;
    if (externalLimit > internalLimit) {
      report.error(`${where}.externalLimit`, `is ${externalLimit}, more than internalLimit (${internalLimit}): an expansion can't return more codes than it builds`);
    }
    if (internalLimit > walkLimit) {
      report.error(`${where}.walkLimit`, `is ${walkLimit}, less than internalLimit (${internalLimit})`);
    }
    checkWritableFolder(path.join(data, 'terminology-cache'), where, report, 'the terminology cache');
  },
  shl(cfg, where, report, data) {
    for (const name of ['certFile', 'keyFile']) {
      const f = cfg.certificates && cfg.certificates[name];
      if (typeof f === 'string' && f) {
        checkFile(path.join(data, 'shl', f), `${where}.certificates.${name}`, report, 'the file');
      }
    }
  },
  publisher(cfg, where, report) {
    const key = cfg['github-app'] && cfg['github-app']['private-key'];
    if (typeof key === 'string' && key) {
      checkFile(path.resolve(key), `${where}.github-app.private-key`, report, 'the GitHub App key');
    }
  },
  folder(cfg, where, report) {
    (Array.isArray(cfg.folders) ? cfg.folders : []).forEach((f, i) => {
      if (f && f.enabled !== false && typeof f.folder === 'string' && f.folder && !fs.existsSync(path.resolve(f.folder))) {
        report.warn(`${where}.folders[${i}].folder`, `${path.resolve(f.folder)} doesn't exist`);
      }
    });
  },
  // an endpoint's authorization scripts (rest/authorization/authorization.js): the files are
  // there, and what the settings mean for who can use the endpoint. (What a script declares
  // is only known when it runs: the server's log says so when it starts)
  rest(cfg, where, report, data) {
    const { checkSettings } = require('../../rest/authorization/authorization');
    (Array.isArray(cfg.endpoints) ? cfg.endpoints : []).forEach((e, i) => {
      if (!isObject(e) || !isObject(e.authorization)) {
        return;
      }
      const at = `${where}.endpoints[${i}].authorization`;
      const { errors, warnings } = checkSettings(e.authorization);
      // (the shape of the settings is reported already: here, what is wrong with the names)
      errors.filter(m => m.startsWith('scripts')).forEach(m => report.error(`${at}.scripts`, m.replace('scripts ', '')));
      warnings.forEach(m => report.warn(at, m));
      (Array.isArray(e.authorization.scripts) ? e.authorization.scripts : []).forEach((s, j) => {
        if (typeof s === 'string' && errors.length === 0) {
          checkFile(path.join(data, 'rest', 'authorization', s), `${at}.scripts[${j}]`, report, 'the script');
        }
      });
    });
  }
};

// ---------------------------------------------------------------------------------------------
// the environment

function checkEnvironment(report) {
  const want = (() => {
    try {
      return require('../../package.json').engines.node;
    } catch {
      return null;
    }
  })();
  const m = want && /^>=\s*(\d+)/.exec(want);
  const major = Number(process.versions.node.split('.')[0]);
  if (m && major < Number(m[1])) {
    report.error('environment', `Node.js ${process.version} is too old: FHIRsmith needs ${want}`);
  }
  for (const [mod, file] of [['node:sqlite', '../sql/sqlite'], ['bcrypt', 'bcrypt']]) {
    try {
      require(file);
    } catch (error) {
      report.error('environment', `required module ${mod} doesn't load (${error.code || error.message}): check your Node.js version or reinstall dependencies`);
    }
  }
  try {
    const { readCgroupMemoryLimit } = require('../monitor/cgroup-memory');
    const { limit, source } = readCgroupMemoryLimit() || {};
    if (limit > 0 && Number.isFinite(limit)) {
      report.note('environment', `memory limit: ${(limit / 2 ** 30).toFixed(1)} GB (${source})`);
    }
  } catch {
    // no cgroups here: the memory guard uses the machine's RAM
  }
}

// ---------------------------------------------------------------------------------------------

/**
 * Check a parsed configuration.
 * @param {Object} config - config.json, as read
 * @param {{dataDir?: string, environment?: boolean}} [options]
 * @returns {Report}
 */
function checkParsedConfig(config, options = {}) {
  const report = new Report();
  if (!isObject(config)) {
    report.error('', 'the configuration must be a JSON object');
    return report;
  }
  check(config, TOP, '', report);
  // the login system: without a session secret, logins don't last; without administrators,
  // nobody can administer the server
  if (isObject(config.auth)) {
    if (typeof config.auth.sessionSecret !== 'string' || !config.auth.sessionSecret) {
      report.warn('auth.sessionSecret', 'is not set: a random one is made at startup, so logins don\'t survive a restart (or, under the launcher, reach the other processes)');
    }
    if (!Array.isArray(config.auth.administrators) || config.auth.administrators.length === 0) {
      report.note('auth.administrators', 'names nobody: only users given the administrator role on the users page can administer the server');
    }
    const hasPublicUrl = typeof config.auth.publicUrl === 'string' && /^https?:\/\//.test(config.auth.publicUrl);
    if (!hasPublicUrl && !(typeof config.hostName === 'string' && /^[A-Za-z0-9.-]+(:\d+)?$/.test(config.hostName))) {
      report.warn('auth.publicUrl', 'is not set, and nor is hostName: no links that set a password can be made (a link is never made from the address a request names, which anyone can forge)');
    }
  } else {
    report.note('auth', 'is not configured: nobody can log in as an administrator (library/security/auth/README.md)');
  }
  // the session cookie must not be usable by other sites' scripts (library/security/auth/README.md)
  if (isObject(config.server) && isObject(config.server.cors) && config.server.cors.credentials === true) {
    report.warn('server.cors.credentials', 'is true: browsers then let other sites\' scripts read what a logged in user sees. ' +
      'Take it out - API clients send tokens in a header, and need no credentials mode (the server ignores a login cookie on a request from another site anyway)');
  }
  if (isObject(config.server) && isObject(config.server.htmlBotChallenge) && config.server.htmlBotChallenge.enabled === true) {
    const hasSessionSecret = isObject(config.auth) && typeof config.auth.sessionSecret === 'string' && config.auth.sessionSecret.trim().length > 0;
    if (!hasSessionSecret) {
      const clusterWorkers = isObject(config.server.cluster) && typeof config.server.cluster.workers === 'number'
        ? config.server.cluster.workers : 0;
      if (options.multiProcess === true || clusterWorkers > 0) {
        report.error('server.htmlBotChallenge', 'requires auth.sessionSecret when running more than one process (a challenge issued by one process cannot be verified by another); the gate will not be enabled');
      } else {
        report.warn('server.htmlBotChallenge', 'auth.sessionSecret is not set: a random secret is made at startup, so clearance cookies don\'t survive a restart (and the gate is refused when running more than one process)');
      }
    }
  }
  // check() names top-level settings ".server": tidy those
  for (const list of [report.errors, report.warnings, report.notes]) {
    for (const e of list) {
      e.where = e.where.replace(/^\./, '');
    }
  }
  const data = options.dataDir || dataDir(process.env);
  const modules = config.modules;
  if (modules !== undefined && !isObject(modules)) {
    report.error('modules', `must be an object, not ${describe(modules)}`);
  } else if (modules) {
    const enabled = [];
    for (const [name, cfg] of Object.entries(modules)) {
      const where = `modules.${name}`;
      if (parked(name)) {
        continue;
      }
      if (!MODULES[name]) {
        report.warn(where, unknownSetting(name, Object.keys(MODULES)).replace('a setting', 'a module') +
          ` (the modules: ${Object.keys(MODULES).join(', ')})`);
        continue;
      }
      if (!isObject(cfg)) {
        report.error(where, `must be an object, not ${describe(cfg)}`);
        continue;
      }
      if (cfg.enabled !== undefined && typeof cfg.enabled !== 'boolean') {
        report.error(`${where}.enabled`, `must be true or false, not ${describe(cfg.enabled, where)}`);
      }
      if (cfg.enabled !== true) {
        continue;
      }
      enabled.push(name);
      check(cfg, MODULES[name], where, report);
      if (MODULE_CHECKS[name]) {
        MODULE_CHECKS[name](cfg, where, report, data);
      }
    }
    report.note('modules', enabled.length ? `enabled: ${enabled.join(', ')}` : 'none enabled');
    if (enabled.includes('tx') && !(config.server && typeof config.server.administratorEmail === 'string' && config.server.administratorEmail)) {
      report.error('server.administratorEmail', 'is needed to run the tx module: the address of the server\'s administrator, whom a client ' +
        'refused for sending a code system the server supports itself is told to ask');
    }
  }
  if (isObject(config.dailyReport) && config.dailyReport.enabled && !isObject(config.email)) {
    report.warn('dailyReport', 'is enabled, but there is no "email" block: nothing will be sent');
  }
  const mem = config.server && config.server.memory;
  if (isObject(mem) && typeof mem.rejectFraction === 'number' && typeof mem.abortFraction === 'number' && mem.abortFraction < mem.rejectFraction) {
    report.warn('server.memory', 'abortFraction is below rejectFraction: operations are aborted before new requests are refused');
  }

  checkWritableFolder(data, 'data folder', report, 'the data folder');
  const logDir = config.logging && typeof config.logging.logDir === 'string' ? path.resolve(config.logging.logDir) : path.join(data, 'logs');
  checkWritableFolder(logDir, 'logging', report, 'the log folder');
  if (options.environment !== false) {
    checkEnvironment(report);
  }
  return report;
}

/**
 * Read and check the configuration file in the data folder.
 * @param {{env?: Object, configPath?: string, environment?: boolean}} [options]
 * @returns {{report: Report, configPath: string, config: Object|null}}
 */
function checkConfigFile(options = {}) {
  const env = options.env || process.env;
  const data = dataDir(env);
  const configPath = options.configPath || path.join(data, 'config.json');
  let config = null;
  try {
    config = require('../utils/config-reader').readConfig(configPath);
  } catch (error) {
    const report = new Report();
    report.error(configPath, error.code === 'ENOENT' ? 'doesn\'t exist' : error.message);
    return { report, configPath, config };
  }
  return { report: checkParsedConfig(config, { dataDir: data, environment: options.environment }), configPath, config };
}

/**
 * The check, for the command line: prints the report, and returns the exit code (0: the
 * configuration is good, 1: it isn't).
 *
 * server.js --check: config.json, and, with --role (or FHIRSMITH_ROLE), what the role makes of
 * it. cluster.js --check: config.json, the launcher's settings (with its flags), and the
 * configuration as the master and each worker will have it.
 *
 * @param {string[]} argv - process.argv.slice(2)
 * @param {Object} [env] - process.env
 * @param {{cluster?: boolean, loadSettings?: Function, out?: function(string), log?: boolean}} [options]
 *   log: false - don't add a failed check to the server's log file
 * @returns {number}
 */
function runCheck(argv, env = process.env, options = {}) {
  const out = options.out || ((text) => process.stdout.write(text + '\n'));
  const { report, configPath, config } = checkConfigFile({ env });
  if (config && isObject(config)) {
    const { parseRole, applyRole } = require('../cluster/role');
    const requireChallengeSessionSecretForMultiProcess = () => {
      if (!(isObject(config.server) && isObject(config.server.htmlBotChallenge) && config.server.htmlBotChallenge.enabled === true)) {
        return;
      }
      const hasSessionSecret = isObject(config.auth) && typeof config.auth.sessionSecret === 'string' && config.auth.sessionSecret.trim().length > 0;
      if (hasSessionSecret) {
        return;
      }
      // Replace any single-process warning with a hard error under multi-process mode
      report.warnings = report.warnings.filter(w => w.where !== 'server.htmlBotChallenge');
      if (!report.errors.some(e => e.where === 'server.htmlBotChallenge')) {
        report.error('server.htmlBotChallenge', 'requires auth.sessionSecret when running more than one process (a challenge issued by one process cannot be verified by another); the gate will not be enabled');
      }
    };
    if (options.cluster) {
      try {
        // cluster.js passes its own: it is still loading when it calls this
        const loadSettings = options.loadSettings || require('../../cluster').loadSettings;
        const settings = loadSettings(argv, env, structuredClone(config));
        const workers = settings.procs.filter(p => p.role === 'tx-worker');
        if (settings.procs.filter(p => p.role !== 'jobs').length > 1) {
          requireChallengeSessionSecretForMultiProcess();
        }
        report.note('cluster', `the launcher listens on port ${settings.port}; the master on ${settings.procs[0].host}:${settings.procs[0].port}` +
          (workers.length ? `, ${workers.length} tx-worker${workers.length === 1 ? '' : 's'} on ${workers[0].port}-${workers[workers.length - 1].port}` : ', no tx-workers') +
          (settings.workersDefault ? ` (the ${settings.workerDecision.rule} rule: ${settings.workerDecision.formula}; fewer if memory is short once they load)` : '') +
          (settings.procs.some(p => p.role === 'jobs') ? `; the rest module's jobs process on ${settings.procs.find(p => p.role === 'jobs').port}` : ''));
        for (const p of settings.procs) {
          try {
            applyRole(structuredClone(config), { role: p.role, instanceCode: p.code });
          } catch (error) {
            report.error(`cluster (${p.name})`, error.message);
          }
        }
      } catch (error) {
        report.error('cluster', error.message);
      }
    } else {
      try {
        const role = parseRole(argv, env);
        if (role) {
          applyRole(structuredClone(config), role);
          report.note('role', `${role.role}${role.instanceCode ? ' (instance code ' + role.instanceCode + ')' : ''}`);
          if (role.role === 'tx-worker' || (role.role === 'master' && config.server?.cluster?.workers !== 0)) {
            requireChallengeSessionSecretForMultiProcess();
          }
        }
      } catch (error) {
        report.error('role', error.message);
      }
    }
  }
  out(report.format(configPath));
  if (!report.ok && options.log !== false) {
    logFailedCheck(report, configPath, config, env, options.cluster ? 'cluster.js' : 'server.js');
  }
  return report.ok ? 0 : 1;
}

/**
 * Add a failed check's errors and warnings to today's server log (the Logger's file and line
 * format - library/server/logger.js - but not the Logger: it makes folders, rotates and purges).
 * Only when the log folder is already there, and whatever goes wrong is ignored: the report has
 * been printed.
 */
function logFailedCheck(report, configPath, config, env, program) {
  try {
    const logDir = isObject(config) && isObject(config.logging) && typeof config.logging.logDir === 'string' && config.logging.logDir
      ? path.resolve(config.logging.logDir) : path.join(dataDir(env), 'logs');
    if (!fs.statSync(logDir).isDirectory()) {
      return;
    }
    const d = new Date();
    const p = (n, l = 2) => String(n).padStart(l, '0');
    const date = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const ts = `${date} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
    // one line each: a message from a file (a yml, a certificate) could have line breaks in it
    const line = (level, text) => `${ts} ${level.padEnd(7)} ${String(text).replace(/[\r\n]+/g, ' ')}\n`;
    const item = (e) => `Configuration: ${e.where ? e.where + ': ' : ''}${e.message}`;
    const text = [
      ...report.errors.map(e => line('error', item(e))),
      ...report.warnings.map(e => line('warn', item(e))),
      line('error', `Configuration: ${program} --check of ${configPath} failed (${report.errors.length} error${report.errors.length === 1 ? '' : 's'}` +
        `, ${report.warnings.length} warning${report.warnings.length === 1 ? '' : 's'}): as a pre-start check, this is why the server didn't start`)
    ].join('');
    fs.appendFileSync(path.join(logDir, `server-${date}.log`), text);
  } catch (_) {
    // no log folder, or it can't be written: the check says so itself
  }
}

/** Whether the command line asks for a check */
function wantsCheck(argv) {
  return argv.includes('--check') || argv.includes('-t');
}

module.exports = { checkParsedConfig, checkConfigFile, runCheck, wantsCheck, dataDir, Report, MODULES };
