'use strict';
// Integrity facts of a terminology file (meta `integrity`, optional; README.md "Integrity facts"):
// written by the step that finishes a file (tx/importers/sqlite-v2/builder.js finishFile), checked on
// request by tx/importers/sqlite-v2/verify.js (checkIntegrity). Readers do not check them.
//
//   items    the number of item rows (item ids are exactly N+1 .. N+M)
//   schema   SHA-256 (lower-case hex) of `type TAB name TAB tbl_name TAB sql` for every row of
//            sqlite_master ORDER BY type, name (NULL sql as ''), rows joined by LF
//   catalog  SHA-256 of the catalog tables' rows, in CATALOG order: each row is the table name, TAB,
//            then every column (PRAGMA table_info order) as SQLite's quote(), joined by ','; rows of
//            all tables joined by LF. meta leaves out provenance.*, integrity and complete (written after it)

const crypto = require('crypto');
const fs = require('fs');

/** the catalog tables, in digest order, with their row order */
const CATALOG = Object.freeze([
  ['code_system', 'cs_id'],
  ['meta', 'key'],
  ['property', 'id'],
  ['property_member', 'parent_id, child_id'],
  ['item_use', 'use_id'],
  ['filter', 'id'],
  ['value_label', 'property_id, value'],
]);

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
    const where = table === 'meta' ? " WHERE substr(key, 1, 11) <> 'provenance.' AND key NOT IN ('integrity', 'complete')" : '';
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
 * Check the facts against the file: its length, the schema and catalog digests, the item count.
 * Returns [{check, ok, detail}].
 * @param {Database} db an open connection to the file
 * @param {string|null} file its path (null: no length check)
 * @param {{items, schema, catalog}} stored meta integrity
 */
function checkIntegrity(db, file, stored) {
  const out = [];
  const add = (check, ok, detail) => out.push({ check, ok, detail });
  if (file) {
    const size = fs.statSync(file).size;
    const pages = db.pragma('main.page_count', { simple: true }) * db.pragma('main.page_size', { simple: true });
    add('file length', size === pages, `${size} bytes, page_count * page_size = ${pages}`);
  }
  const schema = schemaDigest(db);
  add('schema digest', schema === stored.schema, `${schema}, meta integrity says ${stored.schema}`);
  const catalog = catalogDigest(db);
  add('catalog digest', catalog === stored.catalog, `${catalog}, meta integrity says ${stored.catalog}`);
  const items = db.prepare('SELECT count(*) FROM main.item').pluck().get();
  add('item count', items === stored.items, `${items} item rows, meta integrity says ${stored.items}`);
  return out;
}

module.exports = { CATALOG, schemaText, catalogText, schemaDigest, catalogDigest, computeIntegrity, integrityValue, checkIntegrity };
