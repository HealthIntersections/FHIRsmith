/**
 * Regression test for ISS-30: $expand retains used-supplement when offset >= total.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-30: $expand retains used-supplement when offset >= total', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test('offset=10 still emits used-supplement parameter', async () => {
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
              url: 'http://example.org/vs-supp-iss30',
              status: 'active',
              extension: [{
                url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
                valueCanonical: 'http://example.org/cs-supp-iss30|1.0'
              }],
              compose: { include: [{ system: 'http://example.org/cs-supp-base-iss30', concept: [{ code: 'A' }, { code: 'B' }] }] }
            }
          },
          { name: 'offset', valueInteger: 10 },
          { name: 'count', valueInteger: 5 },
          {
            name: 'tx-resource',
            resource: {
              resourceType: 'CodeSystem',
              url: 'http://example.org/cs-supp-base-iss30',
              version: '1.0',
              status: 'active',
              content: 'complete',
              concept: [{ code: 'A', display: 'Alpha' }, { code: 'B', display: 'Beta' }]
            }
          },
          {
            name: 'tx-resource',
            resource: {
              resourceType: 'CodeSystem',
              url: 'http://example.org/cs-supp-iss30',
              version: '1.0',
              status: 'active',
              content: 'supplement',
              supplements: 'http://example.org/cs-supp-base-iss30|1.0',
              concept: [
                { code: 'A', designation: [{ language: 'de', value: 'Alpha DE' }] },
                { code: 'B', designation: [{ language: 'de', value: 'Beta DE' }] }
              ]
            }
          }
        ]
      });
    expect(res.status).toBe(200);
    expect(res.body.expansion.parameter).toContainEqual({
      name: 'used-supplement',
      valueUri: 'http://example.org/cs-supp-iss30|1.0'
    });
  });
});
