'use strict';

// ndc-v2-classic (import-ndc-v2-classic.module.js): a classic NDC db built by main's importer from
// the fixture in tx/data/ndc, with a few rows added in SQL (an inactive product and its packages, a
// second package with the same 11-digit code, inactive, so the code means the first one; a package
// without an ndc_exclude_flag of its own), converted to a terminology file; then each request is answered by the classic provider (cs-ndc.js) and by
// the sqlite-v2 provider on the converted file, and the answers must be the same.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const Database = require('../../library/sql/better-sqlite3');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { NdcDataMigrator } = require('../../tx/importers/import-ndc.module');
const { NdcServicesFactory } = require('../../tx/cs/cs-ndc');
const { importNdcV2FromClassic } = require('../../tx/importers/import-ndc-v2-classic.module');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const NDC = 'http://hl7.org/fhir/sid/ndc';
let app, tx, dir, classic, v2, summary, had, before;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'ndc-from-classic-'));
  const classicFile = path.join(dir, 'classic.db');
  await new NdcDataMigrator().migrate(path.resolve(__dirname, '../../tx/data/ndc'), classicFile, 'X', { verbose: false });
  const db = new Database(classicFile);
  // 0002-0243 has left the directory, with its packages
  db.prepare("UPDATE NDCProducts SET Active = 0 WHERE Code = '0002-0243'").run();
  db.prepare("UPDATE NDCPackages SET Active = 0 WHERE ProductKey = (SELECT NDCKey FROM NDCProducts WHERE Code = '0002-0243')").run();
  // 00002-152-01 is 00002015201 too, like 0002-0152-01: the 11-digit code means the active one
  db.prepare(`INSERT INTO NDCPackages (NDCKey, ProductKey, Code, Code11, LastSeen, Active, Description)
    SELECT max(NDCKey) + 1, 1, '00002-152-01', '00002015201', '2020-01-01', 0, '1 VIAL in 1 CARTON' FROM NDCPackages`).run();
  db.prepare("INSERT INTO NDCProperties SELECT max(NDCKey), 1, 'ndc_exclude_flag', 'E' FROM NDCPackages").run();
  // 0002-0213 has a pharmacologic class twice (FDA's PHARM_CLASSES can repeat one)
  db.prepare(`UPDATE NDCProperties SET Value = 'Insulin [EPC]' WHERE Name = 'pharm_class' AND Value = 'Insulin [CS]'
    AND IsPackage = 0 AND NDCKey = (SELECT NDCKey FROM NDCProducts WHERE Code = '0002-0213')`).run();
  // 0002-0152-04 has no ndc_exclude_flag of its own: its product's is listed, in the product's place
  db.prepare("DELETE FROM NDCProperties WHERE IsPackage = 1 AND Name = 'ndc_exclude_flag' AND NDCKey = (SELECT NDCKey FROM NDCPackages WHERE Code = '0002-0152-04')").run();
  db.close();
  summary = await importNdcV2FromClassic({ source: classicFile, dest: path.join(dir, 'ndc.db'), overwrite: true, log: () => {} });
  app = await getTestApp();
  tx = getTxModule();
  classic = new NdcServicesFactory(tx.i18n, classicFile);
  await classic.load();
  v2 = await loadSqliteV2Factory(tx.i18n, path.join(dir, 'ndc.db'));
  const p = tx.endpoints[0].provider;
  had = p.codeSystemFactories.has(NDC);
  before = p.codeSystemFactories.get(NDC);
}, 120000);

afterAll(async () => {
  const p = tx.endpoints[0].provider;
  if (had) p.codeSystemFactories.set(NDC, before); else p.codeSystemFactories.delete(NDC);
  p.codeSystemFactories.delete(`${NDC}|20250711`);
  if (classic) await classic.close();
  if (v2) v2.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

function use(factory) {
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(NDC, factory);
  p.codeSystemFactories.set(`${NDC}|20250711`, factory);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}

// the answer without what differs between any two runs (ids, timestamps) and the narrative; an
// issue's details.text (a string) is kept, so the messages are compared
function stable(body) {
  return JSON.parse(JSON.stringify(body, (k, v) => (['id', 'timestamp', 'identifier', 'meta'].includes(k)
    || (k === 'text' && v && typeof v === 'object' && 'div' in v) ? undefined : v)));
}

async function both(op, parameter) {
  const out = [];
  for (const f of [classic, v2]) {
    use(f);
    const r = await request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
    out.push({ status: r.status, body: stable(r.body) });
  }
  return out;
}

const sys = { name: 'system', valueUri: NDC };
const code = (c) => ({ name: 'code', valueCode: c });
const vs = (include) => ({ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', url: 'http://example.org/vs', compose: { include: [{ system: NDC, ...include }] } } });

test('the conversion: products and packages, an 11-digit code for each package but the one it does not mean', () => {
  expect([summary.concepts, summary.activeConcepts]).toEqual([173, 169]);
  expect(summary.tables.identifier).toBe(101);
  expect([summary.importer.code11Shared, summary.importer.code11NotMeant, summary.importer.propertyOrderConflicts, summary.importer.repeatedValues]).toEqual([1, 1, 0, 2]);
});

test('the converted file is what answers (an 11-digit code: its own code-type, the 10-digit code as synonym)', async () => {
  const [a, b] = await both('CodeSystem/$lookup', [sys, code('00002015201'), { name: 'property', valueCode: 'code-type' }, { name: 'property', valueCode: 'synonym' }]);
  expect(v2).not.toBeInstanceOf(NdcServicesFactory);
  const props = (r) => r.body.parameter.filter((p) => p.name === 'property').map((p) => p.part.map((x) => x.valueCode ?? x.valueString));
  expect(props(b)).toEqual([['code-type', '11-digit'], ['synonym', '0002-0152-01']]);
  expect(props(a)).toEqual(props(b));
});

test.each([
  ['a product', [sys, code('0002-0213')]],
  ['a product, every property', [sys, code('0002-0213'), { name: 'property', valueCode: '*' }]],
  ['a package (10 digits)', [sys, code('0002-0152-01')]],
  ['a package whose product has a value twice', [sys, code('0002-0213-01')]],
  ['a package with its product\'s ndc_exclude_flag', [sys, code('0002-0152-04')]],
  ['a package by its 11-digit code', [sys, code('00002015201')]],
  ['the package the shared 11-digit code does not mean', [sys, code('00002-152-01')]],
  ['an inactive product', [sys, code('0002-0243')]],
  ['some properties', [sys, code('0002-0152-04'), { name: 'property', valueCode: 'synonym' }, { name: 'property', valueCode: 'pharm_class' }]],
  ['an unknown code', [sys, code('9999-9999')]],
])('$lookup: %s', async (name, params) => {
  const [a, b] = await both('CodeSystem/$lookup', params);
  expect(b).toEqual(a);
});

test.each([
  ['a package with its display', [sys, code('0002-0152-01'), { name: 'display', valueString: 'Zepbound, 1 VIAL, SINGLE-DOSE in 1 CARTON (0002-0152-01) / .5 mL in 1 VIAL, SINGLE-DOSE (package)' }]],
  ['a wrong display', [sys, code('0002-0213'), { name: 'display', valueString: 'Aspirin' }]],
  ['an 11-digit code', [sys, code('00002015204')]],
  ['an inactive product', [sys, code('0002-0243')]],
  ['an unknown code', [sys, code('9999-9999')]],
  ['an 11-digit code against code-type = 10-digit', [vs({ filter: [{ property: 'code-type', op: '=', value: '10-digit' }] }), { name: 'coding', valueCoding: { system: NDC, code: '00002015204' } }]],
  ['an 11-digit code against kind = package and code-type = 11-digit', [vs({ filter: [{ property: 'kind', op: '=', value: 'package' }, { property: 'code-type', op: '=', value: '11-digit' }] }), { name: 'coding', valueCoding: { system: NDC, code: '00002015204' } }]],
  ['a product against category = BLA', [vs({ filter: [{ property: 'category', op: '=', value: 'BLA' }] }), { name: 'coding', valueCoding: { system: NDC, code: '0002-0152' } }]],
])('$validate-code: %s', async (name, params) => {
  const [a, b] = await both(params[0].name === 'valueSet' ? 'ValueSet/$validate-code' : 'CodeSystem/$validate-code', params);
  expect(b).toEqual(a);
});

test.each([
  ['the whole system, counted', [vs({}), { name: 'count', valueInteger: 0 }]],
  ['the whole system', [vs({})]],
  ['inactive = true', [vs({ filter: [{ property: 'inactive', op: '=', value: 'true' }] })]],
  ['kind = product', [vs({ filter: [{ property: 'kind', op: '=', value: 'product' }] })]],
  ['category in BLA, NDA, with properties', [vs({ filter: [{ property: 'category', op: 'in', value: 'BLA,NDA' }] }), { name: 'count', valueInteger: 12 }, { name: 'property', valueString: 'code-type' }, { name: 'property', valueString: 'product' }]],
  ['category = BLA and code-type = 11-digit', [vs({ filter: [{ property: 'category', op: '=', value: 'BLA' }, { property: 'code-type', op: '=', value: '11-digit' }] })]],
  ['code-type = 11-digit, a page', [vs({ filter: [{ property: 'code-type', op: '=', value: '11-digit' }] }), { name: 'offset', valueInteger: 3 }, { name: 'count', valueInteger: 4 }]],
  ['code-type = 10-digit and code-type = 11-digit', [vs({ filter: [{ property: 'code-type', op: '=', value: '10-digit' }, { property: 'code-type', op: '=', value: '11-digit' }] })]],
  ['codes listed, an 11-digit one among them', [vs({ concept: [{ code: '00002015261' }, { code: '0002-0213' }] }), { name: 'property', valueString: '*' }]],
  ['a filter NDC does not have', [vs({ filter: [{ property: 'route', op: '=', value: 'ORAL' }] })]],
])('$expand: %s', async (name, params) => {
  const [a, b] = await both('ValueSet/$expand', params);
  expect(b).toEqual(a);
});
