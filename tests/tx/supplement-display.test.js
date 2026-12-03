/**
 * The display a provider gives a code from the supplements in use (CodeSystemProvider
 * _displayFromSupplements: the descriptions of $lookup's parent and child properties, $closure's
 * displays), A13: a display designation in the language asked for is used whatever the supplement's
 * own language - one declared in another, or none, where a designation without a language is in its
 * supplement's - and a request in the code system's language keeps its own displays.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const DISPLAY = { system: 'http://terminology.hl7.org/CodeSystem/designation-usage', code: 'display' };

const BASE = {
  resourceType: 'CodeSystem', url: 'http://example.org/cs/hier', version: '1.0', status: 'active', content: 'complete', hierarchyMeaning: 'is-a',
  concept: [{ code: 'A', display: 'Alpha', concept: [{ code: 'A1', display: 'Alpha one' }] }]
};

function supplement(language, designationLanguage) {
  const d = (value) => Object.assign({ use: DISPLAY, value }, designationLanguage ? { language: designationLanguage } : {});
  return Object.assign({
    resourceType: 'CodeSystem', url: 'http://example.org/cs/hier-es', version: '1.0', status: 'active', content: 'supplement', supplements: BASE.url,
    concept: [{ code: 'A', designation: [d('Alfa')] }, { code: 'A1', designation: [d('Alfa uno')] }]
  }, language ? { language } : {});
}

describe('displays from supplements: $lookup parent and child descriptions (A13)', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  async function lookup(code, supp, language) {
    const res = await request(app).post('/tx/r5/CodeSystem/$lookup')
      .set('Content-Type', 'application/json').set('Accept-Language', language)
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'system', valueUri: BASE.url }, { name: 'code', valueCode: code }, { name: 'useSupplement', valueCanonical: supp.url },
        { name: 'tx-resource', resource: BASE }, { name: 'tx-resource', resource: supp }] });
    expect(res.status).toBe(200);
    const ps = res.body.parameter;
    const description = (prop) => {
      const p = ps.find(x => x.name === 'property' && x.part[0].valueCode === prop);
      return p ? p.part.find(x => x.name === 'description').valueString : null;
    };
    return { display: ps.find(p => p.name === 'display').valueString, parent: description('parent'), child: description('child') };
  }

  test.each([
    ['a supplement in that language', 'es', 'es'],
    ['a supplement in another language', 'en', 'es'],
    ['a supplement with no language', null, 'es'],
    ['a supplement in that language, its designations without one', 'es', null]
  ])('es, %s: the parent and child are described in Spanish', async (name, language, designationLanguage) => {
    const supp = supplement(language, designationLanguage);
    expect(await lookup('A1', supp, 'es')).toEqual({ display: 'Alfa uno', parent: 'Alfa', child: null });
    expect(await lookup('A', supp, 'es')).toEqual({ display: 'Alfa', parent: null, child: 'Alfa uno' });
  });

  test('en: the code system\'s own displays', async () => {
    expect(await lookup('A1', supplement('es', 'es'), 'en')).toEqual({ display: 'Alpha one', parent: 'Alpha', child: null });
  });

  test('a designation without a language, in a supplement without one, is not taken to be in the language asked for', async () => {
    expect(await lookup('A1', supplement(null, null), 'es')).toEqual({ display: 'Alpha one', parent: 'Alpha', child: null });
  });
});
