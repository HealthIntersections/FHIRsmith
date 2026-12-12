//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Code systems across versions, in the module's database (the tables: schema.js).
 *
 * Loading a version writes its rows in batches, each in its own transaction, and marks the
 * version ready at the end (the "complete" marker: readers only see ready versions). If the load
 * fails, or its task is abandoned, discardVersion takes the rows away again.
 *
 * The current version of a line is the highest version by the CodeSystem's version algorithm
 * when the versions declare one, else the one loaded last; a manager can fix it instead. Only the
 * current version, and versions something is pinned to, keep their relationships and closure
 * ("structure"): the others' are dropped, to save space. A version that won't be current when
 * it is loaded is loaded without them.
 *
 * @module mappings/cs-store
 */

const { VersionUtilities } = require('../library/fhir/version-utilities');

const BATCH = 5000;
const DELETE_BATCH = 50000;
const STATE = Object.freeze({ LOADING: 'loading', READY: 'ready' });
const VISIBILITY = Object.freeze(['public', 'login', 'managers']);
const DISPLAY_MAX = 2048;

/** % _ and \ written so LIKE takes them literally */
function likeEscape(s) {
  return s.replace(/[\\%_]/g, c => '\\' + c);
}

/**
 * Versions in release order, oldest first: by version algorithm when every version declares one,
 * else in the order they were loaded
 * @param {Array<{version_id: number, version: string, version_algorithm: string|null}>} versions
 */
function releaseOrder(versions) {
  const list = [...versions];
  if (list.length && list.every(v => v.version_algorithm)) {
    return list.sort((a, b) => VersionUtilities.compareVersionsGeneral(a.version, b.version) || a.version_id - b.version_id);
  }
  return list.sort((a, b) => a.version_id - b.version_id);
}

class CodeSystemStore {
  /**
   * @param {import('./db').MappingsDatabase} db
   */
  constructor(db) {
    this.db = db;
  }

  // ---- reading ----

  /** Every line, with its current version and how many versions are ready */
  async lines() {
    return this.db.read(q => q.all(`SELECT l.*, v.version AS current_version, v.title AS current_title, v.concept_count,
        (SELECT COUNT(*) FROM cs_version x WHERE x.line_id = l.line_id AND x.state = ?) AS version_count
      FROM cs_line l LEFT JOIN cs_version v ON v.version_id = l.current_version_id
      ORDER BY COALESCE(l.title, l.uri)`, [STATE.READY]));
  }

  async line(lineId) {
    return this.db.read(q => q.get(`SELECT l.*, v.version AS current_version FROM cs_line l
      LEFT JOIN cs_version v ON v.version_id = l.current_version_id WHERE l.line_id = ?`, [lineId]));
  }

  /** The line's ready versions, in release order (oldest first) */
  async versions(lineId) {
    const rows = await this.db.read(q => q.all(`SELECT version_id, line_id, version, version_algorithm, name, title, status, release_date,
        hierarchy_meaning, is_a, concept_count, structure, pin_count, user_login, loaded
      FROM cs_version WHERE line_id = ? AND state = ?`, [lineId, STATE.READY]));
    return releaseOrder(rows);
  }

  async version(versionId) {
    return this.db.read(q => q.get('SELECT * FROM cs_version WHERE version_id = ? AND state = ?', [versionId, STATE.READY]));
  }

  /**
   * Codes whose code starts with the text, or whose latest display contains it: exact codes
   * first, then codes that start with it, then displays
   * @param {number} lineId
   * @param {string} text
   * @param {{all?: boolean, limit?: number}} [options] - all: codes not in the current version too
   */
  async search(lineId, text, options = {}) {
    const t = String(text || '').trim();
    if (!t) {
      return [];
    }
    const limit = Math.min(Math.max(Number(options.limit) || 50, 1), 200);
    const current = options.all ? '' : ' AND in_current = 1';
    const like = likeEscape(t);
    return this.db.read(async (q) => {
      const byCode = await q.all(`SELECT code_id, code, display, in_current FROM code
        WHERE line_id = ? AND code LIKE ?${current} ORDER BY (code = ?) DESC, CHAR_LENGTH(code), code LIMIT ?`,
      [lineId, like + '%', t, limit]);
      if (byCode.length >= limit) {
        return byCode;
      }
      const seen = new Set(byCode.map(r => r.code_id));
      const byDisplay = await q.all(`SELECT code_id, code, display, in_current FROM code
        WHERE line_id = ? AND display LIKE ?${current} ORDER BY CHAR_LENGTH(display), display LIMIT ?`,
      [lineId, '%' + like + '%', limit]);
      return byCode.concat(byDisplay.filter(r => !seen.has(r.code_id))).slice(0, limit);
    });
  }

  /**
   * Everything about a code in one version (default: the current one), and its history
   * @param {number} lineId
   * @param {string} code
   * @param {number|null} versionId
   * @returns {Promise<Object|null>} null if the line never had the code
   */
  async codeDetail(lineId, code, versionId) {
    const line = await this.line(lineId);
    if (!line) {
      return null;
    }
    return this.db.read(async (q) => {
      const c = await q.get('SELECT * FROM code WHERE line_id = ? AND code = ?', [lineId, code]);
      if (!c) {
        return null;
      }
      const versions = releaseOrder(await q.all(`SELECT v.version_id, v.version, v.version_algorithm, v.structure, v.is_a,
          cv.code_id AS present, cv.display, cv.inactive, cv.deprecated, cv.not_selectable, cv.status
        FROM cs_version v LEFT JOIN code_version cv ON cv.version_id = v.version_id AND cv.code_id = ?
        WHERE v.line_id = ? AND v.state = ?`, [c.code_id, lineId, STATE.READY]));
      const vid = Number(versionId) || line.current_version_id;
      const version = versions.find(v => v.version_id === vid) || null;
      const detail = { line, code: c, versions, version, facts: null, designations: [], properties: [], parents: null, children: null, childCount: 0 };
      if (!version || !version.present) {
        return detail;
      }
      detail.facts = await q.get('SELECT * FROM code_version WHERE version_id = ? AND code_id = ?', [vid, c.code_id]);
      detail.designations = await q.all('SELECT * FROM code_designation WHERE version_id = ? AND code_id = ? ORDER BY seq', [vid, c.code_id]);
      detail.properties = await q.all('SELECT * FROM code_property WHERE version_id = ? AND code_id = ? ORDER BY seq', [vid, c.code_id]);
      if (version.structure === 'present') {
        const related = (join, where) => `SELECT c.code, COALESCE(cv.display, c.display) AS display FROM cs_rel r
          JOIN code c ON c.code_id = r.${join}
          LEFT JOIN code_version cv ON cv.version_id = r.version_id AND cv.code_id = c.code_id
          WHERE r.version_id = ? AND r.${where} = ? ORDER BY c.code LIMIT 500`;
        detail.parents = await q.all(related('parent_id', 'child_id'), [vid, c.code_id]);
        detail.children = await q.all(related('child_id', 'parent_id'), [vid, c.code_id]);
        detail.childCount = Number((await q.get('SELECT COUNT(*) AS n FROM cs_rel WHERE version_id = ? AND parent_id = ?', [vid, c.code_id])).n);
      }
      return detail;
    });
  }

  // ---- managing ----

  /**
   * @param {number} lineId
   * @param {{visibility?: string, title?: string, currentVersionId?: number|null}} changes -
   *   currentVersionId: fix the current version (null: choose it by version again)
   */
  async updateLine(lineId, changes) {
    if (changes.visibility !== undefined && !VISIBILITY.includes(changes.visibility)) {
      throw new Error(`Unknown visibility ${changes.visibility}`);
    }
    await this.db.write(async (q) => {
      if (changes.visibility !== undefined) {
        await q.run('UPDATE cs_line SET visibility = ? WHERE line_id = ?', [changes.visibility, lineId]);
      }
      if (changes.title !== undefined) {
        await q.run('UPDATE cs_line SET title = ? WHERE line_id = ?', [changes.title || null, lineId]);
      }
    });
    if (changes.currentVersionId !== undefined) {
      if (changes.currentVersionId === null) {
        await this.db.write(q => q.run('UPDATE cs_line SET current_fixed = 0 WHERE line_id = ?', [lineId]));
      } else {
        const v = await this.version(changes.currentVersionId);
        if (!v || v.line_id !== lineId) {
          throw new Error('That version is not a version of this code system');
        }
        if (v.structure !== 'present') {
          throw new Error(`Version ${v.version}'s relationships were not kept, so it can't be made current: load it again`);
        }
        await this.db.write(q => q.run('UPDATE cs_line SET current_fixed = 1, current_version_id = ? WHERE line_id = ?', [v.version_id, lineId]));
      }
      await this.refreshCurrent(lineId);
    }
  }

  /** The version that should be current, by the rule (ignoring a fixed choice) */
  async chooseCurrent(lineId) {
    const versions = await this.versions(lineId);
    return versions.length ? versions[versions.length - 1].version_id : null;
  }

  /**
   * Make the line's current version the right one, bring the codes' latest displays and
   * in_current up to date, and drop the structure of versions that no longer need it
   * @param {number} lineId
   */
  async refreshCurrent(lineId) {
    const line = await this.line(lineId);
    let current = line.current_version_id;
    if (!line.current_fixed || !current) {
      current = await this.chooseCurrent(lineId);
      await this.db.write(q => q.run('UPDATE cs_line SET current_version_id = ? WHERE line_id = ?', [current, lineId]));
    }
    if (!current) {
      return;
    }
    await this.db.write(async (q) => {
      await q.run('UPDATE code SET in_current = 0 WHERE line_id = ? AND in_current = 1', [lineId]);
      await q.run(`UPDATE code c JOIN code_version cv ON cv.code_id = c.code_id AND cv.version_id = ?
        SET c.in_current = 1, c.display = LEFT(cv.display, ${DISPLAY_MAX}), c.display_version_id = cv.version_id
        WHERE c.line_id = ?`, [current, lineId]);
    });
    const drop = await this.db.read(q => q.all(`SELECT version_id FROM cs_version
      WHERE line_id = ? AND version_id <> ? AND pin_count = 0 AND structure = 'present' AND state = ?`, [lineId, current, STATE.READY]));
    for (const v of drop) {
      await this.dropStructure(v.version_id);
    }
  }

  async dropStructure(versionId) {
    await this.db.write(q => q.run('UPDATE cs_version SET structure = ? WHERE version_id = ?', ['dropped', versionId]));
    for (const table of ['cs_closure', 'cs_rel']) {
      await this.deleteAll(table, versionId);
    }
  }

  async deleteAll(table, versionId) {
    for (;;) {
      const r = await this.db.write(q => q.run(`DELETE FROM ${table} WHERE version_id = ? LIMIT ${DELETE_BATCH}`, [versionId]));
      if (r.changes < DELETE_BATCH) {
        return;
      }
    }
  }

  /**
   * Take a version away, and whatever only it had (its codes, and the line if it has no versions left)
   * @param {number} versionId
   */
  async discardVersion(versionId) {
    const v = await this.db.read(q => q.get('SELECT * FROM cs_version WHERE version_id = ?', [versionId]));
    if (!v) {
      return;
    }
    for (const table of ['cs_closure', 'cs_rel', 'code_property', 'code_designation', 'cs_property', 'code_version']) {
      await this.deleteAll(table, versionId);
    }
    await this.db.write(async (q) => {
      await q.run('UPDATE cs_line SET current_version_id = NULL, current_fixed = 0 WHERE line_id = ? AND current_version_id = ?', [v.line_id, versionId]);
      await q.run('DELETE FROM cs_version WHERE version_id = ?', [versionId]);
      await q.run(`DELETE c FROM code c LEFT JOIN code_version cv ON cv.code_id = c.code_id
        WHERE c.line_id = ? AND cv.code_id IS NULL`, [v.line_id]);
      const left = await q.get('SELECT COUNT(*) AS n FROM cs_version WHERE line_id = ?', [v.line_id]);
      if (Number(left.n) === 0) {
        await q.run('DELETE FROM cs_line WHERE line_id = ?', [v.line_id]);
      }
    });
    const line = await this.line(v.line_id);
    if (line) {
      await this.refreshCurrent(v.line_id);
    }
  }

  // ---- loading ----

  /**
   * Make (or find) the line for a URL, and the version's row, state loading
   * @param {Object} header - extractVersion's header
   * @param {{taskId?: number, user?: {id: number, login: string}, visibility?: string}} info
   * @returns {Promise<{lineId: number, versionId: number, keepStructure: boolean}>}
   */
  async startVersion(header, info) {
    const visibility = VISIBILITY.includes(info.visibility) ? info.visibility : 'public';
    const ids = await this.db.write(async (q) => {
      await q.run('INSERT IGNORE INTO cs_line (uri, title, visibility, created) VALUES (?, ?, ?, NOW(3))',
        [header.url, header.title || header.name, visibility]);
      const line = await q.get('SELECT * FROM cs_line WHERE uri = ? FOR UPDATE', [header.url]);
      const existing = await q.get('SELECT state FROM cs_version WHERE line_id = ? AND version = ?', [line.line_id, header.version]);
      if (existing) {
        throw new Error(existing.state === STATE.READY ? `Version ${header.version} of ${header.url} is already loaded`
          : `Version ${header.version} of ${header.url} is being loaded already`);
      }
      const r = await q.run(`INSERT INTO cs_version (line_id, version, version_algorithm, name, title, status, release_date, hierarchy_meaning,
          is_a, state, structure, resource, task_id, user_id, user_login, loaded)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'present', ?, ?, ?, ?, NOW(3))`,
      [line.line_id, header.version, header.versionAlgorithm, header.name, header.title, header.status, header.releaseDate,
        header.hierarchyMeaning, header.isA ? 1 : 0, STATE.LOADING, header.resource, info.taskId || null,
        info.user ? info.user.id : null, info.user ? info.user.login : null]);
      return { lineId: line.line_id, versionId: r.lastId, fixed: !!line.current_fixed };
    });
    // will it be current? (if not, and nothing is pinned to it, its structure isn't kept)
    let keepStructure = !ids.fixed;
    if (keepStructure) {
      const versions = await this.db.read(q => q.all('SELECT version_id, version, version_algorithm FROM cs_version WHERE line_id = ? AND (state = ? OR version_id = ?)',
        [ids.lineId, STATE.READY, ids.versionId]));
      const order = releaseOrder(versions);
      keepStructure = order[order.length - 1].version_id === ids.versionId;
    }
    return { lineId: ids.lineId, versionId: ids.versionId, keepStructure };
  }

  /**
   * Load a version's rows (extractVersion's output) and mark it ready
   * @param {{header: Object, properties: Object[], concepts: Object[], edges: Array}} content
   * @param {{taskId?: number, user?: Object, visibility?: string, progress?: function(string): Promise<void>, closure: function(Array): Array}} info
   * @returns {Promise<{lineId: number, versionId: number, concepts: number, edges: number, closure: number, current: boolean}>}
   */
  async loadVersion(content, info) {
    const progress = info.progress || (async () => {});
    const { lineId, versionId, keepStructure } = await this.startVersion(content.header, info);
    try {
      await this.db.write(q => q.insertMany('cs_property', ['version_id', 'seq', 'code', 'uri', 'type', 'description'],
        content.properties.map((p, i) => [versionId, i, p.code, p.uri, p.type, p.description])));

      const ids = new Map(); // code -> code_id
      const concepts = content.concepts;
      for (let i = 0; i < concepts.length; i += BATCH) {
        const batch = concepts.slice(i, i + BATCH);
        await this.db.write(async (q) => {
          await q.insertMany('code', ['line_id', 'code', 'display', 'display_version_id'],
            batch.map(c => [lineId, c.code, c.display ? c.display.slice(0, DISPLAY_MAX) : null, versionId]), 'INSERT IGNORE');
          const rows = await q.all(`SELECT code_id, code FROM code WHERE line_id = ? AND code IN (${batch.map(() => '?').join(', ')})`,
            [lineId, ...batch.map(c => c.code)]);
          for (const r of rows) {
            ids.set(r.code, r.code_id);
          }
          await q.insertMany('code_version', ['version_id', 'code_id', 'display', 'definition', 'inactive', 'deprecated', 'not_selectable', 'status'],
            batch.map(c => [versionId, ids.get(c.code), c.display, c.definition, c.inactive ? 1 : 0, c.deprecated ? 1 : 0, c.notSelectable ? 1 : 0, c.status]));
          const designations = [];
          const properties = [];
          for (const c of batch) {
            c.designations.forEach((d, n) => designations.push([versionId, ids.get(c.code), n, d.language, d.useSystem, d.useCode, d.useDisplay, d.value]));
            c.properties.forEach((p, n) => properties.push([versionId, ids.get(c.code), n, p.code, p.type, p.value, p.system, p.display]));
          }
          await q.insertMany('code_designation', ['version_id', 'code_id', 'seq', 'language', 'use_system', 'use_code', 'use_display', 'value'], designations);
          await q.insertMany('code_property', ['version_id', 'code_id', 'seq', 'property', 'value_type', 'value', 'value_system', 'value_display'], properties);
        });
        await progress(`Concepts: ${Math.min(i + BATCH, concepts.length).toLocaleString()} of ${concepts.length.toLocaleString()}`);
      }

      let closureCount = 0;
      if (keepStructure) {
        const edges = content.edges.map(([child, parent]) => [ids.get(child), ids.get(parent)]);
        for (let i = 0; i < edges.length; i += BATCH * 4) {
          await this.db.write(q => q.insertMany('cs_rel', ['version_id', 'child_id', 'parent_id'],
            edges.slice(i, i + BATCH * 4).map(([c, p]) => [versionId, c, p])));
        }
        await progress(`Relationships: ${edges.length.toLocaleString()}`);
        if (content.header.isA) {
          const pairs = info.closure(edges);
          closureCount = pairs.length;
          for (let i = 0; i < pairs.length; i += BATCH * 4) {
            await this.db.write(q => q.insertMany('cs_closure', ['version_id', 'ancestor_id', 'descendant_id'],
              pairs.slice(i, i + BATCH * 4).map(([a, d]) => [versionId, a, d])));
            await progress(`Closure: ${Math.min(i + BATCH * 4, pairs.length).toLocaleString()} of ${pairs.length.toLocaleString()}`);
          }
        }
      }

      // the complete marker
      await this.db.write(q => q.run('UPDATE cs_version SET state = ?, structure = ?, concept_count = ? WHERE version_id = ?',
        [STATE.READY, keepStructure ? 'present' : 'dropped', concepts.length, versionId]));
      await progress('Updating the current version');
      await this.refreshCurrent(lineId);
      const line = await this.line(lineId);
      return { lineId, versionId, concepts: concepts.length, edges: keepStructure ? content.edges.length : 0, closure: closureCount,
        current: line.current_version_id === versionId };
    } catch (e) {
      await this.discardVersion(versionId);
      throw e;
    }
  }

  /** The versions left in state loading by a task that never finished */
  async loadingVersionsOf(taskId) {
    return this.db.read(q => q.all('SELECT version_id FROM cs_version WHERE task_id = ? AND state = ?', [taskId, STATE.LOADING]));
  }
}

module.exports = { CodeSystemStore, releaseOrder, likeEscape, VISIBILITY, STATE };
