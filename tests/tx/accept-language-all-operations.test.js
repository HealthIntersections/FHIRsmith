// Every terminology operation, called at type level or on an instance, sees the
// Accept-Language and Content-Language headers (#455: ValueSet/{id}/$expand ignored them, as
// did the instance $validate-code calls, $lookup, $subsumes and $translate). The headers reach
// TxParameters as the __Accept-Language and __Content-Language parameters, so the test watches
// what TxParameters.readParams is handed.

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');
const { TxParameters } = require('../../tx/params');

const R5 = '/tx/r5';
const GENDER_VS = 'http://hl7.org/fhir/ValueSet/administrative-gender';
const GENDER_CS = 'http://hl7.org/fhir/administrative-gender';

const CALLS = [
  ['type-level $expand', `${R5}/ValueSet/$expand`, { url: GENDER_VS }],
  ['ValueSet/{id}/$expand', `${R5}/ValueSet/core-administrative-gender/$expand`, {}],
  ['type-level ValueSet $validate-code', `${R5}/ValueSet/$validate-code`, { url: GENDER_VS, system: GENDER_CS, code: 'male' }],
  ['ValueSet/{id}/$validate-code', `${R5}/ValueSet/core-administrative-gender/$validate-code`, { system: GENDER_CS, code: 'male' }],
  ['type-level CodeSystem $validate-code', `${R5}/CodeSystem/$validate-code`, { url: GENDER_CS, code: 'male' }],
  ['CodeSystem/{id}/$validate-code', `${R5}/CodeSystem/core-administrative-gender/$validate-code`, { system: GENDER_CS, code: 'male' }],
  ['type-level $lookup', `${R5}/CodeSystem/$lookup`, { system: GENDER_CS, code: 'male' }],
  ['CodeSystem/{id}/$lookup', `${R5}/CodeSystem/core-administrative-gender/$lookup`, { code: 'male' }],
  ['type-level $subsumes', `${R5}/CodeSystem/$subsumes`, { system: GENDER_CS, codeA: 'male', codeB: 'male' }],
  ['CodeSystem/{id}/$subsumes', `${R5}/CodeSystem/core-administrative-gender/$subsumes`, { codeA: 'male', codeB: 'male' }],
  ['type-level $translate', `${R5}/ConceptMap/$translate`,
    { url: 'http://hl7.org/fhir/ConceptMap/sc-flag-status', sourceSystem: 'http://hl7.org/fhir/flag-status', sourceCode: 'active' }],
  ['ConceptMap/{id}/$translate', `${R5}/ConceptMap/core-sc-flag-status/$translate`,
    { system: 'http://hl7.org/fhir/flag-status', sourceCode: 'active' }]
];

describe('Accept-Language and Content-Language reach every operation (#455)', () => {
  let app;
  let seen;
  let spy;

  beforeAll(async () => {
    app = await getTestApp();
  }, 120000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  beforeEach(() => {
    seen = [];
    const original = TxParameters.prototype.readParams;
    spy = jest.spyOn(TxParameters.prototype, 'readParams').mockImplementation(function (params) {
      seen.push(params);
      return original.call(this, params);
    });
  });

  afterEach(() => {
    spy.mockRestore();
  });

  const paramValue = (params, name) => {
    const p = (params.parameter || []).filter(x => x.name === name);
    return p.length === 0 ? undefined : p.map(x => x.valueCode);
  };

  for (const [label, path, query] of CALLS) {
    test(`${label}, GET: the headers arrive once each`, async () => {
      const res = await request(app).get(path).query(query)
        .set('Accept', 'application/fhir+json')
        .set('Accept-Language', 'de')
        .set('Content-Language', 'fr');
      expect(res.status).toBe(200);
      expect(seen.length).toBeGreaterThan(0);
      expect(paramValue(seen[0], '__Accept-Language')).toEqual(['de']);
      expect(paramValue(seen[0], '__Content-Language')).toEqual(['fr']);
    });

    test(`${label}, POST Parameters: the header arrives`, async () => {
      const body = {
        resourceType: 'Parameters',
        parameter: Object.entries(query).map(([name, value]) =>
          (name === 'url' || name.endsWith('ystem')) ? { name, valueUri: value } : { name, valueCode: value })
      };
      const res = await request(app).post(path).send(body)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/fhir+json')
        .set('Accept-Language', 'de');
      expect(res.status).toBe(200);
      expect(seen.length).toBeGreaterThan(0);
      expect(paramValue(seen[0], '__Accept-Language')).toEqual(['de']);
    });

    test(`${label}: no header, no parameter`, async () => {
      const res = await request(app).get(path).query(query).set('Accept', 'application/fhir+json');
      expect(res.status).toBe(200);
      expect(seen.length).toBeGreaterThan(0);
      expect(paramValue(seen[0], '__Accept-Language')).toBeUndefined();
    });
  }

  // the reported case: the instance call now echoes the language, as the type-level one did
  test('ValueSet/{id}/$expand echoes displayLanguage from the header, as the type-level call does', async () => {
    const get = (path, query) => request(app).get(path).query(query)
      .set('Accept', 'application/fhir+json').set('Accept-Language', 'de');
    const typeLevel = await get(`${R5}/ValueSet/$expand`, { url: GENDER_VS });
    const instance = await get(`${R5}/ValueSet/core-administrative-gender/$expand`, {});
    const lang = vs => (vs.expansion.parameter || []).find(p => p.name === 'displayLanguage');
    expect(lang(typeLevel.body)).toBeDefined();
    expect(lang(instance.body)).toEqual(lang(typeLevel.body));
    expect(instance.body.expansion.contains.map(c => c.display))
      .toEqual(typeLevel.body.expansion.contains.map(c => c.display));
  });
});
