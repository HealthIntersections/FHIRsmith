//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The mappings module: maintaining mappings between code systems (SNOMED CT, LOINC, RxNorm, ...),
 * starting with the code systems themselves, held across their versions (mappings/readme.md).
 *
 * Anyone can browse a code system its visibility lets them see; managers (the module's manager
 * role, for a code system's URL or for all of them) upload versions and manage code systems.
 * Mappers (the mapper role) upload ConceptMaps, and own the maps they upload. Loading is a
 * background task (tasks.js). Anyone logged in proposes changes to maps; editors manage the
 * proposals (proposals.js).
 *
 * Runs on the master only (not on tx workers). Its data is in MySQL (modules.mappings.database).
 *
 * @module mappings
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');
const { Transform } = require('stream');
const auth = require('../library/security/auth');
const htmlServer = require('../library/html/html-server');
const folders = require('../library/server/folder-setup');
const { MappingsDatabase } = require('./db');
const { migrate } = require('./schema');
const { TaskManager, TASK_KINDS } = require('./tasks');
const { CodeSystemStore, VISIBILITY, SEARCH_LIMIT } = require('./cs-store');
const { parseResource, readCodeSystem, extractVersion, contentSource, FHIR_VERSIONS } = require('./cs-content');
const { v2Source, readV2MapTitlesOffThread } = require('./cs-v2');
const { ServerFiles, safeName } = require('./server-files');
const { ConceptMapStore } = require('./cm-store');
const { parseMapResource, resourceTypeOf, readConceptMap, extractMap } = require('./cm-content');
const { parsePackageRef, isGzip, unpack, fetchPackage, readPackage, DEFAULT_PACKAGE_SERVERS } = require('./packages');
const pages = require('./pages');
const { Proposals, ROLE_EDITOR } = require('./proposals');
const { Scores } = require('./scores');

const MODULE = 'mappings';
const TEMPLATE = 'mappings';
const ROLE_MANAGER = 'manager';
const ROLE_MAPPER = 'mapper';
const TASK_LOAD = TASK_KINDS.load;
const TASK_DELETE = TASK_KINDS.delete;
const TASK_LOAD_FILE = TASK_KINDS.loadFile;
const TASK_MAP_DELETE = TASK_KINDS.mapDelete;
const TASK_LOAD_PACKAGE = TASK_KINDS.loadPackage;
const TASK_LOAD_FILE_MAPS = TASK_KINDS.loadFileMaps;
const UPLOAD_NAME = /^[0-9a-f]{32}\.upload$/;
// a CodeSystem is kept (gzipped) for the tx server: one bigger than this isn't loaded (MySQL's
// max_allowed_packet is 64 MB by default)
const MAX_SOURCE = 60 * 1024 * 1024;
// the largest upload, and the largest file read from a package, unless modules.mappings.maxUploadMB says
const DEFAULT_MAX_UPLOAD_MB = 256;
// how often the database's size (in the pages' footer) is read again: MySQL's own figures are up to a day old
const DB_SIZE_MS = 6 * 60 * 60 * 1000;

class UploadTooBig extends Error {
}

/**
 * Stream a request's body to a new file, stopping at limit bytes. Over it, the request is
 * left unread (not destroyed, as pipeline would), so a 413 can still be sent: then the
 * connection is closed.
 * @param {import('http').IncomingMessage} req
 * @param {string} target - a file that doesn't exist yet
 * @param {number} limit - bytes; 0: none
 * @returns {Promise<number>} the size
 * @throws {UploadTooBig}
 */
async function bodyToFile(req, target, limit) {
  let size = 0;
  const counter = new Transform({
    transform(chunk, encoding, callback) {
      size += chunk.length;
      if (limit && size > limit) {
        req.unpipe(counter);
        req.pause();
        callback(new UploadTooBig());
      } else {
        callback(null, chunk);
      }
    }
  });
  const onError = (e) => counter.destroy(e);
  const onClose = () => {
    if (!req.complete) {
      counter.destroy(new Error('The upload was not finished'));
    }
  };
  req.once('error', onError);
  req.once('close', onClose);
  try {
    req.pipe(counter);
    await pipeline(counter, fs.createWriteStream(target, { flags: 'wx' }));
  } finally {
    req.off('error', onError);
    req.off('close', onClose);
  }
  return size;
}

class MappingsModule {
  constructor(stats) {
    this.stats = stats;
    this.router = express.Router();
    this.log = require('../library/server/logger').getInstance().child({ module: MODULE });
    this.db = null;
    this.tasks = null;
    this.store = null;
    this.dbSize = null; // bytes (null: not known yet)
    this.dbSizeTimer = null;
  }

  /**
   * @param {Object} config - modules.mappings
   */
  /**
   * @param {Object} config - modules.mappings
   * @param {{txLibrarySource?: string|null, txEndpoints?: Object[]|null, packageServers?: string[]}} [server] - the tx
   *   module's library (which names the terminology files that can be loaded), endpoints (null: the
   *   tx module isn't enabled) and package servers (where packages are fetched from)
   */
  async initialize(config, server = {}) {
    this.config = config || {};
    this.txServer = MappingsModule.checkTxServer(this.config.txServer, server.txEndpoints);
    if (!this.txServer) {
      this.log.warn('mappings: no txServer (modules.mappings.txServer): the code systems it loads are not published, and can\'t be searched with $expand');
    }
    this.maxUpload = MappingsModule.maxUploadBytes(this.config.maxUploadMB);
    this.db = new MappingsDatabase(this.config.database);
    await this.db.open();
    await migrate(this.db);
    this.store = new CodeSystemStore(this.db, { maxClosurePerConcept: this.config.maxClosurePerConcept });
    this.maps = new ConceptMapStore(this.db);
    this.scores = new Scores(this.db);
    await this.scores.load();
    this.proposals = new Proposals(this);
    this.uploadsDir = folders.ensureFolder(MODULE, 'uploads');
    this.downloadsDir = folders.ensureFolder(MODULE, 'downloads');
    this.packagesDir = folders.ensureFolder(MODULE, 'packages');
    this.packageServers = Array.isArray(server.packageServers) && server.packageServers.length ? server.packageServers : DEFAULT_PACKAGE_SERVERS;
    this.serverFiles = new ServerFiles({ cacheDir: folders.filePath('terminology-cache'), librarySource: server.txLibrarySource || null, log: this.log });
    await this.checkLibrary();

    const t = this.config.tasks || {};
    this.tasks = new TaskManager(this.db, this.log, {
      pollMs: (Number(t.pollSeconds) || 2) * 1000,
      staleMs: (Number(t.staleSeconds) || 120) * 1000,
      concurrency: Number(t.concurrency) || 1
    });
    this.tasks.register(TASK_LOAD, { run: (task, ctx) => this.scoreUpload(task, this.runLoad(task, ctx)), abandoned: (task) => this.abandonedLoad(task) });
    this.tasks.register(TASK_DELETE, { run: (task, ctx) => this.runDelete(task, ctx) });
    this.tasks.register(TASK_LOAD_FILE, { run: (task, ctx) => this.scoreUpload(task, this.runLoadFile(task, ctx)), abandoned: (task) => this.abandonedLoadFile(task) });
    this.tasks.register(TASK_MAP_DELETE, { run: (task, ctx) => this.runMapDelete(task, ctx) });
    this.tasks.register(TASK_LOAD_PACKAGE, { run: (task, ctx) => this.scoreUpload(task, this.runLoadPackage(task, ctx)), abandoned: (task) => this.abandonedLoad(task) });
    this.tasks.register(TASK_LOAD_FILE_MAPS, { run: (task, ctx) => this.runLoadFileMaps(task, ctx), abandoned: (task) => this.abandonedLoadFile(task) });

    htmlServer.loadTemplate(TEMPLATE, path.join(__dirname, 'mappings-template.html'));
    // the template's own asset links: the mappings assets' version (pages.ASSET_VERSION), not the server's
    if (htmlServer.templates && htmlServer.templates.has(TEMPLATE)) {
      htmlServer.templates.set(TEMPLATE, htmlServer.templates.get(TEMPLATE).split('?v=[%ver%]').join(`?v=${pages.ASSET_VERSION}`));
    }
    auth.defineRoles(MODULE, [{
      role: ROLE_MANAGER, label: 'Manager',
      description: 'upload code system versions and manage code systems',
      scope: { label: 'Code system', values: () => (this.lineList || []).map(l => ({ value: l.uri, label: l.title ? `${l.title} (${l.uri})` : l.uri })) }
    }, {
      role: ROLE_MAPPER, label: 'Mapper',
      description: 'upload ConceptMaps (and own the maps they upload)'
    }, {
      role: ROLE_EDITOR, label: 'Editor',
      description: 'manage the proposals on a map (their status and category; hiding them, and comments). Editors for every map keep the categories',
      scope: { label: 'Concept map', values: () => (this.mapList || []).map(m => ({ value: m.url, label: m.title ? `${m.title} (${m.url})` : m.url })) }
    }], { title: 'Mappings', path: '/mappings' });
    await this.refreshLineList();
    await this.refreshMapList();
    // maps loaded before the code systems they name (or before this was done when they are loaded)
    const refreshed = await this.maps.refreshAllScopes();
    if (refreshed) {
      this.log.info(`mappings: ${refreshed} map group scope(s) brought up to date`);
    }

    this.setupRoutes();
    this.tasks.start();
    // (in the background: the first page that lists the terminology files would wait seconds for it)
    this.serverFiles.warm();
    this.fileMapTitles();
    this.refreshDbSize();
    this.dbSizeTimer = setInterval(() => this.refreshDbSize(), DB_SIZE_MS);
    this.dbSizeTimer.unref();
    this.log.info('mappings: ready');
  }

  /**
   * The tx endpoint the module relies on (modules.mappings.txServer): a path of one of the tx
   * module's endpoints, an R5 one. It publishes the code systems the module loads
   * (tx/mappings/mappings-source.js). Not set: null; anything else won't start
   * @param {*} txServer
   * @param {Object[]|null} endpoints - modules.tx.endpoints (null: the tx module isn't enabled)
   * @returns {string|null}
   */
  static checkTxServer(txServer, endpoints) {
    if (txServer === undefined || txServer === null || txServer === '') {
      return null;
    }
    const want = String(txServer).trim().replace(/\/+$/, '');
    if (!want.startsWith('/')) {
      throw new Error(`modules.mappings.txServer must be the path of a tx endpoint on this server (e.g. /tx/r5), not '${txServer}'`);
    }
    if (!endpoints) {
      throw new Error(`modules.mappings.txServer is ${want}, but the tx module isn't enabled`);
    }
    const ep = endpoints.find(e => e && String(e.path || '').replace(/\/+$/, '') === want);
    if (!ep) {
      throw new Error(`modules.mappings.txServer is ${want}, but the tx module has no endpoint there (it has ${endpoints.map(e => e.path).join(', ') || 'none'})`);
    }
    if (!String(ep.fhirVersion || '').startsWith('5')) {
      throw new Error(`modules.mappings.txServer is ${want}, a FHIR ${ep.fhirVersion} endpoint: it must be an R5 one`);
    }
    return want;
  }

  /**
   * Every version loaded from a sqlite-v2 terminology file must be one the tx library loads (the
   * tx server must have every version the module has): if not, the server doesn't start
   */
  async checkLibrary() {
    const fromFiles = await this.store.versionsFromFiles();
    if (!fromFiles.length) {
      return;
    }
    const where = (v) => `${v.uri}${v.edition ? ' (edition ' + v.edition + ')' : ''} ${v.version} from ${v.source}`;
    if (!this.serverFiles.librarySource) {
      throw new Error(`mappings: code system versions were loaded from terminology files, but there's no tx library to load them (the tx module isn't enabled): ${fromFiles.map(where).join('; ')}`);
    }
    const { sources } = await this.serverFiles.library({ strict: true });
    const names = new Set(sources.map(s => s.name));
    const missing = fromFiles.filter(v => !names.has(v.source));
    if (missing.length) {
      throw new Error(`mappings: the tx library (${this.serverFiles.librarySource}) doesn't load these terminology files, which code system versions here were loaded from: ` +
        `${missing.map(where).join('; ')}. Put them back in the library, or delete those versions`);
    }
  }

  /**
   * Titles for the maps that terminology files defined and that were loaded before such maps had
   * titles (a map's name is made of the file's keys: OMOP's vocabulary concept ids): from the
   * file each came from, where the server still has it as that version. In the background, at
   * start-up; once every such map has its title there is nothing to do
   */
  fileMapTitles() {
    this.titleFileMaps().then((n) => {
      if (n) {
        this.log.info(`mappings: ${n} concept map(s) that terminology files defined given their titles`);
      }
    }, (e) => this.log.warn(`mappings: giving the terminology files' concept maps their titles: ${e.message}`));
  }

  /** @returns {Promise<number>} how many maps were given a title */
  async titleFileMaps() {
    const untitled = await this.maps.untitledFileMaps();
    if (!untitled.length) {
      return 0;
    }
    const files = new Map((await this.serverFiles.list()).filter(f => f.header).map(f => [f.name, f]));
    let done = 0;
    for (const source of new Set(untitled.map(u => u.source))) {
      const mine = untitled.filter(u => u.source === source);
      const file = files.get(source);
      // (the file must still be the version the maps came from)
      if (!file || file.header.url !== mine[0].uri || file.header.version !== mine[0].cs_version) {
        continue;
      }
      const titles = new Map((await readV2MapTitlesOffThread(this.serverFiles.pathOf(source)) || []).map(t => [`${t.url}|${t.version}`, t.title]));
      for (const u of mine) {
        const title = titles.get(`${u.url}|${u.version}`);
        if (title) {
          await this.maps.setTitle(u.map_id, title);
          done++;
        }
      }
    }
    if (done) {
      await this.refreshMapList();
    }
    return done;
  }

  /**
   * Read the database's size, for the pages' footer, in the background: a failure is logged, and
   * the footer keeps what it had
   */
  refreshDbSize() {
    this.db.size().then((bytes) => {
      this.dbSize = bytes;
    }, (e) => this.log.warn(`mappings: reading the database's size: ${e.message}`));
  }

  async shutdown() {
    if (this.dbSizeTimer) {
      clearInterval(this.dbSizeTimer);
    }
    if (this.tasks) {
      this.tasks.stop();
    }
    if (this.db) {
      await this.db.close();
    }
  }

  /** The maps (one per URL), for the editor role's scopes */
  async refreshMapList() {
    const seen = new Map();
    for (const m of await this.maps.maps()) {
      if (!seen.has(m.url)) {
        seen.set(m.url, { url: m.url, title: m.title || m.name || null });
      }
    }
    this.mapList = [...seen.values()];
  }

  /** The code systems, for the role scopes on the users pages (which are synchronous) */
  async refreshLineList() {
    // one per URL (the editions of SNOMED CT share theirs): the scopes of the manager role
    const seen = new Map();
    for (const l of await this.store.lines()) {
      if (!seen.has(l.uri)) {
        seen.set(l.uri, { uri: l.uri, title: l.edition ? null : l.title });
      }
    }
    this.lineList = [...seen.values()];
  }

  // ---- who may do what ----

  isManager(user, uri) {
    return !!user && user.has(MODULE, ROLE_MANAGER, uri);
  }

  isMapper(user) {
    return !!user && user.has(MODULE, ROLE_MAPPER);
  }

  /** who may upload something (a code system or a map: which, is checked when it is read) */
  canUpload(user) {
    return this.isManager(user) || this.isMapper(user);
  }

  /**
   * whether the user owns the map (or may do anything with maps: an admin): they are one of its
   * owners, or in a group that is (user.groups has only the groups that are turned on)
   * @param {Array} owners from ConceptMapStore.owners(): users ({user_id}) and groups ({auth_group_id})
   */
  ownsMap(user, owners) {
    if (!user) {
      return false;
    }
    // (a map a terminology file defined has no owners, not even an administrator: see readOnlyMap)
    const groups = user.groups || [];
    return user.isAdmin || owners.some(o => (o.auth_group_id ? groups.some(g => g.id === o.auth_group_id) : o.user_id === user.id));
  }

  /** The groups a user may make owners of a map: an administrator any that is turned on, others their own */
  ownerGroupChoices(user) {
    return user.isAdmin ? auth.groups().filter(g => g.enabled).map(g => ({ id: g.id, name: g.name })) : (user.groups || []);
  }

  canViewMap(user, map, owners) {
    if (map.defined_by != null) {
      // a map a terminology file defines is that code system's (its codes and displays are the
      // file's): visible as the code system is, whose managers are not the map's owners and mappers
      return map.defined_by_uri ? this.canView(user, { visibility: map.visibility, uri: map.defined_by_uri })
        : map.visibility === 'public' || (map.visibility === 'login' && !!user);
    }
    if (map.visibility === 'public') {
      return true;
    }
    if (map.visibility === 'login') {
      return !!user;
    }
    return this.ownsMap(user, owners) || this.isMapper(user);
  }

  /**
   * Who may see a task: who asked for it; for a task about a map, mappers (who may see every
   * map); otherwise the managers of the code system it is about, and managers of every code
   * system (a task not yet known to be about one is only theirs)
   */
  canSeeTask(user, task) {
    if (!user) {
      return false;
    }
    if (task.user_id !== null && task.user_id === user.id) {
      return true;
    }
    if (task.subject === 'map') {
      return this.isMapper(user);
    }
    return this.isManager(user, task.uri || '');
  }

  canView(user, line) {
    if (line.visibility === 'public') {
      return true;
    }
    if (line.visibility === 'login') {
      return !!user;
    }
    return this.isManager(user, line.uri);
  }

  // ---- routes ----

  setupRoutes() {
    const r = this.router;
    const h = (fn) => (req, res, next) => {
      const start = Date.now();
      res.locals.mappingsStart = start;
      void Promise.resolve(fn.call(this, req, res)).then(() => this.stats && this.stats.countRequest('page', Date.now() - start)).catch(next);
    };
    const manager = auth.requirePage(u => this.isManager(u), (req, res, status, message) => this.sendError(res, status, message));
    const uploader = auth.requirePage(u => this.canUpload(u), (req, res, status, message) => this.sendError(res, status, message));
    // uploads come from the page (the session, with its CSRF token in a header) or from software
    // (an API token, which no browser attaches by itself, so no CSRF token)
    const csrfUnlessToken = (req, res, next) => (auth.presentsToken(req) ? next() : auth.csrf(req, res, next));
    const form = express.urlencoded({ extended: false, limit: '64kb' });

    r.use('/assets', express.static(path.join(__dirname, 'assets'), { maxAge: '1h' }));
    r.use(auth.session);
    // the score totals, read again when old (other processes award points too: scores.js)
    r.use(async (req, res, next) => {
      try {
        if (this.scores) {
          await this.scores.fresh();
        }
      } catch (e) {
        this.log.warn(`mappings: can't read the scores: ${e.message}`);
      }
      next();
    });

    r.get('/', h(this.home));
    r.get('/upload', auth.csrfIfLoggedIn, uploader, h(this.uploadPage));
    // (who is asking first, so software without a token is told it needs one, not about CSRF)
    r.post('/upload', auth.sameOrigin, auth.requireApi(p => this.canUpload(p)), csrfUnlessToken, h(this.upload));
    r.post('/packages', auth.sameOrigin, form, auth.csrf, auth.requirePage(u => this.canUpload(u), (req, res, status, message) => this.sendError(res, status, message)),
      h(this.loadPackageRequest));
    r.get('/files', auth.csrfIfLoggedIn, manager, h(this.filesPage));
    r.post('/files/load', auth.sameOrigin, form, auth.csrf, auth.requirePage(u => this.isManager(u), (req, res, status, message) => this.sendError(res, status, message)),
      h(this.loadFile));
    r.get('/score', h(this.scorePage));
    r.get('/tasks', uploader, h(this.tasksPage));
    r.get('/tasks/:id', uploader, h(this.taskPage));
    r.get('/tasks/:id/status', auth.requireApi(p => this.canUpload(p)), h(this.taskStatus));
    r.get('/maps', h(this.mapsList));
    r.get('/maps/:map', auth.csrfIfLoggedIn, h(this.mapPage));
    r.post('/maps/:map/delete', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.deleteMap));
    r.post('/maps/:map/owners/groups', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.addOwnerGroup));
    r.post('/maps/:map/owners/groups/:group/remove', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.removeOwnerGroup));
    this.proposals.setupRoutes(r, h, form);
    r.get('/cs/:line', h(this.browse));
    r.get('/cs/:line/search', h(this.searchFragment));
    r.get('/cs/:line/code', h(this.codeFragment));
    r.get('/cs/:line/settings', auth.csrfIfLoggedIn, auth.requirePage(null, (req, res, status, message) => this.sendError(res, status, message)), h(this.settings));
    r.post('/cs/:line/settings', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.saveSettings));
    r.post('/cs/:line/versions/:version/delete', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.deleteVersion));
    r.post('/cs/:line/versions/:version/file-maps', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.loadVersionFileMaps));
  }

  /**
   * @param {string} content
   * @param {{status?: number, contextLink?: string, refresh?: boolean, heading?: string}} options -
   *   heading: HTML that goes on the title's line
   */
  render(res, title, content, { status = 200, contextLink = '', refresh = false, heading = '' } = {}) {
    const processingTime = res.locals.mappingsStart ? Date.now() - res.locals.mappingsStart : 0;
    let html = htmlServer.renderPage(TEMPLATE, title, content, { contextLink, processingTime });
    html = this.withNavScore(html, res.req);
    html = this.withDbSize(html);
    // the template's marker follows its </h2>, which the (escaped) title can't produce, and comes
    // before the content; a function, so $ in the heading is taken literally
    html = html.replace('</h2>[%mappings-heading%]', () => '</h2>' + heading);
    if (refresh) {
      html = html.replace('</head>', '<meta http-equiv="refresh" content="3"></head>');
    }
    res.status(status).type('html').send(html);
  }

  /**
   * The footer's database size (the template's marker is in a span of its own, which escaped
   * content can't produce): nothing while it isn't known
   */
  withDbSize(html) {
    const text = this.dbSize === null || this.dbSize === undefined ? '' : ` &nbsp;|&nbsp; Database: ${pages.size(this.dbSize)}`;
    return html.replace('<span id="mappings-db">[%mappings-db%]</span>', () => text);
  }

  /**
   * The navbar's user name ([%account%]), followed by their score when it is above 0, linked to
   * what they scored for
   */
  withNavScore(html, req) {
    const user = req && this.scores ? auth.currentUser(req) : null;
    const n = user ? this.scores.totalOf(user.id) : 0;
    if (!n) {
      return html;
    }
    const link = auth.accountLink(req);
    return link ? html.replace(link, () => `${link} ${pages.scoreBadge(n, { href: `${pages.BASE}/score`, nav: true })}`) : html;
  }

  /** Score an action (scores.js); a failure is logged, and doesn't stop what scored */
  async score(userId, action, subject, about) {
    try {
      await this.scores.award(userId, action, subject, about);
    } catch (e) {
      this.log.warn(`mappings: couldn't score ${action} ${subject} for user ${userId}: ${e.message}`);
    }
  }

  /** A load task (an upload, a server file, a package): when it loaded something, its user scores */
  async scoreUpload(task, running) {
    const result = await running;
    if (task.kind !== TASK_LOAD_PACKAGE || (result && result.loaded > 0)) {
      await this.score(task.user_id, 'upload', `task:${task.task_id}`, { text: task.title, taskId: task.task_id, mapId: (result && result.mapId) || null });
    }
    return result;
  }

  /** The user's own page: their score, and what they scored for */
  async scorePage(req, res) {
    const user = auth.currentUser(req);
    if (!user) {
      return this.sendError(res, 401, 'Log in to see your score');
    }
    const history = await this.scores.history(user.id);
    const total = await this.scores.currentTotal(user.id);
    this.render(res, 'Your Score', pages.scorePage(this.userName(user.id, user.login), total, history), { contextLink: this.navFor(user) });
  }

  sendError(res, status, message) {
    this.render(res, 'Error', `<p class="mappings-hint">${require('escape-html')(message)}</p>`, { status });
  }

  /** The navigation links for what the user can do */
  navFor(user) {
    const links = [];
    if (this.canUpload(user)) {
      links.push(['/mappings/upload', 'Upload']);
      if (this.isManager(user)) {
        links.push(['/mappings/files', 'Server Files']);
      }
      links.push(['/mappings/tasks', 'Tasks']);
    }
    if (this.proposals.isChiefEditor(user)) {
      links.push(['/mappings/categories', 'Categories']);
    }
    return links.map(([href, text]) => ` &nbsp;|&nbsp; <a href="${href}" style="color: gold">${text}</a>`).join('');
  }

  /** The line a request names, if the user may see it (else answers the request and returns null) */
  async lineFor(req, res, { fragment = false } = {}) {
    const id = Number(req.params.line);
    const line = Number.isInteger(id) && id > 0 ? await this.store.line(id) : null;
    const user = auth.currentUser(req);
    if (!line || !this.canView(user, line)) {
      // a code system someone may not see is as unknown as one that doesn't exist
      if (fragment) {
        res.status(404).type('text').send('No such code system');
      } else {
        this.sendError(res, 404, 'No such code system');
      }
      return null;
    }
    return { line, user };
  }

  /** A code's details, and the map elements that use it (as their source, or a target) */
  async codeDetail(line, s, user) {
    const detail = await this.store.codeDetail(line.line_id, s.code, s.version || null);
    if (detail) {
      detail.mappings = await this.maps.codeMappings(line.line_id, s.code, {
        canView: (l) => this.canView(user, l), canViewMap: (m, owners) => this.canViewMap(user, m, owners),
        // (the ancestors: in the version shown, when it has an is-a hierarchy and the code)
        versionId: detail.facts && detail.version.is_a ? detail.version.version_id : null,
        // (the maps a terminology file defined: the version shown's)
        shownVersionId: detail.version ? detail.version.version_id : null
      });
    }
    return detail;
  }

  async home(req, res) {
    const user = auth.currentUser(req);
    const lines = (await this.store.lines()).filter(l => this.canView(user, l));
    // how many of the maps the user may see go from (source) and to (target) each code system
    const visible = new Set((await this.visibleMaps(user)).map(m => m.map_id));
    const from = new Map();
    const to = new Map();
    for (const r of await this.maps.mapLines()) {
      if (visible.has(r.map_id)) {
        const by = r.side === 'source' ? from : to;
        if (!by.has(r.line_id)) {
          by.set(r.line_id, new Set());
        }
        by.get(r.line_id).add(r.map_id);
      }
    }
    for (const l of lines) {
      l.maps_from = from.has(l.line_id) ? from.get(l.line_id).size : 0;
      l.maps_to = to.has(l.line_id) ? to.get(l.line_id).size : 0;
      l.map_count = new Set([...(from.get(l.line_id) || []), ...(to.get(l.line_id) || [])]).size;
    }
    this.render(res, 'Code Systems', pages.homePage(lines, { canUpload: this.isManager(user), isManagerOf: (uri) => this.isManager(user, uri) }),
      { contextLink: this.navFor(user) });
  }

  searchParams(req) {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
    const all = req.query.all === '1';
    const version = /^\d+$/.test(String(req.query.version || '')) ? String(req.query.version) : '';
    const code = typeof req.query.code === 'string' ? req.query.code.slice(0, 512) : '';
    // focus: search within this code's descendants (or ancestors)
    const focus = typeof req.query.focus === 'string' ? req.query.focus.slice(0, 512) : '';
    const axis = req.query.axis === 'ancestors' ? 'ancestors' : 'descendants';
    return { q, all, version, code, focus, axis };
  }

  /** The search on the left: within the focus if there is one */
  async runSearch(line, s) {
    if (!s.focus) {
      return { focus: null, results: await this.store.search(line.line_id, s.q, { all: s.all }) };
    }
    return this.store.searchWithin(line.line_id, s.q, { focus: s.focus, axis: s.axis, versionId: s.version || null });
  }

  /** The search results on the left, with how many mappings each code has (in the maps the user may see) */
  async resultsHtml(line, s, searched, user) {
    const counts = await this.maps.codeMappingCounts(line.line_id, searched.results.map(r => r.code), {
      canViewMap: (m, owners) => this.canViewMap(user, m, owners), shownVersionId: s.version ? Number(s.version) : null
    });
    return pages.resultsFragment(line.line_id, searched.results, { ...s, focusInfo: searched.focus, mappingCounts: counts }, SEARCH_LIMIT);
  }

  async browse(req, res) {
    const found = await this.lineFor(req, res);
    if (!found) {
      return;
    }
    const { line, user } = found;
    const s = this.searchParams(req);
    const versions = await this.store.versions(line.line_id);
    const searched = await this.runSearch(line, s);
    const detail = s.code ? await this.codeDetail(line, s, user) : undefined;
    this.render(res, line.title || line.uri, pages.browserPage(line, {
      ...s,
      resultsHtml: await this.resultsHtml(line, s, searched, user),
      detailHtml: detail === undefined ? '<p class="mappings-hint">Choose a code on the left.</p>' : pages.detailFragment(detail, { ...s, canPropose: !!user })
    }), { contextLink: this.navFor(user), heading: pages.browserHeading(line, versions, { ...s, canManage: this.isManager(user, line.uri) }) });
  }

  async searchFragment(req, res) {
    const found = await this.lineFor(req, res, { fragment: true });
    if (!found) {
      return;
    }
    const s = this.searchParams(req);
    res.type('html').send(await this.resultsHtml(found.line, s, await this.runSearch(found.line, s), found.user));
  }

  async codeFragment(req, res) {
    const found = await this.lineFor(req, res, { fragment: true });
    if (!found) {
      return;
    }
    const s = this.searchParams(req);
    const detail = await this.codeDetail(found.line, s, found.user);
    res.type('html').send(pages.detailFragment(detail, { ...s, canPropose: !!found.user }));
  }

  async uploadPage(req, res) {
    this.render(res, 'Upload', pages.uploadPage({ csrf: res.locals._csrf, fhirVersions: FHIR_VERSIONS, editions: (await this.maps.snomedEditions()).filter(l => this.canView(req.user, l)),
      canCodeSystems: this.isManager(req.user), canMaps: this.isMapper(req.user) }),
      { contextLink: this.navFor(req.user) });
  }

  /** modules.mappings.maxUploadMB as bytes (not a usable number: the default, as server.maxBodyMB) */
  static maxUploadBytes(mb) {
    let n = Number(mb ?? DEFAULT_MAX_UPLOAD_MB);
    if (!Number.isFinite(n) || n <= 0) {
      n = DEFAULT_MAX_UPLOAD_MB;
    }
    return Math.round(n * 1024 * 1024);
  }

  /** The upload limit, as said to the user */
  uploadLimitMessage() {
    return `The upload is too big (at most ${Math.round(this.maxUpload / 1048576)} MB)`;
  }

  /**
   * The upload: the body (at most maxUpload bytes: the task reads it whole) goes to a file in the
   * data directory, and a task loads it. The body is read only after the permission checks.
   */
  async upload(req, res) {
    const fhirVersion = String(req.query.fhirVersion || 'R4');
    if (!FHIR_VERSIONS.includes(fhirVersion)) {
      return res.status(400).json({ error: 'invalid', message: `fhirVersion must be one of ${FHIR_VERSIONS.join(', ')}` });
    }
    const visibility = VISIBILITY.includes(req.query.visibility) ? req.query.visibility : 'public';
    const name = typeof req.query.name === 'string' ? req.query.name.slice(0, 200) : 'upload';
    // for maps: the SNOMED CT edition (module id) a group with no version means
    const snomedEdition = /^\d{6,18}$/.test(String(req.query.snomedEdition || '')) ? String(req.query.snomedEdition) : null;
    const limit = this.maxUpload;
    const tooBig = () => res.status(413).set('Connection', 'close').json({ error: 'too-big', message: this.uploadLimitMessage() });
    if (limit && Number(req.headers['content-length']) > limit) {
      return tooBig();
    }
    const file = crypto.randomBytes(16).toString('hex') + '.upload';
    const target = path.join(this.uploadsDir, file);
    let received;
    try {
      received = await bodyToFile(req, target, limit);
    } catch (e) {
      fs.rmSync(target, { force: true });
      if (e instanceof UploadTooBig) {
        return tooBig();
      }
      throw e;
    }
    if (received === 0) {
      fs.rmSync(target, { force: true });
      return res.status(400).json({ error: 'invalid', message: 'The upload is empty' });
    }
    let taskId;
    try {
      taskId = await this.tasks.submit(TASK_LOAD, `Load ${name}`, { file, fhirVersion, visibility, name, snomedEdition },
        { id: req.user.id, login: req.user.login });
    } catch (e) {
      fs.rmSync(target, { force: true });
      throw e;
    }
    res.status(202).json({ taskId, url: `/mappings/tasks/${taskId}` });
  }

  /**
   * The name to show for a user: their name, else their login (only the part before an @, if it
   * is an email address); a user no longer known shows as the login recorded at the time
   * @param {number|null} id
   * @param {string|null} login
   */
  userName(id, login) {
    const u = id ? auth.user(id) : null;
    const name = (u && u.name) || (u && u.login) || login || '';
    return name.includes('@') ? name.slice(0, name.indexOf('@')) : name;
  }

  withUserNames(rows) {
    const cache = new Map();
    for (const r of rows) {
      const key = `${r.user_id}|${r.user_login}`;
      if (!cache.has(key)) {
        cache.set(key, this.userName(r.user_id, r.user_login));
      }
      r.userName = cache.get(key);
      r.userScore = this.scores ? this.scores.totalOf(r.user_id) : 0;
    }
    return rows;
  }

  async tasksPage(req, res) {
    const tasks = this.withUserNames((await this.tasks.list(500)).filter(t => this.canSeeTask(req.user, t)).slice(0, 200));
    this.render(res, 'Tasks', pages.tasksPage(tasks), { contextLink: this.navFor(req.user), refresh: tasks.some(t => t.state === 'queued' || t.state === 'running') });
  }

  async taskPage(req, res) {
    const t = /^\d+$/.test(req.params.id) ? await this.tasks.get(Number(req.params.id)) : null;
    if (!t || !this.canSeeTask(req.user, t)) {
      return this.sendError(res, 404, 'No such task');
    }
    this.withUserNames([t]);
    this.render(res, `Task ${t.task_id}`, pages.taskPage(t), { contextLink: this.navFor(req.user), refresh: t.state === 'queued' || t.state === 'running' });
  }

  async taskStatus(req, res) {
    const t = /^\d+$/.test(req.params.id) ? await this.tasks.get(Number(req.params.id)) : null;
    if (!t || !this.canSeeTask(req.user, t)) {
      return res.status(404).json({ error: 'not-found', message: 'No such task' });
    }
    res.json({ id: t.task_id, kind: t.kind, title: t.title, state: t.state, progress: t.progress, message: t.message,
      result: t.result ? JSON.parse(t.result) : null, created: t.created, started: t.started, finished: t.finished });
  }

  /** The line, for a manager of it (else answers the request) */
  async managedLine(req, res) {
    const id = Number(req.params.line);
    const line = Number.isInteger(id) && id > 0 ? await this.store.line(id) : null;
    if (!line || !this.canView(req.user, line)) {
      this.sendError(res, 404, 'No such code system');
      return null;
    }
    if (!this.isManager(req.user, line.uri)) {
      this.sendError(res, 403, 'You do not have permission to do that');
      return null;
    }
    return line;
  }

  async settings(req, res) {
    const line = await this.managedLine(req, res);
    if (!line) {
      return;
    }
    const versions = await this.store.versions(line.line_id);
    if (versions.some(v => v.source)) {
      // a load of a version's concept maps asked for: queued, or running
      const mapLoads = await this.fileMapLoads();
      for (const v of versions) {
        v.file_maps_task = mapLoads.get(v.version_id) || null;
      }
      // how many concept maps each version's terminology file defines (a file not here: not known)
      const files = new Map((await this.serverFiles.list()).filter(f => f.header).map(f => [f.name, f.header]));
      for (const v of versions) {
        const h = v.source ? files.get(v.source) : null;
        v.file_maps_defined = h && h.url === line.uri && h.version === v.version ? h.fileMaps : null;
      }
    }
    this.render(res, `Manage ${line.title || line.uri}`, pages.settingsPage(line, this.withUserNames(versions), { csrf: res.locals._csrf }), { contextLink: this.navFor(req.user) });
  }

  async saveSettings(req, res) {
    const line = await this.managedLine(req, res);
    if (!line) {
      return;
    }
    const b = req.body || {};
    try {
      await this.store.updateLine(line.line_id, {
        title: typeof b.title === 'string' ? b.title.trim().slice(0, 1024) : undefined,
        visibility: typeof b.visibility === 'string' ? b.visibility : undefined,
        currentVersionId: b.current ? Number(b.current) : null
      });
    } catch (e) {
      return this.sendError(res, 400, e.message);
    }
    await this.refreshLineList();
    this.log.info(`mappings: ${req.user.login} changed the settings of ${line.uri}`);
    res.redirect(303, `/mappings/cs/${line.line_id}/settings`);
  }

  async deleteVersion(req, res) {
    const line = await this.managedLine(req, res);
    if (!line) {
      return;
    }
    const v = /^\d+$/.test(req.params.version) ? await this.store.version(Number(req.params.version)) : null;
    if (!v || v.line_id !== line.line_id) {
      return this.sendError(res, 404, 'No such version');
    }
    if (v.pin_count > 0 || await this.maps.versionInScope(v.version_id)) {
      return this.sendError(res, 409, `Version ${v.version} can't be deleted: maps' groups start or end at it`);
    }
    const taskId = await this.tasks.submit(TASK_DELETE, `Delete ${line.uri}|${v.version}`, { versionId: v.version_id },
      { id: req.user.id, login: req.user.login }, line.uri);
    res.redirect(303, `/mappings/tasks/${taskId}`);
  }

  /**
   * Load the concept maps a version's terminology file defines (a version loaded before they were
   * loaded with it; again, the ones that aren't there: those that are are skipped)
   */
  async loadVersionFileMaps(req, res) {
    const line = await this.managedLine(req, res);
    if (!line) {
      return;
    }
    const v = /^\d+$/.test(req.params.version) ? await this.store.version(Number(req.params.version)) : null;
    if (!v || v.line_id !== line.line_id) {
      return this.sendError(res, 404, 'No such version');
    }
    if (!v.source) {
      return this.sendError(res, 409, `Version ${v.version} wasn't loaded from a terminology file`);
    }
    // asked for already (a second click, or another manager): that task
    const asked = (await this.fileMapLoads()).get(v.version_id);
    if (asked) {
      return res.redirect(303, `/mappings/tasks/${asked.task_id}`);
    }
    const taskId = await this.tasks.submit(TASK_LOAD_FILE_MAPS, `Load the concept maps of ${v.source} (${line.uri}|${v.version})`,
      { versionId: v.version_id, name: v.source }, { id: req.user.id, login: req.user.login }, line.uri);
    res.redirect(303, `/mappings/tasks/${taskId}`);
  }

  // ---- tasks ----

  uploadPath(params) {
    if (!params || !UPLOAD_NAME.test(String(params.file))) {
      throw new Error('The task does not name an upload');
    }
    return path.join(this.uploadsDir, params.file);
  }

  async runLoad(task, ctx) {
    const file = this.uploadPath(ctx.params);
    try {
      // (checked again here: a file can be left from before the limit, or a lower one)
      if (this.maxUpload && (await fs.promises.stat(file)).size > this.maxUpload) {
        throw new Error(this.uploadLimitMessage());
      }
      const body = await fs.promises.readFile(file);
      if (isGzip(body)) {
        // a package
        const folder = this.packageFolder(task);
        try {
          await ctx.progress('Unpacking the package');
          await unpack(body, folder);
          return await this.loadPackage(task, ctx, folder);
        } finally {
          await fs.promises.rm(folder, { recursive: true, force: true });
        }
      }
      if (resourceTypeOf(body) === 'ConceptMap') {
        return await this.loadMapResource(task, ctx, parseMapResource(body), ctx.params.fhirVersion);
      }
      await ctx.progress('Reading the CodeSystem');
      return await this.loadCodeSystemResource(task, ctx, parseResource(body), ctx.params.fhirVersion);
    } finally {
      await fs.promises.rm(file, { force: true });
    }
  }

  /** Load a CodeSystem resource (JSON, as uploaded: it is kept as it is, for the tx server) */
  async loadCodeSystemResource(task, ctx, json, fhirVersion) {
    const text = JSON.stringify(json);
    const resource = { fhirVersion, size: Buffer.byteLength(text), content: zlib.gzipSync(text) };
    if (resource.content.length > MAX_SOURCE) {
      throw new Error(`The CodeSystem is too big: ${Math.round(resource.content.length / 1048576)} MB compressed (at most ${MAX_SOURCE / 1048576} MB)`);
    }
    const cs = await readCodeSystem(json, fhirVersion);
    const content = extractVersion(cs);
    // who uploaded it must manage this code system (the URL is only known now). Checked before the
    // task is said to be about it: else its managers would see the refusal, and who asked
    const user = task.user_id ? auth.principalById(task.user_id) : null;
    if (!this.isManager(user, content.header.url)) {
      throw new Error(`${task.user_login || 'The uploader'} does not manage ${content.header.url}`);
    }
    await ctx.setUri(content.header.url);
    await ctx.progress(`Loading ${content.header.url}|${content.header.version}: ${content.concepts.length.toLocaleString()} concepts`);
    const result = await this.store.loadVersion(contentSource(content), {
      taskId: task.task_id, user: { id: task.user_id, login: task.user_login }, visibility: ctx.params.visibility, resource,
      progress: (text) => ctx.progress(text)
    });
    await this.refreshLineList();
    result.mapScopes = await this.maps.refreshScopes(result.lineId);
    return result;
  }

  /** Load a ConceptMap resource (only a mapper's) */
  async loadMapResource(task, ctx, json, fhirVersion) {
    const user = task.user_id ? auth.principalById(task.user_id) : null;
    if (!this.isMapper(user)) {
      throw new Error(`${task.user_login || 'The uploader'} is not a mapper: only mappers upload ConceptMaps`);
    }
    await ctx.progress('Reading the ConceptMap');
    const content = extractMap(readConceptMap(json, fhirVersion));
    await ctx.setUri(content.header.url, 'map');
    await ctx.progress(`Loading ${content.header.url}: ${content.counts.elements.toLocaleString()} elements`);
    const u = auth.user(task.user_id);
    const result = await this.maps.loadMap(content, {
      taskId: task.task_id, user: { id: task.user_id, login: task.user_login, name: u && u.name }, visibility: ctx.params.visibility,
      snomedEdition: ctx.params.snomedEdition || null, canView: (line) => this.canView(user, line), progress: (text) => ctx.progress(text)
    });
    await this.refreshMapList();
    return result;
  }

  // ---- packages ----

  /** Where a task unpacks (or fetches) its package */
  packageFolder(task) {
    return path.join(this.packagesDir, String(task.task_id));
  }

  /** Fetch a package from the package servers, and load it */
  async runLoadPackage(task, ctx) {
    const ref = parsePackageRef(`${ctx.params.packageId}${ctx.params.version ? '#' + ctx.params.version : ''}`);
    if (!ref) {
      throw new Error('The task does not name a package');
    }
    const folder = this.packageFolder(task);
    try {
      await ctx.progress(`Fetching ${ref.id}${ref.version ? '#' + ref.version : ''} from ${this.packageServers.join(', ')}`);
      return await this.loadPackage(task, ctx, await fetchPackage(this.packageServers, ref, folder));
    } finally {
      await fs.promises.rm(folder, { recursive: true, force: true });
    }
  }

  /**
   * Load the CodeSystems, then the ConceptMaps (once the code systems they use are there), of an
   * unpacked package. Each one is loaded, or skipped with the reason (already loaded, not
   * complete, not a code system the uploader manages, not a mapper...): one doesn't stop the rest
   */
  async loadPackage(task, ctx, folder) {
    const pkg = await readPackage(folder, { maxFile: this.maxUpload });
    if (!pkg.fhirVersion) {
      throw new Error(`The package ${pkg.id}#${pkg.version} is for FHIR ${pkg.declared || '(not said)'}: only R3, R4 and R5 packages are read`);
    }
    const out = { package: `${pkg.id}#${pkg.version}`, fhirVersion: pkg.fhirVersion, codeSystems: [], conceptMaps: [] };
    const user = task.user_id ? auth.principalById(task.user_id) : null;
    const each = async (files, kind, load) => {
      for (let i = 0; i < files.length; i++) {
        let json = null;
        const entry = { file: files[i] };
        try {
          json = JSON.parse((await pkg.load(files[i])).toString('utf8'));
          Object.assign(entry, { url: typeof json.url === 'string' ? json.url : null, version: typeof json.version === 'string' ? json.version : null });
          await ctx.progress(`${out.package}: ${kind} ${i + 1} of ${files.length}: ${entry.url || files[i]}`);
          const r = await load(json);
          Object.assign(entry, kind === 'CodeSystem' ? { lineId: r.lineId, versionId: r.versionId, concepts: r.concepts } : { mapId: r.mapId, elements: r.elements });
        } catch (e) {
          entry.skipped = e.message;
        }
        (kind === 'CodeSystem' ? out.codeSystems : out.conceptMaps).push(entry);
      }
    };
    await each(pkg.codeSystems, 'CodeSystem', (json) => this.loadCodeSystemResource(task, ctx, json, pkg.fhirVersion));
    if (pkg.conceptMaps.length && !this.isMapper(user)) {
      out.conceptMaps = pkg.conceptMaps.map(file => ({ file, skipped: 'only mappers load ConceptMaps' }));
    } else {
      await each(pkg.conceptMaps, 'ConceptMap', (json) => this.loadMapResource(task, ctx, json, pkg.fhirVersion));
    }
    // (the task is about the package, not the last thing in it)
    await ctx.setUri(null);
    out.loaded = [...out.codeSystems, ...out.conceptMaps].filter(e => !e.skipped).length;
    out.skipped = [...out.codeSystems, ...out.conceptMaps].filter(e => e.skipped).length;
    return out;
  }

  /** A request to load a package from the package servers */
  async loadPackageRequest(req, res) {
    const ref = parsePackageRef(req.body && req.body.package);
    if (!ref) {
      return this.sendError(res, 400, 'A package is an id, or id#version (e.g. hl7.terminology.r4#6.1.0)');
    }
    const visibility = VISIBILITY.includes(req.body.visibility) ? req.body.visibility : 'public';
    const snomedEdition = /^\d{6,18}$/.test(String(req.body.snomedEdition || '')) ? String(req.body.snomedEdition) : null;
    const taskId = await this.tasks.submit(TASK_LOAD_PACKAGE, `Load the package ${ref.id}${ref.version ? '#' + ref.version : ''}`,
      { packageId: ref.id, version: ref.version, visibility, snomedEdition }, { id: req.user.id, login: req.user.login });
    res.redirect(303, `/mappings/tasks/${taskId}`);
  }

  async abandonedLoad(task) {
    for (const v of await this.store.loadingVersionsOf(task.task_id)) {
      await this.store.discardVersion(v.version_id);
    }
    for (const m of await this.maps.loadingMapsOf(task.task_id)) {
      await this.maps.discardMap(m.map_id);
    }
    try {
      await fs.promises.rm(this.uploadPath(JSON.parse(task.params || '{}')), { force: true });
    } catch (ignore) {
      // no file to remove
    }
    await fs.promises.rm(this.packageFolder(task), { recursive: true, force: true });
  }

  // ---- terminology files on the server ----

  /**
   * The tasks of a kind that are queued or running, by one of their parameters (the oldest, if
   * somehow more than one has the same)
   * @param {string} kind
   * @param {string} param - the parameter's name
   * @param {string} type - what it must be ('string', 'number')
   * @returns {Promise<Map<*, Object>>}
   */
  async activeBy(kind, param, type) {
    const found = new Map();
    for (const t of await this.tasks.active(kind)) {
      let value = null;
      try {
        value = JSON.parse(t.params || '{}')[param];
      } catch (e) {
        value = null;
      }
      if (typeof value === type && !found.has(value)) {
        found.set(value, t);
      }
    }
    return found;
  }

  /** The tasks that are loading terminology files, or waiting to: file name -> task */
  fileLoads() {
    return this.activeBy(TASK_LOAD_FILE, 'name', 'string');
  }

  /** The tasks that are loading the concept maps of a version's terminology file, or waiting to: version id -> task */
  fileMapLoads() {
    return this.activeBy(TASK_LOAD_FILE_MAPS, 'versionId', 'number');
  }

  async filesPage(req, res) {
    const files = (await this.serverFiles.list()).filter(f => this.isManager(req.user, f.uri));
    const loads = await this.fileLoads();
    const mapLoads = await this.fileMapLoads();
    const loaded = new Map();
    const fromFile = new Map();
    for (const v of await this.store.allVersions()) {
      v.file_maps_task = mapLoads.get(v.version_id) || null;
      loaded.set(`${v.uri}|${v.edition}|${v.version}`, v);
      if (v.source && v.uri) {
        fromFile.set(`${v.uri}|${v.source}`, v);
      }
    }
    for (const f of files) {
      // a file that was downloaded to load it, and removed after, has no header now: the version loaded from it
      f.loaded = (f.header ? loaded.get(`${f.header.url}|${f.header.edition}|${f.header.version}`) : fromFile.get(`${f.uri}|${f.name}`)) || null;
      // a load asked for: queued, or running (the version isn't there until the load has read the file's header)
      f.task = loads.get(f.name) || null;
    }
    this.render(res, 'Terminology Files on the Server', pages.filesPage(files, { csrf: res.locals._csrf, canDownload: !!this.serverFiles.librarySource }),
      { contextLink: this.navFor(req.user) });
  }

  /** Load a terminology file from the server (downloading it first if the tx library names it and it isn't here) */
  async loadFile(req, res) {
    const name = req.body && typeof req.body.name === 'string' ? req.body.name : '';
    const file = await this.serverFiles.find(name);
    if (!file) {
      return this.sendError(res, 404, 'No such file on the server');
    }
    if (!this.isManager(req.user, file.uri)) {
      return this.sendError(res, 403, `You don't manage ${file.uri}`);
    }
    // asked for already (a second click, or another manager): that task
    const asked = (await this.fileLoads()).get(file.name);
    if (asked) {
      return res.redirect(303, `/mappings/tasks/${asked.task_id}`);
    }
    const visibility = VISIBILITY.includes(req.body.visibility) ? req.body.visibility : 'public';
    const taskId = await this.tasks.submit(TASK_LOAD_FILE, `${file.present ? 'Load' : 'Download and load'} ${file.name}`,
      { name: file.name, visibility }, { id: req.user.id, login: req.user.login }, file.uri);
    res.redirect(303, `/mappings/tasks/${taskId}`);
  }

  downloadPath(task, params) {
    if (!params || !safeName(params.name)) {
      throw new Error('The task does not name a file');
    }
    return path.join(this.downloadsDir, `${task.task_id}-${params.name}`);
  }

  /**
   * Open a terminology file the tx library names (downloaded first, into this task's own file,
   * if the server doesn't have it; removed after), and run fn on it as a v2Source
   * @param {function(Object): Promise<*>} fn
   */
  async withServerFile(task, ctx, fn) {
    const entry = await this.serverFiles.find(ctx.params.name);
    if (!entry) {
      throw new Error(`${ctx.params.name} is not a terminology file on the server`);
    }
    let file = entry.present ? this.serverFiles.pathOf(entry.name) : null;
    const downloaded = entry.present ? null : this.downloadPath(task, ctx.params);
    try {
      if (downloaded) {
        await ctx.progress(`Downloading ${entry.name}`);
        await this.serverFiles.download(entry.name, downloaded, (text) => ctx.progress(text));
        file = downloaded;
      }
      await ctx.progress(`Reading ${entry.name}`);
      // (by its name, not the download's: cs_version.source names the file)
      const source = v2Source(file, entry.name);
      try {
        return await fn(source);
      } finally {
        source.close();
      }
    } finally {
      if (downloaded) {
        await fs.promises.rm(downloaded, { force: true });
      }
    }
  }

  async runLoadFile(task, ctx) {
    return this.withServerFile(task, ctx, async (source) => {
      const header = source.header;
      const user = task.user_id ? auth.principalById(task.user_id) : null;
      if (!this.isManager(user, header.url)) {
        throw new Error(`${task.user_login || 'The user'} does not manage ${header.url}`);
      }
      await ctx.setUri(header.url);
      await ctx.progress(`Loading ${header.url}|${header.version}: ${header.conceptCount.toLocaleString()} concepts`);
      const result = await this.store.loadVersion(source, {
        taskId: task.task_id, user: { id: task.user_id, login: task.user_login }, visibility: ctx.params.visibility,
        progress: (text) => ctx.progress(text)
      });
      await this.refreshLineList();
      result.mapScopes = await this.maps.refreshScopes(result.lineId);
      result.conceptMaps = await this.loadFileMaps(task, ctx, source, result);
      return result;
    });
  }

  /** Load the concept maps of a version loaded from a terminology file (loadVersionFileMaps): the file must still be that version */
  async runLoadFileMaps(task, ctx) {
    const v = await this.store.version(Number(ctx.params.versionId));
    if (!v) {
      throw new Error('The version is no longer loaded');
    }
    const line = await this.store.line(v.line_id);
    return this.withServerFile(task, ctx, async (source) => {
      const header = source.header;
      if (header.url !== line.uri || header.version !== v.version || (header.edition || '') !== (line.edition || '')) {
        throw new Error(`${ctx.params.name} is now ${header.url}|${header.version}, not ${line.uri}|${v.version}: its maps aren't that version's`);
      }
      const user = task.user_id ? auth.principalById(task.user_id) : null;
      if (!this.isManager(user, line.uri)) {
        throw new Error(`${task.user_login || 'The user'} does not manage ${line.uri}`);
      }
      const result = { fileMaps: true, lineId: line.line_id, versionId: v.version_id, version: v.version };
      result.conceptMaps = await this.loadFileMaps(task, ctx, source, result);
      return result;
    });
  }

  /**
   * The concept maps a terminology file defines (cs-v2.js maps()), for the version just loaded
   * from it: read-only, no owners, visible as the code system is. One that can't be loaded
   * (already loaded: the same url and version) is skipped, with the reason
   * @returns {Promise<Array<{url: string, version: string, loaded: boolean, mapId?: number, elements?: number, reason?: string}>>}
   */
  async loadFileMaps(task, ctx, source, result) {
    const out = [];
    const line = await this.store.line(result.lineId);
    const h = source.header;
    const definedBy = { versionId: result.versionId, lineId: result.lineId, edition: line.edition, url: h.url, version: h.version };
    // (an async generator: it builds each map a batch of rows at a time, giving the event loop back)
    for await (const content of source.maps()) {
      const entry = { url: content.header.url, version: content.header.version };
      try {
        await ctx.progress(`Loading the concept map ${entry.url}`);
        const r = await this.maps.loadMap(content, {
          taskId: task.task_id, user: { id: task.user_id, login: task.user_login }, visibility: line.visibility, definedBy,
          progress: (text) => ctx.progress(`${entry.url}: ${text}`)
        });
        Object.assign(entry, { loaded: true, mapId: r.mapId, elements: r.elements, notes: r.notes });
      } catch (e) {
        Object.assign(entry, { loaded: false, reason: e.message });
      }
      out.push(entry);
    }
    if (out.some(m => m.loaded)) {
      await this.refreshMapList();
    }
    return out;
  }

  async abandonedLoadFile(task) {
    for (const m of await this.maps.loadingMapsOf(task.task_id)) {
      await this.maps.discardMap(m.map_id);
    }
    for (const v of await this.store.loadingVersionsOf(task.task_id)) {
      for (const m of await this.maps.mapsDefinedBy(v.version_id)) {
        await this.maps.discardMap(m.map_id);
      }
      await this.store.discardVersion(v.version_id);
    }
    try {
      await fs.promises.rm(this.downloadPath(task, JSON.parse(task.params || '{}')), { force: true });
    } catch (ignore) {
      // no file to remove
    }
  }

  // ---- maps ----

  /** The ready maps the user may see */
  async visibleMaps(user) {
    const all = await this.maps.maps();
    // the owners matter only for a private map that a terminology file didn't define, and only to
    // someone logged in: theirs, all in one go
    const owned = user ? all.filter(m => m.defined_by == null && m.visibility !== 'public' && m.visibility !== 'login').map(m => m.map_id) : [];
    const owners = owned.length ? await this.maps.ownerIdsOf(owned) : new Map();
    return all.filter(m => this.canViewMap(user, m, owners.get(m.map_id) || []));
  }

  /**
   * The code systems each map is from and to, for the list: m.sources and m.targets, each
   * [{uri, lines}] in the URIs' order, where lines are the code systems held here that the map's
   * groups apply to on that side (their scope) and the user may see (none: the URI is all there is)
   * @param {Object[]} maps
   * @param {Array<{map_id: number, line_id: number, side: string}>} scoped - cm-store.js mapLines
   */
  async fillMapSystems(maps, scoped, user) {
    const lines = new Map((await this.store.lines()).filter(l => this.canView(user, l)).map(l => [l.line_id, l]));
    const sides = new Map(maps.map(m => [m.map_id, { source: new Map(), target: new Map() }]));
    for (const g of await this.maps.mapSystems()) {
      const s = sides.get(g.map_id);
      for (const [side, uri] of s ? [['source', g.source_uri], ['target', g.target_uri]] : []) {
        if (uri && !s[side].has(uri)) {
          s[side].set(uri, []);
        }
      }
    }
    for (const r of scoped) {
      const s = sides.get(r.map_id);
      const line = lines.get(r.line_id);
      const held = s && line && s[r.side] ? s[r.side].get(line.uri) : null;
      if (held && !held.includes(line)) {
        held.push(line);
      }
    }
    const listOf = (side) => [...side.keys()].sort().map(uri => ({ uri, lines: side.get(uri).sort((a, b) => a.line_id - b.line_id) }));
    for (const m of maps) {
      m.sources = listOf(sides.get(m.map_id).source);
      m.targets = listOf(sides.get(m.map_id).target);
    }
  }

  async mapsList(req, res) {
    const user = auth.currentUser(req);
    let maps = await this.visibleMaps(user);
    const scoped = await this.maps.mapLines();
    // ?cs=<line>: the maps from or to a code system (&side=source: from it; target: to it)
    let filter = null;
    if (req.query && req.query.cs !== undefined) {
      const lineId = Number(req.query.cs);
      const line = Number.isInteger(lineId) && lineId > 0 ? await this.store.line(lineId) : null;
      if (!line || !this.canView(user, line)) {
        return this.sendError(res, 404, 'No such code system');
      }
      const side = req.query.side === 'source' || req.query.side === 'target' ? req.query.side : null;
      const ids = new Set(scoped.filter(r => r.line_id === lineId && (!side || r.side === side)).map(r => r.map_id));
      maps = maps.filter(m => ids.has(m.map_id));
      filter = { line, side };
    }
    await this.fillMapSystems(maps, scoped, user);
    this.render(res, 'Concept Maps', pages.mapsPage(maps, { canUpload: this.isMapper(user), filter }), { contextLink: this.navFor(user) });
  }

  /** The map a request names, and its owners, if the user may see it (else answers the request) */
  async mapFor(req, res) {
    const id = Number(req.params.map);
    const map = Number.isInteger(id) && id > 0 ? await this.maps.map(id) : null;
    const owners = map ? await this.maps.owners(map.map_id) : [];
    const user = auth.currentUser(req);
    if (!map || !this.canViewMap(user, map, owners)) {
      this.sendError(res, 404, 'No such concept map');
      return null;
    }
    return { map, owners, user };
  }

  async mapPage(req, res) {
    const found = await this.mapFor(req, res);
    if (!found) {
      return;
    }
    const { map, owners, user } = found;
    const groups = await this.maps.groups(map.map_id);
    // only the code systems this user may see: they give the displays, and say which codes exist
    for (const g of groups) {
      g.scope.source = g.scope.source.filter(l => this.canView(user, l));
      g.scope.target = g.scope.target.filter(l => this.canView(user, l));
    }
    const groupId = Number(req.query.group) || (groups[0] && groups[0].group_id);
    const group = groups.find(g => g.group_id === groupId) || null;
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
    const offset = /^\d+$/.test(String(req.query.offset || '')) ? Number(req.query.offset) : 0;
    const elements = group ? await this.maps.elements(group, { q, offset, canView: (l) => this.canView(user, l) }) : null;
    const definedBy = await this.maps.definedBy(map);
    // (one a terminology file defined is read-only: no owners, no proposals)
    const owns = !definedBy && this.ownsMap(user, owners);
    // the groups that own it, with their names from the server's
    const all = new Map(auth.groups().map(g => [g.id, g]));
    const ownerGroups = owners.filter(o => o.auth_group_id).map(o => {
      const g = all.get(o.auth_group_id);
      return { id: o.auth_group_id, name: g ? g.name : `#${o.auth_group_id}`, enabled: !!g && g.enabled };
    });
    this.render(res, map.title || map.name || map.url, pages.mapPage(map, groups, {
      group, elements, q, owners: this.withUserNames(owners.filter(o => !o.auth_group_id).map(o => ({ ...o, user_login: o.login }))),
      ownerGroups, groupChoices: owns ? this.ownerGroupChoices(user).filter(g => !ownerGroups.some(o => o.id === g.id)) : [],
      canDelete: owns, csrf: res.locals._csrf, canPropose: !!user && !definedBy,
      definedBy: definedBy && this.canView(user, definedBy) ? definedBy : null, readOnly: !!definedBy
    }), { contextLink: this.navFor(user) });
  }

  /**
   * Whether a map is read-only because a terminology file defined it (it changes only with that
   * code system version: deleted with it); answers the request if it is
   */
  readOnlyMap(res, map) {
    if (map.defined_by) {
      this.sendError(res, 403, 'This concept map is defined by a code system\'s terminology file: it can\'t be changed, and goes when that version is deleted');
      return true;
    }
    return false;
  }

  /** The map a request names, for one of its owners to change who owns it (else answers the request) */
  async ownedMapFor(req, res) {
    const found = await this.mapFor(req, res);
    if (found && this.readOnlyMap(res, found.map)) {
      return null;
    }
    if (found && !this.ownsMap(req.user, found.owners)) {
      this.sendError(res, 403, 'Only the map\'s owners can change who owns it');
      return null;
    }
    return found;
  }

  async addOwnerGroup(req, res) {
    const found = await this.ownedMapFor(req, res);
    if (!found) {
      return;
    }
    const id = typeof req.body.group === 'string' && req.body.group.length <= 9 && [...req.body.group].every(c => c >= '0' && c <= '9') ? Number(req.body.group) : 0;
    const group = this.ownerGroupChoices(req.user).find(g => g.id === id);
    if (!group) {
      return this.sendError(res, 400, 'Choose one of your groups');
    }
    if (await this.maps.addOwnerGroup(found.map.map_id, group.id)) {
      this.log.info(`mappings: ${req.user.login} made the group '${group.name}' (${group.id}) an owner of map ${found.map.map_id} (${found.map.url})`);
    }
    res.redirect(303, `/mappings/maps/${found.map.map_id}`);
  }

  async removeOwnerGroup(req, res) {
    const found = await this.ownedMapFor(req, res);
    if (!found) {
      return;
    }
    const owner = found.owners.find(o => o.auth_group_id && String(o.auth_group_id) === req.params.group);
    if (!owner) {
      return this.sendError(res, 404, 'That group does not own this map');
    }
    await this.maps.removeOwnerGroup(found.map.map_id, owner.auth_group_id);
    this.log.info(`mappings: ${req.user.login} took the group ${owner.auth_group_id} off the owners of map ${found.map.map_id} (${found.map.url})`);
    res.redirect(303, `/mappings/maps/${found.map.map_id}`);
  }

  async deleteMap(req, res) {
    const found = await this.mapFor(req, res);
    if (!found || this.readOnlyMap(res, found.map)) {
      return;
    }
    if (!this.ownsMap(req.user, found.owners)) {
      return this.sendError(res, 403, 'Only the map\'s owners can delete it');
    }
    const m = found.map;
    const taskId = await this.tasks.submit(TASK_MAP_DELETE, `Delete ${m.url}${m.version ? '|' + m.version : ''}`, { mapId: m.map_id },
      { id: req.user.id, login: req.user.login }, m.url, 'map');
    res.redirect(303, `/mappings/tasks/${taskId}`);
  }

  async runMapDelete(task, ctx) {
    await ctx.progress('Deleting');
    await this.maps.discardMap(Number(ctx.params.mapId));
    await this.refreshMapList();
    return { deleted: Number(ctx.params.mapId) };
  }

  async runDelete(task, ctx) {
    const versionId = Number(ctx.params.versionId);
    // the maps its terminology file defined go with it, each in a transaction of its own (OMOP's
    // hold millions of elements). If one fails, the version is still there: deleting it again
    // finishes the job, and keeping it, "Load the file's concept maps" puts back the ones that went
    const maps = await this.maps.mapsDefinedBy(versionId);
    try {
      for (const m of maps) {
        await ctx.progress(`Deleting the concept map ${m.url}`);
        await this.maps.discardMap(m.map_id);
      }
    } finally {
      // (the maps that did go aren't listed, whatever happened after)
      if (maps.length) {
        await this.refreshMapList();
      }
    }
    await ctx.progress('Deleting');
    await this.store.discardVersion(versionId);
    await this.refreshLineList();
    return { deleted: Number(ctx.params.versionId) };
  }
}

module.exports = MappingsModule;
