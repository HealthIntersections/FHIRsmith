/**
 * $validate-code against a value set that only lists codes of a code system this server doesn't
 * have (tx-ecosystem: validation-enumerated-not-available-*). Whether a code is in a list can be
 * said without the code system:
 * - a code that isn't listed isn't in the value set: a plain failure (not-in-vs), where the unknown
 *   code system is reported but isn't the cause (x-unknown-system)
 * - a code that is listed can't be validated: the result is false, caused by the unknown code
 *   system (x-caused-by-unknown-system)
 * - a code that differs from a listed code only by case might be that code - only the code system
 *   says whether its codes are case sensitive - so that can't be said either, with its own message
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const CS = 'http://hl7.org/fhir/test/CodeSystem/not-available';
const VS = 'http://hl7.org/fhir/test/ValueSet/enumerated-not-available';
const KNOWN = 'http://example.org/fhir/CodeSystem/enumerated-known';

const VALUE_SET = {
  resourceType: 'ValueSet', url: VS, version: '5.0.0', status: 'active',
  compose: { include: [{ system: CS, concept: [{ code: 'code1' }, { code: 'code2' }] }] }
};
const CS_KNOWN = {
  resourceType: 'CodeSystem', url: KNOWN, version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'k1', display: 'K1' }]
};
const UNKNOWN_TEXT = `A definition for CodeSystem '${CS}' could not be found, so the code cannot be validated`;
const notInVs = (code) => `The provided code '${CS}#${code}' is not in the value set '${VS}|5.0.0'`;

describe('$validate-code: a value set that lists codes of a code system the server does not have', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const validate = (param, valueSet = VALUE_SET) => request(app)
    .post('/tx/r5/ValueSet/$validate-code')
    .set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [
      { name: 'valueSet', resource: valueSet },
      param,
      { name: 'tx-resource', resource: CS_KNOWN }
    ] });
  const coding = (code, system = CS) => ({ name: 'coding', valueCoding: { system, code } });

  const params = (body, name) => (body.parameter || []).filter(p => p.name === name);
  const issues = (body) => ((params(body, 'issues')[0] || {}).resource || { issue: [] }).issue.map(i => {
    const ext = (i.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
    return { id: ext ? ext.valueString : null, severity: i.severity, code: i.code, type: i.details.coding[0].code, text: i.details.text, expression: i.expression };
  });

  test('a code that is not listed is not in the value set', async () => {
    const res = await validate(coding('code99'));
    expect(res.status).toBe(200);
    expect(params(res.body, 'result')[0].valueBoolean).toBe(false);
    expect(params(res.body, 'x-unknown-system').map(p => p.valueCanonical)).toEqual([CS]);
    expect(params(res.body, 'x-caused-by-unknown-system')).toEqual([]);
    expect(issues(res.body)).toEqual([
      { id: 'UNKNOWN_CODESYSTEM', severity: 'error', code: 'not-found', type: 'not-found', text: UNKNOWN_TEXT, expression: ['Coding.system'] },
      { id: 'None_of_the_provided_codes_are_in_the_value_set_one', severity: 'error', code: 'code-invalid', type: 'not-in-vs', text: notInVs('code99'), expression: ['Coding.code'] }
    ]);
    expect(params(res.body, 'message')[0].valueString).toBe(`${UNKNOWN_TEXT}; ${notInVs('code99')}`);
    expect(params(res.body, 'code')[0].valueCode).toBe('code99');
    expect(params(res.body, 'system')[0].valueUri).toBe(CS);
  });

  test('a code that differs from a listed code only by case: it is not known whether it is that code', async () => {
    const res = await validate(coding('CODE1'));
    const text = `A definition for CodeSystem '${CS}' could not be found, so it is not known whether the code 'CODE1' is the code 'code1' that the value set '${VS}|5.0.0' lists`;
    expect(res.status).toBe(200);
    expect(params(res.body, 'result')[0].valueBoolean).toBe(false);
    expect(params(res.body, 'x-caused-by-unknown-system').map(p => p.valueCanonical)).toEqual([CS]);
    expect(params(res.body, 'x-unknown-system')).toEqual([]);
    expect(issues(res.body)).toEqual([
      { id: 'UNKNOWN_CODESYSTEM_CASE', severity: 'error', code: 'not-found', type: 'not-found', text, expression: ['Coding.system'] }
    ]);
    expect(params(res.body, 'message')[0].valueString).toBe(text);
  });

  test('a code that is listed can not be validated', async () => {
    const res = await validate(coding('code1'));
    expect(res.status).toBe(200);
    expect(params(res.body, 'result')[0].valueBoolean).toBe(false);
    expect(params(res.body, 'x-caused-by-unknown-system').map(p => p.valueCanonical)).toEqual([CS]);
    expect(params(res.body, 'x-unknown-system')).toEqual([]);
    expect(issues(res.body)).toEqual([
      { id: 'UNKNOWN_CODESYSTEM', severity: 'error', code: 'not-found', type: 'not-found', text: UNKNOWN_TEXT, expression: ['Coding.system'] }
    ]);
    expect(params(res.body, 'message')[0].valueString).toBe(UNKNOWN_TEXT);
  });

  test('an include that does not list its codes, or has a filter: nothing can be said', async () => {
    for (const include of [{ system: CS }, { system: CS, concept: [{ code: 'code1' }], filter: [{ property: 'concept', op: 'is-a', value: 'code1' }] }]) {
      const res = await validate(coding('code99'), { ...VALUE_SET, compose: { include: [include] } });
      expect(res.status).toBe(200);
      expect(params(res.body, 'result')[0].valueBoolean).toBe(false);
      expect(params(res.body, 'x-caused-by-unknown-system').map(p => p.valueCanonical)).toEqual([CS]);
      expect(issues(res.body).map(i => i.id)).toEqual(['UNKNOWN_CODESYSTEM']);
    }
  });

  test('a code that another include has is in the value set, whatever the list says', async () => {
    const vs = { ...VALUE_SET, compose: { include: [VALUE_SET.compose.include[0], { system: KNOWN }] } };
    const res = await validate(coding('k1', KNOWN), vs);
    expect(res.status).toBe(200);
    expect(params(res.body, 'result')[0].valueBoolean).toBe(true);
    expect(params(res.body, 'x-caused-by-unknown-system')).toEqual([]);
    expect(params(res.body, 'x-unknown-system')).toEqual([]);
  });

  test('CodeableConcept: a coding that is not listed beside one that is in the value set', async () => {
    const vs = { ...VALUE_SET, compose: { include: [VALUE_SET.compose.include[0], { system: KNOWN }] } };
    const res = await validate({ name: 'codeableConcept', valueCodeableConcept: { coding: [{ system: CS, code: 'code99' }, { system: KNOWN, code: 'k1' }] } }, vs);
    expect(res.status).toBe(200);
    expect(params(res.body, 'result')[0].valueBoolean).toBe(true);
  });

  test('CodeableConcept: only a coding that is not listed', async () => {
    const res = await validate({ name: 'codeableConcept', valueCodeableConcept: { coding: [{ system: CS, code: 'code99' }] } });
    expect(res.status).toBe(200);
    expect(params(res.body, 'result')[0].valueBoolean).toBe(false);
    expect(params(res.body, 'x-unknown-system').map(p => p.valueCanonical)).toEqual([CS]);
    expect(params(res.body, 'x-caused-by-unknown-system')).toEqual([]);
  });
});
