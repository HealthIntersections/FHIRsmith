/**
 * Regression test for ISS-01: search endpoints with repeated query params and non-string _search JSON.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-01: search endpoints handle repeated query params and non-string _search JSON', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test('GET /CodeSystem?status=active&status=draft returns 200 (AND-ed) instead of 500', async () => {
    const res = await request(app).get(`${R5}/CodeSystem?status=active&status=draft`).set('Accept', 'application/fhir+json');
    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Bundle');
    expect(res.body.total).toBe(0);
  });

  test('GET /ValueSet and /ConceptMap with repeated status return 200 instead of 500', async () => {
    for (const rt of ['ValueSet', 'ConceptMap']) {
      const res = await request(app).get(`${R5}/${rt}?status=active&status=draft&_count=1`).set('Accept', 'application/fhir+json');
      expect(res.status).toBe(200);
      expect(res.body.resourceType).toBe('Bundle');
    }
  });

  test('POST /ConceptMap/_search with numeric JSON values returns 200 instead of 500', async () => {
    const res = await request(app).post(`${R5}/ConceptMap/_search`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ _count: 3, version: 4 });
    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Bundle');
  });

  test('POST /ConceptMap/_search with non-primitive object value returns 400 OperationOutcome', async () => {
    const res = await request(app).post(`${R5}/ConceptMap/_search`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ version: { bad: true } });
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
  });

  test('Bundle.link.url preserves repeated query params without comma-joining', async () => {
    const res = await request(app).get(`${R5}/ValueSet?source=none&status=active&status=draft&_count=1`).set('Accept', 'application/fhir+json');
    expect(res.status).toBe(200);
    const selfUrl = res.body.link.find(l => l.relation === 'self').url;
    expect(selfUrl).toContain('status=active&status=draft');
    expect(selfUrl).not.toContain('active%2Cdraft');
  });
});
