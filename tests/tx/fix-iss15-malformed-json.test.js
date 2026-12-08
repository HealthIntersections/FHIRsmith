/**
 * Regression test for ISS-15: malformed JSON request bodies return FHIR JSON OperationOutcome
 * without logging an error in the server log, with i18n message INVALID_JSON.
 */

const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-15: malformed JSON request body returns FHIR JSON OperationOutcome', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test('POST with Content-Type: application/json and truncated JSON returns 400 JSON OperationOutcome without error log', async () => {
    const logSpy = jest.spyOn(getTxModule().log, 'error');
    try {
      const res = await request(app)
        .post(`${R5}/CodeSystem/$lookup`)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/fhir+json')
        .send('{"resourceType":"Parameters","parameter":[');
      expect(res.status).toBe(400);
      expect(res.headers['content-type']).toMatch(/json/);
      expect(res.body.resourceType).toBe('OperationOutcome');
      expect(res.body.issue[0].code).toBe('invalid');
      expect(res.body.issue[0].details.text).toMatch(/^Invalid JSON:/);
      expect(res.body.issue[0].extension).toContainEqual({
        url: 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id',
        valueString: 'INVALID_JSON'
      });
      expect(logSpy).not.toHaveBeenCalled();
    } finally {
      logSpy.mockRestore();
    }
  });
});
