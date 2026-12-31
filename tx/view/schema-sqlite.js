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
 * The database is only ever a copy of other content: a schema that isn't this one is dropped and
 * made again, not migrated.
 *
 * @module tx/view/schema-sqlite
 */

const SCHEMA_VERSION = 1;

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
    if (row && Number(row.version) === SCHEMA_VERSION) {
      return false;
    }
    for (const t of await q.all("SELECT type, name FROM sqlite_master WHERE type IN ('table', 'index') AND name NOT LIKE 'sqlite_%' AND name <> 'schema_info'")) {
      await q.run(`DROP ${t.type === 'table' ? 'TABLE' : 'INDEX'} IF EXISTS "${t.name.replace(/"/g, '""')}"`);
    }
    for (const sql of TABLES) {
      await q.run(sql);
    }
    await q.run('INSERT INTO schema_info (id, version) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET version = excluded.version', [SCHEMA_VERSION]);
    return true;
  });
}

module.exports = { migrate, SCHEMA_VERSION };
