/**
 * Regression test for ISS-09: 32-bit signed FHIR integer bounds in parameter validation.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-09: 32-bit signed FHIR integer bounds in parameter validation', () => {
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

  test.each([
    ['valueInteger overflow (2^31)', { name: 'offset', valueInteger: 2147483648 }],
    ['valueInteger underflow (-2^31 - 1)', { name: 'offset', valueInteger: -2147483649 }],
    ['valueString integer overflow', { name: 'offset', valueString: '2147483648' }],
    ['valuePositiveInt zero', { name: 'count', valuePositiveInt: 0 }],
    ['valueUnsignedInt negative', { name: 'offset', valueUnsignedInt: -1 }]
  ])('%s -> 400 invalid', async (_label, paramObj) => {
    const res = await post('ValueSet/$expand', [
      { name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
      paramObj
    ]);
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
  });

  test('GET query param integer overflow -> 400 invalid', async () => {
    const res = await request(app)
      .get(`${R5}/ValueSet/$expand?url=http://hl7.org/fhir/ValueSet/administrative-gender&offset=2147483648`)
      .set('Accept', 'application/fhir+json');
    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
  });

  test('max valid 32-bit signed integer (2147483647) is accepted', async () => {
    const res = await post('ValueSet/$expand', [
      { name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
      { name: 'offset', valueInteger: 2147483647 }
    ]);
    expect(res.status).toBe(200);
  });
});
