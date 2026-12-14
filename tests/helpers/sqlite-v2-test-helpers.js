'use strict';

// Shared fixtures and test helpers for sqlite-v2 Jest suites.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), prefix));
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

/** Merge a SNOMED CT RF2 snapshot directory tree into one _MERGED_ file per table. */
function mergeSnapshot(src, dst) {
  const groups = new Map();
  for (const f of walk(src)) {
    if (!f.endsWith('.txt') || /Readme|license/i.test(f)) continue;
    const rel = path.relative(src, f);
    const key = path.join(path.dirname(rel), path.basename(rel).replace(/_(INT|TEST1000003|LO1010000)_/, '_MERGED_'));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }
  for (const [k, files] of groups) {
    const out = path.join(dst, k);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, files.flatMap((f, i) => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).slice(i ? 1 : 0)).join('\n') + '\n');
  }
}

/**
 * The SNOMED CT test edition (the RF2 subset in tx/data/snomed) as a sqlite-v2 file, in dir.
 * @returns {Promise<string>} the file
 */
async function importSnomedTestEdition(dir) {
  const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');
  const src = path.resolve(__dirname, '../../tx/data/snomed');
  mergeSnapshot(src, path.join(dir, 'Snapshot'));
  const dest = path.join(dir, 'sct-test.db');
  await importSnomedV2({ source: path.join(dir, 'Snapshot'), dest, edition: '31000003106', version: '20250909',
    versionUri: 'http://snomed.info/xsct/31000003106/version/20250909', overwrite: true, log: () => {} });
  return dest;
}

// RXNCONSO: RXCUI|LAT|TS|LUI|STT|SUI|ISPREF|RXAUI|SAUI|SCUI|SDUI|SAB|TTY|CODE|STR|SRL|SUPPRESS|CVF
const rxConso = (cui, aui, sab, tty, str, sup = 'N') => [cui, 'ENG', '', '', '', '', '', aui, '', '', '', sab, tty, cui, str, '', sup, ''].join('|') + '|';
// RXNATOMARCHIVE: RXAUI|AUI|STR|ARCHIVE_TIMESTAMP|CREATED_TIMESTAMP|UPDATED_TIMESTAMP|CODE|IS_BRAND|LAT|
//                 LAST_RELEASED|SAUI|VSAB|RXCUI|SAB|TTY|MERGED_TO_RXCUI
const rxArchive = (cui, aui, tty, str) => [aui, '', str, '', '', '', cui, '', 'ENG', '', '', '', cui, 'RXNORM', tty, ''].join('|') + '|';
// RXNREL: RXCUI1|RXAUI1|STYPE1|REL|RXCUI2|RXAUI2|STYPE2|RELA|RUI|SRUI|SAB|SL|RG|DIR|SUPPRESS|CVF
const rxCuiRel = (cui1, rel, cui2, rela, sab = 'RXNORM') => [cui1, '', 'CUI', rel, cui2, '', 'CUI', rela, '', '', sab, '', '', '', 'N', ''].join('|') + '|';
const rxAuiRel = (aui1, rel, aui2, rela, sab) => ['', aui1, 'AUI', rel, '', aui2, 'AUI', rela, '', '', sab, '', '', '', '', ''].join('|') + '|';

/** Write a minimal synthetic RxNorm RRF fixture directory. */
function buildRrf(rrf, { withArchive = false, withRxSyAtom = false } = {}) {
  fs.mkdirSync(rrf, { recursive: true });
  const consoRows = [
    rxConso('100', '1001', 'RXNORM', 'SCD', 'drug a 10 MG Oral Tablet'),
    rxConso('100', '1003', 'MMSL', 'BD', 'drug a tablet (MMSL)'),
    ...(withRxSyAtom ? [rxConso('100', '1004', 'RXNORM', 'SY', 'drug a tablet')] : []),
    rxConso('200', '2001', 'RXNORM', 'IN', 'ingredient b'),
    rxConso('200', '2002', 'MMSL', 'IN', 'ingredient b (MMSL)'),
    rxConso('300', '3001', 'RXNORM', 'SBD', 'brand c 10 MG Oral Tablet'),
    rxConso('300', '3002', 'MTHSPL', 'SU', 'brand c (SPL)'),
    rxConso('400', '4001', 'RXNORM', 'IN', 'ingredient d'),
    rxConso('500', '5001', 'MMSL', 'BD', 'not an RxNorm concept'),
    rxConso('90', '9001', 'RXNORM', 'SCD', 'drug e 5 MG Oral Tablet'), // before 100 by number, after it as text
    rxConso('600', '6001', 'RXNORM', 'SCD', 'obsolete drug f', 'O'),
  ];
  const relRows = [
    rxCuiRel('200', 'RO', '100', 'has_ingredient'),
    rxCuiRel('400', 'RO', '100', 'has_ingredient'),
    rxCuiRel('100', 'RB', '300', 'tradename_of'),
    ...(withArchive ? [rxCuiRel('200', 'RO', '700', 'has_ingredient')] : []),
    rxAuiRel('2002', 'RO', '1003', 'has_ingredient', 'MMSL'),
    rxAuiRel('3001', 'SY', '3002', '', 'RXNORM'),
    ...(withRxSyAtom ? [rxAuiRel('1001', 'SY', '1004', '', 'RXNORM')] : []),
    rxAuiRel('2002', 'RO', '3002', 'has_active_ingredient', 'MTHSPL'),
    rxAuiRel('2002', 'RO', '5001', 'has_active_ingredient', 'MTHSPL'),
  ];
  const styRows = ['100|T200|||A|', '200|T121|||A|', '300|T200|||A|', '400|T121|||A|', '90|T200|||A|', '600|T200|||A|'];
  if (withArchive) styRows.push('700|T200|||A|');

  fs.writeFileSync(path.join(rrf, 'RXNCONSO.RRF'), consoRows.join('\n') + '\n');
  fs.writeFileSync(path.join(rrf, 'RXNREL.RRF'), relRows.join('\n') + '\n');
  fs.writeFileSync(path.join(rrf, 'RXNSTY.RRF'), styRows.join('\n') + '\n');
  if (withArchive) fs.writeFileSync(path.join(rrf, 'RXNATOMARCHIVE.RRF'), rxArchive('700', '7001', 'SCD', 'archived drug g') + '\n');
}

/** Register a sqlite-v2 factory on the first TX endpoint under both unversioned and versioned keys. */
function registerFactory(tx, uri, factory, { version = factory.version(), replace = false } = {}) {
  const p = tx.endpoints[0].provider;
  if (replace) {
    for (const key of [...p.codeSystemFactories.keys()]) {
      if (key === uri || key.startsWith(uri + '|')) p.codeSystemFactories.delete(key);
    }
  }
  p.codeSystemFactories.set(uri, factory);
  if (version) p.codeSystemFactories.set(`${uri}|${version}`, factory);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}

/** Clear endpoint expansion caches and POST a Parameters body to /tx/r5/<op>. */
async function postTx(app, tx, op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  return request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
}

module.exports = { tmpDir, walk, mergeSnapshot, importSnomedTestEdition, buildRrf, registerFactory, postTx };
