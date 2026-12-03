/**
 * The properties a CodeSystem supplement in use gives a code, in $expand and $lookup, whatever
 * the code system's provider (A12): built-in ones with no properties of their own (UCUM, the URI
 * code system) and FHIR CodeSystems alike. Reported when asked for, as the code system's own are,
 * with the supplement's definition (the uri, in expansion.property and R4's extension), and once.
 * (LOINC, main's and sqlite-v2's: sqlite-v2-loinc.test.js)
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const NOTE_URI = 'http://example.org/prop/localNote';

function supplement(system, code) {
  return {
    resourceType: 'CodeSystem', url: 'http://example.org/cs/supp', version: '1.0', status: 'active', content: 'supplement', supplements: system,
    property: [{ code: 'localNote', uri: NOTE_URI, type: 'string' }],
    concept: [{ code, property: [{ code: 'localNote', valueString: 'note from supplement' }] }]
  };
}

const OWN = {
  resourceType: 'CodeSystem', url: 'http://example.org/cs/own', version: '1', status: 'active', content: 'complete',
  property: [{ code: 'p1', uri: 'http://example.org/prop/p1', type: 'string' }],
  concept: [{ code: 'x', display: 'X', property: [{ code: 'p1', valueString: 'own' }] }]
};

const SYSTEMS = [
  ['UCUM', 'http://unitsofmeasure.org', 'mg', []],
  ['the URI code system', 'urn:ietf:rfc:3986', 'http://example.org/thing', []],
  ['a FHIR CodeSystem', OWN.url, 'x', [OWN]]
];

describe('supplement properties, for every provider (A12)', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-ucum-uri.yaml'),
      endpoints: [{ path: '/tx/r4', fhirVersion: '4.0', context: null }, { path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  function common(system, code, resources, properties) {
    const s = supplement(system, code);
    return [
      { name: 'useSupplement', valueCanonical: s.url },
      ...[s, ...resources].map(r => ({ name: 'tx-resource', resource: r })),
      ...properties.map(p => ({ name: 'property', valueCode: p }))
    ];
  }

  async function expand(ep, system, code, resources, properties) {
    const res = await request(app).post(`/tx/${ep}/ValueSet/$expand`).set('Content-Type', 'application/json').send({
      resourceType: 'Parameters', parameter: [
        { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system, concept: [{ code }] }] } } },
        ...common(system, code, resources, properties)]
    });
    expect(res.status).toBe(200);
    return res.body.expansion;
  }

  async function lookup(system, code, resources, properties) {
    const res = await request(app).post('/tx/r5/CodeSystem/$lookup').set('Content-Type', 'application/json').send({
      resourceType: 'Parameters', parameter: [{ name: 'system', valueUri: system }, { name: 'code', valueCode: code }, ...common(system, code, resources, properties)]
    });
    expect(res.status).toBe(200);
    return res.body.parameter.filter(p => p.name === 'property').map(p => p.part.find(x => x.name === 'code').valueCode + '=' + p.part.find(x => x.name === 'value').valueString);
  }

  test.each(SYSTEMS)('%s: $expand reports the property asked for, with its uri', async (name, system, code, resources) => {
    const exp = await expand('r5', system, code, resources, ['localNote']);
    expect(exp.property).toEqual([{ code: 'localNote', uri: NOTE_URI }]);
    expect(exp.contains[0].property).toEqual([{ code: 'localNote', valueString: 'note from supplement' }]);
  });

  test.each(SYSTEMS)('%s: on R4, the uri is in the expansion.property extension', async (name, system, code, resources) => {
    const exp = await expand('r4', system, code, resources, ['localNote']);
    const decl = exp.extension.filter(e => e.url === 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.expansion.property');
    expect(decl).toEqual([{ url: decl[0].url, extension: [{ url: 'code', valueCode: 'localNote' }, { url: 'uri', valueUri: NOTE_URI }] }]);
  });

  test.each(SYSTEMS)('%s: $expand doesn\'t report it when it isn\'t asked for', async (name, system, code, resources) => {
    const exp = await expand('r5', system, code, resources, []);
    expect(exp.property).toBeUndefined();
    expect(exp.contains[0].property).toBeUndefined();
  });

  test.each(SYSTEMS)('%s: $lookup reports it when asked for, and not when another property is', async (name, system, code, resources) => {
    expect(await lookup(system, code, resources, ['localNote'])).toEqual(['localNote=note from supplement']);
    expect(await lookup(system, code, resources, ['nothing'])).toEqual([]);
  });

  test('a FHIR CodeSystem: its own properties and the supplement\'s, each once', async () => {
    const exp = await expand('r5', OWN.url, 'x', [OWN], ['*']);
    expect(exp.contains[0].property).toEqual([{ code: 'p1', valueString: 'own' }, { code: 'localNote', valueString: 'note from supplement' }]);
    // ('*' brings the standard ones too: inactive and notSelectable, which are not strings)
    expect((await lookup(OWN.url, 'x', [OWN], ['*'])).filter(p => !p.endsWith('=undefined')).sort()).toEqual(['localNote=note from supplement', 'p1=own']);
  });
});
