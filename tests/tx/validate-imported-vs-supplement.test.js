/**
 * Regression test: imported child ValueSets' `valueset-supplement` extensions
 * are honored during $validate-code (previously only the root ValueSet's
 * extensions were collected in doValidationVS, causing child supplement
 * property filters to fail with 422 FILTER_NOT_UNDERSTOOD).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';
const SUPP_EXT = 'http://hl7.org/fhir/StructureDefinition/valueset-supplement';

const CS_A = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/imp-supp-a',
  version: '1.0',
  status: 'active',
  content: 'complete',
  concept: [
    { code: 'A1', display: 'Alpha One' },
    { code: 'A2', display: 'Alpha Two' }
  ]
};

const CS_B = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/imp-supp-b',
  version: '1.0',
  status: 'active',
  content: 'complete',
  concept: [{ code: 'B1', display: 'Beta One' }]
};

const SUPP_A = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/imp-supp-a-band',
  version: '1.0',
  status: 'active',
  content: 'supplement',
  supplements: CS_A.url,
  property: [{ code: 'triageBand', type: 'code' }],
  concept: [
    { code: 'A1', property: [{ code: 'triageBand', valueCode: 'urgent' }] },
    { code: 'A2', property: [{ code: 'triageBand', valueCode: 'routine' }] }
  ]
};

const SUPP_B = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/imp-supp-b-fr',
  version: '1.0',
  status: 'active',
  language: 'fr',
  content: 'supplement',
  supplements: CS_B.url,
  concept: [{ code: 'B1', display: 'Beta Un' }]
};

const CHILD_WITH_SUPP_FILTER = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/imp-child-filtered',
  status: 'active',
  extension: [{ url: SUPP_EXT, valueCanonical: SUPP_A.url }],
  compose: {
    include: [{
      system: CS_A.url,
      filter: [{ property: 'triageBand', op: '=', value: 'urgent' }]
    }]
  }
};

describe('$validate-code honors valueset-supplement extensions on imported child ValueSets', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  const validate = (parameter) => request(app)
    .post(`${R5}/ValueSet/$validate-code`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/fhir+json')
    .send({ resourceType: 'Parameters', parameter });

  test('evaluates supplement property filter declared on imported child ValueSet', async () => {
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-outer',
      status: 'active',
      compose: { include: [{ valueSet: [CHILD_WITH_SUPP_FILTER.url] }] }
    };

    const inRes = await validate([
      { name: 'valueSet', resource: outer },
      { name: 'system', valueUri: CS_A.url },
      { name: 'code', valueCode: 'A1' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: SUPP_A },
      { name: 'tx-resource', resource: CHILD_WITH_SUPP_FILTER }
    ]);
    expect(inRes.status).toBe(200);
    expect(param(inRes, 'result').valueBoolean).toBe(true);

    const outRes = await validate([
      { name: 'valueSet', resource: outer },
      { name: 'system', valueUri: CS_A.url },
      { name: 'code', valueCode: 'A2' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: SUPP_A },
      { name: 'tx-resource', resource: CHILD_WITH_SUPP_FILTER }
    ]);
    expect(outRes.status).toBe(200);
    expect(param(outRes, 'result').valueBoolean).toBe(false);
  });

  test('honors valueset-supplement across multi-level imported ValueSet tree', async () => {
    const mid = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-mid',
      status: 'active',
      compose: { include: [{ valueSet: [CHILD_WITH_SUPP_FILTER.url] }] }
    };
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-grand-outer',
      status: 'active',
      compose: { include: [{ valueSet: [mid.url] }] }
    };

    const res = await validate([
      { name: 'valueSet', resource: outer },
      { name: 'system', valueUri: CS_A.url },
      { name: 'code', valueCode: 'A1' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: SUPP_A },
      { name: 'tx-resource', resource: CHILD_WITH_SUPP_FILTER },
      { name: 'tx-resource', resource: mid }
    ]);
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
  });

  test('outer valueset-supplement satisfied by second imported child does not fail on first child', async () => {
    const childA = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-child-a',
      status: 'active',
      compose: { include: [{ system: CS_A.url }] }
    };
    const childB = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-child-b',
      status: 'active',
      compose: { include: [{ system: CS_B.url }] }
    };
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-outer-two-children',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: SUPP_B.url }],
      compose: {
        include: [
          { valueSet: [childA.url] },
          { valueSet: [childB.url] }
        ]
      }
    };

    const res = await validate([
      { name: 'valueSet', resource: outer },
      { name: 'system', valueUri: CS_B.url },
      { name: 'code', valueCode: 'B1' },
      { name: 'display', valueString: 'Beta Un' },
      { name: 'displayLanguage', valueCode: 'fr' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: CS_B },
      { name: 'tx-resource', resource: SUPP_B },
      { name: 'tx-resource', resource: childA },
      { name: 'tx-resource', resource: childB }
    ]);
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
  });

  test('returns 422 VALUESET_SUPPLEMENT_MISSING when imported child names unknown supplement', async () => {
    const childMissing = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-child-missing-supp',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: 'http://example.org/cs/no-such-supp' }],
      compose: { include: [{ system: CS_A.url }] }
    };
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-outer-missing',
      status: 'active',
      compose: { include: [{ valueSet: [childMissing.url] }] }
    };

    const res = await validate([
      { name: 'valueSet', resource: outer },
      { name: 'system', valueUri: CS_A.url },
      { name: 'code', valueCode: 'A1' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: childMissing }
    ]);
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(JSON.stringify(res.body)).toContain('VALUESET_SUPPLEMENT_MISSING');
  });

  // a value set's supplements apply to its own includes and the value sets it imports, not to
  // the value set that imports it, or that one's other imports
  describe('scope of an imported value set\'s supplements', () => {
    const childWithSupp = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-scope-child-supp',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: SUPP_B.url }],
      compose: { include: [{ system: CS_B.url }] }
    };
    const childPlain = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/imp-scope-child-plain',
      status: 'active',
      compose: { include: [{ system: CS_B.url }] }
    };
    const validateBetaUn = (outer) => validate([
      { name: 'valueSet', resource: outer },
      { name: 'system', valueUri: CS_B.url },
      { name: 'code', valueCode: 'B1' },
      { name: 'display', valueString: 'Beta Un' },
      { name: 'displayLanguage', valueCode: 'fr' },
      { name: 'tx-resource', resource: CS_B },
      { name: 'tx-resource', resource: SUPP_B },
      { name: 'tx-resource', resource: childWithSupp },
      { name: 'tx-resource', resource: childPlain }
    ]);
    const issueIds = (res) => (param(res, 'issues')?.resource?.issue || [])
      .map(i => (i.extension || []).find(e => e.url.endsWith('operationoutcome-message-id'))?.valueString);

    test('the supplement doesn\'t apply to the parent\'s own include of the code system', async () => {
      const res = await validateBetaUn({
        resourceType: 'ValueSet',
        url: 'http://example.org/vs/imp-scope-outer-direct',
        status: 'active',
        compose: { include: [{ system: CS_B.url }, { valueSet: [childWithSupp.url] }] }
      });
      expect(res.status).toBe(200);
      expect(param(res, 'result').valueBoolean).toBe(false);
      expect(issueIds(res).some(id => id && id.startsWith('Display_Name_for__should_be_one_of__instead_of'))).toBe(true);
    });

    test('the supplement doesn\'t apply to another value set the parent imports', async () => {
      const res = await validateBetaUn({
        resourceType: 'ValueSet',
        url: 'http://example.org/vs/imp-scope-outer-sibling',
        status: 'active',
        compose: { include: [{ valueSet: [childPlain.url] }, { valueSet: [childWithSupp.url] }] }
      });
      expect(res.status).toBe(200);
      expect(param(res, 'result').valueBoolean).toBe(false);
    });

    test('the request\'s useSupplement reaches the imported value sets', async () => {
      const outer = {
        resourceType: 'ValueSet',
        url: 'http://example.org/vs/imp-scope-outer-request',
        status: 'active',
        compose: { include: [{ valueSet: [childPlain.url] }] }
      };
      const res = await validate([
        { name: 'valueSet', resource: outer },
        { name: 'system', valueUri: CS_B.url },
        { name: 'code', valueCode: 'B1' },
        { name: 'display', valueString: 'Beta Un' },
        { name: 'displayLanguage', valueCode: 'fr' },
        { name: 'useSupplement', valueCanonical: SUPP_B.url },
        { name: 'tx-resource', resource: CS_B },
        { name: 'tx-resource', resource: SUPP_B },
        { name: 'tx-resource', resource: childPlain }
      ]);
      expect(res.status).toBe(200);
      expect(param(res, 'result').valueBoolean).toBe(true);
    });
  });
});
