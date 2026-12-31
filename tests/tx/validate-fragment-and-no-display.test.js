/**
 * $validate-code (tx-ecosystem suite 'membership'):
 * - a code system that is only a fragment. A list of codes decides whatever the code system has: a
 *   code that isn't listed isn't in the value set. What a filter selects depends on all of the code
 *   system: the fragment can show that the filter selects a code, not that it doesn't, so that is a
 *   warning and the result is true
 * - a display for a code that has no display and no designation: the display is none of the
 *   displays of the code, so it is wrong
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const B = 'http://hl7.org/fhir/test/';
const FRAGMENT = {
  resourceType: 'CodeSystem', url: B + 'CodeSystem/t-fragment', version: '1.0.0', status: 'active', caseSensitive: true,
  hierarchyMeaning: 'is-a', content: 'fragment',
  concept: [{ code: 'a', display: 'A', concept: [{ code: 'a1', display: 'A1' }] }, { code: 'b', display: 'B' }]
};
const NO_DISPLAY = {
  resourceType: 'CodeSystem', url: B + 'CodeSystem/t-no-display', version: '1.0.0', status: 'active', caseSensitive: true,
  content: 'complete', concept: [{ code: 'a' }, { code: 'b', display: 'B' }]
};
const vs = (id, compose) => ({ resourceType: 'ValueSet', url: B + 'ValueSet/' + id, version: '1.0.0', status: 'active', compose });
const LIST = vs('t-fragment-list', { include: [{ system: FRAGMENT.url, concept: [{ code: 'a' }] }] });
const FILTER = vs('t-fragment-filter', { include: [{ system: FRAGMENT.url, filter: [{ property: 'concept', op: 'is-a', value: 'a' }] }] });
const EXCLUDE = vs('t-fragment-exclude', { include: [{ system: FRAGMENT.url }], exclude: [{ system: FRAGMENT.url, concept: [{ code: 'b' }] }] });
const ALL_NO_DISPLAY = vs('t-no-display', { include: [{ system: NO_DISPLAY.url }] });

describe('$validate-code: fragments, and a display for a code that has none', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const validate = (valueSet, cs, coding) => request(app)
    .post('/tx/r5/ValueSet/$validate-code')
    .set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [
      { name: 'valueSet', resource: valueSet },
      { name: 'coding', valueCoding: coding },
      { name: 'tx-resource', resource: cs }
    ] });
  const param = (body, name) => (body.parameter || []).find(p => p.name === name);
  const issues = (body) => ((param(body, 'issues') || {}).resource || { issue: [] }).issue.map(i => {
    const ext = (i.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
    return { id: ext ? ext.valueString : null, severity: i.severity, type: i.details.coding[0].code };
  });

  test('fragment, list: a code the fragment has that is not listed is not in the value set', async () => {
    const res = await validate(LIST, FRAGMENT, { system: FRAGMENT.url, code: 'b' });
    expect(res.status).toBe(200);
    expect(param(res.body, 'result').valueBoolean).toBe(false);
    expect(issues(res.body)).toEqual([{ id: 'None_of_the_provided_codes_are_in_the_value_set_one', severity: 'error', type: 'not-in-vs' }]);
  });

  test('fragment, list: a code the fragment does not have that is not listed is not in the value set', async () => {
    const res = await validate(LIST, FRAGMENT, { system: FRAGMENT.url, code: 'z' });
    expect(param(res.body, 'result').valueBoolean).toBe(false);
    expect(issues(res.body).filter(i => i.severity === 'error')).toEqual([{ id: 'None_of_the_provided_codes_are_in_the_value_set_one', severity: 'error', type: 'not-in-vs' }]);
  });

  test('fragment, list: a listed code is in the value set', async () => {
    const res = await validate(LIST, FRAGMENT, { system: FRAGMENT.url, code: 'a' });
    expect(param(res.body, 'result').valueBoolean).toBe(true);
    expect(issues(res.body)).toEqual([]);
  });

  test('fragment, exclude by name: the excluded code is not in the value set', async () => {
    const res = await validate(EXCLUDE, FRAGMENT, { system: FRAGMENT.url, code: 'b' });
    expect(param(res.body, 'result').valueBoolean).toBe(false);
  });

  test('fragment, filter: a code the fragment puts under the filter is in the value set', async () => {
    const res = await validate(FILTER, FRAGMENT, { system: FRAGMENT.url, code: 'a1' });
    expect(param(res.body, 'result').valueBoolean).toBe(true);
    expect(issues(res.body)).toEqual([]);
  });

  test('fragment, filter: a code the fragment does not put under the filter cannot be said to be outside it', async () => {
    const res = await validate(FILTER, FRAGMENT, { system: FRAGMENT.url, code: 'b' });
    expect(param(res.body, 'result').valueBoolean).toBe(true);
    expect(issues(res.body)).toEqual([{ id: 'VALUESET_FILTER_FRAGMENT', severity: 'warning', type: 'code-comment' }]);
  });

  test('a complete code system, filter: a code that is not under the filter is not in the value set', async () => {
    const complete = { ...FRAGMENT, content: 'complete' };
    const res = await validate(FILTER, complete, { system: FRAGMENT.url, code: 'b' });
    expect(param(res.body, 'result').valueBoolean).toBe(false);
  });

  test('a display for a code with no display or designation is wrong', async () => {
    const res = await validate(ALL_NO_DISPLAY, NO_DISPLAY, { system: NO_DISPLAY.url, code: 'a', display: 'Name' });
    expect(param(res.body, 'result').valueBoolean).toBe(false);
    expect(issues(res.body)).toEqual([{ id: 'NO_KNOWN_DISPLAY_NONE', severity: 'error', type: 'invalid-display' }]);
    expect(param(res.body, 'message').valueString).toBe(`Wrong Display Name 'Name' for ${NO_DISPLAY.url}#a. There is no known display for this code, and it has no designations`);
  });

  test('no display given for a code with no display: valid', async () => {
    const res = await validate(ALL_NO_DISPLAY, NO_DISPLAY, { system: NO_DISPLAY.url, code: 'a' });
    expect(param(res.body, 'result').valueBoolean).toBe(true);
    expect(issues(res.body)).toEqual([]);
  });
});
