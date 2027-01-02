//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The mappings module's database as a SQLite file: the same interface as the MySQL one (db.js),
 * for the view of the tx server's content (view.js), which is built from that content and can be
 * built again, so it needs no database server and no backups.
 *
 *   await db.read(async (q) => { ... })    a connection for reading
 *   await db.write(async (q) => { ... })   a transaction (BEGIN IMMEDIATE): committed if the
 *                                          function returns, rolled back if it throws
 *   q.all / q.get / q.run -> { changes, lastId } / q.insertMany(table, columns, rows, verb)
 *
 * The queries run on worker threads (library/sql/node-sqlite.js), off the event loop. WAL, so the
 * pages read while the view is being built. One writer: the process that builds the view.
 *
 * Where the two engines' SQL differs, the stores ask db.dialect (db.js has MySQL's).
 *
 * @module tx/view/db-sqlite
 */

const fs = require('fs');
const path = require('path');
const { SqliteWorkerPool } = require('../../library/sql/node-sqlite');

const READERS = 4;
const BUSY_TIMEOUT_MS = 30000;
// how long a query for a page may take (the connections that only read: the pages'). A search
// that reads too much is stopped, so a few of them can't hold every connection
const PAGE_QUERY_TIMEOUT_MS = 10000;
// the last character there is, as UTF-8 sorts: the end of the range of what starts with a text
const LAST = '\u{10FFFF}';

const DIALECT = Object.freeze({
  name: 'sqlite',
  now: "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
  insertIgnore: 'INSERT OR IGNORE',
  // a write transaction already holds the database's write lock
  forUpdate: '',
  // (LIKE has no escape character unless it is given one)
  likeEscape: " ESCAPE '\\'",
  charLength: (x) => `LENGTH(${x})`,
  // a text value in a column of JSON, by its path (NULL when the column isn't JSON)
  jsonText: (x, path) => `CASE WHEN json_valid(${x}) THEN json_extract(${x}, '${path}') END`,
  // columns compare exactly unless they are declared otherwise
  exact: (x) => x,
  /**
   * A column's values that start with a text, exactly (LIKE ignores case, so it can't use the
   * column's index): the range of them
   */
  startsWith: (column, text) => ({ sql: `(${column} >= ? AND ${column} < ?)`, params: [text, text + LAST] })
});

function wrapError(err, sql) {
  if (err && typeof err.message === 'string' && (err.message.includes('UNIQUE constraint failed') || err.message.includes('PRIMARY KEY must be unique'))) {
    err.unique = true;
  }
  if (err && (err.code === 'SQLITE_BUSY' || err.code === 'SQLITE_LOCKED')) {
    err.busy = true;
  }
  if (err && sql && !err.sql) {
    err.sql = sql;
  }
  return err;
}

/** What SQLite can't take as it is: a date (as the ISO text NOW gives), a boolean, undefined */
function bind(params) {
  return (params || []).map(p => (p instanceof Date ? p.toISOString() : p === undefined ? null : p === true ? 1 : p === false ? 0 : p));
}

class Query {
  /** @param {{all, get, run, runMany}} handle - a pool, or a transaction on one */
  constructor(handle) {
    this.handle = handle;
    this.dialect = DIALECT;
  }

  async all(sql, params = []) {
    try {
      return await this.handle.all(sql, bind(params));
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  async get(sql, params = []) {
    try {
      return await this.handle.get(sql, bind(params));
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  async run(sql, params = []) {
    try {
      const res = await this.handle.run(sql, bind(params));
      return { changes: Number(res.changes), lastId: Number(res.lastID) };
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  /**
   * INSERT the rows: one statement, run for each
   * @param {string} table
   * @param {string[]} columns
   * @param {Array<Array<*>>} rows
   * @param {string} [verb] - 'INSERT' or 'INSERT IGNORE'
   */
  async insertMany(table, columns, rows, verb = 'INSERT') {
    if (!rows.length) {
      return;
    }
    const sql = `${verb === 'INSERT IGNORE' ? DIALECT.insertIgnore : verb} INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
    try {
      await this.handle.runMany(sql, rows.map(bind));
    } catch (err) {
      throw wrapError(err, sql);
    }
  }
}

class MappingsSqliteDatabase {
  /**
   * @param {string} file - the database file (its folder is made)
   * @param {{reader?: boolean, queryTimeout?: number}} [options] - reader: only the connections that read (another
   *   thread has the writer: view-worker.js), for the pages: their queries may take queryTimeout ms (default 10 s)
   */
  constructor(file, options = {}) {
    this.file = file;
    this.reader = options.reader === true;
    this.queryTimeout = Number.isInteger(options.queryTimeout) && options.queryTimeout > 0 ? options.queryTimeout : PAGE_QUERY_TIMEOUT_MS;
    this.dialect = DIALECT;
    this.writer = null;
    this.readers = null;
  }

  async open() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    this.writer = this.reader ? null : await SqliteWorkerPool.open(this.file, {
      size: 1, readOnly: false, busyTimeout: BUSY_TIMEOUT_MS,
      pragmas: ['PRAGMA journal_mode = WAL', 'PRAGMA synchronous = NORMAL']
    });
    try {
      // (read-write connections that only read: a read-only one may not see a schema change)
      this.readers = await SqliteWorkerPool.open(this.file, { size: READERS, readOnly: false, busyTimeout: BUSY_TIMEOUT_MS,
        queryTimeout: this.reader ? this.queryTimeout : undefined });
    } catch (err) {
      if (this.writer) {
        await this.writer.close();
      }
      this.writer = null;
      throw err;
    }
  }

  async read(fn) {
    return fn(new Query(this.readers));
  }

  async write(fn) {
    if (!this.writer) {
      throw new Error('This connection to the view\'s database only reads');
    }
    try {
      return await this.writer.transaction(t => fn(new Query(t)));
    } catch (err) {
      throw wrapError(err);
    }
  }

  /** How big the database is: its file, and what is yet to be written into it (the WAL), in bytes */
  async size() {
    let bytes = 0;
    for (const f of [this.file, this.file + '-wal']) {
      try {
        bytes += (await fs.promises.stat(f)).size;
      } catch (e) {
        // (no WAL: nothing yet to be written)
      }
    }
    return bytes || null;
  }

  async close() {
    const pools = [this.writer, this.readers].filter(p => p);
    this.writer = null;
    this.readers = null;
    await Promise.all(pools.map(p => p.close()));
  }
}

module.exports = { MappingsSqliteDatabase, DIALECT };
