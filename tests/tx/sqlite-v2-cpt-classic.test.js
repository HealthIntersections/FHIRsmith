'use strict';

// FHIRsmith classic CPT db -> terminology file (import-cpt-v2-classic.module.js): convert the CPT
// fragment (tx/data/cpt-fragment.db, the classic shape), then ask the server the same questions
// with the classic provider (tx/cs/cs-cpt.js) and with the sqlite-v2 provider on the converted file,
// and compare the answers: $lookup (plain codes, a code with two kinds, an expression), $validate-code
// (a code, a display, an expression, an unknown code), filters (kind, modifier, modified) and an
// expansion of the whole system.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { CPTServicesFactory } = require('../../tx/cs/cs-cpt');
const { importCptV2FromClassic } = require('../../tx/importers/import-cpt-v2-classic.module');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const CPT = 'http://www.ama-assn.org/go/cpt';
const FRAGMENT = path.resolve(__dirname, '../../tx/data/cpt-fragment.db');
let app, tx, dir, classic, v2, summary, factories, saved;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'cpt-from-classic-'));
  summary = await importCptV2FromClassic({ source: FRAGMENT, dest: path.join(dir, 'cpt.db'), overwrite: true, log: () => {} });
  app = await getTestApp();
  tx = getTxModule();
  classic = new CPTServicesFactory(tx.i18n, FRAGMENT, { readOnly: true });
  await classic.load();
  v2 = await loadSqliteV2Factory(tx.i18n, path.join(dir, 'cpt.db'));
  factories = tx.endpoints[0].provider.codeSystemFactories;
  saved = [CPT, CPT + '|2023'].map((k) => [k, factories.has(k), factories.get(k)]);
}, 60000);

afterAll(async () => {
  for (const [k, had, f] of saved || []) {
    if (had) factories.set(k, f);
    else factories.delete(k);
  }
  if (v2) v2.store.close();
  await shutdownTestApp();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

function use(factory) {
  factories.set(CPT, factory);
  factories.set(CPT + '|2023', factory);
}

/** the answer, without what differs by run (ids, timestamps) */
function clean(body) {
  return JSON.parse(JSON.stringify(body, (k, v) => (['id', 'timestamp', 'identifier', 'meta'].includes(k) ? undefined : v)));
}

async function ask(op, parameter) {
  const out = [];
  for (const f of [classic, v2]) {
    use(f);
    for (const e of tx.endpoints) e.expansionCache.clearAll();
    const res = await request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
    out.push({ status: res.status, body: clean(res.body) });
  }
  return out;
}

const sys = { name: 'system', valueUri: CPT };
const code = (c) => ({ name: 'code', valueCode: c });
const vs = (include) => ({ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: CPT, ...include }] } } });
const flt = (property, value) => ({ filter: [{ property, op: '=', value }] });

test('every concept, property and designation of the fragment is converted', () => {
  expect(summary.concepts).toBe(9);
  expect(summary.importer).toMatchObject({ concepts: 9, modifiers: 5, propertyRowsSkipped: 0, designationRowsSkipped: 0, conceptsWithoutText: 0 });
});

test.each([
  ['99202', []],
  ['25', []],
  ['25', [{ name: 'property', valueCode: '*' }]],
  ['99202:25', []],
  ['99203:95', [{ name: 'property', valueCode: '*' }]],
])('$lookup %s %j: the same answer', async (c, extra) => {
  const [a, b] = await ask('CodeSystem/$lookup', [sys, code(c), ...extra]);
  expect(a.status).toBe(200);
  expect(b).toEqual(a);
});

test('$lookup of an unknown code: the same answer', async () => {
  const [a, b] = await ask('CodeSystem/$lookup', [sys, code('00000')]);
  expect(a.status).toBe(404);
  expect(b).toEqual(a);
});

test.each([
  [[code('99252')]],
  [[code('P1'), { name: 'display', valueString: 'A normal healthy patient' }]],
  [[code('P1'), { name: 'display', valueString: 'Not the display' }]],
  [[code('00000')]],
  [[code('99202:95')]],
  [[code('99252:95')]],
  [[code('99202:ZZ')]],
])('CodeSystem/$validate-code %j: the same answer', async (params) => {
  const [a, b] = await ask('CodeSystem/$validate-code', [sys, ...params]);
  expect(a.status).toBe(200);
  expect(b).toEqual(a);
});

test.each([
  ['kind', 'cat-2', '1P'],
  ['kind', 'cat-2', '99202'],
  ['modifier', 'true', '25'],
  ['modifier', 'false', '25'],
  ['modified', 'true', '99202:25'],
  ['modified', 'false', '99202:25'],
  ['modified', 'false', '99202'],
])('ValueSet/$validate-code with %s = %s, %s: the same answer', async (p, v, c) => {
  const [a, b] = await ask('ValueSet/$validate-code', [vs(flt(p, v)), sys, code(c)]);
  expect(a.status).toBe(200);
  expect(b).toEqual(a);
});

test.each([
  ['the whole system', {}],
  ['kind = cat-2', flt('kind', 'cat-2')],
  ['kind = general', flt('kind', 'general')],
  ['modifier = true', flt('modifier', 'true')],
  ['modified = true', flt('modified', 'true')],
])('$expand of %s: the same answer', async (name, include) => {
  const [a, b] = await ask('ValueSet/$expand', [vs(include)]);
  expect(a.status).toBe(200);
  expect(b).toEqual(a);
});

test('a version that does not match the classic Information is refused', async () => {
  await expect(importCptV2FromClassic({ source: FRAGMENT, dest: path.join(dir, 'x.db'), version: '2024', overwrite: true, log: () => {} }))
    .rejects.toThrow(/classic db says 2023/);
});
