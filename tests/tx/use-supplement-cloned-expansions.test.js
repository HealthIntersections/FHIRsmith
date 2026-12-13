/**
 * The expansions an operation makes for itself from the request's parameters (the value set a
 * ConceptMap element names, in $translate; the two value sets of $compare) don't carry the
 * request's useSupplement. A supplement to another code system isn't used in them, and would
 * fail the expansion as a supplement it couldn't find (VALUESET_SUPPLEMENT_MISSING).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

const CS_SRC = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/clone-src',
  version: '1.0',
  status: 'active',
  content: 'complete',
  concept: [{ code: 'S1', display: 'Source one' }]
};

const SUPP_SRC = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/clone-src-supp',
  version: '1.0',
  status: 'active',
  language: 'fr',
  content: 'supplement',
  supplements: CS_SRC.url,
  concept: [{ code: 'S1', display: 'Source un' }]
};

const CS_TGT = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/clone-tgt',
  version: '1.0',
  status: 'active',
  content: 'complete',
  concept: [{ code: 'T1', display: 'Target one' }, { code: 'T2', display: 'Target two' }]
};

const VS_TGT = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/clone-tgt',
  status: 'active',
  compose: { include: [{ system: CS_TGT.url }] }
};

const CM = {
  resourceType: 'ConceptMap',
  url: 'http://example.org/cm/clone',
  status: 'active',
  group: [{
    source: CS_SRC.url,
    target: CS_TGT.url,
    element: [{ code: 'S1', target: [{ valueSet: VS_TGT.url, relationship: 'equivalent' }] }]
  }]
};

describe('expansions made from the request\'s parameters leave out its useSupplement', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const post = (op, parameter) => request(app)
    .post(`${R5}/${op}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/fhir+json')
    .send({ resourceType: 'Parameters', parameter });

  test('$translate: a target value set on another code system expands', async () => {
    const res = await post('ConceptMap/$translate', [
      { name: 'url', valueUri: CM.url },
      { name: 'sourceCode', valueCode: 'S1' },
      { name: 'system', valueUri: CS_SRC.url },
      { name: 'useSupplement', valueCanonical: SUPP_SRC.url },
      { name: 'tx-resource', resource: CS_SRC },
      { name: 'tx-resource', resource: SUPP_SRC },
      { name: 'tx-resource', resource: CS_TGT },
      { name: 'tx-resource', resource: VS_TGT },
      { name: 'tx-resource', resource: CM }
    ]);
    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Parameters');
    const matched = (res.body.parameter || []).filter(p => p.name === 'match')
      .map(p => p.part.find(pp => pp.name === 'concept').valueCoding.code).sort();
    expect(matched).toEqual(['T1', 'T2']);
  });

  test('$compare: value sets on another code system are compared, not failed', async () => {
    const res = await post('ValueSet/$compare', [
      { name: 'thisValueSet', resource: { resourceType: 'ValueSet', url: 'http://example.org/vs/clone-this', status: 'active',
        compose: { include: [{ system: CS_TGT.url, filter: [{ property: 'concept', op: 'is-a', value: 'T1' }] }] } } },
      { name: 'otherValueSet', resource: { resourceType: 'ValueSet', url: 'http://example.org/vs/clone-other', status: 'active',
        compose: { include: [{ system: CS_TGT.url, concept: [{ code: 'T1' }] }] } } },
      { name: 'useSupplement', valueCanonical: SUPP_SRC.url },
      { name: 'tx-resource', resource: CS_SRC },
      { name: 'tx-resource', resource: SUPP_SRC },
      { name: 'tx-resource', resource: CS_TGT }
    ]);
    expect(res.status).toBe(200);
    const result = (res.body.parameter || []).find(p => p.name === 'result');
    const reason = (res.body.parameter || []).find(p => p.name === 'message');
    expect(reason ? reason.valueString : '').not.toMatch(/supplement/i);
    expect(result.valueCode).not.toBe('indeterminate');
  });
});
