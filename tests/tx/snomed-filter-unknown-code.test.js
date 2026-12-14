'use strict';

// SNOMED CT include filters that name a concept the edition doesn't have, through $expand and
// $validate-code, with modules.tx.errorsForInvalidCodes off and on, on sqlite-v2 (the test edition):
// the workers check the codes a filter names
// (CodeSystemProvider.filterConceptCodes) before the provider is asked. is-not-a selects by
// concept like is-a; moduleId = and <attribute> = name concepts too (SNOMED CT's
// filterConceptCodes). A value that isn't an SCTID at all is VALUESET_BAD_FILTER_VALUE_CODE, 422.

const fs = require('fs');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

const SCT = 'http://snomed.info/sct';
const UNKNOWN = '22298006'; // |Myocardial infarction|: a well-formed SCTID the test edition doesn't have
const DISEASE = '64572001';
const FINDING_SITE = '363698007';
const PORTA_HEPATIS = '11204002';
const CORE_MODULE = '900000000000207008';
const STRENGTH_NUMERATOR = '1142135004'; // |Has presentation strength numerator value|: dec() in the MRCM

let app, tx, dir, factory;

function use(f) {
  const p = tx.endpoints[0].provider;
  for (const key of [...p.codeSystemFactories.keys()]) if (key === SCT || key.startsWith(SCT + '|')) p.codeSystemFactories.delete(key);
  p.codeSystemFactories.set(SCT, f);
  p.codeSystemFactories.set(SCT + '|' + f.version(), f);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}

function setErrors(on) {
  tx.config.errorsForInvalidCodes = on;
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}

const msgIdOf = (issue) => ((issue.extension || []).find((x) => /operationoutcome-message-id$/.test(x.url)) || {}).valueString;

// a value set with the filter under test, and a second include so the expansion isn't empty
function valueSet(filter) {
  return { resourceType: 'ValueSet', status: 'active', compose: { include: [
    { system: SCT, concept: [{ code: DISEASE }] },
    { system: SCT, filter: [filter] }] } };
}

async function expand(filter) {
  const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter: [
    { name: 'valueSet', resource: valueSet(filter) }, { name: 'count', valueInteger: 10 }] });
  const contained = (res.body.contained || []).filter((c) => c.resourceType === 'OperationOutcome').flatMap((c) => c.issue || []);
  return {
    status: res.status,
    codes: ((res.body.expansion || {}).contains || []).map((c) => c.code),
    warnings: contained.map((i) => [i.severity, msgIdOf(i)]),
    errors: (res.body.issue || []).map((i) => [i.severity, msgIdOf(i)])
  };
}

async function validate(filter, code) {
  const res = await request(app).post('/tx/r5/ValueSet/$validate-code').send({ resourceType: 'Parameters', parameter: [
    { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: SCT, filter: [filter] }] } } },
    { name: 'coding', valueCoding: { system: SCT, code } }] });
  const p = (n) => (res.body.parameter || []).find((x) => x.name === n);
  const issues = (res.body.parameter || []).filter((x) => x.resource && x.resource.resourceType === 'OperationOutcome')
    .flatMap((x) => x.resource.issue || []);
  return {
    status: res.status,
    result: p('result') ? p('result').valueBoolean : undefined,
    message: p('message') ? p('message').valueString : undefined,
    msgIds: issues.map(msgIdOf),
    errors: (res.body.issue || []).map((i) => [i.severity, msgIdOf(i)])
  };
}

beforeAll(async () => {
  app = await getTestApp();
  tx = getTxModule();
  dir = tmpDir('sct-filter-unknown-');
  factory = new SnomedV2Factory(tx.i18n, await importSnomedTestEdition(dir));
  await factory.load();
  use(factory);
}, 180000);

afterAll(async () => {
  setErrors(undefined);
  await shutdownTestApp();
  if (factory && factory.store) factory.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

const UNKNOWN_FILTERS = [
  ['concept is-not-a <unknown>', { property: 'concept', op: 'is-not-a', value: UNKNOWN }],
  ['moduleId = <unknown>', { property: 'moduleId', op: '=', value: UNKNOWN }],
  ['<attribute> = <unknown value>', { property: FINDING_SITE, op: '=', value: UNKNOWN }],
  ['<unknown attribute> = <value>', { property: UNKNOWN, op: '=', value: PORTA_HEPATIS }],
  ['concept is-a <unknown> (as before)', { property: 'concept', op: 'is-a', value: UNKNOWN }]
];

describe('SNOMED CT: a filter that names an unknown concept', () => {
  afterEach(() => setErrors(false));

  describe.each(UNKNOWN_FILTERS)('%s', (name, filter) => {
    test('$expand, errorsForInvalidCodes off: the include adds nothing, with an expansion-issue warning', async () => {
      setErrors(false);
      const r = await expand(filter);
      expect(r.status).toBe(200);
      expect(r.codes).toEqual([DISEASE]);
      expect(r.warnings).toEqual([['warning', 'VALUESET_EXPANSION_FILTER_UNKNOWN_CODE']]);
    });

    test('$expand, errorsForInvalidCodes on: 422', async () => {
      setErrors(true);
      const r = await expand(filter);
      expect(r.status).toBe(422);
      expect(r.errors).toEqual([['error', 'VALUESET_EXPANSION_FILTER_UNKNOWN_CODE_ERROR']]);
    });

    test.each([false, true])('$validate-code (errorsForInvalidCodes %s): not in the value set, which is invalid', async (on) => {
      setErrors(on);
      const r = await validate(filter, DISEASE);
      expect(r.status).toBe(200);
      expect(r.result).toBe(false);
      expect(r.message).toContain(UNKNOWN);
    });
  });

  // (issue 518: the concept filters said unknown code, and $validate-code said FILTER_NOT_UNDERSTOOD)
  test.each([
    ['concept is-a abc', { property: 'concept', op: 'is-a', value: 'abc' }],
    ['concept descendent-of abc', { property: 'concept', op: 'descendent-of', value: 'abc' }],
    ['concept = abc', { property: 'concept', op: '=', value: 'abc' }],
    ['concept is-not-a abc', { property: 'concept', op: 'is-not-a', value: 'abc' }],
    ['moduleId = abc', { property: 'moduleId', op: '=', value: 'abc' }],
    ['<attribute> = abc', { property: FINDING_SITE, op: '=', value: 'abc' }]
  ])('a value that is not an SCTID (%s): VALUESET_BAD_FILTER_VALUE_CODE, 422, whatever errorsForInvalidCodes says', async (name, filter) => {
    for (const on of [false, true]) {
      setErrors(on);
      const r = await expand(filter);
      expect(r.status).toBe(422);
      expect(r.errors).toEqual([['error', 'VALUESET_BAD_FILTER_VALUE_CODE']]);
      const v = await validate(filter, DISEASE);
      expect(v.status).toBe(422);
      expect(v.errors).toEqual([['error', 'VALUESET_BAD_FILTER_VALUE_CODE']]);
    }
  });

  // (review of #520: any value was taken as false)
  test.each(['maybe', 'TRUE', '1'])('expressions = %s: VALUESET_BAD_FILTER_VALUE_BOOLEAN, 422', async (value) => {
    const filter = { property: 'expressions', op: '=', value };
    const r = await expand(filter);
    expect(r.status).toBe(422);
    expect(r.errors).toEqual([['error', 'VALUESET_BAD_FILTER_VALUE_BOOLEAN']]);
    const v = await validate(filter, DISEASE);
    expect(v.status).toBe(422);
    expect(v.errors).toEqual([['error', 'VALUESET_BAD_FILTER_VALUE_BOOLEAN']]);
  });

  test.each(['true', 'false'])('expressions = %s is taken', async (value) => {
    const filter = { property: 'expressions', op: '=', value };
    expect((await expand(filter)).status).toBe(200);
    expect((await validate(filter, DISEASE)).result).toBe(true);
  });

  test.each([
    ['concept is-not-a <known>', { property: 'concept', op: 'is-not-a', value: DISEASE }],
    ['moduleId = <known>', { property: 'moduleId', op: '=', value: CORE_MODULE }],
    ['<attribute> = <known value>', { property: FINDING_SITE, op: '=', value: PORTA_HEPATIS }]
  ])('a filter on known concepts is not reported (%s)', async (name, filter) => {
    for (const on of [false, true]) {
      setErrors(on);
      const r = await expand(filter);
      expect(r.status).toBe(200);
      expect(r.warnings).toEqual([]);
      expect(r.codes).toContain(DISEASE);
    }
  });

  test('<concrete attribute> = a number that looks like an SCTID: names only the attribute, so nothing is reported', async () => {
    for (const on of [false, true]) {
      setErrors(on);
      const r = await expand({ property: STRENGTH_NUMERATOR, op: '=', value: UNKNOWN });
      expect(r.status).toBe(200);
      expect(r.warnings).toEqual([]);
      expect(r.codes).toEqual([DISEASE]);
    }
  });

  test('concept is-not-a <known>: excludes the concept and what is below it', async () => {
    const r = await expand({ property: 'concept', op: 'is-not-a', value: DISEASE });
    const v = await validate({ property: 'concept', op: 'is-not-a', value: DISEASE }, DISEASE);
    expect(v.result).toBe(false);
    expect(r.codes.length).toBeGreaterThan(1);
  });
});

// <concrete attribute> = <value>: the attribute's values are numbers (1142135004 is dec() in the
// MRCM; 329238006 has #4000), so the value is not checked as a concept id. sqlite-v2 matches it
// against the concrete values (#4000 as ECL writes it, or 4000)
describe('SNOMED CT: <concrete attribute> = <value>', () => {
  const HALIBUT = '329238006'; // 1142135004 = #4000
  test.each([
    ['an integer', '4000', { status: 200, codes: [DISEASE, HALIBUT] }],
    ['an integer no concept has', '123456', { status: 200, codes: [DISEASE] }],
    ['a decimal', '500.5', { status: 200, codes: [DISEASE] }],
    ['#4000', '#4000', { status: 200, codes: [DISEASE, HALIBUT] }]
  ])('%s (%s)', async (name, value, want) => {
    for (const on of [false, true]) {
      setErrors(on);
      const r = await expand({ property: STRENGTH_NUMERATOR, op: '=', value });
      expect([r.status, r.codes.sort(), r.warnings]).toEqual([want.status, want.codes.sort(), []]);
      expect(r.errors).toEqual(want.status === 422 ? [['error', 'VALUESET_BAD_FILTER_VALUE_CODE']] : []);
    }
    setErrors(false);
  });
});
