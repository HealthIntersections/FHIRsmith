//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3-Clause
//

'use strict';

/**
 * Worker thread backing `library/sql/sqlite3.js`.
 *
 * Runs Node's built-in `node:sqlite` (`DatabaseSync`) off the main event loop,
 * keeping all SQL execution, prepared statements, and statement finalization
 * strictly inside the worker thread.
 *
 * Large `all()` result sets (> 64 rows) use `StatementSync#setReturnArrays(true)`
 * and pack columns into zero-copy transferable `ArrayBuffer`s (`transferList`),
 * avoiding both worker-side row-object allocation and V8 structured-clone overhead.
 */

const fs = require('node:fs');
const { parentPort } = require('node:worker_threads');
const sqlite = require('node:sqlite');
const NodeDatabase = sqlite.Database || sqlite.DatabaseSync;

const OPEN_READONLY = 1;
const OPEN_READWRITE = 2;
const OPEN_CREATE = 4;

const MAX_STMT_CACHE = 64;

const TAG_NULL = 0;
const TAG_I32 = 1;
const TAG_F64 = 2;
const TAG_STR = 3;
const TAG_BLOB = 4;
const TAG_BIGINT = 5;

const SQLITE_ERROR_CODES = {
  1: 'SQLITE_ERROR',
  2: 'SQLITE_INTERNAL',
  3: 'SQLITE_PERM',
  4: 'SQLITE_ABORT',
  5: 'SQLITE_BUSY',
  6: 'SQLITE_LOCKED',
  7: 'SQLITE_NOMEM',
  8: 'SQLITE_READONLY',
  9: 'SQLITE_INTERRUPT',
  10: 'SQLITE_IOERR',
  11: 'SQLITE_CORRUPT',
  12: 'SQLITE_NOTFOUND',
  13: 'SQLITE_FULL',
  14: 'SQLITE_CANTOPEN',
  15: 'SQLITE_PROTOCOL',
  16: 'SQLITE_EMPTY',
  17: 'SQLITE_SCHEMA',
  18: 'SQLITE_TOOBIG',
  19: 'SQLITE_CONSTRAINT',
  20: 'SQLITE_MISMATCH',
  21: 'SQLITE_MISUSE',
  22: 'SQLITE_NOLFS',
  23: 'SQLITE_AUTH',
  24: 'SQLITE_FORMAT',
  25: 'SQLITE_RANGE',
  26: 'SQLITE_NOTADB'
};

// dbId -> { db: DatabaseSync, cache: Map<string, StatementSync> }
const dbs = new Map();
// stmtId -> { dbId: number, st: StatementSync, boundParams: any }
const stmts = new Map();

function serializeError(err, fallbackCode) {
  const errcode = typeof err.errcode === 'number' ? err.errcode : undefined;
  const primary = errcode !== undefined ? (errcode & 0xff) : undefined;
  const code = (primary !== undefined && SQLITE_ERROR_CODES[primary]) || fallbackCode || 'SQLITE_ERROR';
  const rawMsg = err && err.message ? String(err.message) : String(err);
  const message = rawMsg.startsWith(code + ':') ? rawMsg : `${code}: ${rawMsg}`;
  return {
    message,
    code,
    errno: primary !== undefined ? primary : (code === 'SQLITE_MISUSE' ? 21 : code === 'SQLITE_CANTOPEN' ? 14 : 1)
  };
}

function makeClosedError() {
  return { message: 'SQLITE_MISUSE: Database is closed', code: 'SQLITE_MISUSE', errno: 21 };
}

function getDbEntry(dbId) {
  const entry = dbs.get(dbId);
  if (!entry) {
    const err = new Error('Database is closed');
    err.errcode = 21;
    throw err;
  }
  return entry;
}

/**
 * Extracts distinct named SQL placeholders (`$name`, `:name`, `@name`) in order of first
 * appearance when the query uses named placeholders without bare positional `?` placeholders.
 * Needed because `node-sqlite3` allows binding positional arrays to named placeholders by
 * SQLite parameter index, whereas `node:sqlite` rejects positional arguments for named slots.
 */
function extractNamedParams(sql) {
  let hasAnonymous = false;
  const names = [];
  const seen = new Set();
  const len = sql.length;
  let i = 0;
  while (i < len) {
    const ch = sql.charCodeAt(i);
    // Single-quoted string literal
    if (ch === 39) { // '
      i++;
      while (i < len) {
        if (sql.charCodeAt(i) === 39) {
          i++;
          if (i < len && sql.charCodeAt(i) === 39) { i++; continue; }
          break;
        }
        i++;
      }
      continue;
    }
    // Double-quoted identifier / string literal
    if (ch === 34) { // "
      i++;
      while (i < len) {
        if (sql.charCodeAt(i) === 34) {
          i++;
          if (i < len && sql.charCodeAt(i) === 34) { i++; continue; }
          break;
        }
        i++;
      }
      continue;
    }
    // Backtick-quoted identifier
    if (ch === 96) { // `
      i++;
      while (i < len && sql.charCodeAt(i) !== 96) i++;
      i++;
      continue;
    }
    // Bracket-quoted identifier
    if (ch === 91) { // [
      i++;
      while (i < len && sql.charCodeAt(i) !== 93) i++;
      i++;
      continue;
    }
    // Line comment --
    if (ch === 45 && i + 1 < len && sql.charCodeAt(i + 1) === 45) {
      i += 2;
      while (i < len && sql.charCodeAt(i) !== 10) i++;
      continue;
    }
    // Block comment /* ... */
    if (ch === 47 && i + 1 < len && sql.charCodeAt(i + 1) === 42) {
      i += 2;
      while (i + 1 < len && !(sql.charCodeAt(i) === 42 && sql.charCodeAt(i + 1) === 47)) i++;
      i += 2;
      continue;
    }
    // Positional placeholder ? or ?NNN
    if (ch === 63) { // ?
      hasAnonymous = true;
      i++;
      while (i < len && sql.charCodeAt(i) >= 48 && sql.charCodeAt(i) <= 57) i++;
      continue;
    }
    // Named placeholder :name, @name, $name
    if (ch === 36 || ch === 58 || ch === 64) { // $ : @
      const start = i;
      i++;
      if (i < len) {
        const c1 = sql.charCodeAt(i);
        const isStart = (c1 >= 65 && c1 <= 90) || (c1 >= 97 && c1 <= 122) || c1 === 95;
        if (isStart) {
          i++;
          while (i < len) {
            const c = sql.charCodeAt(i);
            if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || c === 95) {
              i++;
            } else {
              break;
            }
          }
          const token = sql.slice(start, i);
          if (!seen.has(token)) {
            seen.add(token);
            names.push(token);
          }
          continue;
        }
      }
      continue;
    }
    i++;
  }
  return (!hasAnonymous && names.length > 0) ? names : null;
}

function prepareCached(entry, sql) {
  let cached = entry.cache.get(sql);
  if (cached) {
    // Refresh LRU order
    entry.cache.delete(sql);
    entry.cache.set(sql, cached);
    return cached;
  }
  const st = entry.db.prepare(sql);
  st.setAllowUnknownNamedParameters(true);
  cached = { st, namedParams: extractNamedParams(sql) };
  if (entry.cache.size >= MAX_STMT_CACHE) {
    const oldestKey = entry.cache.keys().next().value;
    entry.cache.delete(oldestKey);
  }
  entry.cache.set(sql, cached);
  return cached;
}

function callWithParams(st, namedParams, method, params) {
  if (params === null || params === undefined) {
    return st[method]();
  }
  if (Array.isArray(params)) {
    if (namedParams !== null) {
      const obj = Object.create(null);
      const n = Math.min(namedParams.length, params.length);
      for (let i = 0; i < n; i++) {
        obj[namedParams[i]] = params[i];
      }
      return st[method](obj);
    }
    return st[method](...params);
  }
  return st[method](params);
}

/**
 * Packs `StatementSync#setReturnArrays(true)` rows into zero-copy transferable
 * `ArrayBuffer`s (`transferList`). BLOBs that own their buffer transfer with zero memcpy.
 */
function packRowsBinary(cols, rawRows) {
  const nRows = rawRows.length;
  const nCols = cols.length;
  const nCells = nRows * nCols;

  const tags = new Uint8Array(nCells);
  let i32Count = 0;
  let f64Count = 0;
  let biCount = 0;
  let strCount = 0;
  let blobCount = 0;

  let ci = 0;
  for (let r = 0; r < nRows; r++) {
    const row = rawRows[r];
    for (let c = 0; c < nCols; c++) {
      const v = row[c];
      if (v === null || v === undefined) {
        tags[ci++] = TAG_NULL;
      } else if (typeof v === 'number') {
        if ((v | 0) === v && (v !== 0 || 1 / v > 0)) {
          tags[ci++] = TAG_I32;
          i32Count++;
        } else {
          tags[ci++] = TAG_F64;
          f64Count++;
        }
      } else if (typeof v === 'string') {
        tags[ci++] = TAG_STR;
        strCount++;
      } else if (v instanceof Uint8Array) {
        tags[ci++] = TAG_BLOB;
        blobCount++;
      } else if (typeof v === 'bigint') {
        tags[ci++] = TAG_BIGINT;
        biCount++;
      } else {
        tags[ci++] = TAG_STR;
        strCount++;
      }
    }
  }

  const i32 = i32Count > 0 ? new Int32Array(i32Count) : null;
  const f64 = f64Count > 0 ? new Float64Array(f64Count) : null;
  const bi64 = biCount > 0 ? new BigInt64Array(biCount) : null;
  const strLens = strCount > 0 ? new Uint32Array(strCount) : null;
  const strParts = strCount > 0 ? new Array(strCount) : null;
  const blobViews = blobCount > 0 ? new Array(blobCount) : null;
  const transfer = [tags.buffer];
  const transferredBuffers = new Set(transfer);

  let pI32 = 0;
  let pF64 = 0;
  let pBi = 0;
  let pStr = 0;
  let pBlob = 0;
  ci = 0;

  for (let r = 0; r < nRows; r++) {
    const row = rawRows[r];
    for (let c = 0; c < nCols; c++) {
      const t = tags[ci++];
      if (t === TAG_NULL) continue;
      const v = row[c];
      if (t === TAG_I32) {
        i32[pI32++] = v;
      } else if (t === TAG_F64) {
        f64[pF64++] = v;
      } else if (t === TAG_STR) {
        const s = typeof v === 'string' ? v : String(v);
        strParts[pStr] = s;
        strLens[pStr++] = Buffer.byteLength(s, 'utf8');
      } else if (t === TAG_BLOB) {
        // Transfer standalone Uint8Array buffer zero-copy; copy only if shared/sliced
        if (v.byteOffset === 0 && v.byteLength === v.buffer.byteLength && !transferredBuffers.has(v.buffer)) {
          blobViews[pBlob++] = v;
          transferredBuffers.add(v.buffer);
          transfer.push(v.buffer);
        } else {
          const copy = new Uint8Array(v.byteLength);
          copy.set(v);
          blobViews[pBlob++] = copy;
          transferredBuffers.add(copy.buffer);
          transfer.push(copy.buffer);
        }
      } else if (t === TAG_BIGINT) {
        bi64[pBi++] = v;
      }
    }
  }

  let strBytes = null;
  if (strCount > 0) {
    let totalStrBytes = 0;
    for (let i = 0; i < strCount; i++) totalStrBytes += strLens[i];
    strBytes = Buffer.allocUnsafeSlow(totalStrBytes);
    let off = 0;
    for (let i = 0; i < strCount; i++) {
      const len = strLens[i];
      if (len > 0) {
        strBytes.write(strParts[i], off, len, 'utf8');
        off += len;
      }
    }
  }

  if (i32) transfer.push(i32.buffer);
  if (f64) transfer.push(f64.buffer);
  if (bi64) transfer.push(bi64.buffer);
  if (strLens) transfer.push(strLens.buffer);
  if (strBytes) transfer.push(strBytes.buffer);

  return {
    payload: {
      cols,
      nRows,
      tags,
      i32,
      f64,
      bi64,
      strLens,
      strBytes: strBytes ? new Uint8Array(strBytes.buffer, strBytes.byteOffset, strBytes.byteLength) : null,
      blobViews
    },
    transfer
  };
}

function collectSmallTransfers(rawRows) {
  const transfer = [];
  const seen = new Set();
  for (let r = 0; r < rawRows.length; r++) {
    const row = rawRows[r];
    for (let c = 0; c < row.length; c++) {
      const v = row[c];
      if (v instanceof Uint8Array && v.byteOffset === 0 && v.byteLength === v.buffer.byteLength && !seen.has(v.buffer)) {
        seen.add(v.buffer);
        transfer.push(v.buffer);
      }
    }
  }
  return transfer;
}

function execAllOnStmt(st, namedParams, params) {
  st.setReturnArrays(true);
  const cols = st.columns().map((c) => c.name);
  const rawRows = callWithParams(st, namedParams, 'all', params);
  if (rawRows.length <= 64) {
    const transfer = collectSmallTransfers(rawRows);
    return { ok: true, small: true, cols, rawRows, transfer };
  }
  const { payload, transfer } = packRowsBinary(cols, rawRows);
  return { ok: true, packed: payload, transfer };
}

function execGetOnStmt(st, namedParams, params) {
  st.setReturnArrays(false);
  const row = callWithParams(st, namedParams, 'get', params);
  if (row === undefined) {
    return { ok: true, row: undefined };
  }
  const plain = Object.assign({}, row);
  const transfer = [];
  const seen = new Set();
  for (const k of Object.keys(plain)) {
    const v = plain[k];
    if (v instanceof Uint8Array && v.byteOffset === 0 && v.byteLength === v.buffer.byteLength && !seen.has(v.buffer)) {
      seen.add(v.buffer);
      transfer.push(v.buffer);
    }
  }
  return transfer.length > 0 ? { ok: true, row: plain, transfer } : { ok: true, row: plain };
}

function execOp(msg) {
  switch (msg.type) {
    case 'open': {
      const { dbId, filename, mode } = msg;
      const readOnly = (mode & OPEN_READONLY) !== 0 && (mode & OPEN_READWRITE) === 0;
      const wantCreate = (mode & OPEN_CREATE) !== 0;
      const isSpecial = filename === '' || filename === ':memory:' || filename.startsWith('file:');
      if (!readOnly && !wantCreate && !isSpecial && !fs.existsSync(filename)) {
        const err = new Error(`unable to open database file: ${filename}`);
        err.errcode = 14;
        throw err;
      }
      const db = new NodeDatabase(filename, {
        readOnly,
        timeout: 5000,
        enableForeignKeyConstraints: false,
        enableDoubleQuotedStringLiterals: true
      });
      dbs.set(dbId, { db, cache: new Map() });
      return { ok: true };
    }

    case 'close': {
      const entry = dbs.get(msg.dbId);
      if (!entry) {
        return { ok: false, error: makeClosedError() };
      }
      // Clean up any statements still belonging to this db
      for (const [sid, s] of stmts) {
        if (s.dbId === msg.dbId) stmts.delete(sid);
      }
      entry.cache.clear();
      entry.db.close();
      dbs.delete(msg.dbId);
      return { ok: true };
    }

    case 'configure': {
      const entry = getDbEntry(msg.dbId);
      if (msg.option === 'busyTimeout') {
        const ms = Math.max(0, Number(msg.value) | 0);
        entry.db.exec(`PRAGMA busy_timeout = ${ms}`);
      }
      return { ok: true };
    }

    case 'exec': {
      const entry = getDbEntry(msg.dbId);
      entry.cache.clear();
      entry.db.exec(msg.sql);
      return { ok: true };
    }

    case 'run': {
      const entry = getDbEntry(msg.dbId);
      const cached = prepareCached(entry, msg.sql);
      const res = callWithParams(cached.st, cached.namedParams, 'run', msg.params);
      return {
        ok: true,
        changes: Number(res.changes),
        lastID: Number(res.lastInsertRowid)
      };
    }

    case 'get': {
      const entry = getDbEntry(msg.dbId);
      const cached = prepareCached(entry, msg.sql);
      return execGetOnStmt(cached.st, cached.namedParams, msg.params);
    }

    case 'all': {
      const entry = getDbEntry(msg.dbId);
      const cached = prepareCached(entry, msg.sql);
      return execAllOnStmt(cached.st, cached.namedParams, msg.params);
    }

    case 'prepare': {
      const entry = getDbEntry(msg.dbId);
      const st = entry.db.prepare(msg.sql);
      st.setAllowUnknownNamedParameters(true);
      stmts.set(msg.stmtId, {
        dbId: msg.dbId,
        st,
        namedParams: extractNamedParams(msg.sql),
        boundParams: msg.params ?? null
      });
      return { ok: true };
    }

    case 'stmtBind': {
      const s = stmts.get(msg.stmtId);
      if (!s) {
        const err = new Error('Statement is finalized');
        err.errcode = 21;
        throw err;
      }
      s.boundParams = msg.params ?? null;
      return { ok: true };
    }

    case 'stmtReset': {
      const s = stmts.get(msg.stmtId);
      if (!s) {
        const err = new Error('Statement is finalized');
        err.errcode = 21;
        throw err;
      }
      return { ok: true };
    }

    case 'stmtRunBatch': {
      const s = stmts.get(msg.stmtId);
      if (!s) {
        const err = new Error('Statement is finalized');
        err.errcode = 21;
        throw err;
      }
      const list = msg.paramList;
      const results = new Array(list.length);
      for (let i = 0; i < list.length; i++) {
        const p = list[i] !== undefined ? list[i] : s.boundParams;
        const res = callWithParams(s.st, s.namedParams, 'run', p);
        results[i] = [Number(res.changes), Number(res.lastInsertRowid)];
      }
      return { ok: true, results };
    }

    case 'stmtGet': {
      const s = stmts.get(msg.stmtId);
      if (!s) {
        const err = new Error('Statement is finalized');
        err.errcode = 21;
        throw err;
      }
      const p = msg.params !== undefined ? msg.params : s.boundParams;
      return execGetOnStmt(s.st, s.namedParams, p);
    }

    case 'stmtAll': {
      const s = stmts.get(msg.stmtId);
      if (!s) {
        const err = new Error('Statement is finalized');
        err.errcode = 21;
        throw err;
      }
      const p = msg.params !== undefined ? msg.params : s.boundParams;
      return execAllOnStmt(s.st, s.namedParams, p);
    }

    case 'stmtFinalize': {
      stmts.delete(msg.stmtId);
      return { ok: true };
    }

    default: {
      const err = new Error(`Unknown worker op: ${msg.type}`);
      err.errcode = 1;
      throw err;
    }
  }
}

parentPort.on('message', (msg) => {
  try {
    const res = execOp(msg);
    if (res.transfer && res.transfer.length > 0) {
      const transfer = res.transfer;
      delete res.transfer;
      parentPort.postMessage({ id: msg.id, ...res }, transfer);
    } else {
      parentPort.postMessage({ id: msg.id, ...res });
    }
  } catch (err) {
    parentPort.postMessage({
      id: msg.id,
      ok: false,
      error: serializeError(err)
    });
  }
});
