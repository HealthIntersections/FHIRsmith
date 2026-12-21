'use strict';

// OMOP vocabulary download from Athena (athena.ohdsi.org: a folder of tab-separated files, CDM v5)
// -> a terminology file. The files are staged as the classic OMOP db (the tables tx/cs/cs-omop.js
// reads), next to the destination, and the file is built from that as omop-v2-classic builds it
// (import-omop-v2-classic.module.js buildOmopV2: the same file, so the same answers). The stage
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
// label (-v: 20240716 for the tx-ecosystem tests), not the release's.

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { buildOmopV2 } = require('./import-omop-v2-classic.module');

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
    const version = { arg: 'version', help: 'checked against the download (default: its OMOP Extension version); with --seeds, the cut\'s label', oldFlag: 'omop-version' };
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

module.exports = { OmopV2Module, importOmopV2FromAthena, stageAthena, readSeeds };
