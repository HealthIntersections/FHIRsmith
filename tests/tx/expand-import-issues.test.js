/**
 * $expand of a value set that imports another (A11): the issues the import's expansion reports
 * (expansion-issue, referring to a contained OperationOutcome) are reported by the expansion that
 * imports it - whether the import adds codes or only narrows an include, through an import of an
 * import, and on a page. Each is reported once: an import used twice, or an issue the importing
 * value set finds itself, is not reported again.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const CS = 'http://example.org/cs/money';
const INNER = 'http://example.org/vs/inner';
const MIDDLE = 'http://example.org/vs/middle';
const EXPANSION_ISSUE = 'http://hl7.org/fhir/StructureDefinition/expansion-issue';

const RESOURCES = [
  {
    resourceType: 'CodeSystem', url: CS, version: '1', status: 'active', content: 'complete',
    concept: [{ code: 'USD', display: 'US dollar' }, { code: 'EUR', display: 'Euro' }]
  },
  {
    resourceType: 'ValueSet', url: INNER, status: 'active',
    compose: { include: [{ system: CS, concept: [{ code: 'USD' }, { code: 'NO_SUCH_CURRENCY' }] }] }
  },
  {
    resourceType: 'ValueSet', url: MIDDLE, status: 'active',
    compose: { include: [{ valueSet: [INNER] }] }
  }
];

function outer(...include) {
  return { resourceType: 'ValueSet', url: 'http://example.org/vs/outer', status: 'active', compose: { include } };
}

// the issues the expansion reports, by message id
function issues(vs) {
  const ids = [];
  for (const ext of (vs.expansion && vs.expansion.extension) || []) {
    if (ext.url === EXPANSION_ISSUE) {
      const oo = (vs.contained || []).find(r => '#' + r.id === ext.valueReference.reference);
      expect(oo).toBeDefined();
      for (const i of oo.issue) {
        ids.push(i.extension.find(e => e.url.endsWith('operationoutcome-message-id')).valueString);
      }
    }
  }
  return ids.sort();
}

describe('$expand reports the issues of the value sets it imports (A11)', () => {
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

  async function expand(vs, ep = 'r5', extra = []) {
    const res = await request(app)
      .post(`/tx/${ep}/ValueSet/$expand`)
      .set('Accept', 'application/json')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'valueSet', resource: vs }, ...RESOURCES.map(r => ({ name: 'tx-resource', resource: r })), ...extra] });
    expect(res.status).toBe(200);
    return res.body;
  }

  const UNKNOWN = ['VALUESET_EXPANSION_INCLUDE_UNKNOWN_CODE'];

  test('the inner value set itself reports the unknown code', async () => {
    expect(issues(await expand(RESOURCES[1]))).toEqual(UNKNOWN);
  });

  test.each([
    ['an import', [{ valueSet: [INNER] }], 'r5', []],
    ['an import, on R4', [{ valueSet: [INNER] }], 'r4', []],
    ['an import that narrows an include', [{ system: CS, valueSet: [INNER] }], 'r5', []],
    ['an import of an import', [{ valueSet: [MIDDLE] }], 'r5', []],
    ['the same import twice: reported once', [{ valueSet: [INNER] }, { valueSet: [INNER] }], 'r5', []],
    ['an import and an import of it: reported once', [{ valueSet: [INNER] }, { valueSet: [MIDDLE] }], 'r5', []],
    ['an import, a page of the expansion', [{ valueSet: [INNER] }], 'r5', [{ name: 'count', valueInteger: 1 }]]
  ])('%s', async (name, include, ep, extra) => {
    const vs = await expand(outer(...include), ep, extra);
    expect(vs.expansion.contains.map(c => c.code)).toEqual(['USD']);
    expect(issues(vs)).toEqual(UNKNOWN);
  });

  test('an issue the importing value set finds itself is reported once', async () => {
    const vs = await expand(outer({ valueSet: [INNER] }, { system: CS, concept: [{ code: 'NO_SUCH_CURRENCY' }] }));
    expect(issues(vs)).toEqual(UNKNOWN);
  });

  test('an expansion with no issues anywhere reports none', async () => {
    const vs = await expand(outer({ system: CS }));
    expect(issues(vs)).toEqual([]);
    expect(vs.contained).toBeUndefined();
  });
});
