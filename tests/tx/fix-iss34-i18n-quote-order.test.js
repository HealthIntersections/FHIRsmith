/**
 * Regression test for ISS-34: I18nSupport unescapes template '' before parameter substitution
 * so displays starting with ' are not mangled.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-34: i18n unescapes template quotes before parameter substitution', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  test('display starting with single quote is not mangled in validation message', async () => {
    const res = await request(app)
      .post(`${R5}/CodeSystem/$validate-code`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'url', valueUri: 'http://example.org/cs-quote-iss34' },
          { name: 'code', valueCode: 'Q1' },
          { name: 'display', valueString: 'Wrong' },
          {
            name: 'tx-resource',
            resource: {
              resourceType: 'CodeSystem',
              url: 'http://example.org/cs-quote-iss34',
              version: '1.0',
              status: 'active',
              content: 'complete',
              language: 'nl',
              concept: [{ code: 'Q1', display: "'release' van contractuur" }]
            }
          }
        ]
      });
    expect(res.status).toBe(200);
    const msg = param(res, 'message').valueString;
    expect(msg).toContain("''release' van contractuur'");
  });
});
