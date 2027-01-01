//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The value sets in the view of the tx server's content (schema-sqlite.js: value_set, vs_system,
 * vs_import, vs_closure): one row a value set URL (the version the server gives for the URL),
 * with the code systems it names, the value sets it imports, and the closure of those imports
 * (every value set it depends on, however far down), so the list can be kept to the value sets
 * that depend on a code system or on another value set.
 *
 * In the SQLite view only: the mappings module's MySQL database has no value sets.
 *
 * @module tx/view/vs-store
 */

const { likeEscape, STATE } = require('./cs-store');

const PAGE = 100;
const MAX_PAGE = 500;
const MAX_WORDS = 8;
// ids in one IN (...)
const CHUNK = 500;
// the most rows the closure of the imports may have: a chain of n value sets, each importing the
// next, has n²/2, so a package of small value sets could otherwise fill the database
const MAX_CLOSURE = 5000000;

const chunks = (list) => Array.from({ length: Math.ceil(list.length / CHUNK) }, (x, i) => list.slice(i * CHUNK, (i + 1) * CHUNK));
const marks = (list) => list.map(() => '?').join(',');

// the value sets that depend on a code system: those that name it, and those that import (at any depth) one that does
const USES_SYSTEM = `(SELECT s.vs_id FROM vs_system s WHERE s.uri = ?
  UNION SELECT c.vs_id FROM vs_closure c JOIN vs_system s ON s.vs_id = c.uses_id WHERE s.uri = ?)`;

class ValueSetStore {
  /** @param {import('./db-sqlite').MappingsSqliteDatabase} db */
  constructor(db, options = {}) {
    this.db = db;
    this.maxClosure = Number(options.maxClosure) > 0 ? Number(options.maxClosure) : MAX_CLOSURE;
  }

  // ---- writing (the view's writer: view-worker.js) ----

  /** What is held, and what each was built from */
  async inventory() {
    return this.db.read(q => q.all('SELECT vs_id, url, sync_key FROM value_set'));
  }

  /**
   * Write value sets (vs-content.js extractValueSet's rows, each with its key), replacing what is
   * held for their URLs: all of them or none
   * @param {Object[]} rows
   */
  async save(rows) {
    await this.db.write(async (q) => {
      for (const r of rows) {
        const held = await q.get('SELECT vs_id FROM value_set WHERE url = ?', [r.url]);
        const values = [r.version, r.resId, r.name, r.title, r.status, r.publisher, r.description, r.source, r.key];
        let id;
        if (held) {
          id = held.vs_id;
          await q.run('UPDATE value_set SET version = ?, res_id = ?, name = ?, title = ?, status = ?, publisher = ?, description = ?, source = ?, sync_key = ? WHERE vs_id = ?', [...values, id]);
          await q.run('DELETE FROM vs_system WHERE vs_id = ?', [id]);
          await q.run('DELETE FROM vs_import WHERE vs_id = ?', [id]);
        } else {
          id = (await q.run('INSERT INTO value_set (url, version, res_id, name, title, status, publisher, description, source, sync_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [r.url, ...values])).lastId;
        }
        await q.insertMany('vs_system', ['vs_id', 'uri'], r.systems.map(uri => [id, uri]));
        await q.insertMany('vs_import', ['vs_id', 'url'], r.imports.map(url => [id, url]));
      }
    });
  }

  /** Take value sets out */
  async drop(ids) {
    for (const part of chunks(ids)) {
      await this.db.write(async (q) => {
        for (const table of ['vs_system', 'vs_import', 'value_set']) {
          await q.run(`DELETE FROM ${table} WHERE vs_id IN (${marks(part)})`, part);
        }
      });
    }
  }

  /**
   * Work the closure out again, from the imports as they are now: for each value set, every
   * value set held here that it imports, or that one of those imports (a cycle ends where it
   * began: a value set is not in its own closure). It stops at maxClosure rows: what is past
   * that is not in it, and the lists by dependency are short of it
   * @returns {Promise<{rows: number, complete: boolean}>} how many rows it has, and whether that is all of it
   */
  async buildClosure() {
    return this.db.write(async (q) => {
      await q.run('DELETE FROM vs_closure');
      // (a cycle gives a value set and itself: counted to the limit, then taken out)
      const reached = (await q.run(`INSERT INTO vs_closure (vs_id, uses_id)
        WITH RECURSIVE edge (vs_id, uses_id) AS (SELECT i.vs_id, v.vs_id FROM vs_import i JOIN value_set v ON v.url = i.url),
          reach (vs_id, uses_id) AS (SELECT vs_id, uses_id FROM edge UNION SELECT r.vs_id, e.uses_id FROM reach r JOIN edge e ON e.vs_id = r.uses_id LIMIT ?)
        SELECT vs_id, uses_id FROM reach`, [this.maxClosure + 1])).changes;
      const own = (await q.run('DELETE FROM vs_closure WHERE vs_id = uses_id')).changes;
      return { rows: reached - own, complete: reached <= this.maxClosure };
    });
  }

  // ---- reading ----

  async count() {
    return Number((await this.db.read(q => q.get('SELECT COUNT(*) AS n FROM value_set'))).n);
  }

  async valueSet(id) {
    return this.db.read(q => q.get('SELECT * FROM value_set WHERE vs_id = ?', [id]));
  }

  /**
   * The value sets with these URLs
   * @param {string[]} urls
   * @returns {Promise<Map<string, Object>>} by URL
   */
  async byUrl(urls) {
    const found = new Map();
    const list = [...new Set(urls.filter(u => typeof u === 'string' && u))];
    await this.db.read(async (q) => {
      for (const part of chunks(list)) {
        for (const r of await q.all(`SELECT vs_id, url, version, name, title, status FROM value_set WHERE url IN (${marks(part)})`, part)) {
          found.set(r.url, r);
        }
      }
    });
    return found;
  }

  /**
   * A page of the list, by title
   * @param {Object} [options]
   * @param {string} [options.q] - words, each in the URL, the name or the title (any case)
   * @param {string} [options.system] - only those that depend on this code system: that name it,
   *   or import (at any depth) a value set that does
   * @param {number} [options.uses] - only those that depend on this value set (at any depth)
   * @param {number} [options.usedBy] - only those this value set depends on (at any depth)
   * @param {number} [options.offset]
   * @param {number} [options.limit]
   * @returns {Promise<{total: number, offset: number, limit: number, rows: Object[]}>} each row
   *   with systems (the code systems it names) and used_by (how many value sets depend on it)
   */
  async list(options = {}) {
    const limit = Math.min(Math.max(Number(options.limit) || PAGE, 1), MAX_PAGE);
    const offset = Math.max(Number(options.offset) || 0, 0);
    const where = [];
    const args = [];
    const esc = this.db.dialect.likeEscape;
    for (const word of String(options.q || '').trim().split(' ').filter(w => w).slice(0, MAX_WORDS)) {
      const like = '%' + likeEscape(word) + '%';
      where.push(`(v.url LIKE ?${esc} OR v.name LIKE ?${esc} OR v.title LIKE ?${esc})`);
      args.push(like, like, like);
    }
    if (options.system) {
      where.push(`v.vs_id IN ${USES_SYSTEM}`);
      args.push(options.system, options.system);
    }
    if (options.uses) {
      where.push('v.vs_id IN (SELECT c.vs_id FROM vs_closure c WHERE c.uses_id = ?)');
      args.push(options.uses);
    }
    if (options.usedBy) {
      where.push('v.vs_id IN (SELECT c.uses_id FROM vs_closure c WHERE c.vs_id = ?)');
      args.push(options.usedBy);
    }
    const cond = where.length ? `WHERE ${where.join(' AND ')}` : '';
    return this.db.read(async (q) => {
      const total = Number((await q.get(`SELECT COUNT(*) AS n FROM value_set v ${cond}`, args)).n);
      const rows = await q.all(`SELECT v.vs_id, v.url, v.version, v.res_id, v.name, v.title, v.status, v.source,
          (SELECT COUNT(*) FROM vs_closure c WHERE c.uses_id = v.vs_id) AS used_by
        FROM value_set v ${cond} ORDER BY LOWER(COALESCE(NULLIF(v.title, ''), NULLIF(v.name, ''), v.url)), v.url LIMIT ? OFFSET ?`, [...args, limit, offset]);
      const byId = new Map(rows.map(r => [r.vs_id, r]));
      for (const r of rows) {
        r.systems = [];
      }
      for (const part of chunks(rows.map(r => r.vs_id))) {
        for (const s of await q.all(`SELECT vs_id, uri FROM vs_system WHERE vs_id IN (${marks(part)}) ORDER BY uri`, part)) {
          byId.get(s.vs_id).systems.push(s.uri);
        }
      }
      return { total, offset, limit, rows };
    });
  }

  /**
   * A value set with what it depends on and what depends on it
   * @returns {Promise<Object|null>} the row, with systems ([{uri, direct}]: direct if the value
   *   set itself names it, else it is one a value set it depends on names), imports ([{url,
   *   held}]: what it imports itself; held: the value set, if it is here), uses and used_by
   *   (how many value sets it depends on, and depend on it, at any depth), and maps (the ready
   *   concept maps it is the source or target scope of: [{map_id, url, name, title, side}])
   */
  async detail(id) {
    return this.db.read(async (q) => {
      const vs = await q.get('SELECT * FROM value_set WHERE vs_id = ?', [id]);
      if (!vs) {
        return null;
      }
      const direct = (await q.all('SELECT uri FROM vs_system WHERE vs_id = ?', [id])).map(r => r.uri);
      const indirect = (await q.all('SELECT DISTINCT s.uri FROM vs_closure c JOIN vs_system s ON s.vs_id = c.uses_id WHERE c.vs_id = ?', [id])).map(r => r.uri);
      vs.systems = [...new Set([...direct, ...indirect])].sort().map(uri => ({ uri, direct: direct.includes(uri) }));
      vs.imports = (await q.all(`SELECT i.url, v.vs_id, v.name, v.title FROM vs_import i LEFT JOIN value_set v ON v.url = i.url
        WHERE i.vs_id = ? ORDER BY i.url`, [id])).map(r => ({ url: r.url, held: r.vs_id ? { vs_id: r.vs_id, name: r.name, title: r.title } : null }));
      vs.uses = Number((await q.get('SELECT COUNT(*) AS n FROM vs_closure WHERE vs_id = ?', [id])).n);
      vs.used_by = Number((await q.get('SELECT COUNT(*) AS n FROM vs_closure WHERE uses_id = ?', [id])).n);
      // a scope is the value set's canonical: its URL, or its URL and a version
      const versioned = q.dialect.startsWith('m.source_scope', vs.url + '|');
      const versionedTarget = q.dialect.startsWith('m.target_scope', vs.url + '|');
      const maps = await q.all(`SELECT m.map_id, m.url, m.name, m.title, m.source_scope, m.target_scope FROM concept_map m
        WHERE m.state = ? AND (m.source_scope = ? OR ${versioned.sql} OR m.target_scope = ? OR ${versionedTarget.sql})
        ORDER BY LOWER(COALESCE(NULLIF(m.title, ''), NULLIF(m.name, ''), m.url)), m.url`,
      [STATE.READY, vs.url, ...versioned.params, vs.url, ...versionedTarget.params]);
      const isIt = (scope) => scope === vs.url || String(scope || '').startsWith(vs.url + '|');
      vs.maps = maps.map(m => ({ map_id: m.map_id, url: m.url, name: m.name, title: m.title,
        side: isIt(m.source_scope) && isIt(m.target_scope) ? 'both' : isIt(m.source_scope) ? 'source' : 'target' }));
      return vs;
    });
  }

  /**
   * How many value sets depend on each code system (name it, or import at any depth one that does)
   * @returns {Promise<Map<string, number>>} by the code system's URL
   */
  async systemCounts() {
    const rows = await this.db.read(q => q.all(`SELECT uri, COUNT(*) AS n FROM (
        SELECT s.uri, s.vs_id FROM vs_system s
        UNION SELECT s.uri, c.vs_id FROM vs_closure c JOIN vs_system s ON s.vs_id = c.uses_id) GROUP BY uri`));
    return new Map(rows.map(r => [r.uri, Number(r.n)]));
  }
}

module.exports = { ValueSetStore, PAGE };
