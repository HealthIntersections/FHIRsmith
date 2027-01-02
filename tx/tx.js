//
// TX Module - FHIR Terminology Server
//
// This module provides FHIR terminology services (CodeSystem, ValueSet, ConceptMap)
// with support for multiple endpoints at different FHIR versions.
//

const { reportedReleaseDate } = require('../library/utils/changelog');

// serialising a response that takes this long is shown in the request's log line
const SERIALISE_LOG_MS = 10;
// the most XML kept for large resources, by default (modules.tx.xmlCacheMB)
const DEFAULT_XML_CACHE_MB = 256;
// the most uploaded inline Parameters resources kept, in MB of raw JSON, by default (modules.tx.rawUploadCacheMB)
const DEFAULT_RAW_UPLOAD_CACHE_MB = 64;
// how XML is written and read (modules.tx.xmlConverter): the model-driven converter
// (library/fhir/fhir-xml.js: 'model', the default), the classes in tx/xml ('legacy'), or the classes, with the converter's
// result compared and the differences logged ('compare')
const XML_CONVERTERS = ['legacy', 'model', 'compare'];
// the core package each FHIR version's XML model comes from (R4B is served as R4)
const XML_CORE_PACKAGES = { '3.0': 'hl7.fhir.r3.core#3.0.2', '4.0': 'hl7.fhir.r4.core#4.0.1', '4.3': 'hl7.fhir.r4.core#4.0.1', '5.0': 'hl7.fhir.r5.core#5.0.0' };
// when this server process started (the release date of a snapshot build)
const SERVER_STARTED = new Date(Date.now() - process.uptime() * 1000);
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const { VIEW_SEGMENT } = require('./view/browser');
// what a request to the terminology browser's pages (modules.tx.view) is counted as, in the statistics
const BROWSE_OPERATION = 'browse';
const fs = require('fs');
const Logger = require('../library/server/logger');
const { addPreBodyCheck } = require('../library/server/pre-body');
const { requestMessage } = require('../library/i18n/i18nsupport');
const { Library } = require('./library');
const { OperationContext, ResourceCache, ExpansionCache, ExpansionCacheBudget, debugLog, isDebugging, CACHE_ADDED_HEADER } = require('./operation-context');
const { LanguageDefinitions, Languages } = require('../library/i18n/languages');
const { I18nSupport } = require('../library/i18n/i18nsupport');
const { duplicatesOutcomeAsync, outcomeForDuplicates } = require('../library/fhir/json-duplicates');
const { parseJsonAsync, decodeUtf8Async } = require('../library/fhir/json-async-parse');
const { CodeSystemXML } = require('./xml/codesystem-xml');
const { FhirXmlBase } = require('./xml/xml-base');
const { XmlFragmentCache } = require('./xml/xml-fragment-cache');
const { resourceToJsonParts, tryFastSmallJson } = require('./json-serialise');
const { RawUploadCache, parseParametersBufferAsync } = require('./library/raw-upload-cache');
const { SupplementTextIndex } = require('./library/supplement-text-index');
const memoryGuard = require('../library/monitor/memory-guard');
const { prepareTextIndexes, registerCaches, buildCachesPage, buildCacheListPage } = require('./tx-caches');
const escapeHtml = require('escape-html');
const auth = require('../library/security/auth');
const { identifyClient, isOldTool } = require('../library/security/client-identity');
const rateLimit = require('express-rate-limit');
const { trimNativeMemory } = require('../library/monitor/native-memory');
const { connectCaches } = require('../library/cluster/cluster-caches');
const { LibraryFilterMemos, libraryFilterMemos } = require('./library/filter-memo');
const { keptResults: eclResults, DEFAULT_MAX_CONCEPTS: ECL_DEFAULT_MAX_CONCEPTS } = require('./sqlite-v2/sct-main-ecl');
const { storedResourceETag } = require('../library/fhir/etags');
const txHtml = require('./tx-html');
const { Liquid } = require('liquidjs');
const packageJson = require("../package.json");

// Import workers
const ReadWorker = require('./workers/read');
const SearchWorker = require('./workers/search');
const { ExpandWorker, INTERNAL_DEFAULT_LIMIT, EXTERNAL_DEFAULT_LIMIT, WALK_LIMIT_FACTOR } = require('./workers/expand');
const { ValidateWorker } = require('./workers/validate');
const TranslateWorker = require('./workers/translate');
const LookupWorker = require('./workers/lookup');
const SubsumesWorker = require('./workers/subsumes');
const { MetadataHandler } = require('./workers/metadata');
const { BatchValidateWorker } = require('./workers/batch-validate');
const { CacheControlWorker } = require('./workers/cache-control');
const { SPECIAL_CODE_SYSTEM_ROLE } = require('./workers/worker');
const {CapabilityStatementXML} = require("./xml/capabilitystatement-xml");
const fhirXml = require('../library/fhir/fhir-xml');
const {TerminologyCapabilitiesXML} = require("./xml/terminologycapabilities-xml");
const {ParametersXML} = require("./xml/parameters-xml");
const {OperationOutcomeXML} = require("./xml/operationoutcome-xml");
const {ValueSetXML} = require("./xml/valueset-xml");
const {ConceptMapXML} = require("./xml/conceptmap-xml");
const {TxHtmlRenderer} = require("./tx-html");
const {Renderer} = require("./library/renderer");
const {OperationsWorker, valueSetSuggestions} = require("./workers/operations");
const {CompareWorker} = require("./workers/compare");
const {codeSystemFromR5} = require("./xversion/xv-codesystem");
const {operationOutcomeFromR5} = require("./xversion/xv-operationoutcome");
const {parametersFromR5} = require("./xversion/xv-parameters");
const {conceptMapFromR5} = require("./xversion/xv-conceptmap");
const {valueSetFromR5} = require("./xversion/xv-valueset");
const {terminologyCapabilitiesFromR5} = require("./xversion/xv-terminologyCapabilities");
const {capabilityStatementFromR5} = require("./xversion/xv-capabiliityStatement");
const {bundleFromR5} = require("./xversion/xv-bundle");
const { parameterTypeIssue } = require('./library/parameter-types');
const { negotiateFormat, jsonAcceptable } = require('./library/accept');
const {convertResourceToR5Async} = require("./xversion/xv-resource");
const ClosureWorker = require("./workers/closure");
const { ClosureStore } = require("./closure/closure-store");
const {BundleXML} = require("./xml/bundle-xml");
const ConceptUsageTracker = require("./usage-tracker");
const ProblemFinder = require("./problems");
const { buildOperationOutcome, outcomeFromError, Issue } = require('./library/operation-outcome');
const { Extensions } = require('./library/extensions');
const txOpenApi = require('./openapi');
const { SyndicationStore } = require('./syndication/syndication-store');
const syndicationFeed = require('./syndication/syndication-feed');
const { EcosystemResolver, FORWARDED_HEADER } = require('./ecosystem-resolver');
const { summariseBody } = require('./library/request-summary');
const { setStatementHeaders, statementsHtml } = require('./library/client-statements');
// const {writeFileSync} = require("fs");

// Per-Express-app state so guarded urlencoded and endpoint trailing-slash redirect install once
// per app rather than once per registered TX endpoint.
const APP_TX_STATE = new WeakMap();

class TXModule {
  timers = [];

  constructor(stats) {
    this.config = null;
    this.library = null;
    this.endpoints = [];
    this.routers = new Map(); // path -> router
    this.requestIdCounter = 0; // Thread-safe request ID counter
    this.languages = null; // LanguageDefinitions
    this.i18n = null; // I18nSupport
    this.metadataHandler = null; // MetadataHandler
    this.liquid = new Liquid({
      root: path.join(__dirname, 'html'),  // optional: where to look for templates
      extname: '.liquid'    // optional: default extension
    });
    this.stats = stats;
    if (stats) {
      stats.cachingModules.push(this);
    }
  }

  /**
   * Generate a unique request ID
   * @returns {string} Unique request ID
   */
  generateRequestId() {
    this.requestIdCounter++;
    return `tx-${this.requestIdCounter}`;
  }

  /**
   * Apply login state and cache concept limits to the request's OperationContext.
   * @param {OperationContext|null} opContext
   * @param {boolean} loggedIn
   */
  _applyLoginState(opContext, loggedIn) {
    if (opContext) {
      opContext.loggedIn = loggedIn;
      // (none: the cache's own limit, cacheMaxConcepts)
      opContext.cacheMaxConcepts = loggedIn ? this.limits.cacheMaxConceptsLoggedIn : undefined;
      // what a client could have with a login, when that is more (and there are logins), for the
      // message that tells a client not logged in whose cache is too big
      opContext.cacheMaxConceptsLoggedIn = auth.initialized && this.limits.cacheMaxConceptsLoggedIn > this.limits.cacheMaxConcepts
        ? this.limits.cacheMaxConceptsLoggedIn : undefined;
    }
  }

  _checkLoginAnonymous(req, res, opContext) {
    const oldTools = auth.loginForOldTools();
    const otherClients = auth.loginForOtherClients();
    const expensive = auth.loginForExpensive();
    if (!oldTools && !otherClients && !expensive) {
      return true;
    }
    const html = this.negotiatedFormat(req).kind === 'html';
    // who the client is (auth.loginForOldTools, auth.loginForOtherClients), for the API: the web
    // pages are for people, and their own requests ask for HTML
    const kind = html || TXModule.isRegistryCrawl(req) ? null
      : TXModule.clientLoginNeeded(req.get('User-Agent'), oldTools, otherClients);
    if (kind) {
      const xml = this.acceptsXml(req) || TXModule.sendsXml(req);
      const agent = String(req.get('User-Agent') || '').substring(0, 100);
      this.log.info(`[${opContext ? opContext.id : '-'}] ${req.method} ${xml ? 'xml' : 'json'} 401 0ms 0: ${req.originalUrl} (needs a login: ${kind}, "${agent}"))`);
      auth.refuseAnonymous(req, res, kind, {
        as: xml ? 'fhir-xml' : 'fhir-json',
        hint: kind === 'old-tool' ? `This client says it is "${agent}"` : ''
      });
      return false;
    }
    if (!expensive) {
      return true;
    }
    req.txLoginFor = true;
    if (!html && !TXModule.sendsXml(req) && this.acceptsXml(req) && jsonAcceptable(req)) {
      // it prefers XML, but takes JSON too (HAPI, the Firely SDK): answered in JSON, as anyone
      // not logged in is. Only XML it asks for alone (_format=xml, or an Accept with no JSON), or
      // sends, needs a login
      req.txXmlDeclined = true;
    } else if (!html && (this.acceptsXml(req) || TXModule.sendsXml(req))) {
      this.log.info(`[${opContext ? opContext.id : '-'}] ${req.method} xml 401 0ms 0: ${req.originalUrl} (needs a login))`);
      auth.refuseAnonymous(req, res, 'xml', { as: 'fhir-xml', hint: 'The same request in JSON needs no login' });
      return false;
    }
    if (html && req.method === 'GET') {
      const refused = TXModule.webLoginNeeded(req, opContext, auth.anonymousMaxRows());
      if (refused) {
        this.log.info(`[${opContext ? opContext.id : '-'}] GET html 401 0ms 0: ${req.originalUrl} (needs a login))`);
        auth.refuseAnonymous(req, res, refused.kind, { back: refused.back });
        return false;
      }
    }
    return true;
  }

  /**
   * Synchronous fast path for checkLogin when the request carries no credentials (the common
   * anonymous API case); falls back to async checkLogin when credentials must be verified.
   * @returns {boolean|Promise<boolean>}
   */
  checkLoginFast(req, res) {
    if (!auth.initialized || !(auth.bringsCredentials(req) || (req.headers && req.headers[auth.INTERNAL_HEADER]))) {
      const opContext = req.txOpContext;
      this._applyLoginState(opContext, false);
      return this._checkLoginAnonymous(req, res, opContext);
    }
    return this.checkLogin(req, res);
  }

  /**
   * Who is asking, and whether they may (library/security/auth). Someone logged in (a session, or an API
   * token: any account) gets the bigger client side cache (cacheMaxConceptsLoggedIn). With
   * auth.loginForExpensive on, someone not logged in can't have (401, auth.refuseAnonymous):
   *  - an answer in XML, or send XML (JSON needs no login): the most expensive to parse and make
   *  - in the web pages: search results past the first page, Show all (?_showAll=true), or an
   *    expansion past auth.anonymousMaxRows rows (an $expand that names no count is shown that
   *    many: opContext.anonymousMaxRows)
   * The web pages draw the links that would go past these as "log in" links (req.txLoginFor).
   * Who is asking is looked up only when the request brings a login or a token
   * @returns {Promise<boolean>} whether to go on; false = answered
   */
  async checkLogin(req, res) {
    const opContext = req.txOpContext;
    const loggedIn = await auth.loggedIn(req);
    this._applyLoginState(opContext, loggedIn);
    if (loggedIn) {
      return true;
    }
    return this._checkLoginAnonymous(req, res, opContext);
  }

  /**
   * For an API request from someone not logged in: does the client need a login for who it is?
   * 'old-tool' (an old version of the FHIR validator or IG Publisher, by auth.loginForOldTools),
   * 'other-client' (any other software, with auth.loginForOtherClients), or null
   * @param {string|undefined} userAgent
   * @param {false|true|string} oldTools - auth.loginForOldTools()
   * @param {boolean} otherClients - auth.loginForOtherClients()
   */
  static clientLoginNeeded(userAgent, oldTools, otherClients) {
    if (!oldTools && !otherClients) {
      return null;
    }
    const client = identifyClient(userAgent);
    if (client.fhirTool) {
      return isOldTool(client, oldTools) ? 'old-tool' : null;
    }
    return otherClients ? 'other-client' : null;
  }

  /**
   * Is this one of the requests the tx registry's crawler makes (registry/crawler.js), which no
   * login setting blocks? The crawler can't be told by its User-Agent (each registry sets its own:
   * ecosystem.hl7.org/1.0, fhirsmith/1.0, ...), so by what it asks: GET /metadata (and
   * ?mode=terminology), and the value set list, GET /ValueSet?_elements=url,version (with
   * _count, and the _offset of its next links). Cheap, and what the ecosystem runs on
   */
  static isRegistryCrawl(req) {
    if (req.method !== 'GET') {
      return false;
    }
    if (req.path === '/metadata' || req.path === '/metadata/') {
      return true;
    }
    if (req.path !== '/ValueSet' && req.path !== '/ValueSet/') {
      return false;
    }
    const q = req.query || {};
    const elements = typeof q._elements === 'string' ? q._elements.split(',').map(e => e.trim()).sort().join(',') : null;
    return elements === 'url,version' && Object.keys(q).every(k => ['_elements', '_count', '_offset', '_format'].includes(k));
  }

  /** Does the request send XML (its Content-Type)? */
  static sendsXml(req) {
    const type = (req.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    return type === 'application/xml' || type === 'application/fhir+xml' || type === 'application/xml+fhir' || type === 'text/xml';
  }

  /**
   * For a web page someone not logged in asks for: what it is that needs a login, and the page
   * to go back to - {kind, back} - or null if it doesn't. An $expand that names no count is
   * given one: opContext.anonymousMaxRows
   * @param {import('express').Request} req
   * @param {OperationContext|null} opContext
   * @param {number} maxRows - auth.anonymousMaxRows
   */
  static webLoginNeeded(req, opContext, maxRows) {
    const q = req.query || {};
    const int = v => {
      const n = parseInt(Array.isArray(v) ? v[0] : v, 10);
      return Number.isFinite(n) ? n : null;
    };
    const without = (...names) => {
      const url = new URL(req.originalUrl, 'http://localhost');
      for (const name of names) {
        url.searchParams.delete(name);
      }
      return url.pathname + url.search;
    };
    if (q._showAll === 'true') {
      return { kind: 'show-all', back: without('_showAll') };
    }
    // a search (GET /{type}): its first page only, of the size the pages use
    if (/^\/[A-Z][A-Za-z]+\/?$/.test(req.path)) {
      if ((int(q._offset) || 0) > 0 || (int(q._count) || 0) > SearchWorker.HTML_PAGE_SIZE) {
        return { kind: 'search-page', back: without('_offset', '_count') };
      }
      return null;
    }
    if (/\/\$expand$/.test(req.path)) {
      const offset = Math.max(0, int(q.offset) || 0);
      const count = int(q.count);
      if (offset >= maxRows || (count !== null && count > 0 && offset + count > maxRows)) {
        return { kind: 'expansion-rows', back: without('offset', 'count') };
      }
      if (opContext) {
        opContext.anonymousMaxRows = maxRows - offset;
      }
    }
    return null;
  }

  negotiatedFormat(req) {
    if (req.txXmlDeclined) {
      return { kind: 'json', mime: jsonAcceptable(req) || 'application/fhir+json' };
    }
    return negotiateFormat(req);
  }

  acceptsXml(req) {
    if (req.txXmlDeclined) {
      return null; // (checkLogin: someone not logged in who takes JSON too gets JSON)
    }
    const negotiated = this.negotiatedFormat(req);
    return negotiated.kind === 'xml' ? negotiated.mime : null;
  }

  acceptsJson(req) {
    if (req.txXmlDeclined) {
      return jsonAcceptable(req) || 'application/fhir+json';
    }
    const negotiated = this.negotiatedFormat(req);
    return negotiated.kind === 'json' ? negotiated.mime : 'application/fhir+json';
  }

  /**
   * uncachedMaxBodyMB in bytes: the biggest body a request without a client side cache (no
   * X-Cache-Id header) may send to a tx endpoint. Default 10 MB; 0 = no limit (Infinity)
   * @param {Object} config - Module configuration
   * @returns {number}
   */
  static uncachedMaxBodyBytes(config) {
    let mb = Number(config.uncachedMaxBodyMB ?? TXModule.DEFAULT_UNCACHED_MAX_BODY_MB);
    if (!Number.isFinite(mb) || mb < 0) {
      mb = TXModule.DEFAULT_UNCACHED_MAX_BODY_MB; // not a usable number: the default, not no limit
    }
    return mb === 0 ? Infinity : Math.round(mb * 1024 * 1024);
  }

  static DEFAULT_UNCACHED_MAX_BODY_MB = 10;

  /**
   * asyncParseMB in bytes: a JSON body at least this big is parsed a piece at a time, letting
   * other requests run (library/fhir/json-async-parse.js); a smaller one by JSON.parse, in one go.
   * Default 10 MB; 0 = never (Infinity)
   * @param {Object} config - Module configuration
   * @returns {number}
   */
  static asyncParseBytes(config) {
    let mb = Number(config.asyncParseMB ?? TXModule.DEFAULT_ASYNC_PARSE_MB);
    if (!Number.isFinite(mb) || mb < 0) {
      mb = TXModule.DEFAULT_ASYNC_PARSE_MB;
    }
    return mb === 0 ? Infinity : Math.round(mb * 1024 * 1024);
  }

  static DEFAULT_ASYNC_PARSE_MB = 10;

  /**
   * eclTimeLimit in ms: the compute time one request may spend on SNOMED CT ECL, compiling and
   * evaluating (tx/sqlite-v2/ecl-budget.js). Seconds in the configuration; default 10; 0 = no limit
   * (Infinity)
   * @param {Object} config - Module configuration
   * @returns {number}
   */
  static eclTimeLimitMs(config) {
    let s = Number(config.eclTimeLimit ?? TXModule.DEFAULT_ECL_TIME_LIMIT);
    if (!Number.isFinite(s) || s < 0) {
      s = TXModule.DEFAULT_ECL_TIME_LIMIT;
    }
    return s === 0 ? Infinity : Math.round(s * 1000);
  }

  static DEFAULT_ECL_TIME_LIMIT = 10;

  /**
   * Is the duplicate property check left out for this client? For the FHIR validator and the IG
   * Publisher (by their User-Agent, library/security/client-identity.js), which don't send JSON with
   * a property twice: the check took a second or more of a big upload, and they make most of them.
   * Anything can say it is them; what it sends is then on it
   * @param {string|undefined} userAgent
   */
  static skipsDuplicateCheck(userAgent) {
    const client = identifyClient(userAgent);
    return client.tool === 'validator' || client.tool === 'publisher';
  }

  /**
   * (a check before the body is read: library/server/pre-body) A POST or PUT to a tx endpoint has its
   * JSON body read as it came, application/json too (server.js parses that itself otherwise, in one
   * go): this module parses it, a big one a piece at a time (asyncParseMB). Never answers
   */
  keepJsonRaw(req) {
    if (req.method !== 'POST' && req.method !== 'PUT') {
      return false;
    }
    const fullPath = (req.baseUrl || '') + req.path;
    if ((this.endpoints || []).some(e => fullPath.startsWith(e.path + '/'))) {
      req.keepJsonRaw = true;
    }
    return false;
  }

  /**
   * modules.tx.specialCodeSystems: urls of code systems that, like those the server has providers
   * for, a client may send only with the upload-special-code-systems role (a version after | is
   * ignored: any version of one is refused). Typically the big ones in fhir.tx.support (tx/README.md,
   * Code systems the server supports itself)
   * @param {Object} config - Module configuration
   * @returns {Set<string>}
   */
  static specialCodeSystems(config) {
    const list = config.specialCodeSystems;
    if (list === undefined || list === null) {
      return new Set();
    }
    if (!Array.isArray(list) || list.some(u => typeof u !== 'string' || !u.trim())) {
      throw new Error(`modules.tx.specialCodeSystems must be a list of code system urls, not ${JSON.stringify(list)}`);
    }
    return new Set(list.map(u => u.trim().split('|')[0]));
  }

  /**
   * Is this a request (to one of this module's endpoints) that sends a body of length bytes with
   * no client side cache, bigger than uncachedMaxBodyMB? Then it is answered, 413 too-costly,
   * and this says so (true). A client with a cache sends each resource once; one without sends
   * them all again with every request (tx.fhir.org, 2026-11: the same 12 MB value set every two
   * seconds). $cache-control, which starts a cache, may send what it likes
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @param {number} length - the body's length in bytes (NaN: not known)
   * @returns {boolean} whether it was refused
   */
  refuseUncachedBody(req, res, length) {
    const max = this.uncachedMaxBody;
    if (!(length > max) || (req.method !== 'POST' && req.method !== 'PUT') || req.get('X-Cache-Id')) {
      return false;
    }
    // (in the endpoint's router, req.path is below the endpoint: baseUrl is the endpoint)
    const fullPath = (req.baseUrl || '') + req.path;
    const endpoint = (this.endpoints || []).find(e => fullPath.startsWith(e.path + '/'));
    if (!endpoint || /\/\$cache-control$/.test(fullPath)) {
      return false;
    }
    const mb = (n) => (n / (1024 * 1024)).toFixed(1).replace(/\.0$/, '');
    const params = [mb(length), mb(max)];
    const message = requestMessage(req.get('Accept-Language'), 'UPLOAD_NEEDS_CACHE', params);
    const oo = buildOperationOutcome('error', 'too-costly', message);
    oo.issue[0].extension = [{ url: 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id', valueString: 'UPLOAD_NEEDS_CACHE' }];
    this.log.info(`${req.method} ${req.originalUrl}: 413, ${params[0]} MB with no cache-id ("${String(req.get('User-Agent') || '').substring(0, 100)}")`);
    // The body is read and thrown away (not parsed), and the answer goes once it has all come.
    // Answering first and closing the connection with body still coming in resets it, and the
    // client - or the cluster launcher, still sending the body on - loses the answer: behind the
    // launcher that was a 502 "did not answer (EPIPE)" instead of this 413, most of the time
    // (#461). body-parser does the same for a body over server.maxBodyMB; nginx caps how much
    // can come
    const answer = () => res.status(413).type('application/fhir+json').send(JSON.stringify(oo));
    if (req.complete) {
      answer();
    } else {
      req.on('end', answer);
      req.on('error', () => {}); // a client that goes away mid-body: nothing to answer
      req.resume();
    }
    return true;
  }

  /**
   * A request to a tx endpoint with a client side cache (X-Cache-Id) is answered with X-Cache-Added:
   * false, unless the cache takes the resources it supplied, which makes it true
   * (OperationContext.markCacheAdded). Set before the body is read, so that the answers made before
   * the operation runs - an unknown cache, a body too big, one that can't be read - have it too: a
   * client can tell an answer from this server, which always says, from one that isn't (a proxy's)
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @returns {boolean} false: it answers nothing
   */
  noteCacheNotAdded(req, res) {
    if (!req.get('X-Cache-Id')) {
      return false;
    }
    const fullPath = (req.baseUrl || '') + req.path;
    if ((this.endpoints || []).some(e => fullPath.startsWith(e.path + '/'))) {
      res.setHeader(CACHE_ADDED_HEADER, 'false');
    }
    return false;
  }

  /**
   * A POST or PUT to a tx endpoint for a client side cache (X-Cache-Id) that this process doesn't
   * have - lost to a restart, closed, idle too long, or never issued here - is answered at once, as
   * the operation would answer it once its body was read and parsed (404 cache-id-unknown, saying
   * which), and its body thrown away unread: what it sends is for a cache that is gone. After a
   * restart of tx.fhir.org (2026-12), a client sent a 78,000 concept code system to a cache lost
   * to it, and the server spent 7 s reading it to say so. $cache-control, $closure (which doesn't
   * use the cache) and a header with more than one cache-id (the operation says that) are left to
   * the operation
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @returns {boolean} whether it was answered
   */
  refuseUnknownCache(req, res) {
    const cacheId = req.get('X-Cache-Id');
    if (!cacheId || cacheId.includes(',') || (req.method !== 'POST' && req.method !== 'PUT')) {
      return false;
    }
    const fullPath = (req.baseUrl || '') + req.path;
    const endpoint = (this.endpoints || []).find(e => fullPath.startsWith(e.path + '/'));
    // ($closure keeps its own tables, and pays no attention to the cache)
    if (!endpoint || !endpoint.resourceCache || /\/\$(cache-control|closure)$/.test(fullPath) || endpoint.resourceCache.has(cacheId)) {
      return false;
    }
    const { messageId, params } = endpoint.resourceCache.describeMissing(cacheId);
    const issue = new Issue('error', 'not-found', null, messageId,
      requestMessage(req.get('Accept-Language'), messageId, params), 'cache-id-unknown', 404);
    const oo = { resourceType: 'OperationOutcome', issue: [issue.asIssue()] };
    const length = Number(req.get('Content-Length'));
    this.log.info(`${req.method} ${req.originalUrl}: 404, cache-id '${cacheId}' ${messageId}, answered before its body` +
      `${length > 0 ? ` (${(length / (1024 * 1024)).toFixed(1)} MB)` : ''} was read`);
    // (as refuseUncachedBody: the body is read and thrown away, and the answer goes once it has
    // all come, so the client - or the cluster launcher - doesn't lose it)
    const answer = () => res.status(404).type('application/fhir+json').send(JSON.stringify(oo));
    if (req.complete) {
      answer();
    } else {
      req.on('end', answer);
      req.on('error', () => {});
      req.resume();
    }
    return true;
  }

  /**
   * The memory limits in effect (see "Configuration Options" in tx/README.md): each from the tx setting
   * of the same name, or its default when left out (or null); 0 = no limit (Infinity).
   * @param {Object} config - Module configuration
   * @returns {{cacheMaxConcepts: number, cacheMaxTotalConcepts: number, usageTrackerMaxCodes: number,
   *   usageTrackerMaxCodeLength: number, languageTagCacheSize: number}}
   */
  static resourceLimits(config) {
    const limit = (name, dflt) => {
      let n = Number(config[name] ?? dflt);
      if (!Number.isFinite(n) || n < 0) {
        n = dflt; // not a number: the default, not silently no limit
      }
      return n === 0 ? Infinity : n;
    };
    const cacheMaxConcepts = limit('cacheMaxConcepts', ResourceCache.MAX_CONCEPTS_PER_CACHE);
    return {
      cacheMaxConcepts,
      // a client logged in (an API token) may have a bigger cache; never a smaller one
      cacheMaxConceptsLoggedIn: Math.max(cacheMaxConcepts, limit('cacheMaxConceptsLoggedIn', cacheMaxConcepts === Infinity ? 0 : cacheMaxConcepts)),
      cacheMaxTotalConcepts: limit('cacheMaxTotalConcepts', ResourceCache.MAX_TOTAL_CONCEPTS),
      cacheResendMaxConcepts: limit('cacheResendMaxConcepts', ResourceCache.MAX_RESEND_CONCEPTS),
      usageTrackerMaxCodes: limit('usageTrackerMaxCodes', ConceptUsageTracker.MAX_CODES),
      usageTrackerMaxCodeLength: limit('usageTrackerMaxCodeLength', ConceptUsageTracker.MAX_CODE_LENGTH),
      languageTagCacheSize: limit('languageTagCacheSize', LanguageDefinitions.MAX_PARSED),
      filterMemoMaxConcepts: limit('filterMemoMaxConcepts', LibraryFilterMemos.DEFAULT_MAX_CONCEPTS),
      eclCacheMaxConcepts: limit('eclCacheMaxConcepts', ECL_DEFAULT_MAX_CONCEPTS)
    };
  }

  /**
   * expansionCacheMinMs: minimum duration (ms) an expansion must take to be cached.
   * Default ExpansionCache.MIN_CACHE_TIME_MS (250); 0 = cache every expansion.
   * @param {Object} [config] - Module configuration
   * @returns {number}
   */
  static expansionCacheMinMs(config = {}) {
    const v = config.expansionCacheMinMs;
    if (v === undefined || v === null) {
      return ExpansionCache.MIN_CACHE_TIME_MS;
    }
    if (typeof v === 'boolean' || (typeof v === 'string' && !v.trim())) {
      return ExpansionCache.MIN_CACHE_TIME_MS;
    }
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) {
      return ExpansionCache.MIN_CACHE_TIME_MS;
    }
    return n;
  }

  /**
   * The expansion limits, from the configuration or the defaults: external (the most codes an
   * $expand returns; externalLimit, default 10000), internal (the most an expansion builds, an
   * imported value set's for one; internalLimit, default 100000) and walk (the furthest a paged
   * $expand walks to reach its page; walkLimit, default 10 x internal). Each, when set, must be a
   * positive whole number, and external <= internal <= walk: anything else stops startup
   * @returns {{external: number, internal: number, walk: number}}
   */
  static expansionLimits(config = {}) {
    const read = (name, dflt) => {
      const v = config[name];
      if (v === undefined || v === null) {
        return dflt;
      }
      const n = typeof v === 'number' || (typeof v === 'string' && /^\s*\d+\s*$/.test(v)) ? Number(v) : NaN;
      if (!Number.isInteger(n) || n <= 0) {
        throw new Error(`modules.tx.${name} must be a whole number above 0, not '${v}'`);
      }
      return n;
    };
    const internal = read('internalLimit', INTERNAL_DEFAULT_LIMIT);
    const external = read('externalLimit', Math.min(EXTERNAL_DEFAULT_LIMIT, internal));
    const walk = read('walkLimit', internal * WALK_LIMIT_FACTOR);
    if (external > internal) {
      throw new Error(`modules.tx.externalLimit (${external}) can't be more than internalLimit (${internal}): an expansion can't return more codes than it builds`);
    }
    if (internal > walk) {
      throw new Error(`modules.tx.walkLimit (${walk}) can't be less than internalLimit (${internal})`);
    }
    return { external, internal, walk };
  }

  /**
   * Initialize the TX module
   * @param {Object} config - Module configuration
   * @param {express.Application} app - Express application for registering endpoints
   * @param {Object} [server] - server level settings: {hostName} (config.hostName)
   */
  async initialize(config, app, server = {}) {
    this.config = config;
    // the server's public host name, when it is configured as one (it is also used as a
    // display name, so anything that isn't a host name is ignored)
    this.publicHost = typeof server.hostName === 'string' && /^[A-Za-z0-9.-]+(:[0-9]{1,5})?$/.test(server.hostName)
      ? server.hostName : null;
    // Initialize logger with config settings
    this.log = Logger.getInstance().child({
      module: 'tx',
      consoleErrors: config.consoleErrors,
      telnetErrors: config.telnetErrors
    });
    this.limits = TXModule.resourceLimits(config);
    this.expansionLimitValues = TXModule.expansionLimits(config);
    // the biggest body a request without a client side cache may send (uncachedMaxBodyMB), refused
    // by its Content-Length before it is read (a body sent without one is checked once it is)
    this.uncachedMaxBody = TXModule.uncachedMaxBodyBytes(config);
    // a JSON body at least this big is parsed a piece at a time (asyncParseMB), read as it came
    // for that (keepJsonRaw)
    this.asyncParseBytes = TXModule.asyncParseBytes(config);
    // the compute time one request may spend on SNOMED CT ECL (eclTimeLimit)
    require('./sqlite-v2/settings').settings.eclTimeLimitMs = TXModule.eclTimeLimitMs(config);
    // who to ask about sending a code system the server supports itself (server.administratorEmail,
    // which server.js requires to run this module), and the code systems, besides the server's own
    // providers, that are treated so (TerminologyWorker.refuseSpecialCodeSystem)
    this.administratorEmail = typeof server.administratorEmail === 'string' && server.administratorEmail ? server.administratorEmail : null;
    this.specialCodeSystems = TXModule.specialCodeSystems(config);
    auth.defineRoles('tx', [{
      role: SPECIAL_CODE_SYSTEM_ROLE, label: 'Send special code systems',
      description: 'Send, as a tx-resource, a code system that this server supports itself (LOINC, SNOMED CT, ' +
        'those listed in modules.tx.specialCodeSystems): only for someone who has convinced the administrator they need to'
    }], { title: 'Terminology' });
    // first: every answer to a request with a cache-id says whether it added to the cache, the
    // ones made before its body is read too
    addPreBodyCheck((req, res) => this.noteCacheNotAdded(req, res));
    if (this.uncachedMaxBody < Infinity) {
      addPreBodyCheck((req, res) => this.refuseUncachedBody(req, res, Number(req.get('Content-Length'))));
    }
    // a request for a cache this process doesn't have (lost to a restart, say) is answered before
    // its body is read and parsed: the resources sent with it are for a cache that is gone
    addPreBodyCheck((req, res) => this.refuseUnknownCache(req, res));
    addPreBodyCheck((req) => this.keepJsonRaw(req));
    this.log.info(`A request with no client side cache may send a body of at most ${this.uncachedMaxBody === Infinity ? 'any size' : (this.uncachedMaxBody / (1024 * 1024)) + ' MB'} (uncachedMaxBodyMB)`);
    this.log.info(`A JSON body ${this.asyncParseBytes === Infinity ? 'of any size is parsed in one go' : 'of ' + (this.asyncParseBytes / (1024 * 1024)) + ' MB or more is parsed a piece at a time'} (asyncParseMB)`);
    this.usageTracker = new ConceptUsageTracker(this.limits.usageTrackerMaxCodes, this.limits.usageTrackerMaxCodeLength);
    // what providers remember on the filters of the packages' value sets (library/filter-memo.js)
    libraryFilterMemos.maxConcepts = this.limits.filterMemoMaxConcepts;
    // what SNOMED CT ECL expressions evaluated to, for any request (sqlite-v2/sct-main-ecl.js)
    eclResults.maxConcepts = this.limits.eclCacheMaxConcepts;

    this.log.info('Initializing TX module');
    if (config.adminPassword) {
      this.log.warn('modules.tx.adminPassword is no longer used: the server\'s administrators (logged in) empty the caches');
    }
    this.log.info(`Limits: operationTimeLimit=${config.operationTimeLimit ?? 20}s, cacheTimeout=${config.cacheTimeout || 30}min, ` +
      Object.entries(this.limits).map(([name, value]) => `${name}=${value === Infinity ? 'unlimited' : value}`).join(', '));
    this.log.info(`Expansion limits: externalLimit=${this.expansionLimitValues.external}, internalLimit=${this.expansionLimitValues.internal}, ` +
      `walkLimit=${this.expansionLimitValues.walk}`);
    if (config.errorsForInvalidCodes !== undefined && typeof config.errorsForInvalidCodes !== 'boolean') {
      throw new Error(`modules.tx.errorsForInvalidCodes must be true or false, not ${JSON.stringify(config.errorsForInvalidCodes)}`);
    }
    this.log.info(`Invalid codes in value set includes: ${config.errorsForInvalidCodes === true ? 'an error' : 'left out, with a warning'} (errorsForInvalidCodes)`);
    if (config.conceptMapValueSetMatching !== undefined && typeof config.conceptMapValueSetMatching !== 'boolean') {
      throw new Error(`modules.tx.conceptMapValueSetMatching must be true or false, not ${JSON.stringify(config.conceptMapValueSetMatching)}`);
    }
    this.log.info(`ConceptMap elements that name a value set: ${config.conceptMapValueSetMatching === true ? 'matched' : 'not matched'} (conceptMapValueSetMatching)`);

    // Optional instance code, prefixed onto every cache-id this server issues so a
    // proxy in front of several instances can route by it (see nginx.md). Checked
    // here so a bad value stops startup rather than surfacing per endpoint.
    if (ResourceCache.checkInstanceCode(config.instanceCode)) {
      this.log.info(`Cache-ids will be issued with instance code '${config.instanceCode}'`);
    }

    // Load HTML template
    txHtml.loadTemplate();

    // Off unless the operator opts in. This gates the nav item as well as the route, so a
    // server that does not publish its library source shows no link to it.
    txHtml.setPublishLibrarySource(config.publishLibrarySource === true);
    txHtml.setSyndicationFeed(!!(config.syndication && config.syndication.enabled));
    // (a tx-worker has no view of its own, but the master does, and the launcher sends /browse there)
    const viewAt = TXModule.viewEndpointPath({ ...config, clusterRole: null });
    txHtml.setBrowsePath(viewAt === null ? null : `${viewAt}/${VIEW_SEGMENT}`);

    // Validate config
    if (!config.librarySource) {
      throw new Error('TX module requires librarySource configuration');
    }

    if (!config.endpoints || !Array.isArray(config.endpoints) || config.endpoints.length === 0) {
      throw new Error('TX module requires at least one endpoint configuration');
    }

    // Load language definitions
    const langPath = path.join(__dirname, 'data');
    this.log.info(`Loading language definitions from: ${langPath}`);
    this.languages = await LanguageDefinitions.fromFiles(langPath);
    this.languages.maxParsed = this.limits.languageTagCacheSize;
    this.log.info('Language definitions loaded');

    // Initialize i18n support
    const translationsPath = path.join(__dirname, '..', 'translations');
    this.log.info(`Loading translations from: ${translationsPath}`);
    this.i18n = new I18nSupport(translationsPath, this.languages);
    await this.i18n.load();
    this.log.info('I18n support initialized');

    // $closure keeps its tables on disk, across sessions and restarts, so it only exists
    // when the administrator turns it on and says where they go. If it is turned on and
    // the database can't be opened, that stops startup - silently running without it
    // would be worse.
    this.closureStore = null;
    // a tx-worker (cluster.md) opens neither the closure tables nor the syndication store:
    // the master owns them, and $closure and the feed are routed to it - unless
    // server.cluster.sharedClosure is on (set only with a role), when every process
    // answers $closure on the one database (see closure-store.js)
    const worker = config.clusterRole === 'tx-worker';
    const sharedClosure = config.sharedClosure === true;
    if (config.closure && config.closure.enabled && (!worker || sharedClosure)) {
      this.closureStore = new ClosureStore(config.closure, this.log, { shared: sharedClosure });
      this.closureStore.open();
      this.log.info(`$closure enabled: tables in ${this.closureStore.path}${sharedClosure ? ', shared with the other processes' : ''}`);
      const days = config.closure.retentionDays;
      // with the tables shared, the master alone drops the stale ones
      if (days && !worker) {
        const prune = async () => {
          try {
            const dropped = await this.closureStore.pruneUnused(days);
            if (dropped.length > 0) {
              this.log.info(`closure: dropped ${dropped.length} table(s) unused for ${days} days`);
            }
          } catch (error) {
            this.log.error(`closure: pruning failed: ${error.message}`);
          }
        };
        void prune(); // errors are logged inside
        this.timers.push(setInterval(() => void prune(), 24 * 60 * 60 * 1000));
      }
    }

    // Initialize metadata handler with config
    this.metadataHandler = new MetadataHandler({
      closure: this.closureStore != null || (worker && !!(config.closure && config.closure.enabled)),
      serverVersion: packageJson.version,
      txVersion: packageJson.txVersion,
      softwareName: config.softwareName || 'FHIRsmith',
      name: config.name || 'FHIRTerminologyServer',
      title: config.title || 'FHIR Terminology Server',
      description: config.description || 'FHIR Terminology Server',
      contactUrl: config.contactUrl,
      contact: config.contact,
      // when this version was released, from its CHANGELOG.md heading - or, for a snapshot,
      // when the server started
      releaseDate: config.releaseDate || reportedReleaseDate(packageJson.version, SERVER_STARTED),
      publicHost: this.publicHost
    });

    // Load the library from YAML
    this.log.info(`Loading library from: ${config.librarySource}`);
    this.library = new Library(config.librarySource, config.vsacCfg, this.log, this.stats,
      { servers: config.packageServers, timeout: config.packageServerTimeout });
    // the rest module's endpoints, for the library's rest: sources (tx/rest/rest-source.js)
    this.library.restEndpoints = Array.isArray(server.restEndpoints) ? server.restEndpoints : [];
    this.library.restDatabasesDir = server.databasesDir || require('../library/server/folder-setup').databasesDir();
    this.library.restDatabases = server.restDatabases || null;
    // the mappings module (when enabled): its txServer publishes its code systems (tx/mappings/mappings-source.js)
    this.library.mappingsConfig = server.mappings || null;
    this.library.mappingsDatabase = server.mappingsDatabase || null;
    if (config.pruneTerminologyCache !== undefined && typeof config.pruneTerminologyCache !== 'boolean') {
      throw new Error(`modules.tx.pruneTerminologyCache must be true or false, not '${config.pruneTerminologyCache}'`);
    }
    if (config.xmlConverter !== undefined && !XML_CONVERTERS.includes(config.xmlConverter)) {
      throw new Error(`modules.tx.xmlConverter must be one of ${XML_CONVERTERS.join(', ')}, not '${config.xmlConverter}'`);
    }
    this.xmlConverter = config.xmlConverter || 'model';
    // the XML models, by FHIR version (major.minor), loaded as the endpoints are set up
    this.xmlModels = new Map();
    // delete the .db and .cache files and package folders in terminology-cache that aren't used
    // (once the endpoints are set up: see below)
    this.library.pruneTerminologyCacheFiles = config.pruneTerminologyCache === true;
    if (config.clusterRole) {
      // the folder:/file: source caches are the master's, under one name every process shares
      this.library.localSourceTag = 'master';
      // the master builds the package caches; a worker only reads them
      this.library.packageCachesReadOnly = config.clusterRole === 'tx-worker';
      // the master refreshes the IANA media types registry; a worker reads its copy
      this.library.mimeTypesReadOnly = config.clusterRole === 'tx-worker';
      // the NDC and UNII databases are the master's; a worker opens
      // them read-only
      this.library.terminologyDatabasesReadOnly = config.clusterRole === 'tx-worker';
      this.library.oclCluster = config.clusterRole === 'master' ? 'leader' : 'follower';
    }

    // The syndication feed: content is recorded in the store as the library loads it, from
    // the time the administrator turns it on (see tx/syndication). One store serves every
    // endpoint, since the library is shared. If it is turned on and the store can't be
    // opened, that stops startup.
    this.syndicationStore = null;
    if (config.syndication && config.syndication.enabled && !worker) {
      this.syndicationStore = new SyndicationStore(path.join(this.library.cacheFolder, 'syndication'), this.log).open();
      this.library.syndication = this.syndicationStore;
      this.log.info(`Syndication feed enabled: store in ${this.syndicationStore.folder}`);
    }
    this.log.info(`Load...`);
    await this.library.load();
    this.log.info('Library loaded successfully');

    // Set up each endpoint
    for (const endpoint of config.endpoints) {
      await this.setupEndpoint(endpoint, app);
    }
    // the text indexes of the code systems and supplements just loaded: kept in SQLite from
    // one run to the next, and built now if they aren't there (tx-caches.js)
    this.textIndexStore = await prepareTextIndexes(this);
    // the packages' resources checked for modifier extensions in the background, so that the
    // first request to use a big one doesn't walk it (library/modifier-scan.js); the master keeps
    // the record of what passed, so an unchanged package isn't walked again next time
    void this.library.modifierScan.start({ folder: this.library.cacheFolder, write: !this.library.packageCachesReadOnly });
    // every cache, for the caches page and the memory guard
    this.caches = registerCaches(this);
    // the caches page asks every process, under the launcher (library/cluster/cluster-caches.js)
    this.cachesChannel = connectCaches((action, arg) => this.localCaches(action, arg), process,
      { cluster: !!config.clusterRole && typeof process.send === 'function' });
    // everything the library and the endpoints use is loaded: with pruneTerminologyCache, the
    // rest of terminology-cache can go
    await this.library.pruneUnusedCaches();

    this.log.info(`TX module initialized with ${config.endpoints.length} endpoint(s)`);
    // the text indexes of the global supplements (language packs), in the background: otherwise
    // the first text search of a code system with one waits for its index (seconds, for LOINC's)
    void this.warmSupplementIndexes();

    // Self-test: verify metadata generation works for each endpoint before accepting traffic
    await this.selfTest();
    await this.startView(config);
  }

  /**
   * The view of this server's content (modules.tx.view, tx/view/browser.js): the code systems
   * and concept maps an endpoint has loaded, copied into a SQLite file in the background
   * (tx/view/view.js) and browsed at <endpoint>/browse. Not on a tx-worker: one process builds
   * the file, the master, and the front door sends those pages to it (cluster.js classify)
   * @param {Object} config - modules.tx; view: { enabled, endpoint, file, maxClosurePerConcept }
   */
  /**
   * The path of the endpoint that has the view (modules.tx.view): the one its endpoint setting
   * names, or the first R5 one
   * @param {Object} config - modules.tx
   * @returns {string|null} null: no view (not enabled, a tx-worker, or no such endpoint: startView says)
   */
  static viewEndpointPath(config) {
    const settings = config && config.view;
    if (!settings || !settings.enabled || config.clusterRole === 'tx-worker') {
      return null;
    }
    const trim = (p) => String(p || '').replace(/\/+$/, '');
    const endpoint = settings.endpoint ? (config.endpoints || []).find(e => trim(e.path) === trim(settings.endpoint))
      : (config.endpoints || []).find(e => String(e.fhirVersion || '').startsWith('5'));
    return endpoint ? trim(endpoint.path) : null;
  }

  async startView(config) {
    const settings = config.view;
    if (!settings || !settings.enabled || config.clusterRole === 'tx-worker') {
      return;
    }
    const trim = (p) => String(p || '').replace(/\/+$/, '');
    const endpoint = settings.endpoint
      ? this.endpoints.find(e => trim(e.path) === trim(settings.endpoint))
      : this.endpoints.find(e => String(e.fhirVersion || '').startsWith('5'));
    if (!endpoint) {
      throw new Error(settings.endpoint ? `modules.tx.view.endpoint is ${settings.endpoint}, but there is no tx endpoint there`
        : 'modules.tx.view needs an R5 tx endpoint (or its endpoint setting to name one)');
    }
    if (!String(endpoint.fhirVersion || '').startsWith('5')) {
      throw new Error(`modules.tx.view.endpoint is ${endpoint.path}, a FHIR ${endpoint.fhirVersion} endpoint: it must be an R5 one`);
    }
    const { TxContentBrowser } = require('./view/browser');
    // (its requests are counted as the endpoint's, under their own name: the daily report says how many)
    const view = new TxContentBrowser(this.log, (ms) => this.countRequest(trim(endpoint.path), BROWSE_OPERATION, ms));
    try {
      await view.start({ endpoint: trim(endpoint.path), file: settings.file, maxClosurePerConcept: settings.maxClosurePerConcept, baseUrl: settings.baseUrl }, () => endpoint.provider || null);
    } catch (e) {
      // (its database can't be opened: the terminology server runs without its browser)
      this.log.error(`The view of ${endpoint.path}'s content could not be started: ${e.message}`);
      await view.shutdown().catch(() => {});
      return;
    }
    // (the endpoint's own router hands <endpoint>/browse to it: setupEndpoint)
    this.view = view;
    this.viewEndpoint = endpoint;
  }

  /**
   * Set up a single endpoint
   * @param {Object} endpoint - Endpoint configuration {path, fhirVersion, context}
   * @param {express.Application} app - Express application
   */
  /**
   * Build the text indexes of the global supplements (SupplementTextIndex) one after another, in
   * the background, letting other work run. Not awaited: requests are answered meanwhile, and a
   * search that needs an index before it's ready waits for that one
   */
  warmSupplementIndexes() {
    const supplements = new Map();
    for (const endpoint of this.endpoints || []) {
      for (const cs of endpoint.provider?.codeSystems?.values() || []) {
        if (cs?.jsonObj?.content === 'supplement' && cs.isGlobalSupplement() && !supplements.has(cs.vurl)) {
          supplements.set(cs.vurl, cs);
        }
      }
    }
    if (supplements.size === 0) {
      return null;
    }
    const start = Date.now();
    return (async () => {
      for (const cs of supplements.values()) {
        try {
          await SupplementTextIndex.warm(cs, 'en');
        } catch (e) {
          this.log.warn(`Unable to build the text index of the supplement ${cs.vurl}: ${e.message}`);
        }
      }
      this.log.info(`Text indexes of the global supplements built (${supplements.size}) in ${((Date.now() - start) / 1000).toFixed(1)} s`);
    })();
  }

  async setupEndpoint(endpoint, app) {
    const { path: endpointPath, context } = endpoint;
    const fhirVersion = String(endpoint.fhirVersion);

    if (!endpointPath) {
      throw new Error('Endpoint requires a path');
    }

    if (!fhirVersion) {
      throw new Error(`Endpoint ${endpointPath} requires a fhirVersion`);
    }

    // Check for path conflicts
    if (this.routers.has(endpointPath)) {
      throw new Error(`Duplicate endpoint path: ${endpointPath}`);
    }

    this.log.info(`Setting up endpoint: ${endpointPath} (FHIR v${fhirVersion}, context: ${context || 'none'})`);
    auth.defineModule('tx', { title: 'Terminology' });
    auth.addAdminPage('tx', { label: `Caches (${endpointPath})`, path: `${endpointPath}/caches`, description: 'empty the caches' });

    const router = express.Router();

    // Get cache configuration
    const cacheTimeoutMinutes = this.config.cacheTimeout || 30;
    const expansionCacheSize = this.config.expansionCacheSize || 1000;
    const expansionCacheMemoryThreshold = this.config.expansionCacheMemoryThreshold || 0;
    const expansionCacheMinMs = TXModule.expansionCacheMinMs(this.config);
    // one budget of codes for the expansion caches of all the endpoints
    if (!this.expansionCacheBudget) {
      this.expansionCacheBudget = new ExpansionCacheBudget(this.config.expansionCacheMaxCodes || 0);
      this.log.info(`Expansion caches: at most ${this.expansionCacheBudget.maxCodes} codes in all` +
        (this.config.expansionCacheMaxCodes ? '' : ' (a quarter of the heap limit, at 1 KB a code)'));
    }
    // the XML (and JSON) of large resources, kept for next time (tx/xml/xml-fragment-cache.js)
    if (!FhirXmlBase.fragmentCache && this.config.xmlCacheMB !== 0) {
      const mb = this.config.xmlCacheMB ?? DEFAULT_XML_CACHE_MB;
      const cache = new XmlFragmentCache({ budgetBytes: mb * 1024 * 1024 });
      // emptied by the memory guard and the caches page (tx-caches.js registerCaches)
      FhirXmlBase.setFragmentCache(cache);
      this.log.info(`XML (and JSON) cache: at most ${mb} MB`);
    }
    // Content-hashed LRU cache for repeated inline Parameters resources (tx-resource, etc.)
    if (!this.rawUploadCache && this.config.rawUploadCacheMB !== 0) {
      const mb = this.config.rawUploadCacheMB ?? DEFAULT_RAW_UPLOAD_CACHE_MB;
      this.rawUploadCache = new RawUploadCache({
        budgetBytes: mb * 1024 * 1024,
        verifyImmutability: isDebugging()
      });
      // emptied by the memory guard and the caches page (tx-caches.js registerCaches)
      this.log.info(`Raw upload cache: at most ${mb} MB of raw JSON`);
    }

    // Store endpoint info for provider creation
    const endpointInfo = {
      path: endpointPath,
      fhirVersion,
      context: context || null,
      // server.cluster.sharedCache (cluster.md, "Options"; set only with a role): one SQLite
      // file that every process shares. Otherwise this process's memory, as ever
      resourceCache: this.config.sharedCache ? this.createSharedResourceCache(endpointPath) : new ResourceCache(this.stats),
      expansionCache: new ExpansionCache(this.stats, expansionCacheSize, expansionCacheMemoryThreshold, this.expansionCacheBudget, expansionCacheMinMs)
    };
    // the model-driven XML converter's model for this FHIR version (null: the tx/xml classes)
    endpointInfo.xmlModel = this.xmlConverter === 'legacy' ? null : await this.xmlModelFor(fhirVersion);
    // Create the provider once for this endpoint
    endpointInfo.provider = await this.library.cloneWithFhirVersion(fhirVersion, context, endpointPath);
    for (const old of ['ecosystemResolution', 'ecosystemExcludedServers']) {
      if (this.config[old] !== undefined) {
        throw new Error(`modules.tx.${old} has been replaced by modules.tx.ecosystem (see tx/README.md)`);
      }
    }
    const ecosystem = EcosystemResolver.checkConfig(this.config.ecosystem);
    if (ecosystem) {
      if (!this.ecosystemResolver) {
        this.ecosystemResolver = new EcosystemResolver(ecosystem);
        this.log.info(`Code systems not held here are looked for in the ecosystem (${this.ecosystemResolver.registry})`);
      }
      endpointInfo.provider.ecosystem = this.ecosystemResolver;
    }

    // Set up periodic pruning of the resource cache
    // cacheTimeout is in minutes, default to 30 minutes
    const cacheTimeoutMs = cacheTimeoutMinutes * 60 * 1000;
    const pruneIntervalMs = 5 * 60 * 1000; // Run every 5 minutes
    // Tell the cache what timeout it is being pruned against, so $cache-control?mode=check
    // can report it and a client can size its keepalive interval to this server rather
    // than guessing at a number it has no way to see.
    endpointInfo.resourceCache.setIdleTimeout(cacheTimeoutMs);
    endpointInfo.resourceCache.setInstanceCode(this.config.instanceCode);
    endpointInfo.resourceCache.setLimits(this.limits.cacheMaxConcepts, this.limits.cacheMaxTotalConcepts);
    endpointInfo.resourceCache.setResendLimit(this.limits.cacheResendMaxConcepts, this.config.cacheResendPrimary === true);
    if (this.stats) {
      this.stats.addTask("Client Cache", "5 min");
    }
    const updateCodeSystemList = async () => {
      try {
        await endpointInfo.provider.updateCodeSystemList();
      } catch (error) {
        this.log.error(`Error updating CodeSystem list for ${endpointPath}: ${error.message}`);
      }
    };
    this.timers.push(setInterval(() => void updateCodeSystemList(), 60 * 1000)); // errors are logged inside
    this.log.info(`CodeSystem list update scheduled for ${endpointPath}`);
    this.timers.push(setInterval(() => {
      endpointInfo.resourceCache.prune(cacheTimeoutMs);
    }, pruneIntervalMs));
    this.log.info(`Resource cache pruning enabled for ${endpointPath}: timeout ${cacheTimeoutMinutes} minutes, check interval 5 minutes`);

    // Set up periodic memory pressure check for expansion cache (if threshold configured)
    if (expansionCacheMemoryThreshold > 0) {
      if (this.stats) {
        this.stats.addTask("Expansion Cache", "5 min");
      }
      this.timers.push(setInterval(() => {
        if (endpointInfo.expansionCache.checkMemoryPressure()) {
          this.log.info(`Expansion cache memory pressure detected for ${endpointPath}, evicted oldest half`);
        }
      }, pruneIntervalMs));
      this.log.info(`Expansion cache for ${endpointPath}: max ${expansionCacheSize} entries, min ${expansionCacheMinMs}ms, memory threshold ${expansionCacheMemoryThreshold}MB`);
    } else {
      this.log.info(`Expansion cache for ${endpointPath}: max ${expansionCacheSize} entries, min ${expansionCacheMinMs}ms, no memory threshold`);
    }

    // Middleware to attach provider, context, and timing to request, and wrap res.json for HTML
    router.use((req, res, next) => {
      // Increment request count
      endpointInfo.provider.requestCount++;

      // Generate unique request ID
      const requestId = this.generateRequestId();

      // Get Accept-Language header for language preferences
      const acceptLanguage = req.get('Accept-Language') || 'en';

      // Create operation context with language, ID, time limit, and caches.
      // The time limit is a compute-time budget (see OperationContext._clock)
      // and is configurable (config.operationTimeLimit, seconds). The default
      // sits deliberately under common client timeouts (okhttp reads give up at
      // 10-30s): if the server's limit is >= the client's, the client hangs up
      // first and the carefully-built too-costly OperationOutcome is written to
      // a socket nobody is reading.
      let opContext;
      try {
        opContext = new OperationContext(
          acceptLanguage, this.i18n, requestId, this.config.operationTimeLimit ?? 20,
          endpointInfo.resourceCache, endpointInfo.expansionCache
        );
      } catch (err) {
        // the Accept-Language entries that can't be read are left out, so this isn't expected;
        // if the context can't be made from the request, it's still the client's error: 400, not 500
        err.statusCode = err.statusCode || 400;
        throw err;
      }
      opContext.usageTracker = this.usageTracker;
      // Normalise the cache-id from the X-Cache-Id header onto the operation
      // context once, here, so every worker honours a front-loaded cache no
      // matter how it later assembles its Parameters (some use buildParameters,
      // others read req.body / query directly). The cache-id parameter is
      // withdrawn: a request with one is refused (parameter-types.js).
      opContext.cacheId = req.get('X-Cache-Id') || null;
      // the answer says whether the request added the resources it supplied to its cache: false
      // (noteCacheNotAdded) until the cache takes them
      if (opContext.cacheId) {
        opContext._cacheAdded.onAdded = () => {
          if (!res.headersSent) {
            res.setHeader(CACHE_ADDED_HEADER, 'true');
          }
        };
      }
      // named in the message if the operation runs out of time
      opContext.operationName = OperationContext.operationNameFor(req.path);
      // a request another server sent on while resolving a code system through the ecosystem
      // isn't resolved through the ecosystem again (see EcosystemResolver)
      opContext.ecosystemForwarded = !!req.get(FORWARDED_HEADER);
      // sending a code system the server supports itself (TerminologyWorker.refuseSpecialCodeSystem):
      // who is asking is looked up only if the request sends one
      opContext.specialCodeSystems = this.specialCodeSystems;
      opContext.administratorEmail = this.administratorEmail;
      opContext.mayUploadSpecialCheck = () => auth.principal(req).then(p => !!p && p.has('tx', SPECIAL_CODE_SYSTEM_ROLE));

      // Attach everything to request
      req.txProvider = endpointInfo.provider;
      req.txEndpoint = endpointInfo;
      req.txStartTime = Date.now();
      req.txOpContext = opContext;
      req.txLanguages = this.languages;
      req.txI18n = this.i18n;
      req.txLog = this.log;

      // Release any code-system providers that opened sqlite connections
      // during this request. closeProviders() is idempotent so it's safe
      // for both events to fire. Listeners are sync; the close itself
      // runs fire-and-forget on the event loop.
      const releaseProviders = () => {
        opContext.closeProviders().catch((err) => {
          try { this.log.warn(`closeProviders failed: ${err && err.message}`); } catch (_) { /* ignore */ }
        });
      };
      res.on('finish', releaseProviders);
      res.on('close', releaseProviders);

      // If the connection closes before the response was completed, the client
      // has given up (timeout, cancelled build, dropped connection). Mark the
      // operation so it aborts at its next yield point instead of computing a
      // response nobody will read.
      res.on('close', () => {
        if (!res.writableEnded) {
          opContext.markClientGone();
        }
      });

      // Add X-Request-Id header to response
      res.setHeader('X-Request-Id', requestId);

      // Wrap res.json to intercept and convert to HTML if browser requests it, and log the request
      const originalJson = res.json;

      res.json = async (data) => {
        try {
          // the operation's time; what follows (version conversion, serialising) is timed
          // separately: for a large resource it can be the larger part
          const serialiseStart = Date.now();
          const duration = serialiseStart - req.txStartTime;
          const negotiated = this.negotiatedFormat(req);
          const isHtml = negotiated.kind === 'html';
          const xmlFmt = !isHtml && negotiated.kind === 'xml' ? negotiated.mime : null;
          const jsonFmt = isHtml ? null : (negotiated.kind === 'json' ? negotiated.mime : 'application/fhir+json');
          // the client has hung up: there is no one to serialise the response for. (499, as nginx
          // logs a client that closed the connection, though nothing is sent)
          const abandon = () => {
            this.log.info(`[${requestId}] ${req.method} ${isHtml ? 'html' : (xmlFmt ? 'xml' : 'json')} 499 ${duration}+${Date.now() - serialiseStart}ms 0: ${req.originalUrl} (the client disconnected before the response was sent))`);
            return res;
          };
          if (opContext.clientGone) {
            return abandon();
          }
          // what the code system providers the operation used ask to be said to the client
          // (licence notices: tx/library/client-statements.js)
          setStatementHeaders(res, opContext.clientStatements());
          // a stored resource that was read: its ETag, from where it came from (library/fhir/etags.js),
          // and a 304 at once if the client has it already. Not for HTML, where the page around
          // the resource varies
          if (!isHtml && req.txStoredResource === data && data && (req.method === 'GET' || req.method === 'HEAD') && res.statusCode === 200) {
            const format = xmlFmt ? 'xml' : 'json';
            res.setHeader('ETag', storedResourceETag(data, format, endpointInfo.fhirVersion,
              { sourcePackage: req.sourcePackage, contentHash: req.txStoredContentHash }));
            if (req.fresh) {
              res.status(304).end();
              this.log.info(`[${requestId}] ${req.method} ${format} 304 ${duration}ms 0: ${req.originalUrl} )`);
              return res;
            }
          }

          let responseSize;
          let result;
          let serialisedAt = null;

          // Frozen per-endpoint /metadata (CapabilityStatement & TerminologyCapabilities)
          // responses: serialised once per format into a pre-encoded UTF-8 Buffer with a
          // pre-computed weak ETag so repeat GET/HEAD calls skip conversion, serialisation,
          // and UTF-8 encoding while preserving conditional GET (If-None-Match -> 304).
          const metaEntry = !isHtml && req.txImmutableMetadataEntry && req.txImmutableMetadataEntry.jsonObj === data &&
            (req.method === 'GET' || req.method === 'HEAD') && res.statusCode === 200 &&
            (!xmlFmt || this.xmlConverter !== 'compare')
            ? req.txImmutableMetadataEntry : null;
          if (metaEntry) {
            const fmt = xmlFmt || jsonFmt;
            const format = xmlFmt ? 'xml' : 'json';
            const formatKey = xmlFmt ? `xml|${endpointInfo.fhirVersion}|${this.xmlConverter || ''}` : `json|${endpointInfo.fhirVersion}`;
            let frozen = metaEntry.rendered.get(formatKey);
            if (!frozen) {
              const versioned = this.transformResourceForVersion(data, endpointInfo.fhirVersion);
              let buf;
              if (xmlFmt) {
                try {
                  const parts = await this.resourceToXmlParts(versioned, req, () => !opContext.clientGone);
                  const bufs = parts.map(p => (Buffer.isBuffer(p) ? p : Buffer.from(p, 'utf8')));
                  buf = bufs.length === 1 ? bufs[0] : Buffer.concat(bufs);
                } catch (err) {
                  if (err.abandoned) {
                    return abandon();
                  }
                  throw err;
                }
              } else {
                const jsonStr = JSON.stringify(versioned);
                this.checkProperJson(jsonStr);
                buf = Buffer.from(jsonStr, 'utf8');
              }
              const hash = crypto.createHash('sha1').update(buf).digest('base64url').substring(0, 27);
              frozen = { buf, etag: `W/"${buf.length}-${hash}"` };
              metaEntry.rendered.set(formatKey, frozen);
            }
            res.setHeader('ETag', frozen.etag);
            if (req.fresh) {
              res.status(304).end();
              this.log.info(`[${requestId}] ${req.method} ${format} 304 ${duration}ms 0: ${req.originalUrl} )`);
              return res;
            }
            res.setHeader('Content-Type', fmt.includes('charset=') ? fmt : `${fmt}; charset=utf-8`);
            serialisedAt = Date.now();
            responseSize = await FhirXmlBase.writeXmlParts(res, [frozen.buf]);
            result = res;
          } else {
            data = this.transformResourceForVersion(data, endpointInfo.fhirVersion);
          }

          if (metaEntry) {
            // Already sent from frozen per-endpoint /metadata cache
          } else if (isHtml) {
            // Allocate TxHtmlRenderer lazily only when rendering HTML responses
            const txhtml = new TxHtmlRenderer(new Renderer(opContext, endpointInfo.provider), this.liquid, this.languages, this.i18n, endpointInfo.path);
            // someone not logged in: the links past what they may see go to the login page
            txhtml.loginUrlFor = req.txLoginFor ? (url => auth.loginUrl(req, url)) : null;
            // _format=html/fragment: the rendering only, with no page around it, for a
            // page that runs an operation and puts the result inside itself (the ECL
            // panel does this). The rendering is the same either way, so an error comes
            // back as the rendered OperationOutcome rather than as something the caller
            // has to handle separately. _format=html/result is the same, but the
            // rendering is the one a page of its own has (a transient expansion keeps its
            // summary of what was asked: the code system operations tab).
            // the statements after rendering: the page can show codes from more code systems
            // than the operation used
            const rendered = await txhtml.render(data, req);
            const statements = opContext.clientStatements();
            setStatementHeaders(res, statements);
            const content = rendered + statementsHtml(statements);
            const htmlQuery = (req.url === undefined || req.url.indexOf('?') !== -1) ? req.query : null;
            const fragment = ['html/fragment', 'html/result'].includes(htmlQuery?._format || htmlQuery?.format);
            // Keep endpoint landing pages and resource reads indexable; mark operation
            // results and search results noindex, nofollow so crawlers don't index
            // combinatorial outputs.
            const isOperation = /\/\$[^/]+/.test(req.path);
            const isSearch = (data && data.resourceType === 'Bundle' && data.type === 'searchset')
              || /^\/(CodeSystem|ValueSet|ConceptMap)(\/_search)?\/?$/.test(req.path);
            const noindex = isOperation || isSearch;
            const html = fragment ? content
              : await txhtml.renderPage(txhtml.buildTitle(data, req), content, req.txEndpoint, req.txStartTime, { noindex });
            responseSize = Buffer.byteLength(html, 'utf8');
            res.setHeader('Content-Type', 'text/html');
            if (noindex) {
              res.setHeader('X-Robots-Tag', 'noindex, nofollow');
            }
            result = res.send(html);
          } else if (xmlFmt) {
            try {
              const parts = await this.resourceToXmlParts(data, req, () => !opContext.clientGone);
              res.setHeader('Content-Type', xmlFmt);
              if (parts.length === 1 && typeof parts[0] === 'string') {
                responseSize = Buffer.byteLength(parts[0], 'utf8');
                result = res.send(parts[0]);
              } else {
                // a large resource: written in its parts, never joined (see toXmlChunksAsync). The
                // time logged is the time to serialise, not to send (which is up to the client)
                serialisedAt = Date.now();
                responseSize = await FhirXmlBase.writeXmlParts(res, parts);
                result = res;
              }
            } catch (err) {
              if (err.abandoned) {
                return abandon();
              }
              // Fall back to JSON if XML conversion not supported (the stack is in the log, with
              // the message: the console gets what the log's settings say it does)
              this.log.warn(`XML conversion failed for ${data.resourceType}: ${err.message}, falling back to JSON`, { stack: err.stack });
              res.setHeader('Content-Type', jsonFmt);
              const jsonStr = JSON.stringify(data);
              responseSize = Buffer.byteLength(jsonStr, 'utf8');
              result = originalJson.call(res, data);
            }
          } else {
            // Fast synchronous path for small JSON responses (Parameters, OperationOutcome, etc.);
            // large resources & Bundles use async resourceToJsonParts with XmlFragmentCache.
            const fastJson = tryFastSmallJson(data, FhirXmlBase.fragmentCache);
            if (fastJson !== null) {
              res.setHeader('Content-Type', jsonFmt);
              this.checkProperJson(fastJson);
              responseSize = Buffer.byteLength(fastJson, 'utf8');
              result = res.send(fastJson);
            } else {
              // the JSON of large arrays comes from the XML cache, when it's there; a Bundle is made
              // an entry at a time, letting other requests run between (tx/json-serialise.js)
              let parts;
              try {
                parts = await resourceToJsonParts(data, FhirXmlBase.fragmentCache, undefined, () => !opContext.clientGone);
              } catch (err) {
                if (err.abandoned) {
                  return abandon();
                }
                throw err;
              }
              res.setHeader('Content-Type', jsonFmt);
              if (parts.length === 1) {
                this.checkProperJson(parts[0]);
                responseSize = Buffer.byteLength(parts[0], 'utf8');
                // send the string built above: res.json(data) would serialise the resource again
                result = res.send(parts[0]);
              } else {
                // written in its parts, never joined (nor hashed for an ETag, as res.send would)
                serialisedAt = Date.now();
                responseSize = await FhirXmlBase.writeXmlParts(res, parts);
                result = res;
              }
            }
          }

          // Log the request with request ID
          const format = isHtml ? 'html' : (xmlFmt ? 'xml' : 'json');
          let li = req.logInfo ? "(" + req.logInfo + ")" : "";
          // operation+serialising, when serialising took long enough to matter (e.g. "5+6120ms")
          const serialiseMs = (serialisedAt ?? Date.now()) - serialiseStart;
          const timing = serialiseMs >= SERIALISE_LOG_MS ? `${duration}+${serialiseMs}ms` : `${duration}ms`;
          this.log.info(`[${requestId}] ${req.method} ${format} ${res.statusCode} ${timing} ${responseSize}: ${req.originalUrl} ${li})`);
          // a slow request: what it asked, so that it can be repeated (the line above has the url)
          const slowMs = (this.config.slowRequestSeconds ?? 30) * 1000;
          const total = duration + serialiseMs;
          if (slowMs > 0 && total >= slowMs) {
            const body = req.method === 'POST' || req.method === 'PUT' ? summariseBody(req.body) : '';
            this.log.warn(`[${requestId}] slow request (${Math.round(total / 1000)}s): ${req.method} ${req.originalUrl}` +
              (req.get('Accept-Language') ? ` Accept-Language: ${req.get('Accept-Language')}` : '') + (body ? ` body: ${body}` : ''));
          }

          return result;
        } catch (err) {
          this.log.error(`Error rendering response: ${err.message}`, { stack: err.stack });
          res.status(500).send('Internal Server Error');
        }
      };

      next();
    });

    // Who is logged in, and what needs a login (auth.loginForExpensive: see checkLogin). Before
    // the body is parsed: a request that is refused costs nothing more
    router.use((req, res, next) => {
      const go = this.checkLoginFast(req, res);
      if (go === true) {
        next();
      } else if (go && typeof go.then === 'function') {
        void go.then(ok => (ok ? next() : undefined), next);
      }
    });

    // CORS is handled once at the app level (server.js, from config.server.cors).
    // Do not set Access-Control-* headers here - doing so stacks a second
    // CORS layer and produces duplicate, conflicting headers that browsers
    // reject.

    // The query's values (all strings) against the kinds of the parameters the operations know
    // (parameter-types.js): count=two is a 400 here, for every operation.
    // Skip Express's req.query getter when the URL has no query string.
    router.use((req, res, next) => {
      if (req.url === undefined || req.url.indexOf('?') !== -1) {
        const query = req.query;
        if (query && Object.keys(query).length > 0) {
          const parameter = [];
          for (const [name, value] of Object.entries(query)) {
            for (const v of (Array.isArray(value) ? value : [value])) {
              if (typeof v === 'string') {
                parameter.push({ name, valueString: v });
              }
            }
          }
          const issue = parameterTypeIssue({ resourceType: 'Parameters', parameter }, this.i18n, this.requestLanguages(req));
          if (issue) {
            return res.status(400).json(outcomeFromError(issue));
          }
        }
      }
      next();
    });

    // JSON/XML body parsing - accept FHIR JSON and XML media types
    // Handle body that may already be read as a Buffer by app-level middleware
    router.use((req, res, next) => {
      const contentType = req.get('Content-Type') || '';
      const contentTypeLower = contentType.toLowerCase();
      // the body as R5 (converted a piece at a time, letting other requests run: the expansion of
      // a value set in the body can have tens of thousands of codes), then on
      const finish = (preConverted = null) => {
        if (!req.body) {
          return checked();
        }
        if (preConverted && preConverted.size > 0 && req.body.resourceType === 'Parameters') {
          (async () => {
            for (const p of req.body.parameter || []) {
              if (p && p.resource && !preConverted.has(p.resource)) {
                p.resource = await convertResourceToR5Async(p.resource, req.txEndpoint.fhirVersion);
              }
            }
            checked();
          })().catch(e => next(e));
          return;
        }
        convertResourceToR5Async(req.body, req.txEndpoint.fhirVersion)
          .then(body => {
            req.body = body;
            checked();
          }, e => next(e));
      };
      const checked = () => {
        // implicit rules on the Parameters, or a parameter with a modifier extension, that the server
        // doesn't understand: every operation refuses it (the resources in the parameters are
        // checked where they're used)
        try {
          Extensions.checkNoParameterImplicitRules(req.body);
          Extensions.checkNoParameterModifiers(req.body);
        } catch (e) {
          return res.status(e.statusCode || 400).json(outcomeFromError(e));
        }
        // the parameters' values are what they say they are, and what the parameter needs
        // (parameter-types.js): not a crash later, or an answer that echoes invalid content
        if (req.body && req.body.resourceType === 'Parameters') {
          const issue = parameterTypeIssue(req.body, this.i18n, this.requestLanguages(req));
          if (issue) {
            return res.status(400).json(outcomeFromError(issue));
          }
        }
        next();
      };

      // The body was bigger than the server accepts (server.maxBodyMB; see below)
      if (req.bodyTooLarge) {
        return res.status(413).json(buildOperationOutcome('error', 'too-costly',
          `The request body is bigger than this server accepts (${req.bodyTooLarge.limit} bytes)`));
      }

      // Malformed JSON rejected by the app-level JSON body parser (see below)
      if (req.bodyParseError) {
        return res.status(400).json(outcomeFromError(new Issue('error', 'invalid', null, 'INVALID_JSON',
          this.i18n.translate('INVALID_JSON', req.txOpContext.langs, [req.bodyParseError.message]), 'invalid-data', 400)));
      }

      // Only process POST/PUT
      if (req.method !== 'POST' && req.method !== 'PUT') {
        return next();
      }

      // a body sent without a Content-Length (chunked) is measured once it has been read: before
      // it is parsed, when it is FHIR JSON or XML (uncachedMaxBodyMB; see refuseUncachedBody)
      // byteLength, not length: only a Buffer has it, so a parsed body (an object, or an array
      // from a tampered request) can't be measured by mistake - and CodeQL can see that
      const bodyBytes = Buffer.isBuffer(req.body) ? req.body.byteLength : Buffer.isBuffer(req.rawBody) ? req.rawBody.byteLength : NaN;
      if (this.refuseUncachedBody(req, res, bodyBytes)) {
        return;
      }

      if (contentTypeLower.includes('application/json') ||
        contentTypeLower.includes('application/fhir+json') ||
        contentTypeLower.includes('application/json+fhir')) {

        // the body as it came: a Buffer (application/json too: keepJsonRaw), or, from something that
        // parsed it before this module, the object, with its bytes alongside (req.rawBody)
        const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.isBuffer(req.rawBody) ? req.rawBody : null;
        // (byteLength, as above: only a Buffer has it)
        if (!bytes || !bytes.byteLength) {
          // (an empty application/json body was {}, from express.json, before keepJsonRaw)
          if (Buffer.isBuffer(req.body) && req.keepJsonRaw && !contentTypeLower.includes('fhir')) {
            req.body = {};
          }
          return finish();
        }
        // a property more than once in an object is refused: parsing kept only the last, so the
        // request isn't the one that was sent (library/fhir/json-duplicates); not looked for in what
        // the validator and the IG Publisher send (skipsDuplicateCheck)
        const checkDuplicates = !TXModule.skipsDuplicateCheck(req.get('User-Agent'));
        const dupOptions = (body) => ({
          acceptLanguage: req.get('Accept-Language'),
          resourceType: body && typeof body === 'object' ? body.resourceType : undefined
        });
        const invalid = (e) => res.status(400).json(outcomeFromError(new Issue('error', 'invalid', null, 'INVALID_JSON',
          this.i18n.translate('INVALID_JSON', req.txOpContext.langs, [e.message]), 'invalid-data', 400)));

        const runStandardJson = () => {
          if (Buffer.isBuffer(req.body) && bytes.byteLength >= this.asyncParseBytes) {
            // a big body: decoded, scanned and parsed a piece at a time, letting other requests run
            // (asyncParseMB): JSON.parse of 20-30 MB held the event loop for 2-3 s on tx.fhir.org
            (async () => {
              const text = await decodeUtf8Async(bytes);
              let parsed;
              try {
                parsed = await parseJsonAsync(text, { duplicates: checkDuplicates });
              } catch (e) {
                if (e instanceof SyntaxError) {
                  return invalid(e);
                }
                throw e;
              }
              const duplicates = outcomeForDuplicates(text, parsed.duplicates, dupOptions(parsed.value));
              if (duplicates) {
                return res.status(400).json(duplicates);
              }
              req.body = parsed.value;
              finish();
            })().catch(e => next(e));
            return;
          }

          // the text as it came
          const text = bytes.toString('utf8');
          if (Buffer.isBuffer(req.body)) {
            try {
              req.body = JSON.parse(text);
            } catch (e) {
              return invalid(e);
            }
          }
          if (!checkDuplicates) {
            return finish();
          }
          // Scanned a piece at a time, letting other requests run: a 40 MB body took a second or more
          duplicatesOutcomeAsync(text, dupOptions(req.body))
            .then(duplicates => (duplicates ? res.status(400).json(duplicates) : finish()))
            // (a failure in the scan, or in sending the answer)
            .catch(e => next(e));
        };

        // Fast path for large JSON Parameters bodies carrying repeated inline resources:
        // verifies large "resource" slices by SHA-256 directly on the raw UTF-8 Buffer,
        // skipping UTF-8 decoding, JSON.parse, duplicate scanning, and R5 conversion on hits.
        if (this.rawUploadCache && bytes.byteLength >= this.rawUploadCache.minBodyBytes) {
          parseParametersBufferAsync(bytes, {
            fhirVersion: req.txEndpoint.fhirVersion,
            cache: this.rawUploadCache,
            asyncParseBytes: this.asyncParseBytes
          })
            .then(fast => {
              if (fast) {
                req.body = fast.body;
                finish(fast.preConverted);
                return;
              }
              runStandardJson();
            })
            .catch(e => next(e));
          return;
        }

        runStandardJson();
        return;

      } else if (contentTypeLower.includes('application/xml') ||
        // Handle XML
        contentTypeLower.includes('application/fhir+xml') ||
        contentTypeLower.includes('application/xml+fhir') ||
        contentTypeLower.includes('text/xml')) {

        let xmlStr;
        if (Buffer.isBuffer(req.body)) {
          xmlStr = req.body.toString('utf8');
        } else if (typeof req.body === 'string') {
          xmlStr = req.body;
        }

        if (xmlStr) {
          try {
            req.body = this.xmlToResource(xmlStr, req);
          } catch (e) {
            this.log.error(`XML parse error: ${e.message}`);
            return res.status(400).json(buildOperationOutcome('error', 'invalid', `Invalid XML: ${e.message}`));
          }
        }
      } else if (contentType.split(';')[0].trim().toLowerCase() != 'application/x-www-form-urlencoded') {
        // compare the media type alone: a form post may carry a charset parameter
        const message = contentType
          ? `Unsupported Media Type: ${contentType}`
          : `No Content-Type was given for this ${req.method}; use application/fhir+json or application/fhir+xml`;
        return res.status(415).json(buildOperationOutcome('error', 'invalid', message));
      }

      finish();
    });

    // Install guarded form-urlencoded parser and endpoint trailing-slash redirect once per app
    // rather than stacking duplicate middleware for every registered endpoint.
    let appState = APP_TX_STATE.get(app);
    if (!appState) {
      appState = { endpointRedirects: new Map() };
      APP_TX_STATE.set(app, appState);
      const urlencoded = express.urlencoded({ extended: true });
      app.use((req, res, next) => {
        const ct = req.headers['content-type'];
        if (ct && ct.toLowerCase().includes('application/x-www-form-urlencoded')) {
          return urlencoded(req, res, next);
        }
        next();
      });
      app.use((req, res, next) => {
        const target = appState.endpointRedirects.get(req.path);
        if (target) {
          return res.redirect(301, target);
        }
        next();
      });
    }
    appState.endpointRedirects.set(endpointPath, endpointPath + '/');

    // The OpenAPI description, on the endpoints it describes (R5)
    if (txOpenApi.describes(fhirVersion)) {
      this.setupOpenApi(router, endpointInfo);
    }

    // Set up routes
    this.setupRoutes(router, endpointInfo.path);

    // A body over the size limit or with invalid JSON is refused by the body parsers, which
    // run before this router, and Express would answer with its HTML error page. Note it and
    // carry on, so the router answers with an OperationOutcome, in the format the client asked for
    app.use(endpointPath, (err, req, res, next) => {
      if (err.type === 'entity.too.large') {
        req.bodyTooLarge = err;
        return next();
      }
      if (err.type === 'entity.parse.failed') {
        req.bodyParseError = err;
        return next();
      }
      return next(err);
    });

    // the view of this endpoint's content (modules.tx.view, startView), when it is the endpoint
    // that has it: pages of their own, not the endpoint's resources (the view starts later)
    if (TXModule.viewEndpointPath(this.config) === endpointPath.replace(/\/+$/, '')) {
      app.use(`${endpointPath}/${VIEW_SEGMENT}`, (req, res, next) => (this.view ? this.view.router(req, res, next) : next()));
    }

    // Register the router with the app
    app.use(endpointPath, router);
    this.routers.set(endpointPath, router);
    this.endpoints.push(endpointInfo);

    this.log.info(`Endpoint ${endpointPath} registered`);
  }

  /**
   * The OpenAPI description of an endpoint: /openapi.json, /openapi.yaml, and /openapi (an
   * HTML reference for browsers, the JSON otherwise), and an RFC 8631 Link header on every
   * response that points to them. These are sent directly, not through the res.json the
   * endpoint wraps for FHIR resources.
   *
   * @param {express.Router} router
   * @param {Object} endpointInfo
   */
  setupOpenApi(router, endpointInfo) {
    const doc = txOpenApi.forEndpoint(endpointInfo.path);
    const sendJson = (res) => res.type('application/json').send(doc.getJson());
    router.use((req, res, next) => {
      res.setHeader('Link', `<${req.baseUrl}/openapi.json>; rel="service-desc", <${req.baseUrl}/openapi>; rel="service-doc"`);
      next();
    });
    const count = (start) => this.countRequest(endpointInfo.path, 'openapi', Date.now() - start);
    router.get('/openapi.json', (req, res) => {
      const start = Date.now();
      try {
        sendJson(res);
      } finally {
        count(start);
      }
    });
    router.get('/openapi.yaml', (req, res) => {
      const start = Date.now();
      try {
        res.type('application/yaml').send(doc.getYaml());
      } finally {
        count(start);
      }
    });
    router.get('/openapi', async (req, res) => {
      const start = Date.now();
      try {
        if (!txHtml.acceptsHtml(req)) {
          return sendJson(res);
        }
        const txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txProvider), this.liquid, this.languages, this.i18n, endpointInfo.path);
        const html = await txhtml.renderPage('API', doc.renderHtml(), endpointInfo, req.txStartTime);
        res.setHeader('Content-Type', 'text/html');
        res.send(html);
      } finally {
        count(start);
      }
    });
  }

  /**
   * Set up routes for an endpoint
   * @param {express.Router} router - Express router
   * @param {string} endpointPath - the endpoint these routes belong to, e.g.
   *   '/tx/r4'. Captured by the handlers below so that every request is
   *   counted against the endpoint that served it, not just the operation.
   */
  setupRoutes(router, endpointPath) {
    const resourceTypes = ['CodeSystem', 'ValueSet', 'ConceptMap'];

    // ===== Operations =====


    // CodeSystem/$lookup (GET and POST)
    router.get('/CodeSystem/\\$lookup', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new LookupWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res);
      } finally {
        this.countRequest(endpointPath, '$lookup', Date.now() - start, req);
      }
    });
    router.post('/CodeSystem/\\$lookup', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new LookupWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res);
      } finally {
        this.countRequest(endpointPath, '$lookup', Date.now() - start, req);
      }
    });

    // CodeSystem/$subsumes (GET and POST)
    router.get('/CodeSystem/\\$subsumes', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new SubsumesWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res);
      } finally {
        this.countRequest(endpointPath, '$subsumes', Date.now() - start, req);
      }
    });
    router.post('/CodeSystem/\\$subsumes', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new SubsumesWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res);
      } finally {
        this.countRequest(endpointPath, '$subsumes', Date.now() - start, req);
      }
    });

    // CodeSystem/$validate-code (GET and POST)
    router.get('/CodeSystem/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleCodeSystem(req, res);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }
    });
    router.post('/CodeSystem/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleCodeSystem(req, res);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }
    });

    // CodeSystem/$batch-validate-code (POST only: other methods get 405, below)
    router.post('/CodeSystem/\\$batch-validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new BatchValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleCodeSystem(req, res);
      } finally {
        this.countRequest(endpointPath, '$batch', Date.now() - start, req);
      }
    });
    // ValueSet/$validate-code (GET and POST)
    router.get('/ValueSet/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleValueSet(req, res);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }
    });
    router.post('/ValueSet/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleValueSet(req, res);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }
    });

    // ValueSet/$compare(GET and POST)
    router.get('/ValueSet/\\$compare', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new CompareWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res);
      } finally {
        this.countRequest(endpointPath, '$compare', Date.now() - start, req);
      }
    });
    router.post('/ValueSet/\\$compare', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new CompareWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res);
      } finally {
        this.countRequest(endpointPath, '$compare', Date.now() - start, req);
      }
    });

    // ValueSet/$batch-validate-code (POST only: other methods get 405, below)
    router.post('/ValueSet/\\$batch-validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new BatchValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleValueSet(req, res);
      } finally {
        this.countRequest(endpointPath, 'validate', Date.now() - start, req);
      }
    });

    // $batch-validate-code is POST only. This has to come before the read route
    // (/:id), which would otherwise take a GET as a read of a resource with that id
    router.all(['/CodeSystem/\\$batch-validate-code', '/ValueSet/\\$batch-validate-code'], (req, res) => {
      res.setHeader('Allow', 'POST');
      return res.status(405).json(this.operationOutcome('error', 'not-supported',
        `Method ${req.method} is not supported`, 'not-supported'));
    });

    // ValueSet/$expand (GET and POST)
    router.get('/ValueSet/\\$expand', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ExpandWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n, this.internalLimit(req), this.externalLimit(req), this.walkLimit(req));
        worker.errorsForInvalidCodes = this.config.errorsForInvalidCodes === true;
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$expand', Date.now() - start, req);
      }
    });
    router.post('/ValueSet/\\$expand', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ExpandWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n, this.internalLimit(req), this.externalLimit(req), this.walkLimit(req));
        worker.errorsForInvalidCodes = this.config.errorsForInvalidCodes === true;
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$expand', Date.now() - start, req);
      }
    });

    // $cache-control (GET and POST) - base-level operation: mode=start|end
    router.get('/\\$cache-control', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new CacheControlWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$cache-control', Date.now() - start, req);
      }
    });
    router.post('/\\$cache-control', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new CacheControlWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$cache-control', Date.now() - start, req);
      }
    });

    // ConceptMap/$translate (GET and POST)
    router.get('/ConceptMap/\\$translate', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new TranslateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$translate', Date.now() - start, req);
      }
    });
    router.post('/ConceptMap/\\$translate', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new TranslateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$translate', Date.now() - start, req);
      }
    });

    // $closure (GET and POST). System level: the OperationDefinition is
    // ConceptMap-closure, but it is declared system=true, type=false (#100).
    router.get('/\\$closure', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ClosureWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n, this.closureStore, this.config.closure);
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$closure', Date.now() - start, req);
      }
    });
    router.post('/\\$closure', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ClosureWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n, this.closureStore, this.config.closure);
        await worker.handle(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$closure', Date.now() - start, req);
      }
    });

    // ===== Instance operations =====

    // CodeSystem/[id]/$lookup
    router.get('/CodeSystem/:id/\\$lookup', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new LookupWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handleInstance(req, res);
      } finally {
        this.countRequest(endpointPath, '$lookup', Date.now() - start, req);
      }
    });
    router.post('/CodeSystem/:id/\\$lookup', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new LookupWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handleInstance(req, res);
      } finally {
        this.countRequest(endpointPath, '$lookup', Date.now() - start, req);
      }
    });

    // CodeSystem/[id]/$subsumes
    router.get('/CodeSystem/:id/\\$subsumes', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new SubsumesWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handleInstance(req, res);
      } finally {
        this.countRequest(endpointPath, '$subsumes', Date.now() - start, req);
      }
    });
    router.post('/CodeSystem/:id/\\$subsumes', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new SubsumesWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handleInstance(req, res);
      } finally {
        this.countRequest(endpointPath, '$subsumes', Date.now() - start, req);
      }
    });

    // CodeSystem/[id]/$validate-code
    router.get('/CodeSystem/:id/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleCodeSystemInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }
    });
    router.post('/CodeSystem/:id/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleCodeSystemInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }

    });

    // ValueSet/[id]/$validate-code
    router.get('/ValueSet/:id/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleValueSetInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }
    });
    router.post('/ValueSet/:id/\\$validate-code', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ValidateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleValueSetInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$validate', Date.now() - start, req);
      }
    });


    // ValueSet/[id]/$compare
    router.get('/ValueSet/:id/\\$compare', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new CompareWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handleInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$compare', Date.now() - start, req);
      }
    });
    router.post('/ValueSet/:id/\\$compare', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new CompareWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handleInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$compare', Date.now() - start, req);
      }
    });

    // ValueSet/[id]/$expand
    router.get('/ValueSet/:id/\\$expand', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ExpandWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n, this.internalLimit(req), this.externalLimit(req), this.walkLimit(req));
        worker.errorsForInvalidCodes = this.config.errorsForInvalidCodes === true;
        await worker.handleInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$expand', Date.now() - start, req);
      }
    });
    router.post('/ValueSet/:id/\\$expand', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new ExpandWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n, this.internalLimit(req), this.externalLimit(req), this.walkLimit(req));
        worker.errorsForInvalidCodes = this.config.errorsForInvalidCodes === true;
        await worker.handleInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$expand', Date.now() - start, req);
      }
    });

    // ConceptMap/[id]/$translate
    router.get('/ConceptMap/:id/\\$translate', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new TranslateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$translate', Date.now() - start, req);
      }
    });
    router.post('/ConceptMap/:id/\\$translate', async (req, res) => {
      const start = Date.now();
      try {
        let worker = new TranslateWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        worker.conceptMapValueSetMatching = this.config.conceptMapValueSetMatching === true;
        await worker.handleInstance(req, res, this.log);
      } finally {
        this.countRequest(endpointPath, '$translate', Date.now() - start, req);
      }
    });

    // ===== Read and Search =====

    // Read: GET /[type]/[id]
    for (const resourceType of resourceTypes) {
      router.get(`/${resourceType}/:id`, async (req, res) => {
        const start = Date.now();
        try {
          // Skip if id starts with $ (it's an operation)
          if (req.params.id.startsWith('$')) {
            return res.status(404).json(this.operationOutcome(
              'error',
              'not-found',
              `Unknown operation: ${req.params.id}`
            ));
          }
          let worker = new ReadWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
          await worker.handle(req, res, resourceType, (req, res, resourceType, id, matches) => this.renderIdChoices(req, res, resourceType, id, matches));
        } finally {
          this.countRequest(endpointPath, 'read', Date.now() - start, req);
        }
      });
    }

    // Search: GET /[type]
    for (const resourceType of resourceTypes) {
      router.get(`/${resourceType}`, async (req, res) => {
        const start = Date.now();
        try {
          let worker = new SearchWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
          await worker.handle(req, res, resourceType);
        } finally {
          this.countRequest(endpointPath, 'search', Date.now() - start, req);
        }
      });
      router.post(`/${resourceType}/_search`, async (req, res) => {
        const start = Date.now();
        try {
          let worker = new SearchWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
          await worker.handle(req, res, resourceType);
        } finally {
          this.countRequest(endpointPath, 'search', Date.now() - start, req);
        }
      });
    }

    // Unsupported methods
    for (const resourceType of resourceTypes) {
      router.all(`/${resourceType}/:id`, (req, res, next) => {
        const start = Date.now();
        try {
          // /ConceptMap/$closure etc: an operation this server doesn't have at this
          // level, not a resource that refuses the method
          if (req.params.id.startsWith('$')) {
            return res.status(404).json(this.operationOutcome('error', 'not-found',
              `Unknown operation on this server: ${req.method} ${req.baseUrl}${req.path}`, 'not-found'));
          }
          if (['PUT', 'POST', 'DELETE', 'PATCH'].includes(req.method)) {
            return res.status(405).json(this.operationOutcome(
              'error',
              'not-supported',
              `Method ${req.method} is not supported`
            ));
          }
          // anything else falls through to the not-found fallback rather than hanging
          return next();
        } finally {
          this.countRequest(endpointPath, '$read', Date.now() - start, req);
        }
      });
    }

    router.get('/op.html',  async(req, res) => {
      const start = Date.now();
      try {
        let worker = new OperationsWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
        await worker.handle(req, res);
      } finally {
        this.countRequest(endpointPath, '$op', Date.now() - start, req);
      }
    });

    // the operations page's value set suggestions, as the user types: the urls containing q
    router.get('/op-value-sets', async (req, res) => {
      const start = Date.now();
      try {
        res.json(await valueSetSuggestions(req.txProvider, req.query.q));
      } catch (e) {
        res.status(500).json({ error: e.message });
      } finally {
        this.countRequest(endpointPath, '$op', Date.now() - start, req);
      }
    });

    // The ECL panel: an expression, an edition, and the expansion it produces. ECL is
    // written by trial and error, so the page keeps the inputs and puts each result under
    // them rather than navigating away from what you just typed.
    router.get('/ecl', async (req, res) => {
      const start = Date.now();
      try {
        let txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txProvider), this.liquid, this.languages, this.i18n, req.txEndpoint.path);
        const content = await txhtml.buildEclPage(req);
        const html = await txhtml.renderPage('ECL', content, req.txEndpoint, req.txStartTime);
        res.setHeader('Content-Type', 'text/html');
        res.send(html);
      } finally {
        this.countRequest(endpointPath, 'ecl', Date.now() - start, req);
      }
    });

    router.get('/problems.html', async (req, res) => {
      const start = Date.now();
      try {
        let txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txProvider), this.liquid, this.languages, this.i18n, req.txEndpoint.path);
        const problemFinder = new ProblemFinder();
        const content = await problemFinder.scanValueSets(req.txProvider);
        const html = await txhtml.renderPage('Problems', '<h3>ValueSet dependencies on unknown CodeSystem/Versions</h3>'+content, req.txEndpoint, req.txStartTime);
        res.setHeader('Content-Type', 'text/html');
        res.send(html);
      } finally {
        this.countRequest(endpointPath, 'problems', Date.now() - start, req);
      }
    });

    // The library source YAML - the file this server loaded its content from.
    //
    // Only registered when the operator turns modules.tx.publishLibrarySource on: the file
    // names every database, cache and package the server runs, which some deployments are
    // happy to publish and others are not, so it is opt-in rather than opt-out.
    //
    // One URL, negotiated: a browser (Accept: text/html) gets the highlighted page, anything
    // else gets the file itself. ?_format=html and ?_format=yaml force either way, through the
    // same acceptsHtml() the rest of the module uses.
    if (this.config.publishLibrarySource === true) {
      router.get('/library', async (req, res) => {
        const start = Date.now();
        try {
          const filename = this.config.librarySource;
          let source;
          try {
            source = await fs.promises.readFile(filename, 'utf8');
          } catch (error) {
            this.log.error(`Error reading library source ${filename}: ${error.message}`);
            res.status(500).json(this.operationOutcome('error', 'exception',
              'The library source is published by this server, but could not be read'));
            return;
          }
          if (txHtml.acceptsHtml(req)) {
            let txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txProvider), this.liquid, this.languages, this.i18n, req.txEndpoint.path);
            const content = txHtml.buildLibrarySourcePage(source, path.basename(filename), req.txEndpoint.path);
            const html = await txhtml.renderPage('Library Source', content, req.txEndpoint, req.txStartTime);
            res.setHeader('Content-Type', 'text/html');
            res.send(html);
          } else {
            res.setHeader('Content-Type', 'application/yaml; charset=utf-8');
            res.send(source);
          }
        } finally {
          this.countRequest(endpointPath, 'library', Date.now() - start, req);
        }
      });
    }

    if (this.syndicationStore) {
      this.setupSyndicationRoutes(router, endpointPath);
    }

    // Metadata / CapabilityStatement
    router.get('/metadata', async (req, res) => {
      const start = Date.now();
      try {
        try {
          await this.metadataHandler.handle(req, res);
        } catch (error) {
          this.log.error(`Error in /metadata: ${error.message}`);
          res.status(500).json(this.operationOutcome('error', 'exception', error.message));
        }
      } finally {
        this.countRequest(endpointPath, 'metadata', Date.now() - start, req);
      }
    });

    // $versions operation
    router.get('/\\$versions', async (req, res) => {
      const start = Date.now();
      try {
        try {
          await this.metadataHandler.handleVersions(req, res);
        } catch (error) {
          this.log.error(`Error in $versions: ${error.message}`);
          res.status(500).json(this.operationOutcome('error', 'exception', error.message));
        }
      } finally {
        this.countRequest(endpointPath, '$versions', Date.now() - start, req);
      }
    });

    // Root endpoint info
    router.get('/', async (req, res) => {
      const start = Date.now();
      try {
        await res.json(buildOperationOutcome('information', 'informational', `FHIR Terminology Server - FHIR v${req.txEndpoint.fhirVersion}`));
      } finally {
        this.countRequest(endpointPath, 'home', Date.now() - start, req);
      }
    });

    // External source info pages
    // GET renders the info page; POST lets a source's info() handle a form
    // submission (e.g. VSAC on-demand resync) and re-renders the same page.
    const infoHandler = async (req, res) => {
      const start = Date.now();
      try {
        const source = req.txEndpoint.provider.externalSources.find(s => s.id() === req.params.id);
        if (!source) {
          res.status(404).send('Not found');
          return;
        }
        let txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txEndpoint.provider), this.liquid, this.languages, this.i18n, req.txEndpoint.path);
        const content = await txhtml.buildInfoPage(source, req, res);
        const html = await txhtml.renderPage(source.name(), content, req.txEndpoint, start);
        res.setHeader('Content-Type', 'text/html');
        res.send(html);
      } catch (error) {
        debugLog(error);
        this.log.error(`Error rendering info page for ${req.params.id}: ${error.message}`);
        res.status(500).send('Internal server error');
      } finally {
        this.countRequest(endpointPath, 'info', Date.now() - start, req);
      }
    };
    // the session (library/security/auth), so a source can offer an administrator its actions (VSAC: resync a ValueSet)
    // the pages that look up who is asking are rate limited, for requests that bring a login or
    // a token - only these routes: the terminology API is heavy, anonymous and not limited here
    const credentialLimit = rateLimit(auth.credentialLimits());
    router.get('/info/:id', credentialLimit, auth.session, auth.csrfIfLoggedIn, infoHandler);
    router.post('/info/:id', credentialLimit, auth.sameOrigin, auth.session, auth.form, auth.csrf, infoHandler);

    // The caches page: what each cache holds; and, for the server's administrators (library/security/auth),
    // emptying them (all but the client caches, or all of them), in every process (tx-caches.js)
    const cachesHandler = async (req, res) => {
      const start = Date.now();
      try {
        let message = null;
        let action = 'report';
        // ?show=<id>: the entries of one cache, in every process - for the administrators: they
        // hold what clients asked (code systems, codes, language tags)
        const show = req.method === 'GET' && typeof req.query.show === 'string' ? req.query.show : null;
        if (show) {
          const user = auth.currentUser(req);
          let content;
          if (!user || !user.isAdmin) {
            content = '<h2>Caches</h2>\n<p>Only the server\'s administrators can see what a cache holds: <a href="' +
              escapeHtml(auth.loginUrl(req, req.originalUrl)) + '">log in</a>.</p>\n';
          } else {
            content = buildCacheListPage({ answer: await this.cachesChannel.ask('list', show.substring(0, 64)) });
          }
          let txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txEndpoint.provider), this.liquid, this.languages, this.i18n, req.txEndpoint.path);
          const html = await txhtml.renderPage('Caches', content, req.txEndpoint, start);
          res.setHeader('Content-Type', 'text/html');
          res.setHeader('Cache-Control', 'no-store');
          res.send(html);
          return;
        }
        if (req.method === 'POST') {
          const body = req.body || {};
          const user = auth.currentUser(req);
          if (!user || !user.isAdmin) {
            message = 'Only the server\'s administrators can empty the caches: nothing was emptied';
          } else if (body.action !== 'unload' && body.action !== 'unload-all') {
            message = 'Unknown action: nothing was emptied';
          } else {
            action = body.action;
          }
        }
        // every process, under the launcher (library/cluster/cluster-caches.js); else this one
        const answer = await this.cachesChannel.ask(action);
        if (action !== 'report') {
          const done = answer.results.filter(r => r.result);
          const entries = done.reduce((t, r) => t + r.result.cleared.reduce((u, c) => u + (c.entries || 0), 0), 0);
          message = `Emptied the caches of ${done.length} process${done.length === 1 ? '' : 'es'} (${entries} entries)` +
            (action === 'unload-all' ? ', client caches included' : ', not the client caches');
          this.log.info(`Caches page: ${message}`);
        }
        const user = auth.currentUser(req);
        const content = buildCachesPage({
          answer, message,
          isAdmin: !!(user && user.isAdmin),
          csrf: res.locals._csrf || '',
          loginUrl: auth.loginUrl(req, req.originalUrl)
        });
        let txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txEndpoint.provider), this.liquid, this.languages, this.i18n, req.txEndpoint.path);
        const html = await txhtml.renderPage('Caches', content, req.txEndpoint, start);
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Cache-Control', 'no-store');
        res.send(html);
      } finally {
        this.countRequest(endpointPath, 'caches', Date.now() - start, req);
      }
    };
    router.get('/caches', credentialLimit, auth.session, auth.csrfIfLoggedIn, cachesHandler);
    router.post('/caches', credentialLimit, auth.sameOrigin, auth.session, auth.form, auth.csrf, cachesHandler);
    // a form post (caches, a source's info page) with a missing or wrong CSRF token: lusca
    // passes on an error, which is the poster's problem, not the server's
    router.use((err, req, res, next) => {
      if (err && typeof err.message === 'string' && err.message.startsWith('CSRF token')) {
        return res.status(403).type('text/plain').send('The form has expired or did not come from this site - go back, reload the page and try again');
      }
      next(err);
    });

    // ===== Fallbacks - keep these last =====

    // Nothing above matched. Without this, Express answers with its own HTML
    // "Cannot POST /r4/$foo" page; a FHIR server must answer with an
    // OperationOutcome (#100). Goes through the wrapped res.json, so it is
    // rendered as JSON, XML or HTML to suit the client like everything else.
    router.use((req, res) => {
      const start = Date.now();
      try {
        const what = req.path.includes('$') ? 'operation' : 'path';
        res.status(404).json(this.operationOutcome('error', 'not-found',
          `Unknown ${what} on this server: ${req.method} ${req.baseUrl}${req.path}`, 'not-found'));
      } finally {
        this.countRequest(endpointPath, 'unknown', Date.now() - start, req);
      }
    });

    // A handler threw or rejected without answering. Express 5 forwards those here;
    // its default handler would send an HTML error page.
    // eslint-disable-next-line no-unused-vars
    router.use((err, req, res, next) => {
      this.log.error(err);
      debugLog(err);
      if (res.headersSent) {
        return next(err);
      }
      res.status(err.statusCode || 500).json(outcomeFromError(err));
    });
  }

  /**
   * Self-test: exercise CapabilityStatement and TerminologyCapabilities generation
   * for each endpoint immediately after startup, throwing on any failure.
   */
  async selfTest() {
    this.log.info('Running startup self-test for metadata endpoints...');

    for (const endpointInfo of this.endpoints) {
      const label = `${endpointInfo.path} (FHIR v${endpointInfo.fhirVersion})`;

      // Build a minimal mock req/res that captures what metadataHandler.handle() produces
      const makeMockReqRes = (mode) => {
        const captured = { data: null, status: 200 };

        const req = {
          method: 'GET',
          query: { mode },
          headers: {},
          // eslint-disable-next-line no-unused-vars
          get: (name) => null,
          txEndpoint: endpointInfo,
          txProvider: endpointInfo.provider,
        };

        const res = {
          statusCode: 200,
          status(code) { captured.status = code; return this; },
          setHeader() { return this; },
          json(data) { captured.data = data; return this; },
          send(data) { captured.data = data; return this; },
        };

        return { req, res, captured };
      };

      // Test 1: CapabilityStatement  (/metadata with no mode, or mode=full)
      try {
        const { req, res, captured } = makeMockReqRes(undefined);
        await this.metadataHandler.handle(req, res);
        if (!captured.data) {
          throw new Error('No response data returned');
        }
        const rt = captured.data.resourceType;
        if (rt !== 'CapabilityStatement') {
          throw new Error(`Expected CapabilityStatement, got ${rt}`);
        }
        this.log.info(`  [OK] CapabilityStatement for ${label}`);
      } catch (err) {
        this.log.error(`  [FAIL] CapabilityStatement for ${label}: ${err.message}`);
        throw new Error(`Startup self-test failed (CapabilityStatement, ${label}): ${err.message}`);
      }

      // Test 2: TerminologyCapabilities  (/metadata?mode=terminology)
      try {
        const { req, res, captured } = makeMockReqRes('terminology');
        await this.metadataHandler.handle(req, res);
        if (!captured.data) {
          throw new Error('No response data returned');
        }
        const rt = captured.data.resourceType;
        if (rt !== 'TerminologyCapabilities') {
          throw new Error(`Expected TerminologyCapabilities, got ${rt}`);
        }
        this.log.info(`  [OK] TerminologyCapabilities for ${label}`);
      } catch (err) {
        this.log.error(`  [FAIL] TerminologyCapabilities for ${label}: ${err.message}`);
        throw new Error(`Startup self-test failed (TerminologyCapabilities, ${label}): ${err.message}`);
      }
    }

    this.log.info('Startup self-test passed.');
  }

  /**
   * Build an OperationOutcome. Delegates to the shared builder so that every outcome this
   * server emits has details.text and a tx-issue-type coding: diagnostics is stripped by
   * the test harness, so nothing a caller needs may live there.
   * @param {string} severity - error, warning, information
   * @param {string} code - FHIR issue type
   * @param {string} message - the human readable account of the problem
   * @param {string} [txIssueType] - tx-issue-type; defaulted from code when not given
   * @returns {Object} OperationOutcome resource
   */
  operationOutcome(severity, code, message, txIssueType = null) {
    return buildOperationOutcome(severity, code, message, txIssueType);
  }

  /**
   * Get module status for health check
   */
  getStatus() {
    return {
      enabled: true,
      status: this.library ? 'Running' : 'Not initialized',
      endpoints: this.endpoints.map(e => ({
        path: e.path,
        fhirVersion: e.fhirVersion,
        context: e.context
      }))
    };
  }

  /**
   * The paragraph for the server's daily report: how many of each operation
   * were performed, over all the endpoints.
   */
  dailyReport({since, now}) {
    const {plural} = require('../library/server/daily-report');
    if (!this.stats) {
      return null;
    }
    const counts = this.stats.countsSince(since, now);
    // the terminology browser's pages (modules.tx.view) are said on their own, not among the requests
    const browsed = counts.operations[BROWSE_OPERATION] || 0;
    const browser = browsed ? `The terminology browser had ${browsed.toLocaleString('en-US')} hit${browsed === 1 ? '' : 's'}.` : '';
    if (browsed) {
      counts.total -= browsed;
      delete counts.operations[BROWSE_OPERATION];
    }
    if (counts.total === 0) {
      return browser ? `No requests were served. ${browser}` : 'No requests were served.';
    }
    // the FHIR operations first, busiest first, then the rest (pages, metadata, reads)
    const names = Object.keys(counts.operations).sort((a, b) => {
      const opA = a.startsWith('$') ? 0 : 1;
      const opB = b.startsWith('$') ? 0 : 1;
      return opA - opB || counts.operations[b] - counts.operations[a] || a.localeCompare(b);
    });
    const list = names.map(n => `${n} ${counts.operations[n].toLocaleString('en-US')}`).join(', ');
    const endpoints = Object.keys(counts.endpoints).filter(e => e).length;
    const where = endpoints > 1 ? ` over ${plural(endpoints, 'endpoint')}` : '';
    return `${counts.total.toLocaleString('en-US')} requests were served${where}: ${list}.${browser ? ' ' + browser : ''}`;
  }

  /**
   * An endpoint's $cache-control cache in the shared SQLite file (databases/resource-cache.db),
   * for server.cluster.sharedCache. Endpoints share the file but not caches.
   * @param {string} endpointPath - e.g. /r4
   * @returns {SqliteResourceCache}
   */
  createSharedResourceCache(endpointPath) {
    const { SqliteResourceCache } = require('./resource-cache-sqlite');
    const { newCacheGeneration } = require('../library/server/cache-generation');
    const folders = require('../library/server/folder-setup');
    const file = path.join(folders.databasesDir(), 'resource-cache.db');
    // from server.cluster.sharedCacheMaxMB, by applyRole (library/cluster/role.js, where the default
    // is); 0: no cap
    const maxBytes = this.config.sharedCacheMaxBytes ?? 0;
    if (this.sharedCacheGeneration === undefined) {
      // Caches don't survive a server restart: each time the master starts (under the
      // launcher or by hand) it begins a new generation, and every live cache becomes a
      // "lost to a server restart" tombstone. A tx-worker joins the current generation,
      // so one restarting while the master carries on keeps every cache. One token for
      // all of this process's endpoints
      this.sharedCacheGeneration = this.config.clusterRole === 'master' ? newCacheGeneration() : null;
    }
    this.log.info(`Resource cache for ${endpointPath}: shared with the other processes, in ${file}, ` +
      (maxBytes ? `client resources capped at ${+(maxBytes / 2 ** 20).toFixed(1)} MB for every endpoint together` : 'no size cap') +
      ' (server.cluster.sharedCacheMaxMB)');
    const cache = new SqliteResourceCache(this.stats, { path: file, scope: endpointPath, maxBytes,
      generation: this.sharedCacheGeneration });
    if (cache.lostToRestart) {
      this.log.info(`Resource cache: ${cache.lostToRestart} cache(s) from before this start are now tombstones (lost to a server restart)`);
    }
    return cache;
  }

  /**
   * Shutdown the module
   */
  /**
   * This process's caches, for the caches page (tx-caches.js): what each holds, after emptying
   * them if the action says so (all but the client caches, or all), then a full GC and
   * malloc_trim, so RSS shows what was let go
   * @param {string} action - 'report', 'unload', 'unload-all', or 'list' (the entries of one cache)
   * @param {string} [arg] - for list: the cache's id
   * @returns {Promise<Object>} {process, report, cleared, memory: {rss, heapUsed, heapTotal, external, before}};
   *   for list, {process, list} (CacheRegistry.list)
   */
  async localCaches(action, arg = null) {
    const processName = `${this.config.clusterRole || 'server'}${this.config.instanceCode ? ' ' + this.config.instanceCode : ''}, pid ${process.pid}`;
    if (action === 'list') {
      return { process: processName, list: this.caches ? this.caches.list(arg) : null };
    }
    let cleared = null;
    let before = null;
    if (action === 'unload' || action === 'unload-all') {
      before = process.memoryUsage().rss;
      cleared = this.caches ? this.caches.clear(action === 'unload-all' ? ['cache', 'content', 'client'] : ['cache', 'content']) : [];
      const gc = memoryGuard.getGc();
      if (gc) {
        try {
          gc();
        } catch (e) {
          // RSS shows what it shows
        }
      }
      trimNativeMemory();
      this.log.info(`Caches emptied (${action}): RSS ${(before / 2 ** 30).toFixed(2)} GB -> ${(process.memoryUsage().rss / 2 ** 30).toFixed(2)} GB`);
    }
    const mem = process.memoryUsage();
    return {
      process: processName,
      report: this.caches ? this.caches.report() : [],
      cleared,
      memory: { rss: mem.rss, heapUsed: mem.heapUsed, heapTotal: mem.heapTotal, external: mem.external, before }
    };
  }

  /**
   * The languages a request asks for its messages in (Accept-Language), or the default
   */
  requestLanguages(req) {
    const header = req && req.headers ? req.headers['accept-language'] : null;
    try {
      return Languages.fromAcceptLanguage(header, this.languages, true, true);
    } catch (e) {
      return Languages.fromAcceptLanguage(null, this.languages, true, true);
    }
  }

  async shutdown() {
    this.log.info('Shutting down TX module');
    if (this.library && this.library.modifierScan) {
      this.library.modifierScan.stop();
    }
    for (const timer of this.timers) {
      clearInterval(timer);
    }
    this.timers = [];
    if (this.config && this.config.sharedCache) {
      for (const ep of this.endpoints || []) {
        if (ep.resourceCache) {
          ep.resourceCache.close();
        }
      }
    }
    if (this.syndicationStore) {
      // let an induction in progress finish, so the store isn't left with a half-copied file
      await this.syndicationStore.whenIdle();
    }
    if (this.view) {
      await this.view.shutdown();
      this.view = null;
    }
    // Clean up any resources if needed
    await this.library.close();
    if (this.closureStore) {
      this.closureStore.close();
      this.closureStore = null;
    }
    if (this.cachesChannel) {
      this.cachesChannel.disconnect();
    }
    if (this.textIndexStore) {
      this.textIndexStore.close();
      this.textIndexStore = null;
    }
    if (this.rawUploadCache) {
      this.rawUploadCache.clear();
      this.rawUploadCache = null;
    }
    if (this.metadataHandler) {
      this.metadataHandler.clearCache();
    }
    this.log.info('TX module shut down');
  }

  /**
   * The syndication feed for an endpoint (Terminology Syndication Feed IG, RFC 5005
   * archived feeds) - see tx/syndication/syndication-feed.js. Atom unless HTML is asked for.
   */
  /**
   * The public url of an endpoint, for the links in its feed: from the configured host name
   * (config.hostName), so the links don't depend on what a client puts in the Host header.
   * Only without one does it fall back to the request (as for a local test server).
   */
  syndicationBase(req, endpointPath) {
    if (this.publicHost) {
      return `https://${this.publicHost}${endpointPath}`;
    }
    return `${req.protocol}://${req.get('host')}${endpointPath}`;
  }

  setupSyndicationRoutes(router, endpointPath) {
    const sendFeed = async (req, res, page) => {
      const start = Date.now();
      try {
        const params = {
          store: this.syndicationStore,
          endpointPath,
          fhirVersion: req.txEndpoint.fhirVersion,
          base: this.syndicationBase(req, endpointPath),
          page,
          title: this.config.title,
          serverVersion: packageJson.version
        };
        if (txHtml.acceptsHtml(req)) {
          const content = syndicationFeed.renderHtml(params);
          if (content == null) {
            res.status(404).json(this.operationOutcome('error', 'not-found', 'There is no such syndication archive'));
            return;
          }
          let txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txProvider), this.liquid, this.languages, this.i18n, endpointPath);
          const title = page == null ? 'Syndication Feed' : `Syndication Feed (archive ${page})`;
          const html = await txhtml.renderPage(title, content, req.txEndpoint, req.txStartTime);
          res.setHeader('Content-Type', 'text/html');
          res.send(html);
          return;
        }
        const xml = syndicationFeed.renderAtom(params);
        if (xml == null) {
          res.status(404).json(this.operationOutcome('error', 'not-found', 'There is no such syndication archive'));
          return;
        }
        // an archive never changes; the current document changes whenever content is added.
        // An archive is only cacheable forever when its links come from the configured host
        // name - links made from the request's Host header must not be cached for others
        res.setHeader('Cache-Control', page == null || !this.publicHost ? 'no-cache' : 'public, max-age=31536000, immutable');
        res.setHeader('Content-Type', 'application/atom+xml; charset=utf-8');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.send(xml);
      } catch (error) {
        this.log.error(`Error rendering syndication feed: ${error.message}`);
        res.status(500).json(this.operationOutcome('error', 'exception', 'Unable to render the syndication feed'));
      } finally {
        this.countRequest(endpointPath, 'syndication', Date.now() - start, req);
      }
    };

    router.get('/syndication', (req, res) => sendFeed(req, res, null));

    router.get('/syndication/archive/:page', (req, res) => {
      const page = /^[1-9][0-9]{0,8}$/.test(req.params.page) ? Number(req.params.page) : -1;
      return sendFeed(req, res, page);
    });

    // not rate limited here: as for the rest of the tx module, nginx does that (see nginx.md)
    router.get('/syndication/files/:name', (req, res) => {
      const file = this.syndicationStore.filePath(req.params.name);
      if (!file) {
        res.status(404).json(this.operationOutcome('error', 'not-found', 'There is no such syndication file'));
        return;
      }
      // copies in the store never change
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Content-Type', 'application/fhir+json');
      // the file is whatever the source folder held: never let a browser sniff it as a page
      res.setHeader('X-Content-Type-Options', 'nosniff');
      // served from the store's folder by the store's own name for it (sendFile refuses
      // anything that would leave root)
      res.sendFile(path.basename(file), { root: this.syndicationStore.filesFolder });
    });
  }

  trimParameters(params) {
    if (!params || !params.parameter) {
      return params;
    }

    params.parameter = params.parameter.filter(p => p.name !== 'tx-resource');

    return params;
  }

  /**
   * The XML model for a FHIR version, from its core package (fetched through the library's
   * package manager, so the library keeps it), kept for the endpoints that share it. null, with
   * a warning, when it can't be had: the endpoint uses the tx/xml classes
   * @param {string} fhirVersion
   * @returns {Promise<Object|null>}
   */
  async xmlModelFor(fhirVersion) {
    const mm = String(fhirVersion).split('.').slice(0, 2).join('.');
    if (!this.xmlModels.has(mm)) {
      const corePackage = XML_CORE_PACKAGES[mm];
      let model = null;
      if (!corePackage) {
        this.log.warn(`No XML model for FHIR ${fhirVersion}: its endpoints use the tx/xml classes`);
      } else {
        try {
          model = await fhirXml.loadXmlModel({ corePackage, packageManager: this.library.packageManager, cacheFolder: this.library.cacheFolder });
          this.log.info(`XML (${this.xmlConverter}): the model for FHIR ${mm}, from ${corePackage}`);
        } catch (e) {
          this.log.warn(`The XML model for FHIR ${mm} (${corePackage}) couldn't be loaded: ${e.message}. Its endpoints use the tx/xml classes`);
        }
      }
      this.xmlModels.set(mm, model);
    }
    return this.xmlModels.get(mm);
  }

  /**
   * A response as XML, in parts (see FhirXmlBase.toXmlChunksAsync, fhirXml.toXmlChunks): by the
   * model-driven converter or the tx/xml classes (modules.tx.xmlConverter). Comparing, the
   * classes' XML is the answer, and the converter's is compared with it afterwards
   * @param {Object} data
   * @param {Object} req
   * @param {Function} stillWanted
   * @returns {Promise<Array<string|Buffer>>}
   */
  async resourceToXmlParts(data, req, stillWanted) {
    const model = req.txEndpoint ? req.txEndpoint.xmlModel : null;
    if (model && this.xmlConverter === 'model') {
      return fhirXml.toXmlChunks(data, model, { pretty: true, stillWanted, cache: FhirXmlBase.fragmentCache });
    }
    const parts = await FhirXmlBase.toXmlChunksAsync(() => this.convertResourceToXml(data), stillWanted);
    if (model && this.xmlConverter === 'compare') {
      setImmediate(() => {
        void this.compareXmlOut(data, parts, model, req.originalUrl).catch(e => this.log.warn(`XML compare: ${req.originalUrl}: ${e.message}`));
      });
    }
    return parts;
  }

  /** The tx/xml classes' XML and the converter's, read back (by the converter), compared */
  async compareXmlOut(data, parts, model, url) {
    const legacy = parts.map(p => (typeof p === 'string' ? p : p.toString('utf8'))).join('');
    let mine;
    try {
      mine = fhirXml.toXml(data, model);
    } catch (e) {
      this.log.warn(`XML compare: ${url}: the converter can't write this ${data.resourceType}: ${e.message}`);
      return;
    }
    let a;
    try {
      a = fhirXml.fromXml(legacy, model);
    } catch (e) {
      this.log.warn(`XML compare: ${url}: the tx/xml classes' ${data.resourceType} isn't FHIR XML the converter can read: ${e.message}`);
      return;
    }
    const b = fhirXml.fromXml(mine, model);
    const diffs = xmlDifferences(a, b, data.resourceType, []);
    if (diffs.length) {
      this.log.warn(`XML compare: ${url}: the tx/xml classes' ${data.resourceType} and the converter's differ: ${diffs.slice(0, 5).join('; ')}${diffs.length > 5 ? ` (and ${diffs.length - 5} more)` : ''}`);
    }
  }

  /**
   * A request body from XML: by the model-driven converter or the tx/xml classes
   * (modules.tx.xmlConverter). Comparing, the classes' result is used, and the converter's
   * compared with it
   */
  xmlToResource(xml, req) {
    const model = req.txEndpoint ? req.txEndpoint.xmlModel : null;
    if (model && this.xmlConverter === 'model') {
      return fhirXml.fromXml(xml, model);
    }
    const data = this.convertXmlToResource(xml);
    if (model && this.xmlConverter === 'compare') {
      try {
        const diffs = xmlDifferences(data, fhirXml.fromXml(xml, model), data.resourceType, []);
        if (diffs.length) {
          this.log.warn(`XML compare: ${req.originalUrl}: the request's ${data.resourceType}, read by the tx/xml classes and by the converter, differs: ${diffs.slice(0, 5).join('; ')}`);
        }
      } catch (e) {
        this.log.warn(`XML compare: ${req.originalUrl}: the converter can't read the request's ${data.resourceType}: ${e.message}`);
      }
    }
    return data;
  }

  convertResourceToXml(res) {
    switch (res.resourceType) {
      case "CodeSystem" : return CodeSystemXML.toXml(res);
      case "ValueSet" : return ValueSetXML.toXml(res);
      case "ConceptMap" : return ConceptMapXML.toXml(res);
      case "Bundle" : return BundleXML.toXml(res, this.fhirVersion);
      case "CapabilityStatement" : return CapabilityStatementXML.toXml(res, "R5");
      case "TerminologyCapabilities" : return TerminologyCapabilitiesXML.toXml(res, "R5");
      case "Parameters": return ParametersXML.toXml(res, this.fhirVersion);
      case "OperationOutcome": return OperationOutcomeXML.toXml(res, this.fhirVersion);
    }
    throw new Error(`Resource type ${res.resourceType} not supported in XML`);
  }

  convertXmlToResource(xml) {
    // Detect resource type from root element
    const rootMatch = xml.match(/<([A-Za-z]+)\s/);
    if (!rootMatch) {
      throw new Error('Could not detect resource type from XML');
    }

    const resourceType = rootMatch[1];

    let data;
    switch (resourceType) {
      case "Parameters":
        data = ParametersXML.fromXml(xml);
        break;
      case "CodeSystem":
        data = CodeSystemXML.fromXml(xml);
        break;
      case "ValueSet":
        data = ValueSetXML.fromXml(xml);
        break;
      case "ConceptMap":
        data = ConceptMapXML.fromXml(xml);
        break;
      default:
        throw new Error(`Resource type ${resourceType} not supported for XML input`);
    }

    return data;
  }

  /**
   * Count a request. One that had to ask other servers (ecosystem resolution: the operation
   * context counts the requests it sent) is counted as an external request: those take
   * seconds, and are graphed separately (ServerStats.countExternalRequest)
   *
   * @param {Object} [req] - the request, for its operation context
   */
  countRequest(endpoint, name, tat, req = null) {
    if (this.stats) {
      if (req && req.txOpContext && req.txOpContext.externalRequests > 0) {
        this.stats.countExternalRequest(name, tat, endpoint);
      } else {
        this.stats.countRequest(name, tat, endpoint);
      }
    }
  }

  // Number of entries in the expansion cache, summed across endpoints.
  expansionItemCount() {
    let count = 0;
    for (let ep of this.endpoints) {
      count = count + ep.expansionCache.size();
    }
    return count;
  }

  // Number of concepts held in the client (resource) cache, summed across endpoints.
  clientConceptCount() {
    let count = 0;
    for (let ep of this.endpoints) {
      count = count + ep.resourceCache.conceptCount();
    }
    return count;
  }

  // Number of caches (cache-ids) currently held in the client cache, across endpoints.
  clientCacheCount() {
    let count = 0;
    for (let ep of this.endpoints) {
      count = count + ep.resourceCache.size();
    }
    return count;
  }

  // A read of an unprefixed id that several resources had in their source: the page
  // that lists them (status 300, Multiple Choices). See ReadWorker.notFound.
  async renderIdChoices(req, res, resourceType, id, matches) {
    const txhtml = new TxHtmlRenderer(new Renderer(req.txOpContext, req.txEndpoint.provider), this.liquid, this.languages, this.i18n, req.txEndpoint.path);
    const content = txhtml.renderIdChoices(resourceType, id, matches);
    const html = await txhtml.renderPage(`${resourceType}/${id}`, content, req.txEndpoint, req.txStartTime, { noindex: true });
    res.status(300);
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.send(html);
  }

  // $closure usage for the home page: null when closure isn't turned on
  closureStats() {
    if (!this.closureStore) {
      return null;
    }
    return { ...this.closureStore.totals(), retentionDays: this.config.closure.retentionDays || null };
  }

  // High-water marks for the client cache, summed across endpoints.
  maxClientCacheCount() {
    let count = 0;
    for (let ep of this.endpoints) {
      count = count + ep.resourceCache.maxSize();
    }
    return count;
  }

  maxClientConceptCount() {
    let count = 0;
    for (let ep of this.endpoints) {
      count = count + ep.resourceCache.maxConceptCount();
    }
    return count;
  }

  ec = 0;

  checkProperJson() { // jsonStr) {
    //   const errors = [];
    //   if (jsonStr.includes("[]")) errors.push("Found [] in json");
    //   if (jsonStr.includes('""')) errors.push('Found "" in json');
    //
    //   if (errors.length > 0) {
    //     this.ec++;
    //     const filename = `/Users/grahamegrieve/temp/tx-err-log/err${this.ec}.json`;
    //     writeFileSync(filename, jsonStr);
    //     throw new Error(errors.join('; '));
    //   }
  }

  transformResourceForVersion(data, fhirVersion) {
    if (!data.resourceType) {
      return data;
    }
    switch (data.resourceType) {
      case "CodeSystem": return codeSystemFromR5(data, fhirVersion);
      case "CapabilityStatement": return capabilityStatementFromR5(data, fhirVersion);
      case "TerminologyCapabilities": return terminologyCapabilitiesFromR5(data, fhirVersion);
      case "ValueSet": return valueSetFromR5(data, fhirVersion);
      case "ConceptMap": return conceptMapFromR5(data, fhirVersion);
      case "Parameters": return parametersFromR5(data, fhirVersion);
      case "OperationOutcome": return operationOutcomeFromR5(data, fhirVersion);
      case "Bundle": return bundleFromR5(data, fhirVersion);
      default: return data;
    }
  }

  // the configured expansion limits, checked at startup (see expansionLimits). Every client gets
  // the same: the tx-ecosystem test runner (User-Agent Tools/Java) used to be held to the
  // defaults, and now asks for a lower limit where a test depends on one (x-too-costly-threshold)
  currentExpansionLimits() {
    return this.expansionLimitValues || TXModule.expansionLimits(this.config || {});
  }

  // eslint-disable-next-line no-unused-vars
  internalLimit(req) {
    return this.currentExpansionLimits().internal;
  }

  // How far a paged expansion (count and offset) may walk to reach its page: offset + count. Only
  // the page is built, the codes before it are counted, so this can be well past internalLimit
  // eslint-disable-next-line no-unused-vars
  walkLimit(req) {
    return this.currentExpansionLimits().walk;
  }

  externalLimit(req) {
    let limit = this.currentExpansionLimits().external;
    // x-too-costly-threshold sets the limit for this request - mostly so test cases can ask for
    // a lower one. It can't be more than the internal limit, and a value that isn't a positive
    // whole number is ignored: it never means "no limit"
    const hdr = req.headers["x-too-costly-threshold"];
    if (hdr !== undefined) {
      const n = Number(hdr);
      if (Number.isInteger(n) && n > 0) {
        limit = Math.min(n, this.internalLimit(req));
      }
    }
    return limit;
  }

}

/**
 * Where two resources differ (paths), for comparing XML converters (modules.tx.xmlConverter
 * compare)
 */
function xmlDifferences(a, b, where, out) {
  if (out.length >= 20) {
    return out;
  }
  if (a === b || JSON.stringify(a) === JSON.stringify(b)) {
    return out;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      xmlDifferences(a[k], b[k], Array.isArray(a) ? `${where}[${k}]` : `${where}.${k}`, out);
    }
    return out;
  }
  out.push(`${where}: ${JSON.stringify(a)?.substring(0, 60)} / ${JSON.stringify(b)?.substring(0, 60)}`);
  return out;
}

module.exports = TXModule;
