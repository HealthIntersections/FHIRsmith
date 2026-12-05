//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3-Clause
//

'use strict';

/**
 * Synchronous drop-in `better-sqlite3` adapter backed by Node's built-in
 * `node:sqlite` (`Database` / `DatabaseSync`).
 *
 * Keeps `better-sqlite3` semantics so callers migrate with zero behavioral change
 * and zero native npm dependencies / install scripts:
 *  - `new Database(filename, { readonly, fileMustExist, timeout, verbose })`
 *  - `db.prepare()`, `db.exec()`, `db.pragma(str, { simple })`,
 *    `db.transaction(fn)` (with `.default`, `.deferred`, `.immediate`, `.exclusive`
 *    and nested `SAVEPOINT` support), `db.close()`, `db.defaultSafeIntegers()`
 *  - `db.open`, `db.inTransaction`, `db.readonly`, `db.memory`, `db.name`
 *  - `stmt.run()`, `stmt.get()`, `stmt.all()`, `stmt.iterate()`,
 *    `stmt.raw()`, `stmt.pluck()`, `stmt.safeIntegers()`, `stmt.bind()`,
 *    `stmt.columns()`, `stmt.reader`, `stmt.source`
 *  - Zero-copy `Uint8Array` -> `Buffer` wrapping for BLOB columns
 *  - `SQLITE_*` (including extended `SQLITE_CONSTRAINT_*` / `SQLITE_BUSY_*`) error codes
 *  - Foreign keys off by default, double-quoted string literals allowed, 5000ms default busy timeout
 */

const fs = require('node:fs');
const sqlite = require('node:sqlite');

// Node 26.11 renamed DatabaseSync to Database and keeps DatabaseSync as an alias
const NodeDatabase = sqlite.Database || sqlite.DatabaseSync;

const DEFAULT_BUSY_TIMEOUT = 5000;

const PRIMARY_ERROR_CODES = {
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

const EXTENDED_ERROR_CODES = {
  261: 'SQLITE_BUSY_RECOVERY',
  517: 'SQLITE_BUSY_SNAPSHOT',
  773: 'SQLITE_BUSY_TIMEOUT',
  262: 'SQLITE_LOCKED_SHAREDCACHE',
  264: 'SQLITE_READONLY_RECOVERY',
  520: 'SQLITE_READONLY_CANTLOCK',
  776: 'SQLITE_READONLY_ROLLBACK',
  1032: 'SQLITE_READONLY_DBMOVED',
  1288: 'SQLITE_READONLY_CANTINIT',
  1544: 'SQLITE_READONLY_DIRECTORY',
  275: 'SQLITE_CONSTRAINT_CHECK',
  531: 'SQLITE_CONSTRAINT_COMMITHOOK',
  787: 'SQLITE_CONSTRAINT_FOREIGNKEY',
  1043: 'SQLITE_CONSTRAINT_FUNCTION',
  1299: 'SQLITE_CONSTRAINT_NOTNULL',
  1555: 'SQLITE_CONSTRAINT_PRIMARYKEY',
  1811: 'SQLITE_CONSTRAINT_TRIGGER',
  2067: 'SQLITE_CONSTRAINT_UNIQUE',
  2323: 'SQLITE_CONSTRAINT_VTAB',
  2579: 'SQLITE_CONSTRAINT_ROWID',
  2835: 'SQLITE_CONSTRAINT_PINNED',
  3091: 'SQLITE_CONSTRAINT_DATATYPE'
};

class SqliteError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'SqliteError';
    this.code = code;
  }
}

function mapError(err) {
  if (err && typeof err.errcode === 'number') {
    const code = EXTENDED_ERROR_CODES[err.errcode] || PRIMARY_ERROR_CODES[err.errcode & 0xff] || 'SQLITE_ERROR';
    const mapped = new SqliteError(err.message || code, code);
    mapped.errcode = err.errcode;
    return mapped;
  }
  return err;
}

function wrapCell(v) {
  return (v instanceof Uint8Array && !Buffer.isBuffer(v))
    ? Buffer.from(v.buffer, v.byteOffset, v.byteLength)
    : v;
}

function wrapCellNum(v) {
  if (v instanceof Uint8Array && !Buffer.isBuffer(v)) {
    return Buffer.from(v.buffer, v.byteOffset, v.byteLength);
  }
  return typeof v === 'bigint' ? Number(v) : v;
}

function compileArrayToObj(cols) {
  // Handle duplicate column names identically to SQLite / better-sqlite3 (last wins)
  const lastIdx = new Map();
  for (let i = 0; i < cols.length; i++) {
    lastIdx.set(cols[i].name, i);
  }
  const fields = [];
  for (const [name, i] of lastIdx) {
    fields.push(`${JSON.stringify(name)}:w(a[${i}])`);
  }
  const body = `return {${fields.join(',')}};`;
  // eslint-disable-next-line no-new-func
  return new Function('a', 'w', body);
}

function wrapValue(v, convertBigInt) {
  if (v instanceof Uint8Array && !Buffer.isBuffer(v)) {
    return Buffer.from(v.buffer, v.byteOffset, v.byteLength);
  }
  if (convertBigInt && typeof v === 'bigint') {
    return Number(v);
  }
  return v;
}

function wrapArrayRow(row, convertBigInt) {
  if (row === undefined) return undefined;
  for (let i = 0; i < row.length; i++) {
    const v = row[i];
    if (v instanceof Uint8Array && !Buffer.isBuffer(v)) {
      row[i] = Buffer.from(v.buffer, v.byteOffset, v.byteLength);
    } else if (convertBigInt && typeof v === 'bigint') {
      row[i] = Number(v);
    }
  }
  return row;
}

function callStmt(st, method, args) {
  const len = args.length;
  if (len === 0) return st[method]();
  if (len === 1) {
    const a0 = args[0];
    if (Array.isArray(a0)) return st[method](...a0);
    return st[method](a0);
  }
  if (len === 2 && !Array.isArray(args[0]) && !Array.isArray(args[1])) {
    return st[method](args[0], args[1]);
  }
  if (len === 3 && !Array.isArray(args[0]) && !Array.isArray(args[1]) && !Array.isArray(args[2])) {
    return st[method](args[0], args[1], args[2]);
  }
  let hasArray = false;
  for (let i = 0; i < len; i++) {
    if (Array.isArray(args[i])) {
      hasArray = true;
      break;
    }
  }
  if (!hasArray) return st[method](...args);
  const flat = [];
  for (let i = 0; i < len; i++) {
    const item = args[i];
    if (Array.isArray(item)) {
      for (let j = 0; j < item.length; j++) flat.push(item[j]);
    } else {
      flat.push(item);
    }
  }
  return st[method](...flat);
}

class Statement {
  constructor(database, st, source) {
    this.database = database;
    this._st = st;
    this.source = source;
    this._raw = false;
    this._pluck = false;
    this._safeIntegers = database._defaultSafeIntegers;
    this._boundArgs = null;
    this._reader = null;
    this._toObj = null;
    st.setReturnArrays(true);
    if (this._safeIntegers) {
      st.setReadBigInts(true);
    }
  }

  _getObjBuilder() {
    if (this._toObj === null) {
      this._toObj = compileArrayToObj(this._st.columns());
    }
    return this._toObj;
  }

  get reader() {
    if (this._reader === null) {
      this._reader = this._st.columns().length > 0;
    }
    return this._reader;
  }

  get readonly() {
    return this.reader;
  }

  get busy() {
    return false;
  }

  columns() {
    try {
      return this._st.columns().map((c) => ({
        name: c.name,
        column: c.column ?? null,
        table: c.table ?? null,
        database: c.database ?? null,
        type: c.type ?? null
      }));
    } catch (err) {
      throw mapError(err);
    }
  }

  raw(toggle = true) {
    if (!this.reader) {
      throw new TypeError('The raw() method is only for statements that return data');
    }
    this._raw = Boolean(toggle);
    if (this._raw) this._pluck = false;
    return this;
  }

  pluck(toggle = true) {
    if (!this.reader) {
      throw new TypeError('The pluck() method is only for statements that return data');
    }
    this._pluck = Boolean(toggle);
    if (this._pluck) this._raw = false;
    return this;
  }

  safeIntegers(toggle = true) {
    this._safeIntegers = Boolean(toggle);
    this._st.setReadBigInts(this._safeIntegers);
    return this;
  }

  bind(...args) {
    if (this._boundArgs !== null) {
      throw new TypeError('The bind() method can only be invoked once per statement object');
    }
    this._boundArgs = args;
    return this;
  }

  _effectiveArgs(args) {
    if (this._boundArgs !== null) {
      if (args.length > 0) {
        throw new TypeError('This statement already has bound parameters');
      }
      return this._boundArgs;
    }
    return args;
  }

  run(...args) {
    const a = this._effectiveArgs(args);
    try {
      const res = callStmt(this._st, 'run', a);
      return {
        changes: this._safeIntegers ? Number(res.changes) : res.changes,
        lastInsertRowid: res.lastInsertRowid
      };
    } catch (err) {
      throw mapError(err);
    }
  }

  _formatGet(row, convertBigInt) {
    if (row === undefined) return undefined;
    if (this._pluck) return wrapValue(row[0], convertBigInt);
    if (this._raw) return wrapArrayRow(row, convertBigInt);
    return this._getObjBuilder()(row, convertBigInt ? wrapCellNum : wrapCell);
  }

  get(...args) {
    const a = this._effectiveArgs(args);
    try {
      const row = callStmt(this._st, 'get', a);
      return this._formatGet(row, false);
    } catch (err) {
      if (!this._safeIntegers && err && err.code === 'ERR_OUT_OF_RANGE') {
        this._st.setReadBigInts(true);
        try {
          const row = callStmt(this._st, 'get', a);
          return this._formatGet(row, true);
        } catch (err2) {
          throw mapError(err2);
        } finally {
          this._st.setReadBigInts(false);
        }
      }
      throw mapError(err);
    }
  }

  _formatAll(rows, convertBigInt) {
    const n = rows.length;
    if (this._pluck) {
      const out = new Array(n);
      for (let i = 0; i < n; i++) {
        out[i] = wrapValue(rows[i][0], convertBigInt);
      }
      return out;
    }
    if (this._raw) {
      for (let i = 0; i < n; i++) {
        wrapArrayRow(rows[i], convertBigInt);
      }
      return rows;
    }
    const build = this._getObjBuilder();
    const w = convertBigInt ? wrapCellNum : wrapCell;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = build(rows[i], w);
    }
    return out;
  }

  all(...args) {
    const a = this._effectiveArgs(args);
    try {
      const rows = callStmt(this._st, 'all', a);
      return this._formatAll(rows, false);
    } catch (err) {
      if (!this._safeIntegers && err && err.code === 'ERR_OUT_OF_RANGE') {
        this._st.setReadBigInts(true);
        try {
          const rows = callStmt(this._st, 'all', a);
          return this._formatAll(rows, true);
        } catch (err2) {
          throw mapError(err2);
        } finally {
          this._st.setReadBigInts(false);
        }
      }
      throw mapError(err);
    }
  }

  *iterate(...args) {
    const a = this._effectiveArgs(args);
    let iter;
    try {
      iter = callStmt(this._st, 'iterate', a);
    } catch (err) {
      throw mapError(err);
    }
    const isPluck = this._pluck;
    const isRaw = this._raw;
    const build = (!isPluck && !isRaw) ? this._getObjBuilder() : null;
    try {
      for (const row of iter) {
        if (isPluck) yield wrapValue(row[0], false);
        else if (isRaw) yield wrapArrayRow(row, false);
        else yield build(row, wrapCell);
      }
    } catch (err) {
      throw mapError(err);
    }
  }
}

class Database {
  constructor(filename, options = {}) {
    const name = filename === undefined || filename === null ? ':memory:' : String(filename);
    const readonly = Boolean(options && options.readonly);
    const fileMustExist = Boolean(options && options.fileMustExist);
    const timeout = options && typeof options.timeout === 'number' && options.timeout >= 0
      ? options.timeout
      : DEFAULT_BUSY_TIMEOUT;
    const isSpecial = name === '' || name === ':memory:' || name.startsWith('file:');

    if (!readonly && fileMustExist && !isSpecial && !fs.existsSync(name)) {
      throw new SqliteError(`unable to open database file: ${name}`, 'SQLITE_CANTOPEN');
    }

    this.name = name;
    this.readonly = readonly;
    this.memory = name === '' || name === ':memory:';
    this._defaultSafeIntegers = false;
    this._savepointDepth = 0;

    try {
      this._db = new NodeDatabase(name, {
        readOnly: readonly,
        timeout,
        enableForeignKeyConstraints: false,
        enableDoubleQuotedStringLiterals: true
      });
    } catch (err) {
      throw mapError(err);
    }
  }

  get open() {
    return Boolean(this._db && this._db.isOpen);
  }

  get inTransaction() {
    return Boolean(this._db && this._db.isOpen && this._db.isTransaction);
  }

  defaultSafeIntegers(toggle = true) {
    this._defaultSafeIntegers = Boolean(toggle);
    return this;
  }

  prepare(sql) {
    try {
      const st = this._db.prepare(sql);
      st.setAllowUnknownNamedParameters(true);
      return new Statement(this, st, sql);
    } catch (err) {
      throw mapError(err);
    }
  }

  exec(sql) {
    try {
      this._db.exec(sql);
      return this;
    } catch (err) {
      throw mapError(err);
    }
  }

  pragma(source, options = {}) {
    const simple = Boolean(options && options.simple);
    const st = this.prepare(`PRAGMA ${source}`);
    if (!st.reader) {
      st.run();
      return simple ? undefined : [];
    }
    return simple ? st.pluck(true).get() : st.all();
  }

  transaction(fn) {
    if (typeof fn !== 'function') {
      throw new TypeError('Expected first argument to be a function');
    }
    const db = this;

    const wrap = (beginSql) => function transactionWrapper(...args) {
      const depth = db._savepointDepth;
      const isOuter = depth === 0 && !db.inTransaction;
      const spName = isOuter ? null : `_sp_${depth}`;
      db.exec(isOuter ? beginSql : `SAVEPOINT ${spName}`);
      db._savepointDepth = depth + 1;
      try {
        const result = fn.apply(this, args);
        db.exec(isOuter ? 'COMMIT' : `RELEASE ${spName}`);
        return result;
      } catch (err) {
        if (db.inTransaction) {
          try {
            if (isOuter) {
              db.exec('ROLLBACK');
            } else {
              db.exec(`ROLLBACK TO ${spName}; RELEASE ${spName}`);
            }
          } catch {
            // Preserve the original error if rollback itself fails (e.g. already rolled back)
          }
        }
        throw err;
      } finally {
        db._savepointDepth = depth;
      }
    };

    const def = wrap('BEGIN');
    def.default = def;
    def.deferred = wrap('BEGIN DEFERRED');
    def.immediate = wrap('BEGIN IMMEDIATE');
    def.exclusive = wrap('BEGIN EXCLUSIVE');
    return def;
  }

  close() {
    if (this._db && this._db.isOpen) {
      try {
        this._db.close();
      } catch (err) {
        throw mapError(err);
      }
    }
    return this;
  }
}

Database.SqliteError = SqliteError;

module.exports = Database;
