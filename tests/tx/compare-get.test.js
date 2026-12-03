// ValueSet/$compare by GET (bug triage A1): the handlers took req.body as the Parameters, so
// every GET failed with a 500 ("params must be provided"). A missing or unknown value set is a
// 400 or 404 OperationOutcome, not a response sent half way through and then a crash.

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';
const GENDER_VS = 'http://hl7.org/fhir/ValueSet/administrative-gender';

describe('ValueSet/$compare by GET', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 120000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const get = (path, query) => request(app).get(path).query(query).set('Accept', 'application/fhir+json');
  const result = (res) => (res.body.parameter || []).find(p => p.name === 'result');

  test('type level: thisUrl and otherUrl', async () => {
    const res = await get(`${R5}/ValueSet/$compare`, { thisUrl: GENDER_VS, otherUrl: GENDER_VS });
    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Parameters');
    expect(result(res).valueCode).toBe('same');
  });

  test('instance level: otherUrl', async () => {
    const res = await get(`${R5}/ValueSet/core-administrative-gender/$compare`, { otherUrl: GENDER_VS });
    expect(res.status).toBe(200);
    expect(result(res).valueCode).toBe('same');
  });

  test('a missing value set is a 400', async () => {
    const res = await get(`${R5}/ValueSet/$compare`, { thisUrl: GENDER_VS });
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('required');
    expect(res.body.issue[0].details.text).toContain('otherUrl');
  });

  test('an unknown value set is a 404', async () => {
    const res = await get(`${R5}/ValueSet/$compare`, { thisUrl: GENDER_VS, otherUrl: 'http://example.org/fhir/ValueSet/none' });
    expect(res.status).toBe(404);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('not-found');
  });
});
