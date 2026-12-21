'use strict';

// The OMOP fixture (tx/data/omop-fragment.db, the classic OMOP db's tables) written out as an
// Athena vocabulary download (tab-separated CDM v5 files, names for keys), for the omop-v2 importer.

const fs = require('fs');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');

const FIXTURE = path.resolve(__dirname, '../../tx/data/omop-fragment.db');

/**
 * @param {string} classic - a classic OMOP db (the fixture, or a changed copy of it)
 * @param {string} out - the folder to make
 * @param {object} [opts] { metadata: [[concept_id_1, concept_id_2, relationship_id, predicate]...]
 *   (CONCEPT_RELATIONSHIP_METADATA; none: no file), release: the None vocabulary's
 *   vocabulary_version (default `v5.0 16-JUL-24`: release 20240716, the version the fixture's OMOP
 *   Extension row gives and the tx-ecosystem tests expect; the fixture's own None row says 27-FEB-25) }
 */
function writeAthena(classic, out, opts = {}) {
  const release = opts.release === undefined ? 'v5.0 16-JUL-24' : opts.release;
  fs.mkdirSync(out);
  const db = new Database(classic, { readonly: true });
  const write = (name, cols, rows) => {
    const text = [cols.join('\t'), ...rows.map((r) => cols.map((c) => (r[c] == null ? '' : String(r[c]))).join('\t'))].join('\n') + '\n';
    fs.writeFileSync(path.join(out, `${name}.csv`), text);
  };
  write('VOCABULARY', ['vocabulary_id', 'vocabulary_name', 'vocabulary_reference', 'vocabulary_version', 'vocabulary_concept_id'],
    db.prepare('SELECT * FROM Vocabularies ORDER BY rowid').all()
      .map((r) => (r.vocabulary_id === 'None' && release !== null ? { ...r, vocabulary_version: release } : r)));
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
  if (opts.metadata) {
    write('CONCEPT_RELATIONSHIP_METADATA', ['concept_id_1', 'concept_id_2', 'relationship_id', 'relationship_predicate_id', 'relationship_group',
      'mapping_source', 'confidence', 'mapping_tool', 'mapper', 'reviewer'],
    opts.metadata.map(([a, b, r, p]) => ({ concept_id_1: a, concept_id_2: b, relationship_id: r, relationship_predicate_id: p })));
  }
  db.close();
}

module.exports = { FIXTURE, writeAthena };
