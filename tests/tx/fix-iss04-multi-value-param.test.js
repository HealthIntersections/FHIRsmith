/**
 * Regression test for ISS-04: multi-value[x] / mixed choice-type Parameters.parameter rejected with 400.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-04: multi-value[x] Parameters.parameter rejected with 400', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const post = (op, parameter) =>
    request(app).post(`${R5}/${op}`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ resourceType: 'Parameters', parameter });

  test.each([
    ['$expand url with valueUri + valueString', 'ValueSet/$expand', [
      { name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender', valueString: [] }
    ]],
    ['$validate-code code with valueCode + valueString', 'ValueSet/$validate-code', [
      { name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
      { name: 'system', valueUri: 'http://hl7.org/fhir/administrative-gender' },
      { name: 'code', valueCode: 'male', valueString: {} }
    ]],
    ['$lookup system with valueUri + valueString', 'CodeSystem/$lookup', [
      { name: 'system', valueUri: 'http://hl7.org/fhir/administrative-gender', valueString: {} },
      { name: 'code', valueCode: 'male' }
    ]],
    ['$translate system with valueUri + valueString', 'ConceptMap/$translate', [
      { name: 'system', valueUri: 'http://hl7.org/fhir/administrative-gender', valueString: {} },
      { name: 'code', valueCode: 'male' },
      { name: 'targetSystem', valueUri: 'http://example.org/tgt' }
    ]],
    ['value[x] combined with resource', 'ValueSet/$expand', [
      { name: 'valueSet', valueUri: 'http://example.org/vs', resource: { resourceType: 'ValueSet', status: 'active' } }
    ]]
  ])('%s -> 400 invalid', async (_label, op, parameter) => {
    const res = await post(op, parameter);
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
  });
});
