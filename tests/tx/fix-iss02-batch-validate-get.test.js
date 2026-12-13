/**
 * Regression test for ISS-02: GET /$batch-validate-code returns 405 and malformed POST returns 400.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-02: $batch-validate-code GET 405 and malformed POST body 400', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test.each(['ValueSet', 'CodeSystem'])('GET /%s/$batch-validate-code returns 405 with Allow: POST', async (rt) => {
    const res = await request(app).get(`${R5}/${rt}/$batch-validate-code`).set('Accept', 'application/fhir+json');
    expect(res.status).toBe(405);
    expect(res.headers.allow).toBe('POST');
    expect(res.body.resourceType).toBe('OperationOutcome');
  });

  test.each(['put', 'delete', 'patch'])('%s /CodeSystem/$batch-validate-code returns 405 with Allow: POST', async (method) => {
    // a body, so a PUT gets past the content-type check (415) to the router
    const res = await request(app)[method](`${R5}/CodeSystem/$batch-validate-code`)
      .set('Accept', 'application/fhir+json')
      .set('Content-Type', 'application/fhir+json')
      .send({ resourceType: 'Parameters' });
    expect(res.status).toBe(405);
    expect(res.headers.allow).toBe('POST');
    expect(res.body.resourceType).toBe('OperationOutcome');
  });

  test('POST /ValueSet/$batch-validate-code with non-Parameters body returns 400', async () => {
    const res = await request(app).post(`${R5}/ValueSet/$batch-validate-code`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ resourceType: 'Bundle', type: 'collection' });
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
  });

  test('GET /ValueSet/$batch-validate-code honors Accept: application/fhir+xml on 405', async () => {
    const res = await request(app).get(`${R5}/ValueSet/$batch-validate-code`).set('Accept', 'application/fhir+xml');
    expect(res.status).toBe(405);
    expect(res.headers.allow).toBe('POST');
    expect(res.headers['content-type']).toMatch(/xml/);
    expect(res.text).toContain('<OperationOutcome');
  });

  test('POST /ValueSet/$batch-validate-code with non-Parameters validation entry returns 400', async () => {
    const res = await request(app).post(`${R5}/ValueSet/$batch-validate-code`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ resourceType: 'Parameters', parameter: [{ name: 'validation', valueString: 'bad' }] });
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
  });
});
