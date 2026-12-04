'use strict';

// meta expansionLimits.maxCodes through the real $expand: a file that caps how many of its codes an
// expansion lists is expanded as expand.js expands any provider whose expandLimitation() is set
// (#overSystemCap / #noteCapCut, as tests/tx/expand-deep-paging.test.js checks for another
// provider): the codes up to the cap, the total all of them, and the expansion-issue
// VALUESET_EXPANSION_CODESYSTEM_LIMITED when the page asked for was cut short by the cap.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const URI = 'http://example.org/capped';
const CAP = 3;
const CODES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
let app, tx, dir, factory;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-cap-'));
  const file = path.join(dir, 'capped.db');
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: URI, version: '1', name: 'Capped' });
  for (const c of CODES) b.concept(c, { display: `display ${c}` });
  b.reading({ meta: { expansionLimits: { maxCodes: CAP } } });
  b.finish();
  app = await getTestApp();
  tx = getTxModule();
  factory = await loadSqliteV2Factory(tx.i18n, file);
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(URI + '|1', factory);
}, 60000);

afterAll(async () => {
  factory.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function expand(extra = {}) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  const parameter = [{ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI }] } } }];
  for (const [name, v] of Object.entries(extra)) parameter.push({ name, valueInteger: v });
  const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter });
  expect(res.status).toBe(200);
  const issues = (res.body.contained || []).filter((r) => r.resourceType === 'OperationOutcome').flatMap((o) => o.issue)
    .map((i) => (i.extension || []).find((e) => e.url.endsWith('operationoutcome-message-id')).valueString);
  return { codes: (res.body.expansion.contains || []).map((c) => c.code), total: res.body.expansion.total, issues };
}

test('the provider reports the cap and leaves the compose to expand.js', async () => {
  const { OperationContext } = require('../../tx/operation-context');
  const p = await factory.build(new OperationContext('en', tx.i18n), []);
  expect(p.expandLimitation()).toBe(CAP);
  expect(p.handlesSelecting()).toBe(false);
});

test('the whole system: the first codes up to the cap, the total all of them, and the issue that says why', async () => {
  const r = await expand();
  expect(r.codes).toEqual(CODES.slice(0, CAP));
  expect(r.total).toBe(CODES.length);
  expect(r.issues).toEqual(['VALUESET_EXPANSION_CODESYSTEM_LIMITED']);
});

test('a page within the cap: its codes and no issue; a page across the cap stops at it, with the issue', async () => {
  const within = await expand({ count: 2 });
  expect(within.codes).toEqual(CODES.slice(0, 2));
  expect(within.total).toBe(CODES.length);
  expect(within.issues).toEqual([]);
  const across = await expand({ offset: 2, count: 3 });
  expect(across.codes).toEqual(CODES.slice(2, CAP));
  expect(across.issues).toEqual(['VALUESET_EXPANSION_CODESYSTEM_LIMITED']);
});
