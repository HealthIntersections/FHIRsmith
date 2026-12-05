'use strict';

// compatibility.expansionNeverNests through the real $expand: a file with a hierarchy nests the rows
// of a whole-system expansion under their parents (expand.js walks the hierarchy), unless the file
// says its expansions never nest (SNOMED CT, LOINC): then the rows are listed flat, whatever
// excludeNested says. The provider says so by hasParents(), which expand.js reads.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const NESTS = 'http://example.org/nests';
const FLAT = 'http://example.org/never-nests';
let app, tx, dir;
const factories = {};

/** root > A > C, root > B */
function build(file, uri, compatibility) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri, version: '1', name: 'Tree', hierarchyMeaning: 'is-a' });
  const isa = b.property({ code: 'parent', shape: 'link', subsumption: true });
  const c = {};
  for (const code of ['root', 'A', 'B', 'C']) c[code] = b.concept(code, { display: `display ${code}` });
  b.link(c.A, isa, c.root);
  b.link(c.B, isa, c.root);
  b.link(c.C, isa, c.A);
  // (expansionLimits: the provider leaves the compose to expand.js's usual path, which walks the
  // hierarchy; the provider's own selection lists a whole-system include flat: only an include of one
  // filter is nested there, by each row's first parent)
  b.reading({ meta: { expansionLimits: { maxCodes: 100 }, ...(compatibility ? { compatibility } : {}) } });
  b.finish();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-nest-'));
  build(path.join(dir, 'nests.db'), NESTS, null);
  build(path.join(dir, 'flat.db'), FLAT, { expansionNeverNests: true });
  app = await getTestApp();
  tx = getTxModule();
  const p = tx.endpoints[0].provider;
  for (const [uri, f] of [[NESTS, 'nests.db'], [FLAT, 'flat.db']]) {
    factories[uri] = await loadSqliteV2Factory(tx.i18n, path.join(dir, f));
    p.codeSystemFactories.set(uri, factories[uri]);
    p.codeSystemFactories.set(uri + '|1', factories[uri]);
  }
}, 60000);

afterAll(async () => {
  for (const f of Object.values(factories)) f.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

/** the expansion's rows as a tree: [code, [children]] */
async function expand(uri, excludeNested) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  const parameter = [{ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: uri }] } } }];
  if (excludeNested !== undefined) parameter.push({ name: 'excludeNested', valueBoolean: excludeNested });
  const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter });
  expect(res.status).toBe(200);
  const tree = (list) => (list || []).map((c) => (c.contains ? [c.code, tree(c.contains)] : c.code));
  return tree(res.body.expansion.contains);
}

test('the provider: hasParents() is false where the file says its expansions never nest', async () => {
  const { OperationContext } = require('../../tx/operation-context');
  const op = new OperationContext('en', tx.i18n);
  expect((await factories[NESTS].build(op, [])).hasParents()).toBe(true);
  expect((await factories[FLAT].build(op, [])).hasParents()).toBe(false);
});

test('a whole-system expansion nests by the hierarchy without the member, and is flat with it', async () => {
  expect(await expand(NESTS)).toEqual([['root', [['A', ['C']], 'B']]]);
  expect(await expand(NESTS, true)).toEqual(['root', 'A', 'C', 'B']);
  expect(await expand(FLAT)).toEqual(['root', 'A', 'C', 'B']);
  expect(await expand(FLAT, false)).toEqual(['root', 'A', 'C', 'B']);
});
