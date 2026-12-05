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
 *    very big result). And for writes that mustn't hold the event loop (a COMMIT's fsync, a
 *    wait for another writer's lock): pool.transaction() holds one worker's connection for a
 *    transaction, across awaits; a pool of one is a writer.
 *
 * Both keep what sqlite3 did where node:sqlite differs, so a module moves without changing what
 * it stores or reads:
 *  - undefined is bound as NULL and a boolean as 1 or 0 (node:sqlite refuses both)
 *  - rows are ordinary objects (node:sqlite's have no prototype)
 *  - a BLOB is a Buffer (node:sqlite gives a Uint8Array, which res.send() would send as JSON,
 *    and which has no Buffer methods), wrapping the same bytes, not a copy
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

/** A BLOB as sqlite3 gave it: a Buffer over the same bytes (ArrayBuffer.isView: across realms too) */
function blob(value) {
  return value !== null && typeof value === 'object' && ArrayBuffer.isView(value) && !Buffer.isBuffer(value)
    ? Buffer.from(value.buffer, value.byteOffset, value.byteLength)
    : value;
}

/** A row as sqlite3 gave it: an ordinary object, its BLOBs Buffers */
function plain(row) {
  if (row === undefined || row === null) {
    return row === null ? undefined : row;
  }
  const out = {};
  for (const key of Object.keys(row)) {
    out[key] = blob(row[key]);
  }
  return out;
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
    this._statements = new Map();
  }

  _prepared(sql) {
    let statement = this._statements.get(sql);
    if (!statement) {
      if (this._statements.size >= STATEMENT_CACHE_SIZE) {
        this._statements.clear();
      }
      statement = this.db.prepare(sql);
      this._statements.set(sql, statement);
    }
    return statement;
  }

  /** Statements with no parameters and no result (CREATE TABLE ..., PRAGMA ...); several may be given at once */
  exec(sql) {
    this._statements.clear();
    this.db.exec(sql);
  }

  /**
   * @returns {{lastID: number, changes: number}} what sqlite3 gave a run() callback as this.lastID / this.changes
   */
  run(sql, params) {
    return runResult(this._prepared(sql).run(...bindAll(params)));
  }

  /** @returns {Object|undefined} the first row, or undefined if there is none */
  get(sql, params) {
    return plain(this._prepared(sql).get(...bindAll(params)));
  }

  /** @returns {Object[]} */
  all(sql, params) {
    return this._prepared(sql).all(...bindAll(params)).map(plain);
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
    this._statements.clear();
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
    // queries waiting for a worker: {id, method, sql, params, resolve, reject, slot?} - a query of a
    // transaction has the slot it must run on; {reserve: true, resolve, reject} waits for a worker to
    // hold for a transaction
    this.queue = [];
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

  /** How many queries are in hand: running, waiting for a worker, or holding one in a transaction */
  get pending() {
    return this.queue.length + this.slots.filter(slot => slot.job || slot.reserved).length;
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
   * One statement, on whichever connection is free: what needs one connection (a transaction,
   * a temporary table) goes through transaction()
   * @returns {Promise<{lastID: number, changes: number}>}
   */
  run(sql, params) {
    return this._query('run', sql, params);
  }

  /** Statements with no parameters and no result (several may be given at once), on whichever connection is free */
  exec(sql) {
    return this._query('exec', sql, null);
  }

  /**
   * Run fn in a transaction (BEGIN IMMEDIATE) on one connection, which is held for it until it
   * ends, across fn's awaits: the pool's other queries go to its other workers, or wait. fn gets
   * t, with get, all, run and exec on that connection; t's queries are the transaction's, and
   * one asked for after the transaction has ended is an error. Committed if fn resolves, rolled
   * back if it rejects (and its error thrown on), or if the COMMIT fails. Transactions don't nest:
   * fn mustn't wait for a query on the pool itself when the pool has one worker (it would wait for
   * the transaction to end).
   * @param {function({get, all, run, exec}): Promise<*>} fn
   * @returns {Promise<*>} what fn resolves to
   */
  async transaction(fn) {
    const slot = await this._reserve();
    const hold = slot.reserved;
    const q = (method) => (sql, params) => hold.over
      ? Promise.reject(new Error('The transaction has ended'))
      : this._query(method, sql, method === 'exec' ? null : params, slot);
    const t = { get: q('get'), all: q('all'), run: q('run'), exec: q('exec') };
    const end = async (sql) => {
      if (!hold.lost) {
        await this._query('exec', sql, null, slot);
      }
    };
    try {
      await this._query('exec', 'BEGIN IMMEDIATE', null, slot);
      let result;
      try {
        result = await fn(t);
      } catch (err) {
        await end('ROLLBACK').catch(() => {});
        throw err;
      }
      if (hold.lost) {
        throw new Error('The SQLite worker stopped during the transaction: it was not committed');
      }
      try {
        await end('COMMIT');
      } catch (err) {
        await end('ROLLBACK').catch(() => {}); // a COMMIT that fails (SQLITE_BUSY) leaves the transaction open
        throw err;
      }
      return result;
    } finally {
      hold.over = true;
      this._release(slot, hold);
    }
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
    const keep = [];
    for (const job of this.queue.splice(0)) {
      if (job.slot && job.slot.reserved) {
        keep.push(job);
      } else {
        job.reject(new Error('The database was closed before the query ran'));
      }
    }
    this.queue.push(...keep);
    await Promise.all(this.slots.map(slot => this._stop(slot)));
  }

  _query(method, sql, params, slot = null) {
    if (this.closed && !slot) {
      return Promise.reject(new Error('The database is closed'));
    }
    if (slot && slot.reserved && slot.reserved.lost) {
      return Promise.reject(new Error('The SQLite worker stopped during the transaction'));
    }
    return new Promise((resolve, reject) => {
      this.queue.push({ id: this.nextId++, method, sql, params: params === null ? null : bindAll(params), resolve, reject, slot });
      this._dispatch();
    });
  }

  /** A worker to hold for a transaction: the first that is free (in turn with the other queries) */
  _reserve() {
    if (this.closed) {
      return Promise.reject(new Error('The database is closed'));
    }
    return new Promise((resolve, reject) => {
      this.queue.push({ reserve: true, resolve, reject });
      this._dispatch();
    });
  }

  _release(slot, hold) {
    if (slot.reserved === hold) {
      slot.reserved = null;
      if (slot.onReleased) {
        const wake = slot.onReleased;
        slot.onReleased = null;
        wake();
      }
    }
    this._dispatch();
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
      // rows arrive as ordinary objects (structured clone); a BLOB arrives as a Uint8Array
      job.resolve(job.method === 'get' ? plain(msg.result) : job.method === 'all' ? msg.result.map(plain) : msg.result);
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
    if (slot.reserved) {
      // its transaction went with the connection: the rest of its queries can't run on a new one
      slot.reserved.lost = true;
      for (const job of this.queue.filter(j => j.slot === slot)) {
        this.queue.splice(this.queue.indexOf(job), 1);
        job.reject(new Error(`The SQLite worker stopped during the transaction (${why})`));
      }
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

  // Each idle worker takes the first query it may run: its transaction's, while one holds it;
  // otherwise any that isn't another transaction's. A reservation takes a worker no transaction
  // holds, and sends it nothing.
  _dispatch() {
    let progress = true;
    while (progress && this.queue.length > 0) {
      progress = false;
      for (const slot of this.slots) {
        if (slot.state !== 'idle') {
          continue;
        }
        const i = this.queue.findIndex(job => (slot.reserved ? job.slot === slot : !job.slot));
        if (i < 0) {
          continue;
        }
        const [job] = this.queue.splice(i, 1);
        progress = true;
        if (job.reserve) {
          slot.reserved = { over: false, lost: false };
          job.resolve(slot);
          continue;
        }
        slot.job = job;
        slot.state = 'busy';
        slot.worker.ref(); // a query in hand keeps the process alive until it's answered
        slot.worker.postMessage({ id: job.id, method: job.method, sql: job.sql, params: job.params });
      }
    }
  }

  async _stop(slot) {
    while (slot.job || slot.reserved) {
      if (slot.job) {
        await new Promise(resolve => {
          slot.onIdle = resolve;
        });
        slot.onIdle = null;
      } else if (slot.reserved) {
        await new Promise(resolve => {
          slot.onReleased = resolve;
        });
        slot.onReleased = null;
      }
    }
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
      if (method === 'exec') {
        db.exec(sql);
        parentPort.postMessage({ id, result: null });
        return;
      }
      const statement = prepared(sql);
      let result;
      if (method === 'get') {
        result = statement.get(...params);
      } else if (method === 'all') {
        result = statement.all(...params);
      } else {
        result = runResult(statement.run(...params));
      }
      // rows without a prototype arrive as ordinary objects (structured clone);
      // transfer standalone BLOB ArrayBuffers zero-copy when present
      const transfer = [];
      if ((method === 'get' || method === 'all') && result) {
        const seen = new Set();
        const collect = (row) => {
          if (!row || typeof row !== 'object') return;
          for (const key of Object.keys(row)) {
            const v = row[key];
            if (v instanceof Uint8Array && v.byteOffset === 0 && v.byteLength === v.buffer.byteLength && !seen.has(v.buffer)) {
              seen.add(v.buffer);
              transfer.push(v.buffer);
            }
          }
        };
        if (Array.isArray(result)) {
          for (let i = 0; i < result.length; i++) collect(result[i]);
        } else {
          collect(result);
        }
      }
      if (transfer.length > 0) {
        parentPort.postMessage({ id, result }, transfer);
      } else {
        parentPort.postMessage({ id, result });
      }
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
