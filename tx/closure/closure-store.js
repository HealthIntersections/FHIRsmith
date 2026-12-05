//
// ClosureStore - persistent storage for $closure tables
//
// A closure table is named by the client, lives across sessions (and server restarts),
// and is shared across FHIR versions: the same name reaches the same table from /r4 and
// /r5. What's held for each table:
//
//   closure_table   the name, the current version, when it was created / last used, and
//                   how many concepts and entries it holds (kept up to date as it grows,
//                   so the server's home page can report totals without counting rows)
//   closure_param   the parameters the table was initialised with, as an ordered series
//                   of name = value pairs (value is the JSON of the Parameters.parameter
//                   entry, so tx-resource resources and typed values survive). These are
//                   replayed on every later call: they are how the table remembers the
//                   code systems a client supplied, and the version / supplement rules
//   closure_concept every concept added, and the version it was added in
//   closure_entry   one row per related pair (narrower -> broader, or equivalent), and the
//                   version it was added in - which is what makes resync work
//
// better-sqlite3 on purpose: every write is synchronous, so a write transaction can never
// be interleaved with another request's. The only thing that needs a lock is the span of
// one $closure call on one table - read the table, compute (which awaits, and yields),
// write - and that is the per-table lock below.
//
// Synchronous also means every statement blocks the event loop while it runs, so nothing
// here reads or writes an unbounded amount in one go: reads that can be large are paged
// (entriesPage), and the size of what one call can write is capped by the worker.
//
// Shared (server.cluster.sharedClosure, cluster.md "Options"): several processes open this
// file and any of them may answer $closure. The per-table lock is still taken, but it only
// orders the calls within one process, so correctness across processes comes from the
// writes themselves. A call computes against the table as it read it (its id and version),
// and writes in one BEGIN IMMEDIATE transaction that first checks the table is still at
// that id and version (recordAddChecked); if it isn't, nothing is written and the worker
// computes again from what is there now. Creating a table checks for an existing one and
// for the table limit in the same transaction as the insert (createTableChecked). A resync
// reads only up to the version it reports (entriesPage's upTo), so a write by another
// process between its pages can't put entries of a later version in it. Without shared,
// none of these paths is taken.
//

const path = require('path');
const fs = require('fs');
const Database = require('../../library/sql/better-sqlite3');
const folders = require('../../library/server/folder-setup');

const NARROWER = 'source-is-narrower-than-target';
const EQUIVALENT = 'equivalent';

class ClosureStore {

  /**
   * @param {Object} config - modules.tx.closure
   * @param {Object} [log]
   * @param {Object} [options]
   * @param {boolean} [options.shared] - other processes use the file too (see above)
   */
  constructor(config, log, options = {}) {
    this.config = config || {};
    this.log = log || console;
    this.shared = !!options.shared;
    this.db = null;
    this.path = ClosureStore.resolvePath(this.config);
    this.locks = new Map(); // table name -> { tail: Promise, count: holder + waiters }
  }

  /**
   * config.database if given (relative paths resolve under the data folder's databases
   * directory), otherwise closure.db there. ':memory:' is passed through, for tests.
   */
  static resolvePath(config) {
    const configured = config && config.database;
    if (!configured) {
      return path.join(folders.databasesDir(), 'closure.db');
    }
    if (configured === ':memory:' || path.isAbsolute(configured)) {
      return configured;
    }
    return path.join(folders.databasesDir(), configured);
  }

  open() {
    if (this.path !== ':memory:') {
      fs.mkdirSync(path.dirname(this.path), {recursive: true});
    }
    this.db = new Database(this.path);
    if (this.shared) {
      // first: switching to WAL and creating the tables need locks another process may hold
      this.db.pragma('busy_timeout = 5000');
    }
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    if (this.shared) {
      // one process at a time creates the tables and brings an old database up to date
      this.db.transaction(() => this.#createSchema()).immediate();
    } else {
      this.#createSchema();
    }
    this.#prepare();
  }

  #createSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS closure_table (
        id        INTEGER PRIMARY KEY,
        name      TEXT NOT NULL UNIQUE,
        version   INTEGER NOT NULL DEFAULT 0,
        created   TEXT NOT NULL,
        last_used TEXT NOT NULL,
        concept_count INTEGER NOT NULL DEFAULT 0,
        entry_count   INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS closure_param (
        table_id  INTEGER NOT NULL REFERENCES closure_table(id) ON DELETE CASCADE,
        seq       INTEGER NOT NULL,
        name      TEXT NOT NULL,
        value     TEXT NOT NULL,
        PRIMARY KEY (table_id, seq)
      );
      CREATE TABLE IF NOT EXISTS closure_concept (
        id            INTEGER PRIMARY KEY,
        table_id      INTEGER NOT NULL REFERENCES closure_table(id) ON DELETE CASCADE,
        system        TEXT NOT NULL,
        code          TEXT NOT NULL,
        display       TEXT,
        added_version INTEGER NOT NULL,
        UNIQUE (table_id, system, code)
      );
      CREATE TABLE IF NOT EXISTS closure_entry (
        table_id      INTEGER NOT NULL REFERENCES closure_table(id) ON DELETE CASCADE,
        source_id     INTEGER NOT NULL REFERENCES closure_concept(id) ON DELETE CASCADE,
        target_id     INTEGER NOT NULL REFERENCES closure_concept(id) ON DELETE CASCADE,
        relationship  TEXT NOT NULL,
        added_version INTEGER NOT NULL,
        PRIMARY KEY (table_id, source_id, target_id)
      );
      CREATE INDEX IF NOT EXISTS closure_entry_version ON closure_entry (table_id, added_version);
    `);
    // databases made before the counts were kept: add them, and fill them in once
    const columns = this.db.prepare('PRAGMA table_info(closure_table)').all().map(c => c.name);
    if (!columns.includes('concept_count')) {
      this.db.exec(`
        ALTER TABLE closure_table ADD COLUMN concept_count INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE closure_table ADD COLUMN entry_count INTEGER NOT NULL DEFAULT 0;
        UPDATE closure_table SET
          concept_count = (SELECT count(*) FROM closure_concept c WHERE c.table_id = closure_table.id),
          entry_count = (SELECT count(*) FROM closure_entry e WHERE e.table_id = closure_table.id);
      `);
    }
    if (this.shared) {
      // An INTEGER PRIMARY KEY can be reused after a reset/dispose. Shared calls keep
      // the id across awaits, including in their retry memo and paged reads, so it
      // must identify one incarnation forever. A durable counter also upgrades old
      // databases without rebuilding the table and its foreign keys. This runs in
      // the schema's IMMEDIATE transaction, before any shared writer can allocate.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS closure_table_sequence (
          singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
          last_id INTEGER NOT NULL
        );
        INSERT OR IGNORE INTO closure_table_sequence VALUES (1, 0);
        UPDATE closure_table_sequence SET last_id = max(last_id,
          (SELECT coalesce(max(id), 0) FROM closure_table)) WHERE singleton = 1;
      `);
    }
  }

  #prepare() {
    this.stmt = {
      getTable: this.db.prepare('SELECT id, name, version, created, last_used FROM closure_table WHERE name = ?'),
      countTables: this.db.prepare('SELECT count(*) AS n FROM closure_table'),
      insertTable: this.db.prepare('INSERT INTO closure_table (name, version, created, last_used) VALUES (?, 0, ?, ?)'),
      deleteTable: this.db.prepare('DELETE FROM closure_table WHERE id = ?'),
      touchTable: this.db.prepare('UPDATE closure_table SET last_used = ? WHERE id = ?'),
      setVersion: this.db.prepare(`UPDATE closure_table SET version = ?, last_used = ?,
        concept_count = concept_count + ?, entry_count = entry_count + ? WHERE id = ?`),
      totals: this.db.prepare(`SELECT count(*) AS tables, coalesce(sum(concept_count), 0) AS concepts,
        coalesce(sum(entry_count), 0) AS entries FROM closure_table`),
      insertParam: this.db.prepare('INSERT INTO closure_param (table_id, seq, name, value) VALUES (?, ?, ?, ?)'),
      getParams: this.db.prepare('SELECT name, value FROM closure_param WHERE table_id = ? ORDER BY seq'),
      getConcepts: this.db.prepare('SELECT id, system, code, display FROM closure_concept WHERE table_id = ?'),
      countConcepts: this.db.prepare('SELECT count(*) AS n FROM closure_concept WHERE table_id = ?'),
      insertConcept: this.db.prepare('INSERT INTO closure_concept (table_id, system, code, display, added_version) VALUES (?, ?, ?, ?, ?)'),
      insertEntry: this.db.prepare('INSERT OR IGNORE INTO closure_entry (table_id, source_id, target_id, relationship, added_version) VALUES (?, ?, ?, ?, ?)'),
      countEntries: this.db.prepare('SELECT count(*) AS n FROM closure_entry WHERE table_id = ?'),
      entriesPage: this.db.prepare(`
        SELECT e.rowid AS rowid,
               s.system AS source_system, s.code AS source_code, s.display AS source_display,
               t.system AS target_system, t.code AS target_code, t.display AS target_display,
               e.relationship
          FROM closure_entry e
          JOIN closure_concept s ON s.id = e.source_id
          JOIN closure_concept t ON t.id = e.target_id
         WHERE e.table_id = ? AND e.added_version > ? AND e.rowid > ?
         ORDER BY e.rowid
         LIMIT ?`),
      entriesSince: this.db.prepare(`
        SELECT s.system AS source_system, s.code AS source_code, s.display AS source_display,
               t.system AS target_system, t.code AS target_code, t.display AS target_display,
               e.relationship
          FROM closure_entry e
          JOIN closure_concept s ON s.id = e.source_id
          JOIN closure_concept t ON t.id = e.target_id
         WHERE e.table_id = ? AND e.added_version > ?`),
      staleTables: this.db.prepare('SELECT id, name FROM closure_table WHERE last_used < ?')
    };
    if (this.shared) {
      Object.assign(this.stmt, {
        nextTableId: this.db.prepare('UPDATE closure_table_sequence SET last_id = last_id + 1 WHERE singleton = 1 RETURNING last_id AS id'),
        insertSharedTable: this.db.prepare('INSERT INTO closure_table (id, name, version, created, last_used) VALUES (?, ?, 0, ?, ?)'),
        entriesPageUpTo: this.db.prepare(`
          SELECT e.rowid AS rowid,
                 s.system AS source_system, s.code AS source_code, s.display AS source_display,
                 t.system AS target_system, t.code AS target_code, t.display AS target_display,
                 e.relationship
            FROM closure_entry e
            JOIN closure_concept s ON s.id = e.source_id
            JOIN closure_concept t ON t.id = e.target_id
           WHERE e.table_id = ? AND e.added_version > ? AND e.added_version <= ? AND e.rowid > ?
           ORDER BY e.rowid
           LIMIT ?`),
        deleteStale: this.db.prepare('DELETE FROM closure_table WHERE id = ? AND last_used < ?')
      });
    }
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  /**
   * Run fn with exclusive use of the named table. Calls on different tables run in
   * parallel; calls on the same table queue, in arrival order. fn may await (and yield)
   * as much as it likes - nothing else touches that table until it settles.
   *
   * The queue is bounded, and so is the wait, so a flood of calls on one table can't pile
   * up requests (and their sockets) without limit. A caller that gives up - timeout, or
   * opts.waitFor throwing because the client went away - never runs fn, and passes its
   * turn on to the next in line as soon as it comes.
   *
   * @param {string} name
   * @param {Function} fn - async () => result
   * @param {Object} [opts]
   * @param {number} [opts.maxQueue] - most calls allowed in the queue, counting the one
   *   running; beyond that the call fails at once. 0/absent = no limit
   * @param {number} [opts.timeoutMs] - longest to wait for the lock. 0/absent = no limit
   * @param {Function} [opts.waitFor] - (promise) => promise; wraps the wait (the worker
   *   uses OperationContext.waitFor, so the wait isn't charged to the compute deadline and
   *   a disconnected client stops waiting)
   * @throws {Error} with .closureBusy = 'queue' | 'timeout' when the lock isn't got
   */
  async withLock(name, fn, opts = {}) {
    let q = this.locks.get(name);
    if (!q) {
      q = { tail: Promise.resolve(), count: 0 };
      this.locks.set(name, q);
    }
    if (opts.maxQueue && q.count >= opts.maxQueue) {
      const error = new Error(`closure table '${name}' is busy`);
      error.closureBusy = 'queue';
      throw error;
    }
    const prior = q.tail;
    let release;
    const mine = new Promise(resolve => { release = resolve; });
    q.tail = prior.then(() => mine);
    q.count++;

    let timer = null;
    let acquired = false;
    try {
      let wait = prior;
      if (opts.timeoutMs) {
        wait = Promise.race([prior, new Promise((resolve, reject) => {
          timer = setTimeout(() => {
            const error = new Error(`timed out waiting for closure table '${name}'`);
            error.closureBusy = 'timeout';
            reject(error);
          }, opts.timeoutMs);
        })]);
      }
      await (opts.waitFor ? opts.waitFor(wait) : wait);
      acquired = true;
      return await fn();
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
      if (acquired) {
        release();
      } else {
        prior.then(release); // hand the turn on when it comes
      }
      q.count--;
      if (q.count === 0 && this.locks.get(name) === q) {
        this.locks.delete(name);
      }
    }
  }

  /**
   * @param {string} name
   * @returns {{id, name, version, created, last_used}|null}
   */
  getTable(name) {
    return this.stmt.getTable.get(name) || null;
  }

  tableCount() {
    return this.stmt.countTables.get().n;
  }

  conceptCount(tableId) {
    return this.stmt.countConcepts.get(tableId).n;
  }

  entryCount(tableId) {
    return this.stmt.countEntries.get(tableId).n;
  }

  /**
   * One page of the entries added after the given version, in the order they were
   * written. Page through with the last row's rowid as afterRowid (start with 0).
   * @returns {Array<{rowid, source_system, source_code, source_display, target_system, target_code, target_display, relationship}>}
   */
  entriesPage(tableId, version, afterRowid, limit, upTo) {
    if (upTo !== undefined) {
      // shared: only up to the version the caller read (see the header)
      return this.stmt.entriesPageUpTo.all(tableId, version, upTo, afterRowid, limit);
    }
    return this.stmt.entriesPage.all(tableId, version, afterRowid, limit);
  }

  /**
   * Create a table, replacing any table of the same name (the caller has already decided
   * whether that's allowed). Its parameters are fixed here, for the life of the table.
   * @param {string} name
   * @param {Array<Object>} params - Parameters.parameter entries that configure the table
   * @returns {Object} the new table row
   */
  createTable(name, params) {
    const now = new Date().toISOString();
    const tx = this.db.transaction(() => {
      const existing = this.stmt.getTable.get(name);
      if (existing) {
        this.stmt.deleteTable.run(existing.id);
      }
      const info = this.shared
        ? this.stmt.insertSharedTable.run(this.stmt.nextTableId.get().id, name, now, now)
        : this.stmt.insertTable.run(name, now, now);
      const id = info.lastInsertRowid;
      params.forEach((p, i) => this.stmt.insertParam.run(id, i, p.name, JSON.stringify(p)));
      return this.stmt.getTable.get(name);
    });
    return tx();
  }

  /**
   * Delete a table, and everything in it. The caller holds the table's lock.
   * @param {string} name
   * @returns {boolean} whether there was a table to delete
   */
  dropTable(name) {
    const existing = this.stmt.getTable.get(name);
    if (!existing) {
      return false;
    }
    this.stmt.deleteTable.run(existing.id);
    return true;
  }

  /**
   * The parameters the table was initialised with, as Parameters.parameter entries.
   */
  getParams(tableId) {
    return this.stmt.getParams.all(tableId).map(r => JSON.parse(r.value));
  }

  /**
   * @returns {Array<{id, system, code, display}>}
   */
  getConcepts(tableId) {
    return this.stmt.getConcepts.all(tableId);
  }

  touch(tableId) {
    this.stmt.touchTable.run(new Date().toISOString(), tableId);
  }

  /**
   * Record the outcome of an add, all at once: the new concepts, the new entries, and the
   * table's new version. Nothing is written unless everything is.
   *
   * @param {Object} table - the table row (id, version)
   * @param {Array<{key, system, code, display}>} concepts - new concepts; key identifies
   *   the concept in the entries below
   * @param {Array<{source, target, relationship}>} entries - source/target are either the
   *   id of an existing concept (number) or the key of a new one (string)
   * @returns {number} the table's version after the add
   */
  recordAdd(table, concepts, entries) {
    if (concepts.length === 0) {
      this.touch(table.id);
      return table.version;
    }
    const version = table.version + 1;
    const now = new Date().toISOString();
    const tx = this.db.transaction(() => {
      const ids = new Map();
      for (const c of concepts) {
        const info = this.stmt.insertConcept.run(table.id, c.system, c.code, c.display || null, version);
        ids.set(c.key, info.lastInsertRowid);
      }
      const id = ref => (typeof ref === 'string' ? ids.get(ref) : ref);
      let added = 0;
      for (const e of entries) {
        added += this.stmt.insertEntry.run(table.id, id(e.source), id(e.target), e.relationship, version).changes;
      }
      this.stmt.setVersion.run(version, now, concepts.length, added, table.id);
    });
    tx();
    return version;
  }

  /**
   * Shared: create (or, with reset, replace) a table, checking in the same write
   * transaction that there isn't one already (unless reset) and that the table limit
   * isn't reached - so two processes creating at once can't both succeed, or go over it.
   * @param {string} name
   * @param {Array<Object>} params - as for createTable
   * @param {Object} opts
   * @param {boolean} opts.reset - replace a table of that name
   * @param {number} opts.maxTables - Infinity for none
   * @returns {{table: Object}|{refused: 'exists'|'limit'}}
   */
  createTableChecked(name, params, { reset, maxTables }) {
    return this.db.transaction(() => {
      const existing = this.stmt.getTable.get(name);
      if (existing && !reset) {
        return { refused: 'exists' };
      }
      if (!existing && this.stmt.countTables.get().n >= maxTables) {
        return { refused: 'limit' };
      }
      return { table: this.createTable(name, params) };
    }).immediate();
  }

  /**
   * Shared: recordAdd, if the table is still the one the caller computed against - the
   * same id (not reset or dropped since) and the same version (nothing added since). The
   * check and the write are one BEGIN IMMEDIATE transaction, so no other process can
   * write in between.
   * @returns {number|null} the version after the add, or null if the table has changed
   *   (nothing was written)
   */
  recordAddChecked(table, concepts, entries) {
    // Even a duplicate-only add must check: a reset may have removed those concepts
    // while this request was working, or an intervening add changed their version.
    return this.db.transaction(() => {
      const now = this.stmt.getTable.get(table.name);
      if (!now || now.id !== table.id || now.version !== table.version) {
        return null;
      }
      return this.recordAdd(table, concepts, entries);
    }).immediate();
  }

  /**
   * Every entry added after the given version.
   * @returns {Array<{source_system, source_code, source_display, target_system, target_code, target_display, relationship}>}
   */
  entriesSince(tableId, version) {
    return this.stmt.entriesSince.all(tableId, version);
  }

  /**
   * Totals across every table, and the size of the database on disk (the main file plus
   * the write-ahead log; null for an in-memory database). Cheap: the counts are kept on
   * each table row, so this reads at most maxTables rows.
   * @returns {{tables: number, concepts: number, entries: number, bytes: number|null}}
   */
  totals() {
    const t = this.stmt.totals.get();
    let bytes = null;
    if (this.path !== ':memory:') {
      bytes = 0;
      for (const f of [this.path, this.path + '-wal']) {
        try {
          bytes += fs.statSync(f).size;
        } catch (e) {
          // no WAL file yet
        }
      }
    }
    return { tables: t.tables, concepts: t.concepts, entries: t.entries, bytes };
  }

  /**
   * Drop tables that nobody has used for the given number of days. Each table is dropped
   * under its lock (a table in use is not pulled out from under the call using it - it is
   * checked again once the lock is held), one at a time, yielding in between.
   * @returns {Promise<Array<string>>} the names dropped
   */
  async pruneUnused(days) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const stale = this.stmt.staleTables.all(cutoff);
    const dropped = [];
    for (const t of stale) {
      await this.withLock(t.name, async () => {
        if (this.shared) {
          // another process may use the table between a read and a delete: one statement
          if (this.db && this.stmt.deleteStale.run(t.id, cutoff).changes > 0) {
            dropped.push(t.name);
          }
          return;
        }
        const now = this.db ? this.stmt.getTable.get(t.name) : null;
        if (now && now.id === t.id && now.last_used < cutoff) {
          this.stmt.deleteTable.run(t.id);
          dropped.push(t.name);
        }
      });
      await new Promise(resolve => setImmediate(resolve));
    }
    return dropped;
  }
}

module.exports = { ClosureStore, NARROWER, EQUIVALENT };
