'use strict';

// ICD-11 sqlite-v2 grammar and reading tests:
// 1. meta grammar `icd11` (tx/sqlite-v2/icd11.js) & alias_parameter / alias_extension
// 2. Designation uses without display, stored-order child links, parent(), nested filter expansions,
//    postcoordination scale ValueSets, and fast-path rejection of unrelated ValueSet URLs.

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { tmpDir, registerFactory, postTx } = require('../helpers/sqlite-v2-test-helpers');

let app, tx, dir;
const factories = [];

const post = (op, parameter) => postTx(app, tx, op, parameter);
const param = (body, n) => (body.parameter || []).find((x) => x.name === n) || {};
const tree = (list) => (list || []).map((x) => (x.contains ? [x.code, tree(x.contains)] : x.code));

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-icd11-');
  app = await getTestApp();
  tx = getTxModule();
}, 60000);

afterAll(async () => {
  for (const f of factories) f.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// 1. ICD-11 grammar, postcoordination expressions, and alias parameter/extension
// ---------------------------------------------------------------------------
describe('icd11 grammar and postcoordination expressions', () => {
  const URI = 'http://example.org/classification';
  const EXT = 'http://example.org/extension/classificationCode';
  let factory;

  beforeAll(async () => {
    const file = path.join(dir, 'classification-grammar.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: URI, version: '2026-01', name: 'Classification', title: 'A classification', compositional: true });
    const parent = b.property({ code: 'parent', shape: 'link', subsumption: true, lookupRank: 8 });
    const code = b.property({ code: 'code', shape: 'literal', fhirType: 'code', lookupRank: 0, expansionRank: 0 });
    const cc = b.property({ code: 'classificationCode', shape: 'literal', fhirType: 'code', lookupRank: 1, expansion: 'always' });
    const shortCode = b.property({ code: 'shortCode', shape: 'identifier', lookup: 'never', expansion: 'never', aliasParameter: 'classificationCode', aliasExtension: EXT });
    const axis = b.property({ code: 'postcoordinationAxis', shape: 'record', fields: [{ name: 'axis', type: 's' }, { name: 'axisCode', type: 's' },
      { name: 'required', type: 'i' }, { name: 'allowMultiple', type: 's' }, { name: 'valueSet', type: 's' }] });
    const root = b.property({ code: 'postcoordinationRoot', shape: 'record', fields: [{ name: 'root', type: 'c', target: true }, { name: 'axisSeq', type: 'i' }] });
    const c = {};
    for (const [id, short, display, up] of [['100', 'AA00', 'Stem disease', null], ['200', 'BB00', 'Other disease', null],
      ['500', 'XS', 'Severity', null], ['501', 'XS1', 'Mild', '500'], ['502', 'XS2', 'Severe', '500'],
      ['600', 'XA', 'Anatomy', null], ['601', 'XA1', 'Arm', '600']]) {
      c[id] = b.concept(id, { display });
      b.item(c[id], { language: 'en', text: display, preferred: true });
      b.literal(c[id], code, id);
      b.literal(c[id], cc, short);
      b.identifier(shortCode, short, c[id], { resolves: 1 });
      if (up) b.link(c[id], parent, c[up]);
    }
    b.item(c['100'], { language: 'es', text: 'Enfermedad troncal', preferred: true });
    b.item(c['501'], { language: 'es', text: 'Leve', preferred: true });
    b.record(axis, c['100'], { fields: ['http://example.org/axis/hasSeverity', 'hasSeverity', 0, 'NotAllowed', null] });
    b.record(axis, c['100'], { fields: ['http://example.org/axis/specificAnatomy', 'specificAnatomy', 1, 'AllowAlways', 'http://example.org/vs/anatomy'] });
    b.record(root, c['100'], { target: c['500'], fields: [0] });
    b.record(root, c['100'], { target: c['600'], fields: [1] });
    b.reading({
      meta: { grammar: 'icd11', version: { match: 'prefix' }, compatibility: { lookupNameIsTitle: true, expansionKeepsRepeatedDesignations: true } },
      filters: [{ code: 'concept', operators: ['is-a', 'descendent-of'], reads: 'concept' }],
    });
    b.finish();
    factory = await loadSqliteV2Factory(tx.i18n, file);
    factories.push(factory);
    registerFactory(tx, URI, factory, { version: '2026-01' });
  });

  const vs = (include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, ...include }] } });
  const issues = (body) => {
    const oo = param(body, 'issues').resource;
    return ((oo && oo.issue) || []).map((i) => [i.severity, ((i.extension || []).find((e) => /message-id/.test(e.url)) || {}).valueString]);
  };

  async function validate(coding, include) {
    const parameter = [{ name: 'coding', valueCoding: { system: URI, ...coding } }];
    if (include) parameter.push({ name: 'valueSet', resource: vs(include) });
    const res = await post(include ? 'ValueSet/$validate-code' : 'CodeSystem/$validate-code', parameter);
    return { status: res.status, body: res.body, result: param(res.body, 'result').valueBoolean, code: param(res.body, 'normalized-code').valueCode || param(res.body, 'code').valueCode,
      display: param(res.body, 'display').valueString, classificationCode: param(res.body, 'classificationCode').valueCode, issues: issues(res.body) };
  }

  async function lookup(code, extra = []) {
    const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }, ...extra]);
    expect(res.status).toBe(200);
    return res.body.parameter;
  }

  test('the file loads: the grammar icd11 and the alias columns are served', () => {
    expect(factory.constructor.grammar).toBe('icd11');
    expect(factory.store.aliasParameterScheme.code).toBe('shortCode');
    expect(factory.store.aliasExtensionScheme.aliasExtension).toBe(EXT);
  });

  test('an expression in entity ids: valid, in its normal form, with its classification-code form and its display', async () => {
    const r = await validate({ code: '100&601&501' });
    expect(r.result).toBe(true);
    expect(r.code).toBe('100&501&601');
    expect(r.classificationCode).toBe('AA00&XS1&XA1');
    expect(r.display).toBe('Stem disease [Arm] [Mild]');
    const short = await validate({ code: 'AA00&XS1&XA1' });
    expect([short.result, short.code, short.classificationCode]).toEqual([true, '100&501&601', undefined]);
  });

  test('a qualifier on no axis of its code, a code with no axes: an error naming them', async () => {
    const off = await validate({ code: '100&200' });
    expect(JSON.stringify(off.body)).toMatch(/ICD11_PC_VALUE_NOT_ON_AXIS|is not a permitted value on any postcoordination axis/);
    const none = await validate({ code: '200&501' });
    expect(JSON.stringify(none.body)).toMatch(/ICD11_PC_NO_AXES|declares no postcoordination axes/);
  });

  test('a required axis left empty is a warning; two values on an axis that takes one, too', async () => {
    expect((await validate({ code: '100' })).issues).toContainEqual(['warning', 'ICD11_PC_REQUIRED_AXIS_EMPTY']);
    expect((await validate({ code: '100&501' })).issues).toContainEqual(['warning', 'ICD11_PC_REQUIRED_AXIS_EMPTY']);
    expect((await validate({ code: '100&501&601' })).issues.map((i) => i[1])).not.toContain('ICD11_PC_REQUIRED_AXIS_EMPTY');
    expect((await validate({ code: '100&501&502&601' })).issues).toContainEqual(['warning', 'ICD11_PC_AXIS_NOT_MULTIPLE']);
  });

  test('a short code is accepted as a code and answered with its concept\'s code; the classificationCode for the entity id', async () => {
    const s = await validate({ code: 'XS1' });
    expect([s.result, s.code]).toEqual([true, '501']);
    const id = await validate({ code: '501' });
    expect([id.result, id.code, id.classificationCode]).toEqual([true, '501', 'XS1']);
  });

  test('the classificationCode extension: right, wrong, beside a short code', async () => {
    const ext = (v) => [{ url: EXT, valueCode: v }];
    expect((await validate({ code: '501', extension: ext('XS1') })).result).toBe(true);
    const wrong = await validate({ code: '501', extension: ext('XS2') });
    expect(wrong.result).toBe(false);
    expect(JSON.stringify(wrong.body)).toMatch(/ICD11_CLASSIFICATION_CODE_WRONG/);
    const notId = await validate({ code: 'XS1', extension: ext('XS1') });
    expect(JSON.stringify(notId.body)).toMatch(/ICD11_CLASSIFICATION_CODE_NOT_ID/);
  });

  test('$lookup of an expression: code, classificationCode, stem, the valued axes; of a plain code with post-coordination-metadata: its axes', async () => {
    const ps = await lookup('100&601&501');
    const code = (p) => p.part[0].valueCode;
    const props = ps.filter((p) => p.name === 'property' && code(p) !== 'inactive');
    expect(props.map(code)).toEqual(['code', 'classificationCode', 'stem', 'postcoordination', 'postcoordination']);
    expect(props[0].part[1].valueCode).toBe('100&501&601');
    expect(props[2].part[1].valueCoding).toEqual({ system: URI, code: '100', display: 'Stem disease' });
    const axisOf = (p) => p.part.find((x) => x.name === 'subproperty' && x.part[0].valueCode === 'axis').part[1].valueCoding.code;
    const valuesOf = (p) => p.part.filter((x) => x.name === 'subproperty' && x.part[0].valueCode === 'value').map((x) => x.part[1].valueCoding.code);
    expect(props.slice(3).map((p) => [axisOf(p), valuesOf(p)])).toEqual([['hasSeverity', ['501']], ['specificAnatomy', ['601']]]);
    const plain = (await lookup('100', [{ name: 'post-coordination-metadata', valueBoolean: true }])).filter((p) => p.name === 'property' && p.part[0].valueCode === 'postcoordination');
    expect(plain.map(axisOf)).toEqual(['hasSeverity', 'specificAnatomy']);
    const required = (p) => p.part.find((x) => x.name === 'subproperty' && x.part[0].valueCode === 'required').part[1].valueBoolean;
    expect(plain.map(required)).toEqual([false, true]);
    expect((await lookup('100')).filter((p) => p.name === 'property' && p.part[0].valueCode === 'postcoordination')).toEqual([]);
  });

  test('$lookup of an expression with displayLanguage=es: the display is its parts\' (English) displays, in language en, with a warning', async () => {
    const ps = await lookup('100&501', [{ name: 'displayLanguage', valueCode: 'es' }]);
    expect(param({ parameter: ps }, 'display').valueString).toBe('Stem disease [Mild]');
    const des = ps.filter((p) => p.name === 'designation').map((p) => [p.part.find((x) => x.name === 'language').valueCode, p.part.find((x) => x.name === 'value').valueString]);
    expect(des).toEqual([['en', 'Stem disease [Mild]']]);
    expect(ps.filter((p) => p.name === 'warning').map((p) => p.valueString)).toEqual([expect.stringMatching(/no display in the language 'es'.*default language 'en'/)]);
    const plain = await lookup('100', [{ name: 'displayLanguage', valueCode: 'es' }]);
    expect(param({ parameter: plain }, 'display').valueString).toBe('Enfermedad troncal');
    expect(plain.filter((p) => p.name === 'warning')).toEqual([]);
  });

  test('filters select concepts only: an expression is in no filtered include; a filter value may be a short code', async () => {
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs({ filter: [{ property: 'concept', op: 'is-a', value: 'XS' }] }) }]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains.map((x) => [x.code, (x.contains || []).map((y) => y.code)])).toEqual([['500', ['501', '502']]]);
    expect((await validate({ code: '501' }, { filter: [{ property: 'concept', op: 'is-a', value: '500' }] })).result).toBe(true);
    expect((await validate({ code: '100&501&601' }, { filter: [{ property: 'concept', op: 'is-a', value: '100' }] })).result).toBe(false);
    const listed = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs({ concept: [{ code: 'AA00&XS1&XA1' }, { code: 'XS2' }] }) }]);
    expect(listed.status).toBe(200);
    expect(listed.body.expansion.contains.map((x) => x.code)).toEqual(['100&501&601', '502']);
  });
});

// ---------------------------------------------------------------------------
// 2. ICD-11 reading, hierarchy nesting, and postcoordination scale ValueSets
// ---------------------------------------------------------------------------
describe('icd11 reading and postcoordination scale ValueSets', () => {
  const URI = 'http://example.org/icd/release/mms';
  const SCHEMA = 'http://example.org/icd/schema';
  const SCALE = `${URI}/300/postcoordinationScale/hasSeverity`;
  let factory;

  beforeAll(async () => {
    const file = path.join(dir, 'classification-reading.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: URI, version: '2026-01', name: 'Classification', title: 'A classification', compositional: true });
    const parent = b.property({ code: 'parent', shape: 'link', subsumption: true, byTarget: true, lookupRank: 8 });
    b.property({ code: 'child', shape: 'link', inverseOf: parent, lookup: 'named', lookupRank: 9 });
    const shortCode = b.property({ code: 'shortCode', shape: 'identifier', lookup: 'never', expansion: 'never', aliasParameter: 'classificationCode' });
    const axis = b.property({ code: 'postcoordinationAxis', shape: 'record', fields: [{ name: 'axis', type: 's' }, { name: 'axisCode', type: 's' },
      { name: 'required', type: 'i' }, { name: 'allowMultiple', type: 's' }, { name: 'valueSet', type: 's' }] });
    const root = b.property({ code: 'postcoordinationRoot', shape: 'record', fields: [{ name: 'root', type: 'c', target: true }, { name: 'axisSeq', type: 'i' }] });
    const c = {};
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
    factory = await loadSqliteV2Factory(tx.i18n, file);
    factories.push(factory);
    registerFactory(tx, URI, factory, { version: '2026-01' });
  });

  const vs = (include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, ...include }] } });
  const isA = (value) => ({ filter: [{ property: 'concept', op: 'is-a', value }] });

  async function lookup(code, extra = []) {
    const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }, ...extra]);
    expect(res.status).toBe(200);
    return res.body.parameter;
  }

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
    const none = await request(app).get('/tx/r5/ValueSet/$expand').query({ url: `${URI}/300/postcoordinationScale/other` });
    expect(none.status).toBe(422);
  });

  test('buildKnownValueSet fast-paths unrelated ValueSet URLs without scanning record', async () => {
    // Prime the non-standard scale URL cache once, then spy on Store.stmt to verify no record scan runs
    expect(await factory.buildKnownValueSet('http://hl7.org/fhir/ValueSet/unrelated-1', null)).toBeNull();
    const stmtSpy = jest.spyOn(factory.store, 'stmt');
    try {
      expect(await factory.buildKnownValueSet('http://hl7.org/fhir/ValueSet/unrelated-2', null)).toBeNull();
      expect(await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs', null)).toBeNull();
      expect(stmtSpy).not.toHaveBeenCalled();
    } finally {
      stmtSpy.mockRestore();
    }
  });

  test('a located code an include of one filter does not select: the grammar\'s reason, the code as the classification writes it', async () => {
    const res = await post('ValueSet/$validate-code', [{ name: 'valueSet', resource: vs(isA('100')) }, { name: 'system', valueUri: URI }, { name: 'code', valueCode: '501' }]);
    expect(res.status).toBe(200);
    expect(param(res.body, 'result').valueBoolean).toBe(false);
    expect(param(res.body, 'message').valueString).toMatch(/^'XS1' is not in the value set; /);
  });
});
