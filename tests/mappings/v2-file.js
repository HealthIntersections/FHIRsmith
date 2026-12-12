// A small sqlite-v2 terminology file for the mappings module's tests, made from the format's own
// schema.sql: A > B > C (is-a), D inactive (its old parent link inactive too); C has X = A in role
// group 1; A has status ACTIVE (labelled Active).

const fs = require('fs');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');

/** A small terminology file: A > B > C (is-a), D inactive (its old parent link inactive too) */
function makeV2File(file, { url = 'http://example.org/v2', version = '1.0', edition = null } = {}) {
  const schema = fs.readFileSync(path.join(__dirname, '../../tx/importers/sqlite-v2/schema.sql'), 'utf8');
  // the section markers as whole lines (the header comment mentions them too)
  const facts = schema.substring(schema.indexOf('\n-- @facts\n'), schema.indexOf('\n-- @fact-indexes\n'));
  const db = new Database(file);
  db.exec(facts);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  run('INSERT INTO meta (key, value) VALUES (?, ?)', 'format', 'tx-terminology/1');
  run('INSERT INTO meta (key, value) VALUES (?, ?)', 'behaviour.versionAlgorithm', '"natural"');
  if (edition) {
    run('INSERT INTO meta (key, value) VALUES (?, ?)', 'edition', edition);
  }
  run(`INSERT INTO code_system (cs_id, uri, version, name, title, content, hierarchy_meaning, served, concept_count, active_count)
    VALUES (1, ?, ?, 'Ex', 'Example', 'complete', 'is-a', 1, 4, 3)`, url, version);
  for (const [id, code, active, display] of [[1, 'A', 1, 'Alpha'], [2, 'B', 1, 'Bravo'], [3, 'C', 1, 'Charlie'], [4, 'D', 0, 'Delta']]) {
    run('INSERT INTO concept (id, cs_id, code, active, display) VALUES (?, 1, ?, ?, ?)', id, code, active, display);
  }
  run("INSERT INTO item_use (use_id, system, code, display) VALUES (1, 'http://example.org/uses', 'syn', 'Synonym')");
  run("INSERT INTO item (id, concept_id, kind, cs_id, language, use_id, text, active, preferred, rank) VALUES (5, 1, 0, 1, 'en', 1, 'Alpha', 1, 1, 0)");
  run("INSERT INTO item (id, concept_id, kind, cs_id, language, use_id, text, active, preferred, rank) VALUES (6, 1, 1, 1, 'en', NULL, 'The first', 1, 1, 1)");
  run("INSERT INTO item (id, concept_id, kind, cs_id, language, use_id, text, active, preferred, rank) VALUES (7, 4, 0, 1, 'en', 1, 'Old delta', 0, 0, 0)");
  const prop = (id, code, shape, extra = {}) => run(`INSERT INTO property (id, cs_id, code, display, shape, subject_kind, target_kind, fhir_type, n_rows,
      subsumption, inverse_of) VALUES (?, 1, ?, ?, ?, 'concept', ?, ?, ?, ?, ?)`, id, code, extra.display || null, shape,
  shape === 'literal' ? null : 'concept', extra.type || null, extra.rows === undefined ? 1 : extra.rows, extra.subsumption || 0, extra.inverseOf || null);
  prop(1, 'parent', 'link', { subsumption: 1, rows: 3 });
  prop(2, 'hasX', 'link', { display: 'Has X' });
  prop(3, 'status', 'literal', { type: 'code' });
  prop(4, 'child', 'link', { inverseOf: 1, rows: 0 });
  const link = (s, p, g, t, active) => run('INSERT INTO link (subject_id, property_id, group_id, target_id, active, seq) VALUES (?, ?, ?, ?, ?, 0)', s, p, g, t, active);
  link(2, 1, 0, 1, 1);
  link(3, 1, 0, 2, 1);
  link(4, 1, 0, 1, 0);
  link(3, 2, 1, 1, 1);
  run("INSERT INTO literal (subject_id, property_id, group_id, value, active) VALUES (1, 3, 0, 'ACTIVE', 1)");
  run("INSERT INTO value_label (property_id, value, display) VALUES (3, 'ACTIVE', 'Active')");
  db.close();
}

module.exports = { makeV2File };
