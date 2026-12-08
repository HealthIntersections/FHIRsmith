/**
 * Regression test for ISS-11: $lookup omits empty description for displayless parent/child concepts.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-11: $lookup omits empty description for displayless parent/child concepts', () => {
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

  test('parent property omits description when parent has no display', async () => {
    const csNoDisp = {
      resourceType: 'CodeSystem',
      url: 'http://example.org/cs-nodisp-iss11',
      version: '1.0',
      status: 'active',
      content: 'complete',
      hierarchyMeaning: 'is-a',
      concept: [{ code: 'P', concept: [{ code: 'C', display: 'Child Only' }] }]
    };
    const res = await post('CodeSystem/$lookup', [
      { name: 'system', valueUri: csNoDisp.url },
      { name: 'code', valueCode: 'C' },
      { name: 'tx-resource', resource: csNoDisp }
    ]);
    expect(res.status).toBe(200);
    const props = (res.body.parameter || []).filter(p => p.name === 'property');
    const parentProp = props.find(p => p.part.some(x => x.name === 'code' && x.valueCode === 'parent'));
    expect(parentProp).toBeDefined();
    expect(parentProp.part.find(x => x.name === 'description')).toBeUndefined();
  });

  test('child property omits description when child has no display', async () => {
    const csNoChildDisp = {
      resourceType: 'CodeSystem',
      url: 'http://example.org/cs-nochilddisp-iss11',
      version: '1.0',
      status: 'active',
      content: 'complete',
      hierarchyMeaning: 'is-a',
      concept: [{ code: 'P', display: 'Parent Only', concept: [{ code: 'C' }] }]
    };
    const res = await post('CodeSystem/$lookup', [
      { name: 'system', valueUri: csNoChildDisp.url },
      { name: 'code', valueCode: 'P' },
      { name: 'tx-resource', resource: csNoChildDisp }
    ]);
    expect(res.status).toBe(200);
    const props = (res.body.parameter || []).filter(p => p.name === 'property');
    const childProp = props.find(p => p.part.some(x => x.name === 'code' && x.valueCode === 'child'));
    expect(childProp).toBeDefined();
    expect(childProp.part.find(x => x.name === 'description')).toBeUndefined();
  });
});
