'use strict';

// OMOP vocabulary download from Athena (athena.ohdsi.org: a folder of tab-separated files, CDM v5)
// -> a terminology file. The files are staged as the classic OMOP db (the tables tx/cs/cs-omop.js
// reads), next to the destination, and the file is built from that (buildOmopV2, below). The stage
// goes when the import ends.
//   VOCABULARY, DOMAIN, CONCEPT_CLASS, RELATIONSHIP   Vocabularies, Domains, ConceptClasses,
//                  Relationships, as they are
//   CONCEPT        Concepts, in the file's order; domain, vocabulary and concept class as the keys
//                  of the rows above (a name none of them has: NULL, so the concept is left out)
//   CONCEPT_SYNONYM  ConceptSynonyms
//   CONCEPT_RELATIONSHIP  ConceptRelationships, relationship_id as its Relationships key (a name
//                  Relationships doesn't have: the row is left out)
//   CONCEPT_RELATIONSHIP_METADATA (when there)  ConceptRelationshipMetadata: the predicate of a
//                  Maps to row
// Not read: CONCEPT_ANCESTOR (except for a cut, below), CONCEPT_METADATA, DRUG_STRENGTH,
// PACK_CONTENT (cs-omop.js reads none of them), and CONCEPT_CPT4 (CPT4 without names: Athena's
// cpt4.jar, run with a UMLS key, adds the CPT4 concepts to CONCEPT with their names; without it the
// file has no CPT4 concepts).
//
// With a seed list (--seeds), the file is a cut of the release: the seeds, closed as the OMOP test
// extract's generator closes them (make-omop-subset.py in the tx-ecosystem IG's tx-source/omop;
// cutStage below), so the file is the one the extract's Athena bundle makes. Its version is then a
// label (-v: 20260829-test for the tx-ecosystem tests), not the release's.
//
// The file is built from the stage (buildOmopV2) so that it answers as cs-omop.js, the classic OMOP
// provider it replaced (removed in 1.2.2; `cs-omop.js` below is how that provider answered), did.
// What is read from the stage, and how it maps:
//   Concepts       concepts: code = concept_id (as text), display = concept_name. Only concepts that
//                  cs-omop.js can locate (its domain, concept class and vocabulary are in Domains,
//                  ConceptClasses and Vocabularies); the others are counted and left out. The
//                  stored order (ix_order rank / ids) is the table's rowid order: the order of a
//                  domain filter (cs-omop.js reads Concepts by the domain index).
//                  Literals, as cs-omop.js's $lookup lists them (lookup_rank in that order):
//                  domain-id, concept-class-id, vocabulary-id (the names from those tables),
//                  standard-concept (S, C, else NS), concept-class-concept-id, domain-concept-id,
//                  vocabulary-concept-id (the keys), valid-start-date and valid-end-date (YYYYMMDD
//                  written YYYY-MM-DD; fhir_type date, reported as a dateTime), invalid-reason (when
//                  set). conceptStatus: every invalid_reason value of the release is inactive (cs-omop.js:
//                  a concept with an invalid_reason is inactive; status text `inactive`).
//                  source-concept-code: a mapping row (the concept's concept_code in the system of
//                  its vocabulary, for the vocabularies cs-omop.js has a URI for); the same rows are
//                  the implicit maps `to-<vocabulary_concept_id>` (forward only, the target Coding's
//                  display the OMOP concept's, as cs-omop.js translates).
//   ConceptSynonyms  items without a use, language from the language concept's name (English en,
//                  Spanish es, any other en); a synonym whose language concept is not in Concepts is
//                  left out (cs-omop.js joins it). The display is not stored as an item: the display
//                  designation (listed first, as in every sqlite-v2 file) stands for cs-omop.js's.
//   ConceptRelationships  links between concepts cs-omop.js can locate, one link property per
//                  relationship_id (Relationships), the target reported as a Coding with its
//                  display: forward rows (concept_id_1 -> concept_id_2 under relationship_id), then
//                  reverse rows (concept_id_2 -> concept_id_1 under reverse_relationship_id) where
//                  concept_id_1 is no forward target of concept_id_2. link.seq is cs-omop.js's
//                  $lookup order: forward rows by target then relationship key, then reverse rows
//                  the same way.
//   Vocabularies   the version: the release, the date in the `None` vocabulary's vocabulary_version
//                  (`v5.0 29-AUG-26` -> 20260829); without one, the last word of `OMOP Extension`'s.
// The FHIR reading: the filter `domain =` (standard concepts of the domain, exact name); implicit
// value sets `.../ValueSet` and `.../ValueSet/<domain>`; whole-system expansion refused; no text
// search; $lookup name is the title; filter messages as cs-omop.js.
//   Maps to, Maps to value  (ConceptRelationships rows of those relationships, other than a concept to
//                  itself; not in cs-omop.js): mapping rows to this system under the internal
//                  properties maps-to and maps-to-value, the target's display stored; the
//                  equivalence from ConceptRelationshipMetadata's relationship_predicate_id where the
//                  download has that file (exactMatch equivalent, broadMatch wider, narrowMatch narrower),
//                  else relatedto. They are the maps `maps-to` and `maps-to-value` (OMOP to OMOP,
//                  implicitMaps.within), and the maps `<key>-maps-to-<key>` between two of the
//                  vocabularies above (implicitMaps.through: a code to the concept it is the
//                  source-concept-code of, its Maps to targets, and their codes in the other one).
// Not in the file: the ConceptMap resources cs-omop.js lists (`to-<key>`, `from-<key>`; the file
// offers the maps by system only, as cs-omop.js's implicit maps).

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');
const { writeOrderArray } = require('./sqlite-v2/indexes');

/** the classic db's tables (tx/data/omop-fragment.db), and the metadata the Maps to rows read */
const STAGE_SCHEMA = `
CREATE TABLE Relationships (relationship_concept_id bigint NOT NULL PRIMARY KEY, relationship_id varchar(20), relationship_name varchar(116),
  is_hierarchical int, defines_ancestry int, reverse_relationship_id varchar(45));
CREATE TABLE Vocabularies (vocabulary_concept_id bigint NOT NULL PRIMARY KEY, vocabulary_id varchar(20), vocabulary_name varchar(103),
  vocabulary_reference varchar(142), vocabulary_version varchar(108));
CREATE TABLE Domains (domain_concept_id bigint NOT NULL PRIMARY KEY, domain_id varchar(19), domain_name varchar(101));
CREATE TABLE ConceptClasses (concept_class_concept_id bigint NOT NULL PRIMARY KEY, concept_class_id varchar(20), concept_class_name varchar(99));
CREATE TABLE Concepts (concept_id bigint NOT NULL PRIMARY KEY, concept_name varchar(255), domain_id bigint, vocabulary_id bigint,
  concept_class_id bigint, standard_concept varchar(1), concept_code varchar(50), valid_start_date date, valid_end_date date, invalid_reason varchar(1));
CREATE TABLE ConceptSynonyms (concept_id bigint NOT NULL, concept_synonym_name varchar(1000), language_concept_id bigint);
CREATE TABLE ConceptRelationships (concept_id_1 bigint NOT NULL, concept_id_2 bigint NOT NULL, relationship_id bigint NOT NULL,
  valid_start_date date, valid_end_date date, invalid_reason varchar(1));
CREATE TABLE ConceptRelationshipMetadata (concept_id_1 bigint NOT NULL, concept_id_2 bigint NOT NULL, relationship_id varchar(20),
  relationship_predicate_id varchar(20));
`;
const STAGE_INDEXES = `
CREATE INDEX SynonymId ON ConceptSynonyms (concept_id);
CREATE INDEX Forward ON ConceptRelationships (concept_id_1, concept_id_2, relationship_id);
CREATE INDEX Reverse ON ConceptRelationships (concept_id_2, concept_id_1, relationship_id);
CREATE INDEX MetadataPair ON ConceptRelationshipMetadata (concept_id_1, concept_id_2);
`;

const REQUIRED = ['VOCABULARY', 'DOMAIN', 'CONCEPT_CLASS', 'RELATIONSHIP', 'CONCEPT', 'CONCEPT_SYNONYM', 'CONCEPT_RELATIONSHIP'];
const METADATA = 'CONCEPT_RELATIONSHIP_METADATA';

/** the download's file of a table: <NAME>.csv, any case */
function fileOf(dir, name) {
  const want = `${name}.csv`.toLowerCase();
  const f = fs.readdirSync(dir).find((e) => e.toLowerCase() === want);
  return f ? path.join(dir, f) : null;
}

/**
 * fn(row) for each row of a tab-separated file, row: column name -> text ('' for an empty field)
 * @returns {Promise<number>} the rows read
 */
async function eachRow(file, fn) {
  const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  let cols = null, n = 0;
  for await (const line of rl) {
    if (cols === null) {
      cols = (line.charCodeAt(0) === 0xFEFF ? line.substring(1) : line).split('\t').map((c) => c.trim().toLowerCase());
      continue;
    }
    if (line === '') continue;
    const v = line.split('\t');
    const row = {};
    for (let i = 0; i < cols.length; i++) row[cols[i]] = v[i] ?? '';
    fn(row);
    n++;
  }
  return n;
}

/** the vocabularies a cut leaves out unless a seed names the concept (the extract's --exclude-vocabularies) */
const CUT_EXCLUDED_VOCABULARIES = ['SPL', 'NDC'];

/**
 * A seed list: one concept_id per line, `#` starts a comment (the extract's omop-seeds.txt)
 * @returns {number[]} the seeds, in the list's order
 */
function readSeeds(file) {
  const seeds = [];
  const seen = new Set();
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const hash = raw.indexOf('#');
    const id = (hash < 0 ? raw : raw.substring(0, hash)).trim();
    if (id === '') continue;
    if (![...id].every((ch) => ch >= '0' && ch <= '9')) throw new Error(`seed line not a concept_id: ${raw.trim()}`);
    if (seen.has(id)) throw new Error(`duplicate seed: ${id}`);
    seen.add(id);
    seeds.push(Number(id));
  }
  if (!seeds.length) throw new Error(`no seeds in ${file}`);
  return seeds;
}

/**
 * Cut the stage down to the closure of the seeds, as make-omop-subset.py does (its rules, by number):
 *  1 the seeds; 2 the CONCEPT_ANCESTOR ancestors of each concept added, except those reached only by
 *  Mapped from; 4 the Maps to targets of the seeds and of the Mapped from sources, and the Mapped
 *  from sources of the seeds (lowest concept_id first); 2 and 4 to a fixed point; 5 and 6 the
 *  concepts behind every domain, vocabulary, concept class and relationship, and the language
 *  concepts of the synonyms of the concepts included. Then the concepts CONCEPT doesn't have go; a
 *  concept reached only by Mapped from goes when its invalid_reason is U or its name begins with
 *  "Retired" or has "do not use" in it; a concept of SPL or NDC goes unless it is a seed. 3 the
 *  relationships between two concepts left, and the synonyms of the concepts left. The concepts
 *  are kept in concept_id order, the synonyms in (concept_id, name) order, as the extract writes them.
 * @returns {object} counts: seeds, concepts, by origin, and what went
 */
function cutStage(db, seeds, log) {
  const relKey = (name) => db.prepare('SELECT relationship_concept_id FROM Relationships WHERE relationship_id = ?').pluck().get(name);
  const mapsTo = relKey('Maps to'), mappedFrom = relKey('Mapped from');
  const ancestorsOf = db.prepare('SELECT ancestor_concept_id FROM ConceptAncestors WHERE descendant_concept_id = ?').pluck();
  const related = db.prepare('SELECT concept_id_2 FROM ConceptRelationships WHERE concept_id_1 = ? AND relationship_id = ?').pluck();
  const origin = new Map(seeds.map((id) => [id, 'seed']));
  const seedSet = new Set(seeds);
  let frontier = [...seeds];
  for (let iteration = 1; frontier.length; iteration++) {
    const added = [];
    const add = (id, why) => { if (!origin.has(id)) { origin.set(id, why); added.push(id); } };
    for (const id of frontier) {
      if (origin.get(id) !== 'mapped-from') for (const a of ancestorsOf.all(id)) add(a, 'ancestor');
    }
    for (const id of frontier) {
      const why = origin.get(id);
      if (why === 'seed' || why === 'mapped-from') for (const t of related.all(id, mapsTo)) add(t, 'maps-to');
    }
    for (const id of frontier) {
      if (seedSet.has(id)) for (const f of [...new Set(related.all(id, mappedFrom))].sort((a, b) => a - b)) add(f, 'mapped-from');
    }
    log(`  cut, iteration ${iteration}: +${added.length} concepts`);
    frontier = added;
  }
  const extra = [
    ...db.prepare('SELECT domain_concept_id FROM Domains').pluck().all(), ...db.prepare('SELECT vocabulary_concept_id FROM Vocabularies').pluck().all(),
    ...db.prepare('SELECT concept_class_concept_id FROM ConceptClasses').pluck().all(), ...db.prepare('SELECT relationship_concept_id FROM Relationships').pluck().all(),
  ];
  db.exec('CREATE TEMP TABLE Included (id INTEGER PRIMARY KEY)');
  const inc = db.prepare('INSERT OR IGNORE INTO temp.Included VALUES (?)');
  db.exec('BEGIN');
  for (const id of origin.keys()) inc.run(id);
  db.exec('COMMIT');
  extra.push(...db.prepare('SELECT DISTINCT language_concept_id FROM ConceptSynonyms WHERE concept_id IN (SELECT id FROM temp.Included) AND language_concept_id IS NOT NULL').pluck().all());
  for (const id of extra) if (!origin.has(id)) origin.set(id, 'metadata');

  // the concepts CONCEPT has; then the exclusions
  const excluded = new Set(CUT_EXCLUDED_VOCABULARIES.map((v) => db.prepare('SELECT vocabulary_concept_id FROM Vocabularies WHERE vocabulary_id = ?').pluck().get(v)).filter((k) => k != null));
  const row = db.prepare('SELECT concept_name, vocabulary_id, invalid_reason FROM Concepts WHERE concept_id = ?');
  const counts = { seeds: seeds.length, missing: 0, placeholders: 0, excludedVocabularies: 0, byOrigin: {} };
  const missingSeeds = [];
  const keep = [];
  for (const [id, why] of origin) {
    const c = row.get(id);
    if (!c) { counts.missing++; if (why === 'seed') missingSeeds.push(id); continue; }
    const name = c.concept_name || '';
    if (why === 'mapped-from' && (c.invalid_reason === 'U' || name.startsWith('Retired') || name.includes('do not use'))) { counts.placeholders++; continue; }
    if (why !== 'seed' && excluded.has(c.vocabulary_id)) { counts.excludedVocabularies++; continue; }
    keep.push(id);
    counts.byOrigin[why] = (counts.byOrigin[why] || 0) + 1;
  }
  if (missingSeeds.length) throw new Error(`seeds not in this release: ${missingSeeds.join(', ')}`);
  db.exec('DELETE FROM temp.Included; BEGIN');
  for (const id of keep) inc.run(id);
  db.exec('COMMIT');
  counts.concepts = keep.length;

  // the stage keeps only the cut
  db.exec(`DROP TABLE ConceptAncestors;
    ALTER TABLE Concepts RENAME TO ConceptsAll;
    CREATE TABLE Concepts (concept_id bigint NOT NULL PRIMARY KEY, concept_name varchar(255), domain_id bigint, vocabulary_id bigint,
      concept_class_id bigint, standard_concept varchar(1), concept_code varchar(50), valid_start_date date, valid_end_date date, invalid_reason varchar(1));
    INSERT INTO Concepts SELECT * FROM ConceptsAll WHERE concept_id IN (SELECT id FROM temp.Included) ORDER BY concept_id;
    DROP TABLE ConceptsAll;
    ALTER TABLE ConceptSynonyms RENAME TO ConceptSynonymsAll;
    CREATE TABLE ConceptSynonyms (concept_id bigint NOT NULL, concept_synonym_name varchar(1000), language_concept_id bigint);
    INSERT INTO ConceptSynonyms SELECT * FROM ConceptSynonymsAll WHERE concept_id IN (SELECT id FROM temp.Included) ORDER BY concept_id, concept_synonym_name;
    DROP TABLE ConceptSynonymsAll;
    DROP INDEX RelationshipFrom;
    ALTER TABLE ConceptRelationships RENAME TO ConceptRelationshipsAll;
    CREATE TABLE ConceptRelationships (concept_id_1 bigint NOT NULL, concept_id_2 bigint NOT NULL, relationship_id bigint NOT NULL,
      valid_start_date date, valid_end_date date, invalid_reason varchar(1));
    INSERT INTO ConceptRelationships SELECT * FROM ConceptRelationshipsAll
      WHERE concept_id_1 IN (SELECT id FROM temp.Included) AND concept_id_2 IN (SELECT id FROM temp.Included) ORDER BY rowid;
    DROP TABLE ConceptRelationshipsAll;
    DROP TABLE temp.Included;`);
  log(`  cut: ${counts.concepts.toLocaleString()} concepts from ${seeds.length} seeds (${JSON.stringify(counts.byOrigin)}); left out ${counts.missing} not in CONCEPT, ${counts.placeholders} placeholder Mapped from sources, ${counts.excludedVocabularies} of ${CUT_EXCLUDED_VOCABULARIES.join(', ')}`);
  return counts;
}

const orNull = (v) => (v === undefined || v === '' ? null : v);
const intOrNull = (v) => (v === undefined || v === '' ? null : Number(v));

/**
 * Stage the download as a classic OMOP db
 * @param {string} dir - the download's folder
 * @param {string} stage - the db to write
 * @param {function(string)} log
 * @param {number[]} [seeds] - cut the release to the closure of these (cutStage)
 * @returns {Promise<{files: string[], stats: object}>} the files read, and what was left out
 */
async function stageAthena(dir, stage, log, seeds = null) {
  const db = new Database(stage);
  const stats = { conceptsWithUnknownKeys: 0, relationshipsWithUnknownName: 0 };
  const files = [];
  try {
    db.exec('PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF;');
    db.exec(STAGE_SCHEMA);
    const load = async (name, sql, rowOf) => {
      const file = fileOf(dir, name);
      files.push(file);
      const ins = db.prepare(sql);
      let pending = 0;
      db.exec('BEGIN');
      const n = await eachRow(file, (r) => {
        const values = rowOf(r);
        if (values === null) return;
        ins.run(...values);
        if (++pending >= 100000) { db.exec('COMMIT; BEGIN'); pending = 0; }
      });
      db.exec('COMMIT');
      log(`  ${name}: ${n.toLocaleString()} rows`);
    };
    const keys = { domain: new Map(), vocabulary: new Map(), cls: new Map(), relationship: new Map() };
    await load('VOCABULARY', 'INSERT INTO Vocabularies VALUES (?, ?, ?, ?, ?)', (r) => {
      keys.vocabulary.set(r.vocabulary_id, Number(r.vocabulary_concept_id));
      return [Number(r.vocabulary_concept_id), r.vocabulary_id, orNull(r.vocabulary_name), orNull(r.vocabulary_reference), orNull(r.vocabulary_version)];
    });
    await load('DOMAIN', 'INSERT INTO Domains VALUES (?, ?, ?)', (r) => {
      keys.domain.set(r.domain_id, Number(r.domain_concept_id));
      return [Number(r.domain_concept_id), r.domain_id, orNull(r.domain_name)];
    });
    await load('CONCEPT_CLASS', 'INSERT INTO ConceptClasses VALUES (?, ?, ?)', (r) => {
      keys.cls.set(r.concept_class_id, Number(r.concept_class_concept_id));
      return [Number(r.concept_class_concept_id), r.concept_class_id, orNull(r.concept_class_name)];
    });
    await load('RELATIONSHIP', 'INSERT INTO Relationships VALUES (?, ?, ?, ?, ?, ?)', (r) => {
      keys.relationship.set(r.relationship_id, Number(r.relationship_concept_id));
      return [Number(r.relationship_concept_id), r.relationship_id, orNull(r.relationship_name), intOrNull(r.is_hierarchical),
        intOrNull(r.defines_ancestry), orNull(r.reverse_relationship_id)];
    });
    await load('CONCEPT', 'INSERT INTO Concepts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', (r) => {
      const d = keys.domain.get(r.domain_id) ?? null, v = keys.vocabulary.get(r.vocabulary_id) ?? null, c = keys.cls.get(r.concept_class_id) ?? null;
      if (d === null || v === null || c === null) stats.conceptsWithUnknownKeys++;
      return [Number(r.concept_id), r.concept_name, d, v, c, orNull(r.standard_concept), orNull(r.concept_code),
        intOrNull(r.valid_start_date), intOrNull(r.valid_end_date), orNull(r.invalid_reason)];
    });
    await load('CONCEPT_SYNONYM', 'INSERT INTO ConceptSynonyms VALUES (?, ?, ?)', (r) => (
      [Number(r.concept_id), r.concept_synonym_name, intOrNull(r.language_concept_id)]));
    await load('CONCEPT_RELATIONSHIP', 'INSERT INTO ConceptRelationships VALUES (?, ?, ?, ?, ?, ?)', (r) => {
      const k = keys.relationship.get(r.relationship_id);
      if (k === undefined) { stats.relationshipsWithUnknownName++; return null; }
      return [Number(r.concept_id_1), Number(r.concept_id_2), k, intOrNull(r.valid_start_date), intOrNull(r.valid_end_date), orNull(r.invalid_reason)];
    });
    if (fileOf(dir, METADATA)) {
      await load(METADATA, 'INSERT INTO ConceptRelationshipMetadata VALUES (?, ?, ?, ?)', (r) => (
        r.relationship_id === 'Maps to' || r.relationship_id === 'Maps to value'
          ? [Number(r.concept_id_1), Number(r.concept_id_2), r.relationship_id, orNull(r.relationship_predicate_id)] : null));
    }
    if (seeds) {
      if (!fileOf(dir, 'CONCEPT_ANCESTOR')) throw new Error(`a cut needs CONCEPT_ANCESTOR.csv: ${dir}`);
      db.exec('CREATE TABLE ConceptAncestors (ancestor_concept_id bigint NOT NULL, descendant_concept_id bigint NOT NULL)');
      await load('CONCEPT_ANCESTOR', 'INSERT INTO ConceptAncestors VALUES (?, ?)', (r) => [Number(r.ancestor_concept_id), Number(r.descendant_concept_id)]);
      log('  indexing for the cut');
      db.exec(`CREATE INDEX AncestorsOf ON ConceptAncestors (descendant_concept_id);
        CREATE INDEX RelationshipFrom ON ConceptRelationships (concept_id_1, relationship_id)`);
      stats.cut = cutStage(db, seeds, log);
    }
    log('  indexing the stage');
    db.exec(STAGE_INDEXES);
  } finally {
    db.close();
  }
  return { files, stats };
}

const OMOP = 'https://fhir-terminology.ohdsi.org';

/** vocabulary_concept_id -> URI: cs-omop.js getUri (source-concept-code, $translate) */
const VOCAB_URI = {
  5046: 'http://hl7.org/fhir/sid/icd-9-cm',
  44819097: 'http://snomed.info/sct',
  44819098: 'http://hl7.org/fhir/sid/icd-10-cm',
  44819099: 'http://hl7.org/fhir/sid/icd-9-proc',
  44819100: 'http://www.ama-assn.org/go/cpt',
  44819101: 'http://terminology.hl7.org/CodeSystem/HCPCS-all-codes',
  44819102: 'http://loinc.org',
  44819104: 'http://www.nlm.nih.gov/research/umls/rxnorm',
  44819105: 'http://hl7.org/fhir/sid/ndc',
  44819107: 'http://unitsofmeasure.org',
  44819117: 'http://www.whocc.no/atc',
  44819137: 'http://nucc.org/provider-taxonomy',
};
/** the maps cs-omop.js offers (findImplicitConceptMaps): every vocabulary above but ICD-9-Proc */
const MAP_KEYS = [5046, 44819097, 44819098, 44819100, 44819101, 44819102, 44819104, 44819105, 44819107, 44819137, 44819117];

/** the relationships that are OMOP's own maps, and the (internal) mapping property of each */
const MAPS_TO = [['Maps to', 'maps-to'], ['Maps to value', 'maps-to-value']];
/** ConceptRelationshipMetadata relationship_predicate_id -> the R4 equivalence of a mapping row */
const PREDICATE = { exactMatch: 'equivalent', broadMatch: 'wider', narrowMatch: 'narrower' };

/** cs-omop.js getLang */
const langOf = (name) => (name === 'Spanish language' ? 'es' : 'en');

/** an 8-digit date as YYYY-MM-DD (cs-omop.js #addDateProperty) */
function dateOf(v) {
  const t = String(v);
  return /^\d{8}$/.test(t) ? `${t.substring(0, 4)}-${t.substring(4, 6)}-${t.substring(6, 8)}` : t;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const isDigits = (s) => s.length > 0 && [...s].every((ch) => ch >= '0' && ch <= '9');

/** a release word as YYYYMMDD: `29-AUG-26` (Athena's), or 8 digits (a cut's label); else null */
function releaseDate(w) {
  if (w.length === 8 && isDigits(w)) return w;
  const p = w.split('-');
  if (p.length !== 3) return null;
  const m = MONTHS.indexOf(p[1].toUpperCase());
  if (m < 0 || !isDigits(p[0]) || p[0].length > 2 || !isDigits(p[2]) || (p[2].length !== 2 && p[2].length !== 4)) return null;
  return `${p[2].length === 2 ? '20' + p[2] : p[2]}${String(m + 1).padStart(2, '0')}${p[0].padStart(2, '0')}`;
}

/**
 * The release's version: the date of the None vocabulary's vocabulary_version (`v5.0 29-AUG-26`:
 * the release Athena names, v20260829), else the last word of OMOP Extension's (which is that
 * vocabulary's own version, not the release's: it is not refreshed in every release); null if neither
 */
function releaseVersion(src) {
  const versionOf = (id) => {
    const r = src.prepare('SELECT vocabulary_version v FROM Vocabularies WHERE vocabulary_id = ?').get(id);
    return r && r.v ? String(r.v).trim() : null;
  };
  const last = (s) => s.substring(s.lastIndexOf(' ') + 1);
  const none = versionOf('None');
  const d = none ? releaseDate(last(none)) : null;
  if (d) return d;
  const ext = versionOf('OMOP Extension');
  return ext ? last(ext) : null;
}

/** the file's FHIR reading (tx/sqlite-v2/README.md); invalidReasons: the db's invalid_reason values */
function omopReading(invalidReasons) {
  const domainVs = (url, name, description, value) => ({ url, name, description, include: { filter: [{ property: 'domain', op: '=', value }] } });
  return {
    meta: {
      conceptStatus: [{ property: 'invalid-reason', values: Object.fromEntries(invalidReasons.map((v) => [v, ['inactive']])) }],
      order: { expansion: ['stored'], links: ['stored', 'property-id', 'code'] },
      version: { match: 'prefix' },
      expansionLimits: { wholeSystem: 'refuse' },
      implicitValueSets: [
        // cs-omop.js: the domain is the URL after `/ValueSet/` (none for `/ValueSet` itself)
        domainVs(`${OMOP}/ValueSet`, 'OMOPDomain', 'OMOP value set for domain ', ''),
        domainVs(`${OMOP}/ValueSet/{v}`, 'OMOPDomain{v}', 'OMOP value set for domain {v}', '{v}'),
      ],
      implicitMaps: {
        base: `${OMOP}/ConceptMap/`, maps: MAP_KEYS.map((k) => [VOCAB_URI[k], String(k)]), used: 'to-', forwardOnly: true,
        within: MAPS_TO.map(([, code]) => ({ key: code, property: code })),
        through: { key: 'maps-to', property: 'maps-to' },
      },
      compatibility: {
        lookupNameIsTitle: true,
        translationDisplayIsSourceDisplay: true,
        filterUnknownCodeMessageId: { id: 'FILTER_CODE_NOT_IN_VALUE_SET', params: ['code'] },
        filterRejectMessageId: { id: 'FILTER_CODE_NOT_IN_VALUE_SET', params: ['code'] },
      },
    },
    filters: [{ code: 'domain', operators: ['='], reads: 'domain-id', valueCase: 'exact', whereLiteral: { 'standard-concept': 'S' } }],
  };
}

/**
 * The terminology file from the stage
 * @param {Database} src - the stage (the classic OMOP db's tables)
 * @param {object} cfg { dest, version (default: the release's), versionIsLabel (the version is not checked against the release's: a cut's label), overwrite, log }
 * @param {string} importer - the importer named in the file
 * @param {string[]} sources - the files the release was read from
 */
async function buildOmopV2(src, cfg, importer, sources) {
  const log = cfg.log || console.log;
  let b = null;
  try {
    const tables = new Set(src.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
    const release = releaseVersion(src);
    const version = cfg.version || release;
    if (!version) throw new Error('no version: pass one (the download\'s VOCABULARY has no None or OMOP Extension row with a version)');
    if (cfg.version && release && cfg.version !== release && !cfg.versionIsLabel) {
      throw new Error(`version ${cfg.version} given, but the download is release ${release}`);
    }
    const invalidReasons = src.prepare("SELECT DISTINCT invalid_reason FROM Concepts WHERE invalid_reason IS NOT NULL AND invalid_reason <> '' ORDER BY 1").pluck().all().map(String);

    b = new TerminologyBuilder(cfg.dest, { overwrite: cfg.overwrite, log, importer });
    for (const f of sources) b.addSource(f);
    const title = 'OMOP Unified Vocabularies';
    b.codeSystem({
      uri: OMOP, version, name: 'OMOP_Concepts', title, description: `OMOP Concepts, release ${version}`,
      caseSensitive: true, defaultLanguage: 'en',
      resource: { resourceType: 'CodeSystem', id: 'x-omop', url: OMOP, version, name: 'OMOP_Concepts', title, status: 'active', content: 'complete' },
    });
    b.reading(omopReading(invalidReasons));
    let rank = 0;
    const lit = (code, fhirType) => b.property({ code, shape: 'literal', fhirType, lookupRank: rank++ });
    const P = {
      domain: lit('domain-id', 'code'), cls: lit('concept-class-id', 'code'), standard: lit('standard-concept', 'code'),
      vocab: lit('vocabulary-id', 'string'), clsKey: lit('concept-class-concept-id', 'code'), domainKey: lit('domain-concept-id', 'code'),
      start: lit('valid-start-date', 'date'), end: lit('valid-end-date', 'date'),
    };
    P.source = b.property({ code: 'source-concept-code', shape: 'mapping', fhirType: 'Coding', lookupRank: rank++ });
    P.vocabKey = lit('vocabulary-concept-id', 'code');
    P.invalid = lit('invalid-reason', 'string');
    // OMOP's own maps: storage only ($lookup lists them as the relationships they are)
    const mapsProp = new Map(MAPS_TO.map(([name, code]) => [name, b.property({ code, shape: 'mapping', fhirType: 'Coding', internal: true })]));
    const stats = { notLocatable: 0, synonymsWithoutLanguage: 0, relationshipsSkipped: 0, reverseWithoutName: 0, mappings: 0, mapsTo: 0, mapsToSkipped: 0 };

    // concept_id -> handle; handle -> rowid order
    const idx = new Map();
    const sourceOrder = [];
    await b.stage('read Concepts', async () => {
      let n = 0;
      for (const r of src.prepare(`SELECT c.concept_id id, c.concept_name name, c.standard_concept std, c.concept_code code,
            c.valid_start_date vs, c.valid_end_date ve, c.invalid_reason ir, c.domain_id dk, c.concept_class_id ck, c.vocabulary_id vk,
            d.domain_id dn, x.concept_class_id cn, v.vocabulary_id vn
          FROM Concepts c LEFT JOIN Domains d ON d.domain_concept_id = c.domain_id
          LEFT JOIN ConceptClasses x ON x.concept_class_concept_id = c.concept_class_id
          LEFT JOIN Vocabularies v ON v.vocabulary_concept_id = c.vocabulary_id ORDER BY c.rowid`).iterate()) {
        if (r.dn === null || r.cn === null || r.vn === null) { stats.notLocatable++; continue; }
        const code = String(r.id);
        const i = b.concept(code, { display: r.name ?? '' });
        idx.set(code, i);
        sourceOrder.push(i);
        b.literal(i, P.domain, r.dn);
        b.literal(i, P.cls, r.cn);
        b.literal(i, P.standard, r.std || 'NS');
        b.literal(i, P.vocab, r.vn);
        b.literal(i, P.clsKey, r.ck);
        b.literal(i, P.domainKey, r.dk);
        if (r.vs) b.literal(i, P.start, dateOf(r.vs));
        if (r.ve) b.literal(i, P.end, dateOf(r.ve));
        b.literal(i, P.vocabKey, r.vk);
        if (r.ir) b.literal(i, P.invalid, r.ir);
        const uri = VOCAB_URI[r.vk];
        if (r.code && uri) {
          b.mapping(i, { property: P.source, system: uri, code: String(r.code), relationship: 'equivalent' });
          stats.mappings++;
        }
        n++;
      }
      return n;
    });

    await b.stage('read ConceptSynonyms', async () => {
      let n = 0;
      for (const r of src.prepare(`SELECT s.concept_id id, s.concept_synonym_name text, l.concept_name lang
          FROM ConceptSynonyms s LEFT JOIN Concepts l ON l.concept_id = s.language_concept_id ORDER BY s.rowid`).iterate()) {
        const i = idx.get(String(r.id));
        if (i === undefined) continue;
        if (r.lang === null) { stats.synonymsWithoutLanguage++; continue; }
        if (b.item(i, { language: langOf(r.lang), text: r.text == null ? null : String(r.text) }) !== null) n++;
      }
      return n;
    });

    const relProp = new Map();
    const relFor = (name) => {
      let p = relProp.get(name);
      if (p === undefined) relProp.set(name, p = b.property({ code: name, shape: 'link', presentation: { value: 'coding' } }));
      return p;
    };
    let seq = 0;
    await b.stage('read ConceptRelationships (forward)', async () => {
      let n = 0;
      for (const r of src.prepare(`SELECT r.concept_id_1 s, r.concept_id_2 t, l.relationship_id name FROM ConceptRelationships r
          JOIN Relationships l ON l.relationship_concept_id = r.relationship_id ORDER BY r.concept_id_1, r.concept_id_2, r.relationship_id, r.rowid`).iterate()) {
        const s = idx.get(String(r.s)), t = idx.get(String(r.t));
        if (s === undefined || t === undefined || r.name == null) { stats.relationshipsSkipped++; continue; }
        b.link(s, relFor(String(r.name)), t, { seq: seq++ });
        n++;
      }
      return n;
    });
    await b.stage('read ConceptRelationships (reverse)', async () => {
      let n = 0;
      for (const r of src.prepare(`SELECT r.concept_id_2 s, r.concept_id_1 t, l.reverse_relationship_id name FROM ConceptRelationships r
          JOIN Relationships l ON l.relationship_concept_id = r.relationship_id
          WHERE NOT EXISTS (SELECT 1 FROM ConceptRelationships f JOIN Relationships fl ON fl.relationship_concept_id = f.relationship_id
            WHERE f.concept_id_1 = r.concept_id_2 AND f.concept_id_2 = r.concept_id_1)
          ORDER BY r.concept_id_2, r.concept_id_1, r.relationship_id, r.rowid`).iterate()) {
        const s = idx.get(String(r.s)), t = idx.get(String(r.t));
        if (s === undefined || t === undefined) continue;
        if (r.name == null) { stats.reverseWithoutName++; continue; }
        b.link(s, relFor(String(r.name)), t, { seq: seq++ });
        n++;
      }
      return n;
    });

    await b.stage('read Maps to', async () => {
      const hasMetadata = tables.has('ConceptRelationshipMetadata');
      const pred = hasMetadata
        ? `(SELECT m.relationship_predicate_id FROM ConceptRelationshipMetadata m WHERE m.concept_id_1 = r.concept_id_1
            AND m.concept_id_2 = r.concept_id_2 AND m.relationship_id = l.relationship_id AND m.relationship_predicate_id IS NOT NULL
            AND m.relationship_predicate_id <> '' ORDER BY m.relationship_predicate_id LIMIT 1)`
        : 'NULL';
      let n = 0, last = null, targets = new Set();
      for (const r of src.prepare(`SELECT r.concept_id_1 s, r.concept_id_2 t, l.relationship_id name, c.concept_name td, ${pred} pred
          FROM ConceptRelationships r JOIN Relationships l ON l.relationship_concept_id = r.relationship_id
          JOIN Concepts c ON c.concept_id = r.concept_id_2
          WHERE l.relationship_id IN (${MAPS_TO.map(() => '?').join(', ')}) AND r.concept_id_1 <> r.concept_id_2
            AND (r.invalid_reason IS NULL OR r.invalid_reason = '')
          ORDER BY r.concept_id_1, r.concept_id_2, l.relationship_id`).iterate(...MAPS_TO.map(([name]) => name))) {
        const s = idx.get(String(r.s)), t = idx.get(String(r.t));
        if (s === undefined || t === undefined) { stats.mapsToSkipped++; continue; }
        // a concept has one mapping row for each target (Maps to, then Maps to value)
        if (s !== last) { last = s; targets = new Set(); }
        if (targets.has(t)) { stats.mapsToSkipped++; continue; }
        targets.add(t);
        b.mapping(s, { property: mapsProp.get(r.name), system: OMOP, code: String(r.t), display: r.td == null || r.td === '' ? null : String(r.td),
          relationship: PREDICATE[r.pred] || 'relatedto' });
        n++;
      }
      stats.mapsTo = n;
      return n;
    });

    b.setMeta('derived-by-importer', [{ table: 'ix_order', name: 'rank' }, { table: 'ix_order', name: 'ids' }]);
    b.deriveIndexes((db, { n, idOf }) => {
      const rankOf = new Uint32Array(n + 1), ids = new Uint32Array(n + 1);
      sourceOrder.forEach((i, k) => { rankOf[idOf[i]] = k; ids[k] = idOf[i]; });
      db.exec('BEGIN');
      db.prepare("DELETE FROM main.ix_order WHERE name IN ('rank', 'ids')").run();
      const ins = db.prepare('INSERT INTO main.ix_order VALUES (?, ?, ?)');
      writeOrderArray(db, 'rank', rankOf, ins);
      writeOrderArray(db, 'ids', ids, ins);
      db.exec('COMMIT');
    });
    return b.finish(stats);
  } catch (e) {
    // the stage and build files go; an existing destination is left as it was
    if (b) b.abort();
    throw e;
  }
}

/**
 * @param {object} cfg { source (the download's folder), dest, version (default: the download's;
 *   with seeds, the cut's label), seeds (a seed list file: a cut), overwrite, log }
 */
async function importOmopV2FromAthena(cfg) {
  const log = cfg.log || console.log;
  if (!fs.existsSync(cfg.source) || !fs.statSync(cfg.source).isDirectory()) throw new Error(`Athena download folder not found: ${cfg.source}`);
  const missing = REQUIRED.filter((n) => !fileOf(cfg.source, n));
  if (missing.length) throw new Error(`not an Athena vocabulary download (no ${missing.map((n) => n + '.csv').join(', ')}): ${cfg.source}`);
  if (fs.existsSync(cfg.dest) && !cfg.overwrite) throw new Error(`${cfg.dest} exists`);
  const seeds = cfg.seeds ? readSeeds(cfg.seeds) : null;
  const stage = `${cfg.dest}.athena-stage`;
  fs.rmSync(stage, { force: true });
  try {
    log(`staging ${cfg.source}`);
    const { files, stats } = await stageAthena(cfg.source, stage, log, seeds);
    if (seeds) files.push(cfg.seeds);
    const src = new Database(stage, { readonly: true, fileMustExist: true });
    try {
      // a cut's version is the label it is given, whatever the release's is
      const summary = await buildOmopV2(src, { ...cfg, versionIsLabel: !!seeds }, 'omop-v2', files);
      return { ...summary, staged: stats };
    } finally {
      src.close();
    }
  } finally {
    fs.rmSync(stage, { force: true });
  }
}

class OmopV2Module extends BaseTerminologyModule {
  getName() { return 'omop-v2'; }
  getDescription() { return 'OMOP vocabulary download (Athena, CDM v5) -> SQLite terminology file (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['csv']; }

  registerCommands(cmd) {
    const version = { arg: 'version', help: 'checked against the download (default: its release, from the None vocabulary); with --seeds, the cut\'s label', oldFlag: 'omop-version' };
    addCommonOptions(cmd.command('import')
      .description('Import an Athena OMOP vocabulary download into a terminology file')
      .requiredOption('-s, --source <folder>', 'the unzipped Athena download')
      .requiredOption('-d, --dest <file>', 'destination .db')
      .option('--seeds <file>', 'only a cut: these concept_ids (one a line, # comments) closed as the OMOP test extract closes them'), version)
      .action(importAction(this, async (o) => {
        const c = await resolveCommonOptions(o, version);
        const s = await importOmopV2FromAthena({ source: o.source, dest: o.dest, version: c.version, seeds: o.seeds,
          overwrite: c.overwrite, log: (m) => this.logInfo(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { OmopV2Module, importOmopV2FromAthena, stageAthena, readSeeds, releaseVersion };
