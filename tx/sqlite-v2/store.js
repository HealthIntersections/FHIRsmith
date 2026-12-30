'use strict';
// One terminology file (tx/importers/sqlite-v2/schema.sql, meta format tx-terminology/1), opened
// read-only: every SQL statement the providers, engine and terminology adapters run. The FHIR-facing
// code (provider.js, snomed.js, cpt.js, icd11.js, engine/) holds none.
//
// What a property is and how to read it comes from the catalog (`property`), never from probing:
//   - its access path: shape (link / literal / both / union / record / identifier, and the three
//     shapes without rows of their own: item-use, mapping, reading), subject_kind, inverse_of and
//     property_member (inverse and union properties), closure_from (explicit ancestor pairs),
//     ordered (a list whose order is part of the answer), role ('language': the relations that
//     rank displays; 'status': the status text), by_target (which links ix_in holds), by_subject
//     (which identifier rows ix_by_subject holds);
//   - how it is reported: fhir_code, also_asked_as, lookup, expansion, the ranks, true_value,
//     presentation, internal;
//   - release facts from code_system and meta (default language, compositional, display contexts,
//     module dependencies, languages).
// The FHIR reading is the rest of the file: item_use (designation kinds), filter (the filters the
// system understands) and the meta keys of meta.js (conceptStatus, order, search, version, ...,
// compatibility). Each has one meaning and a default; a malformed value is an error at open, and so
// is a value this server does not implement.
//
// The stored sets (ix_set) are read in batches through loadSets, with the evaluation's working
// set and counters; text search is text-index.js over the file's word index.

const Database = require('../../library/sql/better-sqlite3');
const { RoaringBitmap32 } = require('roaring-js');
const { readMeta, writtenBy, orderOf } = require('./meta');
const { validateCatalogRows, validateUsesTable, validateFiltersTable, validateStatusAndCompat } = require('./schema-contract');
const { setCache } = require('./set-cache');
const { settings } = require('./settings');

const FORMAT = 'tx-terminology/1';
const USER_VERSION = 1;

const KIND = Object.freeze({ all: 1, active: 2, leaf: 3, descendants: 4, prop: 5, hasProp: 6, refset: 7 });

let ownerSeq = 0;
// the stores that are open (not the ones over a connection of the caller's that say they are
// unregistered: a supplement's layer), for the caches page - see storesOpen
const openStores = new Set();

const EMPTY = Object.freeze(new RoaringBitmap32());

function primaryLang(l) { return String(l || 'en').toLowerCase().split('-')[0]; }

/**
 * Count one statement in a trace's counters (stats is the tracer's; callers check it is set).
 * With a trace, the tracer also records what the statement read: database, table, index and
 * statement shape (trace.js).
 */
function count(stats, store, st, rows) {
  stats.statements++;
  stats.rows += rows;
  if (stats.read) stats.read(store, st, rows);
}

/**
 * A read-only connection to a file that is never written in place (rollback journal: terminology,
 * package and supplement files are built aside and renamed into place): hold the shared lock for
 * the life of the connection (locking_mode EXCLUSIVE, which for a reader is a SHARED lock never
 * released) instead of taking and dropping it, and re-checking for a journal, around every
 * statement: 7 system calls (4 fcntl, 2 stat, 1 fstat) per statement otherwise. Other readers are
 * not affected; a writer would be blocked, and there is none. A WAL file (VSAC's content file,
 * which its sync writes in place) keeps normal locking.
 */
function holdReadLock(db) {
  if (String(db.pragma('journal_mode', { simple: true })).toLowerCase() !== 'wal') db.pragma('locking_mode = EXCLUSIVE');
}

/**
 * A source id (item.external_id) as the file stores it: a canonical decimal integer as an INTEGER (bound as
 * BigInt: better-sqlite3 binds a JS number as REAL), anything else as text
 */
function idValue(v) {
  const s = String(v);
  return /^(0|[1-9][0-9]{0,18})$/.test(s) && BigInt(s) <= 9223372036854775807n ? BigInt(s) : s;
}

/** the evaluation working-set key of a stored set; vk: the value kind where a property has two */
function setKey(kind, pid, value, vk = 0) {
  return kind + ':' + pid + ':' + (vk ? vk + ':' : '') + (typeof value === 'string' ? 's' + value : value);
}


const NODE_SHAPES = new Set(['link', 'union']);
const FILTER_SHAPES = new Set(['link', 'literal', 'both', 'union']);
const VK = { none: 0, node: 1, literal: 2 };
// items that are designations: terms, and definitions that carry a use (SNOMED CT text definitions;
// an ICD-11 definition has none) -- in the SQL below as (kind = 0 OR use_id IS NOT NULL)

const json = (a) => JSON.stringify(Array.from(a));

/**
 * The file's format, checked before anything else is read: a terminology file of this format, or
 * an error that says what the file is and what to do (an operator re-imports older files).
 */
function checkFormat(db, file, opts = {}) {
  const name = typeof file === 'string' ? file : 'the file';
  const uv = db.pragma('user_version', { simple: true });
  const has = (t) => !!db.prepare("SELECT 1 FROM main.sqlite_master WHERE type = 'table' AND name = ?").get(t);
  const f = uv === USER_VERSION && has('meta') ? db.prepare("SELECT value FROM main.meta WHERE key = 'format'").pluck().get() : null;
  if (f === FORMAT) {
    // meta complete is the last write of the step that finishes a file (README.md "Identification")
    if (opts.complete !== false && db.prepare("SELECT value FROM main.meta WHERE key = 'complete'").pluck().get() !== 'true') {
      throw new Error(`${name} is an incomplete terminology file (meta complete is missing: its import or index build did not finish): `
        + 're-import it with tx-import');
    }
    return;
  }
  if (uv === 5 || (has('cs_config') && has('concept_set'))) {
    throw new Error(`${name} was built by an earlier version of the sqlite-v2 importers (the v5 schema), which this server no longer reads: `
      + 're-import it from the release with tx-import (snomed-v2, loinc-v2 or rxnorm-v2)');
  }
  const other = has('meta') ? db.prepare("SELECT value FROM main.meta WHERE key = 'format'").pluck().get() : null;
  if (typeof other === 'string' && other.startsWith('tx-terminology/')) {
    throw new Error(`${name} is a terminology file in format ${other}; this server reads ${FORMAT}: re-import it with tx-import`);
  }
  // (notV2File: Library.loadSqliteV2 and the config check say what it may be instead)
  throw Object.assign(new Error(`${name} is not a sqlite-v2 terminology file (no meta format ${FORMAT})`), { notV2File: true });
}


/**
 * Drive a generator (yield = a pause point) outside any request: with a turn for the event loop at
 * each yield, and no request's time limits (store.historyIndexG)
 */
async function runInBackground(g) {
  let r = g.next();
  while (!r.done) {
    await new Promise((resolve) => setImmediate(resolve));
    r = g.next();
  }
  return r.value;
}

/** the same, straight through (for a synchronous caller) */
function runInBackgroundSync(g) {
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

class Store {
  /**
   * @param {string} file path, or ':memory:' style handle for a layer
   * @param {object} [opts] { db: an already open better-sqlite3 handle, stmts: a statement map
   *   shared by stores of one file, unregistered }
   */

  constructor(file, opts = {}) {
    this.file = file;
    this.db = opts.db || new Database(file, { readonly: true, fileMustExist: true });
    if (!opts.db) {
      this.db.pragma('query_only = 1');
      // a small SQLite page cache per connection; reads go through mmap and the OS page cache
      const { settings } = require('./settings');
      this.db.pragma(`cache_size = -${settings.sqliteCacheKB}`);
      this.db.pragma(`mmap_size = ${settings.mmapMB * 1048576}`);
      holdReadLock(this.db);
    }
    this._stmts = opts.stmts || new Map();
    this.uid = ++ownerSeq;
    try {
      // a store over a connection the caller opened (a builder's, a supplement layer) reads a file
      // that is still being written: not yet complete
      checkFormat(this.db, file, { complete: !opts.db });
      this._loadMeta(!opts.db);
    } catch (e) {
      if (!opts.db) this.db.close();
      throw e;
    }
    // (for the caches page: what the files' stores keep in memory - see storesOpen)
    if (!opts.unregistered) openStores.add(this);
  }

  close() {
    openStores.delete(this);
    setCache.dropStore(this.uid);
    // (main's ECL results kept for the file; required here, as sct-main-ecl.js requires this module)
    if (this._mainEcl) require('./sct-main-ecl').keptResults.dropStore(this);
    try { this.db.close(); } catch (e) { /* already closed */ }
  }

  /**
   * Run a whole-table read (load-time data) through SQLite's page cache instead of the mmap
   * window, so it does not leave hundreds of MiB of the file mapped into the process.
   */
  withoutMmap(fn) {
    const before = this.db.pragma('mmap_size', { simple: true });
    this.db.pragma('mmap_size = 0');
    try {
      return fn();
    } finally {
      this.db.pragma(`mmap_size = ${before}`);
    }
  }

  stmt(sql) {
    let s = this._stmts.get(sql);
    if (!s) {
      s = this.db.prepare(sql);
      this._stmts.set(sql, s);
    }
    return s;
  }

  // ---- sets -------------------------------------------------------------------------------

  /**
   * Load sets for many keys of one (kind, property): one statement whatever the number of keys
   * (the format's _readSets). Missing rows are empty sets. Returns Map(value -> bitmap). `local` is
   * the caller's working set for one evaluation (each set read once per evaluation); the sets read
   * are kept between requests too, in the process's set cache (set-cache.js: frozen, so a caller
   * mustn't change one, any more than one from `local`).
   * @param {object} [stats] counters to add to (statements, rows, bytes, loaded, us)
   * @param {Map} [local] key -> bitmap already read in this evaluation
   * @param {number} [vk] the value kind (1 node, 2 literal) for a property that has both
   */
  loadSets(kind, pid, values, stats, local, vk = 0) {
    const out = new Map();
    const miss = [];
    for (const v of values) {
      const k = setKey(kind, pid, v, vk);
      let b = local && local.get(k);
      if (!b) {
        b = setCache.get(this.uid + ':' + k);
        if (b && local) local.set(k, b);
      }
      if (b) out.set(v, b);
      else miss.push(v);
    }
    if (miss.length) {
      const t0 = stats ? process.hrtime.bigint() : 0n;
      const { q, rows } = this._readSets(kind, pid, miss, vk);
      let bytes = 0;
      const named = stats && stats.sets ? [] : null;
      for (const r of rows) {
        const len = r.data ? r.data.length : 0;
        const read = r.bm || RoaringBitmap32.deserialize(r.data, 'portable');
        const b = setCache.put(this.uid + ':' + setKey(kind, pid, r.value, vk), read, len || read.getSerializationSizeInBytes('portable'));
        bytes += len;
        out.set(r.value, b);
        if (local) local.set(setKey(kind, pid, r.value, vk), b);
        if (named) named.push({ value: r.value, card: b.size, bytes: len });
      }
      for (const v of miss) {
        if (!out.has(v)) {
          setCache.put(this.uid + ':' + setKey(kind, pid, v, vk), EMPTY, 16);
          out.set(v, EMPTY);
          if (local) local.set(setKey(kind, pid, v, vk), EMPTY);
        }
      }
      if (stats) {
        if (q) count(stats, this, q, rows.length);
        if (named) stats.sets(this, kind, pid, named);
        stats.setsLoaded += rows.length;
        stats.setBytes += bytes;
        stats.setLoadUs += Number(process.hrtime.bigint() - t0) / 1000;
      }
    }
    return out;
  }

  /**
   * A historical association refset ({{ + HISTORY }}) as an index: target concept -> the
   * (inactive) concepts associated with it. Built once per file, in ranges of concepts with a pause
   * between (a generator: yield at each), and kept: an evaluation read the whole refset, turned its
   * targets into codes and back again, and built a Map, every time (tx.fhir.org, 2026-12: 2.4-6.3 s
   * on the US and UK editions). The index is a bitmap of the targets, and for each target in order
   * the range of its sources: typed arrays, outside the JS heap. Concept-valued association
   * reference sets only (as cs-snomed.js _historyIndex: concept subjects with a concept target);
   * description-level ones such as 900000000000531004 |REFERS TO| give an empty index.
   *
   * The build is the process's, not a request's: one build of each index, which every request that
   * needs it waits for (it yields the build's promise: evaluate.js runAsync waits for it with the
   * request's opContext.waitFor, which doesn't charge the wait to the request's time or ECL budget).
   * A build charged to the request that started it could be stopped part way by its time limits, and
   * thrown away, again and again: on a slow machine, {{ + HISTORY }} would never work. Driven
   * synchronously (runSync), the index is built there and then.
   * @returns {{targets: RoaringBitmap32, keys: Uint32Array, starts: Uint32Array, sources: Uint32Array}}
   */
  * historyIndexG(refsetId) {
    if (!this._historyIndexes) this._historyIndexes = new Map();
    const kept = this._historyIndexes.get(refsetId);
    if (kept) return kept;
    if (!this._historyBuilds) this._historyBuilds = new Map();
    let build = this._historyBuilds.get(refsetId);
    if (!build) {
      build = runInBackground(this._historyIndexBuildG(refsetId)).then((index) => {
        if (!this._historyIndexes) this._historyIndexes = new Map();
        this._historyIndexes.set(refsetId, index);
        return index;
      }).finally(() => {
        if (this._historyBuilds) this._historyBuilds.delete(refsetId);
      });
      // (a failure goes to those who wait for it)
      build.catch(() => {});
      this._historyBuilds.set(refsetId, build);
    }
    yield build;
    const built = this._historyIndexes && this._historyIndexes.get(refsetId);
    if (built) return built;
    // driven synchronously: built here
    const index = runInBackgroundSync(this._historyIndexBuildG(refsetId));
    this._historyIndexes.set(refsetId, index);
    return index;
  }

  /**
   * The history indexes kept for this file (historyIndexG), for the caches page
   * @returns {{count: number, bytes: number}} how many, and about what they hold
   */
  historyIndexStats() {
    let bytes = 0;
    for (const ix of (this._historyIndexes || new Map()).values()) {
      bytes += ix.keys.byteLength + ix.starts.byteLength + ix.sources.byteLength + ix.targets.getSerializationSizeInBytes('portable');
    }
    return { count: this._historyIndexes ? this._historyIndexes.size : 0, bytes };
  }

  /**
   * Forget the history indexes: each is built again when {{ + HISTORY }} next needs it (a build
   * in progress carries on, and is kept). An expression being evaluated keeps the one it has
   * @returns {number} about the bytes released
   */
  dropHistoryIndexes() {
    const { bytes } = this.historyIndexStats();
    if (this._historyIndexes) this._historyIndexes.clear();
    return bytes;
  }

  /** historyIndexG's build: the index, in ranges of concepts with a yield (a pause point) between */
  * _historyIndexBuildG(refsetId) {
    const byTarget = new Map();
    const unresolved = []; // [code, source]: a target that isn't a node (as refsetMemberRows gives it)
    const add = (t, s) => {
      let list = byTarget.get(t);
      if (!list) byTarget.set(t, list = []);
      list.push(s);
    };
    const def = this.refsetDef(refsetId);
    // the concepts a piece covers: as a member filter's (settings.memberRangeChunk). At 50,000, the
    // inactive concepts of SAME AS (they cluster) came in one piece: 517 ms on the International
    // edition, held by two tx.fhir.org processes at once for 1 s (2026-12)
    const STEP = settings.memberRangeChunk;
    for (let lo = this.lo; def && def.types[0] === 'c' && lo <= this.hi; lo += STEP) {
      const rows = this.refsetMemberRows(refsetId, null, { raw: true, conceptsOnly: true, concepts: [lo, lo + STEP - 1] });
      for (const r of rows) {
        const t = r.f[0];
        if (typeof t === 'number') {
          if (t <= this.hi) add(t, r.concept_id);
        } else if (t) unresolved.push([String(t), r.concept_id]);
      }
      yield;
    }
    if (unresolved.length) {
      yield;
      const ids = this.resolveCodes(unresolved.map(([c]) => c));
      for (const [c, s] of unresolved) {
        const t = ids.get(c);
        if (t != null && t <= this.hi) add(t, s);
      }
    }
    yield;
    const keys = Uint32Array.from([...byTarget.keys()].sort((a, b) => a - b));
    yield;
    const starts = new Uint32Array(keys.length + 1);
    let n = 0;
    for (const list of byTarget.values()) n += list.length;
    const sources = new Uint32Array(n);
    let at = 0;
    for (let i = 0; i < keys.length; i++) {
      starts[i] = at;
      for (const s of byTarget.get(keys[i])) sources[at++] = s;
    }
    starts[keys.length] = at;
    const targets = new RoaringBitmap32(keys);
    targets.freeze();
    return { targets, keys, starts, sources };
  }

  getSet(kind, pid, value, stats, local, vk = 0) {
    return this.loadSets(kind, pid, [value], stats, local, vk).get(value);
  }

  all(stats, local) { return this.getSet(KIND.all, 0, 0, stats, local); }
  active(stats, local) { return this.getSet(KIND.active, 0, 0, stats, local); }
  leaf(stats, local) { return this.getSet(KIND.leaf, 0, 0, stats, local); }

  /** concepts with at least one active hierarchy parent link (ECL < * and <! *) */
  hierarchyHasParent(stats, local) {
    return this.hierarchy ? this.getSet(KIND.hasProp, this.hierarchy.id, 0, stats, local) : EMPTY;
  }

  /** active concepts with at least one active hierarchy child (ECL > * and >! *) */
  hierarchyHasChild(stats, local) {
    if (!this.hierarchy) return EMPTY;
    return RoaringBitmap32.andNot(this.active(stats, local), this.leaf(stats, local));
  }

  // ---- codes ------------------------------------------------------------------------------

  idOf(code, stats) {
    return this.resolveCodes([code], stats).get(code);
  }

  /** ancestors by walking the hierarchy's direct links upward (the format may know them directly) */
  _walkUp(id, stats) {
    const seen = new Set();
    let frontier = [id];
    const pids = new Set([this.hierarchy ? this.hierarchy.id : -1]);
    while (frontier.length) {
      const next = [];
      for (const r of this.linksFrom(frontier, pids, true, stats)) if (!seen.has(r.t)) { seen.add(r.t); next.push(r.t); }
      frontier = next;
    }
    return seen;
  }

  /**
   * Map a set of another file's ids (same system, other release) to this file's ids by code:
   * the members' codes there, then one batched lookup here. Per request (nothing is kept): the
   * cost follows the size of the set, not of the files. Chunks of 20,000 ids, codes only.
   */
  translateFrom(other, bm, stats) {
    const out = new RoaringBitmap32();
    for (let i = 0; i < bm.size; i += 20000) {
      const chunk = bm.rangeUint32Array(i, 20000);
      const codes = other.codesOf(Array.from(chunk), stats);
      for (const id of this.resolveCodes(codes, stats).values()) if (id != null) out.add(id);
    }
    return out;
  }

  // ---- text -------------------------------------------------------------------------------

  /**
   * Text filter ($expand filter): the concepts a text filter matches (text-index.js search, with
   * the parameters of meta search). `lang` (a primary language subtag) is the one language a text
   * filter searches (the provider chooses it).
   */
  searchText(text, stats, lang = null) {
    const g = this.searchTextG(text, stats, lang);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }

  /**
   * searchText as an evaluation step (engine/evaluate.js): a generator with a bare yield at its
   * pause points, so a broad filter's ranking does not hold the event loop
   */
  * searchTextG(text, stats, lang = null) {
    const t = String(text == null ? '' : text);
    if (!t.trim()) return null;
    const ti = require('./text-index');
    return (yield* ti.searchG(this, t, lang || primaryLang(this.defaultLanguage), stats)).bm;
  }


  // ---- metadata and catalog -----------------------------------------------------------------

  _loadMeta(checkIds = true) {
    const db = this.db;
    const cs = db.prepare('SELECT * FROM main.code_system WHERE served = 1').get();
    if (!cs) throw new Error(`${this.file}: no served code_system row (not a terminology file?)`);
    this.meta = new Map(db.prepare("SELECT key, value FROM main.meta WHERE key NOT LIKE 'provenance.%'").raw().all());
    this.format = this.meta.get('format');
    // the meta keys (meta.js): a file of an earlier revision, a malformed value, an unknown feature: refused
    const m = readMeta(this.meta, this.file, { writtenBy: writtenBy(db) });
    this.requires = m.requires;
    this.csId = cs.cs_id;
    this.cs = { id: cs.cs_id, uri: cs.uri, version: cs.version, name: cs.name, title: cs.title, description: cs.description, resource: cs.resource ?? null,
      release_date: cs.release_date, content: cs.content, edition: this.meta.get('edition') ?? null,
      concept_count: cs.concept_count, active_count: cs.active_count, case_sensitive: cs.case_sensitive, hierarchy_meaning: cs.hierarchy_meaning };
    this.system = cs.uri;
    this.version = cs.version;
    this.conceptCount = cs.concept_count;
    this.activeCount = cs.active_count;
    this.lo = 1;
    this.hi = cs.concept_count;
    // the id ranges every read relies on (an id <= concept_count is a concept, above it an item):
    // concept ids 1..N and item ids above N; three probes of the rowid b-trees (min and max apart:
    // SQLite reads one end of the b-tree for a lone min() or max())
    // (not for a store over a connection a caller holds: a supplement layer, a file mid-build)
    if (checkIds) this._checkIdRanges(cs.concept_count);
    // the FHIR reading (README.md "Meta keys"), every key with its default
    this.compat = m.compatibility;
    this.conceptStatus = m.get('conceptStatus');
    this.expansionLimits = m.get('expansionLimits');
    this.order = m.get('order');
    this.search = m.get('search');
    this.versionRule = m.get('version');
    this.implicitValueSets = m.get('implicitValueSets');
    this.implicitMapsSpec = m.get('implicitMaps');
    this.grammar = m.get('grammar');
    this.codeLink = m.get('codeLink');
    // (compatibility.expansionKeepsRepeatedDesignations: the server's expansion code lists every
    // designation a provider gives, repeats included, so a file that sets it is served as it says)
    // compatibility.lookupListsCopyright: the notice $lookup lists (code_system.resource.copyright)
    this.copyright = null;
    if (this.compat.lookupListsCopyright) {
      let r = null;
      try { r = cs.resource ? JSON.parse(cs.resource) : null; } catch (e) { r = null; }
      if (!r || typeof r.copyright !== 'string' || !r.copyright) throw new Error(`${this.file}: compatibility.lookupListsCopyright without code_system.resource.copyright`);
      this.copyright = r.copyright;
    }
    // a compositional system's expansions are never closed (post-coordinated expressions are codes)
    this.notClosed = cs.compositional === 1;
    this.defaultLanguage = cs.default_language || null;
    this.caseSensitive = cs.case_sensitive !== 0;
    const metaJson = (k, d) => (this.meta.has(k) ? JSON.parse(this.meta.get(k)) : d);
    const dc = metaJson('displayContexts', null);
    this.displayRefsets = dc && dc.relations ? dc.relations.map(String) : null;
    this.moduleDependencies = metaJson('moduleDependencies', []);
    this._loadCatalog();
    this._loadUses();
    this._loadFilters();
    this._loadStatus();
    this._loadImplicitMapProperties();
    this._checkReading();
    this.hasFts = true;
    this.hasAcceptability = this.langRelations.size > 0;
    // a concept shows a definition (the kind 1 item with preferred = 1): one probe of a partial index
    this.hasDefinitions = !!db.prepare('SELECT 1 FROM main.item WHERE kind = 1 AND preferred = 1 LIMIT 1').get();
    // identifiers accepted as codes (ICD-11 short codes, NDC 11-digit forms): one probe at open
    this.hasCodeIdentifiers = !!db.prepare('SELECT 1 FROM main.identifier WHERE resolves > 0 LIMIT 1').get();
    // reverse mapping index on mapping(system, code): present in files built with schema.sql's
    // mapping_system_code index; older files lack it and fall back to the lazy in-memory _mappingIndex
    this.hasMappingSystemCodeIndex = this._hasMappingSystemCodeIndex();
    // children in source order: the hierarchy's links by target (ix_in, in seq order)
    this.hasLinkOrder = !!(this.hierarchy && this.hierarchy.byTarget);
  }

  /**
   * Check once at open whether main.mapping has a non-partial index whose leading columns are
   * (system, code). Files with that index probe SQLite directly and never build _mappingIndex.
   */
  _hasMappingSystemCodeIndex() {
    const indexes = this.db.prepare("PRAGMA main.index_list('mapping')").all();
    for (const idx of indexes) {
      if (idx.partial) continue;
      const escaped = String(idx.name).replace(/"/g, '""');
      const cols = this.db.prepare(`PRAGMA main.index_info("${escaped}")`).all();
      if (cols.length >= 2 && cols[0].name === 'system' && cols[1].name === 'code') {
        return true;
      }
    }
    return false;
  }

  /** an order member of meta order with its default (meta.js ORDER_WORDS) */
  orderWords(member) { return orderOf(this.order, member); }

  _fail(msg) { throw new Error(`${this.file}: ${msg}`); }

  /**
   * item_use: the kinds of designation (README.md "item_use"): role fsn / synonym / display, a use
   * whose items are the values of an item-use property (as_property), the uses that give a display
   * in a requested language (language_display_rank)
   */
  _loadUses() {
    const { uses, asProperty } = validateUsesTable(this.db, this.catalog, (m) => this._fail(m));
    this.uses = new Map();
    for (const use of uses) this.uses.set(use.id, use);
    for (const [code, use] of asProperty) this.catalog.get(code).use = use;
    // item_use.role by the use's coding (a designation reports its use as a coding)
    this.useRoles = new Map();
    for (const u of this.uses.values()) if (u.role) this.useRoles.set(`${u.system || ''}|${u.code}`, u.role);
    // the uses whose items are not designations (as_property)
    this.propertyUseIds = [...this.uses.values()].filter((u) => u.asProperty != null).map((u) => u.id);
    // the uses that give the display in a requested language, in their order
    this.languageDisplayUses = [...this.uses.values()].filter((u) => u.languageDisplayRank != null)
      .sort((a, b) => a.languageDisplayRank - b.languageDisplayRank || a.id - b.id);
  }

  /** the filter table (README.md "filter"): every filter the system understands, checked at open */
  _loadFilters() {
    this.filters = validateFiltersTable(this.db, this.catalog, this.grammar, (m) => this._fail(m));
  }

  /**
   * The filter rows that understand a filter's name and operator (README.md "filter"), each with the
   * capture of a code_pattern row: [{row, capture}], empty when none does. Several rows only when they
   * are told apart by value_prefix: each value is read by the row whose prefix it has
   */
  filterRows(name, op) {
    // `of` offers VCL `of` and set-valued `in` on a row; a filter with the operator `of` is no row's
    if (op === 'of') return [];
    const n = String(name);
    const named = (f) => f.code === n || (f.anyCase && f.code.toLowerCase() === n.toLowerCase());
    for (const f of this.filters) {
      if (!f.operators.includes(op)) continue;
      if (f.code != null) {
        if (named(f)) return this.filters.filter((g) => g.code === f.code && g.operators.includes(op)).map((g) => ({ row: g, capture: null }));
      } else {
        const m = f.pattern.exec(n);
        if (m) return [{ row: f, capture: m[1] ?? null }];
      }
    }
    return [];
  }

  /**
   * implicitMaps.within and .through name mapping-shape catalog rows: their ids, by property code
   * (implicitMapProperties)
   */
  _loadImplicitMapProperties() {
    const im = this.implicitMapsSpec || {};
    this.implicitMapProperties = new Map();
    for (const e of [...(im.within || []), ...(im.through ? [im.through] : [])]) {
      const d = this.catalog.get(e.property);
      if (!d || d.shape !== 'mapping') this._fail(`implicitMaps names ${e.property}, which is not a mapping property of the file`);
      this.implicitMapProperties.set(e.property, d.id);
    }
  }

  /**
   * conceptStatus (README.md "conceptStatus"): for each entry, the property and the meanings of each
   * value, without the readings compatibility.statusReadingsIgnored removes
   */
  _loadStatus() {
    validateStatusAndCompat(this.catalog, this.conceptStatus, this.compat, (m) => this._fail(m));
    const ignored = new Map(this.compat.statusReadingsIgnored.map((e) => [e.property, e.values]));
    this.statusReadings = [];
    for (const e of this.conceptStatus) {
      const d = this.catalog.get(e.property);
      const ign = ignored.get(e.property) || {};
      const values = new Map();
      for (const [v, ms] of Object.entries(e.values)) {
        const left = ms.filter((x) => !(ign[v] || []).includes(x));
        if (left.length) values.set(v, new Set(left));
      }
      this.statusReadings.push({ property: d, values });
    }
    this._statusSets = new Map();
  }

  /** the values (per property) that give a concept the meaning: [{property, values: [...]}] */
  readingValues(meaning) {
    const out = [];
    for (const r of this.statusReadings) {
      const vs = [...r.values].filter(([, ms]) => ms.has(meaning)).map(([v]) => v);
      if (vs.length) out.push({ property: r.property, values: vs });
    }
    return out;
  }

  /**
   * The concepts with a reading (README.md "Concept status": deprecated, notSelectable, unlisted),
   * as the union of the property's stored sets of the values with that meaning; deprecated only
   * for active concepts. null: no value has that meaning in this file
   */
  statusSet(meaning, stats) {
    if (this._statusSets.has(meaning)) return this._statusSets.get(meaning);
    const parts = [];
    for (const { property, values } of this.readingValues(meaning)) {
      for (const b of this.loadSets(KIND.prop, property.id, values, stats).values()) if (b.size) parts.push(b);
    }
    let bm = this.readingValues(meaning).length ? RoaringBitmap32.orMany(parts) : null;
    if (bm && meaning === 'deprecated') bm = RoaringBitmap32.and(bm, this.active(stats));
    this._statusSets.set(meaning, bm);
    return bm;
  }

  /** the readings of one concept (README.md "Concept status"), from its status literals: a Set */
  readingsOf(id, stats) {
    const out = new Set();
    if (!this.statusReadings.length) return out;
    const lits = this.literalsOf([id], false, stats);
    for (const { property, values } of this.statusReadings) {
      for (const r of lits) {
        if (r.p !== property.id) continue;
        for (const x of values.get(String(r.v)) || []) out.add(x);
      }
    }
    return out;
  }

  /**
   * Server capability checks on the reading at open (the schema contract checks already ran in
   * _loadCatalog / _loadUses / _loadFilters / _loadStatus)
   */
  _checkReading() {
    // the output parameter $validate-code reports the alias under: the server's one such parameter
    for (const d of this.aliasSchemes) {
      if (d.aliasParameter != null && d.aliasParameter !== 'classificationCode') {
        this._fail(`property ${d.code} has alias_parameter ${d.aliasParameter}; this server reports an alias as the parameter classificationCode only`);
      }
    }
    this.aliasParameterScheme = this.aliasSchemes.find((d) => d.aliasParameter != null) || null;
    this.aliasExtensionScheme = this.aliasSchemes.find((d) => d.aliasExtension != null) || null;
  }

  /**
   * The identifiers of a scheme that are codes in their own right (resolves = 2), as
   * [[concept id, value]] in concept id, then value order; within the listed concepts (subject <= hi)
   */
  codeIdentifiersOf(d, stats) {
    const q = this.stmt('SELECT subject_id, value FROM main.identifier WHERE property_id = ? AND resolves = 2 AND subject_id <= ? ORDER BY subject_id, value').raw();
    const rows = q.all(d.id, this.hi).map(([s, v]) => [s, String(v)]);
    if (stats) count(stats, this, q, rows.length);
    return rows;
  }

  /** a concept's identifiers of a scheme that resolve as an alias (resolves = 1), in value order */
  aliasValuesOf(d, id) {
    return this.stmt('SELECT value FROM main.identifier WHERE property_id = ? AND subject_id = ? AND resolves = 1 ORDER BY value').pluck().all(d.id, id).map(String);
  }

  _checkIdRanges(n) {
    const one = (sql) => this.db.prepare(sql).pluck().get();
    const lo = one('SELECT min(id) FROM main.concept'), hi = one('SELECT max(id) FROM main.concept');
    if (n > 0 ? (lo !== 1 || hi !== n) : lo != null) throw new Error(`${this.file}: concept ids are not 1..${n} (concept_count): min ${lo}, max ${hi}; the file is damaged`);
    const ilo = one('SELECT min(id) FROM main.item');
    if (ilo != null && ilo <= n) throw new Error(`${this.file}: item id ${ilo} is not above every concept id (1..${n}); the file is damaged`);
  }

  _loadCatalog() {
    const { parsed, membersOf, aliasSchemes } = validateCatalogRows(this.db, this.csId, (m) => this._fail(m));
    this.catalog = new Map();   // code -> def (every catalog row)
    this.propsById = new Map(); // id -> def
    const aliasSet = new Set(aliasSchemes.map((e) => e.id));
    this.aliasSchemes = [];
    for (const e of parsed) {
      const r = e.raw;
      const def = {
        id: r.id, code: r.code, uri: r.uri, display: r.display, type: e.type, shape: r.shape,
        // the value kind: node-valued (link, union) or literal; a 'both' property is read as literal
        // unless a filter value names a node (compile.js)
        kind: NODE_SHAPES.has(r.shape) ? 'concept' : r.shape === 'record' || r.shape === 'identifier' ? r.shape : 'literal',
        subjectKind: r.subject_kind, conceptId: r.concept_id,
        isHierarchy: !!r.subsumption, closureFrom: r.closure_from, refinable: !!r.refinable,
        wildcard: !!r.wildcard, byTarget: !!r.by_target, bySubject: !!r.by_subject, ordered: !!r.ordered, role: r.role,
        attribute: !!r.refinable, // (the SNOMED CT adapters' "attribute": a row ECL refines by)
        fields: e.fields, inverseOfId: r.inverse_of, members: null, reverses: null,
        // how it is reported (README.md "property"): under fhir_code (else code), also asked for by
        // also_asked_as; lookup / expansion; ranks; a boolean where true_value is set
        fhirCode: r.fhir_code ?? null, alsoAskedAs: e.alsoAskedAs, trueValue: r.true_value ?? null,
        lookup: r.lookup, expansion: r.expansion, lookupRank: r.lookup_rank ?? null, expansionRank: r.expansion_rank ?? null,
        internal: e.internal, valueSystem: r.value_system ?? null, presentation: e.presentation,
        aliasLiterals: e.aliasLiterals, aliasParameter: e.aliasParameter, aliasExtension: e.aliasExtension,
      };
      def.name = def.fhirCode || def.code;
      this.catalog.set(def.code, def);
      this.propsById.set(def.id, def);
      if (aliasSet.has(def.id)) this.aliasSchemes.push(def);
    }
    for (const [a, children] of membersOf) {
      const p = this.propsById.get(a);
      if (!p) continue;
      for (const c of children) {
        const m = this.propsById.get(c);
        if (m) (p.members || (p.members = [])).push(m);
      }
    }
    const stored = (d) => (d.members ? d.members.flatMap(stored) : [d]);
    for (const d of this.catalog.values()) {
      if (d.inverseOfId != null) d.reverses = stored(this.propsById.get(d.inverseOfId));
      // a union of identifier rows is read as they are, by value (RxNorm AUI:<name>); a union
      // with no members has no statements
      if (d.shape === 'union') {
        const all = d.members ? stored(d) : [];
        if (all.length && all.every((m) => m.shape === 'identifier')) d.kind = 'identifier';
      }
    }
    const closureSources = new Set([...this.catalog.values()].map((d) => d.closureFrom).filter((x) => x != null));
    // the statement-valued properties by code (ECL attributes and supplement-layer filters read
    // them): link, literal, both and union rows; not the inverse rows, nor a closure source (its
    // pairs are the descendants sets)
    this.props = new Map();
    for (const d of this.catalog.values()) {
      if (!FILTER_SHAPES.has(d.shape) || d.kind === 'identifier' || d.reverses || closureSources.has(d.id)) continue;
      this.props.set(d.code, d);
    }
    this.hierarchy = [...this.catalog.values()].find((d) => d.isHierarchy) || null;
    this.closure = this.hierarchy && this.hierarchy.closureFrom != null ? this.hierarchy.closureFrom : null;
    // link properties linksFrom reads when none is named: not a closure source (its pairs are the
    // descendants sets)
    this.hiddenLinks = [...closureSources];
    // the reference sets: record relations by their concept; the language ones rank displays
    this.relations = new Map();
    this.langRelations = new Map(); // relation id -> refset concept id
    for (const d of this.catalog.values()) {
      if (d.shape !== 'record') continue;
      if (d.conceptId != null) this.relations.set(d.conceptId, d);
      if (d.role === 'language') this.langRelations.set(d.id, d.conceptId);
    }
    this.langRelIds = json(this.langRelations.keys());
    // identifier schemes by their concept
    this.schemes = new Map();
    for (const d of this.catalog.values()) if (d.shape === 'identifier' && d.conceptId != null) this.schemes.set(d.conceptId, d);
    // the literal that holds the concept's status text (role 'status')
    this.statusProp = [...this.catalog.values()].find((d) => d.role === 'status') || null;
    // an ordered list property (LOINC Answer): a list's members are its targets in seq order
    this.listProp = [...this.catalog.values()].find((d) => d.ordered && d.shape === 'link') || null;
  }

  /** value -> display of a literal property's values (value_label) */
  valueLabels(p) {
    if (!this._labels) {
      this._labels = new Map();
      for (const [pid, v, d] of this.db.prepare('SELECT property_id, value, display FROM main.value_label').raw().all()) {
        if (!this._labels.has(pid)) this._labels.set(pid, {});
        this._labels.get(pid)[v] = d;
      }
    }
    return this._labels.get(p.id) || null;
  }

  /**
   * The concepts answers list (README.md "Concept status": every concept but the unlisted ones),
   * or null: every concept
   */
  listed(stats) {
    if (this._listed === undefined) {
      const u = this.statusSet('unlisted', stats);
      this._listed = u ? RoaringBitmap32.andNot(this.all(stats), u) : null;
    }
    return this._listed;
  }

  /** the role (item_use.role) of a designation's use coding, or null */
  useRoleOf(use) {
    return use ? this.useRoles.get(`${use.system || ''}|${use.code}`) || null : null;
  }

  /** the languages of the served system's items (meta, a release fact) */
  languages() { return JSON.parse(this.meta.get('languages') || '[]'); }

  /**
   * concept id -> its place in the stored system order (ix_order rank), for the order word
   * `stored`; by concept id where the file stores no rank
   */
  rankOrdinal() {
    if (this._rankOrdinal === undefined) {
      if (this.ordinal) this._rankOrdinal = this.ordinal;
      else if (this.db.prepare("SELECT 1 FROM main.ix_order WHERE name = 'rank' LIMIT 1").get()) {
        const order = this.systemOrder();
        this._rankOrdinal = (id) => order.rank[id];
      } else this._rankOrdinal = (id) => id;
    }
    return this._rankOrdinal;
  }

  /** an identifier value to probe with: text (identifier-text) */
  _idProbe(v) { return String(v); }

  /** the built-in answer order (ix_order rank / ids / walk), read array by array */
  systemOrder() { return require('./orders').storedOrder(this); }

  /** the concepts with an active group-0 link of a by-target property to the concept, in source order */
  linkSourcesInOrder(propertyId, id) {
    const d = this.propsById.get(propertyId);
    if (!d || !d.byTarget) return null;
    return this.stmt('SELECT subject_id FROM main.ix_in WHERE target_id = +? AND property_id = +? AND active = 1 AND group_id = 0 ORDER BY seq').pluck().all(id, propertyId);
  }

  // ---- sets -------------------------------------------------------------------------------

  /** ix_set value_kind of a (kind, property) key: 1 node, 2 literal, 0 none */
  _vk(kind, pid, vk) {
    if (vk) return vk;
    if (kind === KIND.descendants) return VK.node;
    if (kind !== KIND.prop) return VK.none;
    const p = this.propsById.get(pid);
    return p && p.kind === 'concept' ? VK.node : VK.literal;
  }

  _readSets(kind, pid, vals, vkIn) {
    const p = pid ? this.propsById.get(pid) : null;
    if (p && p.members && (kind === KIND.prop || kind === KIND.hasProp)) {
      // a union's sets are its members' (never stored): OR them
      const by = new Map();
      for (const m of p.members) {
        for (const [v, b] of this.loadSets(kind, m.id, vals, null, null, vkIn)) if (b.size) { if (!by.has(v)) by.set(v, []); by.get(v).push(b); }
      }
      return { q: null, rows: [...by].map(([value, bs]) => ({ value, bm: RoaringBitmap32.orMany(bs) })) };
    }
    if (kind === KIND.refset) return this._members(vals);
    const vk = this._vk(kind, pid, vkIn);
    let q, rows;
    if (vals.length === 1) {
      // +?: no re-prepare per value where a file has sqlite_stat4 (built before stat1-only), 16 -> 7 us per set
      q = this.stmt('SELECT value, data FROM main.ix_set WHERE kind = +? AND property_id = +? AND value = +? AND value_kind = +?');
      const r = q.get(kind, pid, vals[0], vk);
      rows = r ? [r] : [];
    } else {
      q = this.stmt('SELECT value, data FROM main.ix_set WHERE kind = +? AND property_id = +? AND value IN (SELECT value FROM json_each(?)) AND value_kind = +?');
      rows = q.all(kind, pid, JSON.stringify(vals), vk);
    }
    return { q, rows };
  }

  /**
   * The members of each concept as a "reference set": a record relation's concept: its member
   * set (ix_set kind 7); else, in a file with an ordered list property, the list's targets
   */
  _members(vals) {
    const rel = new Map();
    const lists = [];
    for (const v of vals) { const d = this.relations.get(v); if (d) rel.set(d.id, v); else if (this.listProp) lists.push(v); }
    const rows = [];
    let q = null;
    if (rel.size) {
      q = this.stmt('SELECT property_id, data FROM main.ix_set WHERE kind = 7 AND property_id IN (SELECT value FROM json_each(?)) AND value = 0 AND value_kind = 0');
      for (const r of q.raw().all(json(rel.keys()))) rows.push({ value: rel.get(r[0]), data: r[1] });
    }
    if (lists.length) {
      q = this.stmt('SELECT subject_id, target_id FROM main.link WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id = +? AND active = 1');
      const by = new Map();
      for (const [l, m] of q.raw().all(json(lists), this.listProp.id)) { if (!by.has(l)) by.set(l, []); by.get(l).push(m); }
      for (const [value, m] of by) rows.push({ value, bm: new RoaringBitmap32(m) });
    }
    return { q, rows };
  }

  /** keys (values) of the stored prop sets of one property, with their cardinalities */
  propValues(pid, stats, vk = 0) {
    const p = this.propsById.get(pid);
    if (p && p.members) {
      const by = new Map();
      for (const m of p.members) for (const r of this.propValues(m.id, stats, vk)) by.set(r.value, (by.get(r.value) || 0) + r.card);
      return [...by].map(([value, card]) => ({ value, card }));
    }
    const q = this.stmt('SELECT value, card FROM main.ix_set WHERE kind = 5 AND property_id = +? AND value_kind = +?');
    const r = q.all(pid, this._vk(KIND.prop, pid, vk));
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  /** the reference sets with concept members, by concept id */
  refsetIds() {
    const ids = this.stmt('SELECT property_id FROM main.ix_set WHERE kind = 7').pluck().all()
      .map((pid) => this.propsById.get(pid)).filter((d) => d && d.conceptId != null).map((d) => d.conceptId);
    return ids.sort((a, b) => a - b);
  }

  /** language reference sets (role 'language') with at least one record row, by concept id */
  languageRefsetIds() {
    const ids = [];
    if (!this.langRelations.size) return ids;
    const q = this.stmt('SELECT EXISTS(SELECT 1 FROM main.record WHERE relation_id = ?)').pluck();
    for (const [relId, cid] of this.langRelations) {
      if (cid != null && q.get(relId)) ids.push(cid);
    }
    return ids.sort((a, b) => a - b);
  }

  // ---- codes ------------------------------------------------------------------------------

  resolveCodes(codes, stats, opts = {}) {
    const out = new Map();
    const want = [...new Set(codes.filter((c) => c != null).map(String))];
    if (!want.length) return out;
    const q = want.length === 1
      ? this.stmt('SELECT id, code FROM main.concept WHERE cs_id = +? AND code = ?')
      : this.stmt('SELECT id, code FROM main.concept WHERE cs_id = +? AND code IN (SELECT value FROM json_each(?))');
    const rows = q.raw().all(this.csId, want.length === 1 ? want[0] : JSON.stringify(want));
    for (const [id, code] of rows) out.set(code, id);
    if (stats) count(stats, this, q, rows.length);
    // (opts.identifiers: a code that is no concept code may be an identifier accepted as a code,
    // README.md "Alternate codes": its concept)
    if (opts.identifiers && this.hasCodeIdentifiers) {
      for (const c of want) {
        if (out.has(c)) continue;
        const hit = this.identifierAsCode(c, stats);
        if (hit) out.set(c, hit.concept_id);
      }
    }
    for (const c of want) if (!out.has(c)) out.set(c, null);
    return out;
  }

  codesOf(ids, stats) {
    const q = this.stmt('SELECT code FROM main.concept WHERE id IN (SELECT value FROM json_each(?))').pluck();
    const r = q.all(json(ids));
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  /** the row columns (concept_id, code, active, display, definition) of a concept statement */
  get _rowCols() {
    return this.hasDefinitions
      ? 'c.id AS concept_id, c.code, c.active, c.display, (SELECT d.text FROM main.item d WHERE d.concept_id = c.id AND d.kind = 1 AND d.preferred = 1 LIMIT 1) AS definition'
      : 'c.id AS concept_id, c.code, c.active, c.display, NULL AS definition';
  }

  rowsForCodes(codes, stats) {
    const out = new Map();
    const want = [...new Set(codes.filter((c) => c != null).map(String))];
    if (!want.length) return out;
    const q = this.stmt(`SELECT ${this._rowCols} FROM json_each(?) j JOIN main.concept c ON c.cs_id = ${this.csId} AND c.code = j.value`);
    const rows = q.all(JSON.stringify(want));
    for (const r of rows) out.set(r.code, r);
    if (stats) count(stats, this, q, rows.length);
    return out;
  }

  rowForCode(code, stats) {
    const q = this.stmt(`SELECT ${this._rowCols} FROM main.concept c WHERE c.cs_id = ${this.csId} AND c.code = ?`);
    const r = q.get(String(code)) || null;
    if (stats) count(stats, this, q, r ? 1 : 0);
    return r;
  }

  /**
   * The concept an identifier accepted as a code names (identifier resolves 1 or 2), with its row
   * and resolves, or null; the lowest resolves first, then the lowest property and subject id
   */
  identifierAsCode(value, stats) {
    const q = this.stmt(`SELECT ${this._rowCols}, i.resolves, i.property_id AS scheme_id FROM main.identifier i JOIN main.concept c ON c.id = i.subject_id AND c.cs_id = ${this.csId}
      WHERE i.value = ? AND i.resolves > 0 ORDER BY i.resolves, i.property_id, i.subject_id LIMIT 1`);
    const r = q.get(this._idProbe(value)) || null;
    if (stats) count(stats, this, q, r ? 1 : 0);
    return r;
  }

  codesInRange(low, high) {
    return this.stmt('SELECT id, code FROM main.concept WHERE cs_id = +? AND code >= ? AND code < ?').raw().all(this.csId, low, high);
  }

  codesUpToLength(n) {
    return this.stmt('SELECT id, code FROM main.concept WHERE cs_id = +? AND length(code) <= ?').raw().all(this.csId, n);
  }

  /** identifiers accepted as codes (resolves > 0) with a value in [low, high): [[concept id, value]] */
  identifierCodesInRange(low, high) {
    return this.stmt('SELECT subject_id, value FROM main.identifier WHERE resolves > 0 AND value >= ? AND value < ? AND subject_id <= ?').raw().all(low, high, this.hi);
  }

  displayIdsNoCase(v) {
    let ids = null;
    if (String(v).length >= 3) {
      try {
        ids = this.stmt('SELECT id FROM main.concept WHERE id IN (SELECT rowid FROM main.ix_text_display WHERE ix_text_display MATCH ?) AND display = ? COLLATE NOCASE')
          .pluck().all('"' + String(v).replace(/"/g, '""') + '"', v);
      } catch (e) { ids = null; }
    }
    if (!ids) ids = this.stmt('SELECT id FROM main.concept WHERE display = ? COLLATE NOCASE AND id <= ?').pluck().all(v, this.hi);
    return ids;
  }

  /**
   * Items by their source id (a SNOMED CT description id, an RXAUI), as {item, concept}; the
   * source id is compared as text (an integer one is stored as INTEGER: bound as BigInt)
   */
  itemsByExternalId(value) {
    return this.stmt('SELECT id AS item, concept_id AS concept FROM main.item WHERE external_id = ?').all(idValue(value));
  }

  // ---- rows -------------------------------------------------------------------------------

  ftsDisplayIds(query, stats) {
    const q = this.stmt('SELECT rowid FROM main.ix_text_display WHERE ix_text_display MATCH ?');
    const ids = q.pluck().all(query);
    if (stats) count(stats, this, q, ids.length);
    return new RoaringBitmap32(ids);
  }

  ftsDesignationConcepts(query, stats) {
    const q = this.stmt('SELECT DISTINCT i.concept_id FROM main.ix_text_item s JOIN main.item i ON i.id = s.rowid WHERE ix_text_item MATCH ? AND i.cs_id = +?').pluck();
    const r = q.all(query, this.csId);
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  ftsDesignationRows(query, stats) {
    const q = this.stmt('SELECT i.concept_id, i.text, i.language, i.use_id, i.active FROM main.ix_text_item s JOIN main.item i ON i.id = s.rowid WHERE ix_text_item MATCH ? AND i.cs_id = +?').raw();
    const r = q.all(query, this.csId);
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  /** the lowest and highest item ids (the range the description scan works through) */
  itemIdRange() {
    return this._itemIdRange ??= this.stmt('SELECT min(id) AS lo, max(id) AS hi FROM main.item').get() || { lo: null, hi: null };
  }

  /**
   * The description scan (evaluate.js _descScan): over the served system's designations with item
   * ids lo..hi, the distinct [concept id, item] of select (SQL over the item columns, with params):
   * item is null for a row the scan decided, else the item id of a row to be tested
   */
  scanDesignations(lo, hi, select, where, params, stats) {
    const q = this.stmt(`SELECT DISTINCT concept_id, ${select} FROM main.item WHERE id BETWEEN ? AND ? AND cs_id = ${this.csId} AND (kind = 0 OR use_id IS NOT NULL) AND (${where})`).raw(true);
    const r = q.all(lo, hi, ...params);
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  /** designations by item id, as designationRows gives them: Map(concept id -> list) */
  designationRowsOfItems(itemIds, stats) {
    const out = new Map();
    if (!itemIds.length) return out;
    const q = this.stmt('SELECT id, concept_id, language, use_id, text, active, preferred, rank FROM main.item WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id').raw(true);
    const rows = q.all(json(itemIds));
    for (const r of rows) {
      let l = out.get(r[1]);
      if (!l) out.set(r[1], l = []);
      l.push({ id: r[0], language: r[2], use: r[3] != null ? this.uses.get(r[3]) : null, term: r[4], active: !!r[5], preferred: !!r[6], acc: null, rank: r[7] });
    }
    if (stats) count(stats, this, q, rows.length);
    return out;
  }

  conceptColumn(col, a, b) {
    return this.stmt(`SELECT id, ${col === 'code' ? 'code' : 'display'} AS v FROM main.concept WHERE id BETWEEN ? AND ?`).raw().all(a, b);
  }

  designationRange(a, b, lang = null) {
    if (lang == null) return this.stmt('SELECT concept_id, text, language, use_id, active FROM main.item WHERE active = 1 AND cs_id = +? AND (kind = 0 OR use_id IS NOT NULL) AND concept_id BETWEEN ? AND ?').raw().all(this.csId, a, b);
    return this.stmt("SELECT concept_id, text, language, use_id, active FROM main.item WHERE active = 1 AND cs_id = +? AND (kind = 0 OR use_id IS NOT NULL) AND concept_id BETWEEN ? AND ? AND (lower(language) = ? OR lower(language) LIKE ? || '-%')").raw().all(this.csId, a, b, lang, lang);
  }

  designationsRaw(ids, stats) {
    const q = this.stmt('SELECT concept_id, text, language, use_id, active FROM main.item WHERE concept_id IN (SELECT value FROM json_each(?)) AND cs_id = +? AND (kind = 0 OR use_id IS NOT NULL)').raw();
    const r = q.all(json(ids), this.csId);
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  conceptRows(ids, stats) {
    const out = new Map();
    if (!ids.length) return out;
    const q = ids.length === 1
      ? this.stmt(`SELECT ${this._rowCols} FROM main.concept c WHERE c.id = ?`)
      : this.stmt(`SELECT ${this._rowCols} FROM main.concept c WHERE c.id IN (SELECT value FROM json_each(?))`);
    const rows = ids.length === 1 ? [q.get(ids[0])].filter(Boolean) : q.all(json(ids));
    for (const r of rows) out.set(r.concept_id, r);
    if (stats) count(stats, this, q, rows.length);
    return out;
  }

  /**
   * A concept's designations (the served system's items), in item order: Map(concept id ->
   * [{id, language, use, term, active, preferred, rank, acc}]). opts: skipUses (use ids),
   * onlyUse, withAcc: acc = [[refsetId, acceptabilityId], ...] from the language relations), and
   * withExternalId: sctid, the item's source id (a description SCTID) as text.
   */
  designationRows(ids, stats, opts = {}) {
    const out = new Map();
    if (!ids.length) return out;
    const withExt = !!opts.withExternalId;
    let useCond = '';
    if (opts.onlyUse != null) {
      useCond = `AND use_id = ${Number(opts.onlyUse)}`;
    } else if (opts.skipUses && opts.skipUses.length) {
      const skip = opts.skipUses.map(Number);
      useCond = `AND (use_id IS NULL OR use_id NOT IN (${skip.join(',')}))`;
    }
    const one = ids.length === 1;
    const q = this.stmt(`SELECT id, concept_id, language, use_id, text, active, preferred, rank${withExt ? ', CAST(external_id AS TEXT)' : ''} FROM main.item
      WHERE concept_id ${one ? '= +?' : 'IN (SELECT value FROM json_each(?))'} AND cs_id = ${this.csId} AND (kind = 0 OR use_id IS NOT NULL) ${useCond} ORDER BY id`).raw(true);
    const rows = q.all(one ? ids[0] : json(ids));
    const uses = this.uses;
    let l = null, lid = null;
    if (withExt) {
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r[1] !== lid) {
          lid = r[1];
          l = out.get(lid);
          if (!l) out.set(lid, l = []);
        }
        l.push({ id: r[0], language: r[2], use: r[3] != null ? uses.get(r[3]) : null, term: r[4], active: !!r[5], preferred: !!r[6], acc: null, rank: r[7], sctid: r[8] });
      }
    } else {
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r[1] !== lid) {
          lid = r[1];
          l = out.get(lid);
          if (!l) out.set(lid, l = []);
        }
        l.push({ id: r[0], language: r[2], use: r[3] != null ? uses.get(r[3]) : null, term: r[4], active: !!r[5], preferred: !!r[6], acc: null, rank: r[7] });
      }
    }
    if (stats) count(stats, this, q, rows.length);
    if (opts.withAcc && this.hasAcceptability) {
      const items = [];
      for (const list of out.values()) for (const d of list) items.push(d.id);
      const acc = this._acceptability(items, stats);
      for (const list of out.values()) for (const d of list) d.acc = acc.get(d.id) || [];
    }
    return out;
  }

  /** item id -> [[refset concept id, acceptability id], ...] from the language relations (active rows) */
  _acceptability(items, stats) {
    const out = new Map();
    if (!items.length) return out;
    const q = this.stmt(`SELECT subject_id, relation_id, target_id FROM main.record WHERE relation_id IN (SELECT value FROM json_each(?))
      AND subject_id IN (SELECT value FROM json_each(?)) AND active = 1 AND target_id IS NOT NULL ORDER BY relation_id, subject_id, seq`).raw();
    const rows = q.all(this.langRelIds, json(items));
    for (const [s, r, t] of rows) { if (!out.has(s)) out.set(s, []); out.get(s).push([this.langRelations.get(r), t]); }
    if (stats) count(stats, this, q, rows.length);
    return out;
  }

  acceptabilityOfConcept(id) {
    if (!this.hasAcceptability) return new Map();
    return this._acceptability(this.stmt('SELECT id FROM main.item WHERE concept_id = +?').pluck().all(id));
  }

  designationById(did) {
    const r = this.stmt('SELECT id, concept_id, language, use_id, text, active, CAST(external_id AS TEXT) AS x FROM main.item WHERE id = ?').get(did);
    if (!r) return null;
    return { id: r.id, conceptId: r.concept_id, language: r.language, useId: r.use_id, term: r.text, active: !!r.active, sctid: r.x, accs: this._acceptability([did]).get(did) || [] };
  }

  designationIdsOf(id) {
    return this.stmt('SELECT id FROM main.item WHERE concept_id = +? AND cs_id = +? AND (kind = 0 OR use_id IS NOT NULL) ORDER BY id').pluck().all(id, this.csId);
  }

  isLanguageRefset(rid) {
    const d = this.relations.get(rid);
    return !!d && d.role === 'language';
  }

  /**
   * A reference set whose members are descriptions, not concepts: a language reference set, and any
   * other whose rows are about items (900000000000490003 |Description inactivation indicator|,
   * 900000000000531004 |REFERS TO|). It has no concept members: ^ and `concept in` are refused
   * for it when it is named, and it adds nothing to ^ of an expression (tx-ecosystem
   * snomed-expand-ecl-memberOf-descriptions, -memberOf-any). The file keeps a set for the ones
   * that aren't language reference sets - the concepts that own the descriptions - which was
   * given as their members: ^ 900000000000490003 was 56,554 concepts (the US edition)
   */
  isDescriptionRefset(rid) {
    const d = this.relations.get(rid);
    return !!d && (d.role === 'language' || d.subjectKind === 'item');
  }

  /** does the reference set have any rows? */
  refsetHasRows(rid) {
    const d = this.relations.get(rid);
    return !!d && !!this.stmt('SELECT EXISTS(SELECT 1 FROM main.record WHERE relation_id = ?)').pluck().get(d.id);
  }

  literalValues(ids, pid, stats) {
    const out = new Map();
    if (!ids.length) return out;
    const q = ids.length === 1
      ? this.stmt('SELECT subject_id, value FROM main.literal WHERE subject_id = +? AND property_id = +? AND active = 1')
      : this.stmt('SELECT subject_id, value FROM main.literal WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id = +? AND active = 1');
    const rows = q.raw().all(ids.length === 1 ? ids[0] : json(ids), pid);
    for (const [s, v] of rows) if (!out.has(s)) out.set(s, v);
    if (stats) count(stats, this, q, rows.length);
    return out;
  }

  /** literalRows for some concepts (subject ids) */
  literalRowsOf(pids, ids) {
    return this.stmt(`SELECT subject_id AS concept_id, property_id, group_id, value FROM main.literal WHERE active = 1
      AND property_id IN (SELECT value FROM json_each(?)) AND subject_id IN (SELECT value FROM json_each(?))`).all(json(pids), json(ids));
  }

  literalRows(pids) {
    return this.stmt(`SELECT subject_id AS concept_id, property_id, group_id, value FROM main.literal WHERE active = 1
      AND property_id IN (SELECT value FROM json_each(?)) AND subject_id <= ?`).all(json(pids), this.hi);
  }

  /**
   * Node-valued facts about concepts (one statement): rows {s, p, g, t, active, q (link.seq)}; pids (a Set) the
   * properties to read, else every link property but the closure sources and the 'both' ones (a
   * 'both' property's links are read when it is named: an ECL attribute with a concept value)
   */
  linksFrom(ids, pids = null, activeOnly = true, stats) {
    if (!ids.length) return [];
    const act = activeOnly ? 'AND active = 1' : '';
    let q, rows;
    if (pids) {
      const want = [...pids].filter((p) => p != null && p !== this.closure);
      if (!want.length) return [];
      q = this.stmt(`SELECT subject_id AS s, property_id AS p, group_id AS g, target_id AS t, active, seq AS q FROM main.link
        WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id IN (SELECT value FROM json_each(?)) ${act} AND target_id <= ?`);
      rows = q.all(json(ids), JSON.stringify(want), this.hi);
    } else {
      q = this.stmt(`SELECT subject_id AS s, property_id AS p, group_id AS g, target_id AS t, active, seq AS q FROM main.link
        WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id NOT IN (SELECT value FROM json_each(?)) ${act} AND target_id <= ?`);
      rows = q.all(json(ids), JSON.stringify(this.hiddenLinks), this.hi);
    }
    if (stats) count(stats, this, q, rows.length);
    return rows;
  }

  /**
   * The active links of some properties to a concept (an inverse row's values): rows {s, p, g, q
   * (link.seq)}; from ix_in for a by-target property, else the property's stored sets (kind 5:
   * its subjects) and their link rows
   */
  linksToOf(id, pids, stats) {
    const g = this.linksToOfG(id, pids, stats);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }

  /**
   * linksToOf with a bare yield (a pause point) between the reads: a property's subjects are read
   * settings.lookupChunk at a time. A LOINC Part can be the parent of 31,000 terms.
   */
  * linksToOfG(id, pids, stats) {
    const out = [];
    for (const pid of pids) {
      const d = this.propsById.get(pid);
      if (!d) continue;
      if (d.byTarget) {
        const q = this.stmt('SELECT subject_id AS s, property_id AS p, group_id AS g, seq AS q FROM main.ix_in WHERE target_id = +? AND property_id = +? AND active = 1');
        const rows = q.all(id, pid);
        if (stats) count(stats, this, q, rows.length);
        out.push(...rows);
        continue;
      }
      const subjects = this.getSet(KIND.prop, pid, id, stats).toArray();
      if (!subjects.length) continue;
      const q = this.stmt(`SELECT subject_id AS s, property_id AS p, group_id AS g, seq AS q FROM main.link
        WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id = +? AND target_id = +? AND active = 1`);
      const { lookupChunk } = require('./settings').settings;
      for (let i = 0; i < subjects.length; i += lookupChunk) {
        if (i > 0) yield;
        const rows = q.all(json(subjects.slice(i, i + lookupChunk)), pid, id);
        if (stats) count(stats, this, q, rows.length);
        for (const r of rows) out.push(r);
      }
    }
    return out.filter((r) => r.s <= this.hi);
  }

  /** a concept's identifiers of some identifier rows: [{p, v}] (ix_by_subject for the by_subject ones) */
  identifiersOf(id, rows) {
    const out = [];
    const by = rows.filter((d) => d.bySubject).map((d) => d.id);
    if (by.length) for (const [p, v] of this.stmt('SELECT property_id, value FROM main.ix_by_subject WHERE subject_id = ? AND property_id IN (SELECT value FROM json_each(?))').raw().all(id, json(by))) out.push({ p, v: String(v) });
    for (const d of rows.filter((x) => !x.bySubject)) {
      for (const v of this.stmt('SELECT value FROM main.identifier WHERE property_id = ? AND subject_id = ?').pluck().all(d.id, id)) out.push({ p: d.id, v: String(v) });
    }
    return out;
  }

  /** a concept's mapping rows of some mapping-shape properties */
  mappingsOf(id, pids) {
    return this.stmt('SELECT property_id, system, version, code, display, relationship AS equivalence FROM main.mapping WHERE concept_id = ? AND property_id IN (SELECT value FROM json_each(?)) ORDER BY system, code')
      .all(id, json(pids));
  }

  /** a subject's active rows of a record relation, in seq order: [{seq, target, fields}] (fields: the JSON array, parsed) */
  recordRowsOf(relationId, subjectId) {
    return this.stmt('SELECT seq, target_id, fields FROM main.record WHERE relation_id = ? AND subject_id = ? AND active = 1 ORDER BY seq').raw().all(relationId, subjectId)
      .map(([seq, target, fields]) => ({ seq, target, fields: fields ? JSON.parse(fields) : [] }));
  }

  /** the targets of a concept's active rows of a record relation, in seq order */
  recordTargets(relationId, subjectId) {
    return this.stmt('SELECT target_id FROM main.record WHERE relation_id = ? AND subject_id = ? AND active = 1 AND target_id IS NOT NULL ORDER BY seq').pluck().all(relationId, subjectId);
  }

  /** links to a concept of the by-target properties (ix_in): rows {s, p, g, active} */
  linksTo(id, activeOnly = true) {
    return this.stmt(`SELECT subject_id AS s, property_id AS p, group_id AS g, active FROM main.ix_in WHERE target_id = +? ${activeOnly ? 'AND active = 1' : ''}`).all(id);
  }

  /** active link rows [subject_id, property_id, group_id, target_id] in a subject_id range */
  activeLinksInRange(lo, hi, onlyGrouped = false) {
    const grp = onlyGrouped ? 'AND group_id > 0' : '';
    return this.stmt(`SELECT subject_id, property_id, group_id, target_id FROM main.link
      WHERE subject_id >= ? AND subject_id <= ? AND active = 1 ${grp} AND target_id <= ?`).raw().all(lo, hi, this.hi);
  }

  /** active link rows [subject_id, property_id, group_id, target_id] from a batch of subjects */
  activeLinksFromRaw(ids, pids = null, onlyGrouped = false) {
    if (!ids.length) return [];
    const grp = onlyGrouped ? 'AND group_id > 0' : '';
    if (pids) {
      const want = [...pids].filter((p) => p != null && p !== this.closure);
      if (!want.length) return [];
      return this.stmt(`SELECT subject_id, property_id, group_id, target_id FROM main.link
        WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id IN (SELECT value FROM json_each(?)) AND active = 1 ${grp} AND target_id <= ?`)
        .raw().all(json(ids), JSON.stringify(want), this.hi);
    }
    return this.stmt(`SELECT subject_id, property_id, group_id, target_id FROM main.link
      WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id NOT IN (SELECT value FROM json_each(?)) AND active = 1 ${grp} AND target_id <= ?`)
      .raw().all(json(ids), JSON.stringify(this.hiddenLinks), this.hi);
  }

  /** active inbound link rows [target_id, subject_id, property_id, group_id] to a batch of targets (ix_in) */
  activeLinksToRaw(ids, pids = null) {
    if (!ids.length) return [];
    if (pids) {
      const want = [...pids].filter((p) => p != null);
      if (!want.length) return [];
      return this.stmt(`SELECT target_id, subject_id, property_id, group_id FROM main.ix_in
        WHERE target_id IN (SELECT value FROM json_each(?)) AND property_id IN (SELECT value FROM json_each(?)) AND active = 1 AND subject_id <= ?`)
        .raw().all(json(ids), JSON.stringify(want), this.hi);
    }
    return this.stmt(`SELECT target_id, subject_id, property_id, group_id FROM main.ix_in
      WHERE target_id IN (SELECT value FROM json_each(?)) AND active = 1 AND subject_id <= ?`)
      .raw().all(json(ids), this.hi);
  }

  /** distinct target concept_ids that have at least one active link of property pid (ix_set kind=5, value_kind=1) */
  activeLinkTargetsOfProp(pid) {
    return this.stmt('SELECT CAST(value AS INTEGER) FROM main.ix_set WHERE kind = 5 AND property_id = +? AND value_kind = 1').pluck().all(pid);
  }

  /**
   * literal rows {c, p, g, v, active, q (literal.seq, read only when order.literals names stored: a
   * file written before the column has none)}
   */
  literalsOf(ids, activeOnly = true, stats) {
    if (!ids.length) return [];
    const seq = this.orderWords('literals').includes('stored') ? ', seq AS q' : '';
    const q = this.stmt(`SELECT subject_id AS c, property_id AS p, group_id AS g, value AS v, active${seq} FROM main.literal
       WHERE subject_id IN (SELECT value FROM json_each(?)) ${activeOnly ? 'AND active = 1' : ''}`);
    const rows = q.all(json(ids));
    if (stats) count(stats, this, q, rows.length);
    return rows;
  }

  parentsOf(id, stats) {
    if (!this.hierarchy) return [];
    const q = this.stmt('SELECT target_id FROM main.link WHERE subject_id = +? AND property_id = +? AND active = 1');
    const r = q.pluck().all(id, this.hierarchy.id);
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  /** the concept's parents in the release's row order (link seq), else as stored */
  parentsInOrder(id) {
    if (!this.hierarchy) return [];
    return this.stmt('SELECT target_id FROM main.link WHERE subject_id = +? AND property_id = +? AND active = 1 ORDER BY seq').pluck().all(id, this.hierarchy.id);
  }

  /** all ancestors: the explicit pairs (catalog closure_from), else a walk up the hierarchy */
  ancestorsOf(id, stats) {
    if (this.closure == null) return [...this._walkUp(id, stats)];
    const q = this.stmt('SELECT target_id FROM main.link WHERE subject_id = +? AND property_id = +? AND active = 1');
    const r = q.pluck().all(id, this.closure);
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  // ---- ordered lists (catalog `ordered`: LOINC answer lists) -----------------------------------

  sequenceOf(listId) {
    if (!this.listProp) return null;
    const r = this.stmt('SELECT target_id FROM main.link WHERE subject_id = +? AND property_id = +? AND active = 1 ORDER BY seq, target_id').pluck().all(listId, this.listProp.id);
    return r.length ? r : null;
  }

  sequencesOf(listIds) {
    const out = new Map(listIds.map((id) => [id, []]));
    if (!listIds.length || !this.listProp) return out;
    for (const [l, m] of this.stmt('SELECT subject_id, target_id FROM main.link WHERE subject_id IN (SELECT value FROM json_each(?)) AND property_id = +? AND active = 1 ORDER BY subject_id, seq, target_id')
      .raw().all(json(listIds), this.listProp.id)) out.get(l).push(m);
    return out;
  }

  // ---- reference sets (record relations) ------------------------------------------------------

  refsetRows(refsetId, conceptId) {
    return this.refsetMemberRows(refsetId, conceptId).map((r) => JSON.parse(r.fields));
  }

  /**
   * The member rows of a reference set (of one concept, when subjectId is given), active rows:
   * {concept_id (the subject; for a row about an item, the item's concept), fields (JSON array of
   * the refset's own columns: node ids as codes, values as text), effective_time, module_id},
   * decoded by the relation's columns (property.fields; the target column from record.target_id).
   * opts.raw: no codes looked up; `f` is the own columns as an array, a node column's value its
   * node id (a number) where it is a node of this file (ECL member filters compare ids).
   * opts.targetIn: only the rows whose target column is one of these node ids (in SQL).
   * opts.conceptsOnly: only rows whose subject is a concept (subject_id <= hi), not item rows
   * projected onto their owning concept (e.g. ECL history supplements skip description refsets).
   * opts.concepts: [lo, hi], only the rows about concepts with ids in it (historyIndexG reads a
   * long refset in ranges, with a pause between)
   */
  refsetMemberRows(refsetId, subjectId = null, opts = {}) {
    const rel = this.relations.get(refsetId);
    if (!rel) return [];
    if (opts.conceptsOnly && rel.subjectKind === 'item') return [];
    // rows about items (a refset of descriptions) are projected to the items' concepts, in item order
    const onItems = !opts.conceptsOnly && rel.role !== 'language' && (rel.subjectKind === 'item' || rel.subjectKind === 'both');
    let rows;
    if (subjectId != null) {
      rows = this.stmt('SELECT subject_id, target_id, fields FROM main.record WHERE relation_id = ? AND subject_id = ? AND active = 1 ORDER BY seq').raw().all(rel.id, subjectId);
      if (onItems) {
        rows = rows.concat(this.stmt(`SELECT i.concept_id, r.target_id, r.fields FROM main.item i JOIN main.record r ON r.relation_id = ? AND r.subject_id = i.id
          WHERE i.concept_id = ? AND r.active = 1 ORDER BY i.id, r.seq`).raw().all(rel.id, subjectId));
      }
    } else if (opts.subjects || (opts.fieldEquals && opts.fieldEquals.length) || (opts.fieldRanges && opts.fieldRanges.length) ||
      (opts.fieldNumbers && opts.fieldNumbers.length) || (opts.fieldNodes && opts.fieldNodes.length) || (opts.concepts && (opts.targetIn || opts.targetNotIn))) {
      // the rows of some concepts (opts.subjects, sorted ids), and/or whose string columns have one
      // of some values (opts.fieldEquals: [{index, values}], index the column's place in the fields
      // JSON, refsetFieldIndex), with opts.targetIn too: chosen in SQL, so only those are decoded (a
      // member filter on a map with 100,000s of rows, {{ M mapTarget = "I10" }}, read and decoded
      // them all, for each term of an expression: 175 s, tx.fhir.org, 2026-12); with opts.concepts, the
      // rows about concepts [lo, hi] alone (the evaluator reads a long reference set a range at a time)
      const where = [];
      const args = [];
      if (opts.targetIn) {
        where.push('target_id IN (SELECT value FROM json_each(?))');
        args.push(JSON.stringify(opts.targetIn));
      }
      for (const fe of opts.fieldEquals || []) {
        if (!Number.isInteger(fe.index) || fe.index < 0) throw new Error('fieldEquals: a column index is required');
        where.push(`json_extract(fields, '$[${fe.index}]') IN (SELECT value FROM json_each(?))`);
        args.push(JSON.stringify(fe.values.map(String)));
      }
      // opts.fieldRanges: [{index, op, value}], value capital letters, digits and '.' (compile.js
      // stringRanges): the rows whose column is such text in range, or anything else (a number, a
      // node, other characters, which the filter orders differently), for the filter to decide
      // opts.targetNotIn: node ids: the rows whose target is none of them, or that have none (for the filter)
      if (opts.targetNotIn) {
        where.push('(target_id IS NULL OR target_id NOT IN (SELECT value FROM json_each(?)))');
        args.push(JSON.stringify(opts.targetNotIn));
      }
      // opts.fieldNumbers: [{index, op, value}] (compile.js numericFields): the rows whose numeric
      // column is a number that passes, or anything else but null (for the filter to decide)
      for (const fn of opts.fieldNumbers || []) {
        if (!Number.isInteger(fn.index) || fn.index < 0) throw new Error('fieldNumbers: a column index is required');
        if (!['=', '!=', '<', '<=', '>', '>='].includes(fn.op) || !Number.isFinite(fn.value)) throw new Error('fieldNumbers: an operator and a number are required');
        const t = `json_type(fields, '$[${fn.index}]')`;
        where.push(`((${t} IN ('integer', 'real') AND json_extract(fields, '$[${fn.index}]') ${fn.op} ?) OR ${t} NOT IN ('integer', 'real', 'null'))`);
        args.push(fn.value);
      }
      // opts.fieldNodes: [{index, op ('=' or '!='), ids}] (a concept column's node ids, compile.js):
      // the rows whose column is (or isn't) one of them, or anything but a node id or null (a code, for the filter)
      for (const fn of opts.fieldNodes || []) {
        if (!Number.isInteger(fn.index) || fn.index < 0) throw new Error('fieldNodes: a column index is required');
        if (fn.op !== '=' && fn.op !== '!=') throw new Error('fieldNodes: = or != is required');
        const t = `json_type(fields, '$[${fn.index}]')`;
        where.push(`((${t} = 'integer' AND json_extract(fields, '$[${fn.index}]') ${fn.op === '=' ? 'IN' : 'NOT IN'} (SELECT value FROM json_each(?))) OR ${t} NOT IN ('integer', 'null'))`);
        args.push(JSON.stringify(fn.ids));
      }
      for (const fr of opts.fieldRanges || []) {
        if (!Number.isInteger(fr.index) || fr.index < 0) throw new Error('fieldRanges: a column index is required');
        if (!['<', '<=', '>', '>='].includes(fr.op)) throw new Error('fieldRanges: an operator is required');
        const v = `json_extract(fields, '$[${fr.index}]')`;
        where.push(`(${v} ${fr.op} ? OR json_type(fields, '$[${fr.index}]') IS NOT 'text' OR ${v} GLOB '*[^A-Z0-9.]*')`);
        args.push(String(fr.value));
      }
      const subjects = opts.subjects ? JSON.stringify(opts.subjects) : null;
      const range = opts.concepts || null;
      const and = (prefix) => where.map((w) => ' AND ' + w.replace(/\b(target_id|fields)\b/g, prefix + '$1')).join('');
      const which = (col) => (subjects ? ` AND ${col} IN (SELECT value FROM json_each(?))` : '') + (range ? ` AND ${col} BETWEEN ? AND ?` : '');
      const whichArgs = [...(subjects ? [subjects] : []), ...(range ? [range[0], Math.min(range[1], this.hi)] : [])];
      rows = this.stmt(`SELECT subject_id, target_id, fields FROM main.record WHERE relation_id = ? AND active = 1 AND subject_id <= ?
        ${which('subject_id')}${and('')} ORDER BY subject_id, seq`)
        .raw().all(rel.id, this.hi, ...whichArgs, ...args);
      if (onItems) {
        rows = rows.concat(this.stmt(`SELECT i.concept_id, r.target_id, r.fields FROM main.record r JOIN main.item i ON i.id = r.subject_id
          WHERE r.relation_id = ? AND r.active = 1 AND r.subject_id > ? ${which('i.concept_id')}${and('r.')}
          ORDER BY i.concept_id, r.subject_id, r.seq`).raw().all(rel.id, this.hi, ...whichArgs, ...args));
      }
    } else if (opts.targetIn) {
      const t = JSON.stringify(opts.targetIn);
      rows = this.stmt(`SELECT subject_id, target_id, fields FROM main.record WHERE relation_id = ? AND active = 1 AND subject_id <= ?
        AND target_id IN (SELECT value FROM json_each(?)) ORDER BY subject_id, seq`).raw().all(rel.id, this.hi, t);
      if (onItems) {
        rows = rows.concat(this.stmt(`SELECT i.concept_id, r.target_id, r.fields FROM main.record r JOIN main.item i ON i.id = r.subject_id
          WHERE r.relation_id = ? AND r.active = 1 AND r.subject_id > ? AND r.target_id IN (SELECT value FROM json_each(?))
          ORDER BY i.concept_id, r.subject_id, r.seq`).raw().all(rel.id, this.hi, t));
      }
    } else if (opts.concepts) {
      // the rows about concepts [lo, hi] (and about their items): a long refset in bounded statements
      const [lo, hi] = opts.concepts;
      rows = this.stmt('SELECT subject_id, target_id, fields FROM main.record WHERE relation_id = ? AND active = 1 AND subject_id BETWEEN ? AND ? ORDER BY subject_id, seq')
        .raw().all(rel.id, lo, Math.min(hi, this.hi));
      if (onItems) {
        rows = rows.concat(this.stmt(`SELECT i.concept_id, r.target_id, r.fields FROM main.record r JOIN main.item i ON i.id = r.subject_id
          WHERE r.relation_id = ? AND r.active = 1 AND r.subject_id > ? AND i.concept_id BETWEEN ? AND ? ORDER BY i.concept_id, r.subject_id, r.seq`).raw().all(rel.id, this.hi, lo, hi));
      }
    } else {
      rows = this.stmt('SELECT subject_id, target_id, fields FROM main.record WHERE relation_id = ? AND active = 1 AND subject_id <= ? ORDER BY subject_id, seq').raw().all(rel.id, this.hi);
      if (onItems) {
        rows = rows.concat(this.stmt(`SELECT i.concept_id, r.target_id, r.fields FROM main.record r JOIN main.item i ON i.id = r.subject_id
          WHERE r.relation_id = ? AND r.active = 1 AND r.subject_id > ? ORDER BY i.concept_id, r.subject_id, r.seq`).raw().all(rel.id, this.hi));
      }
    }
    const cols = rel.fields || [];
    const hasTarget = cols.some((c) => c.target);
    const decoded = rows.map(([subject, target, fields]) => {
      const rest = fields ? JSON.parse(fields) : [];
      const tail = target == null && hasTarget ? rest.pop() : undefined;
      let k = 0;
      const vals = cols.map((c) => ({ c, v: c.target ? (target != null ? target : tail) : rest[k++], node: c.target ? target != null : (c.type === 'c' || c.type === 'n') }));
      return { subject, vals };
    });
    if (opts.raw) {
      return decoded.map(({ subject, vals }) => {
        const out = { concept_id: subject, f: [], effective_time: null, module_id: null };
        for (const { c, v, node } of vals) {
          if (c.name === 'effectiveTime' && c.type === 't') out.effective_time = v ?? null;
          else if (c.name === 'moduleId' && !c.target) out.module_id = typeof v === 'number' ? v : null;
          else out.f.push(v == null ? '' : node && typeof v === 'number' ? v : String(v));
        }
        return out;
      });
    }
    const ids = new Set();
    for (const r of decoded) for (const x of r.vals) if (x.node && typeof x.v === 'number') ids.add(x.v);
    const code = this._codesOfNodes([...ids]);
    return decoded.map(({ subject, vals }) => {
      const out = { concept_id: subject, fields: null, effective_time: null, module_id: null };
      const extra = [];
      for (const { c, v, node } of vals) {
        if (c.name === 'effectiveTime' && c.type === 't') out.effective_time = v ?? null;
        else if (c.name === 'moduleId' && !c.target) out.module_id = typeof v === 'number' ? v : null;
        else extra.push(v == null ? '' : node && typeof v === 'number' ? (code.get(v) ?? '') : String(v));
      }
      out.fields = JSON.stringify(extra);
      return out;
    });
  }

  /** node id -> code (a concept's code, an item's external id), in chunks */
  codesOfNodes(ids) { return this._codesOfNodes(ids); }

  _codesOfNodes(ids) {
    const out = new Map();
    const c = this.stmt('SELECT id, code FROM main.concept WHERE id IN (SELECT value FROM json_each(?))').raw();
    const i = this.stmt('SELECT id, CAST(external_id AS TEXT) FROM main.item WHERE id IN (SELECT value FROM json_each(?))').raw();
    for (let k = 0; k < ids.length; k += 20000) {
      const part = JSON.stringify(ids.slice(k, k + 20000));
      for (const [id, v] of c.all(part)) out.set(id, v);
      for (const [id, v] of i.all(part)) out.set(id, v == null ? null : String(v));
    }
    return out;
  }

  /** a relation's own columns (not effectiveTime / moduleId): {names, types}, or null without any */
  _ownColumns(d) {
    if (!d || d.role === 'language') return null;
    const own = (d.fields || []).filter((f) => f.name !== 'effectiveTime' && f.name !== 'moduleId');
    return own.length ? { names: own.map((f) => f.name), types: own.map((f) => f.type) } : null;
  }

  refsetDef(rid) { return this._ownColumns(this.relations.get(rid)); }

  /**
   * Where a reference set's column is kept: { index, type } with index its place in record.fields
   * (the columns other than the target, in order), or null for the target column (record.target_id)
   * or a column the reference set doesn't have
   */
  refsetFieldIndex(rid, name) {
    const d = this.relations.get(rid);
    const lower = String(name).toLowerCase();
    let index = 0;
    for (const c of (d && d.fields) || []) {
      if (c.target) continue;
      if (c.name.toLowerCase() === lower) return { index, type: c.type };
      index++;
    }
    return null;
  }

  /** the name of a reference set's target column (record.target_id), or null */
  refsetTargetField(rid) {
    const d = this.relations.get(rid);
    const c = d && (d.fields || []).find((f) => f.target);
    return c ? c.name : null;
  }

  refsetDefs() {
    const out = new Map();
    for (const [rid, d] of this.relations) { const x = this._ownColumns(d); if (x) out.set(rid, x); }
    return out;
  }

  // ---- identifiers, normal forms, maps ------------------------------------------------------

  /** the concepts of identifier rows of a property (a union: of its members) with any of the values, sorted */
  subjectsOfIdentifiers(def, values, stats) {
    const pids = def.members ? def.members.map((m) => m.id) : [def.id];
    // values as stored: text (identifier-text)
    const vals = values.map((v) => String(v));
    const q = this.stmt(`SELECT DISTINCT subject_id FROM main.identifier WHERE property_id IN (SELECT value FROM json_each(?))
      AND value IN (SELECT value FROM json_each(?)) ORDER BY 1`).pluck();
    const r = q.all(JSON.stringify(pids), JSON.stringify(vals));
    if (stats) count(stats, this, q, r.length);
    return r;
  }

  /** a concept's identifiers of the by_subject = 1 schemes (SNOMED CT alternate identifiers), from ix_by_subject */
  alternateIdsOf(id) {
    return this.stmt('SELECT property_id, value FROM main.ix_by_subject WHERE subject_id = ?').raw().all(id)
      .map(([p, value]) => ({ scheme: this.propsById.get(p).code, identifier: String(value) }));
  }

  codesByAlternateId(schemeId, value) {
    const d = this.schemes.get(schemeId);
    if (!d) return [];
    return this.stmt('SELECT c.code FROM main.identifier i JOIN main.concept c ON c.id = i.subject_id WHERE i.property_id = ? AND i.value = ?').pluck().all(d.id, this._idProbe(value));
  }

  /** the concepts with an identifier of a scheme (an identifier property row), sorted */
  subjectsOfScheme(d) {
    return this.stmt('SELECT DISTINCT subject_id FROM main.identifier WHERE property_id = ? ORDER BY 1').pluck().all(d.id);
  }

  hasAlternateIds() {
    if (this._hasAlternateIds === undefined) {
      this._hasAlternateIds = this.schemes.size > 0 && !!this.stmt('SELECT 1 FROM main.identifier LIMIT 1').get();
    }
    return this._hasAlternateIds;
  }

  /** a concept's identifier rows, as allAlternateIds gives them */
  alternateIdRowsOf(id) {
    return this.stmt('SELECT subject_id, property_id, value FROM main.identifier WHERE subject_id = ?').raw().all(id)
      .map(([s, p, v]) => ({ concept_id: s, scheme_id: this.propsById.get(p).conceptId, identifier: String(v) }));
  }

  allAlternateIds() {
    return this.stmt('SELECT subject_id, property_id, value FROM main.identifier').raw().all()
      .map(([s, p, v]) => ({ concept_id: s, scheme_id: this.propsById.get(p).conceptId, identifier: String(v) }));
  }

  identifierModules(moduleProp) {
    return this.stmt(`SELECT DISTINCT m.code AS module, p.code AS scheme FROM main.identifier i JOIN main.property p ON p.id = i.property_id
      JOIN main.link l ON l.subject_id = i.subject_id AND l.property_id = ? JOIN main.concept m ON m.id = l.target_id`).all(moduleProp);
  }

  normalFormOf(id) {
    return this.stmt("SELECT key FROM main.ix_key WHERE name = 'normalForm' AND id = ?").pluck().get(id) ?? null;
  }

  conceptsWithNormalForm(nf) {
    return this.stmt("SELECT k.id AS concept_id, c.code FROM main.ix_key k JOIN main.concept c ON c.id = k.id WHERE k.name = 'normalForm' AND k.key = ? AND c.active = 1").all(nf);
  }

  externalMaps(id, system = null) {
    return system == null
      ? this.stmt('SELECT system, version, code, display, relationship AS equivalence FROM main.mapping WHERE concept_id = ? ORDER BY system, code').all(id)
      : this.stmt('SELECT system, version, code, display, relationship AS equivalence FROM main.mapping WHERE concept_id = ? AND system = ? ORDER BY code').all(id, system);
  }

  /**
   * The mapping rows of a concept to this system under one property (implicitMaps.within)
   * @returns {Array<{code, display, equivalence}>}
   */
  withinMaps(id, propertyId) {
    return this.stmt('SELECT code, display, relationship AS equivalence FROM main.mapping WHERE concept_id = ? AND system = ? AND property_id = ? ORDER BY code')
      .all(id, this.system, propertyId);
  }

  /**
   * A code of system `from` to the codes of system `to`, through this system (implicitMaps.through):
   * the concepts with a mapping row (from, code), their mapping rows to this system under the
   * property, and those concepts' mapping rows to `to`; the target's display is its concept's here
   * @param {boolean} [any] - only whether there is one (LIMIT 1)
   * @returns {Array<{code, version, display, equivalence}>}
   */
  throughMaps(from, code, propertyId, to, any = false) {
    return this.stmt(`SELECT DISTINCT b.code, b.version, t.display, m.relationship AS equivalence FROM main.mapping a
        JOIN main.mapping m ON m.concept_id = a.concept_id AND m.system = ? AND m.property_id = ?
        JOIN main.concept t ON t.cs_id = ? AND t.code = m.code
        JOIN main.mapping b ON b.concept_id = t.id AND b.system = ?
      WHERE a.system = ? AND a.code = ? ORDER BY b.code${any ? ' LIMIT 1' : ''}`)
      .all(this.system, propertyId, this.csId, to, from, String(code));
  }

  mapsTo(system, code) {
    return this.stmt('SELECT c.code, c.display, m.display AS source_display, m.relationship AS equivalence FROM main.mapping m JOIN main.concept c ON c.id = m.concept_id WHERE m.system = ? AND m.code = ? ORDER BY c.code').all(system, code);
  }

  /**
   * Fallback for older files built before schema.sql added the `mapping_system_code` index on
   * mapping(system, code). Files with that index never call this and probe SQLite directly.
   * Lazily indexes main.mapping rows for one target system (bounded at MAX_MAPPING_INDEX_ROWS
   * per system, with a bounded LRU fallback above that); can be removed once older files are rebuilt.
   */
  _mappingIndex(system) {
    if (!this._mappingIndexBySystem) this._mappingIndexBySystem = new Map();
    let ix = this._mappingIndexBySystem.get(system);
    if (ix !== undefined) return ix;

    const MAX_MAPPING_INDEX_ROWS = 200000;
    const conceptIds = new Set();
    const sourceCodes = new Set();
    const targetCodes = new Set();
    let count = 0;
    let overflow = false;
    const stmt = this.stmt('SELECT m.concept_id, c.code, m.code FROM main.mapping m LEFT JOIN main.concept c ON c.id = m.concept_id AND c.cs_id = ? WHERE m.system = ?').raw();
    for (const [conceptId, sourceCode, targetCode] of stmt.iterate(this.csId, system)) {
      count++;
      if (count > MAX_MAPPING_INDEX_ROWS) {
        overflow = true;
        break;
      }
      conceptIds.add(conceptId);
      if (sourceCode != null) sourceCodes.add(sourceCode);
      targetCodes.add(targetCode);
    }
    ix = overflow
      ? { overflow: true, reverseCache: new Map() }
      : { overflow: false, conceptIds, sourceCodes, targetCodes };
    this._mappingIndexBySystem.set(system, ix);
    return ix;
  }

  /**
   * The mapping indexes kept in memory for this file (_mappingIndex: only a file built before
   * the mapping_system_code index has any), for the caches page
   * @returns {{count: number, entries: number}} the target systems indexed, and the ids and codes held
   */
  mappingIndexStats() {
    let entries = 0;
    for (const ix of (this._mappingIndexBySystem || new Map()).values()) {
      entries += ix.overflow ? ix.reverseCache.size : ix.conceptIds.size + ix.sourceCodes.size + ix.targetCodes.size;
    }
    return { count: this._mappingIndexBySystem ? this._mappingIndexBySystem.size : 0, entries };
  }

  /** Forget the mapping indexes: each is read again when a translation next needs it */
  dropMappingIndexes() {
    if (this._mappingIndexBySystem) this._mappingIndexBySystem.clear();
  }

  _hasReverseMapUncached(ix, system, code) {
    const cached = ix.reverseCache.get(code);
    if (cached !== undefined) return cached;
    const hit = !!this.stmt('SELECT 1 FROM main.mapping WHERE system = ? AND code = ? LIMIT 1').get(system, code);
    if (ix.reverseCache.size >= 10000) ix.reverseCache.clear();
    ix.reverseCache.set(code, hit);
    return hit;
  }

  hasMap(id, system, code) {
    const sCode = code != null ? String(code) : null;
    if (this.hasMappingSystemCodeIndex) {
      return !!((id != null && this.stmt('SELECT 1 FROM main.mapping WHERE concept_id = ? AND system = ? LIMIT 1').get(id, system))
        || (sCode != null && this.stmt('SELECT 1 FROM main.mapping WHERE system = ? AND code = ? LIMIT 1').get(system, sCode)));
    }
    const ix = this._mappingIndex(system);
    if (!ix.overflow) {
      return (id != null && ix.conceptIds.has(id)) || (sCode != null && ix.targetCodes.has(sCode));
    }
    return !!((id != null && this.stmt('SELECT 1 FROM main.mapping WHERE concept_id = ? AND system = ? LIMIT 1').get(id, system))
      || (sCode != null && this._hasReverseMapUncached(ix, system, sCode)));
  }

  hasMapForCode(system, code) {
    const sCode = String(code);
    if (this.hasMappingSystemCodeIndex) {
      const id = this.idOf(sCode);
      return this.hasMap(id, system, sCode);
    }
    const ix = this._mappingIndex(system);
    if (!ix.overflow) {
      return ix.sourceCodes.has(sCode) || ix.targetCodes.has(sCode);
    }
    const id = this.idOf(sCode);
    return this.hasMap(id, system, sCode);
  }

  // ---- text -------------------------------------------------------------------------------

  textIndex() {
    if (this._textIndex === undefined) {
      const words = require('./text-index').FORMAT;
      this._textIndex = this.meta.get('ix.ix_word.format') === words ? new (require('./text-index').WordIndex)(this) : null;
    }
    return this._textIndex;
  }

  /**
   * fn(id, lang, term) for every name the file's text search reads, in concept order (meta
   * ix.ix_word.names, text-index.js searchNamesSelection)
   */
  eachSearchName(fn) {
    require('./text-index').eachSearchName(this, fn);
  }

  activeLanguages() {
    return this.db.prepare('SELECT DISTINCT language FROM main.item WHERE active = 1 AND cs_id = ?').pluck().all(this.csId);
  }
}

/** open a terminology file (opts as the Store constructor's) */
function openStore(file, opts = {}) {
  return new Store(file, opts);
}

/** @returns {Store[]} the stores that are open, for the caches page */
function storesOpen() {
  return [...openStores];
}

module.exports = { Store, openStore, storesOpen, checkFormat, FORMAT, KIND, EMPTY, VK, setKey, count, holdReadLock, primaryLang };
