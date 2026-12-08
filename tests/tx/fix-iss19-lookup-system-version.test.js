/**
 * Regression test for ISS-19: $lookup accepts system|version without a separate version parameter.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-19: $lookup accepts system|version without separate version parameter', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  test('GET /CodeSystem/$lookup?system=...|5.0.0&code=male succeeds with 200', async () => {
    const res = await request(app)
      .get(`${R5}/CodeSystem/$lookup?system=http%3A%2F%2Fhl7.org%2Ffhir%2Fadministrative-gender%7C5.0.0&code=male`)
      .set('Accept', 'application/fhir+json');
    expect(res.status).toBe(200);
    expect(param(res, 'display').valueString).toBe('Male');
  });

  test('POST /CodeSystem/$lookup with coding.system carrying |version succeeds with 200', async () => {
    const res = await request(app)
      .post(`${R5}/CodeSystem/$lookup`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({
        resourceType: 'Parameters',
        parameter: [{ name: 'coding', valueCoding: { system: 'http://hl7.org/fhir/administrative-gender|5.0.0', code: 'male' } }]
      });
    expect(res.status).toBe(200);
    expect(param(res, 'display').valueString).toBe('Male');
  });
});
