'use strict';

// Generic builder for the terminology file (schema.sql). No terminology knowledge here.
//
// An importer names concepts by code and gets back a handle; items (terms, definitions, atoms)
// hang off a concept and also get a handle. Statements (link, literal, identifier, record) take
// node handles, so any of them can be about a concept or an item. Facts are staged with
// provisional handles in a scratch SQLite file. The FHIR reading of the system (tx/sqlite-v2/README.md:
// the reading columns of the catalog, item_use roles, the filter rows, meta conceptStatus, order,
// search, version, ...) is data the importer declares with reading(); the builder writes it. finish():
//   0. writes the reading's meta keys, adds its new catalog rows (item-use, mapping), and derives
//      concept.active from meta conceptStatus when some value there means inactive (README.md
//      "Concept status": active = 0 exactly for the concepts whose readings contain inactive);
//   1. numbers concepts (sqlite-v2/numbering.js: active first, depth-first over the subsumption
//      links, siblings by sort key) -> ids 1..N, then items N+1.. in (concept, arrival) order;
//   2. rewrites every staged fact to final ids, in key order, into the destination;
//      item.rank (derived) from the role 'language' relations and meta displayContexts;
//   3. fills the catalog's computed fields (subject_kind; shape 'union' for a link row with members
//      and no rows of its own) from the rows, by_target (hierarchy or refinable) and by_subject
//      (every identifier row) unless the importer set them; the reading's rules for the catalog's
//      reading columns, its item_use rows and its filter rows;
//   4. builds the ix_* tables (indexes.js, which reads fact tables only);
//   5. writes meta (format, provenance), ANALYZE (sqlite_stat1 only: analyze()), finishes the file
//      (finishFile: checks every meta key against the list this builder knows) and VACUUMs (unless
//      the importer still writes derived-by-importer rows: then it calls vacuumFile() after them,
//      which finishes the file).
//
// Handles: a concept is its 0-based arrival index (>= 0); an item is -(its staging row id) (< 0).

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('../../../library/sql/better-sqlite3');
const { numberConcepts } = require('../sqlite-v2/numbering');
const { buildIndexes } = require('./indexes');
const { readMeta, WRITTEN_FEATURES, FILTER_ROW_OPERATORS } = require('../../sqlite-v2/meta');
const { computeIntegrity, integrityValue } = require('../../sqlite-v2/integrity');

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const FORMAT = 'tx-terminology/1';
// PRAGMA user_version of a file in this format (the earlier sqlite-v2 schema wrote 5), so a reader can
// tell an old file before reading any table
const USER_VERSION = 1;
const COMMIT_EVERY = 100000;
const SHAPES = new Set(['link', 'literal', 'both', 'identifier', 'record', 'union', 'item-use', 'mapping', 'reading']);
/** the shapes without rows of their own (README.md "property"): rows a reading adds */
const READING_SHAPES = new Set(['item-use', 'mapping', 'reading']);
const ROLES = new Set(['language', 'status']);
const USE_ROLES = new Set(['fsn', 'synonym', 'display']);
const LOOKUP = new Set(['default', 'named', 'never']);
const EXPANSION = new Set(['asked', 'always', 'never']);
const READING_CODES = new Set(['inactive', 'deprecated', 'notSelectable']);
/** property spec keys of an earlier revision: refused, so an importer that still states one is caught */
const REMOVED_SPEC = ['filterable', 'filterOps', 'report', 'reportedAs', 'namedLinks', 'nameAnyCase', 'valueAnyCase',
  'defaultValue', 'matchDisplay', 'selectsMembers'];
/** the reading columns a property spec (or a rule of reading().rows) may set: spec key -> column */
const READING_COLUMNS = {
  fhirCode: 'fhir_code', alsoAskedAs: 'also_asked_as', lookup: 'lookup', expansion: 'expansion', lookupRank: 'lookup_rank',
  expansionRank: 'expansion_rank', trueValue: 'true_value', internal: 'internal', aliasParameter: 'alias_parameter',
  aliasExtension: 'alias_extension', aliasLiterals: 'alias_literals',
};
/** property columns of an earlier revision: a file of this revision has none of them */
const REMOVED_COLUMNS = ['filterable', 'filter_ops', 'report', 'reported_as', 'named_links', 'name_any_case', 'value_any_case',
  'default_value', 'match_display', 'selects_members', 'n_rows', 'target_kind'];
/** what a filter row may read besides a property code (README.md "filter") */
const FILTER_READS = new Set(['concept', 'inactive', 'display', 'designations', 'grammar', '{1}']);
/**
 * a source id that is a canonical decimal integer is stored as INTEGER. Bound as a BigInt:
 * better-sqlite3 binds every JS number as REAL, which an untyped column keeps (and CAST AS TEXT
 * then gives '220306011.0')
 */
function externalIdValue(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'bigint') return v;
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v) || v < 0) throw new Error(`external id ${v}: a number must be a safe non-negative integer (pass the source text)`);
    return BigInt(v);
  }
  const t = String(v);
  if (!/^(0|[1-9][0-9]{0,18})$/.test(t)) return t;
  const b = BigInt(t);
  return b > 9223372036854775807n ? t : b;
}
const LITERAL_TYPES = new Set(['code', 'Coding', 'string', 'integer', 'decimal', 'boolean', 'dateTime']);

/** the sections of schema.sql: { facts, factIndexes, ix } */
function schemaSections() {
  const ddl = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const part = (name) => {
    const m = ddl.split(/^-- @(facts|fact-indexes|ix)\s*$/m);
    const i = m.indexOf(name);
    if (i < 0) throw new Error(`schema.sql: no @${name} section`);
    return m[i + 1];
  };
  return { facts: part('facts'), factIndexes: part('fact-indexes'), ix: part('ix') };
}

class TerminologyBuilder {
  /** @param {string} dest @param {object} [options] { overwrite, log, importer } */
  constructor(dest, options = {}) {
    this.dest = path.resolve(dest);
    this.log = options.log || (() => {});
    this.importer = options.importer || 'unknown';
    this.t0 = Date.now();
    this.timings = {};
    if (fs.existsSync(this.dest)) {
      if (!options.overwrite) throw new Error(`Destination exists: ${this.dest} (use overwrite)`);
      fs.rmSync(this.dest, { force: true });
    }
    fs.mkdirSync(path.dirname(this.dest), { recursive: true });
    this.stagePath = `${this.dest}.stage`;
    fs.rmSync(this.stagePath, { force: true });
    this.st = new Database(this.stagePath);
    this.st.pragma('journal_mode = OFF');
    this.st.pragma('synchronous = OFF');
    this.st.pragma('cache_size = -200000');
    this.st.exec(`
      CREATE TABLE s_item (id INTEGER PRIMARY KEY, concept INTEGER, kind INTEGER, external_id, cs_id INTEGER,
        language TEXT, use_id INTEGER, text TEXT, active INTEGER, preferred INTEGER, rank INTEGER);
      CREATE TABLE s_link (subject INTEGER, prop INTEGER, grp INTEGER, target INTEGER, active INTEGER, seq INTEGER);
      CREATE TABLE s_literal (subject INTEGER, prop INTEGER, grp INTEGER, value, active INTEGER, seq INTEGER);
      CREATE TABLE s_identifier (prop INTEGER, value, subject INTEGER, resolves INTEGER);
      CREATE TABLE s_record (id INTEGER PRIMARY KEY, relation INTEGER, subject INTEGER, target INTEGER, active INTEGER, fields TEXT);
      CREATE TABLE s_mapping (concept INTEGER, prop INTEGER, system TEXT, version TEXT, code TEXT, display TEXT, relationship TEXT);
      CREATE TABLE s_value_label (prop INTEGER, value, display TEXT);
    `);
    const p = (sql) => this.st.prepare(sql);
    this.ins = {
      item: p('INSERT INTO s_item (concept, kind, external_id, cs_id, language, use_id, text, active, preferred, rank) VALUES (?,?,?,?,?,?,?,?,?,?)'),
      link: p('INSERT INTO s_link VALUES (?,?,?,?,?,?)'),
      literal: p('INSERT INTO s_literal VALUES (?,?,?,?,?,?)'),
      identifier: p('INSERT INTO s_identifier VALUES (?,?,?,?)'),
      record: p('INSERT INTO s_record (relation, subject, target, active, fields) VALUES (?,?,?,?,?)'),
      mapping: p('INSERT INTO s_mapping VALUES (?,?,?,?,?,?,?)'),
      valueLabel: p('INSERT INTO s_value_label VALUES (?,?,?)'),
    };
    this.pending = 0;
    this.st.exec('BEGIN');

    this.systems = [];            // cs_id - 1 -> spec; cs_id 1 is the served system
    this.codes = [];
    this.index = new Map();
    this.conceptCs = [];
    this.active = [];
    this.display = [];
    this.sortKey = [];
    this.properties = [];         // id - 1 -> def
    this.propertyByKey = new Map(); // cs_id|code -> def
    this.members = [];
    this.uses = new Map();
    this.meta = new Map();
    this.sources = [];
    this.counts = {};
  }

  _tick() { if (++this.pending >= COMMIT_EVERY) { this.st.exec('COMMIT; BEGIN'); this.pending = 0; } }
  _count(name) { this.counts[name] = (this.counts[name] || 0) + 1; }

  // ---- release ---------------------------------------------------------------------------

  /**
   * A code system row. The first one is the served system (cs_id 1); later ones are sources that
   * only contribute items (served = 0). Returns the cs_id.
   * { uri, version, name, title, description, releaseDate, content, caseSensitive, hierarchyMeaning, defaultLanguage,
   *   compositional, resource }
   */
  codeSystem(spec) {
    if (!spec.uri || spec.version == null) throw new Error('codeSystem: uri and version are required');
    this.systems.push({ content: 'complete', ...spec, served: this.systems.length === 0 ? 1 : 0 });
    return this.systems.length;
  }

  /**
   * The system's FHIR reading (tx/sqlite-v2/README.md), as data; one call, before finish().
   * {
   *   meta: {key: JSON value}: conceptStatus, expansionLimits, order, search, version,
   *     implicitValueSets, implicitMaps, grammar, compatibility;
   *   associations: [{relation, equivalence, relationship}]: implicitMaps.associations entries, kept
   *     for the relations the file has (a record relation of that code with rows);
   *   rows: [rule]: the reading columns of the catalog rows a rule selects ({code} | {codes} | {shape}
   *     | {shapes} | {codeContains} | {valueSystem}, then any of fhirCode, alsoAskedAs, lookup,
   *     expansion, lookupRank, expansionRank, trueValue, internal, aliasParameter, aliasExtension,
   *     aliasLiterals); the first rule that selects a row applies, over what property() gave it;
   *   newProperties: [{code, shape: 'item-use' | 'mapping' | 'reading', fhirType, presentation}]: catalog rows after
   *     the importer's (an item-use row only where a use of the file names it in uses);
   *   uses: [{code, role, asProperty, languageDisplayRank}]: item_use columns of the uses of that code;
   *   filters: [row | {each: selector, except, operators, reads, codeAnyCase, valuePrefix, linksAsDisplay,
   *     labelsAsDisplay}]: the filter rows in order; a row is {code | codePattern, operators, reads,
   *     codeAnyCase, description, allowedValues, valuePrefix, valueCase, valueAsDisplay, whereLiteral,
   *     thenLink}; `each` makes one row per catalog row the selector names (property id order; not
   *     internal, not record), named by that row and reading it, or (reads: a template with {code},
   *     the row's code) the catalog row the template names (RxNorm `AUI:{code}`);
   *   mappingsByImplicitMaps: true: a mapping row without a property gets the mapping-shape row named
   *     by the key of the implicitMaps.maps entry of its system
   * }
   */
  reading(r) {
    if (this._reading) throw new Error('reading() is called once');
    const known = ['meta', 'associations', 'rows', 'newProperties', 'uses', 'filters', 'mappingsByImplicitMaps'];
    for (const k of Object.keys(r)) if (!known.includes(k)) throw new Error(`reading: unknown member ${k}`);
    for (const rule of r.rows || []) checkReadingColumns(rule, `reading rule ${JSON.stringify(selectorOf(rule))}`);
    for (const p of r.newProperties || []) {
      if (!READING_SHAPES.has(p.shape)) throw new Error(`reading: new property ${p.code}: shape ${p.shape} (item-use, mapping or reading)`);
    }
    for (const u of r.uses || []) {
      if (u.role != null && !USE_ROLES.has(u.role)) throw new Error(`reading: item use ${u.code}: bad role ${u.role}`);
    }
    this._reading = r;
  }

  /** a release fact without a column (displayContexts, moduleDependencies, ...): JSON for objects */
  setMeta(key, value) {
    this.meta.set(key, value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value));
  }

  addSource(filePath) {
    const st = fs.statSync(filePath);
    if (st.isDirectory()) { for (const e of fs.readdirSync(filePath).sort()) this.addSource(path.join(filePath, e)); return; }
    this.sources.push({ path: filePath, size: st.size });
  }

  // ---- catalog ---------------------------------------------------------------------------

  /**
   * A catalog row; returns its id (an existing (cs, code) returns the existing id, which must have
   * the same shape). { code, cs = 1, uri, display, shape, fhirType, concept (handle), subsumption,
   * closureFrom, refinable, wildcard, inverseOf (may name a union row), byTarget (default:
   * subsumption or refinable; being named by inverseOf does not imply it), bySubject (shape
   * identifier: its rows are read by subject, ix_by_subject; default true), ordered (link.seq orders
   * a subject's targets and the order is part of the answer), fields ([{name, type, target}]: record
   * shape), role (NULL, 'language': a record relation on items that ranks displays, by meta
   * displayContexts; 'status': the literal that holds the concept's status text), presentation,
   * valueSystem; the reading columns (README.md "property"): fhirCode, alsoAskedAs, lookup,
   * expansion, lookupRank, expansionRank, trueValue, internal, aliasParameter, aliasExtension,
   * aliasLiterals (a rule of reading().rows that selects the row applies over these) }
   */
  property(spec) {
    const cs = spec.cs || 1;
    const key = `${cs}|${spec.code}`;
    const known = this.propertyByKey.get(key);
    if (known) {
      if (known.shape !== spec.shape) throw new Error(`property ${spec.code}: shape ${known.shape}, not ${spec.shape}`);
      return known.id;
    }
    const old = REMOVED_SPEC.filter((k) => spec[k] !== undefined);
    if (old.length) throw new Error(`property ${spec.code}: ${old.join(', ')} belong to an earlier revision (the filter rows and reading columns of reading() replace them)`);
    if (!SHAPES.has(spec.shape)) throw new Error(`property ${spec.code}: bad shape ${spec.shape}`);
    if (spec.role != null && !ROLES.has(spec.role)) throw new Error(`property ${spec.code}: bad role ${spec.role}`);
    if (spec.role === 'language' && (spec.shape !== 'record' || !(spec.fields || []).some((f) => f.target))) {
      throw new Error(`property ${spec.code}: a language relation is a record with a target column (the acceptability)`);
    }
    if (spec.role === 'status' && spec.shape !== 'literal') throw new Error(`property ${spec.code}: the status role is for a literal property`);
    if (spec.bySubject != null && spec.shape !== 'identifier') throw new Error(`property ${spec.code}: bySubject is for shape identifier`);
    if ((spec.shape === 'literal' || spec.shape === 'both') && !LITERAL_TYPES.has(spec.fhirType)) {
      throw new Error(`property ${spec.code}: bad fhirType ${spec.fhirType}`);
    }
    checkReadingColumns(spec, `property ${spec.code}`);
    if (spec.shape !== 'identifier' && ['aliasParameter', 'aliasExtension', 'aliasLiterals'].some((k) => spec[k] != null)) {
      throw new Error(`property ${spec.code}: alias columns are for identifier rows`);
    }
    const def = {
      id: this.properties.length + 1, cs, code: spec.code, uri: spec.uri ?? null, display: spec.display ?? null,
      concept: spec.concept ?? null, shape: spec.shape, role: spec.role ?? null, fhirType: spec.fhirType ?? null,
      subsumption: spec.subsumption ? 1 : 0, closureFrom: spec.closureFrom ?? null,
      refinable: spec.refinable ? 1 : 0, wildcard: spec.wildcard ? 1 : 0,
      inverseOf: spec.inverseOf ?? null, byTarget: spec.byTarget == null ? null : (spec.byTarget ? 1 : 0),
      bySubject: spec.shape === 'identifier' && spec.bySubject !== false ? 1 : 0,
      ordered: spec.ordered ? 1 : 0,
      fields: spec.fields ? JSON.stringify(spec.fields) : null,
      valueSystem: spec.valueSystem ?? null,
      presentation: spec.presentation ? JSON.stringify(spec.presentation) : null,
      reading: readingColumns(spec),
      // record shape: positions in record.fields (the non-target columns) that hold node handles
      nodeCols: spec.fields ? spec.fields.filter((f) => !f.target).map((f, i) => ((f.type === 'c' || f.type === 'n') ? i : -1)).filter((i) => i >= 0) : [],
    };
    this.properties.push(def);
    this.propertyByKey.set(key, def);
    return def.id;
  }

  propertyId(code, cs = 1) { const d = this.propertyByKey.get(`${cs}|${code}`); return d ? d.id : undefined; }

  /** the property whose explicit pairs are this (subsumption) property's closure, set after both exist */
  setClosureFrom(property, from) { this.properties[property - 1].closureFrom = from; }

  /** the parent property is the union of the child (property_member) */
  propertyMember(parent, child) { this.members.push([parent, child]); }

  // ---- nodes -----------------------------------------------------------------------------

  /** a concept; returns its handle. Re-adding a code returns the existing handle. */
  concept(code, { cs = 1, active = true, display = null, sortKey = 0 } = {}) {
    const known = this.index.get(code);
    if (known !== undefined) return known;
    if (cs !== 1) throw new Error('concepts belong to the served system (cs 1)');
    const i = this.codes.length;
    this.codes.push(code);
    this.index.set(code, i);
    this.conceptCs.push(cs);
    this.active.push(active ? 1 : 0);
    this.display.push(display);
    this.sortKey.push(sortKey);
    return i;
  }

  idx(code) { return this.index.get(code); }
  setActive(i, active) { this.active[i] = active ? 1 : 0; }
  setDisplay(i, display) { this.display[i] = display; }
  setSortKey(i, key) { this.sortKey[i] = key; }

  /**
   * fn(db, n): writes fact rows an importer derives from the final rows (final ids, item.rank), after
   * the facts are rewritten and before the catalog and the indexes are computed from them
   */
  deriveFacts(fn) {
    (this.derivers || (this.derivers = [])).push(fn);
  }

  /** an item_use coding; returns its use_id */
  use({ system = null, code, display = null }) {
    const k = `${system || ''}|${code}`;
    let u = this.uses.get(k);
    if (!u) this.uses.set(k, u = { id: this.uses.size + 1, system, code, display });
    return u.id;
  }

  /**
   * An item below a concept; returns its handle (< 0), or null for an empty text.
   * { kind = 0, externalId, cs = 1, language, use ({system, code, display} or a use_id), text, active, preferred, rank }
   */
  item(concept, { kind = 0, externalId = null, cs = 1, language = null, use = null, text, active = true, preferred = false, rank = null }) {
    if (text === null || text === undefined || text === '') return null;
    if (!(concept >= 0)) throw new Error('item: the concept handle is required');
    const useId = use == null ? null : typeof use === 'number' ? use : this.use(use);
    const id = this.ins.item.run(concept, kind, externalIdValue(externalId), cs, language, useId, text, active ? 1 : 0, preferred ? 1 : 0, rank).lastInsertRowid;
    this._count('items');
    this._tick();
    return -Number(id);
  }

  /** change an item's preferred flag (the importer decides after reading, e.g. the definition shown) */
  setItemPreferred(handle, preferred) {
    if (!(handle < 0)) throw new Error('setItemPreferred: an item handle is required');
    if (!this._setPref) this._setPref = this.st.prepare('UPDATE s_item SET preferred = ? WHERE id = ?');
    this._setPref.run(preferred ? 1 : 0, -handle);
    this._tick();
  }

  // ---- statements ------------------------------------------------------------------------

  link(subject, property, target, { group = 0, active = true, seq = null } = {}) {
    this.ins.link.run(subject, property, group, target, active ? 1 : 0, seq);
    this._count('links');
    this._tick();
  }

  /** seq: the value's source order among the subject's values of the property (order.literals stored) */
  literal(subject, property, value, { group = 0, active = true, seq = null } = {}) {
    if (value === null || value === undefined || value === '') return;
    this.ins.literal.run(subject, property, group, this._typed(property, value), active ? 1 : 0, seq);
    this._count('literals');
    this._tick();
  }

  /**
   * a value -> subject statement. resolves: 0 not a code; 1 an alias, accepted as a code and answered
   * with the subject's own code; 2 a code in its own right, answered as written
   */
  identifier(property, value, subject, { resolves = 0 } = {}) {
    const r = resolves === true ? 1 : resolves === false ? 0 : resolves;
    if (r !== 0 && r !== 1 && r !== 2) throw new Error(`identifier ${value}: resolves is 0, 1 or 2`);
    this.ins.identifier.run(property, externalIdValue(value), subject, r);
    this._count('identifiers');
    this._tick();
  }

  /**
   * a record row; seq is its arrival order within the relation. target: a node handle.
   * fields: the values of the relation's non-target columns (property.fields order). In a node
   * column (type c / n) a number is a node handle (rewritten to the node id at finish); a string
   * is kept as it is (a source code that is not a node of this file).
   */
  record(relation, subject, { target = null, active = true, fields = null } = {}) {
    this.ins.record.run(relation, subject, target, active ? 1 : 0, fields ? JSON.stringify(fields) : null);
    this._count('records');
    this._tick();
  }

  /** the display of a literal value of a property (value_label) */
  valueLabel(property, value, display) {
    this.ins.valueLabel.run(property, this._typed(property, value), display);
  }

  mapping(concept, { property = null, system, version = null, code, display = null, relationship }) {
    this.ins.mapping.run(concept, property, system, version, code, display, relationship);
    this._count('mappings');
    this._tick();
  }

  _typed(property, value) {
    const def = this.properties[property - 1];
    switch (def.fhirType) {
      case 'integer': case 'decimal': {
        const n = Number(value);
        if (Number.isNaN(n)) throw new Error(`property ${def.code}: '${value}' is not a number`);
        return n;
      }
      case 'boolean':
        return (value === true || value === 'true' || value === '1' || value === 1 || value === 'Y') ? 1 : 0;
      default:
        return String(value);
    }
  }

  // ---- final stage -----------------------------------------------------------------------

  _record(name, t, r) {
    const rec = { s: (Date.now() - t) / 1000, peakRssMiB: Math.round(process.resourceUsage().maxRSS / 1024) };
    if (typeof r === 'number') rec.rows = r;
    this.timings[name] = rec;
    this.log(`  ${name}: ${rec.s.toFixed(1)} s${rec.rows !== undefined ? `, ${rec.rows.toLocaleString()} rows` : ''}, peak RSS ${rec.peakRssMiB} MiB`);
  }

  _time(name, fn) { const t = Date.now(); const r = fn(); this._record(name, t, r); return r; }

  async stage(name, fn) { const t = Date.now(); const r = await fn(); this._record(name, t, typeof r === 'number' ? r : undefined); return r; }

  /**
   * record rows to final ids, in SQL: subject and target through the node map, the node columns of
   * fields (property nodeCols: a JSON number there is a node handle) with json_set; seq = arrival
   * order within the relation. One statement per relation, in relation order, so rows go in
   * key order.
   */
  _rewriteRecords(db) {
    db.exec('CREATE INDEX st.s_record_relation ON s_record(relation, id)');
    const rels = db.prepare('SELECT DISTINCT relation FROM st.s_record ORDER BY 1').pluck().all();
    let n = 0;
    for (const rel of rels) {
      const def = this.properties[rel - 1];
      const cols = (def && def.nodeCols) || [];
      // each node column from the staged row: its node id where it is a handle, else as it is
      const f = cols.length ? `json_set(r.fields, ${cols.map((i) => `'$[${i}]', CASE WHEN json_type(r.fields, '$[${i}]') = 'integer'
          THEN (SELECT new FROM st.s_node WHERE old = json_extract(r.fields, '$[${i}]')) ELSE json_extract(r.fields, '$[${i}]') END`).join(', ')})` : 'r.fields';
      n += db.prepare(`INSERT INTO record SELECT r.relation, m.new,
          row_number() OVER (ORDER BY r.id) - 1, mt.new, r.active, ${f}
        FROM st.s_record r JOIN st.s_node m ON m.old = r.subject LEFT JOIN st.s_node mt ON mt.old = r.target
        WHERE r.relation = ? ORDER BY 2, 3`).run(rel).changes;
    }
    return n;
  }

  /**
   * item.rank (derived), from the relations with role 'language' and meta displayContexts
   * ({relations, preferred, use}): 0 an item whose target is `preferred` in one of
   * `relations`, 1 Preferred in another language relation, 2 any other. Only items of `use`
   * ({system, code}) rank 0 or 1, when it is set (SNOMED CT: synonyms; an FSN is Preferred too, but
   * is not a display). Without language relations: the rank the importer gave.
   * Returns the SQL expression for item.rank over staged s_item i and the join it needs.
   */
  _stageRank(db) {
    const lang = this.properties.filter((p) => p.role === 'language');
    if (!lang.length) return { expr: 'i.rank', join: '' };
    // meta displayContexts = {relations: [codes, in order], preferred: <target code>, use: {system, code}}
    const dc = JSON.parse(this.meta.get('displayContexts') || '{}');
    const contexts = (dc.relations || []).map(String);
    if (dc.preferred == null) throw new Error('meta displayContexts: no preferred target for the language relations');
    const t = this.index.get(String(dc.preferred));
    db.exec('CREATE TABLE st.s_pref (relation INTEGER PRIMARY KEY, target INTEGER, display INTEGER)');
    const ins = db.prepare('INSERT INTO st.s_pref VALUES (?, ?, ?)');
    if (t !== undefined) for (const p of lang) ins.run(p.id, t, contexts.includes(p.code) ? 1 : 0);
    db.exec(`CREATE TABLE st.s_rank (item INTEGER PRIMARY KEY, flag INTEGER NOT NULL);
      INSERT INTO st.s_rank SELECT -r.subject, max(CASE WHEN p.display = 1 THEN 2 ELSE 1 END) FROM st.s_record r
        JOIN st.s_pref p ON p.relation = r.relation AND p.target = r.target WHERE r.active = 1 AND r.subject < 0 GROUP BY r.subject`);
    const du = dc.use || null;
    const u = du ? this.uses.get(`${du.system || ''}|${du.code}`) : null;
    const useCond = du ? `i.use_id IS NOT ${u ? u.id : 'NULL'}` : '0';
    return { expr: `CASE WHEN ${useCond} THEN 2 WHEN rk.flag = 2 THEN 0 WHEN rk.flag = 1 THEN 1 ELSE 2 END`, join: 'LEFT JOIN st.s_rank rk ON rk.item = i.id' };
  }

  /**
   * concept.active from meta conceptStatus (README.md "Concept status"), when some value there
   * means inactive: 0 exactly for the concepts whose status literals (active or not) have a value
   * that means inactive, after compatibility.statusReadingsIgnored. Returns {inactive, changed}
   * (changed: concepts whose importer flag differed), or null: concept.active is the importer's.
   */
  _deriveActive() {
    const cs = this.meta.has('conceptStatus') ? JSON.parse(this.meta.get('conceptStatus')) : [];
    if (!cs.some((e) => Object.values(e.values || {}).some((m) => m.includes('inactive')))) return null;
    const compat = this.meta.has('compatibility') ? JSON.parse(this.meta.get('compatibility')) : {};
    const ignored = new Map((compat.statusReadingsIgnored || []).map((e) => [e.property, e.values || {}]));
    const n = this.codes.length;
    const inactive = new Uint8Array(n);
    const q = this.st.prepare(`SELECT DISTINCT subject FROM s_literal WHERE prop = ? AND subject >= 0
      AND CAST(value AS TEXT) IN (SELECT value FROM json_each(?))`).pluck();
    for (const e of cs) {
      const ign = ignored.get(e.property) || {};
      const values = Object.entries(e.values).filter(([v, ms]) => ms.includes('inactive') && !(ign[v] || []).includes('inactive')).map(([v]) => v);
      if (!values.length) continue;
      const d = this.propertyByKey.get(`1|${e.property}`);
      if (!d || d.shape !== 'literal') throw new Error(`meta conceptStatus names ${e.property}, which is no literal property`);
      for (const sub of q.iterate(d.id, JSON.stringify(values))) inactive[sub] = 1;
    }
    let count = 0, changed = 0;
    for (let i = 0; i < n; i++) {
      const a = inactive[i] ? 0 : 1;
      if (!a) count++;
      if (this.active[i] !== a) { changed++; this.active[i] = a; }
    }
    if (changed) this.log(`  concept status: ${changed.toLocaleString()} concepts take the active flag conceptStatus gives them`);
    return { inactive: count, changed };
  }

  /**
   * @param {object} [extra] importer stats, kept in meta 'provenance.importer'
   * @param {object} [opts] { vacuum: false when the importer writes derived-by-importer rows after
   *   this (it then calls vacuumFile) }
   */
  finish(extra = {}, opts = {}) {
    if (!this.systems.length) throw new Error('codeSystem() was not called');
    this.st.exec('COMMIT');
    this.timings.parse = { s: (Date.now() - this.t0) / 1000, peakRssMiB: Math.round(process.resourceUsage().maxRSS / 1024) };
    const n = this.codes.length;
    this.log(`Final stage: ${n.toLocaleString()} concepts`);
    const reading = this._reading || {};

    // 0. the reading: its meta keys, its new catalog rows, concept.active from conceptStatus
    for (const [k, v] of Object.entries(reading.meta || {})) this.meta.set(k, JSON.stringify(v));
    const useCodes = new Set([...this.uses.values()].map((u) => u.code));
    for (const np of reading.newProperties || []) {
      // an item-use row only where a use of the file is reported as it
      if (np.shape === 'item-use' && !(reading.uses || []).some((u) => u.asProperty === np.code && useCodes.has(u.code))) continue;
      if (this.propertyByKey.has(`1|${np.code}`)) throw new Error(`reading: new property ${np.code} is already in the catalog`);
      const id = this.property({ code: np.code, shape: np.shape, fhirType: np.fhirType ?? null, uri: np.uri, display: np.display, presentation: np.presentation });
      this.properties[id - 1].added = true;
    }
    const status = this._time('concept status', () => this._deriveActive());
    if (status) this.counts.statusDerived = status;

    // 1. numbering: concepts over the active subsumption links between concepts
    const hier = this.properties.filter((p) => p.subsumption).map((p) => p.id);
    const [childOf, parentOf] = hier.length
      ? intPairs(this.st.prepare(`SELECT subject, target FROM s_link WHERE active = 1 AND subject >= 0 AND target >= 0 AND prop IN (${hier.join(',')})`))
      : [new Int32Array(0), new Int32Array(0)];
    const num = this._time('number', () => numberConcepts({
      codes: this.codes, active: Uint8Array.from(this.active), childOf, parentOf, sortKey: Float64Array.from(this.sortKey),
    }));
    const { idOf, order, activeCount } = num;

    const db = new Database(this.dest);
    this.db = db;
    db.pragma('page_size = 4096');
    db.pragma('journal_mode = OFF');
    db.pragma('synchronous = OFF');
    db.pragma('cache_size = -400000');
    const ddl = schemaSections();
    db.exec(ddl.facts);
    db.pragma(`user_version = ${USER_VERSION}`);
    this.st.close();
    db.prepare('ATTACH DATABASE ? AS st').run(this.stagePath);
    const run = (name, sql) => this._time(`rewrite ${name}`, () => db.prepare(sql).run().changes);

    db.exec('BEGIN');
    // node map: concept handles -> 1..N, item handles -> N+1.. in (concept id, arrival) order
    db.exec('CREATE TABLE st.s_node (old INTEGER PRIMARY KEY, new INTEGER NOT NULL)');
    const insNode = db.prepare('INSERT INTO st.s_node VALUES (?, ?)');
    for (let i = 0; i < n; i++) insNode.run(i, idOf[i]);
    run('item map', `INSERT INTO st.s_node SELECT -i.id, ${n} + row_number() OVER (ORDER BY m.new, i.id)
      FROM st.s_item i JOIN st.s_node m ON m.old = i.concept`);

    const insCs = db.prepare(`INSERT INTO code_system (cs_id, uri, version, name, title, description, release_date, content,
      case_sensitive, hierarchy_meaning, default_language, compositional, served, concept_count, active_count, resource)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const flag = (v) => (v == null ? null : (v ? 1 : 0));
    this.systems.forEach((cs, k) => insCs.run(k + 1, cs.uri, String(cs.version), cs.name ?? null, cs.title ?? null,
      cs.description ?? null, cs.releaseDate ?? null, cs.content, flag(cs.caseSensitive),
      cs.hierarchyMeaning ?? null, cs.defaultLanguage ?? null, flag(cs.compositional), cs.served, cs.served ? n : 0, cs.served ? activeCount : 0,
      cs.resource == null ? null : (typeof cs.resource === 'string' ? cs.resource : JSON.stringify(cs.resource))));
    // item_use, with the reading's columns for the uses of each code
    const insUse = db.prepare('INSERT INTO item_use (use_id, system, code, display, role, as_property, language_display_rank) VALUES (?,?,?,?,?,?,?)');
    const useReading = new Map((reading.uses || []).map((u) => [u.code, u]));
    for (const u of this.uses.values()) {
      const r = useReading.get(u.code) || {};
      insUse.run(u.id, u.system, u.code, u.display, r.role ?? null, r.asProperty ?? null, r.languageDisplayRank ?? null);
    }

    const insConcept = db.prepare('INSERT INTO concept VALUES (?,?,?,?,?)');
    this._time('rewrite concept', () => {
      for (let k = 0; k < n; k++) { const i = order[k]; insConcept.run(k + 1, this.conceptCs[i], this.codes[i], this.active[i], this.display[i]); }
      return n;
    });
    const rank = this._time('item rank', () => this._stageRank(db));
    run('item', `INSERT INTO item SELECT m.new, mc.new, i.kind, i.external_id, i.cs_id, i.language, i.use_id, i.text, i.active, i.preferred, ${rank.expr}
      FROM st.s_item i JOIN st.s_node m ON m.old = -i.id JOIN st.s_node mc ON mc.old = i.concept ${rank.join} ORDER BY 1`);
    // duplicates by key collapse; a link in several rows keeps its first seq
    run('link', `INSERT INTO link SELECT ms.new, l.prop, l.grp, mt.new, l.active, min(l.seq) FROM st.s_link l
      JOIN st.s_node ms ON ms.old = l.subject JOIN st.s_node mt ON mt.old = l.target
      GROUP BY 1, 2, 3, 4, 5 ORDER BY 1, 2, 3, 4, 5`);
    // (a literal in several rows keeps its first seq, as a link does)
    run('literal', `INSERT INTO literal (subject_id, property_id, group_id, value, active, seq) SELECT m.new, l.prop, l.grp, l.value, l.active, min(l.seq) FROM st.s_literal l
      JOIN st.s_node m ON m.old = l.subject GROUP BY 1, 2, 3, 4, 5 ORDER BY 1, 2, 3, 4, 5`);
    run('identifier', `INSERT OR IGNORE INTO identifier SELECT i.prop, i.value, m.new, i.resolves FROM st.s_identifier i
      JOIN st.s_node m ON m.old = i.subject ORDER BY 1, 2, 3`);
    this._time('rewrite record', () => this._rewriteRecords(db));
    run('value_label', `INSERT OR IGNORE INTO value_label SELECT prop, value, display FROM st.s_value_label ORDER BY 1, 2`);
    // a mapping row without a property: the mapping-shape row of its system's implicit map, where
    // the reading says so
    db.exec('CREATE TABLE st.s_map_system (system TEXT PRIMARY KEY, prop INTEGER NOT NULL)');
    if (reading.mappingsByImplicitMaps) {
      const maps = ((reading.meta || {}).implicitMaps || {}).maps || [];
      const insMap = db.prepare('INSERT OR IGNORE INTO st.s_map_system VALUES (?, ?)');
      for (const [system, key] of maps) {
        const d = this.propertyByKey.get(`1|${key}`);
        if (!d || d.shape !== 'mapping') throw new Error(`reading: implicitMaps key ${key} has no mapping-shape property`);
        insMap.run(system, d.id);
      }
    }
    run('mapping', `INSERT OR IGNORE INTO mapping SELECT m.new, coalesce(x.prop, (SELECT ms.prop FROM st.s_map_system ms WHERE ms.system = x.system)),
      x.system, x.version, x.code, x.display, x.relationship
      FROM st.s_mapping x JOIN st.s_node m ON m.old = x.concept ORDER BY 1, 3, 5`);

    // catalog, with its computed fields from the rows just written
    const nodeId = (h) => (h == null ? null : h >= 0 ? idOf[h] : db.prepare('SELECT new FROM st.s_node WHERE old = ?').pluck().get(h));
    // facts an importer derives from the final rows (deriveFacts), before the catalog counts them
    for (const fn of this.derivers || []) this._time('derived facts', () => fn(db, n));
    const computed = this._time('catalog computed fields', () => catalogStats(db, n));
    const insProp = db.prepare(`INSERT INTO property (id, cs_id, code, fhir_code, also_asked_as, uri, display, concept_id, shape, role, fhir_type,
      subject_kind, subsumption, closure_from, refinable, wildcard, inverse_of, by_target, by_subject, ordered, lookup, expansion, lookup_rank,
      expansion_rank, true_value, presentation, value_system, internal, alias_parameter, alias_extension, alias_literals, fields)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const parents = new Set(this.members.map(([a]) => a));
    const written = [];
    for (const p of this.properties) {
      // subject_kind NULL for a catalog row with no rows; 'concept' for a row the reading adds (its
      // values are about concepts: items, mapping rows, the status reading)
      const c = computed.get(p.id) || { subjectKind: p.added ? 'concept' : null, n: 0 };
      // shape 'union': a link row whose only rows are its members'
      let shape = p.shape;
      if (parents.has(p.id)) {
        if (c.n > 0) throw new Error(`property ${p.code}: a union (property_member) with rows of its own`);
        if (shape !== 'link' && shape !== 'union') throw new Error(`property ${p.code}: shape ${shape} with property_member rows`);
        shape = 'union';
      } else if (shape === 'union') throw new Error(`property ${p.code}: shape union without members`);
      const byTarget = p.byTarget != null ? p.byTarget
        : ((shape === 'link' || shape === 'both') && (p.subsumption || p.refinable) ? 1 : 0);
      // the reading columns: the property's own, then the first rule of the reading that selects it
      const rule = (reading.rows || []).find((r) => selects(r, { code: p.code, shape, valueSystem: p.valueSystem }));
      const rc = { lookup: 'default', expansion: 'asked', internal: 0, ...p.reading, ...(rule ? readingColumns(rule) : {}) };
      // an internal row is storage only: never reported or declared
      let uri = p.uri;
      if (rc.internal) { rc.lookup = 'never'; rc.expansion = 'never'; uri = null; }
      insProp.run(p.id, p.cs, p.code, rc.fhir_code ?? null, rc.also_asked_as ?? null, uri, p.display, nodeId(p.concept), shape, p.role, p.fhirType,
        c.subjectKind, p.subsumption, p.closureFrom, p.refinable, p.wildcard, p.inverseOf, byTarget, p.bySubject, p.ordered, rc.lookup, rc.expansion,
        rc.lookup_rank ?? null, rc.expansion_rank ?? null, rc.true_value ?? null, p.presentation, p.valueSystem, rc.internal ? 1 : 0,
        rc.alias_parameter ?? null, rc.alias_extension ?? null, rc.alias_literals ?? null, p.fields);
      written.push({ id: p.id, code: p.code, shape, valueSystem: p.valueSystem, internal: !!rc.internal });
    }
    // the filter rows (README.md "filter"), in the reading's order
    this._time('filter rows', () => writeFilters(db, reading.filters || [], written));
    // implicitMaps.associations: the entries for the relations the file has rows of
    if (reading.associations && reading.associations.length) {
      const present = reading.associations.filter((a) => {
        const d = this.propertyByKey.get(`1|${a.relation}`);
        return d && d.shape === 'record' && !!db.prepare('SELECT 1 FROM main.record WHERE relation_id = ? LIMIT 1').get(d.id);
      });
      if (present.length) {
        const im = this.meta.has('implicitMaps') ? JSON.parse(this.meta.get('implicitMaps')) : {};
        this.meta.set('implicitMaps', JSON.stringify({ ...im, associations: present }));
      }
    }
    const insMember = db.prepare('INSERT OR IGNORE INTO property_member VALUES (?, ?)');
    for (const [a, b] of this.members) insMember.run(a, b);
    db.exec('COMMIT');
    db.exec('DETACH DATABASE st');
    this._time('fact indexes', () => db.exec(ddl.factIndexes));
    this._time('checks', () => checkFacts(db, n, activeCount));

    // meta: format and provenance (release facts were set by the importer), checked here as this
    // builder knows them (finishFile checks the whole table again)
    // requires: identifier-text (identifier.value is declared TEXT: every value is stored as text)
    this.meta.set('requires', JSON.stringify(WRITTEN_FEATURES));
    readMeta(this.meta, this.dest, { writer: true });
    const insMeta = db.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)');
    for (const [k, v] of [...this.meta].sort()) insMeta.run(k, v);
    insMeta.run('format', FORMAT);
    // the languages of the served system's items, in order of first appearance (a release fact)
    insMeta.run('languages', JSON.stringify(db.prepare(`SELECT language FROM item WHERE cs_id = 1 AND language IS NOT NULL
      GROUP BY language ORDER BY min(id)`).pluck().all()));
    this._time('hash', () => { for (const s of this.sources) s.sha256 = sha256File(s.path); });
    insMeta.run('provenance.importer', this.importer);
    insMeta.run('provenance.builtAt', new Date().toISOString());
    insMeta.run('provenance.node', process.version);
    insMeta.run('provenance.sources', JSON.stringify(this.sources.map((s) => ({ name: path.basename(s.path), size: s.size, sha256: s.sha256 }))));
    insMeta.run('provenance.importerStats', JSON.stringify(extra));

    // indexes: from the fact tables only
    const ixStats = buildIndexes(db, { log: this.log, time: (name, fn) => this._time(name, fn) });
    this._time('analyze', () => analyze(db));
    this.timings.total = (Date.now() - this.t0) / 1000;
    insMeta.run('provenance.timings', JSON.stringify(this.timings));
    db.pragma('journal_mode = DELETE');
    if (opts.vacuum !== false) {
      this._time('finish', () => finishFile(db, this.dest));
      this._time('vacuum', () => { db.exec('VACUUM'); });
    }

    const tables = {};
    for (const t of ['concept', 'item', 'property', 'link', 'literal', 'identifier', 'record', 'mapping', 'ix_set', 'ix_in', 'ix_order', 'ix_word']) {
      tables[t] = db.prepare(`SELECT count(*) AS c FROM ${t}`).get().c;
    }
    db.close();
    fs.rmSync(this.stagePath, { force: true });
    const summary = { concepts: n, activeConcepts: activeCount, items: this.counts.items || 0, tables, indexes: ixStats,
      staged: this.counts, importer: extra, fileBytes: fs.statSync(this.dest).size, timings: this.timings };
    this.log(`Done: ${this.dest} (${(summary.fileBytes / 1048576).toFixed(1)} MiB, ${this.timings.total.toFixed(0)} s)`);
    return summary;
  }
}

/** the selector of a reading rule: one of code, codes, shape, shapes, codeContains, valueSystem */
const SELECTORS = ['code', 'codes', 'shape', 'shapes', 'codeContains', 'valueSystem'];
function selectorOf(rule) {
  const keys = SELECTORS.filter((k) => rule[k] !== undefined);
  if (keys.length !== 1) throw new Error(`reading rule ${JSON.stringify(rule)}: exactly one selector (${SELECTORS.join(', ')})`);
  return { [keys[0]]: rule[keys[0]] };
}

/** whether a rule's selector names a catalog row {code, shape, valueSystem} */
function selects(rule, p) {
  if (rule.code !== undefined) return p.code === rule.code;
  if (rule.codes !== undefined) return rule.codes.includes(p.code);
  if (rule.shape !== undefined) return p.shape === rule.shape;
  if (rule.shapes !== undefined) return rule.shapes.includes(p.shape);
  if (rule.codeContains !== undefined) return p.code.includes(rule.codeContains);
  if (rule.valueSystem !== undefined) return p.valueSystem === rule.valueSystem;
  return false;
}

/** checks the reading columns of a property spec or a reading rule (README.md "property") */
function checkReadingColumns(x, what) {
  if (x.lookup !== undefined && !LOOKUP.has(x.lookup)) throw new Error(`${what}: lookup ${x.lookup} (default, named or never)`);
  if (x.expansion !== undefined && !EXPANSION.has(x.expansion)) throw new Error(`${what}: expansion ${x.expansion} (asked, always or never)`);
  for (const k of ['lookupRank', 'expansionRank']) {
    if (x[k] !== undefined && x[k] !== null && !(Number.isSafeInteger(x[k]) && x[k] >= 0)) throw new Error(`${what}: ${k} ${x[k]}`);
  }
  if (x.alsoAskedAs !== undefined && x.alsoAskedAs !== null
    && !(Array.isArray(x.alsoAskedAs) && x.alsoAskedAs.every((v) => typeof v === 'string' && v) && new Set(x.alsoAskedAs).size === x.alsoAskedAs.length)) {
    throw new Error(`${what}: alsoAskedAs is a list of distinct names`);
  }
  if (x.fhirCode !== undefined && x.fhirCode !== null && !(typeof x.fhirCode === 'string' && x.fhirCode)) throw new Error(`${what}: fhirCode ${x.fhirCode}`);
  if (x.aliasLiterals !== undefined && x.aliasLiterals !== null && !(typeof x.aliasLiterals === 'object' && !Array.isArray(x.aliasLiterals))) {
    throw new Error(`${what}: aliasLiterals is an object {fhir code: template}`);
  }
}

/** the reading columns a spec or rule states, as column -> value (absent: not stated) */
function readingColumns(x) {
  const out = {};
  for (const [k, col] of Object.entries(READING_COLUMNS)) {
    if (x[k] === undefined) continue;
    const v = x[k];
    if (v === null) out[col] = null;
    else if (k === 'alsoAskedAs') out[col] = v.length ? JSON.stringify(v) : null;
    else if (k === 'aliasLiterals') out[col] = JSON.stringify(v);
    else if (k === 'internal') out[col] = v ? 1 : 0;
    else if (k === 'trueValue') out[col] = String(v);
    else out[col] = v;
  }
  return out;
}

/** the text of the first capturing group of a regular expression, or null */
function firstGroup(pattern) {
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '(' && pattern[i + 1] !== '?') {
      let depth = 0;
      for (let j = i; j < pattern.length; j++) {
        if (pattern[j] === '\\') { j++; continue; }
        if (pattern[j] === '(') depth++;
        else if (pattern[j] === ')' && --depth === 0) return pattern.slice(i + 1, j);
      }
      return null;
    }
  }
  return null;
}

/**
 * The filter table from the reading's filter list: explicit rows, and `each` generators (one row
 * per catalog row the selector names, property id order; not internal, not record). props: the
 * written catalog rows [{id, code, shape, valueSystem, internal}]
 */
function writeFilters(db, filters, props) {
  const labelled = new Set(db.prepare('SELECT DISTINCT property_id FROM main.value_label').pluck().all());
  const rows = [];
  for (const f of filters) {
    if (f.each === undefined) { rows.push(f); continue; }
    const sel = f.each;
    selectorOf(sel);
    for (const p of props) {
      if (!selects(sel, p) || (f.except || []).includes(p.code) || p.internal || p.shape === 'record') continue;
      // reads: the row itself, or a template naming another row by this one's code ({code})
      const reads = f.reads === undefined ? p.code : f.reads.split('{code}').join(p.code);
      if (!props.some((q) => q.code === reads)) throw new Error(`filter ${p.code}: reads ${reads}, which is no property`);
      rows.push({ code: p.code, operators: f.operators, reads, codeAnyCase: f.codeAnyCase, valuePrefix: f.valuePrefix,
        valueAsDisplay: p.shape === 'link' ? !!f.linksAsDisplay : (p.shape === 'literal' || p.shape === 'both') ? !!f.labelsAsDisplay && labelled.has(p.id) : false });
    }
  }
  const ins = db.prepare(`INSERT INTO main.filter (id, code, code_pattern, code_any_case, description, operators, reads, allowed_values,
    value_prefix, value_case, value_as_display, where_literal, then_link) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const known = ['code', 'codePattern', 'codeAnyCase', 'description', 'operators', 'reads', 'allowedValues', 'valuePrefix', 'valueCase',
    'valueAsDisplay', 'whereLiteral', 'thenLink'];
  rows.forEach((r, k) => {
    for (const key of Object.keys(r)) if (!known.includes(key)) throw new Error(`filter ${r.code ?? r.codePattern}: unknown member ${key}`);
    if (!Array.isArray(r.operators) || !r.operators.length) throw new Error(`filter ${r.code ?? r.codePattern}: operators is a non-empty list`);
    ins.run(k + 1, r.code ?? null, r.codePattern ?? null, r.codeAnyCase ? 1 : 0, r.description ?? null, JSON.stringify(r.operators),
      JSON.stringify(r.reads), r.allowedValues == null ? null : JSON.stringify(r.allowedValues), r.valuePrefix ?? null, r.valueCase ?? 'any',
      r.valueAsDisplay ? 1 : 0, r.whereLiteral == null ? null : JSON.stringify(r.whereLiteral), r.thenLink ?? null);
  });
  return rows.length;
}

/**
 * per property: its number of rows (n: a union has none of its own) and subject_kind, from the fact
 * rows (ids <= n are concepts)
 */
function catalogStats(db, n) {
  const out = new Map();
  const kind = (lo, hi) => (lo == null ? null : hi <= n ? 'concept' : lo > n ? 'item' : 'both');
  const merge = (pid, rows, sLo, sHi) => {
    const c = out.get(pid) || { n: 0, s: [] };
    c.n += rows; c.s.push(sLo, sHi);
    out.set(pid, c);
  };
  for (const r of db.prepare('SELECT property_id p, count(*) c, min(subject_id) a, max(subject_id) b FROM link GROUP BY 1').all()) merge(r.p, r.c, r.a, r.b);
  for (const r of db.prepare('SELECT property_id p, count(*) c, min(subject_id) a, max(subject_id) b FROM literal GROUP BY 1').all()) merge(r.p, r.c, r.a, r.b);
  for (const r of db.prepare('SELECT property_id p, count(*) c, min(subject_id) a, max(subject_id) b FROM identifier GROUP BY 1').all()) merge(r.p, r.c, r.a, r.b);
  for (const r of db.prepare('SELECT relation_id p, count(*) c, min(subject_id) a, max(subject_id) b FROM record GROUP BY 1').all()) merge(r.p, r.c, r.a, r.b);
  const res = new Map();
  for (const [pid, c] of out) res.set(pid, { n: c.n, subjectKind: kind(Math.min(...c.s), Math.max(...c.s)) });
  return res;
}

function checkFacts(db, n, activeCount) {
  const one = (sql) => db.prepare(sql).pluck().get();
  const fail = (m) => { throw new Error(`integrity: ${m}`); };
  if (one('SELECT count(*) FROM concept') !== n) fail('concept count');
  if (one(`SELECT count(*) FROM concept WHERE active <> (id <= ${activeCount})`)) fail('active concepts are not a prefix');
  if (one(`SELECT count(*) FROM item WHERE id <= ${n}`)) fail('an item id is not above every concept id');
  if (one('SELECT count(*) FROM item i LEFT JOIN code_system c ON c.cs_id = i.cs_id WHERE c.cs_id IS NULL')) fail('an item has an unknown cs_id');
  return true;
}

function intPairs(stmt) {
  let a = new Int32Array(1 << 16), b = new Int32Array(1 << 16), k = 0;
  for (const [x, y] of stmt.raw().iterate()) {
    if (k === a.length) { const a2 = new Int32Array(k * 2); a2.set(a); a = a2; const b2 = new Int32Array(k * 2); b2.set(b); b = b2; }
    a[k] = x; b[k] = y; k++;
  }
  return [a.slice(0, k), b.slice(0, k)];
}

function sha256File(p) {
  const h = crypto.createHash('sha256');
  const fd = fs.openSync(p, 'r');
  const buf = Buffer.allocUnsafe(1 << 22);
  try { let r; while ((r = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, r)); } finally { fs.closeSync(fd); }
  return h.digest('hex');
}

/**
 * ANALYZE (the whole file, or `what`: a table or index) and keep sqlite_stat1 only: the format ships no
 * sqlite_stat4 (with it SQLite re-plans a `col = ?` statement on every bind)
 */
function analyze(db, what = null) {
  db.exec(what ? `ANALYZE ${what}` : 'ANALYZE');
  db.exec('DROP TABLE IF EXISTS sqlite_stat4');
}

/**
 * Finish a built file (after the importer's derived-by-importer rows) and VACUUM it, without
 * sqlite_stat4
 */
function vacuumFile(file) {
  const db = new Database(file);
  try {
    db.exec('DROP TABLE IF EXISTS sqlite_stat4');
    finishFile(db, file);
    db.exec('VACUUM');
  } finally { db.close(); }
}

/**
 * The step that finishes a file, after every other table, meta row and ANALYZE: the contracts of the
 * format hold (checkContracts), meta integrity states the file's facts (tx/sqlite-v2/integrity.js),
 * and every meta key is one this builder knows, with a value a reader accepts (tx/sqlite-v2/meta.js; a typo in a key is
 * caught here, not by the readers, which ignore a key they do not know). Run again whenever a tool
 * rewrites a finished file.
 */
function finishFile(db, file = db.name) {
  db.exec('DROP TABLE IF EXISTS sqlite_stat4');
  checkContracts(db);
  // the integrity facts (optional in the format; verify.js checks them on request), written last
  db.prepare("INSERT OR REPLACE INTO main.meta VALUES ('integrity', ?)").run(integrityValue(computeIntegrity(db)));
  readMeta(db.prepare('SELECT key, value FROM main.meta').raw().all(), file, { writer: true });
}

/** the secondary indexes of schema.sql (fact indexes and ix), by name -> unique */
function schemaIndexes() {
  const out = new Map();
  for (const m of fs.readFileSync(SCHEMA_PATH, 'utf8').matchAll(/^CREATE (UNIQUE )?INDEX (\w+)/gm)) out.set(m[2], !!m[1]);
  return out;
}

/**
 * The contracts of the format (tx/sqlite-v2/README.md "Contracts") that a builder checks before it
 * finishes a file; throws `contract: ...` on the first one broken. Reads every identifier row, every
 * kind 4 set and the ix_order block lengths: build time only.
 */
function checkContracts(db) {
  const one = (sql, ...a) => db.prepare(sql).pluck().get(...a);
  const fail = (m) => { throw new Error(`contract: ${m}`); };
  const cs = db.prepare('SELECT concept_count n, active_count a FROM main.code_system WHERE served = 1').get();
  if (!cs) fail('no served code_system row');
  const { n, a } = cs;
  // concepts 1..N, 1..A active
  const [clo, chi, cn] = db.prepare('SELECT min(id), max(id), count(*) FROM main.concept').raw().get();
  if (cn !== n || (n > 0 && (clo !== 1 || chi !== n))) fail(`concept ids are not exactly 1..${n} (min ${clo}, max ${chi}, ${cn} rows)`);
  if (one(`SELECT count(*) FROM main.concept WHERE active <> (id <= ${a})`)) fail(`the active concepts are not exactly 1..${a}`);
  // items N+1..N+M
  const [ilo, ihi, m] = db.prepare('SELECT min(id), max(id), count(*) FROM main.item').raw().get();
  if (m > 0 && (ilo !== n + 1 || ihi !== n + m)) fail(`item ids are not exactly ${n + 1}..${n + m} (min ${ilo}, max ${ihi})`);
  // the catalog
  if (one('SELECT count(*) FROM main.property WHERE subsumption = 1') > 1) fail('more than one property with subsumption = 1');
  if (one("SELECT count(*) FROM main.property WHERE ordered = 1 AND shape = 'link'") > 1) fail('more than one ordered link property');
  // ix_set keys
  const badKeys = one(`SELECT count(*) FROM main.ix_set WHERE (kind IN (1, 2, 3) AND (property_id <> 0 OR value <> 0 OR value_kind <> 0))
    OR (kind IN (6, 7) AND (value <> 0 OR value_kind <> 0)) OR (kind = 4 AND value_kind <> 1)`);
  if (badKeys) fail(`${badKeys} ix_set rows break the key conventions of their kind`);
  // bitmaps: concept ids only; a kind 4 set without its anchor; all and active sets of N and A
  const { RoaringBitmap32 } = require('roaring-js');
  const card = (kind) => one('SELECT card FROM main.ix_set WHERE kind = ? AND property_id = 0 AND value = 0 AND value_kind = 0', kind) ?? 0;
  if (card(1) !== n) fail(`the all set (ix_set kind 1) has ${card(1)} members, concept_count ${n}`);
  if (card(2) !== a) fail(`the active set (ix_set kind 2) has ${card(2)} members, active_count ${a}`);
  for (const [kind, value, c, data] of db.prepare('SELECT kind, value, card, data FROM main.ix_set WHERE kind IN (1, 2, 4)').raw().iterate()) {
    const bm = RoaringBitmap32.deserialize(data, 'portable');
    if (bm.size !== c) fail(`ix_set kind ${kind} value ${value}: card ${c}, ${bm.size} members`);
    if (bm.size && (bm.minimum() < 1 || bm.maximum() > n)) fail(`ix_set kind ${kind} value ${value} holds an id outside 1..${n}`);
    if (kind === 4 && bm.has(value)) fail(`the descendants of concept ${value} (ix_set kind 4) include the concept itself`);
  }
  // ix_in and ix_by_subject: exactly the rows of the by_target / by_subject properties
  const inRows = one('SELECT count(*) FROM main.link WHERE property_id IN (SELECT id FROM main.property WHERE by_target = 1)');
  if (one('SELECT count(*) FROM main.ix_in') !== inRows) fail(`ix_in does not hold exactly the ${inRows} links of the by_target properties`);
  const bySubject = one('SELECT count(*) FROM main.identifier WHERE property_id IN (SELECT id FROM main.property WHERE by_subject = 1)');
  if (one('SELECT count(*) FROM main.ix_by_subject') !== bySubject) fail(`ix_by_subject does not hold exactly the ${bySubject} identifier rows of the by_subject properties`);
  // ix_order arrays: full 1,024-entry blocks 0..k but the last; rank / ids N+1 entries, walk / active at most N
  const arrays = new Map();
  for (const [name, block, len] of db.prepare('SELECT name, block, length(data) FROM main.ix_order ORDER BY name, block').raw().iterate()) {
    const x = arrays.get(name) || { blocks: 0, entries: 0, short: false };
    if (block !== x.blocks || x.short || len % 4 !== 0 || len === 0 || len > 4096) fail(`ix_order ${name}: block ${block} (${len} bytes) is out of place`);
    x.blocks++; x.entries += len / 4; x.short = len < 4096;
    arrays.set(name, x);
  }
  for (const name of ['rank', 'ids']) {
    if (arrays.has(name) && arrays.get(name).entries !== n + 1) fail(`ix_order ${name} has ${arrays.get(name).entries} entries, not ${n + 1}`);
  }
  for (const name of ['walk', 'active']) {
    if (arrays.has(name) && arrays.get(name).entries > n) fail(`ix_order ${name} has ${arrays.get(name).entries} entries, more than ${n}`);
  }
  const reached = one("SELECT value FROM main.meta WHERE key = 'ix.ix_order.walk.reached'");
  if (reached != null && !(arrays.has('walk') && Number(reached) <= arrays.get('walk').entries)) fail(`ix.ix_order.walk.reached ${reached} is more than the walk's length`);
  // ix_word: the counts rows; a stemmer for every language
  for (const [lang, len] of db.prepare("SELECT lang, length(ids) FROM main.ix_word WHERE word = ''").raw().iterate()) {
    if (len !== 2 * (n + 1)) fail(`ix_word counts row of ${lang} is ${len} bytes, not ${2 * (n + 1)}`);
  }
  const langs = db.prepare('SELECT DISTINCT lang FROM main.ix_word').pluck().all();
  if (langs.length) {
    const st = one("SELECT value FROM main.meta WHERE key = 'ix.ix_word.stemmers'");
    const stemmers = st ? JSON.parse(st) : {};
    for (const l of langs) if (!stemmers[l]) fail(`ix_word language ${l} has no entry in meta ix.ix_word.stemmers`);
  }
  // the reading (README.md "Contracts")
  const metaOf = (k) => { const v = one('SELECT value FROM main.meta WHERE key = ?', k); return v == null ? undefined : JSON.parse(v); };
  if (one("SELECT value FROM main.meta WHERE key = 'requires'") !== JSON.stringify(['identifier-text', 'fhir-reading'])) {
    fail('meta requires is not ["identifier-text","fhir-reading"]');
  }
  const oldKeys = db.prepare(`SELECT key FROM main.meta WHERE key LIKE 'behaviour.%' OR key IN ('linkOrder', 'searchTieBreak', 'propertyUris', 'ix.ix_word.names')`).pluck().all();
  if (oldKeys.length) fail(`meta keys of an earlier revision: ${oldKeys.join(', ')}`);
  const propCols = new Set(db.prepare('PRAGMA main.table_info(property)').all().map((c) => c.name));
  const oldCols = REMOVED_COLUMNS.filter((c) => propCols.has(c));
  if (oldCols.length) fail(`property has the columns of an earlier revision: ${oldCols.join(', ')}`);
  // an order member that is the stored order for concepts has its arrays
  const order = metaOf('order') || {};
  if ((['expansion', 'searchTies'].some((m) => (order[m] || []).includes('stored'))) && !(arrays.has('rank') && arrays.has('ids'))) {
    fail(`meta order ${JSON.stringify(order)} uses the stored order without ix_order rank and ids`);
  }
  // order.literals stored reads literal.seq
  if ((order.literals || []).includes('stored') && !db.prepare('PRAGMA main.table_info(literal)').all().some((c) => c.name === 'seq')) {
    fail('meta order.literals names stored but literal has no seq column');
  }
  // the word index exactly with search; its counts row exactly with search.shortlist
  const search = metaOf('search');
  if (!search && langs.length) fail('ix_word rows in a file without meta search');
  const countsRows = one("SELECT count(*) FROM main.ix_word WHERE word = ''");
  if (search && search.shortlist == null && countsRows) fail('an ix_word counts row without search.shortlist');
  if (search && search.shortlist != null && langs.length && countsRows !== langs.length) fail('search.shortlist without an ix_word counts row for every language');
  if (!search && one("SELECT count(*) FROM main.meta WHERE key LIKE 'ix.ix_word.%'")) fail('meta ix.ix_word.* in a file without search');
  // the catalog (README.md "property")
  const props = db.prepare('SELECT * FROM main.property WHERE cs_id = (SELECT cs_id FROM main.code_system WHERE served = 1) ORDER BY id').all();
  const byCode = new Map(props.map((p) => [p.code, p]));
  const names = new Map();
  for (const p of props) {
    if (!SHAPES.has(p.shape)) fail(`property ${p.code}: shape ${p.shape}`);
    if (!LOOKUP.has(p.lookup) || !EXPANSION.has(p.expansion)) fail(`property ${p.code}: lookup ${p.lookup}, expansion ${p.expansion}`);
    if (p.role != null && !ROLES.has(p.role)) fail(`property ${p.code}: role ${p.role}`);
    if (p.internal && (p.lookup !== 'never' || p.expansion !== 'never' || p.uri != null)) fail(`property ${p.code}: internal, and reported or with a uri`);
    if ((p.alias_parameter != null || p.alias_extension != null || p.alias_literals != null) && p.shape !== 'identifier') fail(`property ${p.code}: alias columns on a ${p.shape} row`);
    if (p.shape === 'reading') {
      if (!READING_CODES.has(p.code) || p.fhir_type !== 'boolean') fail(`property ${p.code}: a reading row is inactive, deprecated or notSelectable, of type boolean`);
    }
    if (READING_SHAPES.has(p.shape)) {
      for (const t of ['link', 'literal', 'identifier']) if (one(`SELECT 1 FROM main.${t} WHERE property_id = ? LIMIT 1`, p.id)) fail(`property ${p.code}: shape ${p.shape} with ${t} rows`);
    }
    if (!p.internal && p.shape !== 'record') {
      const name = p.fhir_code ?? p.code;
      if (names.has(name)) fail(`properties ${names.get(name)} and ${p.code} are both reported as ${name}`);
      names.set(name, p.code);
    }
  }
  for (const p of props) {
    for (const x of p.also_asked_as ? JSON.parse(p.also_asked_as) : []) {
      if (names.has(x) && names.get(x) !== p.code) fail(`property ${p.code}: also asked as ${x}, the name of ${names.get(x)}`);
    }
  }
  // a union's rows are all identifier rows (read by value) or none
  const byId = new Map(props.map((p) => [p.id, p]));
  const membersOf = new Map();
  for (const [a, c] of db.prepare('SELECT parent_id, child_id FROM main.property_member').raw().all()) {
    if (!membersOf.has(a)) membersOf.set(a, []);
    membersOf.get(a).push(c);
  }
  const storedOf = (id) => (membersOf.has(id) ? membersOf.get(id).flatMap(storedOf) : [id]);
  for (const p of props) {
    if (p.shape !== 'union' || !membersOf.has(p.id)) continue;
    const ident = storedOf(p.id).map((id) => (byId.get(id) || {}).shape === 'identifier');
    if (ident.some((x) => x) && !ident.every((x) => x)) fail(`property ${p.code}: a union of identifier and other rows`);
  }
  if (props.filter((p) => p.alias_parameter != null || p.alias_extension != null || p.alias_literals != null).length > 1) fail('more than one property with alias columns');
  const status = props.filter((p) => p.role === 'status');
  if (status.length > 1) fail('more than one property with role status');
  if (status.length && status[0].shape !== 'literal') fail(`the status property ${status[0].code} is not a literal`);
  // item_use (README.md "item_use")
  const asProperty = new Set();
  for (const u of db.prepare('SELECT code, role, as_property, language_display_rank FROM main.item_use').all()) {
    if (u.role != null && !USE_ROLES.has(u.role)) fail(`item use ${u.code}: role ${u.role}`);
    if (u.as_property != null) {
      const d = byCode.get(u.as_property);
      if (!d || d.shape !== 'item-use') fail(`item use ${u.code}: as_property ${u.as_property} is no item-use property`);
      if (asProperty.has(u.as_property)) fail(`two item uses name as_property ${u.as_property}`);
      asProperty.add(u.as_property);
    }
  }
  for (const p of props) if (p.shape === 'item-use' && !asProperty.has(p.code)) fail(`property ${p.code}: shape item-use, and no item use names it`);
  const badMap = one("SELECT count(*) FROM main.mapping m LEFT JOIN main.property p ON p.id = m.property_id WHERE m.property_id IS NOT NULL AND (p.id IS NULL OR p.shape <> 'mapping')");
  if (badMap) fail(`${badMap} mapping rows name a property that is no mapping-shape row`);
  // the filter rows (README.md "filter")
  const grammar = metaOf('grammar');
  const filters = db.prepare('SELECT * FROM main.filter ORDER BY id').all();
  for (const f of filters) {
    const what = `filter ${f.id} (${f.code ?? f.code_pattern})`;
    if ((f.code == null) === (f.code_pattern == null)) fail(`${what}: exactly one of code and code_pattern`);
    // an internal row may be read, never named: no filter has its code
    if (f.code != null && (byCode.get(f.code) || {}).internal) fail(`${what}: named by the internal property ${f.code}`);
    if (f.code_pattern != null) { try { new RegExp(f.code_pattern); } catch (e) { fail(`${what}: code_pattern is not a regular expression`); } }
    const ops = JSON.parse(f.operators);
    if (!(Array.isArray(ops) && ops.length && new Set(ops).size === ops.length && ops.every((o) => FILTER_ROW_OPERATORS.includes(o)))) fail(`${what}: operators ${f.operators}`);
    let reads = JSON.parse(f.reads);
    if (typeof reads === 'string') reads = [reads];
    if (!(Array.isArray(reads) && reads.length)) fail(`${what}: reads ${f.reads}`);
    for (const x of reads) {
      if (FILTER_READS.has(x)) {
        if (x === 'grammar' && grammar == null) fail(`${what}: reads grammar without meta grammar`);
        if (x === '{1}' && !(f.code_pattern != null && firstGroup(f.code_pattern) != null)) fail(`${what}: reads {1} without a capture group`);
        continue;
      }
      if (!byCode.get(x)) fail(`${what}: reads ${x}, which is no property`);
    }
    if (!['any', 'exact'].includes(f.value_case)) fail(`${what}: value_case ${f.value_case}`);
    if (f.then_link != null && !['link', 'both', 'union'].includes((byCode.get(f.then_link) || {}).shape)) fail(`${what}: then_link ${f.then_link} is no link property`);
    if (f.where_literal != null) {
      for (const k of Object.keys(JSON.parse(f.where_literal))) if ((byCode.get(k) || {}).shape !== 'literal') fail(`${what}: where_literal names ${k}, no literal property`);
    }
    // rows of one code share an operator only when value prefixes tell them apart (not exists)
    for (const g of filters) {
      if (!(g.id < f.id && g.code != null && g.code === f.code)) continue;
      const shared = JSON.parse(g.operators).filter((o) => ops.includes(o));
      if (!shared.length) continue;
      const a = g.value_prefix, b = f.value_prefix;
      if (!(a != null && b != null && !a.startsWith(b) && !b.startsWith(a) && !shared.includes('exists'))) fail(`${what}: shares an operator with filter ${g.id}, and values could be read by both`);
    }
  }
  // conceptStatus names literal rows; concept.active agrees with it when it gives inactive
  const conceptStatus = metaOf('conceptStatus') || [];
  for (const e of conceptStatus) if ((byCode.get(e.property) || {}).shape !== 'literal') fail(`meta conceptStatus names ${e.property}, which is no literal property`);
  const { conceptsMeaningSql } = require('./indexes');
  const inactiveSql = conceptStatus.some((e) => Object.values(e.values || {}).some((m) => m.includes('inactive'))) ? conceptsMeaningSql(db, 'inactive') : null;
  if (inactiveSql != null) {
    const k = one(`SELECT count(*) FROM main.concept WHERE active <> (id NOT IN (${inactiveSql}))`);
    if (k) fail(`concept.active disagrees with meta conceptStatus on ${k} concepts`);
  }
  // kind 5 sets only for the properties a filter, a refinement or conceptStatus reads
  const { setPropertyIds } = require('./indexes');
  const allowed = setPropertyIds(db);
  const extra = db.prepare('SELECT DISTINCT property_id FROM main.ix_set WHERE kind = 5').pluck().all().filter((p) => !allowed.has(p));
  if (extra.length) fail(`ix_set kind 5 sets of properties no filter, refinement or conceptStatus reads: ${extra.join(', ')}`);
  // a grammar template needs a grammar
  if ((metaOf('implicitValueSets') || []).some((t) => t.grammar !== undefined) && grammar == null) fail('a grammar template in implicitValueSets without meta grammar');
  if (((metaOf('compatibility') || {}).lookupListsCopyright)) {
    const r = one('SELECT resource FROM main.code_system WHERE served = 1');
    let c = null;
    try { c = r ? JSON.parse(r).copyright : null; } catch (e) { c = null; }
    if (!c) fail('compatibility.lookupListsCopyright without code_system.resource.copyright');
  }
  // the secondary indexes of the schema; sqlite_stat1 and no sqlite_stat4
  for (const [name, unique] of schemaIndexes()) {
    const sql = one("SELECT sql FROM main.sqlite_master WHERE type = 'index' AND name = ?", name);
    if (sql == null) fail(`the index ${name} is missing`);
    if (unique && !/^CREATE UNIQUE INDEX/.test(sql)) fail(`the index ${name} is not unique`);
  }
  if (one("SELECT count(*) FROM main.sqlite_master WHERE name = 'sqlite_stat1'") !== 1) fail('no sqlite_stat1');
  if (one("SELECT count(*) FROM main.sqlite_master WHERE name = 'sqlite_stat4'")) fail('sqlite_stat4 is present');
  return true;
}


module.exports = { TerminologyBuilder, FORMAT, USER_VERSION, schemaSections, vacuumFile, finishFile, checkContracts, analyze, externalIdValue, firstGroup };
