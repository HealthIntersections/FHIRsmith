/**
 * Regression test: ValueSet.compose.include.concept.designation entries are
 * honored during $validate-code (previously dropped by the plural
 * `c.designations` typo in TerminologyWorker.listDisplaysFromIncludeConcept).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

const BASE_CS = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/vs-concept-desig',
  version: '1.0',
  status: 'active',
  language: 'en',
  content: 'complete',
  concept: [
    { code: '41000179103', display: 'Immunization record (record artifact)' }
  ]
};

const VS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/vs-concept-desig',
  version: '1.0',
  status: 'active',
  compose: {
    include: [{
      system: BASE_CS.url,
      concept: [{
        code: '41000179103',
        display: 'Immunization record (record artifact)',
        designation: [
          { language: 'de-CH', value: 'Impfdokument' },
          { language: 'fr-CH', value: 'document de vaccination' }
        ]
      }]
    }]
  }
};

describe('$validate-code honors ValueSet.compose.include.concept.designation', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  const validate = (display, displayLanguage) => request(app)
    .post(`${R5}/ValueSet/$validate-code`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/fhir+json')
    .send({
      resourceType: 'Parameters',
      parameter: [
        { name: 'valueSet', resource: VS },
        { name: 'tx-resource', resource: BASE_CS },
        {
          name: 'codeableConcept',
          valueCodeableConcept: {
            coding: [{ system: BASE_CS.url, code: '41000179103', display }]
          }
        },
        { name: 'displayLanguage', valueCode: displayLanguage }
      ]
    });

  test('accepts de-CH designation from ValueSet.compose.include.concept.designation', async () => {
    const res = await validate('Impfdokument', 'de-CH');
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(param(res, 'display').valueString).toBe('Impfdokument');
  });

  test('accepts fr-CH designation from ValueSet.compose.include.concept.designation', async () => {
    const res = await validate('document de vaccination', 'fr-CH');
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(param(res, 'display').valueString).toBe('document de vaccination');
  });

  test('lists de-CH designation among valid display choices on mismatch', async () => {
    const res = await validate('Immunization record', 'de-CH');
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(param(res, 'message').valueString).toContain("'Impfdokument' (de-CH)");
  });
});
