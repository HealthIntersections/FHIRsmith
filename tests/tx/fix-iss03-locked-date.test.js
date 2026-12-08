/**
 * Regression test for ISS-03: ValueSet.compose.lockedDate returns HTTP 422 instead of 500.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-03: ValueSet.compose.lockedDate returns 422 business-rule', () => {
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

  const lockedVs = {
    resourceType: 'ValueSet',
    url: 'http://example.org/vs-locked',
    status: 'active',
    compose: {
      lockedDate: '2025-01-01',
      include: [{ system: 'http://hl7.org/fhir/administrative-gender' }]
    }
  };

  test('$expand rejects lockedDate with 422 business-rule', async () => {
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: lockedVs }]);
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('business-rule');
  });

  test('$compare rejects lockedDate with 422 business-rule', async () => {
    const res = await post('ValueSet/$compare', [
      { name: 'thisValueSet', resource: lockedVs },
      { name: 'otherUrl', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' }
    ]);
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('business-rule');
  });
});
