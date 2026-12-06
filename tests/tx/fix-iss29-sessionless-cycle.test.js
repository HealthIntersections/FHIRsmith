/**
 * Regression test for ISS-29: sessionless $expand includes primaryResources in additionalResources
 * so circular inline valueSet -> tx-resource -> inline valueSet triggers VALUESET_CIRCULAR_REFERENCE.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-29: sessionless $expand includes primary valueSet in additionalResources', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test('circular inline valueSet -> tx-resource -> inline valueSet reports VALUESET_CIRCULAR_REFERENCE', async () => {
    const res = await request(app)
      .post(`${R5}/ValueSet/$expand`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          {
            name: 'valueSet',
            resource: {
              resourceType: 'ValueSet',
              url: 'http://example.org/vs-cycle-a-iss29',
              status: 'active',
              compose: { include: [{ valueSet: ['http://example.org/vs-cycle-b-iss29'] }] }
            }
          },
          {
            name: 'tx-resource',
            resource: {
              resourceType: 'ValueSet',
              url: 'http://example.org/vs-cycle-b-iss29',
              status: 'active',
              compose: { include: [{ valueSet: ['http://example.org/vs-cycle-a-iss29'] }] }
            }
          }
        ]
      });
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    const msgIds = (res.body.issue || []).flatMap(i => (i.extension || [])
      .filter(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id')
      .map(e => e.valueString));
    expect(msgIds).toContain('VALUESET_CIRCULAR_REFERENCE');
  });
});
