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
 * Every version keeps its relationships and closure. The current version of a line is the
 * highest version (releaseOrder); a manager can fix it instead.
 *
 * @module tx/view/cs-store
 */

const { VersionUtilities } = require('../../library/fhir/version-utilities');
const { closureOf } = require('./cs-content');
const { editionName } = require('../sct/editions');

const SNOMED_URI = 'http://snomed.info/sct';

const DELETE_BATCH = 50000;
const STATE = Object.freeze({ LOADING: 'loading', READY: 'ready' });
const VISIBILITY = Object.freeze(['public', 'login', 'managers']);
const DISPLAY_MAX = 2048;
const SEARCH_LIMIT = 200;
// Searching is open to anyone, so no search reads or sorts a whole code system: codes are read in
// index order and at most SEARCH_WINDOW of them are sorted (shortest first); a display is searched
// for (it can't use an index: it contains the text) only with DISPLAY_SEARCH_MIN characters or
// more, and stops after SEARCH_WINDOW matches
const SEARCH_WINDOW = 2000;
const DISPLAY_SEARCH_MIN = 3;
// a search of every code system reads this many times the matches it returns from each full
// text index, best first, before it puts the inactive ones last
const TEXT_WINDOW = 4;
// in a focus with more descendants (or ancestors) than this, codes are read in the code
// system's order and checked against the closure, rather than all read from the closure and sorted
const FOCUS_SCAN = 20000;
const CLOSURE_BATCH = 20000;
// the largest closure a version may have: this many rows a concept (the average number of
// ancestors a concept has), and never less than CLOSURE_FLOOR. A chain of n concepts has n²/2
// rows: a 10 MB upload could otherwise fill the database
const DEFAULT_MAX_CLOSURE_PER_CONCEPT = 100;
const CLOSURE_FLOOR = 1000000;

// the fewest characters of a search's last word that it may be the start of a word with
const PREFIX_MIN = 2;
// the most matches a full text search puts in order (rankOrder)
const MAX_RANKED = 50000;
// the most words of the vocabulary read for what a word may start
const VOCAB_WINDOW = 20000;
const LAST = '\u{10FFFF}';

/** % _ and \ written so LIKE takes them literally */
function likeEscape(s) {
  return s.replace(/[\\%_]/g, c => '\\' + c);
}

/**
 * What to compare of a version: a SNOMED CT version URI's date
 * (http://snomed.info/sct/{module}/version/{yyyymmdd}, or xsct for an experimental edition), else the version
 * @param {string} version
 */
function versionKey(version) {
  const i = version.lastIndexOf('/version/');
  return (version.startsWith('http://snomed.info/sct/') || version.startsWith('http://snomed.info/xsct/')) && i > 0 ? version.substring(i + '/version/'.length) : version;
}

/**
 * Versions in release order, oldest first: compared by version (as compareVersionsGeneral does)
 * when every version declares a version algorithm, or when the versions all look the same kind
 * of version (semver, date or integer); else in the order they were loaded
 * @param {Array<{version_id: number, version: string, version_algorithm: string|null}>} versions
 */
function releaseOrder(versions) {
  const list = [...versions];
  if (list.length && (list.every(v => v.version_algorithm) || comparable(list.map(v => versionKey(v.version))))) {
    return list.sort((a, b) => VersionUtilities.compareVersionsGeneral(versionKey(a.version), versionKey(b.version)) || a.version_id - b.version_id);
  }
  return list.sort((a, b) => a.version_id - b.version_id);
}

/** whether the versions are all semver, all dates or all integers */
function comparable(versions) {
  const kinds = new Set(versions.map(v => VersionUtilities.guessVersionAlgorithmFromVersion(v)));
  return kinds.size === 1 && !kinds.has('alpha');
}

class CodeSystemStore {
  /**
   * @param {import('./db').MappingsDatabase} db
   */
  /**
   * @param {Object} db
   * @param {{maxClosurePerConcept?: number}} [options] - modules.mappings.maxClosurePerConcept
   */
  constructor(db, options = {}) {
    this.db = db;
    const n = Number(options.maxClosurePerConcept);
    this.maxClosurePerConcept = Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_CLOSURE_PER_CONCEPT;
  }

  /** The most closure rows a version with this many concepts may have */
  closureLimit(concepts) {
    return Math.max(CLOSURE_FLOOR, Math.ceil(this.maxClosurePerConcept * concepts));
  }

  closureTooBig(limit) {
    return new Error(`The hierarchy is too big: its closure (every ancestor of every concept) has more than ${limit.toLocaleString()} rows ` +
      `(at most ${this.maxClosurePerConcept} a concept, modules.mappings.maxClosurePerConcept)`);
  }

  /**
   * Name the SNOMED CT editions that have no name of their own: a line whose title is empty, or
   * the one a file imported before the edition was known by name has ("SNOMED CT edition <module
   * id>"), gets the edition's name (tx/sct/editions.js). A title anyone gave a line is kept
   * @returns {Promise<number>} how many were named
   */
  async nameEditions() {
    return this.db.write(async (q) => {
      let named = 0;
      for (const l of await q.all("SELECT line_id, edition, title FROM cs_line WHERE uri = ? AND edition <> ''", [SNOMED_URI])) {
        const name = editionName(l.edition);
        if (name && (!l.title || l.title === `SNOMED CT edition ${l.edition}`)) {
          await q.run('UPDATE cs_line SET title = ? WHERE line_id = ?', [`SNOMED CT ${name}`, l.line_id]);
          named++;
        }
      }
      return named;
    });
  }

  // ---- reading ----

  /**
   * Every line, with its current version (and the content its resource declares: complete,
   * fragment...), how many versions are ready, and those versions, the latest first (versions:
   * the version strings)
   */
  async lines() {
    const [lines, versions] = await this.db.read(async q => [await this.linesOnly(q),
      await q.all('SELECT version_id, line_id, version, version_algorithm FROM cs_version WHERE state = ?', [STATE.READY])]);
    const byLine = new Map();
    for (const v of versions) {
      if (!byLine.has(v.line_id)) {
        byLine.set(v.line_id, []);
      }
      byLine.get(v.line_id).push(v);
    }
    for (const l of lines) {
      l.versions = releaseOrder(byLine.get(l.line_id) || []).reverse().map(v => v.version);
    }
    return lines;
  }

  async linesOnly(q) {
    return q.all(`SELECT l.*, v.version AS current_version, v.title AS current_title, v.concept_count,
        ${this.db.dialect.jsonText('v.resource', '$.content')} AS content,
        (SELECT COUNT(*) FROM cs_version x WHERE x.line_id = l.line_id AND x.state = ?) AS version_count
      FROM cs_line l LEFT JOIN cs_version v ON v.version_id = l.current_version_id
      ORDER BY LOWER(COALESCE(NULLIF(l.title, ''), l.uri)), l.uri, l.edition`, [STATE.READY]);
  }

  async line(lineId) {
    return this.db.read(q => q.get(`SELECT l.*, v.version AS current_version FROM cs_line l
      LEFT JOIN cs_version v ON v.version_id = l.current_version_id WHERE l.line_id = ?`, [lineId]));
  }

  /** The line's ready versions, in release order (oldest first) */
  async versions(lineId) {
    const rows = await this.db.read(q => q.all(`SELECT version_id, line_id, version, version_algorithm, name, title, status, release_date,
        hierarchy_meaning, is_a, concept_count, pin_count, source, user_id, user_login, loaded,
        (SELECT COUNT(*) FROM concept_map m WHERE m.defined_by = cs_version.version_id AND m.state = ?) AS file_map_count
      FROM cs_version WHERE line_id = ? AND state = ?`, [STATE.READY, lineId, STATE.READY]));
    return releaseOrder(rows);
  }

  /** The ready versions loaded from sqlite-v2 terminology files (cs_version.source), with their lines */
  async versionsFromFiles() {
    return this.db.read(q => q.all(`SELECT v.version_id, v.version, v.source, l.uri, l.edition FROM cs_version v
      JOIN cs_line l ON l.line_id = v.line_id WHERE v.source IS NOT NULL AND v.state = ? ORDER BY l.uri, l.edition, v.version`, [STATE.READY]));
  }

  async version(versionId) {
    return this.db.read(q => q.get('SELECT * FROM cs_version WHERE version_id = ? AND state = ?', [versionId, STATE.READY]));
  }

  /**
   * Codes whose code starts with the text, or whose latest display contains it (with at least
   * DISPLAY_SEARCH_MIN characters): exact codes first, then codes that start with it (shortest
   * first, of the first SEARCH_WINDOW in code order), then displays (shortest first, of the first
   * SEARCH_WINDOW found). With no text, the first codes, in code order.
   * @param {number} lineId
   * @param {string} text
   * @param {{all?: boolean, limit?: number}} [options] - all: codes not in the current version too
   */
  async search(lineId, text, options = {}) {
    const t = String(text || '').trim();
    const limit = Math.min(Math.max(Number(options.limit) || SEARCH_LIMIT, 1), SEARCH_LIMIT);
    const current = options.all ? '' : ' AND in_current = 1';
    if (!t) {
      return this.db.read(q => q.all(`SELECT code_id, code, display, in_current FROM code
        WHERE line_id = ?${current} ORDER BY code LIMIT ?`, [lineId, limit]));
    }
    const like = likeEscape(t);
    const d = this.db.dialect;
    const starts = d.startsWith('code', t);
    return this.db.read(async (q) => {
      // (the code itself sorts before any longer code starting with it, so it is in the window)
      const byCode = await q.all(`SELECT * FROM (SELECT code_id, code, display, in_current FROM code
        WHERE line_id = ? AND ${starts.sql}${current} ORDER BY code LIMIT ?) w
        ORDER BY (code = ?) DESC, ${d.charLength('code')}, code LIMIT ?`,
      [lineId, ...starts.params, SEARCH_WINDOW, t, limit]);
      if (byCode.length >= limit || t.length < DISPLAY_SEARCH_MIN) {
        return byCode;
      }
      const seen = new Set(byCode.map(r => r.code_id));
      const byDisplay = await q.all(`SELECT * FROM (SELECT code_id, code, display, in_current FROM code
        WHERE line_id = ? AND display LIKE ?${d.likeEscape}${current} LIMIT ?) w ORDER BY ${d.charLength('display')}, display LIMIT ?`,
      [lineId, '%' + like + '%', SEARCH_WINDOW, limit]);
      const found = byCode.concat(byDisplay.filter(r => !seen.has(r.code_id))).slice(0, limit);
      const match = d.name === 'sqlite' ? CodeSystemStore.textMatch(t) : null;
      if (found.length >= limit || !match) {
        return found;
      }
      // and, where there is a full text index (SQLite: schema-sqlite.js designation_text), the codes
      // of this code system's current version found by another designation, or another form of the
      // code (matched: which)
      for (const r of found) {
        seen.add(r.code_id);
      }
      const byTerm = await q.all(`SELECT c.code_id, c.code, c.display, c.in_current, m.matched FROM (SELECT code_id AS id, version_id, term AS matched, rank AS score
          FROM designation_text WHERE designation_text MATCH ?${await CodeSystemStore.rankOrder(q, 'designation_text', t)} LIMIT ?) m
        JOIN code c ON c.code_id = m.id JOIN cs_line l ON l.line_id = c.line_id
        WHERE c.line_id = ? AND m.version_id = l.current_version_id ORDER BY m.score, LENGTH(m.matched)`, [`term : (${match}) AND line : "L${Number(lineId)}"`, limit, lineId]);
      for (const r of byTerm) {
        if (!seen.has(r.code_id) && found.length < limit) {
          seen.add(r.code_id);
          found.push(r);
        }
      }
      return found;
    });
  }

  /**
   * A search of every code system at once, in their current versions: the codes that are the
   * text or start with it (shortest first), then the codes whose display has the text's words
   * (the last one may be the start of a word), best match first, then those with another
   * designation that has them (matched: the designation). A code that is the text comes first
   * whatever it is; after that, the active codes come before the inactive ones (each in the
   * order above). Words are matched whole, without
   * regard to case or accents, through the full text indexes: only a SQLite database has them
   * (schema-sqlite.js code_text and designation_text).
   * @param {string} text
   * @param {{limit?: number}} [options]
   * @returns {Promise<Array<{code_id, code, display, inactive, matched, line_id, uri, edition, title, visibility, version}>>} each
   *   with its code system (line) and that line's current version; inactive: in that version
   */
  async searchAll(text, options = {}) {
    if (this.db.dialect.name !== 'sqlite') {
      throw new Error('Searching every code system at once needs the full text index, which only the SQLite database has');
    }
    const t = String(text || '').trim();
    const limit = Math.min(Math.max(Number(options.limit) || SEARCH_LIMIT, 1), SEARCH_LIMIT);
    if (!t) {
      return [];
    }
    const from = `SELECT c.code_id, c.code, c.display, c.in_current, c.line_id, l.uri, l.edition, l.title, l.visibility, l.current_version_id, v.version,
        COALESCE(cv.inactive, 0) AS inactive
      FROM code c JOIN cs_line l ON l.line_id = c.line_id LEFT JOIN cs_version v ON v.version_id = l.current_version_id
      LEFT JOIN code_version cv ON cv.version_id = l.current_version_id AND cv.code_id = c.code_id`;
    const starts = this.db.dialect.startsWith('c.code', t);
    const match = CodeSystemStore.textMatch(t);
    return this.db.read(async (q) => {
      const byCode = await q.all(`SELECT * FROM (${from} WHERE ${starts.sql} AND c.in_current = 1 ORDER BY c.code LIMIT ?) w
        ORDER BY (code = ?) DESC, LENGTH(code), code, uri LIMIT ?`, [...starts.params, SEARCH_WINDOW, t, limit]);
      if (!match) {
        return byCode;
      }
      // (best first, unless there are too many to put in order: rankOrder)
      const byText = await q.all(`SELECT w.* FROM (SELECT rowid AS id, rank AS score FROM code_text WHERE code_text MATCH ?${await CodeSystemStore.rankOrder(q, 'code_text', t)} LIMIT ?) m
        JOIN (${from}) w ON w.code_id = m.id WHERE w.in_current = 1 ORDER BY m.score, LENGTH(w.display)`, [match, limit * TEXT_WINDOW]);
      // every candidate, then the order: more are read than are returned, so that inactive codes
      // among the best matches don't keep active ones out
      const found = [];
      const seen = new Set();
      const add = (list) => {
        for (const r of list) {
          if (!seen.has(r.code_id)) {
            seen.add(r.code_id);
            found.push(r);
          }
        }
      };
      add(byCode);
      add(byText);
      const ordered = () => {
        const place = (r) => (r.code === t ? 0 : r.inactive ? 2 : 1);
        // (a stable sort: within each place, the order they were found in)
        return found.map((r, i) => [r, i]).sort((a, b) => place(a[0]) - place(b[0]) || a[1] - b[1]).map(x => x[0]).slice(0, limit);
      };
      if (found.filter(r => !r.inactive).length < limit) {
        // the other designations (of the current versions: every version's are indexed)
        add(await q.all(`SELECT w.*, m.matched FROM (SELECT code_id AS id, version_id, term AS matched, rank AS score FROM designation_text
            WHERE designation_text MATCH ?${await CodeSystemStore.rankOrder(q, 'designation_text', t)} LIMIT ?) m
          JOIN (${from}) w ON w.code_id = m.id WHERE w.in_current = 1 AND m.version_id = w.current_version_id ORDER BY m.score, LENGTH(m.matched)`,
        [`term : (${match})`, limit * TEXT_WINDOW]));
      }
      return ordered();
    });
  }

  /**
   * A text as a full text query: its words (letters and digits; anything else separates them),
   * each quoted, so nothing in it is the index's query syntax, and all to be present; the last
   * may be the start of a word, if it has PREFIX_MIN characters or more (fewer start too many)
   * @param {string} text
   * @returns {string|null} null: no words to look for
   */
  static textMatch(text) {
    const words = CodeSystemStore.textWords(text);
    if (!words.length || (words.length === 1 && words[0].length < 2)) {
      return null;
    }
    return words.map((w, i) => `"${w}"${i === words.length - 1 && w.length >= PREFIX_MIN ? '*' : ''}`).join(' AND ');
  }

  static textWords(text) {
    return String(text).match(/[\p{L}\p{N}]+/gu) || [];
  }

  /**
   * How a full text search's matches are to be taken: best first (ORDER BY rank), unless its
   * words are so common that there are too many to put in order. The index scores every match
   * before it gives the best ones, so "of" (in millions of displays) costs seconds; such a search
   * takes the first matches there are instead. The words are all to be present, so it is the
   * rarest that says how many matches there can be: each one's count is read from the index's
   * vocabulary (schema-sqlite.js: code_text_vocab, designation_text_vocab)
   * @param {Object} q - a connection
   * @param {string} index - code_text or designation_text
   * @param {string} text - as textMatch was given
   * @returns {Promise<string>} ' ORDER BY rank' or ''
   */
  static async rankOrder(q, index, text) {
    const words = CodeSystemStore.textWords(text);
    let fewest = Infinity;
    for (let i = 0; i < words.length && fewest > MAX_RANKED; i++) {
      // as the index has them: lower case, without accents
      const term = words[i].toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      const prefix = i === words.length - 1 && words[i].length >= PREFIX_MIN;
      const row = prefix ? await q.get(`SELECT COALESCE(SUM(doc), 0) AS n FROM (SELECT doc FROM ${index}_vocab WHERE term >= ? AND term <= ? LIMIT ?)`, [term, term + LAST, VOCAB_WINDOW])
        : await q.get(`SELECT COALESCE(SUM(doc), 0) AS n FROM ${index}_vocab WHERE term = ?`, [term]);
      fewest = Math.min(fewest, Number(row.n));
    }
    return fewest > MAX_RANKED ? '' : ' ORDER BY rank';
  }

  /**
   * A search within a code's descendants or ancestors (not the code itself), in one version
   * (default: the current one), from that version's closure. Same order as search.
   * @param {number} lineId
   * @param {string} text
   * @param {{focus: string, axis?: 'descendants'|'ancestors', versionId?: number|null, limit?: number}} options
   * @returns {Promise<{focus: Object, results: Object[]}>} focus: {code, display, versionId,
   *   version, isA, present, count}; results are empty when the version has no is-a hierarchy, or
   *   doesn't have the code
   */
  async searchWithin(lineId, text, options) {
    const line = await this.line(lineId);
    const limit = Math.min(Math.max(Number(options.limit) || SEARCH_LIMIT, 1), SEARCH_LIMIT);
    const axis = options.axis === 'ancestors' ? 'ancestors' : 'descendants';
    const vid = Number(options.versionId) || (line && line.current_version_id) || 0;
    return this.db.read(async (q) => {
      const v = await q.get('SELECT version_id, version, is_a FROM cs_version WHERE version_id = ? AND line_id = ? AND state = ?', [vid, lineId, STATE.READY]);
      const c = await q.get(`SELECT c.code_id, c.code, COALESCE(cv.display, c.display) AS display, cv.code_id AS present FROM code c
        LEFT JOIN code_version cv ON cv.version_id = ? AND cv.code_id = c.code_id
        WHERE c.line_id = ? AND c.code = ?`, [vid, lineId, String(options.focus)]);
      const focus = { code: String(options.focus), display: c ? c.display : null, axis, versionId: v ? v.version_id : null,
        version: v ? v.version : null, isA: !!(v && v.is_a), present: !!(c && c.present), count: 0 };
      if (!v || !v.is_a || !c || !c.present) {
        return { focus, results: [] };
      }
      // descendants: the rows where the focus is the ancestor; ancestors: where it is the descendant
      const [self, other] = axis === 'descendants' ? ['ancestor_id', 'descendant_id'] : ['descendant_id', 'ancestor_id'];
      focus.count = Number((await q.get(`SELECT COUNT(*) AS n FROM cs_closure WHERE version_id = ? AND ${self} = ?`, [vid, c.code_id])).n);
      // a small focus: its codes, from the closure (all of them read, at most FOCUS_SCAN); a big
      // one: the code system's codes in code order (by the index), each checked in the closure
      const small = focus.count <= FOCUS_SCAN;
      const cols = 'c.code_id, c.code, c.display, c.in_current';
      const from = small
        ? `SELECT ${cols} FROM cs_closure x JOIN code c ON c.code_id = x.${other} WHERE x.version_id = ? AND x.${self} = ?`
        : `SELECT ${cols} FROM code c WHERE c.line_id = ? AND EXISTS (SELECT 1 FROM cs_closure x
            WHERE x.version_id = ? AND x.${self} = ? AND x.${other} = c.code_id)`;
      const args = small ? [vid, c.code_id] : [lineId, vid, c.code_id];
      const t = String(text || '').trim();
      if (!t) {
        return { focus, results: await q.all(`${from} ORDER BY c.code LIMIT ?`, [...args, limit]) };
      }
      const like = likeEscape(t);
      const d = this.db.dialect;
      const starts = d.startsWith('c.code', t);
      const byCode = await q.all(`SELECT * FROM (${from} AND ${starts.sql} ORDER BY c.code LIMIT ?) w
        ORDER BY (code = ?) DESC, ${d.charLength('code')}, code LIMIT ?`, [...args, ...starts.params, SEARCH_WINDOW, t, limit]);
      if (byCode.length >= limit || t.length < DISPLAY_SEARCH_MIN) {
        return { focus, results: byCode };
      }
      const seen = new Set(byCode.map(r => r.code_id));
      const byDisplay = await q.all(`SELECT * FROM (${from} AND c.display LIKE ?${d.likeEscape} LIMIT ?) w ORDER BY ${d.charLength('display')}, display LIMIT ?`,
        [...args, '%' + like + '%', SEARCH_WINDOW, limit]);
      return { focus, results: byCode.concat(byDisplay.filter(r => !seen.has(r.code_id))).slice(0, limit) };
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
      const versions = releaseOrder(await q.all(`SELECT v.version_id, v.version, v.version_algorithm, v.is_a,
          cv.code_id AS present, cv.display, cv.inactive, cv.deprecated, cv.not_selectable, cv.status
        FROM cs_version v LEFT JOIN code_version cv ON cv.version_id = v.version_id AND cv.code_id = ?
        WHERE v.line_id = ? AND v.state = ?`, [c.code_id, lineId, STATE.READY]));
      const vid = Number(versionId) || line.current_version_id;
      const version = versions.find(v => v.version_id === vid) || null;
      const detail = { line, code: c, versions, version, facts: null, designations: [], properties: [], parents: null, children: null, childCount: 0, descendantCount: null, ancestorCount: null };
      if (!version || !version.present) {
        return detail;
      }
      detail.facts = await q.get('SELECT * FROM code_version WHERE version_id = ? AND code_id = ?', [vid, c.code_id]);
      detail.designations = await q.all('SELECT * FROM code_designation WHERE version_id = ? AND code_id = ? ORDER BY seq', [vid, c.code_id]);
      // with the property's name (cs_property), and for a code of this system, its display
      detail.properties = await q.all(`SELECT cp.*, p.description AS property_display,
          CASE WHEN t.code_id IS NULL THEN NULL ELSE COALESCE(tv.display, t.display, '') END AS target_display
        FROM code_property cp
        LEFT JOIN cs_property p ON p.version_id = cp.version_id AND p.code = cp.property
        LEFT JOIN code t ON cp.value_type = 'code' AND t.line_id = ? AND t.code = ${this.db.dialect.exact('cp.value')}
        LEFT JOIN code_version tv ON tv.version_id = cp.version_id AND tv.code_id = t.code_id
        WHERE cp.version_id = ? AND cp.code_id = ? ORDER BY cp.seq`, [lineId, vid, c.code_id]);
      // target_display: null when the value isn't a code of this system (shown as a plain code)
      const related = (join, where) => `SELECT c.code, COALESCE(cv.display, c.display) AS display FROM cs_rel r
        JOIN code c ON c.code_id = r.${join}
        LEFT JOIN code_version cv ON cv.version_id = r.version_id AND cv.code_id = c.code_id
        WHERE r.version_id = ? AND r.${where} = ? ORDER BY c.code LIMIT 500`;
      detail.parents = await q.all(related('parent_id', 'child_id'), [vid, c.code_id]);
      detail.children = await q.all(related('child_id', 'parent_id'), [vid, c.code_id]);
      detail.childCount = Number((await q.get('SELECT COUNT(*) AS n FROM cs_rel WHERE version_id = ? AND parent_id = ?', [vid, c.code_id])).n);
      if (version.is_a) {
        // for searching within them (searchWithin)
        detail.descendantCount = Number((await q.get('SELECT COUNT(*) AS n FROM cs_closure WHERE version_id = ? AND ancestor_id = ?', [vid, c.code_id])).n);
        detail.ancestorCount = Number((await q.get('SELECT COUNT(*) AS n FROM cs_closure WHERE version_id = ? AND descendant_id = ?', [vid, c.code_id])).n);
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
        // the maps its terminology files defined are visible as it is
        await q.run(this.db.dialect.name === 'sqlite'
          ? 'UPDATE concept_map SET visibility = ? WHERE defined_by IN (SELECT version_id FROM cs_version WHERE line_id = ?)'
          : `UPDATE concept_map m JOIN cs_version v ON v.version_id = m.defined_by SET m.visibility = ? WHERE v.line_id = ?`,
          [changes.visibility, lineId]);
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
   * Make the line's current version the right one, and bring the codes' latest displays and
   * in_current up to date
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
      if (this.db.dialect.name === 'sqlite') {
        // (no UPDATE ... JOIN)
        await q.run(`UPDATE code SET in_current = 1, display_version_id = ?,
            display = (SELECT SUBSTR(cv.display, 1, ${DISPLAY_MAX}) FROM code_version cv WHERE cv.version_id = ? AND cv.code_id = code.code_id)
          WHERE line_id = ? AND EXISTS (SELECT 1 FROM code_version cv WHERE cv.version_id = ? AND cv.code_id = code.code_id)`,
        [current, current, lineId, current]);
        return;
      }
      await q.run(`UPDATE code c JOIN code_version cv ON cv.code_id = c.code_id AND cv.version_id = ?
        SET c.in_current = 1, c.display = LEFT(cv.display, ${DISPLAY_MAX}), c.display_version_id = cv.version_id
        WHERE c.line_id = ?`, [current, lineId]);
    });
  }

  async deleteAll(table, versionId) {
    if (this.db.dialect.name === 'sqlite') {
      if (table === 'code_designation') {
        // (their full text index: not a trigger's to keep, schema-sqlite.js)
        await this.db.write(q => q.run('DELETE FROM designation_text WHERE version_id = ?', [versionId]));
      }
      // (no DELETE ... LIMIT; and one writer, so nothing waits on a long delete)
      await this.db.write(q => q.run(`DELETE FROM ${table} WHERE version_id = ?`, [versionId]));
      return;
    }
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
    for (const table of ['cs_closure', 'cs_rel', 'code_property', 'code_designation', 'cs_property', 'code_version', 'cs_version_source']) {
      await this.deleteAll(table, versionId);
    }
    await this.db.write(async (q) => {
      await q.run('UPDATE cs_line SET current_version_id = NULL, current_fixed = 0 WHERE line_id = ? AND current_version_id = ?', [v.line_id, versionId]);
      await q.run('DELETE FROM cs_version WHERE version_id = ?', [versionId]);
      if (this.db.dialect.name === 'sqlite') {
        await q.run('DELETE FROM code WHERE line_id = ? AND NOT EXISTS (SELECT 1 FROM code_version cv WHERE cv.code_id = code.code_id)', [v.line_id]);
      } else {
        await q.run(`DELETE c FROM code c LEFT JOIN code_version cv ON cv.code_id = c.code_id
          WHERE c.line_id = ? AND cv.code_id IS NULL`, [v.line_id]);
      }
      const left = await q.get('SELECT COUNT(*) AS n FROM cs_version WHERE line_id = ?', [v.line_id]);
      if (Number(left.n) === 0) {
        // the maps' groups that applied to it no longer apply to anything held here
        await q.run('DELETE FROM cm_group_scope WHERE line_id = ?', [v.line_id]);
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
   * Make (or find) the line for a URL (and edition), and the version's row, state loading
   * @param {Object} header - extractVersion's header, or a v2 file's (cs-v2.js), with edition and source
   * @param {{taskId?: number, user?: {id: number, login: string}, visibility?: string}} info
   * @returns {Promise<{lineId: number, versionId: number}>}
   */
  async startVersion(header, info) {
    const visibility = VISIBILITY.includes(info.visibility) ? info.visibility : 'public';
    const edition = header.edition || '';
    return this.db.write(async (q) => {
      const d = this.db.dialect;
      await q.run(`${d.insertIgnore} INTO cs_line (uri, edition, title, visibility, created) VALUES (?, ?, ?, ?, ${d.now})`,
        [header.url, edition, header.title || header.name, visibility]);
      const line = await q.get(`SELECT * FROM cs_line WHERE uri = ? AND edition = ?${d.forUpdate}`, [header.url, edition]);
      const existing = await q.get('SELECT state FROM cs_version WHERE line_id = ? AND version = ?', [line.line_id, header.version]);
      if (existing) {
        throw new Error(existing.state === STATE.READY ? `Version ${header.version} of ${header.url} is already loaded`
          : `Version ${header.version} of ${header.url} is being loaded already`);
      }
      const r = await q.run(`INSERT INTO cs_version (line_id, version, version_algorithm, name, title, status, release_date, hierarchy_meaning,
          is_a, state, resource, source, task_id, user_id, user_login, loaded)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${d.now})`,
      [line.line_id, header.version, header.versionAlgorithm, header.name, header.title, header.status, header.releaseDate,
        header.hierarchyMeaning, header.isA ? 1 : 0, STATE.LOADING, header.resource, header.source || null, info.taskId || null,
        info.user ? info.user.id : null, info.user ? info.user.login : null]);
      return { lineId: line.line_id, versionId: r.lastId };
    });
  }

  /**
   * Load a version's rows and mark it ready. The source gives the header and properties, then the
   * concepts and the hierarchy's edges in batches (contentSource for a CodeSystem; cs-v2.js for a
   * terminology file), and, if the source has it, the closure ([ancestor, descendant] codes);
   * else the closure is worked out from the edges (for an is-a hierarchy).
   * @param {{header: Object, properties: Object[], conceptCount?: number, concepts: function(): Iterable<Object[]>,
   *   edges: function(): Iterable<Array>, closure: (function(): Iterable<Array>)|null}} source
   * @param {{taskId?: number, user?: Object, visibility?: string, progress?: function(string): Promise<void>,
   *   resource?: {fhirVersion: string, size: number, content: Buffer}}} info - resource: the CodeSystem it was read from
   *   (gzipped JSON), kept for the tx server
   * @returns {Promise<{lineId: number, versionId: number, concepts: number, edges: number, closure: number, current: boolean}>}
   */
  async loadVersion(source, info) {
    const progress = info.progress || (async () => {});
    const { lineId, versionId } = await this.startVersion(source.header, info);
    try {
      if (info.resource) {
        // the resource itself, for the tx server (cs_version_source)
        await this.db.write(q => q.run('INSERT INTO cs_version_source (version_id, fhir_version, size, content) VALUES (?, ?, ?, ?)',
          [versionId, info.resource.fhirVersion, info.resource.size, info.resource.content]));
      }
      await this.db.write(q => q.insertMany('cs_property', ['version_id', 'seq', 'code', 'uri', 'type', 'description'],
        source.properties.map((p, i) => [versionId, i, p.code, p.uri, p.type, p.description])));

      const ids = new Map(); // code -> code_id
      const of = source.conceptCount ? ` of ${source.conceptCount.toLocaleString()}` : '';
      let count = 0;
      let rows = 0;
      for await (const batch of source.concepts()) {
        rows += await this.writeConcepts(lineId, versionId, batch, ids);
        count += batch.length;
        await progress(`Concepts: ${count.toLocaleString()}${of} (${rows.toLocaleString()} rows)`);
      }

      const edges = [];
      for await (const batch of source.edges()) {
        const pairs = [];
        for (const [child, parent] of batch) {
          const c = ids.get(child);
          const p = ids.get(parent);
          if (c !== undefined && p !== undefined) {
            pairs.push([c, p]);
            edges.push([c, p]);
          }
        }
        await this.db.write(q => q.insertMany('cs_rel', ['version_id', 'child_id', 'parent_id'], pairs.map(([c, p]) => [versionId, c, p]), 'INSERT IGNORE'));
        await progress(`Relationships: ${edges.length.toLocaleString()}`);
      }

      let closureCount = 0;
      if (source.header.isA) {
        const limit = this.closureLimit(count);
        if (!source.closure) {
          // counted first (in memory, and no further than the limit), so nothing is written for
          // one that's too big
          const pairs = closureOf(edges);
          let n = 0;
          while (!pairs.next().done) {
            if (++n > limit) {
              throw this.closureTooBig(limit);
            }
          }
        }
        const write = async (pairs) => {
          if (closureCount + pairs.length > limit) {
            throw this.closureTooBig(limit);
          }
          await this.db.write(q => q.insertMany('cs_closure', ['version_id', 'ancestor_id', 'descendant_id'],
            pairs.map(([a, d]) => [versionId, a, d]), 'INSERT IGNORE'));
          closureCount += pairs.length;
          await progress(`Closure: ${closureCount.toLocaleString()}`);
        };
        let pairs = [];
        if (source.closure) {
          for await (const batch of source.closure()) {
            for (const [ancestor, descendant] of batch) {
              const a = ids.get(ancestor);
              const d = ids.get(descendant);
              if (a !== undefined && d !== undefined && a !== d) {
                pairs.push([a, d]);
              }
            }
            if (pairs.length >= CLOSURE_BATCH) {
              await write(pairs);
              pairs = [];
            }
          }
        } else {
          for (const pair of closureOf(edges)) {
            pairs.push(pair);
            if (pairs.length >= CLOSURE_BATCH) {
              await write(pairs);
              pairs = [];
            }
          }
        }
        if (pairs.length) {
          await write(pairs);
        }
      }

      // the complete marker
      await this.db.write(q => q.run('UPDATE cs_version SET state = ?, concept_count = ? WHERE version_id = ?',
        [STATE.READY, count, versionId]));
      await progress('Updating the current version');
      await this.refreshCurrent(lineId);
      const line = await this.line(lineId);
      return { lineId, versionId, concepts: count, edges: edges.length, closure: closureCount, current: line.current_version_id === versionId };
    } catch (e) {
      await this.discardVersion(versionId);
      throw e;
    }
  }

  /**
   * One batch of concepts: the codes (new ones added to the line), their facts, designations and
   * properties, in one transaction
   * @returns {Promise<number>} the rows written
   */
  async writeConcepts(lineId, versionId, batch, ids) {
    return this.db.write(async (q) => {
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
        c.properties.forEach((p, n) => properties.push([versionId, ids.get(c.code), n, p.group || null, p.code, p.type, p.value, p.system, p.display]));
      }
      await q.insertMany('code_designation', ['version_id', 'code_id', 'seq', 'language', 'use_system', 'use_code', 'use_display', 'value'], designations);
      if (this.db.dialect.name === 'sqlite') {
        // the designations' full text index (schema-sqlite.js designation_text): not the ones that are the display, which is indexed itself
        // and what else a concept is to be found by (terms: a provider's, tx/view/view.js listed)
        const terms = [];
        for (const c of batch) {
          for (const value of [...c.designations.map(d => d.value), ...(c.terms || [])]) {
            if (value !== c.display) {
              terms.push([value, `L${lineId}`, ids.get(c.code), versionId]);
            }
          }
        }
        await q.insertMany('designation_text', ['term', 'line', 'code_id', 'version_id'], terms);
      }
      await q.insertMany('code_property', ['version_id', 'code_id', 'seq', 'group_no', 'property', 'value_type', 'value', 'value_system', 'value_display'], properties);
      return batch.length * 2 + designations.length + properties.length;
    });
  }

  /** Every version (loading or ready), with its line's URL and edition */
  async allVersions() {
    return this.db.read(q => q.all(`SELECT l.uri, l.edition, l.line_id, v.version_id, v.version, v.state, v.source,
        (SELECT COUNT(*) FROM concept_map m WHERE m.defined_by = v.version_id AND m.state = ?) AS file_map_count
      FROM cs_version v JOIN cs_line l ON l.line_id = v.line_id`, [STATE.READY]));
  }

  /** The versions left in state loading by a task that never finished */
  async loadingVersionsOf(taskId) {
    return this.db.read(q => q.all('SELECT version_id FROM cs_version WHERE task_id = ? AND state = ?', [taskId, STATE.LOADING]));
  }
}

module.exports = { CodeSystemStore, releaseOrder, versionKey, likeEscape, VISIBILITY, STATE, SEARCH_LIMIT, DISPLAY_SEARCH_MIN };
