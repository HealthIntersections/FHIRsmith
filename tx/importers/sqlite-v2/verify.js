'use strict';

// node verify.js <file>: check a terminology file on request, read-only (tx/sqlite-v2/README.md
// "Contracts" and "Integrity facts"): the format, the meta values a reader checks, the id ranges and
// every contract the builder checks, and the integrity facts in meta `integrity` where the file
// states them. Prints each check; exits 1 when one fails, the file cannot be read included.
// Readers make none of these checks but the cheap id ranges (tx/sqlite-v2/store.js).

const fs = require('fs');
const Database = require('../../../library/sql/better-sqlite3');

/**
 * The checks, in order: [{check, ok, detail}]. Stops the contract checks at the first one broken
 * (checkContracts throws), and goes on with the others.
 * @param {string} file
 */
function verifyFile(file) {
  const { checkFormat } = require('../../sqlite-v2/store');
  const { readMeta } = require('../../sqlite-v2/meta');
  const { checkIntegrity } = require('../../sqlite-v2/integrity');
  const { checkContracts } = require('./builder');
  const out = [];
  const step = (check, fn) => {
    try {
      const detail = fn();
      out.push({ check, ok: true, detail: detail == null ? '' : String(detail) });
    } catch (e) {
      out.push({ check, ok: false, detail: e.message });
    }
  };
  if (!fs.existsSync(file)) throw new Error(`${file}: no such file`);
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    db.pragma('query_only = 1');
    step('format', () => { checkFormat(db, file); return 'tx-terminology/1'; });
    if (!out[0].ok) return out;
    let meta = null;
    step('meta', () => {
      meta = readMeta(db.prepare('SELECT key, value FROM main.meta').raw().all(), file);
      return `requires ${JSON.stringify(meta.requires)}${meta.ignored.length ? `; keys this reader does not know (ignored): ${meta.ignored.join(', ')}` : ''}`;
    });
    step('contracts', () => { checkContracts(db); return 'id ranges, catalog, index layout, statistics'; });
    const integrity = meta && meta.values.get('integrity');
    if (integrity) {
      for (const r of checkIntegrity(db, file, integrity)) out.push({ check: `integrity: ${r.check}`, ok: r.ok, detail: r.detail });
    } else {
      out.push({ check: 'integrity', ok: true, detail: 'the file states no integrity facts (meta integrity is optional)' });
    }
  } finally {
    db.close();
  }
  return out;
}

module.exports = { verifyFile };

if (require.main === module) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node verify.js <file>');
    process.exit(1);
  }
  let results;
  try {
    results = verifyFile(file);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.check}${r.detail ? ': ' + r.detail : ''}`);
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
