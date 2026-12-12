/**
 * Regression test: an outer grouping ValueSet that only imports child ValueSets
 * (`compose.include[].valueSet`, no direct `system` include) and declares
 * `valueset-supplement` or receives caller `useSupplement` propagates those
 * supplements down to child expanders and collects `usedSupplements` back up,
 * instead of failing with 422 VALUESET_SUPPLEMENT_MISSING.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';
const SUPP_EXT = 'http://hl7.org/fhir/StructureDefinition/valueset-supplement';

const CS_A = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/grp-base-a',
  version: '1.0',
  status: 'active',
  language: 'en',
  content: 'complete',
  concept: [{ code: 'A1', display: 'Alpha' }]
};

const CS_B = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/grp-base-b',
  version: '1.0',
  status: 'active',
  language: 'en',
  content: 'complete',
  concept: [{ code: 'B1', display: 'Beta' }]
};

const SUPP_A = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/grp-supp-a',
  version: '1.0',
  status: 'active',
  language: 'fr',
  content: 'supplement',
  supplements: CS_A.url,
  concept: [{ code: 'A1', display: 'Alpha FR' }]
};

const SUPP_B = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/grp-supp-b',
  version: '1.0',
  status: 'active',
  language: 'fr',
  content: 'supplement',
  supplements: CS_B.url,
  concept: [{ code: 'B1', display: 'Beta FR' }]
};

const CHILD_A = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/grp-child-a',
  status: 'active',
  compose: { include: [{ system: CS_A.url, version: '1.0' }] }
};

const CHILD_B = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/grp-child-b',
  status: 'active',
  compose: { include: [{ system: CS_B.url, version: '1.0' }] }
};

describe('$expand propagates supplements across imported child ValueSets', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const expand = (parameter) => request(app)
    .post(`${R5}/ValueSet/$expand`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/fhir+json')
    .send({ resourceType: 'Parameters', parameter });

  const usedSupplements = (res) => (res.body.expansion?.parameter || [])
    .filter(p => p.name === 'used-supplement')
    .map(p => p.valueUri);

  test('outer grouping ValueSet with valueset-supplement expands child with supplement display', async () => {
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-outer-ext',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: SUPP_A.url }],
      compose: { include: [{ valueSet: [CHILD_A.url] }] }
    };

    const res = await expand([
      { name: 'valueSet', resource: outer },
      { name: 'displayLanguage', valueCode: 'fr' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: SUPP_A },
      { name: 'tx-resource', resource: CHILD_A }
    ]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toEqual([
      expect.objectContaining({ system: CS_A.url, code: 'A1', display: 'Alpha FR' })
    ]);
    expect(usedSupplements(res)).toContain(`${SUPP_A.url}|1.0`);
  });

  test('outer grouping ValueSet with caller useSupplement expands child with supplement display', async () => {
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-outer-param',
      status: 'active',
      compose: { include: [{ valueSet: [CHILD_A.url] }] }
    };

    const res = await expand([
      { name: 'valueSet', resource: outer },
      { name: 'useSupplement', valueCanonical: SUPP_A.url },
      { name: 'displayLanguage', valueCode: 'fr' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: SUPP_A },
      { name: 'tx-resource', resource: CHILD_A }
    ]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toEqual([
      expect.objectContaining({ system: CS_A.url, code: 'A1', display: 'Alpha FR' })
    ]);
    expect(usedSupplements(res)).toContain(`${SUPP_A.url}|1.0`);
  });

  test('outer supplement for second child does not fail on first sibling child', async () => {
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-outer-two',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: SUPP_B.url }],
      compose: {
        include: [
          { valueSet: [CHILD_A.url] },
          { valueSet: [CHILD_B.url] }
        ]
      }
    };

    const res = await expand([
      { name: 'valueSet', resource: outer },
      { name: 'displayLanguage', valueCode: 'fr' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: CS_B },
      { name: 'tx-resource', resource: SUPP_B },
      { name: 'tx-resource', resource: CHILD_A },
      { name: 'tx-resource', resource: CHILD_B }
    ]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains.map(c => `${c.code}:${c.display}`)).toEqual(['A1:Alpha', 'B1:Beta FR']);
    expect(usedSupplements(res)).toContain(`${SUPP_B.url}|1.0`);
  });

  test('outer supplement propagates across 3-level grouping ValueSet tree', async () => {
    const mid = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-mid',
      status: 'active',
      compose: { include: [{ valueSet: [CHILD_A.url] }] }
    };
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-grand-outer',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: SUPP_A.url }],
      compose: { include: [{ valueSet: [mid.url] }] }
    };

    const res = await expand([
      { name: 'valueSet', resource: outer },
      { name: 'displayLanguage', valueCode: 'fr' },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: SUPP_A },
      { name: 'tx-resource', resource: CHILD_A },
      { name: 'tx-resource', resource: mid }
    ]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toEqual([
      expect.objectContaining({ code: 'A1', display: 'Alpha FR' })
    ]);
  });

  test('outer grouping ValueSet still returns 422 VALUESET_SUPPLEMENT_MISSING for unknown supplement', async () => {
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-outer-missing',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: 'http://example.org/cs/nonexistent-supp' }],
      compose: { include: [{ valueSet: [CHILD_A.url] }] }
    };

    const res = await expand([
      { name: 'valueSet', resource: outer },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: CHILD_A }
    ]);
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(JSON.stringify(res.body)).toContain('VALUESET_SUPPLEMENT_MISSING');
  });

  test('imported child with its own missing valueset-supplement still returns 422 VALUESET_SUPPLEMENT_MISSING', async () => {
    const childMissing = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-child-missing',
      status: 'active',
      extension: [{ url: SUPP_EXT, valueCanonical: 'http://example.org/cs/nonexistent-child-supp' }],
      compose: { include: [{ system: CS_A.url, version: '1.0' }] }
    };
    const outer = {
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/grp-outer-child-missing',
      status: 'active',
      compose: { include: [{ valueSet: [childMissing.url] }] }
    };

    const res = await expand([
      { name: 'valueSet', resource: outer },
      { name: 'tx-resource', resource: CS_A },
      { name: 'tx-resource', resource: childMissing }
    ]);
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(JSON.stringify(res.body)).toContain('VALUESET_SUPPLEMENT_MISSING');
  });
});
