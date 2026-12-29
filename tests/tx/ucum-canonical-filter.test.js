/**
 * The value of a UCUM canonical filter is a unit, and the filter selects the codes that have the same
 * canonical units as it. The value need not be in canonical form: canonical = a (year) is the units of
 * time, as canonical = s is. (The FHIR specification's all-time-units value set is canonical = a.)
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const UCUM = 'http://unitsofmeasure.org';
const vs = (value) => ({
  resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/ucum-canonical-' + encodeURIComponent(value), status: 'active',
  compose: { include: [{ system: UCUM, filter: [{ property: 'canonical', op: '=', value }] }] }
});

describe('UCUM canonical filter', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-ucum-uri.yaml'),
      endpoints: [{ path: '/tx/r4', fhirVersion: '4.0', context: null }]
    }, app);
  }, 60000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  const post = (url, parameter) => request(app).post('/tx/r4' + url).set('Accept', 'application/json')
    .set('Content-Type', 'application/json').send({ resourceType: 'Parameters', parameter });
  const validate = async (value, code) => {
    const res = await post('/ValueSet/$validate-code', [{ name: 'valueSet', resource: vs(value) }, { name: 'system', valueUri: UCUM }, { name: 'code', valueCode: code }]);
    expect(res.status).toBe(200);
    return res.body.parameter.find(p => p.name === 'result').valueBoolean;
  };
  const expand = async (value) => {
    const res = await post('/ValueSet/$expand', [{ name: 'valueSet', resource: vs(value) }]);
    expect(res.status).toBe(200);
    return res.body.expansion.contains.map(c => c.code).sort();
  };

  test.each([
    ['a', 'wk', true], ['a', 'a', true], ['a', 's', true], ['a', 'm', false],
    ['s', 'a', true], ['s', 'm', false],
    ['km', 'mm', true], ['km', 's', false],
    ['mg', 'kg', true], ['mg', 'mL', false]
  ])('canonical = %s: %s in the value set is %s', async (value, code, expected) => {
    expect(await validate(value, code)).toBe(expected);
  });

  test('a filter value that is not in canonical form expands to the same codes as its canonical form', async () => {
    const time = await expand('a');
    expect(time).toEqual(await expand('s'));
    expect(time).toEqual(expect.arrayContaining(['a', 'd', 'h', 'min', 's']));
    expect(time).not.toContain('m');
    expect(await expand('mg')).toEqual(await expand('g'));
  });

  test('a filter value that is not a UCUM unit is an error', async () => {
    const res = await post('/ValueSet/$expand', [{ name: 'valueSet', resource: vs('notaunit') }]);
    expect(res.status).toBe(422);
    expect(JSON.stringify(res.body)).toContain('notaunit');
  });
});
