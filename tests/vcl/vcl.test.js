/**
 * The /VCL web endpoint: ?vcl= any valid VCL (or an implicit VCL value set URL) gives the ValueSet;
 * anything else is a 400 with the parser's message.
 */
const express = require('express');
const request = require('supertest');
const VCLModule = require('../../vcl/vcl');
const { VCL_URI } = require('../../vcl/vcl-parser');

describe('VCL Module', () => {
  let app;
  const counted = [];

  beforeAll(async () => {
    const mod = new VCLModule({ countRequest: (name, tat) => counted.push([name, tat]) });
    await mod.initialize({ enabled: true });
    app = express();
    app.use('/VCL', mod.router);
  });

  const get = (vcl) => request(app).get('/VCL').query({ vcl });

  // these all use characters the module once had a (never used) whitelist against: ; ^ < ~ * " { } ? !
  test.each([
    ['union', '(http://example.org/fhir/CodeSystem/vcl)(A;B)'],
    ['value set', '^http://hl7.org/fhir/ValueSet/payeetype'],
    ['is-a', '(http://snomed.info/sct)concept<<17311000168105'],
    ['is-not-a', '(http://snomed.info/sct)concept~<<929360061000036106'],
    ['star', '(http://hl7.org/fhir/administrative-gender)*'],
    ['regex', '(http://loinc.org)COMPONENT/".*Dichloroethane.*"'],
    ['in a list', '(http://loinc.org)parent^{LP46821-2,LP259418-4}'],
    ['exists', '(http://snomed.info/sct)ingredient?true'],
    ['descendent-leaf', '(http://snomed.info/sct)concept!!<17311000168105'],
    ['exclusion', '(http://hl7.org/fhir/administrative-gender)* - (http://hl7.org/fhir/administrative-gender)male']
  ])('accepts valid VCL: %s', async (name, vcl) => {
    const res = await get(vcl);
    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('ValueSet');
    expect(res.body.url).toMatch(/^cid:/);
    expect(res.body.compose.include.length).toBeGreaterThan(0);
  });

  test('the compose is the parser\'s', async () => {
    const res = await get('(http://hl7.org/fhir/administrative-gender)(male;female)');
    expect(res.body.compose).toEqual({
      include: [{ system: 'http://hl7.org/fhir/administrative-gender', concept: [{ code: 'male' }, { code: 'female' }] }]
    });
  });

  test('an implicit VCL value set URL: its expression, and the URL as the url', async () => {
    const url = VCL_URI + encodeURIComponent('(http://hl7.org/fhir/administrative-gender)(male;female)');
    const res = await get(url);
    expect(res.status).toBe(200);
    expect(res.body.url).toBe(url);
    expect(res.body.compose.include[0].concept).toEqual([{ code: 'male' }, { code: 'female' }]);
  });

  test('a default system, for what has no system of its own', async () => {
    const res = await request(app).get('/VCL').query({ vcl: 'A;B', system: 'http://example.org/fhir/CodeSystem/vcl' });
    expect(res.status).toBe(200);
    expect(res.body.compose.include).toEqual([{ system: 'http://example.org/fhir/CodeSystem/vcl', concept: [{ code: 'A' }, { code: 'B' }] }]);
  });

  test('the old http://fhir.org/VCL/ form', async () => {
    const res = await get('http://fhir.org/VCL/(http://example.org/fhir/CodeSystem/vcl)(A;B)');
    expect(res.status).toBe(200);
    expect(res.body.compose.include[0].concept).toEqual([{ code: 'A' }, { code: 'B' }]);
  });

  test.each([
    ['mixed operators', 'A;B,C'],
    ['unbalanced', '(A;B'],
    ['unexpected character', 'A&B'],
    ['no code system', 'A;B'],
    ['too deep', '('.repeat(200) + 'a' + ')'.repeat(200)],
    ['bad implicit URL', VCL_URI + '%E0%A4%A']
  ])('invalid VCL is a 400 with the parser\'s message: %s', async (name, vcl) => {
    const res = await get(vcl);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VCL parsing error');
    expect(res.body.message).toBeTruthy();
  });

  test('no expression is a 400', async () => {
    expect((await request(app).get('/VCL')).status).toBe(400);
  });

  test('a repeated vcl parameter (an array) is a 400', async () => {
    const res = await request(app).get('/VCL?vcl=A&vcl=B');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Parameter pollution detected');
  });

  test('an unknown parameter is a 400', async () => {
    expect((await request(app).get('/VCL').query({ vcl: 'A', other: 'x' })).status).toBe(400);
  });

  test('an expression over the length limit is a 400', async () => {
    expect((await get('A'.repeat(10001))).status).toBe(400);
  });

  test('requests are counted', () => {
    expect(counted.length).toBeGreaterThan(0);
    expect(counted[0][0]).toBe('vcl');
  });
});
