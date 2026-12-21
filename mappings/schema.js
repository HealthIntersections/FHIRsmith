//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The mappings module's tables, and bringing a database up to date.
 *
 * Code systems are held across versions:
 *
 *   cs_line      one per code system, or per edition of one (SNOMED CT: edition = the edition's
 *                module id; '' for others): its URL, who may see it,
 *                and its current version
 *   cs_version   one per version loaded. state 'ready' is the "complete" marker: a version is
 *                only read once its load has finished. source: the server file it was loaded
 *                from, if it was (a sqlite-v2 terminology file)
 *   code         one per code ever seen in the line, whatever version: stable code_id across
 *                versions, and the latest display (denormalised, for search and lists)
 *   code_version a code's facts in one version: display, definition, status
 *   code_designation, code_property   the rest of a code's facts in one version (parent and child
 *                properties are not here: they are the hierarchy, in cs_rel). code_property.group_no:
 *                the SNOMED CT role group (0 or NULL: none)
 *   cs_property  the properties a version declares
 *   cs_rel       child -> parent, per version
 *   cs_closure   ancestor -> descendant, per version (built only for an is-a hierarchy)
 *   cs_version_source  the CodeSystem resource a version was loaded from (gzipped JSON, in the
 *                FHIR version it was uploaded as), which the tx server publishes
 *                (tx/mappings/mappings-source.js); a version loaded from a sqlite-v2 file has
 *                none (cs_version.source names the file, which the tx server's library loads)
 *
 *   task         the background tasks (tasks.js); uri: the code system (or concept map) it is
 *                about, once known (who may see a task depends on it)
 *
 * Concept maps (cm-store.js):
 *
 *   app_user     the users who have changed something, copied from the auth store (so the
 *                rows that say who did it have something to refer to, and keep their name)
 *   cm_commit    every change to the maps' content, in order: commit_id is the sequence an
 *                element's valid_from / valid_to refer to (so any past state can be rebuilt)
 *   concept_map  one per map (url + version); state 'ready' once its load has finished.
 *                snomed_edition: the SNOMED CT edition the uploader chose for groups that name
 *                no version (kept, to work out the scope again when code systems are loaded).
 *                defined_by: the code system version (cs_version) whose terminology file defined
 *                the map (its implicit maps): such a map is read-only, has no owners, and goes
 *                when that version does
 *   cm_owner     who owns a map (the uploader, to begin with)
 *   cm_owner_group  the groups of users that own a map: auth_group_id is the id of a group in
 *                the server's auth store (an id there is never used again, and a group is never
 *                deleted). Not cm_group, which is a group of a map's elements
 *   cm_attr_def  the properties and additional attributes a map declares
 *   cm_group     a source system -> target system group: the URLs, and the versions the map
 *                named (export gives one version; what the group applies to is its scope).
 *                element_count: how many current elements it has, set when the load finishes
 *                (the lists of maps show it); whatever adds or ends elements must set it again
 *   cm_group_scope  the lines (code systems, or SNOMED CT editions) each side of a group applies
 *                to, and the range of their versions: from / to version_id, NULL for open; the
 *                lines of one side share a URL
 *   cm_element   a source code (or value set) in a group, and noMap; the unit of editing: a change
 *                writes a new row, and ends the old one (valid_to). current_code is the code while
 *                the row is current, NULL after, so a group has one current row per code
 *   cm_target    an element's targets, with R5 relationships (only: an R4 equivalence becomes a
 *                relationship, and isn't kept)
 *   cm_target_attr  a target's properties, dependsOn and products
 *   cm_proposal  a proposed change to one element of a group (a new element, a revision of one,
 *                or deleting it): the element as it was (base, JSON) and as proposed (JSON), the
 *                justification (markdown), what kind of change it is, its status and category
 *   cm_proposal_target  the target codes a proposal uses (as it was and as proposed), to find a
 *                code's proposals
 *   cm_proposal_event  a proposal's history: created, revised, comments, status and category
 *                changes, withdrawn, hidden and shown (in order)
 *   cm_category  the editors' list of categories for proposals
 *   user_score   the points a user scored, one row for each action that scored (mappings/scores.js):
 *                what (action), about what (subject: an action scores once for it), and links to
 *                the proposal, map or task. A user's score is the sum
 *
 * Codes in maps are text (with the line, they find the code row: code ids are per line, and a
 * side of a group can have more than one line).
 *
 * Codes are compared exactly (utf8mb4_bin); displays case-insensitively, for search.
 *
 * @module mappings/schema
 */

const SCHEMA_VERSION = 11;

/** whether a table has a column (MySQL can't add or drop a column only if it is or isn't there) */
async function hasColumn(q, table, column) {
  const r = await q.get(`SELECT COUNT(*) AS n FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`, [table, column]);
  return Number(r.n) > 0;
}

// each entry brings the schema from version i to i + 1: SQL statements, or a function of the
// query (for a step that must look first, to be safe to run again)
const STEPS = [
  [
    `CREATE TABLE IF NOT EXISTS task (
      task_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      kind VARCHAR(64) NOT NULL,
      state VARCHAR(16) NOT NULL,
      title VARCHAR(512) NOT NULL,
      uri VARCHAR(512) NULL,
      params MEDIUMTEXT NOT NULL,
      user_id INT NULL,
      user_login VARCHAR(255) NULL,
      progress VARCHAR(512) NULL,
      message MEDIUMTEXT NULL,
      result MEDIUMTEXT NULL,
      owner VARCHAR(128) NULL,
      heartbeat DATETIME(3) NULL,
      created DATETIME(3) NOT NULL,
      started DATETIME(3) NULL,
      finished DATETIME(3) NULL,
      KEY task_state (state, task_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cs_line (
      line_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      uri VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      title VARCHAR(1024) NULL,
      visibility VARCHAR(16) NOT NULL DEFAULT 'public',
      current_version_id INT NULL,
      current_fixed TINYINT NOT NULL DEFAULT 0,
      created DATETIME(3) NOT NULL,
      UNIQUE KEY cs_line_uri (uri)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cs_version (
      version_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      line_id INT NOT NULL,
      version VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      version_algorithm VARCHAR(64) NULL,
      name VARCHAR(1024) NULL,
      title VARCHAR(1024) NULL,
      status VARCHAR(32) NULL,
      release_date VARCHAR(64) NULL,
      hierarchy_meaning VARCHAR(32) NULL,
      is_a TINYINT NOT NULL DEFAULT 0,
      concept_count INT NOT NULL DEFAULT 0,
      state VARCHAR(16) NOT NULL,
      pin_count INT NOT NULL DEFAULT 0,
      resource MEDIUMTEXT NULL,
      task_id BIGINT NULL,
      user_id INT NULL,
      user_login VARCHAR(255) NULL,
      loaded DATETIME(3) NOT NULL,
      UNIQUE KEY cs_version_line (line_id, version),
      CONSTRAINT cs_version_line_fk FOREIGN KEY (line_id) REFERENCES cs_line (line_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS code (
      code_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      line_id INT NOT NULL,
      code VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      display VARCHAR(2048) NULL,
      display_version_id INT NULL,
      in_current TINYINT NOT NULL DEFAULT 0,
      UNIQUE KEY code_line_code (line_id, code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS code_version (
      version_id INT NOT NULL,
      code_id BIGINT NOT NULL,
      display MEDIUMTEXT NULL,
      definition MEDIUMTEXT NULL,
      inactive TINYINT NOT NULL DEFAULT 0,
      deprecated TINYINT NOT NULL DEFAULT 0,
      not_selectable TINYINT NOT NULL DEFAULT 0,
      status VARCHAR(64) NULL,
      PRIMARY KEY (version_id, code_id),
      KEY code_version_code (code_id, version_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS code_designation (
      version_id INT NOT NULL,
      code_id BIGINT NOT NULL,
      seq INT NOT NULL,
      language VARCHAR(64) NULL,
      use_system VARCHAR(512) NULL,
      use_code VARCHAR(255) NULL,
      use_display VARCHAR(1024) NULL,
      value MEDIUMTEXT NOT NULL,
      PRIMARY KEY (version_id, code_id, seq)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS code_property (
      version_id INT NOT NULL,
      code_id BIGINT NOT NULL,
      seq INT NOT NULL,
      property VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      value_type VARCHAR(32) NOT NULL,
      value MEDIUMTEXT NULL,
      value_system VARCHAR(512) NULL,
      value_display VARCHAR(2048) NULL,
      PRIMARY KEY (version_id, code_id, seq)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cs_property (
      version_id INT NOT NULL,
      seq INT NOT NULL,
      code VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      uri VARCHAR(512) NULL,
      type VARCHAR(32) NULL,
      description MEDIUMTEXT NULL,
      PRIMARY KEY (version_id, seq)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cs_rel (
      version_id INT NOT NULL,
      child_id BIGINT NOT NULL,
      parent_id BIGINT NOT NULL,
      PRIMARY KEY (version_id, child_id, parent_id),
      KEY cs_rel_parent (version_id, parent_id, child_id)
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS cs_closure (
      version_id INT NOT NULL,
      ancestor_id BIGINT NOT NULL,
      descendant_id BIGINT NOT NULL,
      PRIMARY KEY (version_id, ancestor_id, descendant_id),
      KEY cs_closure_descendant (version_id, descendant_id, ancestor_id)
    ) ENGINE=InnoDB`
  ],
  [
    async (q) => {
      // editions (SNOMED CT): a line is a URL and an edition
      if (!await hasColumn(q, 'cs_line', 'edition')) {
        await q.run(`ALTER TABLE cs_line ADD COLUMN edition VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT '' AFTER uri,
          DROP INDEX cs_line_uri, ADD UNIQUE KEY cs_line_uri (uri, edition)`);
      }
      if (!await hasColumn(q, 'cs_version', 'source')) {
        await q.run('ALTER TABLE cs_version ADD COLUMN source VARCHAR(255) NULL AFTER resource');
      }
      // every version keeps its relationships now: a database made before that has this column
      if (await hasColumn(q, 'cs_version', 'structure')) {
        await q.run('ALTER TABLE cs_version DROP COLUMN structure');
      }
      if (!await hasColumn(q, 'code_property', 'group_no')) {
        await q.run('ALTER TABLE code_property ADD COLUMN group_no INT NULL AFTER seq');
      }
    }
  ],
  [
    `CREATE TABLE IF NOT EXISTS app_user (
      user_id INT NOT NULL PRIMARY KEY,
      login VARCHAR(255) NOT NULL,
      name VARCHAR(512) NULL,
      first_seen DATETIME(3) NOT NULL,
      last_seen DATETIME(3) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS concept_map (
      map_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      url VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      version VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT '',
      name VARCHAR(1024) NULL,
      title VARCHAR(1024) NULL,
      status VARCHAR(32) NULL,
      publisher VARCHAR(1024) NULL,
      description MEDIUMTEXT NULL,
      source_scope VARCHAR(1024) NULL,
      target_scope VARCHAR(1024) NULL,
      resource MEDIUMTEXT NULL,
      visibility VARCHAR(16) NOT NULL DEFAULT 'public',
      state VARCHAR(16) NOT NULL,
      task_id BIGINT NULL,
      user_id INT NULL,
      created DATETIME(3) NOT NULL,
      UNIQUE KEY concept_map_url (url, version),
      CONSTRAINT concept_map_user_fk FOREIGN KEY (user_id) REFERENCES app_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_commit (
      commit_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      map_id INT NOT NULL,
      kind VARCHAR(32) NOT NULL,
      user_id INT NULL,
      task_id BIGINT NULL,
      comment MEDIUMTEXT NULL,
      at DATETIME(3) NOT NULL,
      KEY cm_commit_map (map_id, commit_id),
      CONSTRAINT cm_commit_user_fk FOREIGN KEY (user_id) REFERENCES app_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_owner (
      map_id INT NOT NULL,
      user_id INT NOT NULL,
      PRIMARY KEY (map_id, user_id),
      KEY cm_owner_user (user_id),
      CONSTRAINT cm_owner_user_fk FOREIGN KEY (user_id) REFERENCES app_user (user_id)
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS cm_attr_def (
      map_id INT NOT NULL,
      kind VARCHAR(16) NOT NULL,
      seq INT NOT NULL,
      code VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      uri VARCHAR(1024) NULL,
      type VARCHAR(32) NULL,
      value_system VARCHAR(1024) NULL,
      description MEDIUMTEXT NULL,
      PRIMARY KEY (map_id, kind, seq)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_group (
      group_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      map_id INT NOT NULL,
      seq INT NOT NULL,
      source_uri VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
      source_version VARCHAR(255) NULL,
      target_uri VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
      target_version VARCHAR(255) NULL,
      unmapped_mode VARCHAR(32) NULL,
      unmapped_code VARCHAR(512) NULL,
      unmapped_display VARCHAR(2048) NULL,
      unmapped_value_set VARCHAR(1024) NULL,
      unmapped_relationship VARCHAR(64) NULL,
      unmapped_other_map VARCHAR(1024) NULL,
      KEY cm_group_map (map_id, seq)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_group_scope (
      group_id INT NOT NULL,
      side VARCHAR(8) NOT NULL,
      line_id INT NOT NULL,
      from_version_id INT NULL,
      to_version_id INT NULL,
      PRIMARY KEY (group_id, side, line_id),
      KEY cm_group_scope_line (line_id),
      KEY cm_group_scope_from (from_version_id),
      KEY cm_group_scope_to (to_version_id),
      CONSTRAINT cm_group_scope_line_fk FOREIGN KEY (line_id) REFERENCES cs_line (line_id)
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS cm_element (
      element_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL,
      seq INT NOT NULL,
      code VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
      display VARCHAR(2048) NULL,
      value_set VARCHAR(1024) NULL,
      no_map TINYINT NOT NULL DEFAULT 0,
      comment MEDIUMTEXT NULL,
      valid_from BIGINT NOT NULL,
      valid_to BIGINT NULL,
      current_code VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin
        GENERATED ALWAYS AS (IF(valid_to IS NULL, code, NULL)) STORED,
      UNIQUE KEY cm_element_current (group_id, current_code),
      KEY cm_element_group (group_id, seq),
      KEY cm_element_code (code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_target (
      element_id BIGINT NOT NULL,
      seq INT NOT NULL,
      code VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
      display VARCHAR(2048) NULL,
      value_set VARCHAR(1024) NULL,
      relationship VARCHAR(64) NOT NULL,
      comment MEDIUMTEXT NULL,
      PRIMARY KEY (element_id, seq),
      KEY cm_target_code (code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_target_attr (
      element_id BIGINT NOT NULL,
      target_seq INT NOT NULL,
      kind VARCHAR(16) NOT NULL,
      seq INT NOT NULL,
      attribute VARCHAR(255) NULL,
      value_type VARCHAR(32) NULL,
      value MEDIUMTEXT NULL,
      value_system VARCHAR(1024) NULL,
      value_display VARCHAR(2048) NULL,
      value_set VARCHAR(1024) NULL,
      PRIMARY KEY (element_id, target_seq, kind, seq)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`
  ],
  [
    async (q) => {
      if (!await hasColumn(q, 'concept_map', 'snomed_edition')) {
        await q.run('ALTER TABLE concept_map ADD COLUMN snomed_edition VARCHAR(64) NULL AFTER target_scope');
      }
    }
  ],
  [
    `CREATE TABLE IF NOT EXISTS cs_version_source (
      version_id INT NOT NULL PRIMARY KEY,
      fhir_version VARCHAR(8) NOT NULL,
      size BIGINT NOT NULL,
      content LONGBLOB NOT NULL
    ) ENGINE=InnoDB`
  ],
  [
    `CREATE TABLE IF NOT EXISTS cm_category (
      category_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT NULL,
      retired TINYINT NOT NULL DEFAULT 0,
      UNIQUE KEY cm_category_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_proposal (
      proposal_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      map_id INT NOT NULL,
      group_id INT NOT NULL,
      element_id INT NULL,
      code VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      action VARCHAR(16) NOT NULL,
      kind VARCHAR(16) NOT NULL,
      status VARCHAR(24) NOT NULL,
      category_id INT NULL,
      base MEDIUMTEXT NULL,
      proposed MEDIUMTEXT NULL,
      justification MEDIUMTEXT NOT NULL,
      user_id INT NOT NULL,
      created DATETIME(3) NOT NULL,
      updated DATETIME(3) NOT NULL,
      hidden TINYINT NOT NULL DEFAULT 0,
      KEY cm_proposal_group (group_id, code),
      KEY cm_proposal_map (map_id, status),
      KEY cm_proposal_status (status, updated),
      KEY cm_proposal_user (user_id),
      KEY cm_proposal_category (category_id),
      CONSTRAINT cm_proposal_map_fk FOREIGN KEY (map_id) REFERENCES concept_map (map_id),
      CONSTRAINT cm_proposal_user_fk FOREIGN KEY (user_id) REFERENCES app_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,

    `CREATE TABLE IF NOT EXISTS cm_proposal_target (
      proposal_id INT NOT NULL,
      code VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
      PRIMARY KEY (proposal_id, code),
      KEY cm_proposal_target_code (code)
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS cm_proposal_event (
      event_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      proposal_id INT NOT NULL,
      kind VARCHAR(16) NOT NULL,
      user_id INT NOT NULL,
      at DATETIME(3) NOT NULL,
      text MEDIUMTEXT NULL,
      from_value VARCHAR(255) NULL,
      to_value VARCHAR(255) NULL,
      data MEDIUMTEXT NULL,
      hidden TINYINT NOT NULL DEFAULT 0,
      hidden_by INT NULL,
      KEY cm_proposal_event_proposal (proposal_id, event_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`
  ],
  [
    async (q) => {
      // what a task's uri is: a code system's (null) or a map's ('map'): who may see the task
      if (!await hasColumn(q, 'task', 'subject')) {
        await q.run('ALTER TABLE task ADD COLUMN subject VARCHAR(8) NULL AFTER uri');
      }
    }
  ],
  [
    `CREATE TABLE IF NOT EXISTS cm_owner_group (
      map_id INT NOT NULL,
      auth_group_id INT NOT NULL,
      PRIMARY KEY (map_id, auth_group_id)
    ) ENGINE=InnoDB`
  ],
  [
    async (q) => {
      // the code system version whose terminology file defined the map (read-only maps)
      if (!await hasColumn(q, 'concept_map', 'defined_by')) {
        await q.run('ALTER TABLE concept_map ADD COLUMN defined_by INT NULL AFTER snomed_edition, ADD KEY concept_map_defined_by (defined_by)');
      }
    }
  ],
  [
    `CREATE TABLE IF NOT EXISTS user_score (
      score_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      action VARCHAR(24) NOT NULL,
      subject VARCHAR(64) NOT NULL,
      points INT NOT NULL,
      at DATETIME(3) NOT NULL,
      text VARCHAR(1024) NULL,
      proposal_id INT NULL,
      map_id INT NULL,
      task_id BIGINT NULL,
      UNIQUE KEY user_score_once (user_id, action, subject),
      KEY user_score_user (user_id, at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,
    // what was done before scores were kept
    async (q) => require('./scores').backfillScores(q, require('./tasks').TASK_KINDS)
  ],
  [
    async (q) => {
      // how many current elements each group has (counting them for the lists of maps took seconds)
      if (!await hasColumn(q, 'cm_group', 'element_count')) {
        await q.run('ALTER TABLE cm_group ADD COLUMN element_count INT NOT NULL DEFAULT 0');
      }
      await q.run(`UPDATE cm_group g SET element_count = (SELECT COUNT(*) FROM cm_element e WHERE e.group_id = g.group_id AND e.valid_to IS NULL)`);
    }
  ]
];

/**
 * Bring the database up to SCHEMA_VERSION. Each step runs once; the version is kept in
 * schema_info. (DDL commits as it goes in MySQL, so a step is written to be run again safely.)
 * @param {import('./db').MappingsDatabase} db
 */
async function migrate(db) {
  await db.read(async (q) => {
    await q.run(`CREATE TABLE IF NOT EXISTS schema_info (
      id INT NOT NULL PRIMARY KEY, version INT NOT NULL) ENGINE=InnoDB`);
    await q.run('INSERT IGNORE INTO schema_info (id, version) VALUES (1, 0)');
    // one process brings the schema up to date at a time
    const lock = await q.get('SELECT GET_LOCK(?, 60) AS got', ['fhirsmith-mappings-schema']);
    if (!lock || Number(lock.got) !== 1) {
      throw new Error('mappings: could not get the schema lock');
    }
    try {
      let version = Number((await q.get('SELECT version FROM schema_info WHERE id = 1')).version);
      if (version > SCHEMA_VERSION) {
        throw new Error(`mappings: the database's schema (version ${version}) is newer than this server knows (${SCHEMA_VERSION})`);
      }
      while (version < SCHEMA_VERSION) {
        for (const step of STEPS[version]) {
          if (typeof step === 'function') {
            await step(q);
          } else {
            await q.run(step);
          }
        }
        version++;
        await q.run('UPDATE schema_info SET version = ? WHERE id = 1', [version]);
      }
    } finally {
      await q.get('SELECT RELEASE_LOCK(?) AS released', ['fhirsmith-mappings-schema']);
    }
  });
}

module.exports = { migrate, SCHEMA_VERSION };
