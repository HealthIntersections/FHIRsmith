//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The SQLite implementation of the rest module's database interface (database/index.js).
 *
 * It uses `node:sqlite` through `SqliteWorkerPool` (library/sql/node-sqlite.js): queries run
 * on worker threads off the event loop, so a slow search or a COMMIT's fsync doesn't block
 * other requests on the process.
 *
 * - WAL mode, so readers don't block the writer, with a busy timeout.
 * - One writer at a time across all processes: within a process, writes queue on a single-worker
 *   pool via `transaction()`; across processes, BEGIN IMMEDIATE takes the write lock at the start
 *   of the transaction (a transaction that starts as a reader and upgrades fails with SQLITE_BUSY
 *   under load instead of waiting).
 * - Reads come from a small pool of worker connections, each running one query at a time.
 *
 * @module rest/database/sqlite
 */

const { SqliteWorkerPool } = require('../../library/sql/node-sqlite');

const READERS = 4;
const BUSY_TIMEOUT_MS = 30000;
const WRITE_RETRIES = 5;

/**
 * A pool or transaction handle, as the database interface's query object: all, get, run, exec.
 */
class SqliteQuery {
  constructor(db, dialect, inTransaction = false) {
    this.db = db;
    this.dialect = dialect;
    this.inTransaction = inTransaction;
  }

  async all(sql, params = []) {
    try {
      return await this.db.all(sql, params);
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  async get(sql, params = []) {
    try {
      return await this.db.get(sql, params);
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  async run(sql, params = []) {
    try {
      const res = await this.db.run(sql, params);
      return { changes: res.changes, lastId: res.lastID };
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  /** A named lock: nothing to do, since a SQLite write transaction holds the database's write lock */
  async lock() {}

  async exec(sql) {
    try {
      await this.db.exec(sql);
    } catch (err) {
      throw wrapError(err, sql);
    }
  }
}

function wrapError(err, sql) {
  if (err && /UNIQUE constraint failed|PRIMARY KEY must be unique/i.test(err.message)) {
    err.unique = true;
  }
  if (err && (err.code === 'SQLITE_BUSY' || err.code === 'SQLITE_LOCKED'
    || (typeof err.errcode === 'number' && ((err.errcode & 0xff) === 5 || (err.errcode & 0xff) === 6)))) {
    err.busy = true;
  }
  if (err && sql && !err.sql) {
    err.sql = sql;
  }
  return err;
}

const DIALECT = {
  name: 'sqlite',
  insertIgnore: (table, cols) => `INSERT OR IGNORE INTO ${table} (${cols.join(', ')}) VALUES `,
  concat: (a, b) => `(${a} || ${b})`,
  // a write transaction already holds the database's write lock
  forUpdate: '',
  // the most ? in one statement (SQLITE_MAX_VARIABLE_NUMBER is 32766 in current builds)
  maxParams: 30000
};

class SqliteDatabase {
  /**
   * @param {string} file - the database file
   */
  constructor(file) {
    this.file = file;
    this.dialect = DIALECT;
    this.readers = null;
    this.writer = null;
  }

  async open() {
    this.writer = await SqliteWorkerPool.open(this.file, {
      size: 1,
      readOnly: false,
      busyTimeout: BUSY_TIMEOUT_MS,
      pragmas: ['PRAGMA journal_mode = WAL', 'PRAGMA synchronous = NORMAL']
    });
    try {
      // read-write connections that only read: a read-only one may not see a schema change
      // another connection makes (library/sql/node-sqlite.js)
      this.readers = await SqliteWorkerPool.open(this.file, {
        size: READERS,
        readOnly: false,
        busyTimeout: BUSY_TIMEOUT_MS
      });
    } catch (err) {
      await this.writer.close();
      this.writer = null;
      throw err;
    }
  }

  /**
   * Run fn with a query handle on the reader pool.
   * @param {function(SqliteQuery): Promise<*>} fn
   */
  async read(fn) {
    return await fn(new SqliteQuery(this.readers, DIALECT, false));
  }

  /**
   * Run fn in a write transaction: committed if it returns, rolled back if it throws, and run
   * again if the database is busy or fn throws an error marked retryable.
   * @param {function(SqliteQuery): Promise<*>} fn
   */
  async write(fn) {
    let attempt = 0;
    for (;;) {
      attempt++;
      try {
        return await this.writer.transaction(async (t) => {
          const q = new SqliteQuery(t, DIALECT, true);
          try {
            return await fn(q);
          } finally {
            q.inTransaction = false;
          }
        });
      } catch (err) {
        wrapError(err);
        if ((err.busy || err.retryable) && attempt < WRITE_RETRIES) {
          await delay(attempt * 50);
          continue;
        }
        throw err;
      }
    }
  }

  /**
   * Give the space of what was deleted back to the file system (after a reset: rest/maintenance.js),
   * on the write connection, outside any transaction
   */
  async vacuum() {
    try {
      await this.writer.exec('VACUUM');
    } catch (err) {
      throw wrapError(err, 'VACUUM');
    }
  }

  /**
   * Run fn holding the schema lock: for SQLite, a write transaction (DDL is transactional).
   */
  async withSchemaLock(fn) {
    return this.write(fn);
  }

  async close() {
    const pools = [this.writer, this.readers].filter(p => p);
    this.writer = null;
    this.readers = null;
    await Promise.all(pools.map(p => p.close()));
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { SqliteDatabase };
