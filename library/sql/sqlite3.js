//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3-Clause
//

'use strict';

/**
 * Drop-in async `sqlite3` driver backed by Node's built-in `node:sqlite` (`DatabaseSync`)
 * running inside a lazy pool of `worker_threads` workers.
 *
 * - Zero native npm dependencies (no `sqlite3`, no `node-gyp`, no `tar@7`).
 * - All SQL execution, prepared statements, and statement finalization run off the main
 *   event loop (avoiding `node-sqlite3`'s main-thread `Statement::Finalize_` mutex stalls).
 * - Workers spawn lazily (0 workers if no `Database` is opened; up to `DEFAULT_MAX_WORKERS = 4`,
 *   matching libuv's default threadpool and `SqlitePool.DEFAULT_SIZE`), and `unref()` whenever
 *   idle so CLI scripts and Jest tests exit cleanly.
 * - Large `all()` results (> 64 rows) transfer columns as zero-copy `ArrayBuffer`s and decode
 *   into monomorphic JS row objects on the main thread.
 * - Same-tick `Statement#run()` calls coalesce in microtask batches for fast bulk imports.
 */

const { EventEmitter } = require('node:events');
const path = require('node:path');
const { Worker } = require('node:worker_threads');

const OPEN_READONLY = 1;
const OPEN_READWRITE = 2;
const OPEN_CREATE = 4;
const OPEN_FULLMUTEX = 0x00010000;
const OPEN_URI = 0x00000040;
const OPEN_SHAREDCACHE = 0x00020000;
const OPEN_PRIVATECACHE = 0x00040000;

const WORKER_SCRIPT = path.join(__dirname, 'sqlite3-worker.js');
const DEFAULT_MAX_WORKERS = Math.max(1, parseInt(process.env.FHIRSMITH_SQLITE_WORKERS, 10) || 4);
const STMT_BATCH_LIMIT = 4096;

// Lazy shared worker pool
const pool = []; // Array<{ worker: Worker, pending: Map<number, Function> }>
let nextWorkerCursor = 0;
let nextReqId = 1;
let nextDbId = 1;
let nextStmtId = 1;

function acquireWorkerSlot() {
  const idx = nextWorkerCursor++;
  const slotIdx = idx % DEFAULT_MAX_WORKERS;
  if (!pool[slotIdx]) {
    const worker = new Worker(WORKER_SCRIPT);
    worker.unref();
    const pending = new Map();
    const slot = { worker, pending };
    worker.on('message', (msg) => {
      const cb = pending.get(msg.id);
      if (!cb) return;
      pending.delete(msg.id);
      if (pending.size === 0) {
        worker.unref();
      }
      cb(msg);
    });
    worker.on('error', (err) => {
      const wrapped = {
        ok: false,
        error: { message: `SQLITE_ERROR: ${err.message}`, code: 'SQLITE_ERROR', errno: 1 }
      };
      for (const cb of pending.values()) {
        cb(wrapped);
      }
      pending.clear();
      worker.unref();
    });
    pool[slotIdx] = slot;
  }
  return pool[slotIdx];
}

function sendToSlot(slot, payload, cb) {
  const id = nextReqId++;
  slot.worker.ref();
  slot.pending.set(id, cb);
  slot.worker.postMessage({ id, ...payload });
}

function makeError(info) {
  const err = new Error(info.message);
  err.errno = info.errno;
  err.code = info.code;
  return err;
}

function makeClosedError() {
  return makeError({ message: 'SQLITE_MISUSE: Database is closed', code: 'SQLITE_MISUSE', errno: 21 });
}

function coerceValue(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof Date) return v.getTime();
  return v;
}

function coerceParams(raw) {
  if (raw === null || raw === undefined) return null;
  if (Array.isArray(raw)) {
    if (raw.length === 0) return null;
    let changed = false;
    for (let i = 0; i < raw.length; i++) {
      const v = raw[i];
      if (v === undefined || typeof v === 'boolean' || v instanceof Date) {
        changed = true;
        break;
      }
    }
    if (!changed) return raw;
    const out = new Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = coerceValue(raw[i]);
    return out;
  }
  if (typeof raw === 'object' && !(raw instanceof Uint8Array)) {
    const out = {};
    for (const k of Object.keys(raw)) {
      out[k] = coerceValue(raw[k]);
    }
    return out;
  }
  return [coerceValue(raw)];
}

/**
 * Parses `sqlite3` variadic `(params?, cb?)` arguments after `sql`.
 */
function parseParamsAndCallback(args) {
  let cb = null;
  let end = args.length;
  if (end > 0 && typeof args[end - 1] === 'function') {
    cb = args[--end];
  }
  if (end === 0) {
    return { params: null, cb };
  }
  if (end === 1) {
    const first = args[0];
    if (first === undefined || first === null) {
      return { params: null, cb };
    }
    if (Array.isArray(first)) {
      return { params: coerceParams(first), cb };
    }
    if (typeof first === 'object' && !(first instanceof Uint8Array) && !(first instanceof Date)) {
      return { params: coerceParams(first), cb };
    }
    return { params: [coerceValue(first)], cb };
  }
  const arr = new Array(end);
  for (let i = 0; i < end; i++) {
    arr[i] = coerceValue(args[i]);
  }
  return { params: arr, cb };
}

/**
 * Parses `sqlite3` `each(sql, [params...], rowCb, [completeCb])`.
 */
function parseEachArgs(args) {
  let rowCb = null;
  let completeCb = null;
  let end = args.length;
  if (end >= 2 && typeof args[end - 1] === 'function' && typeof args[end - 2] === 'function') {
    completeCb = args[--end];
    rowCb = args[--end];
  } else if (end >= 1 && typeof args[end - 1] === 'function') {
    rowCb = args[--end];
  }
  const { params } = parseParamsAndCallback(args.slice(0, end));
  return { params, rowCb, completeCb };
}

function wrapBlobInValue(v) {
  if (v instanceof Uint8Array && !Buffer.isBuffer(v)) {
    return Buffer.from(v.buffer, v.byteOffset, v.byteLength);
  }
  return v;
}

function wrapBlobsInRow(row) {
  if (!row) return row;
  const keys = Object.keys(row);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = row[k];
    if (v instanceof Uint8Array && !Buffer.isBuffer(v)) {
      row[k] = Buffer.from(v.buffer, v.byteOffset, v.byteLength);
    }
  }
  return row;
}

const rowDecoderCache = new Map();

function getSmallRowFactory(cols) {
  const key = 'sm:' + cols.join('\0');
  let fn = rowDecoderCache.get(key);
  if (fn) return fn;
  const props = cols.map((c, i) => `${JSON.stringify(c)}: v[${i}]`).join(', ');
  fn = new Function('v', `return { ${props} };`);
  rowDecoderCache.set(key, fn);
  return fn;
}

function unpackRowsBinary(p) {
  const { cols, nRows, tags, i32, f64, bi64, strLens, strBytes, blobViews } = p;
  const strBuf = strBytes ? Buffer.from(strBytes.buffer, strBytes.byteOffset, strBytes.byteLength) : null;
  const cacheKey = 'bin:' + cols.join('\0');
  let decodeFn = rowDecoderCache.get(cacheKey);
  if (!decodeFn) {
    const assigns = cols.map((c) => `${JSON.stringify(c)}: nextVal()`).join(', ');
    decodeFn = new Function(
      'nRows',
      'tags',
      'i32',
      'f64',
      'bi64',
      'strLens',
      'strBuf',
      'blobViews',
      `
      let ci = 0, pI32 = 0, pF64 = 0, pBi = 0, pStr = 0, pStrOff = 0, pBlob = 0;
      function nextVal() {
        const t = tags[ci++];
        if (t === 0) return null;
        if (t === 1) return i32[pI32++];
        if (t === 2) return f64[pF64++];
        if (t === 3) {
          const len = strLens[pStr++];
          if (len === 0) return '';
          const s = strBuf.toString('utf8', pStrOff, pStrOff + len);
          pStrOff += len;
          return s;
        }
        if (t === 4) {
          const u8 = blobViews[pBlob++];
          return Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength);
        }
        return bi64[pBi++];
      }
      const out = new Array(nRows);
      for (let r = 0; r < nRows; r++) {
        out[r] = { ${assigns} };
      }
      return out;
      `
    );
    rowDecoderCache.set(cacheKey, decodeFn);
  }
  return decodeFn(nRows, tags, i32, f64, bi64, strLens, strBuf, blobViews);
}

function decodeAllResponse(res) {
  if (res.packed) {
    return unpackRowsBinary(res.packed);
  }
  if (res.small) {
    const factory = getSmallRowFactory(res.cols);
    const raw = res.rawRows;
    const out = new Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      const r = raw[i];
      for (let c = 0; c < r.length; c++) {
        r[c] = wrapBlobInValue(r[c]);
      }
      out[i] = factory(r);
    }
    return out;
  }
  return [];
}

class Statement extends EventEmitter {
  constructor(db, sql, params, cb) {
    super();
    this._db = db;
    this._stmtId = nextStmtId++;
    this._finalized = false;
    this._batchParams = [];
    this._batchCbs = [];
    this._flushScheduled = false;
    this.sql = sql;

    db._flushAllStatements();
    db._activeStmts.add(this);
    db._dispatch({ type: 'prepare', dbId: db._dbId, stmtId: this._stmtId, sql, params }, (res) => {
      if (!res.ok) {
        db._activeStmts.delete(this);
        this._finalized = true;
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null);
      }
    });
  }

  _flush() {
    this._flushScheduled = false;
    if (this._batchParams.length === 0) return;
    const paramList = this._batchParams;
    const cbs = this._batchCbs;
    this._batchParams = [];
    this._batchCbs = [];
    const stmt = this;
    this._db._dispatch({ type: 'stmtRunBatch', stmtId: this._stmtId, paramList }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        let delivered = false;
        for (let i = 0; i < cbs.length; i++) {
          if (cbs[i]) {
            delivered = true;
            cbs[i].call(stmt, err);
          }
        }
        if (!delivered) stmt.emit('error', err);
        return;
      }
      for (let i = 0; i < cbs.length; i++) {
        const cb = cbs[i];
        if (cb) {
          const r = res.results[i];
          const ctx = Object.create(stmt);
          ctx.changes = r[0];
          ctx.lastID = r[1];
          cb.call(ctx, null);
        }
      }
    });
  }

  bind(...args) {
    this._flush();
    const { params, cb } = parseParamsAndCallback(args);
    this._db._dispatch({ type: 'stmtBind', stmtId: this._stmtId, params }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null);
      }
    });
    return this;
  }

  reset(cb) {
    this._flush();
    this._db._dispatch({ type: 'stmtReset', stmtId: this._stmtId }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null);
      }
    });
    return this;
  }

  run(...args) {
    const { params, cb } = parseParamsAndCallback(args);
    if (this._db._closed) {
      const err = makeClosedError();
      queueMicrotask(() => {
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      });
      return this;
    }
    this._batchParams.push(params === null && args.length <= (cb ? 1 : 0) ? undefined : params);
    this._batchCbs.push(cb);
    if (this._batchParams.length >= STMT_BATCH_LIMIT) {
      this._flush();
    } else if (!this._flushScheduled) {
      this._flushScheduled = true;
      queueMicrotask(() => this._flush());
    }
    return this;
  }

  get(...args) {
    this._flush();
    const { params, cb } = parseParamsAndCallback(args);
    const passParams = params === null && args.length <= (cb ? 1 : 0) ? undefined : params;
    this._db._dispatch({ type: 'stmtGet', stmtId: this._stmtId, params: passParams }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null, wrapBlobsInRow(res.row));
      }
    });
    return this;
  }

  all(...args) {
    this._flush();
    const { params, cb } = parseParamsAndCallback(args);
    const passParams = params === null && args.length <= (cb ? 1 : 0) ? undefined : params;
    this._db._dispatch({ type: 'stmtAll', stmtId: this._stmtId, params: passParams }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null, decodeAllResponse(res));
      }
    });
    return this;
  }

  each(...args) {
    this._flush();
    const { params, rowCb, completeCb } = parseEachArgs(args);
    const passParams = params === null ? undefined : params;
    this._db._dispatch({ type: 'stmtAll', stmtId: this._stmtId, params: passParams }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (completeCb) completeCb.call(this, err);
        else if (rowCb) rowCb.call(this, err);
        else this.emit('error', err);
        return;
      }
      const rows = decodeAllResponse(res);
      if (rowCb) {
        for (let i = 0; i < rows.length; i++) {
          rowCb.call(this, null, rows[i]);
        }
      }
      if (completeCb) {
        completeCb.call(this, null, rows.length);
      }
    });
    return this;
  }

  finalize(cb) {
    this._flush();
    if (this._finalized) {
      if (cb) queueMicrotask(() => cb.call(this, null));
      return this._db;
    }
    this._finalized = true;
    this._db._activeStmts.delete(this);
    this._db._dispatch({ type: 'stmtFinalize', stmtId: this._stmtId }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null);
      }
    });
    return this._db;
  }
}

class Database extends EventEmitter {
  constructor(filename, modeOrCb, maybeCb) {
    super();
    let mode = OPEN_READWRITE | OPEN_CREATE | OPEN_FULLMUTEX;
    let cb = null;
    if (typeof modeOrCb === 'function') {
      cb = modeOrCb;
    } else {
      if (typeof modeOrCb === 'number') mode = modeOrCb;
      if (typeof maybeCb === 'function') cb = maybeCb;
    }

    this.filename = filename;
    this.mode = mode;
    this.open = false;
    this._dbId = nextDbId++;
    this._slot = acquireWorkerSlot();
    this._inFlight = 0;
    this._closing = false;
    this._closed = false;
    this._closeCbs = [];
    this._activeStmts = new Set();

    this._dispatch({ type: 'open', dbId: this._dbId, filename: String(filename), mode }, (res) => {
      if (!res.ok) {
        this._closed = true;
        const cbs = this._closeCbs;
        this._closeCbs = [];
        for (let i = 0; i < cbs.length; i++) {
          if (cbs[i]) cbs[i].call(this, null);
        }
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else if (!this._closing) this.emit('error', err);
      } else {
        this.open = true;
        if (cb) cb.call(this, null);
        this.emit('open');
      }
    });
  }

  _flushAllStatements() {
    for (const st of this._activeStmts) {
      st._flush();
    }
  }

  _dispatch(payload, handler) {
    if (this._closed) {
      queueMicrotask(() => handler({ ok: false, error: { message: 'SQLITE_MISUSE: Database is closed', code: 'SQLITE_MISUSE', errno: 21 } }));
      return;
    }
    this._inFlight++;
    sendToSlot(this._slot, payload, (res) => {
      try {
        handler(res);
      } finally {
        this._inFlight--;
        if (this._closing && !this._closed && this._inFlight === 0) {
          this._sendClose();
        }
      }
    });
  }

  _sendClose() {
    this._closed = true;
    this.open = false;
    const cbs = this._closeCbs;
    this._closeCbs = [];
    sendToSlot(this._slot, { type: 'close', dbId: this._dbId }, (res) => {
      const err = res.ok ? null : makeError(res.error);
      for (let i = 0; i < cbs.length; i++) {
        if (cbs[i]) cbs[i].call(this, err);
      }
      if (!err) {
        this.emit('close');
      }
    });
  }

  configure(option, value) {
    this._flushAllStatements();
    this._dispatch({ type: 'configure', dbId: this._dbId, option, value }, () => {});
    return this;
  }

  serialize(fn) {
    // Per-DB operations already execute strictly FIFO on one pinned worker
    if (typeof fn === 'function') fn();
    return this;
  }

  parallelize(fn) {
    if (typeof fn === 'function') fn();
    return this;
  }

  wait(cb) {
    this._flushAllStatements();
    if (cb) {
      // Queue a lightweight no-op barrier behind all pending ops on this DB
      this._dispatch({ type: 'configure', dbId: this._dbId, option: 'noop', value: 0 }, () => {
        cb.call(this, null);
      });
    }
    return this;
  }

  exec(sql, cb) {
    this._flushAllStatements();
    this._dispatch({ type: 'exec', dbId: this._dbId, sql }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null);
      }
    });
    return this;
  }

  run(sql, ...args) {
    this._flushAllStatements();
    const { params, cb } = parseParamsAndCallback(args);
    this._dispatch({ type: 'run', dbId: this._dbId, sql, params }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call({ changes: res.changes, lastID: res.lastID, sql }, null);
      }
    });
    return this;
  }

  get(sql, ...args) {
    this._flushAllStatements();
    const { params, cb } = parseParamsAndCallback(args);
    this._dispatch({ type: 'get', dbId: this._dbId, sql, params }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null, wrapBlobsInRow(res.row));
      }
    });
    return this;
  }

  all(sql, ...args) {
    this._flushAllStatements();
    const { params, cb } = parseParamsAndCallback(args);
    this._dispatch({ type: 'all', dbId: this._dbId, sql, params }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (cb) cb.call(this, err);
        else this.emit('error', err);
      } else if (cb) {
        cb.call(this, null, decodeAllResponse(res));
      }
    });
    return this;
  }

  each(sql, ...args) {
    this._flushAllStatements();
    const { params, rowCb, completeCb } = parseEachArgs(args);
    this._dispatch({ type: 'all', dbId: this._dbId, sql, params }, (res) => {
      if (!res.ok) {
        const err = makeError(res.error);
        if (completeCb) completeCb.call(this, err);
        else if (rowCb) rowCb.call(this, err);
        else this.emit('error', err);
        return;
      }
      const rows = decodeAllResponse(res);
      if (rowCb) {
        for (let i = 0; i < rows.length; i++) {
          rowCb.call(this, null, rows[i]);
        }
      }
      if (completeCb) {
        completeCb.call(this, null, rows.length);
      }
    });
    return this;
  }

  prepare(sql, ...args) {
    const { params, cb } = parseParamsAndCallback(args);
    return new Statement(this, sql, params, cb);
  }

  close(cb) {
    this._flushAllStatements();
    if (this._closed) {
      if (cb) {
        queueMicrotask(() => cb.call(this, makeClosedError()));
      }
      return this;
    }
    this._closing = true;
    if (cb) this._closeCbs.push(cb);
    // Defer sending close if queries are in flight so chained queries inside callbacks finish
    // (matching node-sqlite3's behavior tested in tests/cs/sqlite-provider-close.test.js)
    if (this._inFlight === 0) {
      this._sendClose();
    }
    return this;
  }
}

const sqlite3 = {
  Database,
  Statement,
  OPEN_READONLY,
  OPEN_READWRITE,
  OPEN_CREATE,
  OPEN_FULLMUTEX,
  OPEN_URI,
  OPEN_SHAREDCACHE,
  OPEN_PRIVATECACHE,
  verbose() {
    return sqlite3;
  },
  cached: {
    Database
  },
  /**
   * Terminates all idle/active worker threads in the pool (for clean test/process teardown).
   */
  async shutdownWorkers() {
    const active = pool.splice(0, pool.length).filter(Boolean);
    await Promise.all(active.map((s) => s.worker.terminate()));
  }
};

module.exports = sqlite3;
