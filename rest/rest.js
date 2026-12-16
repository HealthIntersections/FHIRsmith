//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The rest module: database-backed FHIR RESTful servers (see rest/README.md).
 *
 * modules.rest.endpoints lists the endpoints. config.json says only where each one is and
 * which database it uses; everything else about an endpoint is in its own database (see
 * endpoint/settings.js):
 *
 *   "rest": {
 *     "enabled": true,
 *     "endpoints": [
 *       { "path": "/fhir/r4", "fhirVersion": "4.0.1",
 *         "database": { "type": "sqlite", "file": "rest/r4.db" } },
 *       { "path": "/fhir/r5", "fhirVersion": "5.0.0",
 *         "database": { "type": "mysql", "host": "localhost", "database": "fhir_r5",
 *                       "user": "fhirsmith", "passwordEnv": "FHIR_R5_DB_PASSWORD" } }
 *     ]
 *   }
 *
 * Like the tx module, it mounts each endpoint on the app at its path, and runs under the
 * cluster: every process serves requests; only the master migrates the schema, and one
 * process runs the background jobs and the queues (queue/runner.js): the jobs process
 * (--role=jobs), or the master when there is none.
 *
 * @module rest/rest
 */

const rateLimit = require('express-rate-limit');
const { RestAdmin, VALUESETS, PACKAGES, RESET } = require('./admin');
const auth = require('../library/security/auth');
const folders = require('../library/server/folder-setup');
const { PackageManager } = require('../library/fhir/package-manager');
const { Endpoint } = require('./endpoint/endpoint');
const { MODULE, READ, WRITE, MANAGE } = require('./access');

const PACKAGE_SERVERS = ['https://packages2.fhir.org/packages', 'https://packages.fhir.org'];

class RestModule {
  /**
   * @param {Object} [stats] - a ModuleStats
   * @param {Object} [log]
   */
  constructor(stats, log) {
    this.stats = stats || null;
    this.endpoints = [];
    if (log) {
      this.log = log;
    } else {
      const Logger = require('../library/server/logger');
      this.log = Logger.getInstance().child({ module: 'rest' });
    }
  }

  /**
   * @param {Object} config - modules.rest
   * @param {Function} app - the express app: each endpoint is mounted at its path
   * @param {Object} [options] - { hostName, master (default true), jobs (default: as master),
   *   localBase (a jobs process: the front door's URL), maxBody, derived (tests), principal
   *   (tests: who a request is) }
   */
  async initialize(config, app, options = {}) {
    this.config = config || {};
    const list = Array.isArray(this.config.endpoints) ? this.config.endpoints : [];
    if (!list.length) {
      this.log.warn('Rest module: no endpoints configured (modules.rest.endpoints)');
    }
    const paths = new Set();
    for (const e of list) {
      const p = String(e.path || '').replace(/\/+$/, '');
      if (paths.has(p)) {
        throw new Error(`Rest module: two endpoints have the path ${p}`);
      }
      paths.add(p);
    }
    const files = new Set();
    for (const e of list) {
      const key = e.database && (e.database.type === 'sqlite' ? 'sqlite:' + e.database.file : `mysql:${e.database.host || 'localhost'}:${e.database.port || 3306}/${e.database.database}`);
      if (key && files.has(key)) {
        throw new Error(`Rest module: two endpoints use the same database (${key}): each endpoint needs its own`);
      }
      files.add(key);
    }
    auth.defineRoles(MODULE, [
      { role: READ, label: 'Read', description: 'read, vread, search and history on the endpoint', scope: { label: 'Endpoint', values: () => this.scopeValues() } },
      { role: WRITE, label: 'Write', description: 'create, update, patch, delete, batch and transaction on the endpoint (and read)', scope: { label: 'Endpoint', values: () => this.scopeValues() } },
      { role: MANAGE, label: 'Manage', description: 'the endpoint\'s settings, types, custom search parameters and reindexing', scope: { label: 'Endpoint', values: () => this.scopeValues() } }
    ], { title: 'FHIR REST', path: list.length ? list[0].path : '/' });

    // the package cache is the tx module's: the core packages are often there already
    const packageManager = options.packageManager || (options.derived ? null : new PackageManager(this.config.packageServers || PACKAGE_SERVERS, folders.subDir('terminology-cache')));
    for (const e of list) {
      const ep = new Endpoint(e, {
        databasesDir: folders.databasesDir(),
        // the administrator's authorization scripts, and where their decisions are tracked
        scriptsDir: options.scriptsDir || (e.authorization ? folders.filePath('rest', 'authorization') : null),
        logsDir: options.logsDir || (e.authorization ? folders.logsDir() : null),
        master: options.master !== false,
        jobs: options.jobs,
        localBase: options.localBase,
        log: this.log,
        packageManager,
        cacheFolder: options.derived ? null : folders.subDir('rest'),
        derived: options.derived ? options.derived(e) : null,
        structures: options.structures ? () => options.structures(e) : null,
        app,
        hostName: options.hostName,
        maxBody: options.maxBody,
        stats: this.stats,
        principal: options.principal || ((req) => auth.principal(req)),
        // the user an async request runs as, when it runs (queue/async.js)
        principalById: options.principalById || ((id) => auth.principalById(Number(id))),
        maintenanceGraceMs: options.maintenanceGraceMs
      });
      await ep.open();
      const router = require('express').Router();
      router.use(rateLimit(auth.credentialLimits()));
      // the administration pages (the manage role), then the FHIR API
      router.use(new RestAdmin(ep).router());
      router.use(ep.router());
      auth.addAdminPage(MODULE, { label: `Value sets for searching (${ep.path})`, path: `${ep.path}${VALUESETS}`,
        description: 'value sets too big to expand, searched by membership' });
      auth.addAdminPage(MODULE, { label: `Packages (${ep.path})`, path: `${ep.path}${PACKAGES}`, description: 'load a package\'s resources into the endpoint' });
      auth.addAdminPage(MODULE, { label: `Reset (${ep.path})`, path: `${ep.path}${RESET}`,
        description: 'wipe the database and make it again from config.json (initialSettings, loadPackages): under maintenance meanwhile' });
      app.use(ep.path, router);
      this.endpoints.push(ep);
    }
  }

  scopeValues() {
    return this.endpoints.map(ep => ({ value: ep.path, label: `${ep.path} (${ep.settings ? ep.settings.name : ''})` }));
  }

  /**
   * The background work of the endpoints whose jobs this process runs (the status page):
   * [{path, tasks, queues}], or null if it runs none
   */
  jobStatus() {
    const list = this.endpoints.map(ep => ep.jobStatus()).filter(Boolean);
    return list.length ? list : null;
  }

  /** The paths of the endpoints (for the cluster's routing) */
  paths() {
    return this.endpoints.map(ep => ep.path);
  }

  /**
   * The module's paragraph in the daily report (library/server/daily-report.js): for each
   * endpoint, its reads, searches, writes and transactions over the period (and batches,
   * and anything else, when there were any)
   */
  dailyReport({ since, now }) {
    if (!this.stats) {
      return null;
    }
    const counts = this.stats.countsSince(since, now);
    // the configured endpoints first, in order, then any counted that aren't configured now
    const paths = this.endpoints.map(ep => ep.path);
    for (const p of Object.keys(counts.endpoints || {})) {
      if (!paths.includes(p)) {
        paths.push(p);
      }
    }
    if (!paths.length) {
      return null;
    }
    const n = (count, word, plural) => `${count.toLocaleString('en-US')} ${count === 1 ? word : (plural || word + 's')}`;
    const lines = paths.map(p => {
      const ops = (counts.endpoints && counts.endpoints[p]) || {};
      const k = { reads: 0, searches: 0, writes: 0, transactions: 0, batches: 0, other: 0 };
      for (const [op, c] of Object.entries(ops)) {
        k[categoryOf(op)] += c;
      }
      let line = `- ${p || '(no endpoint)'}: ${n(k.reads, 'read')}, ${n(k.searches, 'search', 'searches')}, ${n(k.writes, 'write')}, ${n(k.transactions, 'transaction')}`;
      const more = [];
      if (k.batches) {
        more.push(n(k.batches, 'batch', 'batches'));
      }
      if (k.other) {
        more.push(n(k.other, 'other request'));
      }
      return more.length ? `${line} (and ${more.join(', ')})` : line;
    });
    const total = counts.total || 0;
    const head = total === 0 ? 'No requests were served.' : `${n(total, 'request')} ${total === 1 ? 'was' : 'were'} served.`;
    return `${head}\n\n${lines.join('\n')}`;
  }

  getStatus() {
    return { enabled: true, endpoints: this.endpoints.map(ep => ({ path: ep.path, fhirVersion: ep.settings && ep.settings.fhirVersion, database: ep.cfg.database.type })) };
  }

  async shutdown() {
    for (const ep of this.endpoints) {
      try {
        await ep.close();
      } catch (e) {
        this.log.error(`Rest module: closing ${ep.path}: ${e.message}`);
      }
    }
    this.endpoints = [];
  }
}

// what each counted interaction is, for the daily report: other is history, operations,
// capabilities, and requests that weren't a FHIR interaction
const CATEGORIES = {
  read: 'reads', vread: 'reads',
  'search-type': 'searches', 'search-system': 'searches',
  create: 'writes', update: 'writes', patch: 'writes', delete: 'writes',
  'conditional-update': 'writes', 'conditional-delete': 'writes', 'conditional-patch': 'writes',
  transaction: 'transactions', batch: 'batches'
};

function categoryOf(interaction) {
  return CATEGORIES[interaction] || 'other';
}

module.exports = RestModule;
