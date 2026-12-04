/**
 * SQLite on node:sqlite (built into Node), for modules moving off the sqlite3 package.
 *
 * node:sqlite is synchronous: a query runs on the thread that asks for it. So there are two
 * ways in:
 *
 *  - SqliteDatabase: on the calling thread. For databases whose queries are always small
 *    (publisher, shl), and for writes that must be one transaction (extension-tracker's
 *    submissions): a transaction needs one connection, and a pool can't promise that.
 *
 *  - SqliteWorkerPool: several connections, each on its own worker thread, each running one
 *    query at a time; a query waits in a queue for the first that is free. For queries that
 *    can take a while (whole-table reads): they run off the event loop, and a slow one only
 *    holds up the others when every worker is busy. The main thread only sends the query and
 *    takes the rows back (a structured clone: cheap next to the query, but not free for a
 *    very big result).
 *
 * Both keep what sqlite3 did where node:sqlite differs, so a module moves without changing what
 * it stores or reads:
 *  - undefined is bound as NULL and a boolean as 1 or 0 (node:sqlite refuses both)
 *  - rows are ordinary objects (node:sqlite's have no prototype)
 *  - foreign key constraints are not enforced unless asked for (node:sqlite turns them on by
 *    default; publisher's tables reference a users table that the server's auth store replaced)
 *
 * Every connection waits up to busyTimeout ms (default 5000, as better-sqlite3) for a lock another
 * holds, rather than failing at once with "database is locked". Several connections reading a
 * WAL database for the first time at once need this: the first read sets up the WAL index, under
 * a lock, and without a timeout the others fail while it does.
 *
 * Double-quoted string literals stay refused (node:sqlite's default): write 'now', not "now".
 */
const sqlite = require('node:sqlite');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

// Node 26.11 renamed DatabaseSync to Database, and keeps the old name as a deprecated alias
const NodeDatabase = sqlite.Database || sqlite.DatabaseSync;

// marks a worker thread started by SqliteWorkerPool (other worker threads may load this file too)
const WORKER_MARK = 'fhirsmithSqliteWorker';

const DEFAULT_POOL_SIZE = 2;

const DEFAULT_BUSY_TIMEOUT = 5000;

// prepared statements kept per connection; past this many (dynamic SQL) the cache starts again
const STATEMENT_CACHE_SIZE = 200;

function bindable(value) {
  if (value === undefined) {
    return null;
  }
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  return value;
}

function bindAll(params) {
  return (params || []).map(bindable);
}

function plain(row) {
  return row === undefined ? undefined : { ...row };
}

function runResult(result) {
  return { lastID: Number(result.lastInsertRowid), changes: Number(result.changes) };
}

function openConnection(path, options = {}) {
  const { busyTimeout, ...nodeOptions } = options;
  const db = new NodeDatabase(path, { enableForeignKeyConstraints: false, ...nodeOptions });
  const timeout = Number.isInteger(busyTimeout) && busyTimeout >= 0 ? busyTimeout : DEFAULT_BUSY_TIMEOUT;
  try {
    db.exec(`PRAGMA busy_timeout = ${timeout}`);
  } catch (err) {
    db.close();
    throw err;
  }
  return db;
}

/** A prepared statement on one connection, kept (and used) by the caller */
class SqliteStatement {
  constructor(statement) {
    this.statement = statement;
  }

  /** @returns {{lastID: number, changes: number}} */
  run(params) {
    return runResult(this.statement.run(...bindAll(params)));
  }

  /** @returns {Object|undefined} */
  get(params) {
    return plain(this.statement.get(...bindAll(params)));
  }

  /** @returns {Object[]} */
  all(params) {
    return this.statement.all(...bindAll(params)).map(plain);
  }
}

class SqliteDatabase {
  /**
   * @param {string} path - the database file, or ':memory:'
   * @param {Object} [options] - node:sqlite options (readOnly, enableForeignKeyConstraints, ...);
   *   enableForeignKeyConstraints defaults to false. And busyTimeout: ms to wait for a lock (default 5000)
   */
  constructor(path, options = {}) {
    this.db = openConnection(path, options);
  }

  /** Statements with no parameters and no result (CREATE TABLE ..., PRAGMA ...); several may be given at once */
  exec(sql) {
    this.db.exec(sql);
  }

  /**
   * @returns {{lastID: number, changes: number}} what sqlite3 gave a run() callback as this.lastID / this.changes
   */
  run(sql, params) {
    return runResult(this.db.prepare(sql).run(...bindAll(params)));
  }

  /** @returns {Object|undefined} the first row, or undefined if there is none */
  get(sql, params) {
    return plain(this.db.prepare(sql).get(...bindAll(params)));
  }

  /** @returns {Object[]} */
  all(sql, params) {
    return this.db.prepare(sql).all(...bindAll(params)).map(plain);
  }

  /**
   * A statement prepared once, for one that is run often (its run/get/all take the parameters as an array)
   * @returns {SqliteStatement}
   */
  statement(sql) {
    return new SqliteStatement(this.db.prepare(sql));
  }

  /**
   * Run fn in a transaction: committed if it returns, rolled back if it throws (and the error
   * thrown on). fn must be synchronous - nothing else may use the connection while the
   * transaction is open - and transactions don't nest.
   * @returns what fn returns
   */
  transaction(fn) {
    this.db.exec('BEGIN');
    let result;
    try {
      result = fn();
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // SQLite already rolled it back (some errors do)
      }
      throw err;
    }
    this.db.exec('COMMIT');
    return result;
  }

  close() {
    this.db.close();
  }
}

// ---- The worker pool ----

/** What crosses from a worker: node:sqlite's errors carry code (ERR_SQLITE_ERROR), errcode and errstr */
function errorInfo(err) {
  return {
    message: err && err.message ? err.message : String(err),
    code: err && err.code,
    errcode: err && err.errcode,
    errstr: err && err.errstr
  };
}

function rebuildError(info, sql) {
  const err = new Error(info.message);
  for (const key of ['code', 'errcode', 'errstr']) {
    if (info[key] !== undefined) {
      err[key] = info[key];
    }
  }
  if (sql) {
    err.sql = sql;
  }
  return err;
}

class SqliteWorkerPool {

  /**
   * Open a pool. Resolves once every worker has its connection open; rejects (stopping the
   * others) if any can't.
   *
   * @param {string} path - the database file
   * @param {Object} [options]
   * @param {number} [options.size] - how many workers (connections); default 2
   * @param {boolean} [options.readOnly] - default true. A database another connection writes to
   *   (WAL) is better read through read-write connections that only read: a read-only one may
   *   not see a schema change the writer makes
   * @param {string[]} [options.pragmas] - run on each connection as it opens
   * @param {number} [options.busyTimeout] - ms a connection waits for a lock another holds (default 5000)
   * @param {Object} [options.options] - other node:sqlite open options
   * @returns {Promise<SqliteWorkerPool>}
   */
  static async open(path, options = {}) {
    const pool = new SqliteWorkerPool(path, options);
    try {
      await Promise.all(pool.slots.map(slot => slot.ready));
    } catch (err) {
      await pool.close();
      throw err;
    }
    return pool;
  }

  constructor(path, { size, readOnly = true, pragmas = [], busyTimeout, options = {} } = {}) {
    this.config = { [WORKER_MARK]: true, path, options: { ...options, readOnly, busyTimeout }, pragmas };
    this.queue = []; // queries waiting for a worker: {id, method, sql, params, resolve, reject}
    this.closed = false;
    this.nextId = 1;
    const count = Number.isInteger(size) && size > 0 ? size : DEFAULT_POOL_SIZE;
    this.slots = Array.from({ length: count }, () => {
      const slot = { worker: null, state: 'starting', job: null, started: false, ready: null };
      this._start(slot);
      return slot;
    });
  }

  /** How many workers */
  get size() {
    return this.slots.length;
  }

  /** How many queries are in hand: running, and waiting for a worker */
  get pending() {
    return this.queue.length + this.slots.filter(slot => slot.job).length;
  }

  /** @returns {Promise<Object|undefined>} the first row, or undefined if there is none */
  get(sql, params) {
    return this._query('get', sql, params);
  }

  /** @returns {Promise<Object[]>} */
  all(sql, params) {
    return this._query('all', sql, params);
  }

  /**
   * One statement, on whichever connection is free: nothing that needs one connection (a
   * transaction, a temporary table) goes through a pool
   * @returns {Promise<{lastID: number, changes: number}>}
   */
  run(sql, params) {
    return this._query('run', sql, params);
  }

  /**
   * Refuse new queries, fail those still waiting, let the running ones finish, then close the
   * connections and stop the workers.
   */
  async close() {
    if (this.closed) {
      return;
    }
    this.closed = true;
    for (const job of this.queue.splice(0)) {
      job.reject(new Error('The database was closed before the query ran'));
    }
    await Promise.all(this.slots.map(slot => this._stop(slot)));
  }

  _query(method, sql, params) {
    if (this.closed) {
      return Promise.reject(new Error('The database is closed'));
    }
    return new Promise((resolve, reject) => {
      this.queue.push({ id: this.nextId++, method, sql, params: bindAll(params), resolve, reject });
      this._dispatch();
    });
  }

  _start(slot) {
    const worker = new Worker(__filename, { workerData: this.config });
    slot.worker = worker;
    slot.state = 'starting';
    slot.started = false;
    slot.job = null;
    slot.ready = new Promise((resolve, reject) => {
      slot.onReady = { resolve, reject };
    });
    slot.ready.catch(() => {}); // open() looks at it; a restart's failure is handled in _exit
    worker.on('message', msg => this._message(slot, worker, msg));
    worker.on('error', err => {
      if (slot.worker === worker) {
        slot.lastError = err;
      }
    });
    worker.on('exit', code => this._exit(slot, worker, code));
  }

  _message(slot, worker, msg) {
    if (slot.worker !== worker) {
      return;
    }
    if ('ready' in msg) {
      if (msg.ready) {
        slot.state = 'idle';
        slot.started = true;
        worker.unref(); // an idle pool doesn't keep the process alive
        slot.onReady.resolve();
        this._dispatch();
      } else {
        slot.state = 'failed';
        slot.onReady.reject(rebuildError(msg.error));
      }
      return;
    }
    const job = slot.job;
    if (!job || job.id !== msg.id) {
      return;
    }
    slot.job = null;
    slot.state = 'idle';
    worker.unref();
    if (msg.error) {
      job.reject(rebuildError(msg.error, job.sql));
    } else {
      job.resolve(msg.result);
    }
    if (slot.onIdle) {
      slot.onIdle();
    }
    this._dispatch();
  }

  _exit(slot, worker, code) {
    if (slot.worker !== worker) {
      return;
    }
    const why = slot.lastError ? slot.lastError.message : `exit code ${code}`;
    slot.lastError = null;
    if (slot.job) {
      const job = slot.job;
      slot.job = null;
      job.reject(new Error(`The SQLite worker stopped while running the query (${why})`));
    }
    if (slot.state === 'starting') {
      slot.onReady.reject(new Error(`The SQLite worker stopped before its connection was open (${why})`));
    }
    const wasRunning = slot.started && slot.state !== 'failed';
    slot.worker = null;
    slot.state = 'stopped';
    if (slot.onIdle) {
      slot.onIdle();
    }
    if (!this.closed && wasRunning) {
      // replace it: its connection opened before, so it should again
      this._start(slot);
      slot.ready.catch(err => {
        slot.state = 'failed';
        this._failQueueIfNoWorkers(err);
      });
    } else {
      this._failQueueIfNoWorkers(new Error(`No SQLite worker is running (${why})`));
    }
  }

  _failQueueIfNoWorkers(err) {
    if (this.slots.some(slot => slot.state === 'idle' || slot.state === 'starting' || slot.job)) {
      return;
    }
    for (const job of this.queue.splice(0)) {
      job.reject(err);
    }
  }

  _dispatch() {
    while (this.queue.length > 0) {
      const slot = this.slots.find(s => s.state === 'idle');
      if (!slot) {
        return;
      }
      const job = this.queue.shift();
      slot.job = job;
      slot.state = 'busy';
      slot.worker.ref(); // a query in hand keeps the process alive until it's answered
      slot.worker.postMessage({ id: job.id, method: job.method, sql: job.sql, params: job.params });
    }
  }

  async _stop(slot) {
    if (slot.job) {
      await new Promise(resolve => {
        slot.onIdle = resolve;
      });
    }
    slot.onIdle = null;
    const worker = slot.worker;
    if (!worker) {
      return;
    }
    worker.ref(); // the caller waits for it to stop: the process must not end first
    await new Promise(resolve => {
      const timer = setTimeout(() => worker.terminate().then(resolve, resolve), 5000);
      timer.unref();
      worker.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      worker.postMessage({ method: 'close' });
    });
  }
}

// ---- In a worker thread ----

function runWorker({ path, options, pragmas }) {
  let db;
  try {
    db = openConnection(path, options);
    for (const pragma of pragmas || []) {
      db.exec(pragma);
    }
  } catch (err) {
    parentPort.postMessage({ ready: false, error: errorInfo(err) });
    return; // nothing listening: the thread ends
  }
  const statements = new Map();
  const prepared = sql => {
    let statement = statements.get(sql);
    if (!statement) {
      if (statements.size >= STATEMENT_CACHE_SIZE) {
        statements.clear();
      }
      statement = db.prepare(sql);
      statements.set(sql, statement);
    }
    return statement;
  };
  parentPort.on('message', ({ id, method, sql, params }) => {
    if (method === 'close') {
      statements.clear();
      try {
        db.close();
      } catch {
        // closing anyway
      }
      parentPort.close();
      return;
    }
    try {
      const statement = prepared(sql);
      let result;
      if (method === 'get') {
        result = statement.get(...params);
      } else if (method === 'all') {
        result = statement.all(...params);
      } else {
        result = runResult(statement.run(...params));
      }
      // rows without a prototype arrive as ordinary objects (structured clone)
      parentPort.postMessage({ id, result });
    } catch (err) {
      parentPort.postMessage({ id, error: errorInfo(err) });
    }
  });
  parentPort.postMessage({ ready: true });
}

if (!isMainThread && workerData && workerData[WORKER_MARK]) {
  runWorker(workerData);
}

module.exports = { SqliteDatabase, SqliteStatement, SqliteWorkerPool };
