'use strict';

// The source orders a file stores (README.md "Order"): order.literals `stored` lists a concept's
// values of one property by literal.seq (the release's row order), not by value; order.expansion
// `stored` lists a literal filter's selection (a `where_literal` row, as OMOP's `domain`) in
// ix_order rank order, not by concept id; an include of the whole system walks the stored `walk`
// (also when compatibility.wholeSystemIncludeActiveOnly leaves the inactive concepts out). A file
// without those words keeps the defaults. The fixtures have the shapes of the NDC, OMOP and SNOMED CT
// importers' files, nothing in them real.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { writeOrderArray } = require('../../tx/importers/sqlite-v2/indexes');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const PACKAGES = 'http://example.org/packages';
const PLAIN = 'http://example.org/packages-plain';
const VOCAB = 'http://example.org/vocabulary';
const TREE = 'http://example.org/tree';
const TREE_ALL = 'http://example.org/tree-all';
let app, tx, dir;
const factories = [];

// one product with four `upc` values, written in the release's row order (not value order), one repeated
const UPC = ['0300000000502', '0300000000106', '0300000000403', '0300000000205'];

function buildPackages(file, uri, stored) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri, version: '20260101', name: 'Packages' });
  const upc = b.property({ code: 'upc', shape: 'literal', fhirType: 'string', lookupRank: 1 });
  const nui = b.property({ code: 'nui', shape: 'literal', fhirType: 'string', lookupRank: 2 });
  const c = b.concept('1111-222', { display: 'Product 1111-222' });
  b.item(c, { language: 'en', text: 'Product 1111-222', preferred: true });
  UPC.forEach((v, seq) => b.literal(c, upc, v, { seq }));
  b.literal(c, upc, UPC[0], { group: 1, seq: 4 });
  b.literal(c, nui, 'N2', { seq: 0 });
  b.literal(c, nui, 'N1', { seq: 1 });
  b.reading({ meta: stored ? { order: { literals: ['property-id', 'stored', 'value'] } } : {} });
  b.finish();
}

// six standard concepts of two domains and one non-standard; the release's row order is not code order
const ROWS = [
  // code, domain, standard, row order
  ['3003181', 'Measurement', 'S', 3],
  ['3000483', 'Measurement', 'S', 1],
  ['4043089', 'Measurement', 'S', 5],
  ['3000001', 'Measurement', null, 2],
  ['2000002', 'Condition', 'S', 4],
  ['4000004', 'Measurement', 'S', 0],
];

function buildVocabulary(file) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: VOCAB, version: '20240101', name: 'Vocabulary' });
  const domain = b.property({ code: 'domain-id', shape: 'literal', fhirType: 'code' });
  const standard = b.property({ code: 'standard-concept', shape: 'literal', fhirType: 'code' });
  for (const [code, d, s] of ROWS) {
    const c = b.concept(code, { display: `Concept ${code}` });
    b.item(c, { language: 'en', text: `Concept ${code}`, preferred: true });
    b.literal(c, domain, d);
    if (s) b.literal(c, standard, s);
  }
  // the stored order (rank, ids): the release's row order, written by the importer
  b.setMeta('derived-by-importer', [{ table: 'ix_order', name: 'rank' }, { table: 'ix_order', name: 'ids' }]);
  b.deriveFacts((db, n) => {
    const idOf = new Map(db.prepare('SELECT code, id FROM main.concept').raw().all());
    const byRow = ROWS.slice().sort((x, y) => x[3] - y[3]).map((r) => idOf.get(r[0]));
    const rank = new Uint32Array(n + 1), ids = new Uint32Array(n + 1);
    byRow.forEach((id, k) => { rank[id] = k; ids[k] = id; });
    db.exec('CREATE TABLE IF NOT EXISTS ix_order (name TEXT, block INTEGER, data BLOB, PRIMARY KEY (name, block)) WITHOUT ROWID');
    writeOrderArray(db, 'rank', rank);
    writeOrderArray(db, 'ids', ids);
  });
  b.reading({
    meta: { order: { expansion: ['stored'] } },
    filters: [{ code: 'domain', operators: ['='], reads: 'domain-id', whereLiteral: { 'standard-concept': 'S' }, valueCase: 'exact' }],
  });
  b.finish();
}

// a hierarchy whose walk from the root is not code order: root R (code last of the active ones), its
// children B then A in release order, A's child C; X inactive (no is-a: the walk does not reach it)
const TREE_LINKS = [['B', 'R'], ['A', 'R'], ['C', 'A']];

function buildTree(file, uri, compatibility) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri, version: '1', name: 'Tree', hierarchyMeaning: 'is-a' });
  const isa = b.property({ code: 'parent', shape: 'link', subsumption: true });
  const c = {};
  for (const code of ['A', 'B', 'C', 'R', 'X']) {
    c[code] = b.concept(code, { active: code !== 'X', display: `Concept ${code}` });
    b.item(c[code], { language: 'en', text: `Concept ${code}`, preferred: true });
  }
  TREE_LINKS.forEach(([child, parent], seq) => b.link(c[child], isa, c[parent], { seq }));
  // the stored orders, written by the importer: rank / ids by code; the walk from the root, depth
  // first, children in release order, then the concepts it does not reach (reached: 4)
  b.setMeta('derived-by-importer', [{ table: 'ix_order', name: 'rank' }, { table: 'ix_order', name: 'ids' }, { table: 'ix_order', name: 'walk' }]);
  b.deriveFacts((db, n) => {
    const idOf = new Map(db.prepare('SELECT code, id FROM main.concept').raw().all());
    const rank = new Uint32Array(n + 1), ids = new Uint32Array(n + 1);
    ['A', 'B', 'C', 'R', 'X'].forEach((code, k) => { rank[idOf.get(code)] = k; ids[k] = idOf.get(code); });
    const walk = Uint32Array.from(['R', 'B', 'A', 'C', 'X'].map((code) => idOf.get(code)));
    walk.reached = 4;
    db.exec('CREATE TABLE IF NOT EXISTS ix_order (name TEXT, block INTEGER, data BLOB, PRIMARY KEY (name, block)) WITHOUT ROWID');
    writeOrderArray(db, 'rank', rank);
    writeOrderArray(db, 'ids', ids);
    writeOrderArray(db, 'walk', walk);
  });
  b.reading({ meta: { order: { expansion: ['stored'] }, compatibility: { expansionNeverNests: true, ...compatibility } } });
  b.finish();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-stored-orders-'));
  const files = [[PACKAGES, '20260101', 'packages.db'], [PLAIN, '20260101', 'plain.db'], [VOCAB, '20240101', 'vocab.db']];
  buildPackages(path.join(dir, 'packages.db'), PACKAGES, true);
  buildPackages(path.join(dir, 'plain.db'), PLAIN, false);
  buildVocabulary(path.join(dir, 'vocab.db'));
  buildTree(path.join(dir, 'tree.db'), TREE, { wholeSystemIncludeActiveOnly: true });
  buildTree(path.join(dir, 'tree-all.db'), TREE_ALL, {});
  files.push([TREE, '1', 'tree.db'], [TREE_ALL, '1', 'tree-all.db']);
  app = await getTestApp();
  tx = getTxModule();
  const p = tx.endpoints[0].provider;
  for (const [uri, version, name] of files) {
    const factory = await loadSqliteV2Factory(tx.i18n, path.join(dir, name));
    factories.push(factory);
    p.codeSystemFactories.set(uri, factory);
    p.codeSystemFactories.set(`${uri}|${version}`, factory);
  }
}, 60000);

afterAll(async () => {
  for (const f of factories) f.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function post(op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  return request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
}

async function lookupValues(system, code, property) {
  const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: system }, { name: 'code', valueCode: code },
    { name: 'property', valueCode: '*' }]);
  expect(res.status).toBe(200);
  return res.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode === property)
    .map((p) => p.part[1].valueString ?? p.part[1].valueCode);
}

async function expand(filter) {
  const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: VOCAB, filter: [filter] }] } };
  const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }]);
  expect(res.status).toBe(200);
  return (res.body.expansion.contains || []).map((c) => c.code);
}

test('the builder writes literal.seq', () => {
  const rows = factories[0].store.db.prepare(`SELECT value, group_id, seq FROM main.literal l JOIN main.property p ON p.id = l.property_id
    WHERE p.code = 'upc' ORDER BY seq`).raw().all();
  expect(rows).toEqual([...UPC.map((v, seq) => [v, 0, seq]), [UPC[0], 1, 4]]);
});

test('order.literals stored: $lookup lists a property\'s values in literal.seq order, a repeated value again', async () => {
  expect(await lookupValues(PACKAGES, '1111-222', 'upc')).toEqual([...UPC, UPC[0]]);
  expect(await lookupValues(PACKAGES, '1111-222', 'nui')).toEqual(['N2', 'N1']);
});

test('without the word: by group, then value (the default), the same seq stored', async () => {
  expect(await lookupValues(PLAIN, '1111-222', 'upc')).toEqual([...UPC.slice().sort(), UPC[0]]);
  expect(await lookupValues(PLAIN, '1111-222', 'nui')).toEqual(['N1', 'N2']);
});

test('order.expansion stored: a where_literal filter lists its selection in ix_order rank order', async () => {
  expect(await expand({ property: 'domain', op: '=', value: 'Measurement' })).toEqual(['4000004', '3000483', '3003181', '4043089']);
  expect(await expand({ property: 'domain', op: '=', value: 'Condition' })).toEqual(['2000002']);
});

/** the codes of an $expand of the whole system, with count / offset when given */
async function expandWhole(system, { count, offset } = {}) {
  const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system }] } };
  const parameter = [{ name: 'valueSet', resource: vs }];
  if (count != null) parameter.push({ name: 'count', valueInteger: count });
  if (offset != null) parameter.push({ name: 'offset', valueInteger: offset });
  const res = await post('ValueSet/$expand', parameter);
  expect(res.status).toBe(200);
  return (res.body.expansion.contains || []).map((c) => c.code);
}

test('order.expansion stored: an include of the whole system walks the stored walk, paged or not', async () => {
  for (const system of [TREE_ALL, TREE]) {
    expect(await expandWhole(system)).toEqual(['R', 'B', 'A', 'C']);
    expect(await expandWhole(system, { count: 2, offset: 0 })).toEqual(['R', 'B']);
    expect(await expandWhole(system, { count: 2, offset: 1 })).toEqual(['B', 'A']);
  }
});
