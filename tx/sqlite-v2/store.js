'use strict';
// One terminology file (tx/importers/sqlite-v2/schema.sql, meta format tx-terminology/1), opened
// read-only: every SQL statement the providers, engine and terminology adapters run. The FHIR-facing
// code (provider.js, snomed.js, dialects.js, engine/) holds none.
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
const { readMeta, orderOf, FILTER_ROW_OPERATORS } = require('./meta');

const FORMAT = 'tx-terminology/1';
const USER_VERSION = 1;

const KIND = Object.freeze({ all: 1, active: 2, leaf: 3, descendants: 4, prop: 5, hasProp: 6, refset: 7 });

let ownerSeq = 0;

/** every open store and engine, for /<name>/stats */
const registry = { stores: new Set(), engines: new Set() };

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


const FILTER_OPS = new Set(FILTER_ROW_OPERATORS);
const SHAPES = new Set(['link', 'literal', 'both', 'identifier', 'record', 'union', 'item-use', 'mapping', 'reading']);
const LOOKUP = new Set(['default', 'named', 'never']);
const EXPANSION = new Set(['asked', 'always', 'never']);
const READINGS = new Set(['inactive', 'deprecated', 'notSelectable']);
// catalog columns of earlier revisions: a file that has one is a writer's mistake (README.md "property")
const REMOVED_COLUMNS = ['filterable', 'filter_ops', 'report', 'reported_as', 'named_links', 'name_any_case', 'value_any_case',
  'default_value', 'match_display', 'selects_members', 'n_rows', 'target_kind'];
// what a filter row may read besides a property code (README.md "filter")
const FILTER_READS = new Set(['concept', 'inactive', 'display', 'designations', 'grammar', '{1}']);

/**
 * property.presentation: {value?: code|string|display|coding, parts?: [description|code-display|partCode|equivalence|version]};
 * equivalence and version only on a mapping row
 */
function isPresentation(v, shape) {
  const parts = ['description', 'code-display', 'partCode'].concat(shape === 'mapping' ? ['equivalence', 'version'] : []);
  return v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every((k) => k === 'value' || k === 'parts')
    && (v.value === undefined || ['code', 'string', 'display', 'coding'].includes(v.value))
    && (v.parts === undefined || (Array.isArray(v.parts) && v.parts.every((x) => parts.includes(x))));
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
function checkFormat(db, file) {
  const name = typeof file === 'string' ? file : 'the file';
  const uv = db.pragma('user_version', { simple: true });
  const has = (t) => !!db.prepare("SELECT 1 FROM main.sqlite_master WHERE type = 'table' AND name = ?").get(t);
  const f = uv === USER_VERSION && has('meta') ? db.prepare("SELECT value FROM main.meta WHERE key = 'format'").pluck().get() : null;
  if (f === FORMAT) return;
  if (uv === 5 || (has('cs_config') && has('concept_set'))) {
    throw new Error(`${name} was built by an earlier version of the sqlite-v2 importers (the v5 schema), which this server no longer reads: `
      + 're-import it from the release with tx-import (snomed-v2, snomed-v2-from-cache, loinc-v2, loinc-v2-classic or rxnorm-v2)');
  }
  const other = has('meta') ? db.prepare("SELECT value FROM main.meta WHERE key = 'format'").pluck().get() : null;
  if (typeof other === 'string' && other.startsWith('tx-terminology/')) {
    throw new Error(`${name} is a terminology file in format ${other}; this server reads ${FORMAT}: re-import it with tx-import`);
  }
  throw new Error(`${name} is not a sqlite-v2 terminology file (no meta format ${FORMAT})`);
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
      checkFormat(this.db, file);
      this._loadMeta(!opts.db);
    } catch (e) {
      if (!opts.db) this.db.close();
      throw e;
    }
    if (!opts.unregistered) registry.stores.add(this);
  }

  close() {
    registry.stores.delete(this);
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
   * (the format's _readSets). Missing rows are empty sets. Returns Map(value -> bitmap). Nothing is
   * kept between requests: `local` is the caller's working set for one evaluation (each set read
   * once per evaluation).
   * @param {object} [stats] counters to add to (statements, rows, bytes, loaded, us)
   * @param {Map} [local] key -> bitmap already read in this evaluation
   * @param {number} [vk] the value kind (1 node, 2 literal) for a property that has both
   */
  loadSets(kind, pid, values, stats, local, vk = 0) {
    const out = new Map();
    const miss = [];
    for (const v of values) {
      const b = local && local.get(setKey(kind, pid, v, vk));
      if (b) out.set(v, b);
      else miss.push(v);
    }
    if (miss.length) {
      const t0 = stats ? process.hrtime.bigint() : 0n;
      const { q, rows } = this._readSets(kind, pid, miss, vk);
      let bytes = 0;
      const named = stats && stats.sets ? [] : null;
      for (const r of rows) {
        const b = r.bm || RoaringBitmap32.deserialize(r.data, 'portable');
        const len = r.data ? r.data.length : 0;
        bytes += len;
        out.set(r.value, b);
        if (local) local.set(setKey(kind, pid, r.value, vk), b);
        if (named) named.push({ value: r.value, card: b.size, bytes: len });
      }
      for (const v of miss) {
        if (!out.has(v)) {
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

  getSet(kind, pid, value, stats, local, vk = 0) {
    return this.loadSets(kind, pid, [value], stats, local, vk).get(value);
  }

  all(stats, local) { return this.getSet(KIND.all, 0, 0, stats, local); }
  active(stats, local) { return this.getSet(KIND.active, 0, 0, stats, local); }
  leaf(stats, local) { return this.getSet(KIND.leaf, 0, 0, stats, local); }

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
    const m = readMeta(this.meta, this.file);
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
    this._checkReading();
    this.hasFts = true;
    this.hasAcceptability = this.langRelations.size > 0;
    this.hasRank = true;
    // a concept shows a definition (the kind 1 item with preferred = 1): one probe of a partial index
    this.hasDefinitions = !!db.prepare('SELECT 1 FROM main.item WHERE kind = 1 AND preferred = 1 LIMIT 1').get();
    // identifiers accepted as codes (ICD-11 short codes, NDC 11-digit forms): one probe at open
    this.hasCodeIdentifiers = !!db.prepare('SELECT 1 FROM main.identifier WHERE resolves > 0 LIMIT 1').get();
    // children in source order: the hierarchy's links by target (ix_in, in seq order)
    this.hasLinkOrder = !!(this.hierarchy && this.hierarchy.byTarget);
  }

  /** an order member of meta order with its default (meta.js ORDER_WORDS) */
  orderWords(member) { return orderOf(this.order, member); }

  /**
   * item_use: the kinds of designation (README.md "item_use"): role fsn / synonym / display, a use
   * whose items are the values of an item-use property (as_property), the uses that give a display
   * in a requested language (language_display_rank)
   */
  _loadUses() {
    const db = this.db;
    const cols = new Set(db.prepare('PRAGMA main.table_info(item_use)').all().map((c) => c.name));
    if (cols.has('reported_as')) throw new Error(`${this.file}: item_use has the column reported_as of an earlier revision`);
    const missing = ['role', 'as_property', 'language_display_rank'].filter((c) => !cols.has(c));
    if (missing.length) throw new Error(`${this.file}: item_use lacks the columns ${missing.join(', ')}`);
    this.uses = new Map();
    const asProperty = new Map();
    for (const u of db.prepare('SELECT use_id, system, code, display, role, as_property, language_display_rank FROM main.item_use').all()) {
      if (u.role != null && !['fsn', 'synonym', 'display'].includes(u.role)) throw new Error(`${this.file}: item use ${u.code} has role ${u.role} (fsn, synonym, display or NULL)`);
      if (u.language_display_rank != null && !(Number.isSafeInteger(u.language_display_rank) && u.language_display_rank >= 0)) {
        throw new Error(`${this.file}: item use ${u.code} has language_display_rank ${u.language_display_rank}`);
      }
      const use = { id: u.use_id, system: u.system, code: u.code, display: u.display, role: u.role ?? null, asProperty: u.as_property ?? null, languageDisplayRank: u.language_display_rank ?? null };
      if (use.asProperty != null) {
        const d = this.catalog.get(use.asProperty);
        if (!d || d.shape !== 'item-use') throw new Error(`${this.file}: item use ${u.code} names as_property ${use.asProperty}, which is no item-use property`);
        if (asProperty.has(use.asProperty)) throw new Error(`${this.file}: two item uses name as_property ${use.asProperty}`);
        asProperty.set(use.asProperty, use);
        d.use = use;
      }
      this.uses.set(u.use_id, use);
    }
    for (const d of this.catalog.values()) {
      if (d.shape === 'item-use' && !d.use) throw new Error(`${this.file}: property ${d.code} has shape item-use, and no item use names it`);
    }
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
    const db = this.db;
    if (!db.prepare("SELECT 1 FROM main.sqlite_master WHERE type = 'table' AND name = 'filter'").get()) throw new Error(`${this.file}: no filter table`);
    const bad = (r, why) => new Error(`${this.file}: filter ${r.id} (${r.code ?? r.code_pattern}): ${why}`);
    const parse = (r, col) => { try { return JSON.parse(r[col]); } catch (e) { throw bad(r, `${col} is not JSON`); } };
    this.filters = [];
    for (const r of db.prepare('SELECT * FROM main.filter ORDER BY id').all()) {
      if ((r.code == null) === (r.code_pattern == null)) throw bad(r, 'exactly one of code and code_pattern must be set');
      let pattern = null;
      if (r.code_pattern != null) {
        try { pattern = new RegExp('^(?:' + r.code_pattern + ')$'); } catch (e) { throw bad(r, 'code_pattern is not a regular expression'); }
      }
      const ops = parse(r, 'operators');
      if (!(Array.isArray(ops) && ops.length && new Set(ops).size === ops.length && ops.every((o) => FILTER_OPS.has(o)))) throw bad(r, `operators ${r.operators}`);
      let reads = parse(r, 'reads');
      if (typeof reads === 'string') reads = [reads];
      if (!(Array.isArray(reads) && reads.length && reads.every((x) => typeof x === 'string' && x))) throw bad(r, `reads ${r.reads}`);
      for (const x of reads) {
        if (FILTER_READS.has(x)) {
          if (x === 'grammar' && this.grammar == null) throw bad(r, 'reads grammar, and the file has no grammar');
          if (x === '{1}' && !(pattern && /\((?!\?)/.test(r.code_pattern))) throw bad(r, 'reads {1} without a capture group');
          continue;
        }
        // (an internal row may be read: it is never a filter's name, reported or declared)
        if (!this.catalog.get(x)) throw bad(r, `reads ${x}, which is no property of the catalog`);
      }
      if (r.code != null && (this.catalog.get(r.code) || {}).internal) throw bad(r, `named by the internal property ${r.code}`);
      const allowed = r.allowed_values == null ? null : parse(r, 'allowed_values');
      if (!(allowed === null || allowed === 'codes' || (Array.isArray(allowed) && allowed.every((x) => typeof x === 'string')))) throw bad(r, `allowed_values ${r.allowed_values}`);
      if (!['any', 'exact'].includes(r.value_case)) throw bad(r, `value_case ${r.value_case}`);
      const where = r.where_literal == null ? null : parse(r, 'where_literal');
      if (where !== null) {
        if (!(where && typeof where === 'object' && !Array.isArray(where))) throw bad(r, `where_literal ${r.where_literal}`);
        for (const [k, v] of Object.entries(where)) {
          const d = this.catalog.get(k);
          if (!d || d.shape !== 'literal' || typeof v !== 'string') throw bad(r, `where_literal names ${k}, which is no literal property`);
        }
      }
      let then = null;
      if (r.then_link != null) {
        then = this.catalog.get(r.then_link);
        if (!then || !['link', 'both', 'union'].includes(then.shape)) throw bad(r, `then_link ${r.then_link} is no link property`);
      }
      this.filters.push({ id: r.id, code: r.code, pattern, anyCase: !!r.code_any_case, description: r.description ?? null, operators: ops, reads,
        allowed, prefix: r.value_prefix ?? null, exactCase: r.value_case === 'exact', asDisplay: !!r.value_as_display, where, then });
    }
    // two rows of one name have disjoint operators, or value prefixes that no value has both of
    // (then not exists, which takes no prefix): a value is read by one row
    for (let i = 0; i < this.filters.length; i++) {
      for (let j = i + 1; j < this.filters.length; j++) {
        const a = this.filters[i], b = this.filters[j];
        if (a.code == null || a.code !== b.code) continue;
        const shared = a.operators.filter((o) => b.operators.includes(o));
        if (!shared.length) continue;
        const apart = a.prefix != null && b.prefix != null && !a.prefix.startsWith(b.prefix) && !b.prefix.startsWith(a.prefix) && !shared.includes('exists');
        if (!apart) throw bad(b, `shares an operator with filter ${a.id} of the same code, and values could be read by both`);
      }
    }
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
   * conceptStatus (README.md "conceptStatus"): for each entry, the property and the meanings of each
   * value, without the readings compatibility.statusReadingsIgnored removes
   */
  _loadStatus() {
    const ignored = new Map(this.compat.statusReadingsIgnored.map((e) => [e.property, e.values]));
    this.statusReadings = [];
    for (const e of this.conceptStatus) {
      const d = this.catalog.get(e.property);
      if (!d || d.shape !== 'literal') throw new Error(`${this.file}: conceptStatus names ${e.property}, which is no literal property`);
      const ign = ignored.get(e.property) || {};
      const values = new Map();
      for (const [v, ms] of Object.entries(e.values)) {
        const left = ms.filter((x) => !(ign[v] || []).includes(x));
        if (left.length) values.set(v, new Set(left));
      }
      this.statusReadings.push({ property: d, values });
    }
    for (const e of this.compat.statusReadingsIgnored) {
      if (!this.conceptStatus.some((x) => x.property === e.property)) throw new Error(`${this.file}: compatibility.statusReadingsIgnored names ${e.property}, which conceptStatus does not`);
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
    for (const { property, values } of this.statusReadings) {
      for (const r of this.literalsOf([id], false, stats)) {
        if (r.p !== property.id) continue;
        for (const x of values.get(String(r.v)) || []) out.add(x);
      }
    }
    return out;
  }

  /**
   * Checks of the reading at open: the rows conceptStatus names have the stored sets a reading is
   * read from, and every column this reader obeys has a value it implements
   */
  _checkReading() {
    // the alias columns (README.md "Alternate codes"): identifier rows only. alias_literals is
    // {fhir code: template} (a string each; {code} is the concept's own code)
    this.aliasSchemes = [];
    for (const d of this.catalog.values()) {
      d.aliasLiterals = null;
      d.aliasParameter = null;
      d.aliasExtension = null;
      const has = ['alias_parameter', 'alias_extension', 'alias_literals'].filter((c) => d[c] != null);
      if (!has.length) continue;
      if (d.shape !== 'identifier') throw new Error(`${this.file}: property ${d.code} has ${has.join(', ')}, which only an identifier row may have`);
      if (d.alias_literals != null) {
        let v;
        try { v = JSON.parse(d.alias_literals); } catch (e) { v = null; }
        if (!(v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'string'))) {
          throw new Error(`${this.file}: property ${d.code}: alias_literals ${d.alias_literals} is not {fhir code: template}`);
        }
        d.aliasLiterals = v;
      }
      for (const [c, k] of [['alias_parameter', 'aliasParameter'], ['alias_extension', 'aliasExtension']]) {
        if (d[c] == null) continue;
        if (typeof d[c] !== 'string' || d[c] === '') throw new Error(`${this.file}: property ${d.code}: ${c} ${d[c]} is not a name`);
        d[k] = d[c];
      }
      this.aliasSchemes.push(d);
    }
    // the output parameter $validate-code reports the alias under: the server's one such parameter
    for (const d of this.aliasSchemes) {
      if (d.aliasParameter != null && d.aliasParameter !== 'classificationCode') {
        throw new Error(`${this.file}: property ${d.code} has alias_parameter ${d.aliasParameter}; this server reports an alias as the parameter classificationCode only`);
      }
    }
    if (this.aliasSchemes.filter((d) => d.aliasParameter != null).length > 1 || this.aliasSchemes.filter((d) => d.aliasExtension != null).length > 1) {
      throw new Error(`${this.file}: more than one property has alias_parameter or alias_extension`);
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
    // the catalog columns of this revision (README.md "property"): a file without them, or with a
    // column of an earlier revision, is refused
    const cols = new Set(this.db.prepare('PRAGMA main.table_info(property)').all().map((c) => c.name));
    const old = REMOVED_COLUMNS.filter((c) => cols.has(c));
    if (old.length) throw new Error(`${this.file}: property has the columns ${old.join(', ')} of an earlier revision`);
    const missing = ['fhir_code', 'also_asked_as', 'lookup', 'expansion', 'lookup_rank', 'expansion_rank', 'true_value', 'presentation', 'value_system',
      'internal', 'alias_parameter', 'alias_extension', 'alias_literals'].filter((c) => !cols.has(c));
    if (missing.length) throw new Error(`${this.file}: property lacks the columns ${missing.join(', ')}`);
    const rows = this.db.prepare('SELECT * FROM main.property WHERE cs_id = ? ORDER BY id').all(this.csId);
    this.catalog = new Map();   // code -> def (every catalog row)
    this.propsById = new Map(); // id -> def
    const bad = (r, why) => new Error(`${this.file}: property ${r.code}: ${why}`);
    for (const r of rows) {
      const def = {
        id: r.id, code: r.code, uri: r.uri, display: r.display, type: r.fhir_type || 'code', shape: r.shape,
        // the value kind: node-valued (link, union) or literal; a 'both' property is read as literal
        // unless a filter value names a node (compile.js)
        kind: NODE_SHAPES.has(r.shape) ? 'concept' : r.shape === 'record' || r.shape === 'identifier' ? r.shape : 'literal',
        subjectKind: r.subject_kind, conceptId: r.concept_id,
        isHierarchy: !!r.subsumption, closureFrom: r.closure_from, refinable: !!r.refinable,
        wildcard: !!r.wildcard, byTarget: !!r.by_target, bySubject: !!r.by_subject, ordered: !!r.ordered, role: r.role,
        attribute: !!r.refinable, // (the SNOMED CT adapters' "attribute": a row ECL refines by)
        fields: r.fields ? JSON.parse(r.fields) : null, inverseOfId: r.inverse_of, members: null, reverses: null,
        // how it is reported (README.md "property"): under fhir_code (else code), also asked for by
        // also_asked_as; lookup / expansion; ranks; a boolean where true_value is set
        fhirCode: r.fhir_code ?? null, alsoAskedAs: r.also_asked_as ? JSON.parse(r.also_asked_as) : [], trueValue: r.true_value ?? null,
        lookup: r.lookup, expansion: r.expansion, lookupRank: r.lookup_rank ?? null, expansionRank: r.expansion_rank ?? null,
        internal: !!r.internal, valueSystem: r.value_system ?? null, presentation: r.presentation ? JSON.parse(r.presentation) : null,
        alias_parameter: r.alias_parameter ?? null, alias_extension: r.alias_extension ?? null, alias_literals: r.alias_literals ?? null,
      };
      def.name = def.fhirCode || def.code;
      if (!SHAPES.has(def.shape)) throw bad(r, `shape ${def.shape}`);
      if (!LOOKUP.has(def.lookup)) throw bad(r, `lookup ${def.lookup} (default, named or never)`);
      if (!EXPANSION.has(def.expansion)) throw bad(r, `expansion ${def.expansion} (asked, always or never)`);
      for (const k of ['lookupRank', 'expansionRank']) if (def[k] != null && !(Number.isSafeInteger(def[k]) && def[k] >= 0)) throw bad(r, `${k} ${def[k]}`);
      if (def.role != null && !['language', 'status'].includes(def.role)) throw bad(r, `role ${def.role}`);
      if (def.internal && (def.lookup !== 'never' || def.expansion !== 'never')) throw bad(r, 'internal, and reported');
      if (def.shape === 'reading' && !(READINGS.has(def.code) && def.type === 'boolean')) throw bad(r, 'a reading row is inactive, deprecated or notSelectable, of type boolean');
      if (!(Array.isArray(def.alsoAskedAs) && def.alsoAskedAs.every((x) => typeof x === 'string' && x))) throw bad(r, `also_asked_as ${r.also_asked_as}, not a list of names`);
      if (def.presentation !== null && !isPresentation(def.presentation, def.shape)) throw bad(r, `presentation ${r.presentation}`);
      this.catalog.set(def.code, def);
      this.propsById.set(def.id, def);
    }
    for (const [a, c] of this.db.prepare('SELECT parent_id, child_id FROM main.property_member ORDER BY parent_id, child_id').raw().all()) {
      const p = this.propsById.get(a), m = this.propsById.get(c);
      if (p && m) (p.members || (p.members = [])).push(m);
    }
    const stored = (d) => (d.members ? d.members.flatMap(stored) : [d]);
    for (const d of this.catalog.values()) {
      if (d.inverseOfId != null) d.reverses = stored(this.propsById.get(d.inverseOfId));
      // a union of identifier rows is read as they are, by value (RxNorm AUI:<name>); a union
      // with no members has no statements
      if (d.shape === 'union') {
        const all = d.members ? stored(d) : [];
        if (all.length && all.every((m) => m.shape === 'identifier')) d.kind = 'identifier';
        else if (all.some((m) => m.shape === 'identifier')) throw new Error(`${this.file}: property ${d.code}: a union of identifier and other rows`);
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
    const status = [...this.catalog.values()].filter((d) => d.role === 'status');
    if (status.length > 1) throw new Error(`${this.file}: more than one property with role status`);
    if (status.length && status[0].shape !== 'literal') throw new Error(`${this.file}: the status property ${status[0].code} is not a literal`);
    this.statusProp = status[0] || null;
    // an ordered list property (LOINC Answer): a list's members are its targets in seq order
    this.listProp = [...this.catalog.values()].find((d) => d.ordered && d.shape === 'link') || null;
  }

  /** the inverse rows: [{code, reverses (the stored properties reversed)}] */
  inverses() { return [...this.catalog.values()].filter((d) => d.reverses); }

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

  hierarchyOrderOf(id) {
    if (this._hierOrder === undefined) this._hierOrder = require('./orders').hierarchyOrder(this);
    return this._hierOrder ? this._hierOrder.of(id) : null;
  }

  /** the source order of a concept's active links ("property:group:target" -> seq) */
  linkSeqFrom(id) {
    if (!this.hasLinkOrder) return null;
    const m = new Map();
    for (const [p, g, t, seq] of this.stmt('SELECT property_id, group_id, target_id, seq FROM main.link WHERE subject_id = +? AND active = 1 AND seq IS NOT NULL').raw().all(id)) m.set(p + ':' + g + ':' + t, seq);
    return m;
  }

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

  idOfNoCase(code) {
    const r = this.stmt('SELECT id FROM main.concept WHERE cs_id = +? AND code = ? COLLATE NOCASE LIMIT 1').pluck().get(this.csId, code);
    return r ?? null;
  }

  codesInRange(low, high) {
    return this.stmt('SELECT id, code FROM main.concept WHERE cs_id = +? AND code >= ? AND code < ?').raw().all(this.csId, low, high);
  }

  /** identifiers accepted as codes (resolves > 0) with a value in [low, high): [[concept id, value]] */
  identifierCodesInRange(low, high) {
    return this.stmt('SELECT subject_id, value FROM main.identifier WHERE resolves > 0 AND value >= ? AND value < ? AND subject_id <= ?').raw().all(low, high, this.hi);
  }

  codesUpToLength(n) {
    return this.stmt('SELECT id, code FROM main.concept WHERE cs_id = +? AND length(code) <= ?').raw().all(this.csId, n);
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
   * onlyUse, withAcc: acc = "refset:acceptability,..." from the language relations), and
   * withExternalId: sctid, the item's source id (a description SCTID) as text.
   */
  designationRows(ids, stats, opts = {}) {
    const out = new Map();
    if (!ids.length) return out;
    const skip = (opts.skipUses || []).map(Number);
    const useCond = opts.onlyUse != null ? `AND use_id = ${Number(opts.onlyUse)}` : skip.length ? `AND (use_id IS NULL OR use_id NOT IN (${skip.join(',')}))` : '';
    const one = ids.length === 1;
    const q = this.stmt(`SELECT id, concept_id, language, use_id, text, active, preferred, rank${opts.withExternalId ? ', CAST(external_id AS TEXT)' : ''} FROM main.item
      WHERE concept_id ${one ? '= +?' : 'IN (SELECT value FROM json_each(?))'} AND cs_id = ${this.csId} AND (kind = 0 OR use_id IS NOT NULL) ${useCond} ORDER BY id`).raw(true);
    const rows = q.all(one ? ids[0] : json(ids));
    let l = null, lid = null;
    for (const r of rows) {
      if (r[1] !== lid) {
        lid = r[1];
        l = out.get(lid);
        if (!l) out.set(lid, l = []);
      }
      l.push({ id: r[0], language: r[2], use: r[3] != null ? this.uses.get(r[3]) : null, term: r[4], active: !!r[5], preferred: !!r[6], acc: null, rank: r[7],
        ...(opts.withExternalId ? { sctid: r[8] } : {}) });
    }
    if (stats) count(stats, this, q, rows.length);
    if (opts.withAcc && this.hasAcceptability) {
      const items = [];
      for (const list of out.values()) for (const d of list) items.push(d.id);
      const acc = this._acceptability(items, stats);
      for (const list of out.values()) for (const d of list) { const a = acc.get(d.id); d.acc = a ? a.map(([r, v]) => r + ':' + v).join(',') : null; }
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
      const rows = q.all(json(subjects), pid, id);
      if (stats) count(stats, this, q, rows.length);
      out.push(...rows);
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

  sequenceIn(pairs) {
    const out = new Map();
    if (!pairs.length || !this.listProp) return out;
    const rows = this.stmt("SELECT l.target_id, l.seq FROM json_each(?) j JOIN main.link l ON l.subject_id = json_extract(j.value, '$[0]') AND l.property_id = ? AND l.group_id = 0 AND l.target_id = json_extract(j.value, '$[1]') AND l.active = 1")
      .raw().all(JSON.stringify(pairs), this.listProp.id);
    for (const [m, s] of rows) if (!out.has(m) || s < out.get(m)) out.set(m, s);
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
    } else if (opts.targetIn) {
      const t = JSON.stringify(opts.targetIn);
      rows = this.stmt(`SELECT subject_id, target_id, fields FROM main.record WHERE relation_id = ? AND active = 1 AND subject_id <= ?
        AND target_id IN (SELECT value FROM json_each(?)) ORDER BY subject_id, seq`).raw().all(rel.id, this.hi, t);
      if (onItems) {
        rows = rows.concat(this.stmt(`SELECT i.concept_id, r.target_id, r.fields FROM main.record r JOIN main.item i ON i.id = r.subject_id
          WHERE r.relation_id = ? AND r.active = 1 AND r.subject_id > ? AND r.target_id IN (SELECT value FROM json_each(?))
          ORDER BY i.concept_id, r.subject_id, r.seq`).raw().all(rel.id, this.hi, t));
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

  conceptsWithScheme(schemeId) {
    const d = this.schemes.get(schemeId);
    if (!d) return [];
    return this.stmt('SELECT DISTINCT subject_id FROM main.identifier WHERE property_id = ? ORDER BY 1').pluck().all(d.id);
  }

  hasAlternateIds() { return this.schemes.size > 0 && !!this.stmt('SELECT 1 FROM main.identifier LIMIT 1').get(); }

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

  mapsTo(system, code) {
    return this.stmt('SELECT c.code, c.display, m.display AS source_display, m.relationship AS equivalence FROM main.mapping m JOIN main.concept c ON c.id = m.concept_id WHERE m.system = ? AND m.code = ? ORDER BY c.code').all(system, code);
  }

  hasMap(id, system, code) {
    return !!((id != null && this.stmt('SELECT 1 FROM main.mapping WHERE concept_id = ? AND system = ? LIMIT 1').get(id, system))
      || this.stmt('SELECT 1 FROM main.mapping WHERE system = ? AND code = ? LIMIT 1').get(system, code));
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

  searchNames(ids, fn) {
    return require('./text-index').searchNamesOf(this, ids, fn);
  }

  activeLanguages() {
    return this.db.prepare('SELECT DISTINCT language FROM main.item WHERE active = 1 AND cs_id = ?').pluck().all(this.csId);
  }
}

/** open a terminology file (opts as the Store constructor's) */
function openStore(file, opts = {}) {
  return new Store(file, opts);
}

module.exports = { Store, openStore, checkFormat, FORMAT, KIND, EMPTY, VK, setKey, registry, count, holdReadLock, primaryLang };
