// $validate-code on a CodeableConcept whose codings come from code systems the server doesn't
// know (reported by the Ontoserver team, Dec 2026). Every unknown system is reported - an issue at
// each coding's system, and an x-caused-by-unknown-system for each system - not just the first.
// And on CodeSystem/$validate-code, with no url, the code system is the first coding's that is
// known, so the order of the codings doesn't change the answer

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const KNOWN = 'http://example.org/fhir/CodeSystem/cc-unknown-known';
const CS = {
  resourceType: 'CodeSystem', url: KNOWN, version: '1', status: 'active', content: 'complete',
  concept: [{ code: 'k1', display: 'K1' }]
};
const U1 = 'http://hl7.org/fhir/test/CodeSystem/imaginary';
const U2 = 'http://hl7.org/fhir/test/CodeSystem/other';
const VS = {
  resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/cc-unknown', version: '1', status: 'active',
  compose: { include: [{ system: U1 }, { system: U2 }] }
};

describe('$validate-code: a CodeableConcept with codings from unknown code systems', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const validateCS = (coding) => request(app)
    .post('/tx/r5/CodeSystem/$validate-code')
    .set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [
      { name: 'codeableConcept', valueCodeableConcept: { coding } },
      { name: 'tx-resource', resource: CS }
    ] });

  const param = (body, name) => (body.parameter || []).find(p => p.name === name);
  const result = (body) => param(body, 'result').valueBoolean;
  const causedBy = (body) => (body.parameter || []).filter(p => p.name === 'x-caused-by-unknown-system').map(p => p.valueCanonical);
  const issues = (body) => ((param(body, 'issues') || {}).resource || { issue: [] }).issue
    .map(i => [i.severity, i.code, (i.expression || []).join(',')]);

  test('CodeSystem: two unknown systems - both are reported', async () => {
    const res = await validateCS([{ system: U1, code: 'code-b' }, { system: U2, code: 'other' }]);
    expect(res.status).toBe(200);
    expect(result(res.body)).toBe(false);
    expect(causedBy(res.body)).toEqual([U1, U2]);
    expect(issues(res.body)).toEqual([
      ['error', 'not-found', 'CodeableConcept.coding[0].system'],
      ['error', 'not-found', 'CodeableConcept.coding[1].system']
    ]);
    expect(param(res.body, 'message').valueString).toContain(U1);
    expect(param(res.body, 'message').valueString).toContain(U2);
  });

  test('CodeSystem: a system repeated, and a coding with no system - each coding with a system is reported, each system once', async () => {
    const res = await validateCS([{ system: U1, code: 'a' }, { code: 'nosys' }, { system: U2, code: 'b' }, { system: U1, code: 'c' }]);
    expect(result(res.body)).toBe(false);
    expect(causedBy(res.body)).toEqual([U1, U2]);
    expect(issues(res.body)).toEqual([
      ['error', 'not-found', 'CodeableConcept.coding[0].system'],
      ['error', 'not-found', 'CodeableConcept.coding[2].system'],
      ['error', 'not-found', 'CodeableConcept.coding[3].system']
    ]);
  });

  test('CodeSystem: the order of the codings doesn\'t matter - the known code system is used either way', async () => {
    for (const coding of [
      [{ system: KNOWN, code: 'k1' }, { system: U2, code: 'other' }],
      [{ system: U2, code: 'other' }, { system: KNOWN, code: 'k1' }]
    ]) {
      const res = await validateCS(coding);
      expect(result(res.body)).toBe(true);
      expect(causedBy(res.body)).toEqual([]);
      const unknownAt = coding.findIndex(c => c.system === U2);
      expect(issues(res.body)).toEqual([['warning', 'not-found', `CodeableConcept.coding[${unknownAt}].system`]]);
      // no value set, so not the message that says another coding is in the value set
      const iss = param(res.body, 'issues').resource.issue[0];
      const mid = (iss.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
      expect(mid.valueString).toBe('UNKNOWN_CODESYSTEM');
      expect(param(res.body, 'message').valueString).toBe(iss.details.text);
    }
  });

  test('ValueSet: two unknown systems - both are named in x-caused-by-unknown-system', async () => {
    const res = await request(app)
      .post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'valueSet', resource: VS },
        { name: 'codeableConcept', valueCodeableConcept: { coding: [{ system: U1, code: 'code-b' }, { system: U2, code: 'other' }] } }
      ] });
    expect(res.status).toBe(200);
    expect(result(res.body)).toBe(false);
    expect(causedBy(res.body).sort()).toEqual([U1, U2].sort());
  });
});
