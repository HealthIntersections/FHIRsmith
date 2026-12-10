/**
 * $validate-code on a grouping ValueSet whose compose.include imports multiple child ValueSets,
 * where an earlier child ValueSet cannot be evaluated (unknown CodeSystem or version -> null)
 * and a later child ValueSet does not match the coding (-> false).
 *
 * compose.include is a union, so an indeterminate (null) child must not be overwritten by a
 * subsequent non-matching (false) child regardless of include order: the response must report
 * x-caused-by-unknown-system (not x-unknown-system) without a spurious "not in value set" error.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const SYS_A = 'http://example.org/fhir/CodeSystem/grouping-vs-a';
const SYS_B = 'http://example.org/fhir/CodeSystem/grouping-vs-b';
const VS_A_MISSING_VER = 'http://example.org/fhir/ValueSet/grouping-child-missing-ver';
const VS_B_OTHER = 'http://example.org/fhir/ValueSet/grouping-child-other';
const VS_GROUP = 'http://example.org/fhir/ValueSet/grouping-parent';

const CS_A_V1 = {
  resourceType: 'CodeSystem', url: SYS_A, version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'a1', display: 'A1' }]
};
const CS_B = {
  resourceType: 'CodeSystem', url: SYS_B, version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'b1', display: 'B1' }]
};
const CHILD_MISSING_VER = {
  resourceType: 'ValueSet', url: VS_A_MISSING_VER, version: '1.0.0', status: 'active',
  compose: { include: [{ system: SYS_A, version: '2.0.0' }] }
};
const CHILD_OTHER = {
  resourceType: 'ValueSet', url: VS_B_OTHER, version: '1.0.0', status: 'active',
  compose: { include: [{ system: SYS_B, version: '1.0.0' }] }
};

describe('$validate-code: grouping ValueSet preserves indeterminate (null) include across subsequent non-matching includes', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const validate = (includes, param = { name: 'coding', valueCoding: { system: SYS_A, code: 'a1' } }) => request(app)
    .post('/tx/r5/ValueSet/$validate-code')
    .set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet', url: VS_GROUP, version: '1.0.0', status: 'active',
          compose: { include: includes.map(u => ({ valueSet: [u] })) }
        }
      },
      param,
      { name: 'tx-resource', resource: CS_A_V1 },
      { name: 'tx-resource', resource: CS_B },
      { name: 'tx-resource', resource: CHILD_MISSING_VER },
      { name: 'tx-resource', resource: CHILD_OTHER }
    ] });

  const paramsByName = (body, name) => (body.parameter || []).filter(p => p.name === name);
  const messageIds = (body) => {
    const oo = (paramsByName(body, 'issues')[0] || {}).resource || { issue: [] };
    return oo.issue.map(i => {
      const ext = (i.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
      return ext ? ext.valueString : null;
    });
  };

  test('Coding: unknown-version child before non-matching child matches the reverse order', async () => {
    const first = await validate([VS_A_MISSING_VER, VS_B_OTHER]);
    const second = await validate([VS_B_OTHER, VS_A_MISSING_VER]);

    for (const res of [first, second]) {
      expect(res.status).toBe(200);
      expect(paramsByName(res.body, 'result')[0].valueBoolean).toBe(false);
      expect(paramsByName(res.body, 'x-caused-by-unknown-system').map(p => p.valueCanonical)).toEqual([`${SYS_A}|2.0.0`]);
      expect(paramsByName(res.body, 'x-unknown-system')).toEqual([]);
      expect(messageIds(res.body)).toContain('UNKNOWN_CODESYSTEM_VERSION');
      expect(messageIds(res.body)).not.toContain('None_of_the_provided_codes_are_in_the_value_set_one');
    }
  });

  test('CodeableConcept: unknown-version child before non-matching child reports x-caused-by-unknown-system without TX_GENERAL_CC_ERROR_MESSAGE', async () => {
    const cc = { name: 'codeableConcept', valueCodeableConcept: { coding: [{ system: SYS_A, code: 'a1' }] } };
    const first = await validate([VS_A_MISSING_VER, VS_B_OTHER], cc);
    const second = await validate([VS_B_OTHER, VS_A_MISSING_VER], cc);

    for (const res of [first, second]) {
      expect(res.status).toBe(200);
      expect(paramsByName(res.body, 'result')[0].valueBoolean).toBe(false);
      expect(paramsByName(res.body, 'x-caused-by-unknown-system').map(p => p.valueCanonical)).toEqual([`${SYS_A}|2.0.0`]);
      expect(paramsByName(res.body, 'x-unknown-system')).toEqual([]);
      expect(messageIds(res.body)).toContain('UNKNOWN_CODESYSTEM_VERSION');
      expect(messageIds(res.body)).not.toContain('TX_GENERAL_CC_ERROR_MESSAGE');
    }
  });
});

describe('$validate-code: an include of an unknown code system version doesn\'t end the union', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  // includes all of SYS_A 2.0.0 (which there isn't) and all of SYS_A, in the order given
  const validate = (unknownFirst, code) => {
    const includes = [{ system: SYS_A, version: '2.0.0' }, { system: SYS_A }];
    return request(app)
      .post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        {
          name: 'valueSet',
          resource: {
            resourceType: 'ValueSet', url: VS_GROUP, version: '1.0.0', status: 'active',
            compose: { include: unknownFirst ? includes : [...includes].reverse() }
          }
        },
        { name: 'coding', valueCoding: { system: SYS_A, code } },
        { name: 'tx-resource', resource: CS_A_V1 }
      ] });
  };
  const paramsByName = (body, name) => (body.parameter || []).filter(p => p.name === name);

  test.each([true, false])('a code in the known version is in the value set (unknown version first: %s)', async (unknownFirst) => {
    const res = await validate(unknownFirst, 'a1');
    expect(res.status).toBe(200);
    expect(paramsByName(res.body, 'result')[0].valueBoolean).toBe(true);
    expect(paramsByName(res.body, 'issues')).toEqual([]);
    expect(paramsByName(res.body, 'x-caused-by-unknown-system')).toEqual([]);
  });

  test.each([true, false])('a code that isn\'t there: false, caused by the unknown version (unknown version first: %s)', async (unknownFirst) => {
    const res = await validate(unknownFirst, 'a9');
    expect(res.status).toBe(200);
    expect(paramsByName(res.body, 'result')[0].valueBoolean).toBe(false);
    expect(paramsByName(res.body, 'x-caused-by-unknown-system').map(p => p.valueCanonical)).toEqual([`${SYS_A}|2.0.0`]);
  });
});
