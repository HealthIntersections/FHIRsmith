/**
 * Regression test for ISS-10:
 * - Outbound R5 $translate strips legacy R4 'equivalence' and keeps 'relationship' (no incoming strip in parametersToR5).
 * - Outbound R5 ConceptMap read (and search Bundle) strips internal R4 target.equivalence kept alongside relationship.
 * - An R4-shaped ConceptMap (missing target.relationship) sent directly to /r5 reports a 400 error instead of silently mapping.
 */

const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { ConceptMap } = require('../../tx/library/conceptmap');
const { parametersToR5, parametersFromR5 } = require('../../tx/xversion/xv-parameters');
const { conceptMapToR5, conceptMapFromR5 } = require('../../tx/xversion/xv-conceptmap');
const { bundleFromR5 } = require('../../tx/xversion/xv-bundle');

const R5 = '/tx/r5';

describe('ISS-10: R5 equivalence stripping and missing-relationship error', () => {
  let app;
  let storedR4Cm;
  let mockCmProvider;

  const r4RawCm = () => ({
    resourceType: 'ConceptMap',
    id: 'iss10-r4-cm',
    url: 'http://example.org/cm-r4-stored-iss10',
    version: '1.0',
    status: 'active',
    group: [{
      source: 'http://example.org/src',
      target: 'http://example.org/tgt',
      element: [{
        code: 'S1',
        target: [{ code: 'T1', equivalence: 'wider' }]
      }]
    }]
  });

  beforeAll(async () => {
    app = await getTestApp();
    storedR4Cm = new ConceptMap(r4RawCm(), '4.0.1');
    mockCmProvider = {
      fetchConceptMapById: async (id) => (id === 'iss10-r4-cm' ? storedR4Cm : null),
      fetchConceptMap: async (url) => (url === storedR4Cm.url ? storedR4Cm : null),
      findConceptMapForTranslation: async () => [storedR4Cm],
      searchConceptMaps: async () => [storedR4Cm]
    };
    getTxModule().endpoints[0].provider.conceptMapProviders.unshift(mockCmProvider);
  }, 240000);

  afterAll(async () => {
    const txModule = getTxModule();
    if (txModule && txModule.endpoints[0]) {
      const list = txModule.endpoints[0].provider.conceptMapProviders;
      const idx = list.indexOf(mockCmProvider);
      if (idx >= 0) list.splice(idx, 1);
    }
    await shutdownTestApp();
  });

  const post = (op, parameter) =>
    request(app).post(`${R5}/${op}`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ resourceType: 'Parameters', parameter });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  test('parametersToR5 does not strip incoming R5 equivalence; parametersFromR5 strips outbound R5 equivalence', () => {
    const p = {
      resourceType: 'Parameters',
      parameter: [{
        name: 'match',
        part: [
          { name: 'relationship', valueCode: 'source-is-narrower-than-target' },
          { name: 'equivalence', valueCode: 'wider' }
        ]
      }]
    };
    const incoming = parametersToR5(p, '5.0');
    expect(incoming).toBe(p);
    expect(incoming.parameter[0].part.find(pp => pp.name === 'equivalence')).toBeDefined();

    const outbound = parametersFromR5(p, '5.0');
    expect(outbound).not.toBe(p);
    expect(outbound.parameter[0].part.find(pp => pp.name === 'relationship')).toEqual({
      name: 'relationship',
      valueCode: 'source-is-narrower-than-target'
    });
    expect(outbound.parameter[0].part.find(pp => pp.name === 'equivalence')).toBeUndefined();
    // Copy-on-write: original untouched
    expect(p.parameter[0].part.find(pp => pp.name === 'equivalence')).toBeDefined();
  });

  test('conceptMapFromR5 and bundleFromR5 strip internal target.equivalence on R5 without mutating stored R4 map', () => {
    const internal = conceptMapToR5(r4RawCm(), '4.0.1');
    expect(internal.group[0].element[0].target[0].equivalence).toBe('wider');
    expect(internal.group[0].element[0].target[0].relationship).toBe('source-is-narrower-than-target');

    const r5Cm = conceptMapFromR5(internal, '5.0');
    expect(r5Cm.group[0].element[0].target[0].relationship).toBe('source-is-narrower-than-target');
    expect(r5Cm.group[0].element[0].target[0].equivalence).toBeUndefined();
    // Stored internal copy retains equivalence for R4 clients
    expect(internal.group[0].element[0].target[0].equivalence).toBe('wider');

    const bundle = { resourceType: 'Bundle', type: 'searchset', entry: [{ resource: internal }] };
    const r5Bundle = bundleFromR5(bundle, '5.0');
    expect(r5Bundle.entry[0].resource.group[0].element[0].target[0].equivalence).toBeUndefined();
    expect(r5Bundle.entry[0].resource.group[0].element[0].target[0].relationship).toBe('source-is-narrower-than-target');
  });

  test('GET /r5/ConceptMap/:id strips target.equivalence from stored R4 ConceptMap', async () => {
    const res = await request(app)
      .get(`${R5}/ConceptMap/iss10-r4-cm`)
      .set('Accept', 'application/fhir+json');
    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('ConceptMap');
    const target = res.body.group[0].element[0].target[0];
    expect(target.relationship).toBe('source-is-narrower-than-target');
    expect(target.equivalence).toBeUndefined();
    // Stored ConceptMap still retains equivalence for R4
    expect(storedR4Cm.jsonObj.group[0].element[0].target[0].equivalence).toBe('wider');
  });

  test('outbound R5 $translate (forward and reverse) on stored R4 ConceptMap emits relationship only', async () => {
    const fwd = await post('ConceptMap/$translate', [
      { name: 'url', valueUri: storedR4Cm.url },
      { name: 'system', valueUri: 'http://example.org/src' },
      { name: 'code', valueCode: 'S1' }
    ]);
    expect(fwd.status).toBe(200);
    const fwdMatch = param(fwd, 'match');
    expect(fwdMatch).toBeDefined();
    expect(fwdMatch.part.find(p => p.name === 'relationship')).toEqual({
      name: 'relationship',
      valueCode: 'source-is-narrower-than-target'
    });
    expect(fwdMatch.part.find(p => p.name === 'equivalence')).toBeUndefined();

    const rev = await post('ConceptMap/$translate', [
      { name: 'url', valueUri: storedR4Cm.url },
      { name: 'targetCoding', valueCoding: { system: 'http://example.org/tgt', code: 'T1' } }
    ]);
    expect(rev.status).toBe(200);
    const revMatch = param(rev, 'match');
    expect(revMatch).toBeDefined();
    expect(revMatch.part.find(p => p.name === 'relationship')).toEqual({
      name: 'relationship',
      valueCode: 'source-is-narrower-than-target'
    });
    expect(revMatch.part.find(p => p.name === 'equivalence')).toBeUndefined();
  });

  test.each([
    ['R4-shaped (equivalence, no relationship)', 'cm-r4-inline-iss10', { code: 'T1', equivalence: 'wider' }],
    ['neither equivalence nor relationship', 'cm-no-rel-inline-iss10', { code: 'T1' }]
  ])('ConceptMap target with %s sent to /r5 $translate returns 400 error', async (_label, id, target) => {
    const r4ShapedOnR5 = {
      resourceType: 'ConceptMap',
      url: 'http://example.org/' + id,
      version: '1.0',
      status: 'active',
      group: [{
        source: 'http://example.org/src',
        target: 'http://example.org/tgt',
        element: [{
          code: 'S1',
          target: [target]
        }]
      }]
    };

    const fwd = await post('ConceptMap/$translate', [
      { name: 'url', valueUri: r4ShapedOnR5.url },
      { name: 'system', valueUri: 'http://example.org/src' },
      { name: 'code', valueCode: 'S1' },
      { name: 'tx-resource', resource: r4ShapedOnR5 }
    ]);
    expect(fwd.status).toBe(400);
    expect(fwd.body.resourceType).toBe('OperationOutcome');
    expect(fwd.body.issue[0].code).toBe('invalid');
    expect(fwd.body.issue[0].details.text).toContain('relationship');

    const rev = await post('ConceptMap/$translate', [
      { name: 'url', valueUri: r4ShapedOnR5.url },
      { name: 'targetCoding', valueCoding: { system: 'http://example.org/tgt', code: 'T1' } },
      { name: 'tx-resource', resource: r4ShapedOnR5 }
    ]);
    expect(rev.status).toBe(400);
    expect(rev.body.resourceType).toBe('OperationOutcome');
    expect(rev.body.issue[0].code).toBe('invalid');
    expect(rev.body.issue[0].details.text).toContain('relationship');
  });
});
