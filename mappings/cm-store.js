//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The concept maps in the database (schema.js): loading a map, what each group applies to (its
 * scope), and reading maps back.
 *
 * A group's scope, on each side, is the lines it applies to (a code system, or SNOMED CT
 * editions: lines that share a URL) and a range of their versions. Loading a map works it out
 * from the group's system and the version the map names:
 *  - the line: the code system's line; for SNOMED CT, the edition the version names (its module),
 *    or, with no version, the edition the uploader chose (default: the International Edition)
 *  - the range: from the version named onwards (open-ended); with no version, every version. A
 *    version that isn't loaded leaves the range open, and the load says so
 *  - a system that isn't held here has no scope (its codes can't be checked)
 * When a code system is loaded later, the groups that name it get their scope then
 * (refreshScopes): a side with none gets one, and a range left open because the version named
 * wasn't loaded starts at that version once it is.
 *
 * Every change to a map's content is a commit (cm_commit); element rows are valid from one
 * commit to another, so a past state can be rebuilt. Loading a map is its first commit.
 *
 * @module mappings/cm-store
 */

const { releaseOrder, versionKey, likeEscape, VISIBILITY, STATE, DISPLAY_SEARCH_MIN } = require('./cs-store');
const { CLOSED_STATUSES } = require('./proposal-content');

const SNOMED = 'http://snomed.info/sct';
const SNOMED_INTERNATIONAL = '900000000000207008';
const BATCH = 2000;
const DELETE_BATCH = 20000;
const ELEMENT_PAGE = 100;
// the most element cards for a code, each way
const CARD_LIMIT = 50;

/** The SNOMED CT edition (module id) a version URI names, if it does */
function snomedEdition(version) {
  if (!version) {
    return null;
  }
  for (const base of ['http://snomed.info/sct/', 'http://snomed.info/xsct/']) {
    if (version.startsWith(base)) {
      const rest = version.substring(base.length);
      const slash = rest.indexOf('/');
      return slash < 0 ? rest : rest.substring(0, slash);
    }
  }
  return null;
}

class ConceptMapStore {
  /**
   * @param {import('./db').MappingsDatabase} db
   */
  constructor(db) {
    this.db = db;
  }

  // ---- users ----

  /**
   * The user, in app_user (added, or their login and name brought up to date)
   * @param {q} q - in a transaction
   * @param {{id: number, login: string, name?: string}|null} user
   * @returns {Promise<number|null>} the user_id
   */
  async noteUser(q, user) {
    if (!user || !user.id) {
      return null;
    }
    const now = new Date();
    await q.run(`INSERT INTO app_user (user_id, login, name, first_seen, last_seen) VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE login = VALUES(login), name = COALESCE(VALUES(name), name), last_seen = VALUES(last_seen)`,
    [user.id, String(user.login || '').slice(0, 255), user.name ? String(user.name).slice(0, 512) : null, now, now]);
    return user.id;
  }

  // ---- scope ----

  /**
   * What one side of a group applies to
   * @param {{uri: string|null, version: string|null}} side
   * @param {{snomedEdition?: string, canView?: function}} options - canView(line): whether the
   *   uploader may see a line (one they can't is treated as not held here: it would tell them
   *   about its codes)
   * @returns {Promise<{lines: Array<{line_id: number, edition: string, from: number|null, to: number|null}>, note: string|null}>}
   */
  async resolveSide(side, options = {}) {
    if (!side || !side.uri) {
      return { lines: [], note: null };
    }
    const lines = (await this.db.read(q => q.all('SELECT line_id, uri, edition, visibility, current_version_id FROM cs_line WHERE uri = ?', [side.uri])))
      .filter(l => !options.canView || options.canView(l));
    if (!lines.length) {
      return { lines: [], note: `${side.uri} is not held here: its codes are not checked` };
    }
    let line;
    if (side.uri === SNOMED) {
      const wanted = snomedEdition(side.version) || options.snomedEdition || SNOMED_INTERNATIONAL;
      line = lines.find(l => l.edition === wanted);
      if (!line && !snomedEdition(side.version) && !options.snomedEdition && lines.length === 1) {
        line = lines[0];
      }
      if (!line) {
        return { lines: [], note: `SNOMED CT edition ${wanted} is not held here: its codes are not checked` };
      }
    } else {
      line = lines[0];
    }
    if (!side.version) {
      return { lines: [{ line_id: line.line_id, edition: line.edition, from: null, to: null }], note: null };
    }
    const versions = await this.db.read(q => q.all('SELECT version_id, version FROM cs_version WHERE line_id = ? AND state = ?', [line.line_id, STATE.READY]));
    const key = versionKey(side.version);
    const v = versions.find(x => x.version === side.version) || versions.find(x => versionKey(x.version) === key);
    if (!v) {
      return { lines: [{ line_id: line.line_id, edition: line.edition, from: null, to: null }],
        note: `${side.uri} version ${key} is not loaded: the map applies to every version of it` };
    }
    return { lines: [{ line_id: line.line_id, edition: line.edition, from: v.version_id, to: null }], note: null };
  }

  /**
   * The versions of a line a scope's range covers, in release order
   * @param {Object[]} versions - the line's ready versions (releaseOrder)
   * @param {number|null} from
   * @param {number|null} to
   */
  static inRange(versions, from, to) {
    const ordered = releaseOrder(versions);
    let start = from ? ordered.findIndex(v => v.version_id === from) : 0;
    let end = to ? ordered.findIndex(v => v.version_id === to) : ordered.length - 1;
    if (start < 0) {
      start = 0;
    }
    if (end < 0) {
      end = ordered.length - 1;
    }
    return ordered.slice(start, end + 1);
  }

  // ---- loading ----

  /**
   * Load a map: its first commit
   * @param {{header: Object, attributes: Object[], groups: Object[], counts: Object}} content - extractMap
   * @param {{taskId?: number, user?: Object, visibility?: string, snomedEdition?: string, canView?: function, progress?: function}} info
   * @returns {Promise<Object>} the map's id, what was loaded, and notes
   */
  async loadMap(content, info = {}) {
    const progress = info.progress || (async () => {});
    const h = content.header;
    const visibility = VISIBILITY.includes(info.visibility) ? info.visibility : 'public';
    // the scopes first: they only read
    const scopes = [];
    const notes = new Set();
    for (const g of content.groups) {
      const s = { source: await this.resolveSide(g.source, info), target: await this.resolveSide(g.target, info) };
      for (const side of ['source', 'target']) {
        if (s[side].note) {
          notes.add(s[side].note);
        }
      }
      scopes.push(s);
    }
    const { mapId, commitId } = await this.db.write(async (q) => {
      const userId = await this.noteUser(q, info.user);
      const existing = await q.get('SELECT map_id, state FROM concept_map WHERE url = ? AND version = ?', [h.url, h.version]);
      if (existing) {
        throw new Error(`${h.url}${h.version ? '|' + h.version : ''} is already loaded${existing.state === STATE.READY ? '' : ' (or being loaded)'}`);
      }
      const now = new Date();
      const r = await q.run(`INSERT INTO concept_map (url, version, name, title, status, publisher, description, source_scope, target_scope,
          snomed_edition, resource, visibility, state, task_id, user_id, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [h.url, h.version, h.name, h.title, h.status, h.publisher, h.description, h.sourceScope, h.targetScope, info.snomedEdition || null, h.resource, visibility,
        STATE.LOADING, info.taskId || null, userId, now]);
      const c = await q.run('INSERT INTO cm_commit (map_id, kind, user_id, task_id, comment, at) VALUES (?, ?, ?, ?, ?, ?)',
        [r.lastId, 'upload', userId, info.taskId || null, null, now]);
      if (userId) {
        await q.run('INSERT INTO cm_owner (map_id, user_id) VALUES (?, ?)', [r.lastId, userId]);
      }
      return { mapId: r.lastId, commitId: c.lastId };
    });
    try {
      await this.db.write(q => q.insertMany('cm_attr_def', ['map_id', 'kind', 'seq', 'code', 'uri', 'type', 'value_system', 'description'],
        content.attributes.map(a => [mapId, a.kind, a.seq, a.code || '', a.uri, a.type, a.system, a.description])));
      let done = 0;
      for (let gi = 0; gi < content.groups.length; gi++) {
        const g = content.groups[gi];
        const u = g.unmapped || {};
        const groupId = await this.db.write(async (q) => {
          const r = await q.run(`INSERT INTO cm_group (map_id, seq, source_uri, source_version, target_uri, target_version, unmapped_mode,
              unmapped_code, unmapped_display, unmapped_value_set, unmapped_relationship, unmapped_other_map) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [mapId, g.seq, g.source.uri, g.source.version, g.target.uri, g.target.version, u.mode || null, u.code || null, u.display || null,
            u.valueSet || null, u.relationship || null, u.otherMap || null]);
          const rows = [];
          for (const side of ['source', 'target']) {
            for (const l of scopes[gi][side].lines) {
              rows.push([r.lastId, side, l.line_id, l.from, l.to]);
            }
          }
          await q.insertMany('cm_group_scope', ['group_id', 'side', 'line_id', 'from_version_id', 'to_version_id'], rows);
          return r.lastId;
        });
        for (let i = 0; i < g.elements.length; i += BATCH) {
          await this.writeElements(groupId, commitId, g.elements.slice(i, i + BATCH), i);
          done += Math.min(BATCH, g.elements.length - i);
          await progress(`Loaded ${done.toLocaleString()} of ${content.counts.elements.toLocaleString()} elements`);
        }
      }
      await this.db.write(q => q.run('UPDATE concept_map SET state = ? WHERE map_id = ?', [STATE.READY, mapId]));
    } catch (e) {
      await this.discardMap(mapId);
      throw e;
    }
    const checks = await this.checkMap(mapId);
    return { mapId, commit: commitId, ...content.counts, notes: [...notes], checks };
  }

  /** One batch of a group's elements, their targets and the targets' attributes */
  async writeElements(groupId, commitId, elements, offset) {
    await this.db.write(async (q) => {
      await q.insertMany('cm_element', ['group_id', 'seq', 'code', 'display', 'value_set', 'no_map', 'comment', 'valid_from'],
        elements.map((e, i) => [groupId, offset + i, e.code, e.display, e.valueSet, e.noMap ? 1 : 0, e.comment, commitId]));
      // the new rows' ids, by their place in the group (the group is new: seq is unique in it)
      const ids = new Map((await q.all('SELECT element_id, seq FROM cm_element WHERE group_id = ? AND valid_from = ? AND seq BETWEEN ? AND ?',
        [groupId, commitId, offset, offset + elements.length - 1])).map(r => [r.seq, r.element_id]));
      const targets = [];
      const attrs = [];
      elements.forEach((e, i) => {
        const id = ids.get(offset + i);
        e.targets.forEach((t, ti) => {
          targets.push([id, ti, t.code, t.display, t.valueSet, t.relationship, t.comment]);
          for (const a of t.attrs) {
            attrs.push([id, ti, a.kind, a.seq, a.attribute, a.valueType, a.value, a.system, a.display, a.valueSet]);
          }
        });
      });
      await q.insertMany('cm_target', ['element_id', 'seq', 'code', 'display', 'value_set', 'relationship', 'comment'], targets);
      await q.insertMany('cm_target_attr', ['element_id', 'target_seq', 'kind', 'seq', 'attribute', 'value_type', 'value', 'value_system',
        'value_display', 'value_set'], attrs);
    });
  }

  /**
   * Remove a map and everything in it
   * @param {number} mapId
   */
  async discardMap(mapId) {
    const groups = await this.db.read(q => q.all('SELECT group_id FROM cm_group WHERE map_id = ?', [mapId]));
    for (const { group_id: groupId } of groups) {
      for (;;) {
        // a batch of the group's elements at a time, with their targets
        const n = await this.db.write(async (q) => {
          const ids = (await q.all(`SELECT element_id FROM cm_element WHERE group_id = ? LIMIT ${DELETE_BATCH}`, [groupId])).map(r => r.element_id);
          if (!ids.length) {
            return 0;
          }
          const list = ids.map(() => '?').join(',');
          await q.run(`DELETE FROM cm_target_attr WHERE element_id IN (${list})`, ids);
          await q.run(`DELETE FROM cm_target WHERE element_id IN (${list})`, ids);
          await q.run(`DELETE FROM cm_element WHERE element_id IN (${list})`, ids);
          return ids.length;
        });
        if (!n) {
          break;
        }
      }
      await this.db.write(async (q) => {
        await q.run('DELETE FROM cm_group_scope WHERE group_id = ?', [groupId]);
        await q.run('DELETE FROM cm_group WHERE group_id = ?', [groupId]);
      });
    }
    await this.db.write(async (q) => {
      // its proposals go with it
      const proposals = `SELECT proposal_id FROM cm_proposal WHERE map_id = ?`;
      await q.run(`DELETE FROM cm_proposal_event WHERE proposal_id IN (${proposals})`, [mapId]);
      await q.run(`DELETE FROM cm_proposal_target WHERE proposal_id IN (${proposals})`, [mapId]);
      await q.run('DELETE FROM cm_proposal WHERE map_id = ?', [mapId]);
      await q.run('DELETE FROM cm_attr_def WHERE map_id = ?', [mapId]);
      await q.run('DELETE FROM cm_owner WHERE map_id = ?', [mapId]);
      await q.run('DELETE FROM cm_owner_group WHERE map_id = ?', [mapId]);
      await q.run('DELETE FROM cm_commit WHERE map_id = ?', [mapId]);
      await q.run('DELETE FROM concept_map WHERE map_id = ?', [mapId]);
    });
  }

  /**
   * A code system (line) has been loaded: the groups that name its URL and don't apply to it yet
   * get it in their scope (a side with no lines: worked out as loading the map would), and a range
   * left open because the version the map named wasn't loaded starts at that version, now it is
   * @param {number} lineId
   * @returns {Promise<number>} how many group sides changed
   */
  async refreshScopes(lineId) {
    const line = await this.db.read(q => q.get('SELECT line_id, uri FROM cs_line WHERE line_id = ?', [lineId]));
    if (!line) {
      return 0;
    }
    const groups = await this.db.read(q => q.all(`SELECT g.group_id, g.source_uri, g.source_version, g.target_uri, g.target_version, m.snomed_edition
      FROM cm_group g JOIN concept_map m ON m.map_id = g.map_id WHERE m.state = ? AND (g.source_uri = ? OR g.target_uri = ?)`,
    [STATE.READY, line.uri, line.uri]));
    let changed = 0;
    for (const g of groups) {
      for (const side of ['source', 'target']) {
        if (g[side + '_uri'] !== line.uri) {
          continue;
        }
        const version = g[side + '_version'];
        const resolved = await this.resolveSide({ uri: line.uri, version }, { snomedEdition: g.snomed_edition });
        const r = resolved.lines.find(l => l.line_id === lineId);
        if (!r) {
          // (SNOMED CT: the group means another edition)
          continue;
        }
        changed += await this.db.write(async (q) => {
          const existing = await q.all('SELECT line_id, from_version_id FROM cm_group_scope WHERE group_id = ? AND side = ?', [g.group_id, side]);
          if (!existing.length) {
            await q.run('INSERT INTO cm_group_scope (group_id, side, line_id, from_version_id, to_version_id) VALUES (?, ?, ?, ?, ?)',
              [g.group_id, side, lineId, r.from, r.to]);
            return 1;
          }
          const cur = existing.find(e => e.line_id === lineId);
          if (cur && version && cur.from_version_id === null && r.from !== null) {
            await q.run('UPDATE cm_group_scope SET from_version_id = ? WHERE group_id = ? AND side = ? AND line_id = ?', [r.from, g.group_id, side, lineId]);
            return 1;
          }
          return 0;
        });
      }
    }
    return changed;
  }

  /** refreshScopes for every line some group names (at start up: for maps loaded before) */
  async refreshAllScopes() {
    const lines = await this.db.read(q => q.all(`SELECT DISTINCT l.line_id FROM cs_line l
      WHERE EXISTS (SELECT 1 FROM cm_group g WHERE g.source_uri = l.uri OR g.target_uri = l.uri)`));
    let changed = 0;
    for (const l of lines) {
      changed += await this.refreshScopes(l.line_id);
    }
    return changed;
  }

  /** The maps a task was loading (to clean up after a task that stopped) */
  async loadingMapsOf(taskId) {
    return this.db.read(q => q.all('SELECT map_id FROM concept_map WHERE task_id = ? AND state = ?', [taskId, STATE.LOADING]));
  }

  /**
   * Whether a version bounds some group's scope (so it can't be deleted)
   * @param {number} versionId
   */
  async versionInScope(versionId) {
    const r = await this.db.read(q => q.get(`SELECT COUNT(*) AS n FROM cm_group_scope s JOIN cm_group g ON g.group_id = s.group_id
      JOIN concept_map m ON m.map_id = g.map_id WHERE s.from_version_id = ? OR s.to_version_id = ?`, [versionId, versionId]));
    return Number(r.n) > 0;
  }

  // ---- checks ----

  /**
   * For each group and side with a scope: how many current codes no scoped line has, and how many
   * a line has but not in every version of the range
   * @param {number} mapId
   * @returns {Promise<Array<{group_id: number, side: string, codes: number, notFound: number, gaps: number}>>}
   */
  async checkMap(mapId) {
    const scopes = await this.db.read(q => q.all(`SELECT s.* FROM cm_group_scope s JOIN cm_group g ON g.group_id = s.group_id
      WHERE g.map_id = ? ORDER BY g.seq, s.side, s.line_id`, [mapId]));
    const out = [];
    const bySide = new Map();
    for (const s of scopes) {
      const key = `${s.group_id}|${s.side}`;
      if (!bySide.has(key)) {
        bySide.set(key, []);
      }
      bySide.get(key).push(s);
    }
    for (const [key, list] of bySide) {
      const [groupId, side] = [Number(key.split('|')[0]), key.split('|')[1]];
      const lineIds = list.map(s => s.line_id);
      const inLines = lineIds.map(() => '?').join(',');
      // the codes on this side: elements' codes (source), or their targets' (target)
      const codes = side === 'source'
        ? 'SELECT DISTINCT e.code FROM cm_element e WHERE e.group_id = ? AND e.valid_to IS NULL AND e.code IS NOT NULL'
        : 'SELECT DISTINCT t.code FROM cm_element e JOIN cm_target t ON t.element_id = e.element_id WHERE e.group_id = ? AND e.valid_to IS NULL AND t.code IS NOT NULL';
      const r = await this.db.read(q => q.get(`SELECT COUNT(*) AS codes,
          SUM(NOT EXISTS (SELECT 1 FROM code c WHERE c.line_id IN (${inLines}) AND c.code = x.code)) AS not_found
        FROM (${codes}) x`, [...lineIds, groupId]));
      let gaps = 0;
      for (const s of list) {
        const versions = ConceptMapStore.inRange(await this.lineVersions(s.line_id), s.from_version_id, s.to_version_id);
        if (versions.length < 2) {
          continue;
        }
        const ids = versions.map(v => v.version_id);
        const g = await this.db.read(q => q.get(`SELECT COUNT(*) AS n FROM (${codes}) x JOIN code c ON c.line_id = ? AND c.code = x.code
          WHERE (SELECT COUNT(*) FROM code_version cv WHERE cv.code_id = c.code_id AND cv.version_id IN (${ids.map(() => '?').join(',')})) < ?`,
        [groupId, s.line_id, ...ids, ids.length]));
        gaps += Number(g.n);
      }
      out.push({ group_id: groupId, side, codes: Number(r.codes), notFound: Number(r.not_found || 0), gaps });
    }
    return out;
  }

  async lineVersions(lineId) {
    return this.db.read(q => q.all('SELECT version_id, version, version_algorithm FROM cs_version WHERE line_id = ? AND state = ?', [lineId, STATE.READY]));
  }

  // ---- reading ----

  /** Every ready map, with how many groups and current elements it has */
  async maps() {
    return this.db.read(q => q.all(`SELECT m.map_id, m.url, m.version, m.name, m.title, m.status, m.visibility, m.created,
        (SELECT COUNT(*) FROM cm_group g WHERE g.map_id = m.map_id) AS group_count,
        (SELECT COUNT(*) FROM cm_element e JOIN cm_group g ON g.group_id = e.group_id WHERE g.map_id = m.map_id AND e.valid_to IS NULL) AS element_count
      FROM concept_map m WHERE m.state = ? ORDER BY LOWER(COALESCE(NULLIF(m.title, ''), NULLIF(m.name, ''), m.url)), m.url, m.version`, [STATE.READY]));
  }

  async map(mapId) {
    return this.db.read(q => q.get('SELECT * FROM concept_map WHERE map_id = ? AND state = ?', [mapId, STATE.READY]));
  }

  /**
   * Who owns a map: the users ({user_id, login, name}), then the groups of users
   * ({auth_group_id}: the id of a group in the server's auth store, which has its name)
   */
  async owners(mapId) {
    return this.db.read(async q => [
      ...await q.all(`SELECT u.user_id, u.login, u.name FROM cm_owner o JOIN app_user u ON u.user_id = o.user_id
        WHERE o.map_id = ? ORDER BY u.login`, [mapId]),
      ...await q.all('SELECT auth_group_id FROM cm_owner_group WHERE map_id = ? ORDER BY auth_group_id', [mapId])
    ]);
  }

  /** The ids of a map's owners, users ({user_id}) and groups ({auth_group_id}): to say who may see it */
  async ownerIds(q, mapId) {
    return [
      ...await q.all('SELECT user_id FROM cm_owner WHERE map_id = ?', [mapId]),
      ...await q.all('SELECT auth_group_id FROM cm_owner_group WHERE map_id = ?', [mapId])
    ];
  }

  /** Make a group of users (its id in the auth store) an owner of a map @returns {Promise<boolean>} whether it wasn't one */
  async addOwnerGroup(mapId, authGroupId) {
    return this.db.write(async (q) => {
      if (await q.get('SELECT map_id FROM cm_owner_group WHERE map_id = ? AND auth_group_id = ?', [mapId, authGroupId])) {
        return false;
      }
      await q.run('INSERT INTO cm_owner_group (map_id, auth_group_id) VALUES (?, ?)', [mapId, authGroupId]);
      return true;
    });
  }

  async removeOwnerGroup(mapId, authGroupId) {
    await this.db.write(q => q.run('DELETE FROM cm_owner_group WHERE map_id = ? AND auth_group_id = ?', [mapId, authGroupId]));
  }

  /**
   * The map's groups, each with its scope (the lines, and the versions that bound the range) and
   * how many current elements it has. Callers showing them remove the lines the viewer may not
   * see (the scope's lines give the displays, and say which codes exist)
   */
  async groups(mapId) {
    return this.db.read(async (q) => {
      const groups = await q.all(`SELECT g.*, (SELECT COUNT(*) FROM cm_element e WHERE e.group_id = g.group_id AND e.valid_to IS NULL) AS element_count
        FROM cm_group g WHERE g.map_id = ? ORDER BY g.seq`, [mapId]);
      const scopes = await q.all(`SELECT s.*, l.uri, l.edition, l.visibility, l.title AS line_title, fv.version AS from_version, tv.version AS to_version
        FROM cm_group_scope s JOIN cm_group g ON g.group_id = s.group_id JOIN cs_line l ON l.line_id = s.line_id
        LEFT JOIN cs_version fv ON fv.version_id = s.from_version_id LEFT JOIN cs_version tv ON tv.version_id = s.to_version_id
        WHERE g.map_id = ? ORDER BY s.line_id`, [mapId]);
      for (const g of groups) {
        g.scope = { source: scopes.filter(s => s.group_id === g.group_id && s.side === 'source'),
          target: scopes.filter(s => s.group_id === g.group_id && s.side === 'target') };
      }
      return groups;
    });
  }

  /**
   * A page of a group's current elements, filled in as cards show them (fillElements)
   * @param {Object} group - from groups()
   * @param {{q?: string, offset?: number, limit?: number, canView?: function}} options - q: codes that start with it, or
   *   (with at least DISPLAY_SEARCH_MIN characters) displays (the map's, or the code systems') that contain it;
   *   canView(line): the code systems the viewer may see
   */
  async elements(group, options = {}) {
    const limit = Math.min(Math.max(Number(options.limit) || ELEMENT_PAGE, 1), 500);
    const offset = Math.max(Number(options.offset) || 0, 0);
    const sourceLines = group.scope.source.map(s => s.line_id);
    const text = String(options.q || '').trim();
    let where = 'e.group_id = ? AND e.valid_to IS NULL';
    const args = [group.group_id];
    if (text) {
      const like = likeEscape(text);
      where += ' AND (e.code LIKE ?';
      args.push(like + '%');
      if (text.length >= DISPLAY_SEARCH_MIN) {
        where += ' OR e.display LIKE ?';
        args.push('%' + like + '%');
      }
      if (sourceLines.length && text.length >= DISPLAY_SEARCH_MIN) {
        where += ` OR EXISTS (SELECT 1 FROM code c WHERE c.line_id IN (${sourceLines.map(() => '?').join(',')}) AND c.code = e.code AND c.display LIKE ?)`;
        args.push(...sourceLines, '%' + like + '%');
      }
      where += ')';
    }
    return this.db.read(async (q) => {
      const total = Number((await q.get(`SELECT COUNT(*) AS n FROM cm_element e WHERE ${where}`, args)).n);
      const rows = await q.all(`SELECT e.element_id, e.group_id, e.seq, e.code, e.display, e.value_set, e.no_map, e.comment
        FROM cm_element e WHERE ${where} ORDER BY e.seq LIMIT ? OFFSET ?`, [...args, limit, offset]);
      await this.fillElements(q, rows, options.canView);
      return { total, offset, limit, rows };
    });
  }

  /**
   * Fill in elements as cards show them: each one's group scope (the lines the viewer may see), its
   * targets and their attributes, and for each code, the first line of its side of the scope that
   * has it (line: {line_id, display}; null if none does)
   * @param {Object} q - a connection
   * @param {Object[]} elements - with element_id, group_id and code
   * @param {function} [canView] - canView(line)
   */
  async fillElements(q, elements, canView = () => true) {
    if (!elements.length) {
      return;
    }
    const ids = [...new Set(elements.map(e => e.element_id))];
    const list = (xs) => xs.map(() => '?').join(',');
    const targets = await q.all(`SELECT * FROM cm_target WHERE element_id IN (${list(ids)}) ORDER BY element_id, seq`, ids);
    const attrs = await q.all(`SELECT * FROM cm_target_attr WHERE element_id IN (${list(ids)}) ORDER BY element_id, target_seq, kind, seq`, ids);
    for (const e of elements) {
      e.targets = targets.filter(t => t.element_id === e.element_id);
      for (const t of e.targets) {
        t.attrs = attrs.filter(a => a.element_id === e.element_id && a.target_seq === t.seq);
      }
    }
    await this.fillLines(q, elements, canView);
    await this.fillProposalCounts(q, elements);
  }

  /**
   * How many open proposals (not hidden) there are about each element (its group and code):
   * proposals on each
   */
  async fillProposalCounts(q, elements) {
    const pairs = elements.filter(e => e.code !== null).map(e => [e.group_id, e.code]);
    const counts = new Map();
    for (let i = 0; i < pairs.length; i += 500) {
      const chunk = pairs.slice(i, i + 500);
      const rows = await q.all(`SELECT group_id, code, COUNT(*) AS n FROM cm_proposal WHERE (group_id, code) IN (${chunk.map(() => '(?, ?)').join(',')})
        AND status NOT IN (${CLOSED_STATUSES.map(() => '?').join(',')}) AND hidden = 0 GROUP BY group_id, code`, [...chunk.flat(), ...CLOSED_STATUSES]);
      for (const r of rows) {
        counts.set(`${r.group_id}|${r.code}`, Number(r.n));
      }
    }
    for (const e of elements) {
      e.proposals = counts.get(`${e.group_id}|${e.code}`) || 0;
    }
  }

  /**
   * The scope of each element's group (the lines the viewer may see), and for each code (the
   * element's and its targets': already there), the first line of its side of the scope that has
   * it (line: {line_id, display}; null if none does). For elements read from the database, and
   * proposed ones
   */
  async fillLines(q, elements, canView = () => true) {
    if (!elements.length) {
      return;
    }
    const groupIds = [...new Set(elements.map(e => e.group_id))];
    const list = (xs) => xs.map(() => '?').join(',');
    const scopes = (await q.all(`SELECT s.*, l.uri, l.edition, l.visibility, l.title AS line_title FROM cm_group_scope s
      JOIN cs_line l ON l.line_id = s.line_id WHERE s.group_id IN (${list(groupIds)}) ORDER BY s.line_id`, groupIds)).filter(l => canView(l));
    // the displays: each code with each line of its side of the scope
    const pairs = new Map();
    const want = (lines, c) => {
      for (const l of lines) {
        pairs.set(`${l.line_id}|${c}`, [l.line_id, c]);
      }
    };
    for (const e of elements) {
      e.scope = { source: scopes.filter(x => x.group_id === e.group_id && x.side === 'source'), target: scopes.filter(x => x.group_id === e.group_id && x.side === 'target') };
      for (const t of e.targets) {
        if (t.code !== null) {
          want(e.scope.target, t.code);
        }
      }
      if (e.code !== null) {
        want(e.scope.source, e.code);
      }
    }
    const codes = new Map();
    const all = [...pairs.values()];
    for (let i = 0; i < all.length; i += 500) {
      const chunk = all.slice(i, i + 500);
      for (const r of await q.all(`SELECT line_id, code, display FROM code WHERE (line_id, code) IN (${chunk.map(() => '(?, ?)').join(',')})`, chunk.flat())) {
        codes.set(`${r.line_id}|${r.code}`, r);
      }
    }
    const look = (lines, c) => {
      for (const l of lines) {
        const r = codes.get(`${l.line_id}|${c}`);
        if (r) {
          return { line_id: l.line_id, display: r.display };
        }
      }
      return null;
    };
    for (const e of elements) {
      e.line = e.code === null ? null : look(e.scope.source, e.code);
      for (const t of e.targets) {
        t.line = t.code === null ? null : look(e.scope.target, t.code);
      }
    }
  }

  /**
   * The current elements that use a code of a line: as their source (in groups whose source scope
   * has the line), and as one of their targets (in groups whose target scope has it). Each is the
   * whole element (the unit of editing): all its targets, with the displays of the lines in its
   * group's scope, and the group's scope (to say whether it applies to a version)
   * @param {number} lineId
   * @param {string} code
   * @param {{canView?: function, canViewMap?: function, limit?: number, versionId?: number|null}} options - canView(line):
   *   lines the viewer may see (only they give displays, or say a code exists); canViewMap(map,
   *   owners): maps the viewer may see; versionId: a version with an is-a hierarchy, for the
   *   code's ancestors that have maps (in that version's closure)
   * @returns {Promise<{asSource: {total: number, elements: Object[]}, asTarget: {total: number, elements: Object[]},
   *   ancestors: Array<{code: string, display: string, asSource: number, asTarget: number}>, newProposals: {asSource: number, asTarget: number}}>}
   */
  async codeMappings(lineId, code, options = {}) {
    const limit = Math.min(Math.max(Number(options.limit) || CARD_LIMIT, 1), 200);
    const canView = options.canView || (() => true);
    const canViewMap = options.canViewMap || (() => true);
    return this.db.read(async (q) => {
      const head = `SELECT DISTINCT e.element_id, e.group_id, e.seq, e.code, e.display, e.value_set, e.no_map, e.comment,
          g.map_id, g.seq AS group_seq, g.source_uri, g.source_version, g.target_uri, g.target_version,
          m.url AS map_url, m.version AS map_version, m.title AS map_title, m.name AS map_name, m.status AS map_status, m.visibility AS map_visibility
        FROM cm_group_scope s JOIN cm_group g ON g.group_id = s.group_id JOIN concept_map m ON m.map_id = g.map_id`;
      const found = {
        asSource: await q.all(`${head} JOIN cm_element e ON e.group_id = g.group_id AND e.code = ? AND e.valid_to IS NULL
          WHERE s.line_id = ? AND s.side = 'source' AND m.state = ? ORDER BY m.url, m.version, g.seq, e.seq`, [code, lineId, STATE.READY]),
        asTarget: await q.all(`${head} JOIN cm_element e ON e.group_id = g.group_id AND e.valid_to IS NULL
          JOIN cm_target t ON t.element_id = e.element_id AND t.code = ?
          WHERE s.line_id = ? AND s.side = 'target' AND m.state = ? ORDER BY m.url, m.version, g.seq, e.seq`, [code, lineId, STATE.READY])
      };
      // the maps the viewer may see
      const mapOk = new Map();
      for (const e of [...found.asSource, ...found.asTarget]) {
        if (!mapOk.has(e.map_id)) {
          const owners = e.map_visibility === 'public' ? [] : await this.ownerIds(q, e.map_id);
          mapOk.set(e.map_id, !!canViewMap({ map_id: e.map_id, url: e.map_url, visibility: e.map_visibility }, owners));
        }
      }
      const out = {};
      const shown = [];
      for (const key of ['asSource', 'asTarget']) {
        const visible = found[key].filter(e => mapOk.get(e.map_id));
        out[key] = { total: visible.length, elements: visible.slice(0, limit) };
        shown.push(...out[key].elements);
      }
      await this.fillElements(q, shown, canView);
      out.ancestors = options.versionId ? await this.ancestorsWithMaps(q, lineId, code, options.versionId, mapOk, canViewMap) : [];
      out.newProposals = await this.newProposals(q, lineId, code, mapOk, canViewMap);
      return out;
    });
  }

  /**
   * How many open proposals (not hidden) for new mappings use a code: as their source (in groups
   * whose source scope has the line), and as a target (whose target scope has it)
   * @param {Map<number, boolean>} mapOk - maps already known to be visible or not (added to)
   * @returns {Promise<{asSource: number, asTarget: number}>}
   */
  async newProposals(q, lineId, code, mapOk, canViewMap) {
    const open = `p.action = 'new' AND p.hidden = 0 AND p.status NOT IN (${CLOSED_STATUSES.map(() => '?').join(',')})`;
    const rows = [
      ...(await q.all(`SELECT p.map_id, m.visibility, COUNT(DISTINCT p.proposal_id) AS n, 'asSource' AS way FROM cm_proposal p
        JOIN cm_group_scope s ON s.group_id = p.group_id AND s.side = 'source' AND s.line_id = ? JOIN concept_map m ON m.map_id = p.map_id
        WHERE p.code = ? AND ${open} GROUP BY p.map_id, m.visibility`, [lineId, code, ...CLOSED_STATUSES])),
      ...(await q.all(`SELECT p.map_id, m.visibility, COUNT(DISTINCT p.proposal_id) AS n, 'asTarget' AS way FROM cm_proposal_target pt
        JOIN cm_proposal p ON p.proposal_id = pt.proposal_id
        JOIN cm_group_scope s ON s.group_id = p.group_id AND s.side = 'target' AND s.line_id = ? JOIN concept_map m ON m.map_id = p.map_id
        WHERE pt.code = ? AND ${open} GROUP BY p.map_id, m.visibility`, [lineId, code, ...CLOSED_STATUSES]))
    ];
    const out = { asSource: 0, asTarget: 0 };
    for (const r of rows) {
      if (!mapOk.has(r.map_id)) {
        const owners = r.visibility === 'public' ? [] : await this.ownerIds(q, r.map_id);
        mapOk.set(r.map_id, !!canViewMap({ map_id: r.map_id, visibility: r.visibility }, owners));
      }
      if (mapOk.get(r.map_id)) {
        out[r.way] += Number(r.n);
      }
    }
    return out;
  }

  /**
   * The code's ancestors (in a version's closure) that elements use, as their source or a target,
   * nearest first: only how many, for links to them
   * @param {Map<number, boolean>} mapOk - maps already known to be visible or not (added to)
   */
  async ancestorsWithMaps(q, lineId, code, versionId, mapOk, canViewMap) {
    const ancestors = await q.all(`SELECT a.code_id, a.code, a.display,
        (SELECT COUNT(*) FROM cs_closure y WHERE y.version_id = x.version_id AND y.descendant_id = a.code_id) AS depth
      FROM code c JOIN cs_closure x ON x.version_id = ? AND x.descendant_id = c.code_id JOIN code a ON a.code_id = x.ancestor_id
      WHERE c.line_id = ? AND c.code = ?`, [versionId, lineId, code]);
    if (!ancestors.length) {
      return [];
    }
    const codes = ancestors.map(a => a.code);
    const list = codes.map(() => '?').join(',');
    const scoped = (side) => `JOIN cm_group_scope s ON s.group_id = e.group_id AND s.side = '${side}' AND s.line_id = ?
      JOIN cm_group g ON g.group_id = e.group_id JOIN concept_map m ON m.map_id = g.map_id AND m.state = ?`;
    const counts = [
      ...(await q.all(`SELECT e.code, g.map_id, m.visibility, COUNT(DISTINCT e.element_id) AS n, 'asSource' AS way FROM cm_element e ${scoped('source')}
        WHERE e.code IN (${list}) AND e.valid_to IS NULL GROUP BY e.code, g.map_id, m.visibility`, [lineId, STATE.READY, ...codes])),
      ...(await q.all(`SELECT t.code, g.map_id, m.visibility, COUNT(DISTINCT e.element_id) AS n, 'asTarget' AS way FROM cm_target t
        JOIN cm_element e ON e.element_id = t.element_id ${scoped('target')}
        WHERE t.code IN (${list}) AND e.valid_to IS NULL GROUP BY t.code, g.map_id, m.visibility`, [lineId, STATE.READY, ...codes]))
    ];
    const byCode = new Map();
    for (const r of counts) {
      if (!mapOk.has(r.map_id)) {
        const owners = r.visibility === 'public' ? [] : await this.ownerIds(q, r.map_id);
        mapOk.set(r.map_id, !!canViewMap({ map_id: r.map_id, visibility: r.visibility }, owners));
      }
      if (!mapOk.get(r.map_id)) {
        continue;
      }
      const c = byCode.get(r.code) || { asSource: 0, asTarget: 0 };
      c[r.way] += Number(r.n);
      byCode.set(r.code, c);
    }
    return ancestors.filter(a => byCode.has(a.code))
      .sort((a, b) => Number(b.depth) - Number(a.depth) || (a.code < b.code ? -1 : 1))
      .map(a => ({ code: a.code, display: a.display, ...byCode.get(a.code) }));
  }

  /** The SNOMED CT editions held (for the upload page) */
  async snomedEditions() {
    return this.db.read(q => q.all('SELECT line_id, uri, edition, title, visibility FROM cs_line WHERE uri = ? ORDER BY edition', [SNOMED]));
  }
}

module.exports = { ConceptMapStore, snomedEdition, SNOMED, SNOMED_INTERNATIONAL };
