/**
 * Two things about what $validate-code says, where FHIRsmith and the Java core library's internal
 * terminology server have to say the same thing (the tx-ecosystem tests compare both with the same
 * expected wording):
 *
 * - a coding that has a system but no code: the message is NO_CODE_PROVIDED_VERSION (or
 *   NO_CODE_PROVIDED when there is no version to name), as core's ValueSetValidator.noCodeProvided,
 *   not wording of FHIRsmith's own
 *   (tx-ecosystem: validation-missing-cs-coding-no-code, validation-missing-vs-cc-no-code...)
 * - a value set with two includes of the same version of a code system that the server doesn't
 *   have: that the version is unknown is said once in the message parameter, as it is in the
 *   issues, not once for each include (tx-ecosystem: validation-include-unknown-twice-bad)
 *
 * And the messages for a request with nothing to validate come from Messages.properties
 * (VALIDATE_NO_CODE_CS, VALIDATE_NO_CODE_VS, Coding_has_no_code__cannot_validate), not from the code.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const SYS = 'http://example.org/fhir/CodeSystem/validate-message-wording';
const CS = {
  resourceType: 'CodeSystem', url: SYS, version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'a', display: 'A' }, { code: 'b', display: 'B' }]
};
const UNKNOWN_SYS = 'http://example.org/fhir/CodeSystem/validate-message-wording-not-known';

describe('$validate-code message wording that follows the Java core library', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const post = (type, ...parameters) => request(app)
    .post('/tx/r5/' + type + '/$validate-code')
    .set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [...parameters, { name: 'tx-resource', resource: CS }] });

  const param = (res, name) => res.body.parameter.find(p => p.name === name);
  const issues = (res) => param(res, 'issues').resource.issue;
  const messageId = (issue) => (issue.extension || [])
    .find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id')?.valueString;

  const allOf = (system) => ({ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active',
    compose: { include: [{ system }] } } });

  test('a coding with no code, for a code system the server has: NO_CODE_PROVIDED_VERSION', async () => {
    const res = await post('CodeSystem', { name: 'coding', valueCoding: { system: SYS } });
    expect(res.status).toBe(200);
    const text = `No code provided for CodeSystem '${SYS}' version '1.0.0'`;
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(param(res, 'message').valueString).toBe(text);
    const found = issues(res).filter(i => i.details.text === text);
    expect(found).toHaveLength(1);
    expect(found[0].severity).toBe('warning');
    expect(found[0].code).toBe('invalid');
    expect(messageId(found[0])).toBe('NO_CODE_PROVIDED_VERSION');
  });

  test('the same in a CodeableConcept checked against a value set', async () => {
    const res = await post('ValueSet', allOf(SYS), { name: 'codeableConcept', valueCodeableConcept: { coding: [{ system: SYS }] } });
    expect(res.status).toBe(200);
    const text = `No code provided for CodeSystem '${SYS}' version '1.0.0'`;
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(param(res, 'message').valueString).toContain(text);
    const found = issues(res).filter(i => i.details.text === text);
    expect(found).toHaveLength(1);
    expect(messageId(found[0])).toBe('NO_CODE_PROVIDED_VERSION');
  });

  test('a coding with no code, for a code system the server does not have: NO_CODE_PROVIDED', async () => {
    const res = await post('ValueSet', allOf(UNKNOWN_SYS), { name: 'coding', valueCoding: { system: UNKNOWN_SYS } });
    expect(res.status).toBe(200);
    const text = `No code provided for CodeSystem '${UNKNOWN_SYS}'`;
    const found = issues(res).filter(i => i.details.text === text);
    expect(found).toHaveLength(1);
    expect(messageId(found[0])).toBe('NO_CODE_PROVIDED');
    expect(param(res, 'message').valueString).toContain(text);
  });

  test('nothing to validate: the request is refused with VALIDATE_NO_CODE_CS / VALIDATE_NO_CODE_VS', async () => {
    const cs = await post('CodeSystem', { name: 'url', valueUri: SYS });
    expect(cs.status).toBe(400);
    expect(cs.body.issue[0].details.text).toBe('Unable to find code to validate (looked for coding | codeableConcept | code in parameters)');
    const vs = await post('ValueSet', allOf(SYS), { name: 'system', valueUri: SYS });
    expect(vs.status).toBe(422);
    expect(vs.body.issue[0].details.text).toBe('Unable to find code to validate (looked for coding | codeableConcept | code+system | code+inferSystem in parameters)');
  });

  test('two includes of a version the server does not have: said once in the message', async () => {
    const valueSet = { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active',
      compose: { include: [
        { system: SYS, version: '9.9.9', concept: [{ code: 'a' }] },
        { system: SYS, version: '9.9.9', concept: [{ code: 'b' }] },
        { system: SYS }
      ] } } };
    const res = await post('ValueSet', valueSet, { name: 'coding', valueCoding: { system: SYS, code: 'zzz' } });
    expect(res.status).toBe(200);
    const unknownVersion = `A definition for CodeSystem '${SYS}' version '9.9.9' could not be found, so the code cannot be validated. Valid versions: 1.0.0`;
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(param(res, 'message').valueString.split('; ').filter(m => m === unknownVersion)).toHaveLength(1);
    expect(issues(res).filter(i => i.details.text === unknownVersion)).toHaveLength(1);
  });
});
