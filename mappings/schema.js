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
 *   cs_line      one per code system (one per SNOMED CT edition, later): its URL, who may see it,
 *                and its current version
 *   cs_version   one per version loaded. state 'ready' is the "complete" marker: a version is
 *                only read once its load has finished. structure 'present' while its
 *                relationships and closure are kept (the current version, and versions something
 *                is pinned to); 'dropped' once they are removed to save space
 *   code         one per code ever seen in the line, whatever version: stable code_id across
 *                versions, and the latest display (denormalised, for search and lists)
 *   code_version a code's facts in one version: display, definition, status
 *   code_designation, code_property   the rest of a code's facts in one version (parent and child
 *                properties are not here: they are the hierarchy, in cs_rel)
 *   cs_property  the properties a version declares
 *   cs_rel       child -> parent, per version (while its structure is kept)
 *   cs_closure   ancestor -> descendant, per version (while its structure is kept; built only for
 *                an is-a hierarchy)
 *
 *   task         the background tasks (tasks.js); uri: the code system it is about, once known
 *                (who may see a task depends on it)
 *
 * Codes are compared exactly (utf8mb4_bin); displays case-insensitively, for search.
 *
 * @module mappings/schema
 */

const SCHEMA_VERSION = 1;

// each entry brings the schema from version i to i + 1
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
      structure VARCHAR(16) NOT NULL DEFAULT 'present',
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
        for (const sql of STEPS[version]) {
          await q.run(sql);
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
