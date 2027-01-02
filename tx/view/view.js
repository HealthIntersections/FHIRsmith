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
 *     list, or what it knows of (HGVS: the codes found valid): codes, displays, properties
 *     (indexProperties()) and what else they are to be found by (indexTerms(): ICD-11's short
 *     codes), and their designations where the provider gives them (indexDesignations(): ICD-11)
 *   - the concept maps those providers give for an index (indexMaps(): NDC's 10-digit to
 *     11-digit package codes)
 *   - each ConceptMap resource the endpoint's concept map providers have
 *   - each value set the endpoint's value set providers have (scanAllValueSets: the version the
 *     server gives for a URL; the first provider to have a URL wins, as it does for a request):
 *     what it is known by and what it depends on (vs-content.js), not its codes
 *
 * Each is known by a key (a file: its name, size and date; a resource: its URL and version, since
 * content doesn't change without a version change, and the package it came from, for the ones
 * that have no version; a provider's codes: the code system's version, and what the provider
 * says besides (indexKey(): HGVS, how many codes it knows), so a provider's codes are
 * only gone through when they are to be built), kept with what was built from it, so a restart only builds what changed and drops what
 * went. The value sets change without the code systems changing (VSAC's, as it is synchronised):
 * when the providers say theirs have (scanSignature), only the value sets are gone through again.
 * The writing is done by another thread (view-worker.js); this one reads the database for
 * the pages.
 *
 * The pages wait for the first update after a start ("indexing terminology content for use"): until then the database
 * may hold what the server no longer has.
 *
 * @module tx/view/view
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Worker } = require('worker_threads');
const { MappingsSqliteDatabase } = require('./db-sqlite');
const { extractVersion, propertyValue, MAX_CODE_LENGTH } = require('./cs-content');
const { readConceptMap, extractMap } = require('./cm-content');
const { extractValueSet } = require('./vs-content');
const { OperationContext } = require('../operation-context');

const WAIT_MS = 2000;
const WATCH_MS = 60000;
// how long this thread works before it lets requests run
const SLICE_MS = 20;
// a provider that never stops listing codes is cut off here
const MAX_LISTED = 5000000;
// the most designations taken for one listed concept (ICD-11's have some dozens at most)
const MAX_DESIGNATIONS = 500;
const MAX_PROBLEMS = 200;
// after an update fails, the next try waits twice as long each time, up to this
const MAX_RETRY_MS = 60 * 60 * 1000;
// a code system's concepts (and its hierarchy's edges) go to the writer's thread this many at a
// time: copying a million in one message holds this thread for as long as it takes
const PART = 5000;
// value sets go to the writer's thread this many at a time (each lot is written together)
const VS_PART = 500;
const VS_PROBLEM = 'Value sets: ';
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

const PATH_ENDS = ' \t\n\r\'"`()<>,;';

/**
 * An error's text as the status page, which anyone can read, may show it: where it names a file
 * by its path (/folder/... or C:\\folder\\...), only the file's name is left. The log has the text as it was.
 * @param {string} text
 * @returns {string}
 */
/** What a code system provider says of how much of the code system it has (complete, unless it says otherwise) */
function contentOf(p) {
  try {
    const mode = p.contentMode();
    return typeof mode === 'string' && mode && mode.length <= 32 ? mode : 'complete';
  } catch (e) {
    return 'complete';
  }
}

function publicText(text) {
  const s = String(text);
  let out = '';
  let i = 0;
  while (i < s.length) {
    const starts = i === 0 || PATH_ENDS.includes(s[i - 1]) || s[i - 1] === '=' || s[i - 1] === ':';
    const drive = s[i + 1] === ':' && (s[i + 2] === '\\' || s[i + 2] === '/') && ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'));
    // (not //: the rest of a URL)
    if (starts && ((s[i] === '/' && s[i + 1] !== '/' && s[i - 1] !== ':') || drive)) {
      let end = i;
      while (end < s.length && !PATH_ENDS.includes(s[end])) {
        end++;
      }
      const run = s.substring(i, end);
      const last = Math.max(run.lastIndexOf('/'), run.lastIndexOf('\\'));
      if (last > 0) {
        out += '\u2026/' + run.substring(last + 1);
        i = end;
        continue;
      }
    }
    out += s[i];
    i++;
  }
  return out;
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
    // why the writer's thread stopped, once it has: nothing more can be asked of it
    this.dead = null;
    // how many updates have failed since one worked
    this.failures = 0;
    this.revision = null;
    // what the value set providers said of their content (valueSetSignature) when the value sets were last gone through
    this.vsSignature = null;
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
        this.dead = e;
        reject(e);
        for (const p of this.pending.values()) {
          p.reject(e);
        }
        this.pending.clear();
        if (!this.closed) {
          this.state.failed = publicText(e.message);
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
    // (a message to a thread that has stopped is never answered)
    if (this.dead || !this.worker) {
      return Promise.reject(this.dead || new Error('The view is closed'));
    }
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ ...message, id });
    });
  }

  /** Ask the writer's thread to build something: a big code system's rows are sent ahead, in parts */
  async send(message, key) {
    const c = message.content;
    if (message.op === 'conceptmap' && c.groups.reduce((n, g) => n + g.elements.length, 0) > PART) {
      for (let gi = 0; gi < c.groups.length; gi++) {
        for (let i = 0; i < c.groups[gi].elements.length; i += PART) {
          await this.ask({ op: 'mappart', group: gi, elements: c.groups[gi].elements.slice(i, i + PART) });
        }
      }
      return this.ask({ op: 'conceptmap', key, parts: true, content: { ...c, groups: c.groups.map(g => ({ ...g, elements: [] })) } });
    }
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
    if (this.dead) {
      // (nothing can be written: the pages go on showing what there is, and the status page says why)
      this.state.failed = publicText(this.dead.message);
      return;
    }
    try {
      const provider = this.provider();
      if (!provider) {
        next = this.waitMs;
      } else if (this.revision === null || provider.codeSystems.revision !== this.revision) {
        await this.update();
      } else if ((await this.valueSetSignature(provider)) !== this.vsSignature) {
        await this.updateValueSets();
      }
      this.failures = 0;
    } catch (e) {
      this.log.error(`mappings: the view could not be updated: ${e.message}`);
      this.state.failed = publicText(e.message);
      // (an update goes through everything the server has before it writes: not every minute, while it fails)
      this.failures++;
      next = this.watchMs ? Math.min(this.watchMs * 2 ** Math.min(this.failures, 10), MAX_RETRY_MS) : this.watchMs;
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

  /** Bring only the value sets up to date: the pages go on showing the rest as it is */
  async updateValueSets() {
    if (!this.running) {
      this.running = (async () => {
        const s = this.state;
        Object.assign(s, { failed: null, detail: '', problems: s.problems.filter(p => !p.startsWith(VS_PROBLEM)), started: new Date(), finished: null, built: 0, dropped: 0 });
        await this.syncValueSets(this.provider());
        if (!this.closed) {
          Object.assign(s, { step: 'Up to date', detail: '', finished: new Date() });
          await this.onUpdated();
        }
      })().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  /** What the value set providers say of their content, together: it changes when theirs may have */
  async valueSetSignature(provider) {
    const parts = [];
    for (const vsp of provider.valueSetProviders || []) {
      parts.push(typeof vsp.scanSignature === 'function' ? await vsp.scanSignature() : '');
    }
    return parts.join('/');
  }

  /**
   * Bring the value sets up to date: each provider's are gone through, the ones that are new or
   * have changed (in what the view holds of them) are written, and the ones no provider has any
   * more are taken out; unless a provider couldn't be read, when nothing is taken out
   */
  async syncValueSets(provider) {
    const s = this.state;
    const signature = await this.valueSetSignature(provider);
    s.step = 'Indexing the value sets';
    s.detail = '';
    const have = new Map((await this.ask({ op: 'valueSetInventory' })).map(r => [r.url, r]));
    const seen = new Set();
    const pace = pacer();
    let batch = [];
    let complete = true;
    const flush = async () => {
      if (batch.length) {
        const rows = batch;
        batch = [];
        await this.ask({ op: 'valueSets', rows });
        s.built += rows.length;
      }
    };
    for (const vsp of provider.valueSetProviders || []) {
      try {
        await vsp.scanAllValueSets(async (vs) => {
          if (this.closed) {
            throw new Error('the server is stopping');
          }
          await pace();
          const row = extractValueSet(vs);
          if (!row || seen.has(row.url)) {
            return;
          }
          seen.add(row.url);
          row.key = hash(JSON.stringify(row));
          const held = have.get(row.url);
          if (!held || held.sync_key !== row.key) {
            batch.push(row);
            s.detail = row.url;
            if (batch.length >= VS_PART) {
              await flush();
            }
          }
        });
        await flush();
      } catch (e) {
        if (this.closed) {
          return;
        }
        batch = [];
        complete = false;
        this.problem(`${VS_PROBLEM}a provider's can't be read: ${e.message}`);
      }
    }
    const gone = complete ? [...have.values()].filter(r => !seen.has(r.url)).map(r => r.vs_id) : [];
    s.detail = '';
    const closure = await this.ask({ op: 'valueSetsFinish', drop: gone });
    if (closure && !closure.complete) {
      this.problem(`${VS_PROBLEM}they include each other too deeply for all of it to be held: the lists of what depends on a code system or a value set are incomplete`);
    }
    s.dropped += gone.length;
    this.vsSignature = signature;
  }

  problem(text) {
    this.log.warn(`mappings: view: ${text}`);
    if (this.state.problems.length < MAX_PROBLEMS) {
      this.state.problems.push(publicText(text));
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
        const message = await job.make();
        // (nothing to build after all: a provider that listed a code when asked, and now none)
        if (message) {
          const r = await this.send(message, job.key);
          for (const f of (r && r.failed) || []) {
            this.problem(`${job.label}: ${f}`);
          }
          s.built++;
        }
      } catch (e) {
        this.problem(`${job.label}: ${e.message}`);
      }
      s.done++;
    }
    // (the value sets failing is no reason for the code systems and maps, which are built, not to be shown)
    try {
      await this.syncValueSets(provider);
    } catch (e) {
      this.problem(`${VS_PROBLEM}${e.message}`);
    }
    if (this.closed) {
      return;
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
    const listedMaps = [];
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
      jobs.push({ key: `cs:${id}|${cs.sourcePackage || ''}`, what: 'Indexing', label: id, make: async () => {
        const content = extractVersion(cs);
        content.header.version = version;
        return { op: 'codesystem', content };
      } });
      await pace();
    }
    for (const f of natives) {
      const label = f.system();
      try {
        const id = `${label}|${String(f.version() || '')}`;
        if (versions.has(id)) {
          continue;
        }
        // whether it lists anything, what says its content has changed, and its maps: asked of
        // the provider without going through its codes
        const p = await f.build(new OperationContext('en', provider.i18n, null, LIST_TIME_LIMIT), []);
        const all = await p.indexIterator();
        const first = all ? await p.nextContext(all) : (p.hasParents() ? await p.nextContext(await p.iterator(null)) : null);
        if (!first) {
          continue;
        }
        versions.add(id);
        const changed = hash(JSON.stringify([id, f.name(), (await p.indexKey()) || '']));
        jobs.push({ key: `listed:${changed}`, what: 'Indexing', label: id, make: async () => {
          const listed = await this.listed(provider, f, pacer());
          return listed ? { op: 'codesystem', content: listed.content } : null;
        } });
        // (the maps the provider gives with it are as it is: they change when it does)
        for (const map of (await p.indexMaps()) || []) {
          listedMaps.push({ key: `listedmap:${changed}:${map.header.url}|${map.header.version}`, what: 'Indexing', label: `${map.header.url}|${map.header.version}`,
            make: async () => ({ op: 'conceptmap', content: await this.wholeMap(map) }) });
        }
      } catch (e) {
        // (one that can't be listed at all: cs-virtual.js, whose code systems are on other servers)
        this.log.debug(`mappings: view: ${label} can't be listed: ${e.message}`);
      }
    }
    const maps = new Set();
    for (const job of listedMaps) {
      maps.add(job.label);
      jobs.push(job);
    }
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
        // (read from a copy, made when it is to be built)
        jobs.push({ key: `cm:${id}|${(cm && cm.sourcePackage) || ''}`, what: 'Indexing', label: id,
          make: async () => ({ op: 'conceptmap', content: extractMap(readConceptMap(JSON.parse(JSON.stringify(r)), 'R5')) }) });
        await pace();
      }
    }
    return jobs;
  }

  /**
   * What a code system provider can list of its content (indexIterator; or its hierarchy, walked
   * down from the roots), in the shape extractVersion gives: codes, displays, definitions,
   * whether they are inactive, their properties, and the other text they are found by (terms)
   * @returns {Promise<{content: Object, digest: string, maps: Object[]}|null>} null: nothing to list;
   *   digest: a hash of what was listed (worked out as it is listed); maps: the concept maps the
   *   provider gives for an index (indexMaps), their elements not yet read
   */
  async listed(provider, factory, pace) {
    const p = await factory.build(new OperationContext('en', provider.i18n, null, LIST_TIME_LIMIT), []);
    const concepts = [];
    const edges = [];
    const seen = new Set();
    const digest = crypto.createHash('sha256');
    const used = new Set(); // the properties the concepts have
    const add = async (ctx) => {
      if (this.closed) {
        throw new Error('the server is stopping');
      }
      const code = await p.code(ctx);
      if (typeof code !== 'string' || !code || code.length > MAX_CODE_LENGTH) {
        return null;
      }
      if (!seen.has(code)) {
        seen.add(code);
        // (a provider that can't describe one of its own codes still has the code: UCUM's
        // [m/s2/Hz^(1/2)], which its parser doesn't read)
        const ask = async (fn) => {
          try {
            return await fn();
          } catch (e) {
            return null;
          }
        };
        const c = { code, display: (await ask(() => p.display(ctx))) || null, definition: (await ask(() => p.definition(ctx))) || null, inactive: !!(await ask(() => p.isInactive(ctx))),
          deprecated: false, notSelectable: false, status: null, designations: [], properties: [], terms: [] };
        for (const property of (await ask(() => p.indexProperties(ctx))) || []) {
          if (property && typeof property.code === 'string' && property.code) {
            const v = propertyValue(property);
            c.properties.push({ code: property.code, ...v });
            used.add(property.code);
            if (property.code === 'notSelectable' && v.value === 'true') {
              c.notSelectable = true;
            }
          }
        }
        c.terms = ((await ask(() => p.indexTerms(ctx))) || []).filter(x => typeof x === 'string' && x && x !== code);
        // (the display is indexed as the display: not again as a designation)
        for (const d of (await ask(() => p.indexDesignations(ctx))) || []) {
          if (d && typeof d.value === 'string' && d.value && d.value !== c.display && c.designations.length < MAX_DESIGNATIONS) {
            const use = d.use || {};
            c.designations.push({ language: typeof d.language === 'string' ? d.language : null, useSystem: use.system || null, useCode: use.code || null,
              useDisplay: use.display || null, value: d.value });
          }
        }
        concepts.push(c);
        digest.update(JSON.stringify([c.code, c.display, c.definition, c.inactive, c.properties, c.terms, c.designations]));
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
    // the properties the provider declares, of those its concepts have; and any it doesn't declare
    let declared = [];
    try {
      declared = p.propertyDefinitions() || [];
    } catch (e) {
      // (none declared)
    }
    const properties = [...used].map((name) => {
      const d = declared.find(x => x && x.code === name) || {};
      return { code: name, uri: d.uri || null, type: d.type || null, description: d.description || null };
    });
    let maps = [];
    try {
      maps = (await p.indexMaps()) || [];
    } catch (e) {
      this.problem(`${url}: its maps can't be listed: ${e.message}`);
    }
    return { digest: digest.digest('hex'), maps, content: {
      header: { url, version, versionAlgorithm: null, name, title: name, status: 'active', releaseDate: null, hierarchyMeaning: edges.length ? 'is-a' : null,
        isA: edges.length > 0, resource: JSON.stringify({ resourceType: 'CodeSystem', url, version, name, status: 'active', content: contentOf(p) }) },
      properties, concepts, edges
    } };
  }

  /** A map whose groups give their elements in batches as they are read (indexMaps), with them all read */
  async wholeMap(map) {
    const pace = pacer();
    const groups = [];
    let elements = 0;
    for (const g of map.groups) {
      const all = [];
      for await (const batch of g.elements) {
        for (const e of batch) {
          all.push(e);
        }
        await pace();
      }
      elements += all.length;
      groups.push({ ...g, elements: all });
    }
    return { ...map, groups, counts: { groups: groups.length, elements, targets: groups.reduce((n, g) => n + g.elements.reduce((t, e) => t + e.targets.length, 0), 0), noMap: 0, merged: 0 } };
  }

  async close() {
    this.closed = true;
    if (this.timer) {
      clearTimeout(this.timer);
    }
    if (this.worker) {
      // an update in hand is not waited for (a terminology file's load takes many minutes): the
      // thread is stopped, and what it was writing, having no sync_key, is taken out at the next start
      if (!this.running && !this.dead) {
        await this.ask({ op: 'close' }).catch(() => {});
      }
      await this.worker.terminate();
      this.worker = null;
    }
    if (this.running) {
      await this.running.catch(() => {});
    }
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }
}

module.exports = { TxView, publicText };
