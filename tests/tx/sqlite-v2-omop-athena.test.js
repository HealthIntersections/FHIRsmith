'use strict';

// Athena OMOP download -> terminology file (import-omop-v2.module.js), and OMOP's own maps.
// The OMOP fixture (tx/data/omop-fragment.db) is written out as an Athena download, with two Maps
// to predicates in CONCEPT_RELATIONSHIP_METADATA (and the same in a copy of the classic db), and
// imported both ways: the two files must be the same. Then the maps the Maps to rows make are
// asked for over HTTP: OMOP to OMOP (maps-to, maps-to-value), and between two vocabularies through
// OMOP (ICD-10-CM to SNOMED CT, LOINC to SNOMED CT).

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const Database = require('../../library/sql/better-sqlite3');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { importOmopV2FromClassic } = require('../../tx/importers/import-omop-v2-classic.module');
const { importOmopV2FromAthena } = require('../../tx/importers/import-omop-v2.module');
const { diffFiles } = require('../../tx/importers/sqlite-v2/diff');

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

/** the classic db as an Athena download (tab-separated, names for keys) */
function writeAthena(classic, out) {
  fs.mkdirSync(out);
  const db = new Database(classic, { readonly: true });
  const write = (name, cols, rows) => {
    const text = [cols.join('\t'), ...rows.map((r) => cols.map((c) => (r[c] == null ? '' : String(r[c]))).join('\t'))].join('\n') + '\n';
    fs.writeFileSync(path.join(out, `${name}.csv`), text);
  };
  write('VOCABULARY', ['vocabulary_id', 'vocabulary_name', 'vocabulary_reference', 'vocabulary_version', 'vocabulary_concept_id'],
    db.prepare('SELECT * FROM Vocabularies ORDER BY rowid').all());
  write('DOMAIN', ['domain_id', 'domain_name', 'domain_concept_id'], db.prepare('SELECT * FROM Domains ORDER BY rowid').all());
  write('CONCEPT_CLASS', ['concept_class_id', 'concept_class_name', 'concept_class_concept_id'], db.prepare('SELECT * FROM ConceptClasses ORDER BY rowid').all());
  write('RELATIONSHIP', ['relationship_id', 'relationship_name', 'is_hierarchical', 'defines_ancestry', 'reverse_relationship_id', 'relationship_concept_id'],
    db.prepare('SELECT * FROM Relationships ORDER BY rowid').all());
  write('CONCEPT', ['concept_id', 'concept_name', 'domain_id', 'vocabulary_id', 'concept_class_id', 'standard_concept', 'concept_code',
    'valid_start_date', 'valid_end_date', 'invalid_reason'],
  db.prepare(`SELECT c.concept_id, c.concept_name, d.domain_id, v.vocabulary_id, x.concept_class_id, c.standard_concept, c.concept_code,
      c.valid_start_date, c.valid_end_date, c.invalid_reason FROM Concepts c LEFT JOIN Domains d ON d.domain_concept_id = c.domain_id
      LEFT JOIN Vocabularies v ON v.vocabulary_concept_id = c.vocabulary_id LEFT JOIN ConceptClasses x ON x.concept_class_concept_id = c.concept_class_id
      ORDER BY c.rowid`).all());
  write('CONCEPT_SYNONYM', ['concept_id', 'concept_synonym_name', 'language_concept_id'], db.prepare('SELECT * FROM ConceptSynonyms ORDER BY rowid').all());
  write('CONCEPT_RELATIONSHIP', ['concept_id_1', 'concept_id_2', 'relationship_id', 'valid_start_date', 'valid_end_date', 'invalid_reason'],
    db.prepare(`SELECT r.concept_id_1, r.concept_id_2, l.relationship_id, r.valid_start_date, r.valid_end_date, r.invalid_reason
      FROM ConceptRelationships r JOIN Relationships l ON l.relationship_concept_id = r.relationship_id ORDER BY r.rowid`).all());
  // CONCEPT_ANCESTOR: the transitive closure of Is a (the fixture has no ancestor table)
  const parents = new Map();
  for (const r of db.prepare(`SELECT r.concept_id_1 c, r.concept_id_2 p FROM ConceptRelationships r
      JOIN Relationships l ON l.relationship_concept_id = r.relationship_id WHERE l.relationship_id = 'Is a'`).all()) {
    if (!parents.has(r.c)) parents.set(r.c, []);
    parents.get(r.c).push(r.p);
  }
  const ancestorRows = [];
  for (const c of parents.keys()) {
    const seen = new Set();
    const walk = (x) => { for (const p of parents.get(x) || []) if (!seen.has(p)) { seen.add(p); walk(p); } };
    walk(c);
    for (const a of seen) ancestorRows.push({ ancestor_concept_id: a, descendant_concept_id: c, min_levels_of_separation: 1, max_levels_of_separation: 1 });
  }
  write('CONCEPT_ANCESTOR', ['ancestor_concept_id', 'descendant_concept_id', 'min_levels_of_separation', 'max_levels_of_separation'], ancestorRows);
  write('CONCEPT_RELATIONSHIP_METADATA', ['concept_id_1', 'concept_id_2', 'relationship_id', 'relationship_predicate_id', 'relationship_group',
    'mapping_source', 'confidence', 'mapping_tool', 'mapper', 'reviewer'],
  METADATA.map(([a, b, r, p]) => ({ concept_id_1: a, concept_id_2: b, relationship_id: r, relationship_predicate_id: p })));
  db.close();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'omop-athena-'));
  const classic = path.join(dir, 'classic.db');
  fs.copyFileSync(path.resolve(__dirname, '../../tx/data/omop-fragment.db'), classic);
  writeAthena(classic, path.join(dir, 'athena'));
  const db = new Database(classic);
  db.exec('CREATE TABLE ConceptRelationshipMetadata (concept_id_1 bigint, concept_id_2 bigint, relationship_id varchar(20), relationship_predicate_id varchar(20))');
  const add = db.prepare('INSERT INTO ConceptRelationshipMetadata VALUES (?, ?, ?, ?)');
  for (const m of METADATA) add.run(...m);
  db.close();
  await importOmopV2FromClassic({ source: classic, dest: path.join(dir, 'from-classic.db'), overwrite: true, log: () => {} });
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

test('the download makes the same file as the classic db', () => {
  expect(summary.concepts).toBe(1146);
  expect(summary.importer.notLocatable).toBe(0);
  expect(summary.staged).toEqual({ conceptsWithUnknownKeys: 0, relationshipsWithUnknownName: 0 });
  expect(v2.version()).toBe('20240716');
  const r = diffFiles(path.join(dir, 'omop.db'), path.join(dir, 'from-classic.db'));
  for (const [table, f] of Object.entries(r.facts)) {
    expect({ table, onlyA: f.onlyA, onlyB: f.onlyB }).toEqual({ table, onlyA: 0, onlyB: 0 });
  }
  expect(r.sets.identicalNumbering).toBe(true);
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

test('the maps are found by URL', async () => {
  const r = await translate([{ name: 'url', valueUri: `${CM}44819098-maps-to-44819097` }, { name: 'sourceSystem', valueUri: ICD10CM }, { name: 'sourceCode', valueCode: 'Z82.4' }]);
  expect(r.matches.map((m) => m.code)).toEqual(['266894000']);
  const w = await translate([{ name: 'url', valueUri: `${CM}maps-to` }, { name: 'sourceSystem', valueUri: URI }, { name: 'sourceCode', valueCode: LOINC_42570 }]);
  expect(w.matches.map((m) => m.code)).toEqual(['4208938']);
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
