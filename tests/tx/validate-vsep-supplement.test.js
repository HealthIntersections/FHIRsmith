/**
 * Regression test: ValueSet.compose valueset-expansion-parameter `useSupplement`
 * extensions are honored during $validate-code (copied from params.supplements
 * into worker.requiredSupplements, matching ValueSetExpander.expandSeen).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

const HL7_VSEP = 'http://hl7.org/fhir/StructureDefinition/valueset-expansion-parameter';
const TOOLS_VSEP = 'http://hl7.org/fhir/tools/StructureDefinition/valueset-expansion-parameter';

const BASE_CS = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/vsep-base',
  version: '1.0',
  status: 'active',
  language: 'en',
  content: 'complete',
  concept: [{ code: 'A1', display: 'Alpha' }]
};

const SUPP_CS = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/vsep-supp',
  version: '1.0',
  status: 'active',
  language: 'de',
  content: 'supplement',
  supplements: BASE_CS.url,
  concept: [{ code: 'A1', display: 'Alpha DE' }]
};

function vsWithVsep(extUrl, suppCanonical) {
  return {
    resourceType: 'ValueSet',
    url: 'http://example.org/vs/vsep-supp',
    status: 'active',
    compose: {
      extension: [
        {
          url: extUrl,
          extension: [
            { url: 'name', valueString: 'useSupplement' },
            { url: 'value', valueCanonical: suppCanonical }
          ]
        },
        {
          url: extUrl,
          extension: [
            { url: 'name', valueString: 'displayLanguage' },
            { url: 'value', valueCode: 'de' }
          ]
        }
      ],
      include: [{ system: BASE_CS.url, version: '1.0' }]
    }
  };
}

describe('$validate-code honors valueset-expansion-parameter useSupplement', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  const validate = (vs, display) => request(app)
    .post(`${R5}/ValueSet/$validate-code`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/fhir+json')
    .send({
      resourceType: 'Parameters',
      parameter: [
        { name: 'valueSet', resource: vs },
        { name: 'system', valueUri: BASE_CS.url },
        { name: 'code', valueCode: 'A1' },
        { name: 'display', valueString: display },
        { name: 'tx-resource', resource: BASE_CS },
        { name: 'tx-resource', resource: SUPP_CS }
      ]
    });

  test('loads HL7 valueset-expansion-parameter useSupplement and validates supplement display', async () => {
    const ok = await validate(vsWithVsep(HL7_VSEP, `${SUPP_CS.url}|1.0`), 'Alpha DE');
    expect(ok.status).toBe(200);
    expect(param(ok, 'result').valueBoolean).toBe(true);
    expect(param(ok, 'display').valueString).toBe('Alpha DE');

    const bad = await validate(vsWithVsep(HL7_VSEP, `${SUPP_CS.url}|1.0`), 'Wrong');
    expect(bad.status).toBe(200);
    expect(param(bad, 'result').valueBoolean).toBe(false);
    expect(param(bad, 'message').valueString).toContain("'Alpha DE' (de)");
  });

  test('loads FHIR tools valueset-expansion-parameter useSupplement', async () => {
    const ok = await validate(vsWithVsep(TOOLS_VSEP, `${SUPP_CS.url}|1.0`), 'Alpha DE');
    expect(ok.status).toBe(200);
    expect(param(ok, 'result').valueBoolean).toBe(true);
    expect(param(ok, 'display').valueString).toBe('Alpha DE');
  });

  test('returns 422 VALUESET_SUPPLEMENT_MISSING when VSEP useSupplement cannot be resolved', async () => {
    const res = await validate(vsWithVsep(HL7_VSEP, 'http://example.org/cs/does-not-exist|1.0'), 'Alpha');
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(JSON.stringify(res.body)).toContain('VALUESET_SUPPLEMENT_MISSING');
  });
});
