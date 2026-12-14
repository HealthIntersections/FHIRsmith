'use strict';

// An include of the whole SNOMED CT edition has its inactive concepts: they are listed (last: the
// hierarchy walk doesn't reach them), as count=0 counts them and $validate-code has them. They
// were left out of the listing (review of #520), so the three disagreed.

const fs = require('fs');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

const SCT = 'http://snomed.info/sct';
const ROOT = '138875005';
const INACTIVE = ['155728006', '155729003', '268677005', '307530000', '57371010000105', '1000351000003102', '1000381000003107'];

let app, tx, dir, factory;

beforeAll(async () => {
  app = await getTestApp();
  tx = getTxModule();
  dir = tmpDir('sct-whole-inactive-');
  factory = new SnomedV2Factory(tx.i18n, await importSnomedTestEdition(dir));
  await factory.load();
  const p = tx.endpoints[0].provider;
  for (const key of [...p.codeSystemFactories.keys()]) if (key === SCT || key.startsWith(SCT + '|')) p.codeSystemFactories.delete(key);
  p.codeSystemFactories.set(SCT, factory);
  p.codeSystemFactories.set(SCT + '|' + factory.version(), factory);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}, 180000);

afterAll(async () => {
  await shutdownTestApp();
  if (factory && factory.store) factory.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

async function expand(parameter) {
  const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter });
  expect(res.status).toBe(200);
  return res.body.expansion;
}

const WHOLE = { name: 'url', valueUri: SCT + '?fhir_vs' };

describe('SNOMED CT: the whole edition has its inactive concepts', () => {
  test('the listing has as many codes as count=0 says, the inactive ones last', async () => {
    const total = (await expand([WHOLE, { name: 'count', valueInteger: 0 }])).total;
    const exp = await expand([WHOLE, { name: 'count', valueInteger: 5000 }]);
    expect(exp.total).toBe(total);
    expect(exp.contains).toHaveLength(total);
    expect(exp.contains.filter((c) => c.inactive).map((c) => c.code)).toEqual(INACTIVE);
    expect(exp.contains.slice(-INACTIVE.length).map((c) => c.code)).toEqual(INACTIVE);
  });

  test('a page at the end of the listing has them', async () => {
    const total = (await expand([WHOLE, { name: 'count', valueInteger: 0 }])).total;
    const exp = await expand([WHOLE, { name: 'count', valueInteger: 3 }, { name: 'offset', valueInteger: total - 3 }]);
    expect(exp.contains.map((c) => c.code)).toEqual(INACTIVE.slice(-3));
  });

  test('activeOnly leaves them out', async () => {
    const exp = await expand([WHOLE, { name: 'count', valueInteger: 5000 }, { name: 'activeOnly', valueBoolean: true }]);
    expect(exp.contains.filter((c) => c.inactive)).toEqual([]);
    expect(exp.contains.map((c) => c.code)).not.toContain(INACTIVE[0]);
  });

  test('the whole edition less the root hierarchy: the inactive concepts, and the active ones with no parent', async () => {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: {
      include: [{ system: SCT }],
      exclude: [{ system: SCT, filter: [{ property: 'concept', op: 'is-a', value: ROOT }] }] } };
    const exp = await expand([{ name: 'valueSet', resource: vs }]);
    expect(exp.contains.filter((c) => c.inactive).map((c) => c.code)).toEqual(INACTIVE);
    expect(exp.contains.filter((c) => !c.inactive).map((c) => c.code)).toEqual(['31000003106', '900000000000012004', '900000000000207008']);
  });

  test('$validate-code: an inactive concept is in the whole edition', async () => {
    const res = await request(app).post('/tx/r5/ValueSet/$validate-code').send({ resourceType: 'Parameters', parameter: [
      WHOLE, { name: 'coding', valueCoding: { system: SCT, code: INACTIVE[0] } }] });
    expect(res.status).toBe(200);
    expect(res.body.parameter.find((p) => p.name === 'result').valueBoolean).toBe(true);
    expect(res.body.parameter.find((p) => p.name === 'inactive').valueBoolean).toBe(true);
  });
});
