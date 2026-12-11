/**
 * Regression test for ValueSetChecker.findVSVersionForSystem() failing to
 * recurse into imported ValueSets (`compose.include[].valueSet`).
 *
 * Real-world reproducer: hl7.fhir.us.davinci-crd validating against US Core
 * detailed-race|7.0.0, which imports a child ValueSet pinning CDCREC|1.2 and
 * excludes code 1002-5. When the coding fails membership and carries no version,
 * fallback CodeSystem lookup must use the imported child ValueSet's pinned
 * version (1.2), not the server's latest default (1.3).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ValueSet/$validate-code findVSVersionForSystem grouping ValueSet recursion', () => {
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

  test('fallback lookup on code not in grouping ValueSet uses version pinned by imported child ValueSet', async () => {
    const sys = 'http://example.org/fhir/CodeSystem/race-grouping-repro';
    const childUrl = 'http://example.org/fhir/ValueSet/child-race-v12';
    const res = await postValidate([
      {
        name: 'coding',
        valueCoding: { system: sys, code: '1002-5' }
      },
      { name: 'default-to-latest-version', valueBoolean: true },
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/fhir/ValueSet/grouping-race-repro',
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [{ valueSet: [childUrl] }],
            exclude: [{ system: sys, concept: [{ code: '1002-5' }] }]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'ValueSet',
          url: childUrl,
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [{
              system: sys,
              version: '1.2',
              concept: [{ code: '1004-1' }]
            }]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.2',
          status: 'active',
          content: 'complete',
          concept: [
            { code: '1002-5', display: 'American Indian or Alaska Native' },
            { code: '1004-1', display: 'American Indian' }
          ]
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.3',
          status: 'active',
          content: 'complete',
          concept: [
            { code: '1002-5', display: 'American Indian or Alaska Native' },
            { code: '1004-1', display: 'American Indian' }
          ]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(param(res, 'version').valueString).toBe('1.2');
  });

  test('fallback lookup recurses through nested (grandchild) imported ValueSets', async () => {
    const sys = 'http://example.org/fhir/CodeSystem/race-nested-repro';
    const childUrl = 'http://example.org/fhir/ValueSet/mid-race-repro';
    const grandChildUrl = 'http://example.org/fhir/ValueSet/leaf-race-v12';
    const res = await postValidate([
      {
        name: 'coding',
        valueCoding: { system: sys, code: 'X1' }
      },
      { name: 'default-to-latest-version', valueBoolean: true },
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/fhir/ValueSet/top-race-repro',
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [{ valueSet: [childUrl] }]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'ValueSet',
          url: childUrl,
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [{ valueSet: [grandChildUrl] }]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'ValueSet',
          url: grandChildUrl,
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [{
              system: sys,
              version: '1.2',
              concept: [{ code: 'A1' }]
            }]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.2',
          status: 'active',
          content: 'complete',
          concept: [
            { code: 'A1', display: 'Alpha' },
            { code: 'X1', display: 'Extra' }
          ]
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.3',
          status: 'active',
          content: 'complete',
          concept: [
            { code: 'A1', display: 'Alpha' },
            { code: 'X1', display: 'Extra' }
          ]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(param(res, 'version').valueString).toBe('1.2');
  });

  test('an include of the code system with no version means no version is implied by an imported one', async () => {
    const sys = 'http://example.org/fhir/CodeSystem/race-anyversion-repro';
    const childUrl = 'http://example.org/fhir/ValueSet/child-race-anyversion-v12';
    const res = await postValidate([
      {
        name: 'coding',
        valueCoding: { system: sys, code: 'X1' }
      },
      { name: 'default-to-latest-version', valueBoolean: true },
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'http://example.org/fhir/ValueSet/grouping-race-anyversion',
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [
              { valueSet: [childUrl] },
              { system: sys, concept: [{ code: 'B1' }] }
            ]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'ValueSet',
          url: childUrl,
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [{
              system: sys,
              version: '1.2',
              concept: [{ code: 'A1' }]
            }]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.2',
          status: 'active',
          content: 'complete',
          concept: [
            { code: 'A1', display: 'Alpha' },
            { code: 'B1', display: 'Beta' },
            { code: 'X1', display: 'Extra' }
          ]
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: sys,
          version: '1.3',
          status: 'active',
          content: 'complete',
          concept: [
            { code: 'A1', display: 'Alpha' },
            { code: 'B1', display: 'Beta' },
            { code: 'X1', display: 'Extra' }
          ]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(param(res, 'version').valueString).toBe('1.3');
  });
});
