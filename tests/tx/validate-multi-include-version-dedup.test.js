/**
 * Regression test for multi-include ValueSets duplicating VALUESET_VALUE_MISMATCH*
 * and UNKNOWN_CODESYSTEM_VERSION issues once per compose.include clause in
 * ValueSetChecker.determineVersion().
 *
 * Real-world reproducer: hl7-eu/hdr validating against allergy-reaction-uv-ips|2.0.1
 * (31 SNOMED CT compose.include clauses) with an unknown SNOMED edition version
 * produced 31x duplicate VALUESET_VALUE_MISMATCH_DEFAULT + 31x duplicate
 * UNKNOWN_CODESYSTEM_VERSION (64 issues total).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ValueSet/$validate-code multi-include version mismatch deduplication', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 120000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const postValidate = (parameter) =>
    request(app)
      .post(`${R5}/ValueSet/$validate-code`)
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

  test('multi-include ValueSet emits VALUESET_VALUE_MISMATCH_DEFAULT and UNKNOWN_CODESYSTEM_VERSION only once', async () => {
    const sys = 'http://example.org/fhir/CodeSystem/multi-include-dedup';
    const res = await postValidate([
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/fhir/ValueSet/multi-include-dedup',
          status: 'active',
          compose: {
            include: [
              { system: sys, concept: [{ code: 'A' }] },
              { system: sys, concept: [{ code: 'B' }] },
              { system: sys, concept: [{ code: 'C' }] }
            ]
          }
        }
      },
      {
        name: 'codeableConcept',
        valueCodeableConcept: {
          coding: [{
            system: sys,
            version: '9.9.9',
            code: 'Z'
          }]
        }
      },
      { name: 'default-to-latest-version', valueBoolean: true },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.0.0',
          status: 'active',
          content: 'complete',
          concept: [
            { code: 'A', display: 'Alpha' },
            { code: 'B', display: 'Beta' },
            { code: 'C', display: 'Gamma' },
            { code: 'Z', display: 'Zeta' }
          ]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);

    const ids = msgIdsOf(res);
    expect(ids.filter(id => id === 'VALUESET_VALUE_MISMATCH_DEFAULT')).toHaveLength(1);
    expect(ids.filter(id => id === 'UNKNOWN_CODESYSTEM_VERSION')).toHaveLength(1);

    const message = param(res, 'message').valueString;
    const parts = message.split('; ');
    expect(new Set(parts).size).toBe(parts.length);
    const unknownVerIssues = param(res, 'issues').resource.issue
      .filter(i => (i.extension || []).some(e => e.valueString === 'UNKNOWN_CODESYSTEM_VERSION'));
    expect(unknownVerIssues).toHaveLength(1);
    expect(parts.filter(p => p === unknownVerIssues[0].details.text)).toHaveLength(1);
  });

  test('multi-include ValueSet with pinned version emits VALUESET_VALUE_MISMATCH only once', async () => {
    const sys = 'http://example.org/fhir/CodeSystem/multi-include-pinned';
    const res = await postValidate([
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/fhir/ValueSet/multi-include-pinned',
          status: 'active',
          compose: {
            include: [
              { system: sys, version: '1.0.0', concept: [{ code: 'A' }] },
              { system: sys, version: '1.0.0', concept: [{ code: 'B' }] },
              { system: sys, version: '1.0.0', concept: [{ code: 'C' }] }
            ]
          }
        }
      },
      {
        name: 'coding',
        valueCoding: {
          system: sys,
          version: '2.0.0',
          code: 'Z'
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.0.0',
          status: 'active',
          content: 'complete',
          concept: [
            { code: 'A', display: 'Alpha' },
            { code: 'B', display: 'Beta' },
            { code: 'C', display: 'Gamma' }
          ]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);

    const ids = msgIdsOf(res);
    expect(ids.filter(id => id === 'VALUESET_VALUE_MISMATCH')).toHaveLength(1);
    expect(ids.filter(id => id === 'UNKNOWN_CODESYSTEM_VERSION')).toHaveLength(1);
  });
});
