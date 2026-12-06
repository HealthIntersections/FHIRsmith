/**
 * Regression test for ISS-35: $subsumes rejects non-Parameters JSON POST with
 * 400 Wrong_type_for_resource_expected.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-35: $subsumes rejects non-Parameters JSON POST with Wrong_type_for_resource_expected', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test('POST /CodeSystem/$subsumes with Bundle returns 400 Wrong_type_for_resource_expected', async () => {
    for (const acceptLang of [undefined, '*', 'en-US,en;q=0.9']) {
      const req = request(app)
        .post(`${R5}/CodeSystem/$subsumes`)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/fhir+json');
      if (acceptLang) {
        req.set('Accept-Language', acceptLang);
      }
      const res = await req.send({ resourceType: 'Bundle', id: 'wrong-rt' });
      expect(res.status).toBe(400);
      expect(res.body.resourceType).toBe('OperationOutcome');
      const msgIds = (res.body.issue || []).flatMap(i => (i.extension || [])
        .filter(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id')
        .map(e => e.valueString));
      expect(msgIds).toContain('Wrong_type_for_resource_expected');
    }
  });
});
