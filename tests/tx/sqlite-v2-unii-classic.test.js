'use strict';

// Classic UNII db -> terminology file (import-unii-v2-classic.module.js): build a classic db from
// the UNII test source with main's importer, convert it, and serve both through the server: the
// sqlite-v2 provider must answer as cs-unii.js does ($lookup, $validate-code with displays and an
// unknown code, whole-system and enumerated expansions, a filter and a text filter it refuses).
// Then the shape of older classic files, whose source had no Display Name column (Display NULL).

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const Database = require('../../library/sql/better-sqlite3');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { UniiServicesFactory } = require('../../tx/cs/cs-unii');
const { UniiDataMigrator } = require('../../tx/importers/import-unii.module');
const { importUniiV2FromClassic } = require('../../tx/importers/import-unii-v2-classic.module');

const URI = 'http://fdasis.nlm.nih.gov';
const VERSION = '20250702';
const SRC = path.resolve(__dirname, '../data/unii-source-testing.txt');
let app, tx, dir, hadBefore, prevFactory;
const factories = {};
const summaries = {};

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'unii-from-classic-'));
  await new UniiDataMigrator().migrate(SRC, path.join(dir, 'named.db'), VERSION, false);
  // an older classic file: the source had no Display Name column
  fs.copyFileSync(path.join(dir, 'named.db'), path.join(dir, 'unnamed.db'));
  const db = new Database(path.join(dir, 'unnamed.db'));
  db.prepare('UPDATE Unii SET Display = NULL').run();
  db.close();
  app = await getTestApp();
  tx = getTxModule();
  for (const shape of ['named', 'unnamed']) {
    summaries[shape] = await importUniiV2FromClassic({ source: path.join(dir, `${shape}.db`), dest: path.join(dir, `${shape}-v2.db`), overwrite: true, log: () => {} });
    const classic = new UniiServicesFactory(tx.i18n, path.join(dir, `${shape}.db`));
    await classic.load();
    factories[shape] = { classic, v2: await loadSqliteV2Factory(tx.i18n, path.join(dir, `${shape}-v2.db`)) };
  }
  const p = tx.endpoints[0].provider;
  hadBefore = p.codeSystemFactories.has(URI);
  prevFactory = p.codeSystemFactories.get(URI);
}, 120000);

afterAll(async () => {
  if (tx) {
    const p = tx.endpoints[0].provider;
    p.codeSystemFactories.delete(`${URI}|${VERSION}`);
    if (hadBefore) p.codeSystemFactories.set(URI, prevFactory);
    else p.codeSystemFactories.delete(URI);
  }
  for (const f of Object.values(factories)) {
    await f.classic.close();
    f.v2.store.close();
  }
  await shutdownTestApp();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

async function post(factory, op, parameter) {
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(`${URI}|${VERSION}`, factory);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  const r = await request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
  return { status: r.status, body: JSON.parse(JSON.stringify(r.body, (k, v) => (['id', 'timestamp', 'identifier'].includes(k) ? undefined : v))) };
}

const sys = { name: 'system', valueUri: URI };
const url = { name: 'url', valueUri: URI };
const code = (c) => ({ name: 'code', valueCode: c });
const vs = (include) => ({ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, ...include }] } } });
const OPERATIONS = [
  ['$lookup', 'CodeSystem/$lookup', [sys, code('2T8Q726O95')]],
  ['$lookup of an unknown code', 'CodeSystem/$lookup', [sys, code('ZZZZZZZZZZ')]],
  ['$validate-code', 'CodeSystem/$validate-code', [url, code('2T8Q726O95')]],
  ['$validate-code, the display', 'CodeSystem/$validate-code', [url, code('2T8Q726O95'), { name: 'display', valueString: 'LAMIVUDINE' }]],
  ['$validate-code, another name in another case', 'CodeSystem/$validate-code', [url, code('2T8Q726O95'), { name: 'display', valueString: '3tc' }]],
  ['$validate-code, a wrong display', 'CodeSystem/$validate-code', [url, code('2T8Q726O95'), { name: 'display', valueString: 'WRONG' }]],
  ['$validate-code, a version prefix', 'CodeSystem/$validate-code', [url, code('2T8Q726O95'), { name: 'version', valueString: '2025' }]],
  ['$validate-code of an unknown code', 'CodeSystem/$validate-code', [url, code('ZZZZZZZZZZ')]],
  ['$validate-code, case sensitive', 'CodeSystem/$validate-code', [url, code('2t8q726o95')]],
  ['whole-system $expand, paged', 'ValueSet/$expand', [vs({}), { name: 'offset', valueInteger: 5 }, { name: 'count', valueInteger: 10 }]],
  ['whole-system $expand', 'ValueSet/$expand', [vs({})]],
  ['$expand of listed codes with designations', 'ValueSet/$expand', [vs({ concept: [{ code: '2T8Q726O95' }, { code: 'M3CPC50MZS' }] }), { name: 'includeDesignations', valueBoolean: true }]],
  ['$expand with a text filter', 'ValueSet/$expand', [vs({}), { name: 'filter', valueString: 'lamiv' }]],
  ['$expand with a filter', 'ValueSet/$expand', [vs({ filter: [{ property: 'concept', op: 'is-a', value: '2T8Q726O95' }] })]],
];

// the one known difference: in a file with no Display, cs-unii.js lists the first name as a
// plain designation; the terminology file's display is that name, and $lookup lists the display
// first as the preferred designation for its language (display-first, as for every sqlite-v2 file)
const PREFERRED = { name: 'use', valueCoding: { system: 'http://terminology.hl7.org/CodeSystem/hl7TermMaintInfra', code: 'preferredForLanguage', display: 'Preferred For Language' } };
function displayFirst(shape, op, classic) {
  if (shape !== 'unnamed' || op !== 'CodeSystem/$lookup' || classic.status !== 200) return classic;
  const out = structuredClone(classic);
  const first = out.body.parameter.find((p) => p.name === 'designation').part;
  first.splice(first.findIndex((p) => p.name === 'value'), 0, PREFERRED);
  return out;
}

describe.each(['named', 'unnamed'])('a classic file %s', (shape) => {
  test.each(OPERATIONS)('%s: as cs-unii.js answers', async (name, op, parameter) => {
    const classic = await post(factories[shape].classic, op, parameter);
    expect(classic.status).toBeLessThan(500);
    expect(await post(factories[shape].v2, op, parameter)).toEqual(displayFirst(shape, op, classic));
  });
});

test('the converted files: concepts, names, displays and the reading', () => {
  const src = new Database(path.join(dir, 'named.db'), { readonly: true });
  const codes = src.prepare('SELECT count(*) FROM Unii').pluck().get();
  src.close();
  expect(summaries.named.concepts).toBe(codes);
  const read = (shape) => {
    const db = new Database(path.join(dir, `${shape}-v2.db`), { readonly: true });
    try {
      return {
        cs: db.prepare('SELECT uri, version, release_date, case_sensitive, default_language FROM code_system').get(),
        compatibility: JSON.parse(db.prepare("SELECT value FROM meta WHERE key = 'compatibility'").pluck().get()),
        version: JSON.parse(db.prepare("SELECT value FROM meta WHERE key = 'version'").pluck().get()),
        display: db.prepare("SELECT display FROM concept WHERE code = '2T8Q726O95'").pluck().get(),
        counts: db.prepare('SELECT (SELECT count(*) FROM concept), (SELECT count(*) FROM item), (SELECT count(*) FROM filter), (SELECT count(*) FROM property)').raw().get(),
      };
    } finally { db.close(); }
  };
  const named = read('named'), unnamed = read('unnamed');
  expect(named.cs).toEqual({ uri: URI, version: VERSION, release_date: VERSION, case_sensitive: 1, default_language: 'en' });
  expect(named.version).toEqual({ match: 'prefix' });
  expect(named.compatibility).toEqual({ unknownCodeMessageId: { id: 'UNII_CODE_NOT_FOUND', params: ['code'] } });
  expect(unnamed.compatibility).toEqual({ unknownCodeMessageId: { id: 'UNII_CODE_NOT_FOUND', params: ['code'] } });
  expect(named.display).toBe('LAMIVUDINE');
  expect(unnamed.display).toBe('(-)-1-((2R,5S)-2-(HYDROXYMETHYL)-1,3-OXATHIOLAN-5-YL)CYTOSINE');
  expect(named.counts).toEqual([codes, summaries.named.importer.designations, 0, 0]);
  // the same, less one item per concept: the first name is the display, not an item as well
  expect(unnamed.counts).toEqual([codes, named.counts[1] - codes, 0, 0]);
  expect(summaries.unnamed.importer.displayFromFirstName).toBe(codes);
});

test('a version that does not match the classic UniiVersion is refused', async () => {
  await expect(importUniiV2FromClassic({ source: path.join(dir, 'named.db'), dest: path.join(dir, 'x.db'), version: '2023', overwrite: true, log: () => {} }))
    .rejects.toThrow(/classic db says 20250702/);
});

test('an import that fails part way leaves the existing file as it was, and no stage or build file', async () => {
  // a classic db whose last Unii row has no code: the importer stops in its first stage
  const broken = path.join(dir, 'broken.db');
  fs.copyFileSync(path.join(dir, 'named.db'), broken);
  const db = new Database(broken);
  db.prepare("UPDATE Unii SET Code = '' WHERE UniiKey = (SELECT max(UniiKey) FROM Unii)").run();
  db.close();
  const dest = path.join(dir, 'kept-v2.db');
  fs.copyFileSync(path.join(dir, 'named-v2.db'), dest);
  const before = fs.readFileSync(dest);
  await expect(importUniiV2FromClassic({ source: broken, dest, overwrite: true, log: () => {} })).rejects.toThrow(/has no code/);
  expect(fs.readFileSync(dest).equals(before)).toBe(true);
  expect(fs.readdirSync(dir).filter((f) => f.startsWith('kept-v2.db.'))).toEqual([]);
});
