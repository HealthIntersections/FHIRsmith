/**
 * A resource the client sends (tx-resource, valueSet, codeSystem) that fails its checks is the
 * client's error: 400 and an OperationOutcome with issue code invalid, naming the element - not
 * a 500 / exception, which invites a retry (issue 519).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const CS_URL = 'https://example.org/cs/invalid-supplied';

function codeSystem(concept) {
  return { resourceType: 'CodeSystem', url: CS_URL, status: 'active', content: 'complete', concept };
}

function validateParams(cs) {
  return {
    resourceType: 'Parameters',
    parameter: [
      { name: 'valueSet', resource: {
        resourceType: 'ValueSet', status: 'active',
        compose: { include: [{ system: CS_URL }] }
      } },
      { name: 'tx-resource', resource: cs },
      { name: 'coding', valueCoding: { system: CS_URL, code: 'a' } }
    ]
  };
}

function expectInvalid(res, text) {
  expect(res.status).toBe(400);
  expect(res.body.resourceType).toBe('OperationOutcome');
  expect(res.body.issue).toHaveLength(1);
  const issue = res.body.issue[0];
  expect(issue.severity).toBe('error');
  expect(issue.code).toBe('invalid');
  expect(issue.details.text).toContain(text);
}

describe('invalid resources sent by the client', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  describe('$validate-code', () => {
    test(`nested concept with no code in a tx-resource`, async () => {
      const res = await request(app).post(`/tx/r5/ValueSet/$validate-code`)
        .set('Content-Type', 'application/json')
        .send(validateParams(codeSystem([{ code: 'a', concept: [{ display: 'Child' }] }])));
      expectInvalid(res, 'concept[0].concept[0].code is required');
    });

    test(`top level concept with no code in a tx-resource`, async () => {
      const res = await request(app).post(`/tx/r5/ValueSet/$validate-code`)
        .set('Content-Type', 'application/json')
        .send(validateParams(codeSystem([{ display: 'A' }])));
      expectInvalid(res, 'concept[0].code is required');
    });

    test(`the same code system, valid`, async () => {
      const res = await request(app).post(`/tx/r5/ValueSet/$validate-code`)
        .set('Content-Type', 'application/json')
        .send(validateParams(codeSystem([{ code: 'a', concept: [{ code: 'b', display: 'Child' }] }])));
      expect(res.status).toBe(200);
      expect(res.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
    });
  });

  test('$expand: invalid value set in the body', async () => {
    const res = await request(app).post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'ValueSet', status: 'active', compose: { include: 'nope' } });
    expectInvalid(res, 'Invalid ValueSet: compose.include must be an array');
  });

  test('$expand: invalid code system as a tx-resource', async () => {
    const res = await request(app).post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: {
            resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: CS_URL }] }
          } },
          { name: 'tx-resource', resource: codeSystem([{ display: 'A' }]) }
        ]
      });
    expectInvalid(res, 'concept[0].code is required');
  });
});
