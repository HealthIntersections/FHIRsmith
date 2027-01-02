//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The mappings module's tables in a SQLite database (db-sqlite.js): the tables schema.js
 * describes, as they are after all its steps, so the stores read and write either. Not the task
 * queue or the scores, which the view of the tx server's content (view.js) doesn't have; the
 * proposals' tables are here, empty, because the concept map queries read them.
 *
 * Text compares exactly (codes, URLs, versions), except what is declared NOCASE (displays and
 * titles: searched and sorted without regard to case).
 *
 * And for the view: sync_key on a code system version and on a concept map says what it was
 * built from. It is written when everything from that source is in (the "complete" marker), so
 * a row without one was never finished and is built again.
 *
 * And for searching every code system at once (cs-store.js searchAll): code_text, a full text
 * index (FTS5) of the codes' displays, kept in step with the code table by triggers (its rows
 * are the code table's: external content); and designation_text, the same for the codes' other
 * designations (those that aren't the display) and whatever else they are to be found by (a
 * listed provider's terms: ICD-11's short codes), each with its code and version, which the code
 * system store writes and removes with a version's concepts (a table WITHOUT ROWID can't be an
 * index's content). Words are matched without regard to case or accents.
 *
 * And the value sets (vs-store.js; the view only): value_set, one row a URL (the version the
 * server gives for it; res_id: its id on the server), each written whole in one transaction with
 * what it was built from (sync_key); vs_system, the code systems it names (compose include and
 * exclude; an expansion's, when that is all there is); vs_import, the value sets it imports, by
 * URL (held here or not); and vs_closure, every value set held here that it depends on through
 * those imports, at any depth, worked out again after each update.
 *
 * The database is only ever a copy of other content: a schema that isn't this one is dropped and
 * made again, not migrated; except where a version only added tables (ADDED: the value sets', in
 * 5; the full text indexes' vocabularies, in 6), which are made in a database of the version before, so that what took hours to build (the
 * big code systems) isn't built again for them.
 *
 * @module tx/view/schema-sqlite
 */

const SCHEMA_VERSION = 7;

const TABLES = [
  `CREATE TABLE cs_line (
    line_id INTEGER PRIMARY KEY,
    uri TEXT NOT NULL,
    edition TEXT NOT NULL DEFAULT '',
    title TEXT COLLATE NOCASE NULL,
    visibility TEXT NOT NULL DEFAULT 'public',
    current_version_id INTEGER NULL,
    current_fixed INTEGER NOT NULL DEFAULT 0,
    created TEXT NOT NULL,
    UNIQUE (uri, edition)
  )`,
  `CREATE TABLE cs_version (
    version_id INTEGER PRIMARY KEY,
    line_id INTEGER NOT NULL REFERENCES cs_line (line_id),
    version TEXT NOT NULL,
    version_algorithm TEXT NULL,
    name TEXT NULL,
    title TEXT NULL,
    status TEXT NULL,
    release_date TEXT NULL,
    hierarchy_meaning TEXT NULL,
    is_a INTEGER NOT NULL DEFAULT 0,
    concept_count INTEGER NOT NULL DEFAULT 0,
    state TEXT NOT NULL,
    pin_count INTEGER NOT NULL DEFAULT 0,
    resource TEXT NULL,
    source TEXT NULL,
    sync_key TEXT NULL,
    task_id INTEGER NULL,
    user_id INTEGER NULL,
    user_login TEXT NULL,
    loaded TEXT NOT NULL,
    UNIQUE (line_id, version)
  )`,
  `CREATE TABLE code (
    code_id INTEGER PRIMARY KEY,
    line_id INTEGER NOT NULL,
    code TEXT NOT NULL,
    display TEXT COLLATE NOCASE NULL,
    display_version_id INTEGER NULL,
    in_current INTEGER NOT NULL DEFAULT 0,
    UNIQUE (line_id, code)
  )`,
  'CREATE INDEX code_code ON code (code)',
  "CREATE VIRTUAL TABLE code_text USING fts5(display, content='code', content_rowid='code_id', tokenize='unicode61 remove_diacritics 2')",
  'CREATE TRIGGER code_text_insert AFTER INSERT ON code BEGIN INSERT INTO code_text (rowid, display) VALUES (new.code_id, new.display); END',
  "CREATE TRIGGER code_text_delete AFTER DELETE ON code BEGIN INSERT INTO code_text (code_text, rowid, display) VALUES ('delete', old.code_id, old.display); END",
  // (a version's load sets every code's display again: only the ones that change are indexed again)
  `CREATE TRIGGER code_text_update AFTER UPDATE OF display ON code WHEN old.display IS NOT new.display BEGIN
    INSERT INTO code_text (code_text, rowid, display) VALUES ('delete', old.code_id, old.display);
    INSERT INTO code_text (rowid, display) VALUES (new.code_id, new.display);
  END`,
  // (line: 'L' and the code system's line_id, a word of its own, so a search can be kept to one code system)
  "CREATE VIRTUAL TABLE designation_text USING fts5(term, line, code_id UNINDEXED, version_id UNINDEXED, tokenize='unicode61 remove_diacritics 2')",
  `CREATE TABLE code_version (
    version_id INTEGER NOT NULL,
    code_id INTEGER NOT NULL,
    display TEXT NULL,
    definition TEXT NULL,
    inactive INTEGER NOT NULL DEFAULT 0,
    deprecated INTEGER NOT NULL DEFAULT 0,
    not_selectable INTEGER NOT NULL DEFAULT 0,
    status TEXT NULL,
    PRIMARY KEY (version_id, code_id)
  ) WITHOUT ROWID`,
  'CREATE INDEX code_version_code ON code_version (code_id, version_id)',
  `CREATE TABLE code_designation (
    version_id INTEGER NOT NULL,
    code_id INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    language TEXT NULL,
    use_system TEXT NULL,
    use_code TEXT NULL,
    use_display TEXT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (version_id, code_id, seq)
  ) WITHOUT ROWID`,
  `CREATE TABLE code_property (
    version_id INTEGER NOT NULL,
    code_id INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    group_no INTEGER NULL,
    property TEXT NOT NULL,
    value_type TEXT NOT NULL,
    value TEXT NULL,
    value_system TEXT NULL,
    value_display TEXT NULL,
    PRIMARY KEY (version_id, code_id, seq)
  ) WITHOUT ROWID`,
  `CREATE TABLE cs_property (
    version_id INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    code TEXT NOT NULL,
    uri TEXT NULL,
    type TEXT NULL,
    description TEXT NULL,
    PRIMARY KEY (version_id, seq)
  ) WITHOUT ROWID`,
  `CREATE TABLE cs_rel (
    version_id INTEGER NOT NULL,
    child_id INTEGER NOT NULL,
    parent_id INTEGER NOT NULL,
    PRIMARY KEY (version_id, child_id, parent_id)
  ) WITHOUT ROWID`,
  'CREATE INDEX cs_rel_parent ON cs_rel (version_id, parent_id, child_id)',
  `CREATE TABLE cs_closure (
    version_id INTEGER NOT NULL,
    ancestor_id INTEGER NOT NULL,
    descendant_id INTEGER NOT NULL,
    PRIMARY KEY (version_id, ancestor_id, descendant_id)
  ) WITHOUT ROWID`,
  'CREATE INDEX cs_closure_descendant ON cs_closure (version_id, descendant_id, ancestor_id)',
  `CREATE TABLE cs_version_source (
    version_id INTEGER PRIMARY KEY,
    fhir_version TEXT NOT NULL,
    size INTEGER NOT NULL,
    content BLOB NOT NULL
  )`,

  `CREATE TABLE app_user (
    user_id INTEGER PRIMARY KEY,
    login TEXT NOT NULL,
    name TEXT NULL,
    first_seen TEXT NOT NULL,
    last_seen TEXT NOT NULL
  )`,
  `CREATE TABLE concept_map (
    map_id INTEGER PRIMARY KEY,
    url TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '',
    name TEXT COLLATE NOCASE NULL,
    title TEXT COLLATE NOCASE NULL,
    status TEXT NULL,
    publisher TEXT NULL,
    description TEXT NULL,
    source_scope TEXT NULL,
    target_scope TEXT NULL,
    snomed_edition TEXT NULL,
    defined_by INTEGER NULL,
    resource TEXT NULL,
    visibility TEXT NOT NULL DEFAULT 'public',
    state TEXT NOT NULL,
    sync_key TEXT NULL,
    task_id INTEGER NULL,
    user_id INTEGER NULL,
    created TEXT NOT NULL,
    UNIQUE (url, version)
  )`,
  'CREATE INDEX concept_map_defined_by ON concept_map (defined_by)',
  `CREATE TABLE cm_commit (
    commit_id INTEGER PRIMARY KEY,
    map_id INTEGER NOT NULL,
    kind TEXT NOT NULL,
    user_id INTEGER NULL,
    task_id INTEGER NULL,
    comment TEXT NULL,
    at TEXT NOT NULL
  )`,
  'CREATE INDEX cm_commit_map ON cm_commit (map_id, commit_id)',
  `CREATE TABLE cm_owner (
    map_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY (map_id, user_id)
  ) WITHOUT ROWID`,
  `CREATE TABLE cm_owner_group (
    map_id INTEGER NOT NULL,
    auth_group_id INTEGER NOT NULL,
    PRIMARY KEY (map_id, auth_group_id)
  ) WITHOUT ROWID`,
  `CREATE TABLE cm_attr_def (
    map_id INTEGER NOT NULL,
    kind TEXT NOT NULL,
    seq INTEGER NOT NULL,
    code TEXT NOT NULL,
    uri TEXT NULL,
    type TEXT NULL,
    value_system TEXT NULL,
    description TEXT NULL,
    PRIMARY KEY (map_id, kind, seq)
  ) WITHOUT ROWID`,
  `CREATE TABLE cm_group (
    group_id INTEGER PRIMARY KEY,
    map_id INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    source_uri TEXT NULL,
    source_version TEXT NULL,
    target_uri TEXT NULL,
    target_version TEXT NULL,
    unmapped_mode TEXT NULL,
    unmapped_code TEXT NULL,
    unmapped_display TEXT NULL,
    unmapped_value_set TEXT NULL,
    unmapped_relationship TEXT NULL,
    unmapped_other_map TEXT NULL,
    element_count INTEGER NOT NULL DEFAULT 0
  )`,
  'CREATE INDEX cm_group_map ON cm_group (map_id, seq)',
  `CREATE TABLE cm_group_scope (
    group_id INTEGER NOT NULL,
    side TEXT NOT NULL,
    line_id INTEGER NOT NULL,
    from_version_id INTEGER NULL,
    to_version_id INTEGER NULL,
    PRIMARY KEY (group_id, side, line_id)
  ) WITHOUT ROWID`,
  'CREATE INDEX cm_group_scope_line ON cm_group_scope (line_id)',
  'CREATE INDEX cm_group_scope_from ON cm_group_scope (from_version_id)',
  'CREATE INDEX cm_group_scope_to ON cm_group_scope (to_version_id)',
  `CREATE TABLE cm_element (
    element_id INTEGER PRIMARY KEY,
    group_id INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    code TEXT NULL,
    display TEXT COLLATE NOCASE NULL,
    value_set TEXT NULL,
    no_map INTEGER NOT NULL DEFAULT 0,
    comment TEXT NULL,
    valid_from INTEGER NOT NULL,
    valid_to INTEGER NULL,
    current_code TEXT GENERATED ALWAYS AS (CASE WHEN valid_to IS NULL THEN code END) STORED
  )`,
  'CREATE UNIQUE INDEX cm_element_current ON cm_element (group_id, current_code)',
  'CREATE INDEX cm_element_group ON cm_element (group_id, seq)',
  'CREATE INDEX cm_element_code ON cm_element (code)',
  `CREATE TABLE cm_target (
    element_id INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    code TEXT NULL,
    display TEXT NULL,
    value_set TEXT NULL,
    relationship TEXT NOT NULL,
    comment TEXT NULL,
    PRIMARY KEY (element_id, seq)
  ) WITHOUT ROWID`,
  'CREATE INDEX cm_target_code ON cm_target (code)',
  `CREATE TABLE cm_target_attr (
    element_id INTEGER NOT NULL,
    target_seq INTEGER NOT NULL,
    kind TEXT NOT NULL,
    seq INTEGER NOT NULL,
    attribute TEXT NULL,
    value_type TEXT NULL,
    value TEXT NULL,
    value_system TEXT NULL,
    value_display TEXT NULL,
    value_set TEXT NULL,
    PRIMARY KEY (element_id, target_seq, kind, seq)
  ) WITHOUT ROWID`,

  `CREATE TABLE cm_category (
    category_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT NULL,
    retired INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE cm_proposal (
    proposal_id INTEGER PRIMARY KEY,
    map_id INTEGER NOT NULL,
    group_id INTEGER NOT NULL,
    element_id INTEGER NULL,
    code TEXT NOT NULL,
    action TEXT NOT NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL,
    category_id INTEGER NULL,
    base TEXT NULL,
    proposed TEXT NULL,
    justification TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    created TEXT NOT NULL,
    updated TEXT NOT NULL,
    hidden INTEGER NOT NULL DEFAULT 0
  )`,
  'CREATE INDEX cm_proposal_group ON cm_proposal (group_id, code)',
  'CREATE INDEX cm_proposal_map ON cm_proposal (map_id, status)',
  `CREATE TABLE cm_proposal_target (
    proposal_id INTEGER NOT NULL,
    code TEXT NOT NULL,
    PRIMARY KEY (proposal_id, code)
  ) WITHOUT ROWID`,
  'CREATE INDEX cm_proposal_target_code ON cm_proposal_target (code)',
  `CREATE TABLE cm_proposal_event (
    event_id INTEGER PRIMARY KEY,
    proposal_id INTEGER NOT NULL,
    kind TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    at TEXT NOT NULL,
    text TEXT NULL,
    from_value TEXT NULL,
    to_value TEXT NULL,
    data TEXT NULL,
    hidden INTEGER NOT NULL DEFAULT 0,
    hidden_by INTEGER NULL
  )`
];

// the tables a version added to the one before it, and nothing else changed
const ADDED = { 5: [
  `CREATE TABLE value_set (
    vs_id INTEGER PRIMARY KEY,
    url TEXT NOT NULL UNIQUE,
    version TEXT NOT NULL DEFAULT '',
    res_id TEXT NULL,
    name TEXT COLLATE NOCASE NULL,
    title TEXT COLLATE NOCASE NULL,
    status TEXT NULL,
    publisher TEXT NULL,
    description TEXT NULL,
    source TEXT NULL,
    sync_key TEXT NOT NULL
  )`,
  `CREATE TABLE vs_system (
    vs_id INTEGER NOT NULL,
    uri TEXT NOT NULL,
    PRIMARY KEY (vs_id, uri)
  ) WITHOUT ROWID`,
  'CREATE INDEX vs_system_uri ON vs_system (uri, vs_id)',
  `CREATE TABLE vs_import (
    vs_id INTEGER NOT NULL,
    url TEXT NOT NULL,
    PRIMARY KEY (vs_id, url)
  ) WITHOUT ROWID`,
  'CREATE INDEX vs_import_url ON vs_import (url, vs_id)',
  `CREATE TABLE vs_closure (
    vs_id INTEGER NOT NULL,
    uses_id INTEGER NOT NULL,
    PRIMARY KEY (vs_id, uses_id)
  ) WITHOUT ROWID`,
  'CREATE INDEX vs_closure_uses ON vs_closure (uses_id, vs_id)'
], 6: [
  // the full text indexes' vocabularies: how many rows have each word (cs-store.js rankOrder). They
  // read the indexes: they hold nothing of their own
  "CREATE VIRTUAL TABLE code_text_vocab USING fts5vocab('code_text', 'row')",
  "CREATE VIRTUAL TABLE designation_text_vocab USING fts5vocab('designation_text', 'row')"
], 7: [
  // the code systems a value set names, now with the version it names each at ('': none) and, for
  // SNOMED CT, the edition that version is ('': any). The value sets are gone through again
  'DROP TABLE vs_system',
  `CREATE TABLE vs_system (
    vs_id INTEGER NOT NULL,
    uri TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '',
    edition TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (vs_id, uri, version)
  ) WITHOUT ROWID`,
  'CREATE INDEX vs_system_uri ON vs_system (uri, vs_id)',
  "UPDATE value_set SET sync_key = ''"
] };
// the oldest version that ADDED brings up to this one
const OLDEST_ADDED_TO = 4;

/**
 * Make the tables, in a database that has none or has another version's (which are dropped: the
 * content is built again from what it is a copy of)
 * @param {import('./db-sqlite').MappingsSqliteDatabase} db
 * @returns {Promise<boolean>} whether the tables were made (the database is empty)
 */
async function migrate(db) {
  return db.write(async (q) => {
    await q.run('CREATE TABLE IF NOT EXISTS schema_info (id INTEGER PRIMARY KEY, version INTEGER NOT NULL)');
    const row = await q.get('SELECT version FROM schema_info WHERE id = 1');
    const setVersion = () => q.run('INSERT INTO schema_info (id, version) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET version = excluded.version', [SCHEMA_VERSION]);
    const version = row ? Number(row.version) : null;
    if (version === SCHEMA_VERSION) {
      return false;
    }
    if (Number.isInteger(version) && version >= OLDEST_ADDED_TO && version < SCHEMA_VERSION) {
      for (let v = version + 1; v <= SCHEMA_VERSION; v++) {
        for (const sql of ADDED[v]) {
          await q.run(sql);
        }
      }
      await setVersion();
      return false;
    }
    const made = () => q.all("SELECT type, name, sql FROM sqlite_master WHERE type IN ('table', 'index') AND name NOT LIKE 'sqlite_%' AND name <> 'schema_info'");
    const drop = (t) => q.run(`DROP ${t.type === 'table' ? 'TABLE' : 'INDEX'} IF EXISTS "${t.name.replace(/"/g, '""')}"`);
    // the virtual tables first: each takes the tables it keeps its index in with it, which can't be dropped themselves
    for (const t of (await made()).filter(x => String(x.sql || '').startsWith('CREATE VIRTUAL'))) {
      await drop(t);
    }
    for (const t of await made()) {
      await drop(t);
    }
    for (const sql of [...TABLES, ...Object.keys(ADDED).sort((a, b) => a - b).flatMap(v => ADDED[v])]) {
      await q.run(sql);
    }
    await setVersion();
    return true;
  });
}

module.exports = { migrate, SCHEMA_VERSION };
