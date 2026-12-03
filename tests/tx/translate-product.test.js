// $translate's match.product (bug triage A4): it was built from R4's product.property, .system and
// .value only, so an R5 map's product (attribute, value[x]) came out as an empty element and an
// empty Coding. It's built in R5's form - attribute and value[x] - from either form of the map
// (the internal form keeps R4's: tx/xversion), and xv-parameters.js makes it R4's element and
// concept for R4 (and R3).

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { parametersFromR5 } = require('../../tx/xversion/xv-parameters');

const SRC = 'http://example.org/src';
const TGT = 'http://example.org/tgt';

// a map with one target, whose product is given
function map(product, extra = {}) {
  return {
    resourceType: 'ConceptMap', url: 'http://example.org/cm/prod', version: '1.0', status: 'active', ...extra,
    group: [{ source: SRC, target: TGT, element: [{ code: 'A1', target: [{ code: 'B1', ...product }] }] }]
  };
}

function products(body) {
  const match = body.parameter.find(p => p.name === 'match');
  return match.part.filter(p => p.name === 'product').map(p => p.part);
}

describe('$translate match.product', () => {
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
  }, 120000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  // R4 names the source system and code system and code; R5, sourceSystem and sourceCode
  const translate = (version, cm) => request(app).post(`/tx/${version}/ConceptMap/$translate`)
    .set('Content-Type', 'application/json').set('Accept', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [
      { name: 'url', valueUri: cm.url },
      { name: version === 'r4' ? 'system' : 'sourceSystem', valueUri: SRC },
      { name: version === 'r4' ? 'code' : 'sourceCode', valueCode: 'A1' },
      { name: 'tx-resource', resource: cm }] });

  test('R5: an R5 map\'s product is attribute and value[x]', async () => {
    const res = await translate('r5', map({ relationship: 'equivalent', product: [
      { attribute: 'http://example.org/attr/out', valueCode: 'child-dose' },
      { attribute: 'dose', valueCoding: { system: 'http://example.org/doses', code: 'd1' } }] },
    { additionalAttribute: [{ code: 'dose', uri: 'http://example.org/attr/dose', type: 'Coding' }] }));
    expect(res.status).toBe(200);
    expect(products(res.body)).toEqual([
      [{ name: 'attribute', valueUri: 'http://example.org/attr/out' }, { name: 'value', valueCode: 'child-dose' }],
      // an attribute defined in additionalAttribute is reported by its uri
      [{ name: 'attribute', valueUri: 'http://example.org/attr/dose' }, { name: 'value', valueCoding: { system: 'http://example.org/doses', code: 'd1' } }]
    ]);
  });

  test('R4: an R4 map\'s product is element and concept', async () => {
    const res = await translate('r4', map({ equivalence: 'equivalent', product: [
      { property: 'http://example.org/attr/out', system: 'http://example.org/doses', value: 'd1', display: 'Dose 1' },
      { property: 'http://example.org/attr/note', value: 'plain' }] }));
    expect(res.status).toBe(200);
    expect(products(res.body)).toEqual([
      [{ name: 'element', valueUri: 'http://example.org/attr/out' },
        { name: 'concept', valueCoding: { system: 'http://example.org/doses', code: 'd1', display: 'Dose 1' } }],
      [{ name: 'element', valueUri: 'http://example.org/attr/note' }, { name: 'concept', valueCoding: { code: 'plain' } }]
    ]);
  });
});

describe('match.product for R4 and R3 (xv-parameters)', () => {
  const r5 = {
    resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: true }, { name: 'match', part: [
      { name: 'relationship', valueCode: 'equivalent' },
      { name: 'product', part: [{ name: 'attribute', valueUri: 'http://example.org/a' }, { name: 'value', valueCode: 'x' }] },
      { name: 'product', part: [{ name: 'attribute', valueUri: 'http://example.org/q' }, { name: 'value', valueQuantity: { value: 1, unit: 'mg' } }] },
      { name: 'originMap', valueCanonical: 'http://example.org/cm' }] }]
  };
  const prods = p => p.parameter[1].part.filter(pp => pp.name === 'product').map(pp => pp.part);

  test('R4: element and concept; a value with no code has no concept', () => {
    const before = JSON.stringify(r5);
    expect(prods(parametersFromR5(r5, '4.0.1'))).toEqual([
      [{ name: 'element', valueUri: 'http://example.org/a' }, { name: 'concept', valueCoding: { code: 'x' } }],
      [{ name: 'element', valueUri: 'http://example.org/q' }]
    ]);
    expect(JSON.stringify(r5)).toBe(before);
  });

  test('R3: the same, with R3\'s equivalence and source', () => {
    const out = parametersFromR5(r5, '3.0.2');
    expect(prods(out)[0]).toEqual([{ name: 'element', valueUri: 'http://example.org/a' }, { name: 'concept', valueCoding: { code: 'x' } }]);
    const match = out.parameter[1].part;
    expect(match.find(p => p.name === 'equivalence').valueCode).toBe('equivalent');
    expect(match.find(p => p.name === 'relationship')).toBeUndefined();
    expect(match.find(p => p.name === 'source').valueUri).toBe('http://example.org/cm');
  });
});
