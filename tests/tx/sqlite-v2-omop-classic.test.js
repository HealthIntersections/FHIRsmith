'use strict';

// Classic OMOP db -> terminology file (import-omop-v2-classic.module.js): convert a copy of the
// OMOP fixture (tx/data/omop-fragment.db), then ask the classic provider (tx/cs/cs-omop.js) and the
// sqlite-v2 provider the same questions over HTTP and compare the answers. Two relationship rows
// are added to the copy so that one concept has a reverse relationship whose concept sorts before
// a forward target (cs-omop.js lists the forward ones first). The one answer the file does not
// reproduce: cs-omop.js's $lookup also lists each synonym a second time, as a `designation` with
// a part `code` = `synonym` (not a designation's shape); those are left out of the comparison.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const Database = require('../../library/sql/better-sqlite3');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { OMOPServicesFactory } = require('../../tx/cs/cs-omop');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { importOmopV2FromClassic } = require('../../tx/importers/import-omop-v2-classic.module');

const URI = 'https://fhir-terminology.ohdsi.org';
const VALID = '3000483';      // Measurement, standard, 4 synonyms
const DELETED = '40485492';   // invalid_reason D
const UPDATED = '44790758';   // invalid_reason U
const CONDITION = '193250';   // Condition, standard, 8 synonyms (English and Spanish)
const IS_A = 44818821;
const SUBSUMES = 44818723;

let app, tx, dir, summary, classic, v2;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'omop-from-classic-'));
  const src = path.join(dir, 'classic.db');
  fs.copyFileSync(path.resolve(__dirname, '../../tx/data/omop-fragment.db'), src);
  const db = new Database(src);
  const add = db.prepare('INSERT INTO ConceptRelationships (concept_id_1, concept_id_2, relationship_id) VALUES (?, ?, ?)');
  add.run(Number(VALID), Number(UPDATED), IS_A);         // forward, target 44790758
  add.run(Number(CONDITION), Number(VALID), SUBSUMES);   // reverse for VALID: Is a 193250
  db.close();
  summary = await importOmopV2FromClassic({ source: src, dest: path.join(dir, 'omop.db'), overwrite: true, log: () => {} });
  app = await getTestApp();
  tx = getTxModule();
  classic = new OMOPServicesFactory(tx.i18n, src, { readOnly: true });
  await classic.load();
  v2 = await loadSqliteV2Factory(tx.i18n, path.join(dir, 'omop.db'));
}, 120000);

afterAll(async () => {
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.delete(URI);
  p.codeSystemFactories.delete(`${URI}|${classic.version()}`);
  await classic.close();
  v2.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

/** the answer, keys sorted, without dates, ids, expansion identifiers and cs-omop.js's second listing of each synonym */
function normal(x) {
  if (Array.isArray(x)) {
    return x.filter((p) => !(p && p.name === 'designation' && p.part && p.part[0].name === 'code')).map(normal);
  }
  if (x && typeof x === 'object') {
    return Object.fromEntries(Object.keys(x).filter((k) => !['date', 'timestamp', 'id', 'identifier', 'meta'].includes(k)).sort().map((k) => [k, normal(x[k])]));
  }
  return x;
}

async function ask(factory, op, parameter) {
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(`${URI}|${factory.version()}`, factory);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  const r = await request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
  return { status: r.status, body: normal(r.body) };
}

async function same(op, parameter) {
  const a = await ask(classic, op, parameter);
  const b = await ask(v2, op, parameter);
  expect(b).toEqual(a);
  return b;
}

const sys = { name: 'system', valueUri: URI };
const vsUrl = (d) => ({ name: 'url', valueUri: `${URI}/ValueSet/${d}` });

test('the converted file: every concept, the version from the OMOP Extension vocabulary', () => {
  expect(summary.concepts).toBe(1146);
  expect(summary.importer.notLocatable).toBe(0);
  expect(v2.version()).toBe('20240716');
  expect(v2.version()).toBe(classic.version());
});

test.each([VALID, DELETED, UPDATED, CONDITION, '33'])('$lookup %s as cs-omop.js', async (code) => {
  const r = await same('CodeSystem/$lookup', [sys, { name: 'code', valueCode: code }]);
  expect(r.status).toBe(200);
  await same('CodeSystem/$lookup', [sys, { name: 'code', valueCode: code }, { name: 'property', valueCode: '*' }]);
});

test('$lookup lists forward relationships before reverse ones', async () => {
  const r = await same('CodeSystem/$lookup', [sys, { name: 'code', valueCode: VALID }]);
  const rel = r.body.parameter.filter((p) => p.name === 'property' && p.part[1].valueCoding).map((p) => `${p.part[0].valueCode} ${p.part[1].valueCoding.code}`);
  expect(rel.slice(-2)).toEqual([`Is a ${UPDATED}`, `Is a ${CONDITION}`]);
});

test('$validate-code: valid, inactive (D and U), a synonym display, a wrong display, unknown codes', async () => {
  for (const code of [VALID, DELETED, UPDATED, '999999999', '03000483']) {
    const r = await same('CodeSystem/$validate-code', [{ name: 'url', valueUri: URI }, { name: 'code', valueCode: code }]);
    expect(r.status).toBe(200);
  }
  const syn = new Database(path.join(dir, 'classic.db'), { readonly: true });
  const text = syn.prepare('SELECT concept_synonym_name FROM ConceptSynonyms WHERE concept_id = ? LIMIT 1').pluck().get(Number(CONDITION));
  syn.close();
  await same('CodeSystem/$validate-code', [{ name: 'url', valueUri: URI }, { name: 'code', valueCode: CONDITION }, { name: 'display', valueString: text }]);
  await same('CodeSystem/$validate-code', [{ name: 'url', valueUri: URI }, { name: 'code', valueCode: CONDITION }, { name: 'display', valueString: 'wrong' }]);
});

test('the domain filter: implicit value sets, membership, expansions', async () => {
  for (const code of [VALID, CONDITION, DELETED, '999999999']) {
    await same('ValueSet/$validate-code', [vsUrl('Measurement'), sys, { name: 'code', valueCode: code }]);
  }
  for (const d of ['Condition', 'Drug', 'Measurement', 'drug', 'Nope']) {
    const r = await same('ValueSet/$expand', [vsUrl(d), { name: 'includeDesignations', valueBoolean: true }, { name: 'property', valueString: '*' }]);
    expect(r.status).toBe(200);
  }
  const r = await same('ValueSet/$expand', [{ name: 'url', valueUri: `${URI}/ValueSet` }]);
  expect(r.status).toBe(400);
});

test('a whole-system expansion is refused, but counted', async () => {
  const whole = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI }] } };
  const r = await same('ValueSet/$expand', [{ name: 'valueSet', resource: whole }]);
  expect(r.status).toBe(422);
  const c = await same('ValueSet/$expand', [{ name: 'valueSet', resource: whole }, { name: 'count', valueInteger: 0 }]);
  expect(c.body.expansion.total).toBe(1146);
});

test('$translate to the concept\'s vocabulary, and to another', async () => {
  for (const t of ['http://loinc.org', 'http://snomed.info/sct']) {
    await same('ConceptMap/$translate', [{ name: 'sourceSystem', valueUri: URI }, { name: 'sourceCode', valueCode: VALID }, { name: 'targetSystem', valueUri: t }]);
  }
});

test('a version that does not match the classic db is refused', async () => {
  await expect(importOmopV2FromClassic({ source: path.join(dir, 'classic.db'), dest: path.join(dir, 'x.db'), version: '20990101', overwrite: true, log: () => {} }))
    .rejects.toThrow(/classic db says 20240716/);
});
