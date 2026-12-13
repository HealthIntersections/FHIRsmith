/**
 * Regression test: conflicting property URIs between a base CodeSystem and a
 * supplement under `$expand` (`property=*`) return a typed 422 invalid
 * OperationOutcome Issue instead of crashing with an uncaught HTTP 500.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

const BASE_CS = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/prop-conflict-base',
  version: '1.0',
  status: 'active',
  content: 'complete',
  property: [{ code: 'category', uri: 'urn:example:a', type: 'string' }],
  concept: [{
    code: 'A1',
    display: 'Alpha',
    property: [{ code: 'category', valueString: 'base-val' }]
  }]
};

const VS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/prop-conflict',
  status: 'active',
  compose: { include: [{ system: BASE_CS.url, version: '1.0' }] }
};

function supplementWithUri(uri) {
  return {
    resourceType: 'CodeSystem',
    url: 'http://example.org/cs/prop-conflict-supp',
    version: '1.0',
    status: 'active',
    content: 'supplement',
    supplements: BASE_CS.url,
    property: [{ code: 'category', uri, type: 'string' }],
    concept: [{
      code: 'A1',
      property: [{ code: 'category', valueString: 'supp-val' }]
    }]
  };
}

describe('$expand returns 422 invalid on conflicting base+supplement property URIs', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const expand = (supp) => request(app)
    .post(`${R5}/ValueSet/$expand`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/fhir+json')
    .send({
      resourceType: 'Parameters',
      parameter: [
        { name: 'valueSet', resource: VS },
        { name: 'property', valueCode: '*' },
        { name: 'useSupplement', valueCanonical: supp.url },
        { name: 'tx-resource', resource: BASE_CS },
        { name: 'tx-resource', resource: supp }
      ]
    });

  test('conflicting property URI returns 422 invalid OperationOutcome instead of 500', async () => {
    const res = await expand(supplementWithUri('urn:example:b'));
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    const issue = res.body.issue[0];
    expect(issue.severity).toBe('error');
    expect(issue.code).toBe('invalid');
    expect(issue.details.text).toBe("The property 'category' can't be included in the expansion: it has the URI 'urn:example:a' in one source and 'urn:example:b' in another");
    expect(issue.extension).toEqual([{
      url: 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id',
      valueString: 'VS_EXP_PROPERTY_URI_MISMATCH'
    }]);
    expect(issue.details.coding).toEqual([{
      system: 'http://hl7.org/fhir/tools/CodeSystem/tx-issue-type',
      code: 'invalid-data'
    }]);
  });

  test('matching property URI succeeds with 200', async () => {
    const res = await expand(supplementWithUri('urn:example:a'));
    expect(res.status).toBe(200);
    expect(res.body.expansion.property).toEqual([{ code: 'category', uri: 'urn:example:a' }]);
    expect(res.body.expansion.contains[0].code).toBe('A1');
  });
});
