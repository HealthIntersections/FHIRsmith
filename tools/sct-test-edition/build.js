#!/usr/bin/env node
'use strict';

/**
 * Builds the SNOMED CT test edition (the RF2 subset in tx/data/snomed: the international, LOINC
 * Extension and TEST1000003 modules) as a sqlite-v2 file, as the tests and the tx-ecosystem test
 * library use it: the modules merged into one snapshot, edition 31000003106, version 20250909, and
 * the version URI the tx-ecosystem test cases expect (http://snomed.info/xsct/...).
 *
 *   node tools/sct-test-edition/build.js [dest]   (default: sct_test_20250909.db in the data
 *                                                  directory's terminology-cache)
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

/** Merge a SNOMED CT RF2 snapshot directory tree into one _MERGED_ file per table (the tests use it too). */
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

async function main() {
  const src = path.resolve(__dirname, '../../tx/data/snomed');
  const folders = require('../../library/server/folder-setup');
  const dest = path.resolve(process.argv[2] || path.join(folders.subDir('terminology-cache'), 'sct_test_20250909.db'));
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'sct-test-edition-'));
  try {
    mergeSnapshot(src, path.join(work, 'Snapshot'));
    await importSnomedV2({ source: path.join(work, 'Snapshot'), dest, edition: '31000003106', version: '20250909',
      versionUri: 'http://snomed.info/xsct/31000003106/version/20250909',
      license: fs.readFileSync(path.join(src, 'license.txt'), 'utf8'), overwrite: true, log: () => {} });
    console.log(`built ${dest}`);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

module.exports = { walk, mergeSnapshot };

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
