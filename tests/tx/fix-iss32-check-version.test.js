/**
 * Regression test for ISS-32: checkVersion avoids literal 'null' on versionless CodeSystems
 * and deduplicates VALUESET_VERSION_CHECK issues.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-32: checkVersion avoids literal "null" and deduplicates VALUESET_VERSION_CHECK', () => {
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

  test('versionless CodeSystem failing check-system-version does not interpolate literal "null"', async () => {
    const res = await post('ValueSet/$expand', [
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/vs/ver-null-iss32',
          status: 'active',
          compose: { include: [{ system: 'http://example.org/cs/ver-null-iss32' }] }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: 'http://example.org/cs/ver-null-iss32',
          status: 'active',
          content: 'complete',
          concept: [{ code: 'A', display: 'Alpha' }]
        }
      },
      { name: 'check-system-version', valueCanonical: 'http://example.org/cs/ver-null-iss32|3.0.0' }
    ]);
    expect(res.status).toBe(400);
    const text = res.body.issue[0].details.text;
    expect(text).not.toContain("'null'");
    expect(text).toContain('(no version)');
  });

  test('$validate-code with conflicting force/check-system-version emits VALUESET_VERSION_CHECK only once', async () => {
    const cs = (version) => ({
      resourceType: 'CodeSystem',
      url: 'http://example.org/cs-ver-iss32',
      version,
      status: 'active',
      content: 'complete',
      concept: [{ code: 'A', display: 'Alpha' }, { code: 'B', display: 'Beta' }]
    });
    const res = await post('ValueSet/$validate-code', [
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/vs-ver-iss32',
          status: 'active',
          compose: { include: [{ system: 'http://example.org/cs-ver-iss32', version: '1.0.0', concept: [{ code: 'A' }] }] }
        }
      },
      { name: 'system', valueUri: 'http://example.org/cs-ver-iss32' },
      { name: 'code', valueCode: 'B' },
      { name: 'force-system-version', valueCanonical: 'http://example.org/cs-ver-iss32|2.0.0' },
      { name: 'check-system-version', valueCanonical: 'http://example.org/cs-ver-iss32|1.0.0' },
      { name: 'tx-resource', resource: cs('1.0.0') },
      { name: 'tx-resource', resource: cs('2.0.0') }
    ]);
    expect(res.status).toBe(200);
    const verIssues = msgIdsOf(res).filter(id => id === 'VALUESET_VERSION_CHECK');
    expect(verIssues).toHaveLength(1);
  });
});
