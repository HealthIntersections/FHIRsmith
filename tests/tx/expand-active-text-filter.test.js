/**
 * $expand with activeOnly and a text filter (A10): an inactive code - here marked by the
 * inactive property, not by status - is left out whether or not there's a filter, and
 * whether the whole expansion, a page of it or only its size (count=0) is asked for.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const CODE_SYSTEM = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/act',
  version: '1.0',
  status: 'active',
  content: 'complete',
  property: [{ code: 'inactive', uri: 'http://hl7.org/fhir/concept-properties#inactive', type: 'boolean' }],
  concept: [
    { code: 'A1', display: 'Alpha one' },
    { code: 'A2', display: 'Alpha two', property: [{ code: 'inactive', valueBoolean: true }] }
  ]
};

const VALUE_SET = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/act',
  status: 'active',
  compose: { include: [{ system: 'http://example.org/cs/act' }] }
};

describe('$expand activeOnly with a text filter (A10)', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-snomed.yaml'),
      endpoints: [{ path: '/tx/r4', fhirVersion: '4.0', context: null }, { path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  const cases = [];
  for (const ep of ['r4', 'r5']) {
    for (const filter of [null, 'alpha']) {
      for (const count of [null, 0, 1]) {
        cases.push([`${ep}, ${filter ? 'filter ' + filter : 'no filter'}, ${count == null ? 'unpaged' : 'count=' + count}`, ep, filter, count]);
      }
    }
  }

  test.each(cases)('%s: only A1', async (name, ep, filter, count) => {
    const parameter = [
      { name: 'valueSet', resource: VALUE_SET },
      { name: 'tx-resource', resource: CODE_SYSTEM },
      { name: 'activeOnly', valueBoolean: true }
    ];
    if (filter) {
      parameter.push({ name: 'filter', valueString: filter });
    }
    if (count != null) {
      parameter.push({ name: 'count', valueInteger: count });
    }
    const res = await request(app)
      .post(`/tx/${ep}/ValueSet/$expand`)
      .set('Accept', 'application/json')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter });
    expect(res.status).toBe(200);
    const codes = (res.body.expansion.contains || []).map(c => c.code);
    expect(codes).toEqual(count === 0 ? [] : ['A1']);
    if (!(filter && count === 1)) {
      // (a page of a text filter's matches has no total: the rest aren't read)
      expect(res.body.expansion.total).toBe(1);
    }
  });
});
