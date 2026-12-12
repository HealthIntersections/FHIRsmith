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
 * Loading a version is a background task (tasks.js).
 *
 * Runs on the master only (not on tx workers). Its data is in MySQL (modules.mappings.database).
 *
 * @module mappings
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pipeline } = require('stream/promises');
const auth = require('../library/security/auth');
const htmlServer = require('../library/html/html-server');
const folders = require('../library/server/folder-setup');
const { MappingsDatabase } = require('./db');
const { migrate } = require('./schema');
const { TaskManager } = require('./tasks');
const { CodeSystemStore, VISIBILITY } = require('./cs-store');
const { parseResource, readCodeSystem, extractVersion, closure, FHIR_VERSIONS } = require('./cs-content');
const pages = require('./pages');

const MODULE = 'mappings';
const TEMPLATE = 'mappings';
const ROLE_MANAGER = 'manager';
const TASK_LOAD = 'cs-load';
const TASK_DELETE = 'cs-delete';
const UPLOAD_NAME = /^[0-9a-f]{32}\.upload$/;

class MappingsModule {
  constructor(stats) {
    this.stats = stats;
    this.router = express.Router();
    this.log = require('../library/server/logger').getInstance().child({ module: MODULE });
    this.db = null;
    this.tasks = null;
    this.store = null;
  }

  /**
   * @param {Object} config - modules.mappings
   */
  async initialize(config) {
    this.config = config || {};
    this.db = new MappingsDatabase(this.config.database);
    await this.db.open();
    await migrate(this.db);
    this.store = new CodeSystemStore(this.db);
    this.uploadsDir = folders.ensureFolder(MODULE, 'uploads');

    const t = this.config.tasks || {};
    this.tasks = new TaskManager(this.db, this.log, {
      pollMs: (Number(t.pollSeconds) || 2) * 1000,
      staleMs: (Number(t.staleSeconds) || 120) * 1000,
      concurrency: Number(t.concurrency) || 1
    });
    this.tasks.register(TASK_LOAD, { run: (task, ctx) => this.runLoad(task, ctx), abandoned: (task) => this.abandonedLoad(task) });
    this.tasks.register(TASK_DELETE, { run: (task, ctx) => this.runDelete(task, ctx) });

    htmlServer.loadTemplate(TEMPLATE, path.join(__dirname, 'mappings-template.html'));
    auth.defineRoles(MODULE, [{
      role: ROLE_MANAGER, label: 'Manager',
      description: 'upload code system versions and manage code systems',
      scope: { label: 'Code system', values: () => (this.lineList || []).map(l => ({ value: l.uri, label: l.title ? `${l.title} (${l.uri})` : l.uri })) }
    }], { title: 'Mappings', path: '/mappings' });
    await this.refreshLineList();

    this.setupRoutes();
    this.tasks.start();
    this.log.info('mappings: ready');
  }

  async shutdown() {
    if (this.tasks) {
      this.tasks.stop();
    }
    if (this.db) {
      await this.db.close();
    }
  }

  /** The code systems, for the role scopes on the users pages (which are synchronous) */
  async refreshLineList() {
    this.lineList = (await this.store.lines()).map(l => ({ uri: l.uri, title: l.title }));
  }

  // ---- who may do what ----

  isManager(user, uri) {
    return !!user && user.has(MODULE, ROLE_MANAGER, uri);
  }

  /**
   * Who may see a task: who asked for it, the managers of the code system it is about, and
   * managers of every code system (a task not yet known to be about one is only theirs)
   */
  canSeeTask(user, task) {
    if (!user) {
      return false;
    }
    if (task.user_id !== null && task.user_id === user.id) {
      return true;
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
    // uploads come from the page (the session, with its CSRF token in a header) or from software
    // (an API token, which no browser attaches by itself, so no CSRF token)
    const csrfUnlessToken = (req, res, next) => (auth.presentsToken(req) ? next() : auth.csrf(req, res, next));
    const form = express.urlencoded({ extended: false, limit: '64kb' });

    r.use('/assets', express.static(path.join(__dirname, 'assets'), { maxAge: '1h' }));
    r.use(auth.session);

    r.get('/', h(this.home));
    r.get('/upload', auth.csrf, manager, h(this.uploadPage));
    // (who is asking first, so software without a token is told it needs one, not about CSRF)
    r.post('/upload', auth.sameOrigin, auth.requireApi(p => this.isManager(p)), csrfUnlessToken, h(this.upload));
    r.get('/tasks', manager, h(this.tasksPage));
    r.get('/tasks/:id', manager, h(this.taskPage));
    r.get('/tasks/:id/status', auth.requireApi(p => this.isManager(p)), h(this.taskStatus));
    r.get('/cs/:line', h(this.browse));
    r.get('/cs/:line/search', h(this.searchFragment));
    r.get('/cs/:line/code', h(this.codeFragment));
    r.get('/cs/:line/settings', auth.csrf, auth.requirePage(null, (req, res, status, message) => this.sendError(res, status, message)), h(this.settings));
    r.post('/cs/:line/settings', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.saveSettings));
    r.post('/cs/:line/versions/:version/delete', auth.sameOrigin, form, auth.csrf, auth.requirePage(), h(this.deleteVersion));
  }

  render(res, title, content, { status = 200, contextLink = '', refresh = false } = {}) {
    const processingTime = res.locals.mappingsStart ? Date.now() - res.locals.mappingsStart : 0;
    let html = htmlServer.renderPage(TEMPLATE, title, content, { contextLink, processingTime });
    if (refresh) {
      html = html.replace('</head>', '<meta http-equiv="refresh" content="3"></head>');
    }
    res.status(status).type('html').send(html);
  }

  sendError(res, status, message) {
    this.render(res, 'Error', `<p class="mappings-hint">${require('escape-html')(message)}</p>`, { status });
  }

  /** The navigation links for a user who can upload */
  navFor(user) {
    return this.isManager(user) ? ' &nbsp;|&nbsp; <a href="/mappings/upload" style="color: gold">Upload</a> &nbsp;|&nbsp; <a href="/mappings/tasks" style="color: gold">Tasks</a>' : '';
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

  async home(req, res) {
    const user = auth.currentUser(req);
    const lines = (await this.store.lines()).filter(l => this.canView(user, l));
    this.render(res, 'Code Systems', pages.homePage(lines, { canUpload: this.isManager(user), isManagerOf: (uri) => this.isManager(user, uri) }),
      { contextLink: this.navFor(user) });
  }

  searchParams(req) {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
    const all = req.query.all === '1';
    const version = /^\d+$/.test(String(req.query.version || '')) ? String(req.query.version) : '';
    const code = typeof req.query.code === 'string' ? req.query.code.slice(0, 512) : '';
    return { q, all, version, code };
  }

  async browse(req, res) {
    const found = await this.lineFor(req, res);
    if (!found) {
      return;
    }
    const { line, user } = found;
    const s = this.searchParams(req);
    const versions = await this.store.versions(line.line_id);
    const results = await this.store.search(line.line_id, s.q, { all: s.all });
    const detail = s.code ? await this.store.codeDetail(line.line_id, s.code, s.version || null) : undefined;
    this.render(res, line.title || line.uri, pages.browserPage(line, versions, {
      ...s,
      resultsHtml: pages.resultsFragment(line.line_id, results, s),
      detailHtml: detail === undefined ? '<p class="mappings-hint">Choose a code on the left.</p>' : pages.detailFragment(detail, s),
      canManage: this.isManager(user, line.uri)
    }), { contextLink: this.navFor(user) });
  }

  async searchFragment(req, res) {
    const found = await this.lineFor(req, res, { fragment: true });
    if (!found) {
      return;
    }
    const s = this.searchParams(req);
    const results = await this.store.search(found.line.line_id, s.q, { all: s.all });
    res.type('html').send(pages.resultsFragment(found.line.line_id, results, s));
  }

  async codeFragment(req, res) {
    const found = await this.lineFor(req, res, { fragment: true });
    if (!found) {
      return;
    }
    const s = this.searchParams(req);
    const detail = await this.store.codeDetail(found.line.line_id, s.code, s.version || null);
    res.type('html').send(pages.detailFragment(detail, s));
  }

  async uploadPage(req, res) {
    this.render(res, 'Upload a Code System', pages.uploadPage({ csrf: res.locals._csrf, fhirVersions: FHIR_VERSIONS }),
      { contextLink: this.navFor(req.user) });
  }

  /**
   * The upload: the body (no size limit: managers are trusted with it) goes to a file in the
   * data directory, and a task loads it. The body is read only after the permission checks.
   */
  async upload(req, res) {
    const fhirVersion = String(req.query.fhirVersion || 'R4');
    if (!FHIR_VERSIONS.includes(fhirVersion)) {
      return res.status(400).json({ error: 'invalid', message: `fhirVersion must be one of ${FHIR_VERSIONS.join(', ')}` });
    }
    const visibility = VISIBILITY.includes(req.query.visibility) ? req.query.visibility : 'public';
    const name = typeof req.query.name === 'string' ? req.query.name.slice(0, 200) : 'upload';
    const file = crypto.randomBytes(16).toString('hex') + '.upload';
    const target = path.join(this.uploadsDir, file);
    try {
      await pipeline(req, fs.createWriteStream(target, { flags: 'wx' }));
    } catch (e) {
      fs.rmSync(target, { force: true });
      throw e;
    }
    if (fs.statSync(target).size === 0) {
      fs.rmSync(target, { force: true });
      return res.status(400).json({ error: 'invalid', message: 'The upload is empty' });
    }
    const taskId = await this.tasks.submit(TASK_LOAD, `Load ${name}`, { file, fhirVersion, visibility, name },
      { id: req.user.id, login: req.user.login });
    res.status(202).json({ taskId, url: `/mappings/tasks/${taskId}` });
  }

  async tasksPage(req, res) {
    const tasks = (await this.tasks.list(500)).filter(t => this.canSeeTask(req.user, t)).slice(0, 200);
    this.render(res, 'Tasks', pages.tasksPage(tasks), { contextLink: this.navFor(req.user), refresh: tasks.some(t => t.state === 'queued' || t.state === 'running') });
  }

  async taskPage(req, res) {
    const t = /^\d+$/.test(req.params.id) ? await this.tasks.get(Number(req.params.id)) : null;
    if (!t || !this.canSeeTask(req.user, t)) {
      return this.sendError(res, 404, 'No such task');
    }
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
    this.render(res, `Manage ${line.title || line.uri}`, pages.settingsPage(line, versions, { csrf: res.locals._csrf }), { contextLink: this.navFor(req.user) });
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
    if (v.pin_count > 0) {
      return this.sendError(res, 409, `Version ${v.version} can't be deleted: maps are pinned to it`);
    }
    const taskId = await this.tasks.submit(TASK_DELETE, `Delete ${line.uri}|${v.version}`, { versionId: v.version_id },
      { id: req.user.id, login: req.user.login }, line.uri);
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
      await ctx.progress('Reading the CodeSystem');
      const cs = await readCodeSystem(parseResource(await fs.promises.readFile(file)), ctx.params.fhirVersion);
      const content = extractVersion(cs);
      await ctx.setUri(content.header.url);
      // who uploaded it must manage this code system (the URL is only known now)
      const user = task.user_id ? auth.principalById(task.user_id) : null;
      if (!this.isManager(user, content.header.url)) {
        throw new Error(`${task.user_login || 'The uploader'} does not manage ${content.header.url}`);
      }
      await ctx.progress(`Loading ${content.header.url}|${content.header.version}: ${content.concepts.length.toLocaleString()} concepts`);
      const result = await this.store.loadVersion(content, {
        taskId: task.task_id, user: { id: task.user_id, login: task.user_login }, visibility: ctx.params.visibility,
        progress: (text) => ctx.progress(text), closure
      });
      await this.refreshLineList();
      return result;
    } finally {
      await fs.promises.rm(file, { force: true });
    }
  }

  async abandonedLoad(task) {
    for (const v of await this.store.loadingVersionsOf(task.task_id)) {
      await this.store.discardVersion(v.version_id);
    }
    try {
      await fs.promises.rm(this.uploadPath(JSON.parse(task.params || '{}')), { force: true });
    } catch (ignore) {
      // no file to remove
    }
  }

  async runDelete(task, ctx) {
    await ctx.progress('Deleting');
    await this.store.discardVersion(Number(ctx.params.versionId));
    await this.refreshLineList();
    return { deleted: Number(ctx.params.versionId) };
  }
}

module.exports = MappingsModule;
