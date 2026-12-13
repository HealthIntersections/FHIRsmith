/**
 * Regression test for ValueSet/$compare HTTP 500 crashes in filterSetsMatch():
 * 1. Unknown CodeSystem with differing `is-a` filters: `cs` is null -> TypeError on `cs.subsumesTest(...)`
 * 2. Known CodeSystem with unknown code in `is-a` filter: `cs.subsumesTest(...)` throws uncaught `Unknown Code`
 *
 * Both must fall back cleanly to expansion comparison and return HTTP 200 rather than HTTP 500.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ValueSet/$compare filterSetsMatch error handling', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 120000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const postCompare = (parameter) =>
    request(app)
      .post(`${R5}/ValueSet/$compare`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ resourceType: 'Parameters', parameter });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  test('unknown CodeSystem with differing is-a filters returns HTTP 200 indeterminate instead of 500', async () => {
    const res = await postCompare([
      {
        name: 'thisValueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'urn:test:compare:vs:u1',
          status: 'active',
          compose: {
            include: [{
              system: 'urn:test:compare:not-loaded',
              filter: [{ property: 'concept', op: 'is-a', value: 'A' }]
            }]
          }
        }
      },
      {
        name: 'otherValueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'urn:test:compare:vs:u2',
          status: 'active',
          compose: {
            include: [{
              system: 'urn:test:compare:not-loaded',
              filter: [{ property: 'concept', op: 'is-a', value: 'B' }]
            }]
          }
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Parameters');
    expect(param(res, 'result').valueCode).toBe('indeterminate');
  });

  test('known CodeSystem with unknown code in is-a filter returns HTTP 200 instead of 500', async () => {
    const res = await postCompare([
      {
        name: 'thisValueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'urn:test:compare:vs:t',
          status: 'active',
          compose: {
            include: [{
              system: 'urn:test:compare:cs:a',
              filter: [{ property: 'concept', op: 'is-a', value: 'A' }]
            }]
          }
        }
      },
      {
        name: 'otherValueSet',
        resource: {
          resourceType: 'ValueSet',
          url: 'urn:test:compare:vs:o',
          status: 'active',
          compose: {
            include: [{
              system: 'urn:test:compare:cs:a',
              filter: [{ property: 'concept', op: 'is-a', value: 'NOPE' }]
            }]
          }
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: 'urn:test:compare:cs:a',
          version: '1.0',
          status: 'active',
          content: 'complete',
          hierarchyMeaning: 'is-a',
          concept: [{ code: 'A', display: 'Alpha' }]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Parameters');
    expect(param(res, 'result').valueCode).toBe('disjoint');
  });
});
