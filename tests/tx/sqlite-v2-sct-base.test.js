'use strict';

// An extension distributed without the edition it extends (snomed-v2 import -b, --base): the base
// edition's Snapshot is read first, then the extension's, whose row for a component replaces the
// base's. Here the test edition (tx/data/snomed) split back into what it is made of: the
// International files as the base, the TEST and LOINC modules' files as the extension.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');
const { walk, mergeSnapshot } = require('../helpers/sqlite-v2-test-helpers');

const SRC = path.resolve(__dirname, '../../tx/data/snomed');
const TABLES = ['concept', 'item', 'link', 'literal', 'record', 'identifier'];
let dir;

/** the files of SRC that `pick` chooses, copied to dst with their folders */
function copy(dst, pick) {
  for (const f of walk(SRC)) {
    if (!f.endsWith('.txt') || /Readme|license/i.test(f) || !pick(path.basename(f))) continue;
    const out = path.join(dst, path.relative(SRC, f));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.copyFileSync(f, out);
  }
}

const run = (name, cfg, log = () => {}) => importSnomedV2({ dest: path.join(dir, `${name}.db`), edition: '31000003106', version: '20250909',
  overwrite: true, normalForms: false, log, ...cfg });

function read(name, fn) {
  const db = new Database(path.join(dir, `${name}.db`), { readonly: true });
  try { return fn(db); } finally { db.close(); }
}
const counts = (name) => read(name, (db) => Object.fromEntries(TABLES.map((t) => [t, db.prepare(`SELECT count(*) FROM ${t}`).pluck().get()])));
const concepts = (name) => read(name, (db) => db.prepare('SELECT code, active, display FROM concept ORDER BY code').all());
const items = (name) => read(name, (db) => db.prepare('SELECT external_id, text, active, preferred, language FROM item ORDER BY external_id, text').all());

const append = (file, row) => fs.appendFileSync(file, row.join('\t') + '\n');
const only = (folder, test) => walk(folder).find((f) => test(path.basename(f)));

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-sct-base-'));
  const isInt = (n) => n.includes('_INT_');
  // the whole edition as one snapshot, as the other tests import it
  mergeSnapshot(SRC, path.join(dir, 'whole', 'Snapshot'));
  // the base: the International files
  copy(path.join(dir, 'base', 'Snapshot'), isInt);
  // the extension: the other modules' files, one file per table
  copy(path.join(dir, 'parts'), (n) => !isInt(n));
  mergeSnapshot(path.join(dir, 'parts'), path.join(dir, 'ext', 'Snapshot'));
  // the same extension, also changing components of its base
  mergeSnapshot(path.join(dir, 'parts'), path.join(dir, 'ext2', 'Snapshot'));
  const ext2 = path.join(dir, 'ext2', 'Snapshot');
  // retires a base concept
  append(only(ext2, (n) => n.startsWith('sct2_Concept_')), ['67540009', '20250909', '0', '31000003106', '900000000000074008']);
  // rewords a base description, retires another
  const descriptions = only(ext2, (n) => n.startsWith('sct2_Description_') && n.includes('-en'));
  append(descriptions, ['59338013', '20250909', '1', '31000003106', '35566002', 'en', '900000000000013009', 'Hematoma (reworded)', '900000000000448009']);
  append(descriptions, ['486214017', '20250909', '0', '31000003106', '35566002', 'en', '900000000000013009', 'Haematoma', '900000000000448009']);
  // retires a base relationship
  append(only(ext2, (n) => n.startsWith('sct2_Relationship_')), ['53371000003021', '20250909', '0', '31000003106', '35566002', '50960005', '0', '116680003', '900000000000011006', '900000000000451002']);
  // retires a member of a base reference set (the extension has no file for it: a new one)
  const simple = path.join(ext2, 'Refset', 'der2_Refset_SimpleSnapshot_MERGED_20250909.txt');
  fs.writeFileSync(simple, 'id\teffectiveTime\tactive\tmoduleId\trefsetId\treferencedComponentId\n');
  append(simple, ['8f838198-0fdd-4154-b56f-b2588536e326', '20250909', '0', '31000003106', '723264001', '302525009']);

  await run('whole', { source: path.join(dir, 'whole', 'Snapshot') });
  await run('layered', { source: path.join(dir, 'ext', 'Snapshot'), base: path.join(dir, 'base') });
  await run('changed', { source: ext2, base: path.join(dir, 'base') });
}, 300000);

afterAll(() => {
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

describe('snomed-v2 import --base', () => {
  test('an extension over its base is the edition imported whole', () => {
    expect(counts('layered')).toEqual(counts('whole'));
    expect(concepts('layered')).toEqual(concepts('whole'));
    expect(items('layered')).toEqual(items('whole'));
  });

  test('the extension\'s row for a concept replaces the base\'s', () => {
    const get = (name) => read(name, (db) => db.prepare('SELECT active FROM concept WHERE code = ?').pluck().all('67540009'));
    expect(get('layered')).toEqual([1]);
    expect(get('changed')).toEqual([0]);
    expect(counts('changed').concept).toBe(counts('layered').concept);
  });

  test('the extension\'s row for a description replaces the base\'s', () => {
    const get = (name, id) => read(name, (db) => db.prepare('SELECT text, active FROM item WHERE external_id = ?').all(id));
    expect(get('layered', 59338013)).toEqual([{ text: 'Hematoma', active: 1 }]);
    expect(get('changed', 59338013)).toEqual([{ text: 'Hematoma (reworded)', active: 1 }]);
    expect(get('changed', 486214017)).toEqual([{ text: 'Haematoma', active: 0 }]);
    expect(counts('changed').item).toBe(counts('layered').item);
    // and the display is worked out from what is left
    expect(read('changed', (db) => db.prepare('SELECT display FROM concept WHERE code = ?').pluck().get('35566002'))).toBe('Hematoma (reworded)');
  });

  test('the extension\'s row for a relationship replaces the base\'s', () => {
    const get = (name) => read(name, (db) => db.prepare(`SELECT l.active FROM link l JOIN concept s ON s.id = l.subject_id JOIN concept t ON t.id = l.target_id
      WHERE s.code = ? AND t.code = ?`).pluck().all('35566002', '50960005'));
    expect(get('layered')).toEqual([1]);
    expect(get('changed')).toEqual([0]);
  });

  test('an inactive member row in the extension retires the base\'s member', () => {
    expect(counts('changed').record).toBe(counts('layered').record - 1);
  });

  test('an extension on its own says what it needs', async () => {
    const said = [];
    const summary = await run('alone', { source: path.join(dir, 'ext', 'Snapshot') }, (m) => said.push(m));
    expect(summary.concepts).toBeLessThan(counts('layered').concept);
    expect(said.filter((m) => m.startsWith('WARNING') && m.includes('--base')).length).toBe(1);
  });

  test('an edition imported whole has nothing to say about a base', async () => {
    const said = [];
    await run('whole2', { source: path.join(dir, 'whole', 'Snapshot') }, (m) => said.push(m));
    expect(said.filter((m) => m.includes('--base'))).toEqual([]);
  });

  test('a base that isn\'t there, or isn\'t an edition, is refused', async () => {
    await expect(run('nobase', { source: path.join(dir, 'ext', 'Snapshot'), base: path.join(dir, 'nowhere') })).rejects.toThrow(/not a directory/);
    await expect(run('extbase', { source: path.join(dir, 'ext', 'Snapshot'), base: path.join(dir, 'ext2', 'Snapshot', 'Refset') })).rejects.toThrow(/not an RF2 Snapshot/);
  });
});
