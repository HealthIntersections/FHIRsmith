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
const folders = require('../../library/server/folder-setup');
const { mergeSnapshot } = require('../../tests/helpers/sqlite-v2-test-helpers');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');

async function main() {
  const src = path.resolve(__dirname, '../../tx/data/snomed');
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

main().catch((e) => { console.error(e.message); process.exit(1); });
