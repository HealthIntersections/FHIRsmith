'use strict';

// property.alias_literals (README.md "Alternate codes"): an identifier scheme whose identifiers with
// resolves = 2 are codes in their own right (NDC's 11-digit forms of its 10-digit package codes).
// A code read through such an identifier reports the scheme's alias_literals instead of the concept's
// stored values ({code}: the concept's own code); a filter `=` the template's value on one of those
// properties lists the scheme's identifiers, in the order of their concepts; a membership check of
// such a code tests those properties by the template and every other property by its concept. The
// fixture is a small file of the same shape as the NDC importer's, nothing in it real.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const URI = 'http://example.org/packages';
let app, tx, dir, factory;

function build(file) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: URI, version: '20260101', name: 'Packages' });
  const codeType = b.property({ code: 'code-type', shape: 'literal', fhirType: 'string', lookupRank: 1 });
  const synonym = b.property({ code: 'synonym', shape: 'literal', fhirType: 'string', lookupRank: 2 });
  const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'string', lookup: 'never', expansion: 'never' });
  const active = b.property({ code: 'active', shape: 'literal', fhirType: 'string', lookupRank: 6 });
  const category = b.property({ code: 'category', shape: 'literal', fhirType: 'string', lookupRank: 11 });
  const code11 = b.property({ code: 'code11', shape: 'identifier', lookup: 'never', expansion: 'never',
    aliasLiterals: { 'code-type': '11-digit', synonym: '{code}' } });
  const rows = [
    // code, kind, code-type, 11-digit form, active, category
    ['1111-222', 'product', 'product', null, true, 'A'],
    ['1111-222-33', 'package', '10-digit', '01111022233', true, 'A'],
    ['1111-222-44', 'package', '10-digit', '01111022244', false, 'A'],
    ['5555-666', 'product', 'product', null, true, 'B'],
    ['5555-666-77', 'package', '10-digit', '05555066677', true, 'B'],
  ];
  for (const [code, k, type, c11, act, cat] of rows) {
    const c = b.concept(code, { display: `${k} ${code}` });
    b.item(c, { language: 'en', text: `${k} ${code}`, preferred: true });
    b.literal(c, kind, k);
    b.literal(c, codeType, type);
    b.literal(c, active, act ? 'true' : 'false');
    b.literal(c, category, cat);
    if (c11) {
      b.literal(c, synonym, c11);
      b.identifier(code11, c11, c, { resolves: 2 });
    }
  }
  b.reading({
    meta: { conceptStatus: [{ property: 'active', values: { false: ['inactive'] } }], version: { match: 'prefix' } },
    filters: [
      { code: 'inactive', operators: ['='], reads: 'inactive', allowedValues: ['true', 'false'] },
      { code: 'kind', operators: ['='], reads: 'kind', allowedValues: ['product', 'package'], valueCase: 'exact' },
      { code: 'category', operators: ['=', 'in'], reads: 'category', valueCase: 'exact' },
      { code: 'code-type', operators: ['='], reads: 'code-type', allowedValues: ['10-digit', '11-digit', 'product'], valueCase: 'exact' },
    ],
  });
  b.finish();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-alias-'));
  const file = path.join(dir, 'packages.db');
  build(file);
  app = await getTestApp();
  tx = getTxModule();
  factory = await loadSqliteV2Factory(tx.i18n, file);
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(URI + '|20260101', factory);
}, 60000);

afterAll(async () => {
  factory.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

const vs = (include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, ...include }] } });

async function post(op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  return request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
}

async function expand(include, extras = []) {
  const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(include) }, ...extras]);
  expect(res.status).toBe(200);
  return (res.body.expansion.contains || []).map((c) => c.code);
}

async function expandRaw(include, extras = []) {
  const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(include) }, ...extras]);
  expect(res.status).toBe(200);
  return res.body.expansion;
}

async function lookup(code) {
  const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }]);
  expect(res.status).toBe(200);
  return {
    display: res.body.parameter.find((p) => p.name === 'display').valueString,
    props: res.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode !== 'inactive').map((p) => [p.part[0].valueCode, p.part[1].valueString ?? p.part[1].valueCode]),
  };
}

async function validate(code, include) {
  const parameter = [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }];
  if (include) parameter.push({ name: 'valueSet', resource: vs(include) });
  const res = await post(include ? 'ValueSet/$validate-code' : 'CodeSystem/$validate-code', parameter);
  expect(res.status).toBe(200);
  const p = (n) => (res.body.parameter.find((x) => x.name === n) || {});
  return { result: p('result').valueBoolean, code: p('code').valueCode, display: p('display').valueString };
}

const f = (property, op, value) => ({ property, op, value });

test('the file loads: alias_literals is read, not refused', () => {
  expect(factory.store.aliasSchemes.map((d) => [d.code, d.aliasLiterals])).toEqual([['code11', { 'code-type': '11-digit', synonym: '{code}' }]]);
});

test('$lookup of an 11-digit form: the code as written, the template values in place of the stored ones', async () => {
  const r = await lookup('01111022233');
  expect(r.display).toBe('package 1111-222-33');
  expect(r.props).toEqual([['code-type', '11-digit'], ['synonym', '1111-222-33'], ['active', 'true'], ['category', 'A']]);
  const own = await lookup('1111-222-33');
  expect(own.props).toEqual([['code-type', '10-digit'], ['synonym', '01111022233'], ['active', 'true'], ['category', 'A']]);
});

test('$validate-code against the system: the 11-digit form is a code, answered as written', async () => {
  expect(await validate('05555066677')).toEqual({ result: true, code: '05555066677', display: 'package 5555-666-77' });
  expect((await validate('05555066678')).result).toBe(false);
});

test('code-type = 11-digit lists the 11-digit forms, in their concepts\' order; other filters cut them by their concept', async () => {
  // (concept id order: the inactive package is numbered after the active concepts)
  expect(await expand({ filter: [f('code-type', '=', '11-digit')] })).toEqual(['01111022233', '05555066677', '01111022244']);
  expect(await expand({ filter: [f('code-type', '=', '11-digit'), f('inactive', '=', 'false')] })).toEqual(['01111022233', '05555066677']);
  expect(await expand({ filter: [f('code-type', '=', '11-digit'), f('category', '=', 'B')] })).toEqual(['05555066677']);
  // the other code types list the concepts' own codes only
  expect(await expand({ filter: [f('code-type', '=', '10-digit')] })).toEqual(['1111-222-33', '5555-666-77', '1111-222-44']);
  expect(await expand({ filter: [f('kind', '=', 'package'), f('inactive', '=', 'false')] })).toEqual(['1111-222-33', '5555-666-77']);
});

test('membership of an 11-digit form: the template decides code-type, its concept the rest', async () => {
  expect((await validate('01111022233', { filter: [f('code-type', '=', '11-digit')] })).result).toBe(true);
  expect((await validate('01111022233', { filter: [f('code-type', '=', '10-digit')] })).result).toBe(false);
  expect((await validate('01111022233', { filter: [f('kind', '=', 'package')] })).result).toBe(true);
  expect((await validate('01111022244', { filter: [f('code-type', '=', '11-digit'), f('inactive', '=', 'false')] })).result).toBe(false);
  expect((await validate('1111-222-33', { filter: [f('code-type', '=', '11-digit')] })).result).toBe(false);
});

test('an include that lists an 11-digit form expands it as written', async () => {
  expect(await expand({ concept: [{ code: '05555066677' }, { code: '1111-222' }] })).toEqual(['05555066677', '1111-222']);
  expect((await validate('05555066677', { concept: [{ code: '05555066677' }] })).result).toBe(true);
});

test('whole code system $expand (#485): count=0, paged, and full walk list all products and 10-digit packages', async () => {
  const counted = await expandRaw({}, [{ name: 'count', valueInteger: 0 }]);
  expect(counted.total).toBe(5);
  expect(counted.contains).toBeUndefined();

  const page = await expandRaw({}, [{ name: 'count', valueInteger: 2 }]);
  expect(page.total).toBe(5);
  expect(page.contains.length).toBe(2);

  const offsetPage = await expandRaw({}, [{ name: 'offset', valueInteger: 2 }, { name: 'count', valueInteger: 2 }]);
  expect(offsetPage.total).toBe(5);
  expect(offsetPage.contains.length).toBe(2);

  const full = await expandRaw({});
  expect(full.total).toBe(5);
  expect(full.contains.map((c) => c.code).sort()).toEqual(['1111-222', '1111-222-33', '1111-222-44', '5555-666', '5555-666-77']);
});

test('combined category + code-type = 11-digit in either order (#484): expand, count=0, paging, and validate-code', async () => {
  const catFirst = [f('category', '=', 'A'), f('code-type', '=', '11-digit')];
  const typeFirst = [f('code-type', '=', '11-digit'), f('category', '=', 'A')];
  for (const filter of [catFirst, typeFirst]) {
    const exp = await expandRaw({ filter });
    expect(exp.total).toBe(2);
    expect(exp.contains.map((c) => c.code)).toEqual(['01111022233', '01111022244']);
    const counted = await expandRaw({ filter }, [{ name: 'count', valueInteger: 0 }]);
    expect(counted.total).toBe(2);
    const page = await expandRaw({ filter }, [{ name: 'count', valueInteger: 1 }]);
    expect(page.total).toBe(2);
    expect(page.contains.map((c) => c.code)).toEqual(['01111022233']);
    // 11-digit form is in, 10-digit form is not
    expect((await validate('01111022233', { filter })).result).toBe(true);
    expect((await validate('1111-222-33', { filter })).result).toBe(false);
  }
  // contradictory 10-digit and 11-digit together: empty
  const both = [f('code-type', '=', '10-digit'), f('code-type', '=', '11-digit')];
  const empty = await expandRaw({ filter: both });
  expect(empty.total).toBe(0);
  expect(empty.contains).toBeUndefined();
  expect((await validate('01111022233', { filter: both })).result).toBe(false);
  expect((await validate('1111-222-33', { filter: both })).result).toBe(false);
});

test('$expand with property=* on code-type = 11-digit reports template code-type and synonym', async () => {
  const exp = await expandRaw({ filter: [f('category', '=', 'B'), f('code-type', '=', '11-digit')] }, [{ name: 'property', valueCode: '*' }]);
  expect(exp.contains.length).toBe(1);
  const props = new Map(exp.contains[0].property.map((p) => [p.code, p.valueString ?? p.valueCode]));
  expect(props.get('code-type')).toBe('11-digit');
  expect(props.get('synonym')).toBe('5555-666-77');
  expect(props.get('category')).toBe('B');
});
