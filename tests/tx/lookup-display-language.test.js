/**
 * $lookup's parent and child descriptions are displays of those codes, in the language asked for
 * - displayLanguage, else Accept-Language - as the display of the code looked up is (A14). The
 * language of a description followed only Accept-Language, so displayLanguage=de gave a German
 * display with an English parent. Messages stay in Accept-Language's language.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const CS = {
  resourceType: 'CodeSystem', url: 'http://example.org/cs/lang', version: '1.0', status: 'active', content: 'complete', hierarchyMeaning: 'is-a',
  concept: [{
    code: 'A', display: 'Alpha', designation: [{ language: 'de', value: 'Alpha-DE' }, { language: 'es', value: 'Alfa' }],
    concept: [{ code: 'A1', display: 'Alpha one', designation: [{ language: 'de', value: 'Alpha eins' }, { language: 'es', value: 'Alfa uno' }] }]
  }]
};

describe('$lookup parent and child descriptions follow displayLanguage (A14)', () => {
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

  async function lookup(code, prop, displayLanguage, acceptLanguage) {
    const parameter = [{ name: 'system', valueUri: CS.url }, { name: 'code', valueCode: code }, { name: 'property', valueCode: prop }, { name: 'tx-resource', resource: CS }];
    if (displayLanguage) {
      parameter.push({ name: 'displayLanguage', valueCode: displayLanguage });
    }
    let req = request(app).post('/tx/r5/CodeSystem/$lookup').set('Content-Type', 'application/json');
    if (acceptLanguage) {
      req = req.set('Accept-Language', acceptLanguage);
    }
    const res = await req.send({ resourceType: 'Parameters', parameter });
    expect(res.status).toBe(200);
    const ps = res.body.parameter;
    return {
      display: ps.find(p => p.name === 'display').valueString,
      descriptions: ps.filter(p => p.name === 'property' && p.part[0].valueCode === prop).map(p => p.part.find(x => x.name === 'description').valueString)
    };
  }

  test.each([
    ['displayLanguage=de', 'de', null],
    ['Accept-Language: de', null, 'de'],
    ['displayLanguage=de, Accept-Language: es', 'de', 'es']
  ])('%s: German throughout', async (name, displayLanguage, acceptLanguage) => {
    expect(await lookup('A1', 'parent', displayLanguage, acceptLanguage)).toEqual({ display: 'Alpha eins', descriptions: ['Alpha-DE'] });
    expect(await lookup('A', 'child', displayLanguage, acceptLanguage)).toEqual({ display: 'Alpha-DE', descriptions: ['Alpha eins'] });
  });

  test('no language asked for: the code system\'s own displays', async () => {
    expect(await lookup('A1', 'parent', null, null)).toEqual({ display: 'Alpha one', descriptions: ['Alpha'] });
  });
});
