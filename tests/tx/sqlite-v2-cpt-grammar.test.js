'use strict';

// meta grammar `cpt` (README.md "Grammar", tx/sqlite-v2/cpt.js): a code may be a base code followed
// by `:`-separated modifiers, valid by upstream's rule set (tx/cs/cs-cpt.js, run through that
// provider); `modified = true` selects no concept and admits expressions (an expansion stays open),
// `modified = false` every concept; $lookup of an expression lists the copyright, the base code's
// lookup, and each modifier with its first designation. The fixture is invented: its codes are not
// CPT's (the rules name a few modifier codes, 25, 59 and 95, which it uses), its texts made up.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const URI = 'http://example.org/procedures';
let app, tx, dir, factory;

function build(file) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: URI, version: '2023', name: 'Procedures', resource: { resourceType: 'CodeSystem', id: 'procedures', copyright: 'Test copyright notice' } });
  const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'string', lookupRank: 0 });
  const tele = b.property({ code: 'telemedicine', shape: 'literal', fhirType: 'string' });
  const modifier = b.property({ code: 'modifier', shape: 'literal', fhirType: 'string', lookup: 'never', expansion: 'never' });
  const concepts = [
    ['A0001', 'code', false, 'Visit of one kind', true],
    ['A0002', 'code', false, 'Visit of another kind', false],
    ['25', 'general', true, 'Separate service on the same day', false],
    ['59', 'general', true, 'Distinct procedural service', false],
    ['95', 'general', true, 'Service rendered remotely', false],
  ];
  for (const [code, k, mod, text, remote] of concepts) {
    const c = b.concept(code, { display: text });
    b.literal(c, kind, k);
    b.literal(c, modifier, mod ? 'true' : 'false');
    if (remote) b.literal(c, tele, 'true');
    b.item(c, { language: 'en', text, use: { code: 'display', display: 'display' }, preferred: true });
    b.item(c, { language: 'en', text: text.toUpperCase(), use: { code: 'upper', display: 'upper' } });
  }
  b.reading({
    meta: {
      conceptStatus: [{ property: 'kind', values: { metadata: ['notSelectable'] } }],
      expansionLimits: { maxCodes: 1000 }, version: { match: 'prefix' }, grammar: 'cpt',
      compatibility: { designationUse: 'none', typedDesignationsInLookup: true, lookupListsCopyright: true },
    },
    filters: [
      { code: 'kind', operators: ['='], reads: 'kind', valueCase: 'exact' },
      { code: 'modifier', operators: ['='], reads: 'modifier', allowedValues: ['true', 'false'] },
      { code: 'modified', operators: ['='], reads: 'grammar', allowedValues: ['true', 'false'] },
    ],
  });
  b.finish();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-cpt-'));
  const file = path.join(dir, 'procedures.db');
  build(file);
  app = await getTestApp();
  tx = getTxModule();
  factory = await loadSqliteV2Factory(tx.i18n, file);
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(URI + '|2023', factory);
}, 60000);

afterAll(async () => {
  factory.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

const vs = (include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, ...include }] } });
const f = (property, op, value) => ({ property, op, value });

async function post(op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  return request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
}

async function validate(code, include) {
  const parameter = [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }];
  if (include) parameter.push({ name: 'valueSet', resource: vs(include) });
  const res = await post(include ? 'ValueSet/$validate-code' : 'CodeSystem/$validate-code', parameter);
  expect(res.status).toBe(200);
  const p = (n) => (res.body.parameter.find((x) => x.name === n) || {});
  // (the locate message is one of the issues' texts)
  return { result: p('result').valueBoolean, message: JSON.stringify(res.body) };
}

async function expand(include) {
  const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(include) }]);
  expect(res.status).toBe(200);
  const open = (res.body.expansion.extension || []).some((e) => /valueset-unclosed/.test(e.url) && e.valueBoolean);
  return { codes: (res.body.expansion.contains || []).map((c) => c.code), open };
}

test('the file loads: the grammar cpt is served', () => {
  expect(factory.constructor.grammar).toBe('cpt');
});

test('an expression the rules allow is a code; one they do not is not, with the rule\'s message', async () => {
  expect((await validate('A0001:95')).result).toBe(true);
  const remote = await validate('A0002:95');
  expect(remote.result).toBe(false);
  expect(remote.message).toMatch(/The modifier 95 cannot be used with the code A0002 as it is not designated for telemedicine/);
  const both = await validate('A0001:25:59');
  expect(both.result).toBe(false);
  expect(both.message).toMatch(/There can only be one modifier in the set 25, 57, 59/);
  expect((await validate('A0001:ZZ')).message).toMatch(/Modifier CPT code 'ZZ' not found/);
  expect((await validate('ZZ:95')).message).toMatch(/Base CPT Code 'ZZ' not found/);
});

test('a long expression stops at its first unknown part, as upstream does', async () => {
  // 20,000 modifiers after an unknown one: the message names the first unknown, and the parts after
  // it are not read
  const long = 'A0001:ZZ:' + Array.from({ length: 20000 }, (_, k) => (k % 2 ? '25' : '59')).join(':');
  const t0 = Date.now();
  expect((await validate(long)).message).toMatch(/Modifier CPT code 'ZZ' not found/);
  expect(Date.now() - t0).toBeLessThan(10000);
  expect((await validate('A0001::95')).message).toMatch(/Modifier CPT code '' not found/);
});

test('$lookup of an expression: the copyright, the base code\'s lookup (its copyright again), each modifier', async () => {
  const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: 'A0001:95' }]);
  expect(res.status).toBe(200);
  const props = res.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode !== 'inactive').map((p) => [p.part[0].valueCode, p.part[1].valueString ?? p.part[1].valueCode]);
  expect(props).toEqual([['copyright', 'Test copyright notice'], ['copyright', 'Test copyright notice'], ['kind', 'code'], ['telemedicine', 'true'],
    ['modifier', '95'], ['modifier-definition', 'Service rendered remotely']]);
  // the base code's typed designations
  const typed = res.body.parameter.filter((p) => p.name === 'designation').map((p) => p.part.map((x) => x.valueCode ?? x.valueString));
  expect(typed).toEqual([['display', 'Visit of one kind', 'en'], ['upper', 'VISIT OF ONE KIND', 'en']]);
});

test('$lookup of an expression with property=*: the notSelectable of the expression after the modifiers, not the base code\'s', async () => {
  const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: 'A0001:95' }, { name: 'property', valueCode: '*' }]);
  expect(res.status).toBe(200);
  const props = res.body.parameter.filter((p) => p.name === 'property').map((p) => p.part[0].valueCode);
  expect(props).toEqual(['inactive', 'copyright', 'copyright', 'kind', 'telemedicine', 'modifier', 'modifier-definition', 'notSelectable']);
  expect(res.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode === 'notSelectable')[0].part[1].valueBoolean).toBe(false);
  // a plain code: its own notSelectable, after its properties
  const plain = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: 'A0001' }, { name: 'property', valueCode: '*' }]);
  expect(plain.body.parameter.filter((p) => p.name === 'property').map((p) => p.part[0].valueCode).slice(-1)).toEqual(['notSelectable']);
});

test('modified = true: no concept, an open expansion; an expression is a member only of filters that are all modified = true', async () => {
  expect(await expand({ filter: [f('modified', '=', 'true')] })).toEqual({ codes: [], open: true });
  const all = await expand({ filter: [f('modified', '=', 'false')] });
  expect(all.codes.sort()).toEqual(['25', '59', '95', 'A0001', 'A0002']);
  expect(all.open).toBe(false);
  expect((await expand({ filter: [f('modifier', '=', 'true')] })).codes.sort()).toEqual(['25', '59', '95']);
  expect((await validate('A0001:95', { filter: [f('modified', '=', 'true')] })).result).toBe(true);
  expect((await validate('A0001:95', { filter: [f('kind', '=', 'code')] })).result).toBe(false);
  expect((await validate('A0001:95', { filter: [f('modified', '=', 'false')] })).result).toBe(false);
  expect((await validate('A0001:95', { filter: [f('modifier', '=', 'true')] })).result).toBe(false);
  expect((await validate('A0001:95', { filter: [f('modifier', '=', 'false')] })).result).toBe(false);
  expect((await validate('A0001:95', { filter: [f('modified', '=', 'true'), f('kind', '=', 'code')] })).result).toBe(false);
  expect((await validate('A0001', { filter: [f('modified', '=', 'true')] })).result).toBe(false);
  expect((await validate('A0001', { filter: [f('modified', '=', 'false')] })).result).toBe(true);
});

test('invalid expressions against open vs closed filters (#486): open reports the parse reason, closed does not', async () => {
  // open filter (modified = true): expression parse error is reported
  const badModOpen = await validate('A0001:ZZ', { filter: [f('modified', '=', 'true')] });
  expect(badModOpen.result).toBe(false);
  expect(badModOpen.message).toMatch(/Modifier CPT code 'ZZ' not found/);
  const badBaseOpen = await validate('ZZ:95', { filter: [f('modified', '=', 'true')] });
  expect(badBaseOpen.result).toBe(false);
  expect(badBaseOpen.message).toMatch(/Base CPT Code 'ZZ' not found/);
  const exclOpen = await validate('A0001:25:59', { filter: [f('modified', '=', 'true')] });
  expect(exclOpen.result).toBe(false);
  expect(exclOpen.message).toMatch(/There can only be one modifier in the set 25, 57, 59/);

  // closed filters (modified = false, kind = code, modifier = false): do not parse expressions
  for (const flt of [f('modified', '=', 'false'), f('kind', '=', 'code'), f('modifier', '=', 'false')]) {
    const badBaseClosed = await validate('ZZ:95', { filter: [flt] });
    expect(badBaseClosed.result).toBe(false);
    expect(badBaseClosed.message).not.toMatch(/Base CPT Code 'ZZ' not found/);
    const badModClosed = await validate('A0001:ZZ', { filter: [flt] });
    expect(badModClosed.result).toBe(false);
    expect(badModClosed.message).not.toMatch(/Modifier CPT code 'ZZ' not found/);
  }
});
