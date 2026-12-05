/**
 * $closure displays (Josh's review of triage A13): the display of a concept added to a closure
 * table is worked out as $lookup's is - the preferred designation in the languages asked for
 * (displayLanguage, else Accept-Language), from the code system and the supplements the table
 * was set up with (useSupplement), else the code system's display.
 */

const express = require('express');
const os = require('os');
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const LIBRARY = path.join(__dirname, 'fixtures', 'test-library.yaml');
const R4 = '/tx/r4';
const SYS = 'http://example.org/cs/demo';
const SUPP = 'http://example.org/cs/demo-es';
const de = value => ({ language: 'de', value });
const es = value => ({ language: 'es', value });

const DEMO = {
  resourceType: 'CodeSystem', url: SYS, version: '1', status: 'active', content: 'complete', hierarchyMeaning: 'is-a',
  concept: [{ code: 'A', display: 'Alpha', designation: [de('Alpha-DE')],
    concept: [{ code: 'A1', display: 'Alpha one', designation: [de('Alpha eins')] }] }]
};
const SUPPLEMENT = {
  resourceType: 'CodeSystem', url: SUPP, version: '1', status: 'active', content: 'supplement', supplements: SYS + '|1',
  concept: [{ code: 'A', designation: [es('Alfa (suplemento)')] }, { code: 'A1', designation: [es('Alfa uno (suplemento)')] }]
};

describe('$closure displays and supplements', () => {
  let app, txModule, dir;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'closure-supp-'));
    app = express();
    app.use(express.json());
    txModule = new TXModule();
    await txModule.initialize({ librarySource: LIBRARY, endpoints: [{ path: R4, fhirVersion: '4.0', context: null }],
      closure: { enabled: true, database: path.join(dir, 'closure.db') } }, app);
  }, 240000);

  afterAll(async () => {
    await txModule.shutdown();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const closure = (parameter, lang) => {
    let r = request(app).post(`${R4}/$closure`).set('Content-Type', 'application/json');
    if (lang) {
      r = r.set('Accept-Language', lang);
    }
    return r.send({ resourceType: 'Parameters', parameter });
  };
  // "source display > target display", as the ConceptMap has them
  const pairs = (cm) => {
    const out = [];
    for (const g of cm.group || []) {
      for (const e of g.element || []) {
        for (const t of e.target || []) {
          out.push(`${e.display} > ${t.display}`);
        }
      }
    }
    return out;
  };
  const init = async (name, supplement = true) => {
    const params = [{ name: 'name', valueString: name }, { name: 'tx-resource', resource: DEMO }];
    if (supplement) {
      params.push({ name: 'tx-resource', resource: SUPPLEMENT }, { name: 'useSupplement', valueCanonical: SUPP });
    }
    const res = await closure(params);
    expect(res.status).toBe(200);
  };
  const add = (name, lang, extra = []) => closure([{ name: 'name', valueString: name },
    { name: 'concept', valueCoding: { system: SYS, code: 'A' } }, { name: 'concept', valueCoding: { system: SYS, code: 'A1' } }, ...extra], lang);

  test('Accept-Language: es - the supplement\'s designations', async () => {
    await init('supp-es');
    const res = await add('supp-es', 'es');
    expect(res.status).toBe(200);
    expect(pairs(res.body)).toEqual(['Alfa uno (suplemento) > Alfa (suplemento)']);
  });

  test('displayLanguage=es - the same', async () => {
    await init('supp-dl');
    const res = await add('supp-dl', null, [{ name: 'displayLanguage', valueCode: 'es' }]);
    expect(pairs(res.body)).toEqual(['Alfa uno (suplemento) > Alfa (suplemento)']);
  });

  test('Accept-Language: de - the code system\'s German designations', async () => {
    await init('supp-de');
    const res = await add('supp-de', 'de');
    expect(pairs(res.body)).toEqual(['Alpha eins > Alpha-DE']);
  });

  test('no language asked for - the displays', async () => {
    await init('supp-none');
    const res = await add('supp-none', null);
    expect(pairs(res.body)).toEqual(['Alpha one > Alpha']);
  });

  test('a table set up without the supplement: es has no designations, so the displays', async () => {
    await init('no-supp', false);
    const res = await add('no-supp', 'es');
    expect(pairs(res.body)).toEqual(['Alpha one > Alpha']);
  });
});
