'use strict';

// Athena OMOP download -> terminology file (import-omop-v2.module.js), and OMOP's own maps.
// The OMOP fixture (tx/data/omop-fragment.db) is written out as an Athena download, with two Maps
// to predicates in CONCEPT_RELATIONSHIP_METADATA, and imported. Then the maps the Maps to rows make
// are asked for over HTTP: OMOP to OMOP (maps-to, maps-to-value), and between two vocabularies through
// OMOP (ICD-10-CM to SNOMED CT, LOINC to SNOMED CT).

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const Database = require('../../library/sql/better-sqlite3');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { importOmopV2FromAthena, releaseVersion } = require('../../tx/importers/import-omop-v2.module');
const { FIXTURE, writeAthena } = require('../helpers/omop-athena');

const URI = 'https://fhir-terminology.ohdsi.org';
const CM = `${URI}/ConceptMap/`;
const SCT = 'http://snomed.info/sct';
const LOINC = 'http://loinc.org';
const ICD10CM = 'http://hl7.org/fhir/sid/icd-10-cm';
// the fixture's Maps to rows used here
const ICD_Z824 = '1576196';        // ICD10CM Z82.4 -> 4148407 (SNOMED 266894000), exactMatch
const LOINC_42570 = '3033733';     // LOINC 42570-2 -> 4208938 (SNOMED 312469006), broadMatch
const VALUE_SOURCE = '4077225';    // Maps to value -> 4265600
const METADATA = [[1576196, 4148407, 'Maps to', 'exactMatch'], [3033733, 4208938, 'Maps to', 'broadMatch']];

let app, tx, dir, summary, v2;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'omop-athena-'));
  writeAthena(FIXTURE, path.join(dir, 'athena'), { metadata: METADATA });
  summary = await importOmopV2FromAthena({ source: path.join(dir, 'athena'), dest: path.join(dir, 'omop.db'), overwrite: true, log: () => {} });
  app = await getTestApp();
  tx = getTxModule();
  v2 = await loadSqliteV2Factory(tx.i18n, path.join(dir, 'omop.db'));
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, v2);
  p.codeSystemFactories.set(`${URI}|${v2.version()}`, v2);
}, 120000);

afterAll(async () => {
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.delete(URI);
  p.codeSystemFactories.delete(`${URI}|${v2.version()}`);
  v2.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function translate(parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  const r = await request(app).post('/tx/r5/ConceptMap/$translate').send({ resourceType: 'Parameters', parameter });
  expect({ status: r.status, body: r.status === 200 ? null : r.body }).toEqual({ status: 200, body: null });
  const p = r.body.parameter;
  return {
    result: p.find((x) => x.name === 'result').valueBoolean,
    matches: p.filter((x) => x.name === 'match').map((m) => {
      const part = (n) => m.part.find((x) => x.name === n);
      const c = part('concept').valueCoding;
      return { system: c.system, code: c.code, display: c.display, relationship: part('relationship').valueCode, map: (part('originMap') || {}).valueCanonical };
    }),
  };
}

const from = (system, code, target) => [{ name: 'sourceSystem', valueUri: system }, { name: 'sourceCode', valueCode: code }, { name: 'targetSystem', valueUri: target }];

test('the download: every concept, the release from the None vocabulary', () => {
  expect(summary.concepts).toBe(1146);
  expect(summary.importer.notLocatable).toBe(0);
  expect(summary.staged).toEqual({ conceptsWithUnknownKeys: 0, relationshipsWithUnknownName: 0 });
  expect(v2.version()).toBe('20240716');
});

test('the release version: the None vocabulary\'s date, else OMOP Extension\'s version', () => {
  const of = (rows) => {
    const db = new Database(':memory:');
    db.exec('CREATE TABLE Vocabularies (vocabulary_id text, vocabulary_version text)');
    for (const r of rows) db.prepare('INSERT INTO Vocabularies VALUES (?, ?)').run(...r);
    try { return releaseVersion(db); } finally { db.close(); }
  };
  const ext = ['OMOP Extension', 'OMOP Extension 20260202'];
  // Athena's v20260829: OMOP Extension was not refreshed in that release
  expect(of([['None', 'v5.0 29-AUG-26'], ext])).toBe('20260829');
  expect(of([['None', 'v5.0 1-feb-2027'], ext])).toBe('20270201');
  // a cut's label (the OMOP test extract)
  expect(of([['None', '20240716'], ext])).toBe('20240716');
  expect(of([['None', 'v5.0'], ext])).toBe('20260202');
  expect(of([ext])).toBe('20260202');
  expect(of([['None', 'v5.0 MAR-26']])).toBeNull();
});

test('a version that is not the release is refused', async () => {
  await expect(importOmopV2FromAthena({ source: path.join(dir, 'athena'), dest: path.join(dir, 'x.db'), version: '20990101', overwrite: true, log: () => {} }))
    .rejects.toThrow('version 20990101 given, but the download is release 20240716');
});

test('Maps to rows: one for each Maps to and Maps to value row other than a concept to itself', () => {
  // the fixture has 18 Maps to rows and 1 Maps to value row between two concepts
  expect(summary.importer.mapsTo).toBe(19);
  const db = new Database(path.join(dir, 'omop.db'), { readonly: true });
  const rows = db.prepare(`SELECT c.code, p.code AS property, m.code AS target, m.display, m.relationship FROM mapping m
    JOIN concept c ON c.id = m.concept_id JOIN property p ON p.id = m.property_id WHERE m.system = ? ORDER BY c.code`).all(URI);
  db.close();
  expect(rows).toHaveLength(19);
  expect(rows.find((r) => r.code === ICD_Z824)).toEqual({ code: ICD_Z824, property: 'maps-to', target: '4148407', display: 'FH: Cardiovascular disease', relationship: 'equivalent' });
  expect(rows.find((r) => r.code === LOINC_42570).relationship).toBe('wider');
  expect(rows.find((r) => r.code === VALUE_SOURCE)).toMatchObject({ property: 'maps-to-value', target: '4265600', relationship: 'relatedto' });
});

test('$lookup does not list the maps-to rows (the Maps to relationship stays as it was)', async () => {
  const r = await request(app).post('/tx/r5/CodeSystem/$lookup').send({ resourceType: 'Parameters', parameter: [
    { name: 'system', valueUri: URI }, { name: 'code', valueCode: ICD_Z824 }, { name: 'property', valueCode: '*' }] });
  expect(r.status).toBe(200);
  const props = r.body.parameter.filter((p) => p.name === 'property').map((p) => p.part[0].valueCode);
  expect(props).toContain('Maps to');
  expect(props).not.toContain('maps-to');
});

test('OMOP to OMOP: the Maps to and Maps to value maps', async () => {
  expect(await translate(from(URI, ICD_Z824, URI))).toEqual({ result: true, matches: [
    { system: URI, code: '4148407', display: 'FH: Cardiovascular disease', relationship: 'equivalent', map: `${CM}maps-to|20240716` }] });
  expect(await translate(from(URI, VALUE_SOURCE, URI))).toEqual({ result: true, matches: [
    { system: URI, code: '4265600', display: 'Gastric ulcer', relationship: 'related-to', map: `${CM}maps-to-value|20240716` }] });
  // a concept with no Maps to row of its own
  expect((await translate(from(URI, '4148407', URI))).result).toBe(false);
});

test('between two vocabularies, through OMOP\'s Maps to', async () => {
  // ICD-10-CM (44819098) to SNOMED CT (44819097)
  expect(await translate(from(ICD10CM, 'Z82.4', SCT))).toEqual({ result: true, matches: [
    { system: SCT, code: '266894000', display: 'FH: Cardiovascular disease', relationship: 'equivalent', map: `${CM}44819098-maps-to-44819097|20240716` }] });
  // broadMatch: the source is narrower than the target
  expect((await translate(from(LOINC, '42570-2', SCT))).matches).toEqual([
    { system: SCT, code: '312469006', display: 'Sodium measurement, blood', relationship: 'source-is-narrower-than-target', map: `${CM}44819102-maps-to-44819097|20240716` }]);
  // no Maps to row leads to LOINC from this code, or to ICD-10-CM from that one
  expect((await translate(from(ICD10CM, 'Z82.4', LOINC))).result).toBe(false);
  expect((await translate(from(LOINC, '42570-2', ICD10CM))).result).toBe(false);
  // nothing maps backwards: SNOMED CT to ICD-10-CM finds no map for the code
  const back = [];
  await v2.findImplicitConceptMaps(back, SCT, null, ICD10CM, '266894000');
  expect(back).toEqual([]);
});

test('#546: SNOMED CT codes from OMOP\'s maps come with the SNOMED CT statement; OMOP codes with none', async () => {
  const { SNOMED_CT_STATEMENT } = require('../../tx/library/client-statements');
  const statements = async (parameter) => {
    for (const e of tx.endpoints) e.expansionCache.clearAll();
    const r = await request(app).post('/tx/r5/ConceptMap/$translate').send({ resourceType: 'Parameters', parameter });
    expect(r.status).toBe(200);
    return (r.headers['x-copyright-statement'] || '').split(',').filter(Boolean).map((x) => decodeURIComponent(x.trim()));
  };
  expect(await statements(from(ICD10CM, 'Z82.4', SCT))).toEqual([SNOMED_CT_STATEMENT]);
  expect(await statements([{ name: 'url', valueUri: `${CM}to-44819097` }, { name: 'sourceSystem', valueUri: URI }, { name: 'sourceCode', valueCode: '4208938' }]))
    .toEqual([SNOMED_CT_STATEMENT]);
  expect(await statements(from(URI, ICD_Z824, URI))).toEqual([]);
  // (no translation: none)
  expect(await statements(from(ICD10CM, 'Z82.4', LOINC))).toEqual([]);
});

test('the maps are found by URL', async () => {
  const r = await translate([{ name: 'url', valueUri: `${CM}44819098-maps-to-44819097` }, { name: 'sourceSystem', valueUri: ICD10CM }, { name: 'sourceCode', valueCode: 'Z82.4' }]);
  expect(r.matches.map((m) => m.code)).toEqual(['266894000']);
  const w = await translate([{ name: 'url', valueUri: `${CM}maps-to` }, { name: 'sourceSystem', valueUri: URI }, { name: 'sourceCode', valueCode: LOINC_42570 }]);
  expect(w.matches.map((m) => m.code)).toEqual(['4208938']);
  // a map to another vocabulary (implicitMaps.used: {base}to-{key}), as the mappings module publishes it
  const to = await translate([{ name: 'url', valueUri: `${CM}to-44819097` }, { name: 'sourceSystem', valueUri: URI }, { name: 'sourceCode', valueCode: '4208938' }]);
  expect(to.matches.map((m) => [m.system, m.code, m.map])).toEqual([[SCT, '312469006', `${CM}to-44819097|20240716`]]);
});

test('the mappings module loads the maps with the url, name and description the tx server gives them', async () => {
  const { v2Source } = require('../../mappings/cs-v2');
  const s = v2Source(path.join(dir, 'omop.db'));
  const seen = [];
  try {
    for await (const m of s.maps()) {
      const h = m.header;
      seen.push(h.url);
      // each is found by its url (the to- maps too: implicitMaps.used)
      const cm = await v2.findImplicitConceptMap(h.url, h.version);
      expect(cm && cm.url).toBe(h.url);
      expect({ name: h.name, description: h.description }).toEqual({ name: cm.jsonObj.name, description: cm.jsonObj.description });
    }
  } finally {
    s.close();
  }
  // the count the terminology files page shows is the maps there are
  expect(require('../../mappings/cs-v2').readV2Header(path.join(dir, 'omop.db')).fileMaps).toBe(seen.length);
  // the maps, within and through kinds are all there
  expect(seen).toEqual(expect.arrayContaining([`${CM}maps-to`, `${CM}44819098-maps-to-44819097`]));
  expect(seen.some((u) => u.startsWith(`${CM}to-`))).toBe(true);
});

describe('a cut of the release from a seed list (--seeds)', () => {
  let cut, file;
  beforeAll(async () => {
    const seeds = path.join(dir, 'seeds.txt');
    fs.writeFileSync(seeds, ['# test seeds', '45772705   # Denies alcohol use', '', `${ICD_Z824}  # ICD10CM Z82.4`, '4021154'].join('\n'));
    file = path.join(dir, 'cut.db');
    cut = await importOmopV2FromAthena({ source: path.join(dir, 'athena'), dest: file, seeds, version: '20991231', overwrite: true, log: () => {} });
  }, 120000);

  const concepts = () => {
    const db = new Database(file, { readonly: true });
    try { return new Set(db.prepare('SELECT code FROM concept').pluck().all()); } finally { db.close(); }
  };

  test('the seeds, their ancestors and Maps to targets, and the metadata concepts; nothing else', () => {
    const c = concepts();
    // seeds; 4042860 the ancestor of 45772705; 4208938 and 4097430 the ancestors of 4021154; 4148407 the Maps to target of Z82.4
    for (const code of ['45772705', ICD_Z824, '4021154', '4042860', '4208938', '4097430', '4148407']) expect(c.has(code)).toBe(true);
    // 45766930 is another child of 4042860, 3000483 is unrelated
    expect(c.has('45766930')).toBe(false);
    expect(c.has('3000483')).toBe(false);
    expect(cut.staged.cut.byOrigin.seed).toBe(3);
    expect(cut.concepts).toBe(cut.staged.cut.concepts);
    // the version is the label given, not the release's
    const db = new Database(file, { readonly: true });
    expect(db.prepare('SELECT version FROM code_system').pluck().get()).toBe('20991231');
    // relationships only between two concepts of the cut
    const links = db.prepare(`SELECT s.code s, t.code t FROM link l JOIN concept s ON s.id = l.subject_id JOIN concept t ON t.id = l.target_id`).all();
    db.close();
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((l) => !c.has(l.s) || !c.has(l.t))).toEqual([]);
    expect(links).toContainEqual({ s: '45772705', t: '4042860' });
  });

  test('a seed the release does not have is refused', async () => {
    const seeds = path.join(dir, 'bad-seeds.txt');
    fs.writeFileSync(seeds, '45772705\n999999999 # not there\n');
    await expect(importOmopV2FromAthena({ source: path.join(dir, 'athena'), dest: path.join(dir, 'bad.db'), seeds, version: '1', overwrite: true, log: () => {} }))
      .rejects.toThrow('seeds not in this release: 999999999');
  });
});
