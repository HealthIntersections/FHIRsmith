'use strict';

// How the generic reader and the grammar `icd11` answer from an ICD-11-shaped file, where upstream's
// ICD-11 provider (tx/cs/cs-icd11.js) answers so:
// - a designation use without a display in item_use is a Coding without `display` (never null);
// - `child` values in $lookup: inverse links of one seq in the stored order of the links by target
//   (ix_in: then the subject, which numbering puts in the release's order), not by code;
// - an expansion of one filter that fits its page nests each row under its first parent (the
//   hierarchy link first in order.links), as the usual path of expand.js does;
// - a postcoordination scale value set: the one a postcoordinationAxis row names in its field
//   valueSet, an include `concept is-a <root>` per postcoordinationRoot of the axis;
// - a located code that an include of one filter does not select: the grammar's reason, the code as
//   the classification writes it.
// The fixture is invented, in the shape of the ICD-11 importer's files: its codes and texts are not
// WHO's.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const URI = 'http://example.org/icd/release/mms';
const SCHEMA = 'http://example.org/icd/schema';
const SCALE = `${URI}/300/postcoordinationScale/hasSeverity`;
let app, tx, dir, factory;

function build(file) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: URI, version: '2026-01', name: 'Classification', title: 'A classification', compositional: true });
  const parent = b.property({ code: 'parent', shape: 'link', subsumption: true, byTarget: true, lookupRank: 8 });
  b.property({ code: 'child', shape: 'link', inverseOf: parent, lookup: 'named', lookupRank: 9 });
  const shortCode = b.property({ code: 'shortCode', shape: 'identifier', lookup: 'never', expansion: 'never', aliasParameter: 'classificationCode' });
  const axis = b.property({ code: 'postcoordinationAxis', shape: 'record', fields: [{ name: 'axis', type: 's' }, { name: 'axisCode', type: 's' },
    { name: 'required', type: 'i' }, { name: 'allowMultiple', type: 's' }, { name: 'valueSet', type: 's' }] });
  const root = b.property({ code: 'postcoordinationRoot', shape: 'record', fields: [{ name: 'root', type: 'c', target: true }, { name: 'axisSeq', type: 'i' }] });
  const c = {};
  // [code, short code, display, parent, release order]: under 100 the release lists 300 before 200
  for (const [code, short, display, up, order] of [['100', 'AA', 'A block', null, 1], ['300', 'AA03', 'Third disease', '100', 2],
    ['310', 'AA03.1', 'Third disease, mild', '300', 3], ['200', 'AA02', 'Second disease', '100', 4],
    ['500', 'XS', 'Severity', null, 5], ['502', 'XS2', 'Severe', '500', 6], ['501', 'XS1', 'Mild', '500', 7]]) {
    c[code] = b.concept(code, { display, sortKey: order });
    b.item(c[code], { language: 'en', text: display, preferred: true });
    b.item(c[code], { language: 'en', text: `${display} (index)`, use: { system: SCHEMA, code: 'indexTerm' } });
    b.identifier(shortCode, short, c[code], { resolves: 1 });
    if (up) b.link(c[code], parent, c[up]);
  }
  b.record(axis, c['300'], { fields: [`${SCHEMA}/hasSeverity`, 'hasSeverity', 0, 'AllowAlways', SCALE] });
  b.record(root, c['300'], { target: c['500'], fields: [0] });
  b.reading({
    meta: { grammar: 'icd11', order: { searchTies: ['id'], links: ['property-id', 'stored', 'code'] },
      compatibility: { lookupNameIsTitle: true, expansionKeepsRepeatedDesignations: true } },
    filters: [{ code: 'concept', operators: ['is-a', 'descendent-of'], reads: 'concept' }],
  });
  b.finish();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-icd11-reading-'));
  const file = path.join(dir, 'classification.db');
  build(file);
  app = await getTestApp();
  tx = getTxModule();
  factory = await loadSqliteV2Factory(tx.i18n, file);
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(URI + '|2026-01', factory);
}, 60000);

afterAll(async () => {
  factory.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

const vs = (include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, ...include }] } });
const isA = (value) => ({ filter: [{ property: 'concept', op: 'is-a', value }] });
const param = (body, n) => (body.parameter || []).find((x) => x.name === n) || {};

async function post(op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  return request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
}

async function lookup(code, extra = []) {
  const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }, ...extra]);
  expect(res.status).toBe(200);
  return res.body.parameter;
}

/** an expansion's rows as a tree: code, or [code, [children]] */
const tree = (list) => (list || []).map((x) => (x.contains ? [x.code, tree(x.contains)] : x.code));

test('a designation use with no display in item_use: a Coding with system and code, no display key', async () => {
  const uses = (await lookup('300')).filter((p) => p.name === 'designation').map((p) => (p.part.find((x) => x.name === 'use') || {}).valueCoding).filter(Boolean);
  expect(uses).toContainEqual({ system: SCHEMA, code: 'indexTerm' });
  for (const u of uses) expect(Object.values(u)).not.toContain(null);
});

test('$lookup lists child values in the stored order of the links by target, not by code', async () => {
  const children = (await lookup('100', [{ name: 'property', valueCode: '*' }])).filter((p) => p.name === 'property' && p.part[0].valueCode === 'child');
  expect(children.map((p) => p.part[1].valueCode)).toEqual(['300', '200']);
});

test('the provider\'s parent(): the first hierarchy link of the concept; none for a root', async () => {
  const { OperationContext } = require('../../tx/operation-context');
  const p = await factory.build(new OperationContext('en', tx.i18n), []);
  expect(p.hasParents()).toBe(true);
  expect(await p.parent((await p.locate('310')).context)).toBe('300');
  expect(await p.parent((await p.locate('100')).context)).toBeNull();
});

test('an expansion of one filter that fits its page nests rows under their parents; paged or excludeNested, flat', async () => {
  const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(isA('100')) }]);
  expect(res.status).toBe(200);
  expect(tree(res.body.expansion.contains)).toEqual([['100', [['300', ['310']], '200']]]);
  const paged = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(isA('100')) }, { name: 'count', valueInteger: 2 }]);
  expect(tree(paged.body.expansion.contains)).toEqual(['100', '300']);
  const flat = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(isA('100')) }, { name: 'excludeNested', valueBoolean: true }]);
  expect(tree(flat.body.expansion.contains)).toEqual(['100', '300', '310', '200']);
});

test('a postcoordination scale value set: named by an axis row\'s valueSet, is-a each root of the axis', async () => {
  const res = await request(app).get('/tx/r5/ValueSet/$expand').query({ url: SCALE });
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ url: SCALE, version: '2026-01', name: 'ICD11_mms_300_hasSeverity', title: 'hasSeverity for AA03', status: 'active' });
  expect(tree(res.body.expansion.contains)).toEqual([['500', ['502', '501']]]);
  const inScale = await request(app).get('/tx/r5/ValueSet/$validate-code').query({ url: SCALE, system: URI, code: 'XS1' });
  expect(param(inScale.body, 'result').valueBoolean).toBe(true);
  // a URL no axis row names is no value set
  const none = await request(app).get('/tx/r5/ValueSet/$expand').query({ url: `${URI}/300/postcoordinationScale/other` });
  expect(none.status).toBe(422);
});

test('a located code an include of one filter does not select: the grammar\'s reason, the code as the classification writes it', async () => {
  const res = await post('ValueSet/$validate-code', [{ name: 'valueSet', resource: vs(isA('100')) }, { name: 'system', valueUri: URI }, { name: 'code', valueCode: '501' }]);
  expect(res.status).toBe(200);
  expect(param(res.body, 'result').valueBoolean).toBe(false);
  expect(param(res.body, 'message').valueString).toMatch(/^'XS1' is not in the value set; /);
});
