//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The view of the tx server's content: the mappings module's database (the tables of
 * schema-sqlite.js, in a SQLite file) built from what a tx endpoint has loaded, so its code
 * systems and concept maps can be browsed and searched together. Nothing is uploaded to it and
 * nothing in it is edited: it is a copy, brought up to date after the server starts and whenever
 * the endpoint's code systems change.
 *
 * What goes in, in this order (a code system version is held once: the first to give it wins):
 *   - each sqlite-v2 terminology file, with the concept maps it defines (read on the writer's
 *     thread, from the file)
 *   - each CodeSystem resource that has concepts (not supplements, nor content not-present)
 *   - each other code system provider, through its indexIterator() (tx/cs/cs-api.js): what it can
 *     list, or what it knows of (HGVS: the codes found valid). Codes and displays only
 *   - each ConceptMap resource the endpoint's concept map providers have
 *
 * Each is known by a key (a file: its name, size and date; a resource or a provider's codes: a
 * hash), kept with what was built from it, so a restart only builds what changed and drops what
 * went. The writing is done by another thread (view-worker.js); this one reads the database for
 * the pages.
 *
 * The pages wait for the first update after a start ("building view"): until then the database
 * may hold what the server no longer has.
 *
 * @module tx/view/view
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Worker } = require('worker_threads');
const { MappingsSqliteDatabase } = require('./db-sqlite');
const { extractVersion, MAX_CODE_LENGTH } = require('./cs-content');
const { readConceptMap, extractMap } = require('./cm-content');
const { OperationContext } = require('../operation-context');

const WAIT_MS = 2000;
const WATCH_MS = 60000;
// how long this thread works before it lets requests run
const SLICE_MS = 20;
// a provider that never stops listing codes is cut off here
const MAX_LISTED = 5000000;
const MAX_PROBLEMS = 200;
// a code system's concepts (and its hierarchy's edges) go to the writer's thread this many at a
// time: copying a million in one message holds this thread for as long as it takes
const PART = 5000;
// (listing a big provider's codes takes longer than a request may)
const LIST_TIME_LIMIT = 24 * 60 * 60;

const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');

/** Lets requests run when this thread has worked for SLICE_MS since it last did */
function pacer() {
  let since = Date.now();
  return async () => {
    if (Date.now() - since >= SLICE_MS) {
      await new Promise(resolve => setImmediate(resolve));
      since = Date.now();
    }
  };
}

class TxView {
  /**
   * @param {Object} options
   * @param {string} options.file - the SQLite file
   * @param {function(): Object|null} options.provider - the tx endpoint's provider (tx/provider.js), once it is loaded
   * @param {Object} options.log
   * @param {number} [options.maxClosurePerConcept]
   * @param {number} [options.waitMs] - how often to look for the provider, until it is there
   * @param {number} [options.watchMs] - how often to look for changes to the code systems (0: never)
   */
  constructor(options) {
    this.file = options.file;
    this.provider = options.provider;
    this.log = options.log;
    this.maxClosurePerConcept = options.maxClosurePerConcept;
    this.waitMs = options.waitMs === undefined ? WAIT_MS : options.waitMs;
    this.watchMs = options.watchMs === undefined ? WATCH_MS : options.watchMs;
    this.db = null;
    this.worker = null;
    this.pending = new Map();
    this.nextId = 1;
    this.timer = null;
    this.running = null;
    this.closed = false;
    this.revision = null;
    /** what the pages say while the view is being built, and after */
    this.state = { ready: false, failed: null, step: 'Starting', detail: '', done: 0, total: 0, problems: [], started: null, finished: null, built: 0, dropped: 0 };
    /** called when an update has finished */
    this.onUpdated = options.onUpdated || (async () => {});
  }

  /** Start the writer's thread and open the database for reading; the first update follows, in the background */
  async start() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    this.worker = new Worker(path.join(__dirname, 'view-worker.js'), { workerData: { file: this.file, maxClosurePerConcept: this.maxClosurePerConcept } });
    const opened = new Promise((resolve, reject) => {
      this.worker.on('message', (m) => {
        if (m.open !== undefined) {
          if (m.open) {
            resolve();
          } else {
            reject(new Error(m.error));
          }
        } else if (m.progress !== undefined) {
          this.state.detail = m.progress;
        } else if (this.pending.has(m.id)) {
          const p = this.pending.get(m.id);
          this.pending.delete(m.id);
          if (m.error !== undefined) {
            p.reject(new Error(m.error));
          } else {
            p.resolve(m.result);
          }
        }
      });
      const stopped = (why) => {
        const e = new Error(`The thread that builds the view stopped: ${why}`);
        reject(e);
        for (const p of this.pending.values()) {
          p.reject(e);
        }
        this.pending.clear();
        if (!this.closed) {
          this.state.failed = e.message;
        }
      };
      this.worker.on('error', (e) => stopped(e.message));
      this.worker.on('exit', (code) => stopped(`exit code ${code}`));
    });
    await opened;
    this.db = new MappingsSqliteDatabase(this.file, { reader: true });
    await this.db.open();
    this.schedule(0);
  }

  /** Ask the writer's thread to do something */
  ask(message) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ ...message, id });
    });
  }

  /** Ask the writer's thread to build something: a big code system's rows are sent ahead, in parts */
  async send(message, key) {
    const c = message.content;
    if (message.op !== 'codesystem' || c.concepts.length + c.edges.length <= PART) {
      return this.ask({ ...message, key });
    }
    for (let i = 0; i < c.concepts.length; i += PART) {
      await this.ask({ op: 'part', concepts: c.concepts.slice(i, i + PART), edges: [] });
    }
    for (let i = 0; i < c.edges.length; i += PART) {
      await this.ask({ op: 'part', concepts: [], edges: c.edges.slice(i, i + PART) });
    }
    return this.ask({ op: 'codesystem', key, parts: true, content: { header: c.header, properties: c.properties, concepts: [], edges: [] } });
  }

  schedule(ms) {
    if (this.closed || (ms === this.watchMs && !this.watchMs)) {
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.tick();
    }, ms);
    this.timer.unref();
  }

  /** Update if there is a provider and its code systems have changed since the last update; then look again later */
  async tick() {
    let next = this.watchMs;
    try {
      const provider = this.provider();
      if (!provider) {
        next = this.waitMs;
      } else if (this.revision === null || provider.codeSystems.revision !== this.revision) {
        await this.update();
      }
    } catch (e) {
      this.log.error(`mappings: the view could not be updated: ${e.message}`);
      this.state.failed = e.message;
    }
    this.schedule(next);
  }

  /** Bring the database up to date with the provider (one update at a time) */
  async update() {
    if (!this.running) {
      this.running = this.sync().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  problem(text) {
    this.log.warn(`mappings: view: ${text}`);
    if (this.state.problems.length < MAX_PROBLEMS) {
      this.state.problems.push(text);
    }
  }

  async sync() {
    const provider = this.provider();
    const s = this.state;
    Object.assign(s, { failed: null, step: 'Reading what the terminology server has', detail: '', done: 0, total: 0, problems: [], started: new Date(), finished: null, built: 0, dropped: 0 });
    const revision = provider.codeSystems.revision;
    const jobs = await this.collect(provider);
    const wanted = new Set(jobs.map(j => j.key));
    const inventory = await this.ask({ op: 'inventory' });
    const have = new Set();
    s.step = 'Removing what the terminology server no longer has';
    // (maps first: a map a file defines goes with its code system version)
    for (const m of inventory.maps) {
      if (wanted.has(m.sync_key)) {
        have.add(m.sync_key);
      } else {
        s.detail = `${m.url}${m.version ? '|' + m.version : ''}`;
        await this.ask({ op: 'dropMap', mapId: m.map_id });
        s.dropped++;
      }
    }
    for (const v of inventory.versions) {
      if (wanted.has(v.sync_key)) {
        have.add(v.sync_key);
      } else {
        s.detail = `${v.uri}|${v.version}`;
        await this.ask({ op: 'dropVersion', versionId: v.version_id });
        s.dropped++;
      }
    }
    const todo = jobs.filter(j => !have.has(j.key));
    s.total = todo.length;
    for (const job of todo) {
      if (this.closed) {
        return;
      }
      s.step = `${job.what} ${job.label}`;
      s.detail = '';
      try {
        const r = await this.send(await job.make(), job.key);
        for (const f of (r && r.failed) || []) {
          this.problem(`${job.label}: ${f}`);
        }
        s.built++;
      } catch (e) {
        this.problem(`${job.label}: ${e.message}`);
      }
      s.done++;
    }
    s.step = 'Working out what the concept maps apply to';
    s.detail = '';
    await this.ask({ op: 'finish' });
    this.revision = revision;
    Object.assign(s, { ready: true, step: 'Up to date', detail: '', finished: new Date() });
    this.log.info(`mappings: the view is up to date: ${jobs.length} sources, ${s.built} built, ${s.dropped} dropped, ${s.problems.length} problem(s), ` +
      `${Math.round((s.finished - s.started) / 1000)}s`);
    await this.onUpdated();
  }

  /**
   * What the view should hold: a job for each source, in the order they are built
   * @returns {Promise<Array<{key: string, what: string, label: string, make: function(): Promise<Object>}>>}
   */
  async collect(provider) {
    const pace = pacer();
    const jobs = [];
    const versions = new Set(); // url|version: held once
    const systems = new Set(); // the systems the providers (not resources) give
    const natives = [];
    for (const f of new Set(provider.codeSystemFactories.values())) {
      try {
        systems.add(f.system());
        if (typeof f.file === 'string' && f.store) {
          const stat = await fs.promises.stat(f.file);
          jobs.push({ key: `file:${path.basename(f.file)}:${stat.size}:${Math.round(stat.mtimeMs)}`, what: 'Reading', label: path.basename(f.file),
            make: async () => ({ op: 'file', file: f.file }) });
          versions.add(`${f.system()}|${f.version()}`);
        } else {
          natives.push(f);
        }
      } catch (e) {
        this.problem(`A code system provider can't be read: ${e.message}`);
      }
    }
    for (const cs of new Set(provider.codeSystems.values())) {
      const r = cs && cs.jsonObj;
      if (!r || !r.url || systems.has(r.url) || r.supplements || r.content === 'supplement' || r.content === 'not-present'
        || !Array.isArray(r.concept) || !r.concept.length) {
        continue;
      }
      const version = r.version ? String(r.version) : '';
      const id = `${r.url}|${version}`;
      if (versions.has(id)) {
        continue;
      }
      versions.add(id);
      jobs.push({ key: `cs:${hash(JSON.stringify(r))}`, what: 'Indexing', label: id, make: async () => {
        const content = extractVersion(cs);
        content.header.version = version;
        return { op: 'codesystem', content };
      } });
      await pace();
    }
    for (const f of natives) {
      const label = f.system();
      try {
        this.state.detail = label;
        const listed = await this.listed(provider, f, pace);
        const content = listed ? listed.content : null;
        if (content && !versions.has(`${content.header.url}|${content.header.version}`)) {
          versions.add(`${content.header.url}|${content.header.version}`);
          jobs.push({ key: `listed:${listed.digest}`, what: 'Indexing', label: `${content.header.url}|${content.header.version}`,
            make: async () => ({ op: 'codesystem', content }) });
        }
      } catch (e) {
        // (one that can't be listed at all: cs-virtual.js, whose code systems are on other servers)
        this.log.debug(`mappings: view: ${label} can't be listed: ${e.message}`);
      }
    }
    const maps = new Set();
    for (const cmp of provider.conceptMapProviders || []) {
      let list = [];
      try {
        list = await cmp.searchConceptMaps([]);
      } catch (e) {
        this.problem(`A concept map provider can't be read: ${e.message}`);
      }
      for (const cm of list) {
        const r = cm && (cm.jsonObj || cm);
        if (!r || r.resourceType !== 'ConceptMap' || !r.url) {
          continue;
        }
        const id = `${r.url}|${r.version || ''}`;
        if (maps.has(id)) {
          continue;
        }
        maps.add(id);
        const text = JSON.stringify(r);
        jobs.push({ key: `cm:${hash(text)}`, what: 'Indexing', label: id, make: async () => ({ op: 'conceptmap', content: extractMap(readConceptMap(JSON.parse(text), 'R5')) }) });
        await pace();
      }
    }
    return jobs;
  }

  /**
   * What a code system provider can list of its content (indexIterator; or its hierarchy, walked
   * down from the roots), in the shape extractVersion gives: codes, displays, definitions and
   * whether they are inactive
   * @returns {Promise<{content: Object, digest: string}|null>} null: nothing to list; digest: a
   *   hash of what was listed (worked out as it is listed)
   */
  async listed(provider, factory, pace) {
    const p = await factory.build(new OperationContext('en', provider.i18n, null, LIST_TIME_LIMIT), []);
    const concepts = [];
    const edges = [];
    const seen = new Set();
    const digest = crypto.createHash('sha256');
    const add = async (ctx) => {
      const code = await p.code(ctx);
      if (typeof code !== 'string' || !code || code.length > MAX_CODE_LENGTH) {
        return null;
      }
      if (!seen.has(code)) {
        seen.add(code);
        const c = { code, display: (await p.display(ctx)) || null, definition: (await p.definition(ctx)) || null, inactive: !!(await p.isInactive(ctx)),
          deprecated: false, notSelectable: false, status: null, designations: [], properties: [] };
        concepts.push(c);
        digest.update(JSON.stringify([c.code, c.display, c.definition, c.inactive]));
        await pace();
        return code;
      }
      return undefined; // seen already: not walked again
    };
    const all = await p.indexIterator();
    if (all) {
      for (let ctx = await p.nextContext(all); ctx && concepts.length < MAX_LISTED; ctx = await p.nextContext(all)) {
        await add(ctx);
      }
    } else if (p.hasParents()) {
      const walk = async (handle, parent) => {
        for (let ctx = handle && await p.nextContext(handle); ctx && concepts.length < MAX_LISTED; ctx = await p.nextContext(handle)) {
          const code = await add(ctx);
          if (parent && (code || code === undefined)) {
            edges.push([code || await p.code(ctx), parent]);
          }
          if (code) {
            await walk(await p.iterator(ctx), code);
          }
        }
      };
      await walk(await p.iterator(null), null);
    }
    if (!concepts.length) {
      return null;
    }
    const url = factory.system();
    const version = String(factory.version() || '');
    const name = factory.name();
    digest.update(JSON.stringify([url, version, name, edges.length]));
    for (const e of edges) {
      digest.update(e[0]).update('>').update(e[1]).update(';');
    }
    return { digest: digest.digest('hex'), content: {
      header: { url, version, versionAlgorithm: null, name, title: name, status: 'active', releaseDate: null, hierarchyMeaning: edges.length ? 'is-a' : null,
        isA: edges.length > 0, resource: JSON.stringify({ resourceType: 'CodeSystem', url, version, name, status: 'active', content: 'not-present' }) },
      properties: [], concepts, edges
    } };
  }

  async close() {
    this.closed = true;
    if (this.timer) {
      clearTimeout(this.timer);
    }
    if (this.running) {
      await this.running.catch(() => {});
    }
    if (this.worker) {
      await this.ask({ op: 'close' }).catch(() => {});
      await this.worker.terminate();
      this.worker = null;
    }
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }
}

module.exports = { TxView };
