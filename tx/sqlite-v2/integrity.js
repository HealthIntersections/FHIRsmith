'use strict';
// Integrity facts of a terminology file (meta `integrity`, README.md "Integrity facts"): written by
// the step that finishes a file (tx/importers/sqlite-v2/builder.js finishFile), checked by a reader
// at open (checkIntegrity) for a file with `requires`. Every check reads the catalog tables and a
// few index pages only.
//
//   items    the number of item rows (item ids are exactly N+1 .. N+M)
//   schema   SHA-256 (lower-case hex) of `type TAB name TAB tbl_name TAB sql` for every row of
//            sqlite_master ORDER BY type, name (NULL sql as ''), rows joined by LF
//   catalog  SHA-256 of the catalog tables' rows, in CATALOG order: each row is the table name, TAB,
//            then every column (PRAGMA table_info order) as SQLite's quote(), joined by ','; rows of
//            all tables joined by LF. meta leaves out provenance.* and integrity

const crypto = require('crypto');
const fs = require('fs');

/** the catalog tables, in digest order, with their row order */
const CATALOG = Object.freeze([
  ['code_system', 'cs_id'],
  ['meta', 'key'],
  ['property', 'id'],
  ['property_member', 'parent_id, child_id'],
  ['item_use', 'use_id'],
  ['value_label', 'property_id, value'],
]);

// min and max in separate statements: SQLite reads one end of the rowid b-tree for a lone min() or
// max(), and scans the table for both in one statement
const minMax = (db, table) => [db.prepare(`SELECT min(id) FROM main.${table}`).pluck().get(), db.prepare(`SELECT max(id) FROM main.${table}`).pluck().get()];

const sha256 = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

/** the text the schema digest is made of */
function schemaText(db) {
  return db.prepare('SELECT type, name, tbl_name, sql FROM main.sqlite_master ORDER BY type, name').raw().all()
    .map(([type, name, tbl, sql]) => `${type}\t${name}\t${tbl}\t${sql ?? ''}`).join('\n');
}

/** the text the catalog digest is made of */
function catalogText(db) {
  const lines = [];
  for (const [table, order] of CATALOG) {
    const cols = db.prepare(`PRAGMA main.table_info("${table}")`).all().sort((a, b) => a.cid - b.cid).map((c) => c.name);
    const expr = cols.map((c) => `quote("${c.replace(/"/g, '""')}")`).join(" || ',' || ");
    const where = table === 'meta' ? " WHERE substr(key, 1, 11) <> 'provenance.' AND key <> 'integrity'" : '';
    for (const row of db.prepare(`SELECT ${expr} FROM main."${table}"${where} ORDER BY ${order}`).pluck().iterate()) lines.push(`${table}\t${row}`);
  }
  return lines.join('\n');
}

const schemaDigest = (db) => sha256(schemaText(db));
const catalogDigest = (db) => sha256(catalogText(db));

/** the facts as a finished file states them (meta integrity); counts every item row */
function computeIntegrity(db) {
  return { items: db.prepare('SELECT count(*) FROM main.item').pluck().get(), schema: schemaDigest(db), catalog: catalogDigest(db) };
}

/** meta integrity's text, as writers write it */
function integrityValue(facts) {
  return JSON.stringify({ items: facts.items, schema: facts.schema, catalog: facts.catalog });
}

/**
 * The checks a reader makes at open (a file with `requires`). Throws, naming the check, on the first
 * failure.
 * @param {Database} db an open connection to the file
 * @param {string|null} file its path (null: no length check, e.g. an in-memory database)
 * @param {{items, schema, catalog}} stored meta integrity
 * @param {{n: number, a: number}} counts code_system concept_count and active_count of the served system
 */
function checkIntegrity(db, file, stored, { n, a }) {
  const name = file || 'the file';
  const fail = (check, detail) => { throw new Error(`${name}: integrity check failed: ${check} (${detail}); the file is damaged or was changed after it was built`); };
  // 1. length: catches truncation and appended bytes
  if (file) {
    const size = fs.statSync(file).size;
    const pages = db.pragma('main.page_count', { simple: true }) * db.pragma('main.page_size', { simple: true });
    if (size !== pages) fail('file length', `${size} bytes, page_count * page_size = ${pages}`);
  }
  // 2. schema
  const schema = schemaDigest(db);
  if (schema !== stored.schema) fail('schema digest', `${schema}, meta integrity says ${stored.schema}`);
  // 3. catalog
  const catalog = catalogDigest(db);
  if (catalog !== stored.catalog) fail('catalog digest', `${catalog}, meta integrity says ${stored.catalog}`);
  // 4. concept ids 1..N, 1..A active
  const [lo, hi] = minMax(db, 'concept');
  if (n > 0 ? (lo !== 1 || hi !== n) : lo != null) fail('concept ids', `min ${lo}, max ${hi}, concept_count ${n}`);
  const activeOf = (id) => db.prepare('SELECT active FROM main.concept WHERE id = ?').pluck().get(id);
  if (a > 0 && activeOf(a) !== 1) fail('active concepts', `concept ${a} (active_count) is not active`);
  if (a < n && activeOf(a + 1) !== 0) fail('active concepts', `concept ${a + 1} (active_count + 1) is not inactive`);
  // 5. items N+1 .. N+M
  const m = stored.items;
  const [ilo, ihi] = minMax(db, 'item');
  if (m > 0 ? (ilo !== n + 1 || ihi !== n + m) : ilo != null) fail('item ids', `min ${ilo}, max ${ihi}, expected ${n + 1} .. ${n + m}`);
  // 6. the all and active sets
  const card = (kind) => db.prepare('SELECT card FROM main.ix_set WHERE kind = ? AND property_id = 0 AND value = 0 AND value_kind = 0').pluck().get(kind) ?? 0;
  const all = card(1), act = card(2);
  if (all !== n) fail('ix_set all', `card ${all}, concept_count ${n}`);
  if (act !== a) fail('ix_set active', `card ${act}, active_count ${a}`);
}

module.exports = { CATALOG, schemaText, catalogText, schemaDigest, catalogDigest, computeIntegrity, integrityValue, checkIntegrity };
