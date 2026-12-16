'use strict';

// FHIRsmith classic CPT db -> terminology file (import-cpt-v2-classic.module.js): the CPT fragment
// (tx/data/cpt-fragment.db, the classic shape) is converted into the code system as "Using CPT
// with HL7 Standards" describes it (the same file cpt-v2 makes from a release, as far as the
// classic db goes): kinds from the code, the modifiers' classic kinds as kind and mod-* properties,
// a modifier's name and description split, the classic designation types as descriptor types, and
// telemedicine not carried. Then the sqlite-v2 provider reads it.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { importCptV2FromClassic } = require('../../tx/importers/import-cpt-v2-classic.module');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');

const FRAGMENT = path.resolve(__dirname, '../../tx/data/cpt-fragment.db');
let dir, dest, summary, db;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'cpt-from-classic-'));
  dest = path.join(dir, 'cpt.db');
  summary = await importCptV2FromClassic({ source: FRAGMENT, dest, overwrite: true, log: () => {} });
  db = new Database(dest, { readonly: true });
  await getTestApp();
}, 60000);

afterAll(async () => {
  if (db) db.close();
  await shutdownTestApp();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

const literals = (code) => db.prepare(`SELECT p.code AS name, l.value FROM literal l JOIN property p ON p.id = l.property_id
  JOIN concept c ON c.id = l.subject_id WHERE c.code = ? AND p.code <> 'modifier' ORDER BY p.id`).all(code).map((r) => `${r.name}=${r.value}`);
const uses = (code) => db.prepare(`SELECT DISTINCT u.code FROM item i JOIN item_use u ON u.use_id = i.use_id
  JOIN concept c ON c.id = i.concept_id WHERE c.code = ? ORDER BY u.code`).pluck().all(code);

test('every concept of the fragment is converted, in its order, with the fragment\'s version', () => {
  expect(db.prepare('SELECT code FROM concept ORDER BY id').pluck().all()).toEqual(['99202', '99203', '99252', '0001A', '25', '95', 'P1', '1P', 'F1']);
  expect(summary.importer).toMatchObject({ concepts: 9, codes: 4, modifiers: 5, inactive: 0, conceptsLeftOut: 0 });
  expect(db.prepare('SELECT version FROM code_system WHERE cs_id = 1').pluck().get()).toBe('2023');
});

test('a code: kind from the code, no telemedicine, the classic designation types as descriptor types', () => {
  expect(literals('99202')).toEqual(['kind=cat-I']);
  expect(literals('0001A')).toEqual(['kind=cat-I']);
  expect(uses('99202')).toEqual(['clinician', 'consumer', 'medium', 'short']);
  expect(db.prepare("SELECT COUNT(*) FROM property WHERE code IN ('telemedicine', 'orthopox')").pluck().get()).toBe(0);
});

test('a modifier: its classic kinds as kind and mod-* properties, its text split into name and description', () => {
  expect(literals('25')).toEqual(['kind=mod', 'mod-cat-I-and-III=1', 'mod-hou=1']);
  expect(literals('95')).toEqual(['kind=mod', 'mod-cat-I-and-III=1']);
  expect(literals('P1')).toEqual(['kind=mod', 'mod-aps=1']);
  expect(literals('1P')).toEqual(['kind=mod', 'mod-cat-II=1']);
  expect(literals('F1')).toEqual(['kind=mod-hcpcs']);
  const display = (code) => db.prepare('SELECT display FROM concept WHERE code = ?').pluck().get(code);
  expect(display('95')).toBe('Synchronous Telemedicine Service Rendered Via a Real-Time Interactive Audio and Video Telecommunications System');
  expect(db.prepare("SELECT COUNT(*) FROM item i JOIN concept c ON c.id = i.concept_id WHERE c.code = '95' AND i.kind = 1").pluck().get()).toBe(1);
  expect(display('P1')).toBe('A normal healthy patient');
  expect(display('F1')).toBe('Left hand, second digit');
});

test('the provider reads the file: expressions and their display', async () => {
  const tx = getTxModule();
  const factory = await loadSqliteV2Factory(tx.i18n, dest);
  try {
    const cs = await factory.build(new OperationContext('en', tx.i18n), []);
    const ok = await cs.locate('99202:25:F1');
    expect(ok.context).toBeTruthy();
    expect(await cs.display(ok.context)).toMatch(/ \| Significant, Separately Identifiable .* \| Left hand, second digit$/);
    expect((await cs.locate('99202:95')).context).toBeTruthy();
    expect((await cs.locate('99202:1P')).message).toMatch(/Category II modifier/);
    expect((await cs.locate('99202:P1')).message).toMatch(/physical status modifier/);
  } finally {
    factory.store.close();
  }
});

test('a version the classic db says otherwise is refused', async () => {
  await expect(importCptV2FromClassic({ source: FRAGMENT, dest: path.join(dir, 'other.db'), version: '2024', overwrite: true, log: () => {} }))
    .rejects.toThrow(/version 2024 given, but the classic db says 2023/);
});
