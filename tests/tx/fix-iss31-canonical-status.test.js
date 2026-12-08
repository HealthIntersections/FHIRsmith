/**
 * Regression test for ISS-31: checkCanonicalStatusFull unwraps ValueSet wrapper and
 * CodeSystemProvider call sites use checkCanonicalStatusCS.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-31: checkCanonicalStatus* unwraps ValueSet wrapper and uses checkCanonicalStatusCS', () => {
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
  const msgIdsOf = (res) => {
    const p = param(res, 'issues');
    const issues = (p && p.resource && p.resource.issue) || [];
    return issues.flatMap(i => (i.extension || [])
      .filter(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id')
      .map(e => e.valueString));
  };

  test('experimental ValueSet referencing experimental CodeSystem does not emit spurious MSG_EXPERIMENTAL', async () => {
    const res = await post('ValueSet/$validate-code', [
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/vs-exp-iss31',
          version: '1.0',
          status: 'active',
          experimental: true,
          compose: { include: [{ system: 'http://example.org/cs-exp-iss31' }] }
        }
      },
      { name: 'system', valueUri: 'http://example.org/cs-exp-iss31' },
      { name: 'code', valueCode: 'A' },
      { name: 'display', valueString: 'Alpha' },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: 'http://example.org/cs-exp-iss31',
          version: '1.0',
          status: 'active',
          experimental: true,
          content: 'complete',
          concept: [{ code: 'A', display: 'Alpha' }]
        }
      }
    ]);
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(msgIdsOf(res)).not.toContain('MSG_EXPERIMENTAL');
  });

  test('active ValueSet excluding from draft CodeSystem emits MSG_DRAFT_SRC_STATUS', async () => {
    const res = await post('ValueSet/$validate-code', [
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/vs-exc-draft-iss31',
          version: '1.0',
          status: 'active',
          compose: {
            include: [{ system: 'http://hl7.org/fhir/administrative-gender' }],
            exclude: [{ system: 'http://example.org/cs-draft-iss31', concept: [{ code: 'B' }] }]
          }
        }
      },
      { name: 'system', valueUri: 'http://hl7.org/fhir/administrative-gender' },
      { name: 'code', valueCode: 'male' },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: 'http://example.org/cs-draft-iss31',
          version: '1.0',
          status: 'draft',
          content: 'complete',
          concept: [{ code: 'A', display: 'Alpha' }, { code: 'B', display: 'Beta' }]
        }
      }
    ]);
    expect(res.status).toBe(200);
    expect(msgIdsOf(res)).toContain('MSG_DRAFT_SRC_STATUS');
  });
});
