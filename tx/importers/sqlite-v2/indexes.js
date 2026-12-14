'use strict';

// Index builder for the terminology file: drops and recreates every ix_* table from the fact tables.
// Runnable on a built file whose ix_* tables were dropped (node indexes.js <file>); the result is
// the same as the builder's. Rows listed in meta 'derived-by-importer' (terminology logic: SNOMED
// normal forms in ix_key, the SNOMED walk in ix_order, LOINC's orders) are kept as they are, with
// their meta keys. Facts about an index are meta keys 'ix.<table>.<name>', owned here.
//
//   ix_set           all, active, leaf, descendants (closure of the active subsumption links between
//                    concepts, or the explicit pairs of the catalog's closure_from property),
//                    property = value (for the properties a filter row, where_literal, refinement,
//                    hierarchy, search.candidates.hasLiteral, or conceptStatus reads: setPropertyIds)
//                    and has-property (every property), from the active link / literal rows about
//                    concepts (not for a closure_from source: its sets are the descendants),
//                    record members (active rows about concepts)
//   ix_in            links by target, for the catalog rows with by_target = 1
//   ix_by_subject    identifier rows by subject, for the catalog rows with by_subject = 1
//   ix_text_display  concept.display, rowid = concept id
//   ix_text_item     item.text, rowid = item id
//   ix_order         nothing computed here: the system order (rank, ids, walk) is written by the importer (derived-by-importer), kept across a rebuild
//   ix_word          the word index (tx/sqlite-v2/text-index.js rules) over the names meta
//                    search.names selects (of the listed concepts: not unlisted), with meta ix.ix_word.format and ix.ix_word.stemmers (each
//                    language's stemmer, tx/library/text-match.js stemmerName); the counts row
//                    (little-endian) exactly when search.shortlist is set. A file without meta
//                    search gets no word index
//   ix_key           nothing generic (SNOMED normal forms are derived-by-importer)
//
// And meta ix.ix_set.hierarchyIsTree (a file with a hierarchy): 'true' where no concept has more than
// one active hierarchy link, so an expansion can nest each concept under its only parent; 'false'
// for a polyhierarchy (SNOMED CT), where nesting would show one parent and hide the others

const Database = require('../../../library/sql/better-sqlite3');
const sets = require('./sets');
const { serialize, rangeSet, intPairs, descendantsFromEdges, streamDescendantsFromPairs } = sets;

const KIND = { all: 1, active: 2, leaf: 3, descendants: 4, prop: 5, hasProp: 6, record: 7 };
const VK = { none: 0, node: 1, literal: 2 };
const ORDER_BLOCK = 1024;

function ixDdl() {
  const { schemaSections } = require('./builder');
  // IF NOT EXISTS: a table that holds derived-by-importer rows is kept (rows of other names deleted)
  return schemaSections().ix.replace(/CREATE (TABLE|INDEX|VIRTUAL TABLE) (?!IF NOT EXISTS)/g, 'CREATE $1 IF NOT EXISTS ');
}

function ixTables(db) {
  return db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'ix\\_%' ESCAPE '\\' AND sql IS NOT NULL AND name NOT LIKE 'ix\\_text\\_%\\_%' ESCAPE '\\'").pluck().all();
}

/** meta 'derived-by-importer': [{table, name}] (ix_key / ix_order rows the importer writes) */
function derivedByImporter(db) {
  const v = db.prepare("SELECT value FROM main.meta WHERE key = 'derived-by-importer'").pluck().get();
  const list = v ? JSON.parse(v) : [];
  for (const d of list) if (d.table !== 'ix_key' && d.table !== 'ix_order') throw new Error(`derived-by-importer: ${d.table} rows cannot be kept`);
  return list;
}

/**
 * drop every ix_* table (FTS shadow tables go with their virtual table) and the ix meta keys,
 * except the derived-by-importer rows: their tables keep those rows (and only those)
 */
function dropIndexes(db) {
  const derived = derivedByImporter(db);
  const keep = new Map();
  for (const d of derived) { if (!keep.has(d.table)) keep.set(d.table, []); keep.get(d.table).push(d.name); }
  for (const t of ixTables(db)) {
    const names = keep.get(t);
    if (names) db.prepare(`DELETE FROM "${t}" WHERE name NOT IN (SELECT value FROM json_each(?))`).run(JSON.stringify(names));
    else db.exec(`DROP TABLE IF EXISTS "${t}"`);
  }
  const keepKeys = derived.map((d) => `ix.${d.table}.${d.name}.`);
  for (const k of db.prepare("SELECT key FROM meta WHERE key LIKE 'ix.%'").pluck().all()) {
    if (!keepKeys.some((p) => k.startsWith(p))) db.prepare('DELETE FROM meta WHERE key = ?').run(k);
  }
  // the integrity facts no longer hold, and the file is not complete: the step that finishes the
  // file (builder.js finishFile) writes both again
  db.prepare("DELETE FROM meta WHERE key IN ('integrity', 'complete')").run();
}

/**
 * @param {Database} db a writable connection to a built file
 * @param {object} [opts] { log, time(name, fn) }
 */
function buildIndexes(db, opts = {}) {
  const time = opts.time || ((name, fn) => fn());
  // the word index reads meta search (none: no word index)
  const searchRaw = db.prepare("SELECT value FROM main.meta WHERE key = 'search'").pluck().get();
  const search = searchRaw == null ? null : JSON.parse(searchRaw);
  dropIndexes(db);
  db.exec(ixDdl());
  const cs = db.prepare('SELECT cs_id, uri, concept_count AS n, active_count AS a, default_language FROM main.code_system WHERE served = 1').get();
  const n = cs.n;
  const stats = {};
  db.exec('BEGIN');
  stats.sets = time('ix_set', () => buildSets(db, n, cs.a));
  stats.hierarchyIsTree = time('hierarchy', () => writeHierarchyIsTree(db));
  stats.in = time('ix_in', () => db.prepare(`INSERT INTO ix_in SELECT target_id, property_id, active, group_id, coalesce(seq, 0), subject_id
    FROM main.link WHERE property_id IN (SELECT id FROM main.property WHERE by_target = 1) ORDER BY 1, 2, 3, 4, 5, 6`).run().changes);
  stats.bySubject = time('ix_by_subject', () => db.prepare(`INSERT INTO ix_by_subject SELECT subject_id, property_id, value
    FROM main.identifier WHERE property_id IN (SELECT id FROM main.property WHERE by_subject = 1) ORDER BY 1, 2, 3`).run().changes);
  stats.textDisplay = time('ix_text_display', () => db.prepare(`INSERT INTO ix_text_display(rowid, text) SELECT id, display FROM main.concept
    WHERE display IS NOT NULL AND display <> '' ORDER BY id`).run().changes);
  stats.textItem = time('ix_text_item', () => db.prepare('INSERT INTO ix_text_item(rowid, text) SELECT id, text FROM main.item ORDER BY id').run().changes);
  db.exec('COMMIT');

  // the reader's orders and word index, from the fact tables (tx/sqlite-v2/orders.js, text-index.js)
  const { Store } = require('../../sqlite-v2/store');
  const { computeTextIndexFrom, eachSearchName, FORMAT } = require('../../sqlite-v2/text-index');
  const { stem, stemmerName } = require('../../library/text-match');
  db.exec('BEGIN');
  // ix_order: only the rows an importer wrote (derived-by-importer, kept above): the order rule is
  // the importer's, never computed here by system
  if (search != null) {
    const setMeta = db.prepare('INSERT OR REPLACE INTO main.meta VALUES (?, ?)');
    const store = new Store(db.name, { db, unregistered: true });
    // the names of the listed concepts (an unlisted concept is never a text-search candidate)
    const unlisted = new Set(db.prepare(conceptsMeaningSql(db, 'unlisted')).pluck().all());
    const each = unlisted.size ? (fn) => eachSearchName(store, (id, lang, term) => { if (!unlisted.has(id)) fn(id, lang, term); }) : (fn) => eachSearchName(store, fn);
    const byLang = computeTextIndexFrom(each, search.shortlist != null, n);
    stats.words = time('ix_word', () => writeWords(db, byLang, stem));
    setMeta.run('ix.ix_word.format', FORMAT);
    // the stemmer that made each language's stems
    setMeta.run('ix.ix_word.stemmers', JSON.stringify(Object.fromEntries([...byLang.keys()].sort().map((l) => [l, stemmerName(l)]))));
  }
  // the 'active' order from a walk an importer kept (derived-by-importer); importers that write
  // the walk after this call it again
  stats.activeOrder = writeActiveOrder(db);
  db.exec('COMMIT');
  return stats;
}

/**
 * The properties with ix_set kind 5 sets (README.md "Contracts"): those a filter row reads by code
 * (a `{1}` row: every link, literal, both, union or identifier row whose code its pattern's first
 * group matches in full), the literals a where_literal names, the refinable properties, the
 * hierarchy property (subsumption = 1), the literal of search.candidates.hasLiteral, and the
 * properties meta conceptStatus names; with the members of every union among them. A Set of ids.
 */
function setPropertyIds(db) {
  const { firstGroup } = require('../../sqlite-v2/schema-contract');
  const props = db.prepare('SELECT id, code, shape, refinable FROM main.property WHERE cs_id = (SELECT cs_id FROM main.code_system WHERE served = 1)').all();
  const byCode = new Map(props.map((p) => [p.code, p.id]));
  const out = new Set();
  const hasFilter = db.prepare("SELECT 1 FROM main.sqlite_master WHERE type = 'table' AND name = 'filter'").get();
  for (const f of hasFilter ? db.prepare('SELECT code_pattern, reads, where_literal FROM main.filter').all() : []) {
    let reads = JSON.parse(f.reads);
    if (typeof reads === 'string') reads = [reads];
    for (const r of reads) {
      if (r === '{1}') {
        const g = f.code_pattern != null ? firstGroup(f.code_pattern) : null;
        if (g == null) throw new Error(`filter ${f.code_pattern}: reads {1} without a capture group`);
        const re = new RegExp(`^(?:${g})$`);
        for (const p of props) if (['link', 'literal', 'both', 'union', 'identifier'].includes(p.shape) && re.test(p.code)) out.add(p.id);
      } else if (byCode.has(r)) out.add(byCode.get(r));
    }
    if (f.where_literal != null) for (const k of Object.keys(JSON.parse(f.where_literal))) if (byCode.has(k)) out.add(byCode.get(k));
  }
  for (const p of props) if (p.refinable) out.add(p.id);
  // the hierarchy property: its sets are each concept's children (child-of, the hierarchy walk)
  for (const id of db.prepare('SELECT id FROM main.property WHERE subsumption = 1').pluck().all()) out.add(id);
  // the literal text search's candidates are cut by (search.candidates.hasLiteral)
  const search = db.prepare("SELECT value FROM main.meta WHERE key = 'search'").pluck().get();
  const has = search ? ((JSON.parse(search).candidates || {}).hasLiteral || null) : null;
  if (has && byCode.has(has.property)) out.add(byCode.get(has.property));
  const cs = db.prepare("SELECT value FROM main.meta WHERE key = 'conceptStatus'").pluck().get();
  for (const e of cs ? JSON.parse(cs) : []) if (byCode.has(e.property)) out.add(byCode.get(e.property));
  // the members of a union a filter reads (a REL's RELAs)
  const memberRows = db.prepare('SELECT parent_id, child_id FROM main.property_member').raw().all();
  for (let grew = true; grew;) {
    grew = false;
    for (const [a, c] of memberRows) if (out.has(a) && !out.has(c)) { out.add(c); grew = true; }
  }
  return out;
}

/**
 * SQL selecting the ids of the concepts whose readings (README.md "Concept status": meta
 * conceptStatus over the literal rows, less compatibility.statusReadingsIgnored) contain the
 * meaning; 'SELECT NULL WHERE 0' when no value has it
 */
function conceptsMeaningSql(db, meaning) {
  const metaJson = (k, d) => { const v = db.prepare('SELECT value FROM main.meta WHERE key = ?').pluck().get(k); return v == null ? d : JSON.parse(v); };
  const ignored = new Map(((metaJson('compatibility', {}) || {}).statusReadingsIgnored || []).map((e) => [e.property, e.values || {}]));
  const parts = [];
  for (const e of metaJson('conceptStatus', [])) {
    const ign = ignored.get(e.property) || {};
    const values = Object.entries(e.values).filter(([v, ms]) => ms.includes(meaning) && !(ign[v] || []).includes(meaning)).map(([v]) => v);
    const pid = db.prepare('SELECT id FROM main.property WHERE code = ? AND cs_id = (SELECT cs_id FROM main.code_system WHERE served = 1)').pluck().get(e.property);
    if (!values.length || pid == null) continue;
    parts.push(`SELECT subject_id FROM main.literal WHERE property_id = ${Number(pid)} AND CAST(value AS TEXT) IN (${values.map((v) => `'${v.replace(/'/g, "''")}'`).join(',')})`);
  }
  return parts.length ? parts.join(' UNION ') : 'SELECT NULL WHERE 0';
}

function buildSets(db, n, activeCount) {
  const ins = db.prepare('INSERT INTO ix_set VALUES (?, ?, ?, ?, ?, ?)');
  const stats = {};
  const emit = (kind, pid, vk, value, bm) => {
    if (bm.size === 0) return;
    const buf = serialize(bm);
    ins.run(kind, pid, vk, value, bm.size, buf);
    const st = stats[kind] || (stats[kind] = { sets: 0, members: 0, bytes: 0 });
    st.sets++; st.members += bm.size; st.bytes += buf.length;
  };
  // buffer only keys that may receive both concept rows and projected item rows
  const out = new Map();
  const put = (kind, pid, vk, value, bm) => {
    if (bm.size === 0) return;
    const k = kind + '|' + pid + '|' + vk + '|' + (typeof value === 'string' ? 's' : 'n') + value;
    const cur = out.get(k);
    if (cur) cur[4].orInPlace(bm); else out.set(k, [kind, pid, vk, value, bm]);
  };
  // rows about items count for their concept (the item -> concept projection: an atom's
  // relationship, a description's refset row); language relations rank displays, no sets
  const hasItemRows = (table) => !!db.prepare(`SELECT 1 FROM main.${table} WHERE subject_id > ${n} LIMIT 1`).get();
  const projected = (table, cols, where) => `SELECT ${cols}, i.concept_id FROM main.${table} x JOIN main.item i ON i.id = x.subject_id
    WHERE x.active = 1 AND x.subject_id > ${n} ${where} ORDER BY 1, 2, 3`;

  // kinds 1 and 2: serialize, insert, and drop immediately
  emit(KIND.all, 0, VK.none, 0, rangeSet(1, n));
  emit(KIND.active, 0, VK.none, 0, rangeSet(1, activeCount));

  // kind 4 (descendants) and kind 3 (leaf): serialize/insert each set and free immediately
  const sub = db.prepare('SELECT id, closure_from FROM main.property WHERE subsumption = 1').all();
  const from = sub.map((p) => p.closure_from).filter((x) => x != null);
  const leaf = new sets.RoaringBitmap32();
  if (from.length) {
    // explicit (descendant -> ancestor) pairs streamed ORDER BY target_id one ancestor at a time
    const hasDesc = new Uint8Array(n + 1);
    const stmt = db.prepare(`SELECT target_id, subject_id FROM main.link WHERE active = 1 AND property_id IN (${from.join(',')})
      AND subject_id <= ${n} AND target_id <= ${n} ORDER BY target_id, subject_id`);
    streamDescendantsFromPairs(stmt, (anc, bm) => {
      hasDesc[anc] = 1;
      emit(KIND.descendants, 0, VK.node, anc, bm);
    });
    for (let id = 1; id <= activeCount; id++) if (!hasDesc[id]) leaf.add(id);
  } else {
    const [c, p] = sub.length
      ? intPairs(db.prepare(`SELECT subject_id, target_id FROM main.link WHERE active = 1 AND property_id IN (${sub.map((x) => x.id).join(',')})
        AND subject_id <= ${n} AND target_id <= ${n}`))
      : [new Int32Array(0), new Int32Array(0)];
    const res = descendantsFromEdges(n, c, p);
    if (res.cyclic) throw new Error(`hierarchy has a cycle: ${res.cyclic} concepts could not be closed`);
    for (let id = 1; id <= n; id++) {
      const d = res.desc[id];
      if (d) {
        emit(KIND.descendants, 0, VK.node, id, d);
        res.desc[id] = undefined;
      } else if (id <= activeCount) {
        leaf.add(id);
      }
    }
  }
  emit(KIND.leaf, 0, VK.none, 0, leaf);

  // property = value and has-property, from the active rows about concepts (not the closure
  // sources: their rows are the descendants sets above)
  const closureSources = from.length ? `AND property_id NOT IN (${from.join(',')})` : '';
  const has = new Map();
  const hasOf = (p) => { let b = has.get(p); if (!b) has.set(p, b = new sets.RoaringBitmap32()); return b; };
  // kind 5 sets only for what a filter row, a refinement or conceptStatus reads (setPropertyIds);
  // has-property sets for every property
  const named = setPropertyIds(db);
  for (const [table, val, vk] of [['link', 'target_id', VK.node], ['literal', 'value', VK.literal]]) {
    const withItems = hasItemRows(table);
    const tablePasses = [
      `SELECT property_id, ${val}, subject_id FROM main.${table} WHERE active = 1 AND subject_id <= ${n}
        ${table === 'link' ? closureSources : ''} ORDER BY property_id, ${val}, subject_id`
    ];
    if (withItems) {
      tablePasses.push(projected(table, `x.property_id, x.${val}`, table === 'link' ? closureSources.replace('property_id', 'x.property_id') : ''));
    }
    const writeProp = withItems ? put : emit;
    for (const sql of tablePasses) {
      const it = db.prepare(sql).raw().iterate();
      let curP = null, curV, members = [];
      const flush = () => {
        if (curP === null) return;
        const bm = new sets.RoaringBitmap32(members);
        if (named.has(curP)) writeProp(KIND.prop, curP, vk, curV, bm);
        hasOf(curP).orInPlace(bm);
        members = [];
      };
      // rows arrive grouped by (property, value); !== keeps 1 and '1' apart
      for (const [p, v, s] of it) {
        if (p !== curP || v !== curV) { flush(); curP = p; curV = v; }
        members.push(s);
      }
      flush();
    }
  }
  // an inverse_of row's has-property set is the targets of the property it reverses (of
  // each member, for a union): `child exists`, `AnswerList exists` read one bitmap
  const union = new Map();
  for (const [a, c] of db.prepare('SELECT parent_id, child_id FROM main.property_member').raw().all()) {
    if (!union.has(a)) union.set(a, []);
    union.get(a).push(c);
  }
  const reversed = (pid) => (union.has(pid) ? union.get(pid).flatMap(reversed) : [pid]);
  for (const [inv, of] of db.prepare('SELECT id, inverse_of FROM main.property WHERE inverse_of IS NOT NULL').raw().all()) {
    const pids = reversed(of);
    const ids = db.prepare(`SELECT DISTINCT target_id FROM main.link WHERE active = 1 AND subject_id <= ${n} AND target_id <= ${n}
      AND property_id IN (${pids.join(',')}) ORDER BY 1`).pluck().all();
    if (ids.length) has.set(inv, new sets.RoaringBitmap32(ids));
  }
  // a property with both shapes has one has-property set (the union)
  for (const [p, bm] of [...has].sort((a, b) => a[0] - b[0])) emit(KIND.hasProp, p, VK.none, 0, bm);
  has.clear();

  // record members (active rows about concepts, and about items projected), per relation
  const lang = db.prepare("SELECT id FROM main.property WHERE role = 'language'").pluck().all();
  const recordWithItems = hasItemRows('record');
  const recordPasses = [`SELECT DISTINCT relation_id, subject_id FROM main.record WHERE active = 1 AND subject_id <= ${n} ORDER BY 1, 2`];
  if (recordWithItems) recordPasses.push(projected('record', 'x.relation_id, 0', lang.length ? `AND x.relation_id NOT IN (${lang.join(',')})` : '').replace('ORDER BY 1, 2, 3', 'ORDER BY 1, 3'));
  const writeRec = recordWithItems ? put : emit;
  for (const sql of recordPasses) {
    let cur = null, members = [];
    const flushR = () => { if (cur !== null) writeRec(KIND.record, cur, VK.none, 0, new sets.RoaringBitmap32(members)); members = []; };
    for (const row of db.prepare(sql).raw().iterate()) {
      const r = row[0], s = row[row.length - 1];
      if (r !== cur) { flushR(); cur = r; }
      members.push(s);
    }
    flushR();
  }
  for (const [kind, pid, vk, value, bm] of out.values()) emit(kind, pid, vk, value, bm);
  out.clear();
  const names = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k]));
  return Object.fromEntries(Object.entries(stats).map(([k, s]) => [names[k], s]));
}

/**
 * {rank, ids, walk} Uint32Arrays -> ix_order rows of ORDER_BLOCK entries (names in `skip`: kept
 * as the importer wrote them). An array's `reached` (the SNOMED walk: how many concepts the walk
 * reaches) goes to meta 'ix.ix_order.<name>.reached'.
 */
/**
 * meta ix.ix_set.hierarchyIsTree: whether every concept has at most one active link of the hierarchy
 * property (subsumption = 1); no key where the file has no hierarchy. Returns the value, or null
 */
function writeHierarchyIsTree(db) {
  const h = db.prepare('SELECT id FROM main.property WHERE subsumption = 1').pluck().get();
  if (h == null) return null;
  const several = db.prepare(`SELECT 1 FROM main.link WHERE property_id = ? AND active = 1
    GROUP BY subject_id HAVING count(DISTINCT target_id) > 1 LIMIT 1`).pluck().get(h);
  const tree = several == null;
  db.prepare('INSERT OR REPLACE INTO main.meta VALUES (?, ?)').run('ix.ix_set.hierarchyIsTree', String(tree));
  return tree;
}

function writeOrderArray(db, name, a, ins = db.prepare('INSERT INTO ix_order VALUES (?, ?, ?)')) {
  let rows = 0;
  for (let b = 0; b * ORDER_BLOCK < a.length; b++) {
    const part = a.subarray(b * ORDER_BLOCK, Math.min(a.length, (b + 1) * ORDER_BLOCK));
    ins.run(name, b, toLE(part));
    rows++;
  }
  if (a.reached != null) db.prepare('INSERT OR REPLACE INTO main.meta VALUES (?, ?)').run(`ix.ix_order.${name}.reached`, String(a.reached));
  return rows;
}

/**
 * The standard order 'active': the walk restricted to the active concepts (ids 1..active_count),
 * stored only where they are not a prefix of the walk (else a reader takes the walk's first
 * active_count entries). Called after the walk is written; replaces an earlier 'active'.
 * @returns {number} rows written (0: not needed)
 */
function writeActiveOrder(db) {
  db.prepare("DELETE FROM main.ix_order WHERE name = 'active'").run();
  const blocks = db.prepare("SELECT data FROM main.ix_order WHERE name = 'walk' ORDER BY block").pluck().all();
  if (!blocks.length) return 0;
  const buf = Buffer.concat(blocks);
  const walk = new Uint32Array(buf.length / 4);
  for (let i = 0; i < walk.length; i++) walk[i] = buf.readUInt32LE(i * 4);
  const a = db.prepare('SELECT active_count FROM main.code_system WHERE served = 1').pluck().get();
  let prefix = walk.length >= a;
  for (let i = 0; prefix && i < a; i++) if (walk[i] > a) prefix = false;
  if (prefix) return 0;
  return writeOrderArray(db, 'active', walk.filter((id) => id <= a));
}

function toLE(a) {
  const buf = Buffer.alloc(a.length * 4);
  for (let i = 0; i < a.length; i++) buf.writeUInt32LE(a[i], i * 4);
  return buf;
}

/** computeTextIndex's Map(lang -> {words, counts}) -> ix_word rows; the counts (little-endian) in the row with word '' */
function writeWords(db, byLang, stem) {
  const { countsToLE } = require('../../sqlite-v2/text-index');
  const ins = db.prepare('INSERT INTO ix_word VALUES (?, ?, ?, ?)');
  let words = 0;
  for (const [lang, x] of byLang) {
    for (const [w, ids] of x.words) {
      if (w === '') throw new Error("ix_word: an empty word (the row with word '' holds the counts)");
      ins.run(lang, w, stem(w, lang), serialize(new sets.RoaringBitmap32(ids)));
      words++;
    }
    if (x.counts) ins.run(lang, '', '', countsToLE(x.counts));
  }
  return words;
}

module.exports = { buildIndexes, dropIndexes, writeHierarchyIsTree, ixTables, derivedByImporter, writeOrderArray, writeActiveOrder, setPropertyIds, conceptsMeaningSql, KIND, VK };

// node indexes.js <file> [--drop-only]: rebuild (or only drop) the ix_* tables of a built file, then
// finish it as the builder does (builder.js finishFile)
if (require.main === module) {
  const [file, flag] = process.argv.slice(2);
  const db = new Database(file);
  db.pragma('journal_mode = OFF');
  db.pragma('synchronous = OFF');
  const t0 = Date.now();
  if (flag === '--drop-only') { dropIndexes(db); db.exec('VACUUM'); console.log('dropped'); } else {
    const s = buildIndexes(db, { time: (name, fn) => { const t = Date.now(); const r = fn(); console.error(`${name}: ${((Date.now() - t) / 1000).toFixed(1)} s`); return r; } });
    const { analyze, finishFile } = require('./builder');
    analyze(db);
    // the contracts and the meta keys, as the builder checks a file it finishes
    finishFile(db, file);
    console.log(JSON.stringify({ seconds: (Date.now() - t0) / 1000, ...s }));
  }
  db.close();
}
