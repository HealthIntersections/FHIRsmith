'use strict';

// meta implicitMaps.used (README.md "Implicit maps"): the maps {base}{key} are offered for a
// translation between the file's system and the map's system whether or not they translate the code,
// and a translation reports the map it used as `{base}{used}{key}|{version}`. With forwardOnly a
// translation into the file's system finds nothing (the map is still offered: used-system), and with
// compatibility.translationDisplayIsSourceDisplay a target carries the display of the concept
// translated. The fixture has the shape of the OMOP importer's file, nothing in it real.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const URI = 'http://example.org/vocabularies';
const TARGET = 'http://example.org/target-system';
const BASE = URI + '/ConceptMap/';
let app, tx, dir, factory;

function build(file, used) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: URI, version: '20240101', name: 'Vocabularies' });
  const c100 = b.concept('100', { display: 'Thing one' });
  b.literal(c100, b.property({ code: 'valid-start-date', shape: 'literal', fhirType: 'string' }), '1970-01-01');
  b.concept('200', { display: 'Thing two' });
  b.reading({
    meta: {
      implicitMaps: { base: BASE, maps: [[TARGET, '777']], ...(used ? { used: 'to-' } : {}), forwardOnly: true },
      compatibility: { translationDisplayIsSourceDisplay: true },
    },
    newProperties: [{ code: 'source-concept-code', shape: 'mapping', fhirType: 'Coding' }],
  });
  b.mapping(c100, { property: b.propertyId('source-concept-code'), system: TARGET, code: 'T1', display: 'Target one', relationship: 'equivalent' });
  b.finish();
  // fhir_type date (OMOP's dates; the JS builder writes no such type)
  const Database = require('../../library/sql/better-sqlite3');
  const db = new Database(file);
  db.prepare("UPDATE property SET fhir_type = 'date' WHERE code = 'valid-start-date'").run();
  db.close();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-used-'));
  const file = path.join(dir, 'vocab.db');
  build(file, true);
  build(path.join(dir, 'plain.db'), false);
  app = await getTestApp();
  tx = getTxModule();
  factory = await loadSqliteV2Factory(tx.i18n, file);
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(URI + '|20240101', factory);
}, 60000);

afterAll(async () => {
  factory.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function translate(system, code, target) {
  const res = await request(app).post('/tx/r5/ConceptMap/$translate').send({ resourceType: 'Parameters', parameter: [
    { name: 'system', valueUri: system }, { name: 'sourceCode', valueCode: code }, { name: 'targetSystem', valueUri: target }] });
  expect(res.status).toBe(200);
  const ps = res.body.parameter || [];
  return {
    result: (ps.find((p) => p.name === 'result') || {}).valueBoolean,
    usedSystem: ps.filter((p) => p.name === 'used-system').map((p) => p.valueUri),
    usedMap: ps.filter((p) => p.name === 'used-conceptmap').map((p) => p.valueUri),
    matches: ps.filter((p) => p.name === 'match').map((m) => m.part.find((x) => x.name === 'concept').valueCoding),
  };
}

test('the file loads: implicitMaps.used is read, not refused', () => {
  expect(factory.store.implicitMapsSpec.used).toBe('to-');
});

test('a translation reports the map as {base}{used}{key}|{version}, the target with the source concept\'s display', async () => {
  const r = await translate(URI, '100', TARGET);
  expect(r.result).toBe(true);
  expect(r.usedMap).toEqual([BASE + 'to-777|20240101']);
  expect(r.matches).toEqual([{ system: TARGET, code: 'T1', display: 'Thing one' }]);
});

test('the map is offered whether or not it translates the code: a code without a row, and the reverse direction', async () => {
  const none = await translate(URI, '200', TARGET);
  expect(none.result).toBe(false);
  expect(none.usedSystem).toEqual([URI + '|20240101']);
  expect(none.matches).toEqual([]);
  const back = await translate(TARGET, 'T1', URI);
  expect(back.result).toBe(false);
  expect(back.usedSystem).toEqual([URI + '|20240101']);
  expect(back.matches).toEqual([]);
});

test('with used: findImplicitConceptMap refuses URL lookup (HTTP 404 on $translate by url)', async () => {
  expect(await factory.findImplicitConceptMap(BASE + '777', null)).toBeNull();
  expect(await factory.findImplicitConceptMap(BASE + '777', '20240101')).toBeNull();
  expect(await factory.findImplicitConceptMap(BASE + 'to-777', null)).toBeNull();
  const res = await request(app).post('/tx/r5/ConceptMap/$translate').send({ resourceType: 'Parameters', parameter: [
    { name: 'url', valueUri: BASE + '777' },
    { name: 'system', valueUri: URI },
    { name: 'sourceCode', valueCode: '100' },
  ] });
  expect(res.status).toBe(404);
});

test('without used: the map is offered only where it translates, named by its own URL, and resolved by URL', async () => {
  const plain = await loadSqliteV2Factory(tx.i18n, path.join(dir, 'plain.db'));
  try {
    const maps = [];
    await plain.findImplicitConceptMaps(maps, URI, null, TARGET, '200');
    expect(maps).toEqual([]);
    await plain.findImplicitConceptMaps(maps, TARGET, null, URI, 'T1');
    expect(maps).toEqual([]);
    await plain.findImplicitConceptMaps(maps, URI, null, TARGET, '100');
    expect(maps.map((m) => m.url)).toEqual([BASE + '777']);
    const byUrl = await plain.findImplicitConceptMap(BASE + '777', null);
    expect(byUrl && byUrl.url).toBe(BASE + '777');
    expect(await plain.findImplicitConceptMap(BASE + '777', '20240101')).toBeTruthy();
    expect(await plain.findImplicitConceptMap(BASE + '777', '99999999')).toBeNull();
  } finally {
    plain.store.close();
  }
});

test('a literal of fhir_type date is reported as a dateTime (as cs-omop.js reports valid-start-date)', async () => {
  const res = await request(app).post('/tx/r5/CodeSystem/$lookup').send({ resourceType: 'Parameters', parameter: [
    { name: 'system', valueUri: URI }, { name: 'code', valueCode: '100' }] });
  expect(res.status).toBe(200);
  const p = res.body.parameter.find((x) => x.name === 'property' && x.part[0].valueCode === 'valid-start-date');
  expect(p.part[1]).toEqual({ name: 'value', valueDateTime: '1970-01-01' });
});
