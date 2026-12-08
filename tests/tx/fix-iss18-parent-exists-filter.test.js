/**
 * Regression test for ISS-18: FhirCodeSystemProvider structural parent exists filter.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('ISS-18: cs-cs.js structural parent exists filter', () => {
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

  const makeCs = (url, declareParent) => ({
    resourceType: 'CodeSystem',
    url,
    version: '1.0',
    status: 'active',
    content: 'complete',
    hierarchyMeaning: 'is-a',
    ...(declareParent ? { property: [{ code: 'parent', uri: 'http://hl7.org/fhir/concept-properties#parent', type: 'code' }] } : {}),
    concept: [{ code: 'R', display: 'Root', concept: [{ code: 'C1', display: 'Child 1' }] }]
  });

  test.each([
    ['with declared standard parent property', 'http://example.org/cs-hier-iss18a', true],
    ['without declared parent property', 'http://example.org/cs-hier-iss18b', false]
  ])('%s: parent exists=true returns C1 and exists=false returns R', async (_label, url, declareParent) => {
    const cs = makeCs(url, declareParent);
    const resTrue = await post('ValueSet/$expand', [
      { name: 'valueSet', resource: { resourceType: 'ValueSet', url: url + '/vs-t', status: 'active', compose: { include: [{ system: url, filter: [{ property: 'parent', op: 'exists', value: 'true' }] }] } } },
      { name: 'tx-resource', resource: cs }
    ]);
    expect(resTrue.status).toBe(200);
    expect(resTrue.body.expansion.contains.map(c => c.code)).toEqual(['C1']);

    const resFalse = await post('ValueSet/$expand', [
      { name: 'valueSet', resource: { resourceType: 'ValueSet', url: url + '/vs-f', status: 'active', compose: { include: [{ system: url, filter: [{ property: 'parent', op: 'exists', value: 'false' }] }] } } },
      { name: 'tx-resource', resource: cs }
    ]);
    expect(resFalse.status).toBe(200);
    expect(resFalse.body.expansion.contains.map(c => c.code)).toEqual(['R']);
  });

  test('declared built-in status/inactive/deprecated properties retain known-property semantics', async () => {
    const url = 'http://example.org/cs-known-props-iss18';
    const cs = {
      resourceType: 'CodeSystem',
      url,
      version: '1.0',
      status: 'active',
      content: 'complete',
      property: [
        { code: 'status', uri: 'http://hl7.org/fhir/concept-properties#status', type: 'code' },
        { code: 'inactive', uri: 'http://hl7.org/fhir/concept-properties#inactive', type: 'boolean' },
        { code: 'deprecated', uri: 'http://hl7.org/fhir/concept-properties#deprecated', type: 'boolean' }
      ],
      concept: [
        { code: 'A', display: 'Active (no explicit property)' },
        { code: 'D', display: 'Deprecated via status', property: [{ code: 'status', valueCode: 'deprecated' }] }
      ]
    };
    const res = await post('ValueSet/$expand', [
      { name: 'valueSet', resource: { resourceType: 'ValueSet', url: url + '/vs-dep', status: 'active', compose: { include: [{ system: url, filter: [{ property: 'deprecated', op: 'in', value: 'true' }] }] } } },
      { name: 'tx-resource', resource: cs }
    ]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains.map(c => c.code)).toEqual(['D']);
  });
});
