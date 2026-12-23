/**
 * A request that carries a supplement with the same url as the code system it supplements (as
 * dk.ehealth.sundhed.fhir.ig.core does for data-absent-reason). A supplement needs a url of its
 * own: with the code system's, url|version claims to be a version of the code system. An
 * operation that looks up the code system is refused, with an error that names the supplement
 * (CODESYSTEM_CS_SUPP_SAME_URL), whatever version of the code system it asks for.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const SYS = 'http://example.org/fhir/CodeSystem/supplemented-under-its-own-url';
const CS = {
  resourceType: 'CodeSystem', url: SYS, version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'a', display: 'A' }, { code: 'b', display: 'B' }]
};
const SUPPLEMENT = {
  resourceType: 'CodeSystem', url: SYS, version: '2.0.0', status: 'active', content: 'supplement', supplements: SYS,
  concept: [{ code: 'a', designation: [{ language: 'da', value: 'A (da)' }] }]
};
// the same supplement, with a url of its own
const OWN_URL_SUPPLEMENT = { ...SUPPLEMENT, url: 'http://example.org/fhir/CodeSystem/supplement-with-its-own-url' };

const OTHER = { ...CS, url: 'http://example.org/fhir/CodeSystem/not-supplemented' };

const ERROR = `The supplement '${SYS}|2.0.0' has the url of the code system it supplements, so it claims to be a version of that code system. A supplement needs a canonical url of its own`;

const expectRefused = (res) => {
  expect(res.status).toBe(422);
  expect(res.body.resourceType).toBe('OperationOutcome');
  expect(res.body.issue).toHaveLength(1);
  expect(res.body.issue[0].severity).toBe('error');
  expect(res.body.issue[0].code).toBe('invalid');
  expect(res.body.issue[0].details.text).toBe(ERROR);
  expect(res.body.issue[0].extension[0].valueString).toBe('CODESYSTEM_CS_SUPP_SAME_URL');
};

describe('a supplement with the url of its code system is an error when the code system is used', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const post = (op, supplement, ...parameters) => request(app)
    .post('/tx/r5/' + op)
    .set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [
      ...parameters,
      { name: 'tx-resource', resource: CS },
      { name: 'tx-resource', resource: supplement }
    ] });

  const valueSet = (version) => ({ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active',
    compose: { include: [{ system: SYS, version, concept: [{ code: 'a' }] }] } } });

  const coding = (version, code = 'a') => ({ name: 'coding', valueCoding: { system: SYS, version, code } });

  test.each(['1.0.0', '2.0.0', undefined])('$expand is refused, asking for version %s', async (version) => {
    expectRefused(await post('ValueSet/$expand', SUPPLEMENT, valueSet(version)));
  });

  test('$expand is refused when it asks for the supplement', async () => {
    expectRefused(await post('ValueSet/$expand', SUPPLEMENT, valueSet('1.0.0'),
      { name: 'useSupplement', valueCanonical: SYS + '|2.0.0' }, { name: 'displayLanguage', valueCode: 'da' }));
  });

  test('$expand is refused when the code system is only in an exclude', async () => {
    expectRefused(await post('ValueSet/$expand', SUPPLEMENT, { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active',
      compose: { include: [{ system: OTHER.url }], exclude: [{ system: SYS, concept: [{ code: 'a' }] }] } } }, { name: 'tx-resource', resource: OTHER }));
  });

  test.each(['1.0.0', '2.0.0', undefined])('$validate-code is refused, asking for version %s', async (version) => {
    expectRefused(await post('ValueSet/$validate-code', SUPPLEMENT, valueSet(version), coding(version)));
    expectRefused(await post('CodeSystem/$validate-code', SUPPLEMENT, coding(version)));
    expectRefused(await post('ValueSet/$validate-code', SUPPLEMENT, valueSet(version),
      { name: 'codeableConcept', valueCodeableConcept: { coding: [coding(version).valueCoding] } }));
  });

  test('$batch-validate-code: only the codes from the code system are refused', async () => {
    const entry = (c) => ({ name: 'validation', resource: { resourceType: 'Parameters', parameter: [c] } });
    const res = await post('CodeSystem/$batch-validate-code', SUPPLEMENT, { name: 'tx-resource', resource: OTHER },
      entry(coding('1.0.0')), entry({ name: 'coding', valueCoding: { system: OTHER.url, code: 'a' } }));
    expect(res.status).toBe(200);
    const answers = res.body.parameter.filter(p => p.name === 'validation').map(p => p.resource);
    expect(answers).toHaveLength(2);
    expect(JSON.stringify(answers[0])).toContain('claims to be a version of that code system');
    expect(answers[1].parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
  });

  test('a supplement with a url of its own is fine', async () => {
    const res = await post('ValueSet/$expand', OWN_URL_SUPPLEMENT, valueSet('1.0.0'));
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains.map(c => c.code)).toEqual(['a']);
    const vc = await post('ValueSet/$validate-code', OWN_URL_SUPPLEMENT, valueSet('1.0.0'), coding('1.0.0'));
    expect(vc.status).toBe(200);
    expect(vc.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
  });
});
