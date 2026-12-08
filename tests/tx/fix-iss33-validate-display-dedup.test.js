/**
 * Regression test for ISS-33: $validate-code does not repeat valid display choices
 * on abstract=false or compose.exclude.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-33: $validate-code does not repeat valid display choices on abstract=false or compose.exclude', () => {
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

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  const csAbs = {
    resourceType: 'CodeSystem',
    url: 'http://example.org/cs-abs-iss33',
    version: '1.0',
    status: 'active',
    content: 'complete',
    property: [{ code: 'notSelectable', uri: 'http://hl7.org/fhir/concept-properties#notSelectable', type: 'boolean' }],
    concept: [{
      code: 'B',
      display: 'Beta Root',
      designation: [{ language: 'fr', value: 'Racine Beta' }],
      property: [{ code: 'notSelectable', valueBoolean: true }]
    }]
  };

  test('abstract=false reports 2 display choices, not 4', async () => {
    const res = await post('CodeSystem/$validate-code', [
      { name: 'url', valueUri: csAbs.url },
      { name: 'code', valueCode: 'B' },
      { name: 'display', valueString: 'Wrong' },
      { name: 'abstract', valueBoolean: false },
      { name: 'tx-resource', resource: csAbs }
    ]);
    expect(res.status).toBe(200);
    const msg = param(res, 'message').valueString;
    expect(msg).toContain('one of 2 choices');
    expect(msg).not.toContain('one of 4 choices');
  });

  test('compose.exclude reports 2 display choices, not 6', async () => {
    const res = await post('ValueSet/$validate-code', [
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/vs-exc-iss33',
          status: 'active',
          compose: {
            include: [{ system: csAbs.url }],
            exclude: [{ system: csAbs.url, concept: [{ code: 'B' }] }]
          }
        }
      },
      { name: 'system', valueUri: csAbs.url },
      { name: 'code', valueCode: 'B' },
      { name: 'display', valueString: 'Wrong' },
      { name: 'tx-resource', resource: csAbs }
    ]);
    expect(res.status).toBe(200);
    const msg = param(res, 'message').valueString;
    expect(msg).toContain('one of 2 choices');
    expect(msg).not.toContain('one of 6 choices');
  });
});
