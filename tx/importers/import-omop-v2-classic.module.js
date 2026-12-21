'use strict';

// FHIRsmith classic OMOP db (the vocabulary tables tx/cs/cs-omop.js reads) -> a terminology file.
// FHIRsmith has no importer for the classic db; its schema is what cs-omop.js queries. Source-
// specific decoding only, so the file answers as cs-omop.js does. What is read, and how it maps:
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
//                  set). conceptStatus: every invalid_reason value of the db is inactive (cs-omop.js:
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
//   Vocabularies   the version: the last word of the `OMOP Extension` vocabulary_version.
// The FHIR reading: the filter `domain =` (standard concepts of the domain, exact name); implicit
// value sets `.../ValueSet` and `.../ValueSet/<domain>`; whole-system expansion refused; no text
// search; $lookup name is the title; filter messages as cs-omop.js.
//   Maps to, Maps to value  (ConceptRelationships rows of those relationships, other than a concept to
//                  itself; not in cs-omop.js): mapping rows to this system under the internal
//                  properties maps-to and maps-to-value, the target's display stored; the
//                  equivalence from ConceptRelationshipMetadata's relationship_predicate_id where the
//                  db has that table (exactMatch equivalent, broadMatch wider, narrowMatch narrower),
//                  else relatedto. They are the maps `maps-to` and `maps-to-value` (OMOP to OMOP,
//                  implicitMaps.within), and the maps `<key>-maps-to-<key>` between two of the
//                  vocabularies above (implicitMaps.through: a code to the concept it is the
//                  source-concept-code of, its Maps to targets, and their codes in the other one).
// Not in the file: the ConceptMap resources cs-omop.js lists (`to-<key>`, `from-<key>`; the file
// offers the maps by system only, as cs-omop.js's implicit maps).
// The build reads an open classic db (buildOmopV2), so omop-v2 (import-omop-v2.module.js) uses it
// too, on a classic db it stages from the Athena CSV download.

const fs = require('fs');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');
const { writeOrderArray } = require('./sqlite-v2/indexes');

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

/** @param {object} cfg { source (classic .db), dest, version (default: the db's), overwrite, log } */
async function importOmopV2FromClassic(cfg) {
  if (!fs.existsSync(cfg.source)) throw new Error(`classic OMOP db not found: ${cfg.source}`);
  const src = new Database(cfg.source, { readonly: true, fileMustExist: true });
  try {
    return await buildOmopV2(src, cfg, 'omop-v2-classic', [cfg.source]);
  } finally {
    src.close();
  }
}

/**
 * The terminology file from an open classic OMOP db
 * @param {Database} src - the classic db
 * @param {object} cfg { dest, version (default: the db's), versionIsLabel (the version is not checked against the db's: a cut's label), overwrite, log }
 * @param {string} importer - the importer named in the file
 * @param {string[]} sources - the files the release was read from
 */
async function buildOmopV2(src, cfg, importer, sources) {
  const log = cfg.log || console.log;
  let b = null;
  try {
    const tables = new Set(src.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
    for (const t of ['Concepts', 'Domains', 'ConceptClasses', 'Vocabularies', 'ConceptSynonyms', 'ConceptRelationships', 'Relationships']) {
      if (!tables.has(t)) throw new Error(`not a classic OMOP db (no ${t} table): ${cfg.source}`);
    }
    const vrow = src.prepare("SELECT vocabulary_version v FROM Vocabularies WHERE vocabulary_id = 'OMOP Extension'").get();
    const dbVersion = vrow && vrow.v ? String(vrow.v).substring(String(vrow.v).lastIndexOf(' ') + 1) : null;
    const version = cfg.version || dbVersion;
    if (!version) throw new Error('no version: pass one (the classic db has no OMOP Extension vocabulary)');
    if (cfg.version && dbVersion && cfg.version !== dbVersion && !cfg.versionIsLabel) {
      throw new Error(`version ${cfg.version} given, but the classic db says ${dbVersion}`);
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

class OmopV2ClassicModule extends BaseTerminologyModule {
  getName() { return 'omop-v2-classic'; }
  getDescription() { return 'FHIRsmith classic OMOP db -> SQLite terminology file (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['sqlite']; }

  registerCommands(cmd) {
    const version = { arg: 'version', help: 'checked against the classic db (default: its OMOP Extension version)', oldFlag: 'omop-version' };
    addCommonOptions(cmd.command('import')
      .description('Convert a classic FHIRsmith OMOP .db into a terminology file')
      .requiredOption('-s, --source <file>', 'classic OMOP .db')
      .requiredOption('-d, --dest <file>', 'destination .db'), version)
      .action(importAction(this, async (o) => {
        const c = await resolveCommonOptions(o, version);
        const s = await importOmopV2FromClassic({ source: o.source, dest: o.dest, version: c.version,
          overwrite: c.overwrite, log: (m) => this.logInfo(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { OmopV2ClassicModule, importOmopV2FromClassic, buildOmopV2, omopReading };
