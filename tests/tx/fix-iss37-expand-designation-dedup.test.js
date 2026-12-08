/**
 * Regression test for ISS-37: $expand deduplicates preferredForLanguage designation
 * in listDisplaysFromIncludeConcept.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-37: $expand deduplicates preferredForLanguage designation in listDisplaysFromIncludeConcept', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test('repeated concept.display in compose.include emits only one preferredForLanguage designation', async () => {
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
              url: 'http://example.org/vs-desig-iss37',
              status: 'active',
              compose: { include: [{ system: 'http://example.org/cs-desig-iss37', concept: [{ code: 'C1', display: 'Child One' }] }] }
            }
          },
          { name: 'includeDesignations', valueBoolean: true },
          { name: 'displayLanguage', valueCode: 'de' },
          {
            name: 'tx-resource',
            resource: {
              resourceType: 'CodeSystem',
              url: 'http://example.org/cs-desig-iss37',
              version: '1.0',
              status: 'active',
              content: 'complete',
              concept: [{
                code: 'C1',
                display: 'Child One',
                designation: [{ language: 'de', value: 'Kind Eins' }]
              }]
            }
          }
        ]
      });
    expect(res.status).toBe(200);
    const desigs = res.body.expansion.contains[0].designation || [];
    const childOneDesigs = desigs.filter(d => d.value === 'Child One');
    expect(childOneDesigs).toHaveLength(1);
  });
});
