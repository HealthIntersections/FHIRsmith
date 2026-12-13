/**
 * A resource with implicit rules the server doesn't understand can't be used: the rules may change
 * what anything in it means. A value set, code system, supplement or concept map with them is
 * refused with a 422, and a request whose Parameters has them with a 400. (The one set of implicit
 * rules the server does understand, for content converted between FHIR versions, isn't tested here)
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const RULES = 'http://example.org/fhir/implicit-rules/unknown';
const CS_URL = 'http://example.org/fhir/CodeSystem/ir';
const SUPP_URL = 'http://example.org/fhir/CodeSystem/ir-supplement';
const CM_URL = 'http://example.org/fhir/ConceptMap/ir';

const withRules = (resource, rules) => (rules ? { ...resource, implicitRules: RULES } : resource);
const cs = (rules) => withRules({ resourceType: 'CodeSystem', url: CS_URL, version: '1', status: 'active', content: 'complete',
  hierarchyMeaning: 'is-a', concept: [{ code: 'code1', display: 'one', concept: [{ code: 'code2', display: 'two' }] }] }, rules);
const supplement = (rules) => withRules({ resourceType: 'CodeSystem', url: SUPP_URL, version: '1', status: 'active', content: 'supplement',
  supplements: CS_URL, concept: [{ code: 'code1', designation: [{ language: 'fr', value: 'un' }] }] }, rules);
const vs = (rules) => withRules({ resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/ir', version: '1', status: 'active',
  compose: { include: [{ system: CS_URL }] } }, rules);
const cm = (rules) => withRules({ resourceType: 'ConceptMap', url: CM_URL, version: '1', status: 'active',
  group: [{ source: CS_URL, target: CS_URL, element: [{ code: 'code2', target: [{ code: 'code1', equivalence: 'equivalent' }] }] }] }, rules);

// [name, url, parameters (with or without the implicit rules), status, message id, expression]
const CASES = [
  ['a value set: $expand', '/ValueSet/$expand',
    (r) => [{ name: 'valueSet', resource: vs(r) }, { name: 'tx-resource', resource: cs(false) }],
    422, 'VALUESET_IMPLICIT_RULES_UNKNOWN', 'ValueSet.implicitRules'],
  ['a value set: $validate-code', '/ValueSet/$validate-code',
    (r) => [{ name: 'valueSet', resource: vs(r) }, { name: 'tx-resource', resource: cs(false) },
      { name: 'system', valueUri: CS_URL }, { name: 'code', valueCode: 'code1' }],
    422, 'VALUESET_IMPLICIT_RULES_UNKNOWN', 'ValueSet.implicitRules'],
  ['a code system: $lookup', '/CodeSystem/$lookup',
    (r) => [{ name: 'system', valueUri: CS_URL }, { name: 'code', valueCode: 'code1' }, { name: 'tx-resource', resource: cs(r) }],
    422, 'CODESYSTEM_IMPLICIT_RULES_UNKNOWN', 'CodeSystem.implicitRules'],
  ['the code system a value set includes: $expand', '/ValueSet/$expand',
    (r) => [{ name: 'valueSet', resource: vs(false) }, { name: 'tx-resource', resource: cs(r) }],
    422, 'CODESYSTEM_IMPLICIT_RULES_UNKNOWN', 'CodeSystem.implicitRules'],
  ['a supplement: $lookup', '/CodeSystem/$lookup',
    (r) => [{ name: 'system', valueUri: CS_URL }, { name: 'code', valueCode: 'code1' }, { name: 'useSupplement', valueCanonical: SUPP_URL },
      { name: 'tx-resource', resource: supplement(r) }, { name: 'tx-resource', resource: cs(false) }],
    422, 'CODESYSTEM_IMPLICIT_RULES_UNKNOWN', 'CodeSystem.implicitRules'],
  ['a concept map: $translate', '/ConceptMap/$translate',
    (r) => [{ name: 'url', valueUri: CM_URL }, { name: 'system', valueUri: CS_URL }, { name: 'code', valueCode: 'code2' },
      { name: 'tx-resource', resource: cm(r) }, { name: 'tx-resource', resource: cs(false) }],
    422, 'CONCEPTMAP_IMPLICIT_RULES_UNKNOWN', 'ConceptMap.implicitRules']
];

describe('implicit rules the server doesn\'t understand', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-snomed.yaml'),
      endpoints: [{ path: '/tx/r4', fhirVersion: '4.0', context: null }, { path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  }, 60000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  const post = (url, body) => request(app).post('/tx/r4' + url).set('Accept', 'application/json')
    .set('Content-Type', 'application/json').send(body);

  const expectRefused = (res, status, msgId, expression) => {
    expect(res.status).toBe(status);
    const issue = res.body.issue[0];
    expect(issue.severity).toBe('error');
    expect(issue.code).toBe('business-rule');
    expect(issue.expression).toEqual([expression]);
    expect(issue.details.text).toContain(RULES);
    expect(issue.extension[0].valueString).toBe(msgId);
  };

  for (const [name, url, params, status, msgId, expression] of CASES) {
    test(`on ${name}: refused (${status})`, async () => {
      expectRefused(await post(url, { resourceType: 'Parameters', parameter: params(true) }), status, msgId, expression);
    });
    test(`on ${name}: the same request without them succeeds`, async () => {
      const res = await post(url, { resourceType: 'Parameters', parameter: params(false) });
      expect(res.status).toBe(200);
    });
  }

  test('on the request\'s Parameters: refused (400)', async () => {
    const res = await post('/CodeSystem/$lookup', { resourceType: 'Parameters', implicitRules: RULES,
      parameter: [{ name: 'system', valueUri: CS_URL }, { name: 'code', valueCode: 'code1' }, { name: 'tx-resource', resource: cs(false) }] });
    expectRefused(res, 400, 'PARAMETERS_IMPLICIT_RULES_UNKNOWN', 'Parameters.implicitRules');
  });
});
