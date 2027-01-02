//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Proposals in the database (schema.js: cm_proposal, cm_proposal_target, cm_proposal_event,
 * cm_category). Who may do what is the module's to check (mappings.js); what a proposal says is
 * checked in proposal-content.js.
 *
 * @module mappings/proposal-store
 */

const { STATE, likeEscape } = require('../tx/view/cs-store');
const { elementJson, targetCodes, CLOSED_STATUSES, STATUSES } = require('./proposal-content');

const PAGE = 50;


/**
 * Limit a query on cm_proposal p to the proposals someone may see: on the maps they may see
 * (mapIds), and the hidden ones only on the maps they edit (hiddenFor)
 * @returns {boolean} false: they may see none
 */
function visibleOnly(f, where, args) {
  if (!f || !Array.isArray(f.mapIds) || !f.mapIds.length) {
    return false;
  }
  const ids = (xs) => xs.map(() => '?').join(',');
  where.push(`p.map_id IN (${ids(f.mapIds)})`);
  args.push(...f.mapIds);
  const hiddenFor = f.hiddenFor || [];
  where.push(hiddenFor.length ? `(p.hidden = 0 OR p.map_id IN (${ids(hiddenFor)}))` : 'p.hidden = 0');
  args.push(...hiddenFor);
  return true;
}
class ProposalStore {
  /**
   * @param {import('./db').MappingsDatabase} db
   * @param {import('./cm-store').ConceptMapStore} maps
   */
  constructor(db, maps) {
    this.db = db;
    this.maps = maps;
  }

  // ---- what a proposal is about ----

  /**
   * A group, with its map, its scope on each side (each line with the version to search: the
   * last in the range, or the line's current version), and the attributes its map declares
   * @param {number} groupId
   */
  async group(groupId) {
    return this.db.read(async (q) => {
      const g = await q.get(`SELECT g.*, m.url AS map_url, m.version AS map_version, m.title AS map_title, m.name AS map_name, m.visibility AS map_visibility,
          m.defined_by, dl.uri AS defined_by_uri
        FROM cm_group g JOIN concept_map m ON m.map_id = g.map_id
        LEFT JOIN cs_version dv ON dv.version_id = m.defined_by LEFT JOIN cs_line dl ON dl.line_id = dv.line_id
        WHERE g.group_id = ? AND m.state = ?`, [groupId, STATE.READY]);
      if (!g) {
        return null;
      }
      const scope = await q.all(`SELECT s.side, s.line_id, l.uri, l.edition, l.title AS line_title, l.visibility, v.version
        FROM cm_group_scope s JOIN cs_line l ON l.line_id = s.line_id
        LEFT JOIN cs_version v ON v.version_id = COALESCE(s.to_version_id, l.current_version_id)
        WHERE s.group_id = ? ORDER BY s.line_id`, [groupId]);
      g.scope = { source: scope.filter(s => s.side === 'source'), target: scope.filter(s => s.side === 'target') };
      g.attributes = (await q.all(`SELECT DISTINCT code FROM cm_attr_def WHERE map_id = ? AND kind = 'attribute' ORDER BY code`, [g.map_id])).map(r => r.code);
      return g;
    });
  }

  /** The groups whose source scope has a line (a new mapping from one of its codes): not of the maps terminology files defined (read-only) */
  async groupsFrom(lineId) {
    return this.db.read(q => q.all(`SELECT g.group_id, g.seq, g.map_id, g.source_uri, g.target_uri, m.url AS map_url, m.version AS map_version,
        m.title AS map_title, m.name AS map_name, m.visibility AS map_visibility
      FROM cm_group_scope s JOIN cm_group g ON g.group_id = s.group_id JOIN concept_map m ON m.map_id = g.map_id
      WHERE s.line_id = ? AND s.side = 'source' AND m.state = ? AND m.defined_by IS NULL ORDER BY COALESCE(m.title, m.name, m.url), m.version, g.seq`,
    [lineId, STATE.READY]));
  }

  /**
   * The current element of a group for a code, or with an id: with its targets and their
   * attributes (fillElements), or null
   * @param {{groupId?: number, code?: string, elementId?: number}} which
   * @param {function} [canView] - canView(line): the lines whose displays the viewer may see
   */
  async element({ groupId, code, elementId }, canView = () => true) {
    return this.db.read(async (q) => {
      const e = elementId
        ? await q.get('SELECT * FROM cm_element WHERE element_id = ? AND valid_to IS NULL', [elementId])
        : await q.get('SELECT * FROM cm_element WHERE group_id = ? AND current_code = ?', [groupId, code]);
      if (!e) {
        return null;
      }
      await this.maps.fillElements(q, [e], canView);
      return e;
    });
  }

  // ---- making and changing proposals ----

  /**
   * A new proposal: created, with its first event
   * @param {{mapId: number, groupId: number, elementId: number|null, base: Object|null, action: string, kind: string,
   *   justification: string, proposed: Object|null}} p - base: the element as it is
   * @param {{id: number, login: string, name?: string}} user
   * @returns {Promise<number>} its id
   */
  async create(p, user) {
    return this.db.write(async (q) => {
      const userId = await this.maps.noteUser(q, user);
      const now = new Date();
      const r = await q.run(`INSERT INTO cm_proposal (map_id, group_id, element_id, code, action, kind, status, base, proposed, justification, user_id, created, updated)
        VALUES (?, ?, ?, ?, ?, ?, 'proposed', ?, ?, ?, ?, ?, ?)`,
      [p.mapId, p.groupId, p.elementId, p.base ? p.base.code : p.proposed.code, p.action, p.kind, p.base ? JSON.stringify(p.base) : null,
        p.proposed ? JSON.stringify(p.proposed) : null, p.justification, userId, now, now]);
      await this.writeTargets(q, r.lastId, p.base, p.proposed);
      await q.run('INSERT INTO cm_proposal_event (proposal_id, kind, user_id, at) VALUES (?, \'created\', ?, ?)', [r.lastId, userId, now]);
      return r.lastId;
    });
  }

  async writeTargets(q, proposalId, base, proposed) {
    await q.run('DELETE FROM cm_proposal_target WHERE proposal_id = ?', [proposalId]);
    const codes = [...new Set([...targetCodes(base), ...targetCodes(proposed)])];
    await q.insertMany('cm_proposal_target', ['proposal_id', 'code'], codes.map(c => [proposalId, c]), 'INSERT IGNORE');
  }

  /**
   * The proposer's revision: what it does, and why (the event keeps what it said before)
   * @param {number} id
   * @param {{action: string, kind: string, justification: string, proposed: Object|null}} p
   * @param {Object} user
   */
  async revise(id, p, user) {
    await this.db.write(async (q) => {
      const userId = await this.maps.noteUser(q, user);
      const was = await q.get('SELECT action, kind, justification, proposed, base FROM cm_proposal WHERE proposal_id = ? FOR UPDATE', [id]);
      const now = new Date();
      await q.run('UPDATE cm_proposal SET action = ?, kind = ?, justification = ?, proposed = ?, updated = ? WHERE proposal_id = ?',
        [p.action, p.kind, p.justification, p.proposed ? JSON.stringify(p.proposed) : null, now, id]);
      await this.writeTargets(q, id, was.base ? JSON.parse(was.base) : null, p.proposed);
      await q.run('INSERT INTO cm_proposal_event (proposal_id, kind, user_id, at, data) VALUES (?, \'revised\', ?, ?, ?)',
        [id, userId, now, JSON.stringify({ action: was.action, kind: was.kind, justification: was.justification, proposed: was.proposed ? JSON.parse(was.proposed) : null })]);
    });
  }

  /**
   * A comment, added to the history
   * @returns {Promise<number>} the event's id
   */
  async comment(id, text, user) {
    return this.event(id, user, { kind: 'comment', text });
  }

  /**
   * An event: the history, and the proposal's updated time
   * @param {{kind: string, text?: string, from?: string, to?: string}} e
   * @returns {Promise<number>} the event's id
   */
  async event(id, user, e, change = null) {
    return this.db.write(async (q) => {
      const userId = await this.maps.noteUser(q, user);
      const now = new Date();
      if (change) {
        await q.run(`UPDATE cm_proposal SET ${change.column} = ?, updated = ? WHERE proposal_id = ?`, [change.value, now, id]);
      } else {
        await q.run('UPDATE cm_proposal SET updated = ? WHERE proposal_id = ?', [now, id]);
      }
      const r = await q.run('INSERT INTO cm_proposal_event (proposal_id, kind, user_id, at, text, from_value, to_value) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, e.kind, userId, now, e.text || null, e.from === undefined ? null : e.from, e.to === undefined ? null : e.to]);
      return r.lastId;
    });
  }

  /**
   * A status change (an editor's, or the proposer withdrawing: closed), with a note if given
   * @param {string} status
   * @param {{note?: string, kind?: string}} [options] - kind: the event's (default status)
   */
  async setStatus(id, status, user, { note = null, kind = 'status' } = {}) {
    if (!STATUSES.includes(status)) {
      throw new Error(`Unknown status ${status}`);
    }
    const p = await this.db.read(q => q.get('SELECT status FROM cm_proposal WHERE proposal_id = ?', [id]));
    await this.event(id, user, { kind, text: note, from: p.status, to: status }, { column: 'status', value: status });
  }

  /** The editors' category (null: none) */
  async setCategory(id, categoryId, user) {
    const p = await this.db.read(q => q.get(`SELECT c.name FROM cm_proposal p LEFT JOIN cm_category c ON c.category_id = p.category_id
      WHERE p.proposal_id = ?`, [id]));
    const c = categoryId ? await this.db.read(q => q.get('SELECT name FROM cm_category WHERE category_id = ?', [categoryId])) : null;
    await this.event(id, user, { kind: 'category', from: p && p.name ? p.name : null, to: c ? c.name : null }, { column: 'category_id', value: categoryId || null });
  }

  /** Hide the proposal (or show it again) */
  async setHidden(id, hidden, user) {
    await this.event(id, user, { kind: hidden ? 'hidden' : 'shown' }, { column: 'hidden', value: hidden ? 1 : 0 });
  }

  /** Hide a comment (or show it again): it stays in the history, hidden */
  async setEventHidden(id, eventId, hidden, user) {
    await this.db.write(async (q) => {
      const userId = await this.maps.noteUser(q, user);
      await q.run('UPDATE cm_proposal_event SET hidden = ?, hidden_by = ? WHERE event_id = ? AND proposal_id = ? AND kind = \'comment\'',
        [hidden ? 1 : 0, hidden ? userId : null, eventId, id]);
    });
  }

  // ---- reading ----

  /** A proposal, with its map's and group's details, its category and who made it */
  async get(id) {
    return this.db.read(async (q) => {
      const p = await q.get(`SELECT p.*, u.login AS user_login, c.name AS category_name, m.url AS map_url, m.version AS map_version,
          m.title AS map_title, m.name AS map_name, m.visibility AS map_visibility, m.defined_by AS map_defined_by, dl.uri AS map_defined_by_uri,
          g.seq AS group_seq, g.source_uri, g.target_uri
        FROM cm_proposal p JOIN app_user u ON u.user_id = p.user_id JOIN concept_map m ON m.map_id = p.map_id
        LEFT JOIN cs_version dv ON dv.version_id = m.defined_by LEFT JOIN cs_line dl ON dl.line_id = dv.line_id
        JOIN cm_group g ON g.group_id = p.group_id LEFT JOIN cm_category c ON c.category_id = p.category_id
        WHERE p.proposal_id = ? AND m.state = ?`, [id, STATE.READY]);
      if (p) {
        p.base = p.base ? JSON.parse(p.base) : null;
        p.proposed = p.proposed ? JSON.parse(p.proposed) : null;
      }
      return p || null;
    });
  }

  /** A proposal's history, in order */
  async events(id) {
    const rows = await this.db.read(q => q.all(`SELECT e.*, u.login AS user_login FROM cm_proposal_event e JOIN app_user u ON u.user_id = e.user_id
      WHERE e.proposal_id = ? ORDER BY e.event_id`, [id]));
    for (const r of rows) {
      r.data = r.data ? JSON.parse(r.data) : null;
    }
    return rows;
  }

  /**
   * Proposals, newest change first
   * @param {Object} f - status ('open', 'all', or one), userId (the proposer), lineId (proposals on groups with
   *   the line in their scope, either side), code (with lineId: the proposals using it as their
   *   source or a target), categoryId, mapId, groupId; mapIds: the maps the viewer may see;
   *   hiddenFor: the maps whose hidden proposals the viewer may see (an editor's)
   * @param {{offset?: number, limit?: number}} [page]
   * @returns {Promise<{total: number, offset: number, limit: number, rows: Object[]}>}
   */
  async list(f, { offset = 0, limit = PAGE } = {}) {
    const where = [];
    const args = [];
    const ids = (xs) => xs.map(() => '?').join(',');
    if (!visibleOnly(f, where, args)) {
      return { total: 0, offset, limit, rows: [] };
    }
    if (f.status === 'open') {
      where.push(`p.status NOT IN (${ids(CLOSED_STATUSES)})`);
      args.push(...CLOSED_STATUSES);
    } else if (STATUSES.includes(f.status)) {
      where.push('p.status = ?');
      args.push(f.status);
    }
    if (f.userId) {
      where.push('p.user_id = ?');
      args.push(f.userId);
    }
    if (f.categoryId) {
      where.push('p.category_id = ?');
      args.push(f.categoryId);
    }
    if (f.mapId) {
      where.push('p.map_id = ?');
      args.push(f.mapId);
    }
    if (f.groupId) {
      where.push('p.group_id = ?');
      args.push(f.groupId);
    }
    if (f.lineId && f.code) {
      where.push(`(EXISTS (SELECT 1 FROM cm_group_scope s WHERE s.group_id = p.group_id AND s.line_id = ? AND s.side = 'source') AND
          (p.code = ? OR p.proposed LIKE ?)
        OR EXISTS (SELECT 1 FROM cm_group_scope s WHERE s.group_id = p.group_id AND s.line_id = ? AND s.side = 'target') AND
          EXISTS (SELECT 1 FROM cm_proposal_target t WHERE t.proposal_id = p.proposal_id AND t.code = ?))`);
      // (a proposal that changes its element's code: the proposed code, which its JSON starts with)
      args.push(f.lineId, f.code, `{"code":${likeEscape(JSON.stringify(f.code))},%`, f.lineId, f.code);
    } else if (f.lineId) {
      where.push('EXISTS (SELECT 1 FROM cm_group_scope s WHERE s.group_id = p.group_id AND s.line_id = ?)');
      args.push(f.lineId);
    } else if (f.code) {
      where.push('(p.code = ? OR EXISTS (SELECT 1 FROM cm_proposal_target t WHERE t.proposal_id = p.proposal_id AND t.code = ?))');
      args.push(f.code, f.code);
    }
    const from = `FROM cm_proposal p JOIN app_user u ON u.user_id = p.user_id JOIN concept_map m ON m.map_id = p.map_id
      JOIN cm_group g ON g.group_id = p.group_id LEFT JOIN cm_category c ON c.category_id = p.category_id WHERE ${where.join(' AND ')}`;
    return this.db.read(async (q) => {
      const total = Number((await q.get(`SELECT COUNT(*) AS n ${from}`, args)).n);
      const rows = await q.all(`SELECT p.proposal_id, p.map_id, p.group_id, p.code, p.action, p.kind, p.status, p.hidden, p.created, p.updated, p.proposed, p.base,
          u.login AS user_login, p.user_id, c.name AS category_name, m.url AS map_url, m.version AS map_version, m.title AS map_title, m.name AS map_name, g.seq AS group_seq, g.source_uri, g.target_uri,
          (SELECT COUNT(*) FROM cm_proposal_event e WHERE e.proposal_id = p.proposal_id AND e.kind = 'comment' AND e.hidden = 0) AS comments
        ${from} ORDER BY p.updated DESC, p.proposal_id DESC LIMIT ? OFFSET ?`, [...args, limit, offset]);
      for (const r of rows) {
        r.proposed = r.proposed ? JSON.parse(r.proposed) : null;
        r.base = r.base ? JSON.parse(r.base) : null;
      }
      return { total, offset, limit, rows };
    });
  }

  /**
   * The users who have made the proposals someone may see (for the filter)
   * @param {{mapIds: number[], hiddenFor?: number[]}} f - as list()'s
   * @returns {Promise<{user_id: number, user_login: string}[]>}
   */
  async proposers(f) {
    const where = [];
    const args = [];
    if (!visibleOnly(f, where, args)) {
      return [];
    }
    return this.db.read(q => q.all(`SELECT DISTINCT u.user_id, u.login AS user_login FROM cm_proposal p JOIN app_user u ON u.user_id = p.user_id
      WHERE ${where.join(' AND ')}`, args));
  }

  // ---- categories ----

  async categories({ all = false } = {}) {
    return this.db.read(q => q.all(`SELECT * FROM cm_category ${all ? '' : 'WHERE retired = 0'} ORDER BY name`));
  }

  async category(id) {
    return this.db.read(q => q.get('SELECT * FROM cm_category WHERE category_id = ?', [id]));
  }

  /** Add a category (or, with an id, change one) */
  async saveCategory({ id = null, name, description = null, retired = false }) {
    return this.db.write(async (q) => {
      const clash = await q.get('SELECT category_id FROM cm_category WHERE name = ? AND category_id <> ?', [name, id || 0]);
      if (clash) {
        throw new Error(`There is already a category called ${name}`);
      }
      if (id) {
        await q.run('UPDATE cm_category SET name = ?, description = ?, retired = ? WHERE category_id = ?', [name, description, retired ? 1 : 0, id]);
        return id;
      }
      return (await q.run('INSERT INTO cm_category (name, description, retired) VALUES (?, ?, ?)', [name, description, retired ? 1 : 0])).lastId;
    });
  }
}

module.exports = { ProposalStore, elementJson, PAGE };
