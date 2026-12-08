/**
 * Regression test: Accept-Language header parsing in requestLanguages() and
 * TerminologyWorker.buildParameters() must return an iterable Languages instance
 * rather than a single Language from LanguageDefinitions.parse().
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('Accept-Language iterable handling in error responses', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test.each(['*', 'en-US', 'en-US,en;q=0.9', 'de;q=0.8,en;q=0.5'])(
    'invalid parameter with Accept-Language: %s returns 400 (not 500 languages is not iterable)',
    async (acceptLang) => {
      const res = await request(app)
        .post(`${R5}/ValueSet/$expand`)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/fhir+json')
        .set('Accept-Language', acceptLang)
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
            { name: 'offset', valueInteger: 2147483648 }
          ]
        });
      expect(res.status).toBe(400);
      expect(res.body.resourceType).toBe('OperationOutcome');
      expect(res.body.issue[0].code).toBe('invalid');
    }
  );

  test.each(['*', 'en-US,en;q=0.9'])(
    'non-Parameters POST to $lookup with Accept-Language: %s returns 400 Wrong_type_for_resource_expected',
    async (acceptLang) => {
      const res = await request(app)
        .post(`${R5}/CodeSystem/$lookup`)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/fhir+json')
        .set('Accept-Language', acceptLang)
        .send({ resourceType: 'Bundle', id: 'wrong-rt' });
      expect(res.status).toBe(400);
      expect(res.body.resourceType).toBe('OperationOutcome');
      const msgIds = (res.body.issue || []).flatMap(i => (i.extension || [])
        .filter(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id')
        .map(e => e.valueString));
      expect(msgIds).toContain('Wrong_type_for_resource_expected');
    }
  );
});
