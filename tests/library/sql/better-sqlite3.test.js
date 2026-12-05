'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../../library/sql/better-sqlite3');

describe('library/sql/better-sqlite3 (sync node:sqlite adapter)', () => {
  let tmpDir;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-bsqlite3-'));
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('exec, prepare, run/get/all/iterate, raw/pluck, reader, columns, Buffer BLOBs', () => {
    const db = new Database(':memory:');
    try {
      expect(db.open).toBe(true);
      expect(db.memory).toBe(true);
      expect(db.readonly).toBe(false);
      expect(db.inTransaction).toBe(false);

      db.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT, raw BLOB)');
      const ins = db.prepare('INSERT INTO items (name, raw) VALUES (?, ?)');
      expect(ins.reader).toBe(false);
      const r1 = ins.run('alpha', Buffer.from([1, 2, 3]));
      expect(r1).toEqual({ changes: 1, lastInsertRowid: 1 });
      ins.run(['beta', null]);

      const sel = db.prepare('SELECT id, name, raw FROM items ORDER BY id');
      expect(sel.reader).toBe(true);
      expect(sel.columns().map((c) => c.name)).toEqual(['id', 'name', 'raw']);

      const obj = sel.get();
      expect(Object.getPrototypeOf(obj)).toBe(Object.prototype);
      expect(obj.id).toBe(1);
      expect(obj.name).toBe('alpha');
      expect(Buffer.isBuffer(obj.raw)).toBe(true);
      expect(Array.from(obj.raw)).toEqual([1, 2, 3]);

      const all = sel.all();
      expect(all.length).toBe(2);
      expect(all[1]).toEqual({ id: 2, name: 'beta', raw: null });

      const rawRows = db.prepare('SELECT id, name, raw FROM items ORDER BY id').raw().all();
      expect(rawRows[0][0]).toBe(1);
      expect(Buffer.isBuffer(rawRows[0][2])).toBe(true);
      expect(rawRows[1]).toEqual([2, 'beta', null]);

      const plucked = db.prepare('SELECT name FROM items ORDER BY id').pluck().all();
      expect(plucked).toEqual(['alpha', 'beta']);

      const iterated = [];
      for (const row of db.prepare('SELECT id, name FROM items ORDER BY id').raw().iterate()) {
        iterated.push(row);
      }
      expect(iterated).toEqual([[1, 'alpha'], [2, 'beta']]);

      // Named parameters including extra unused keys
      const named = db.prepare('SELECT name FROM items WHERE id = @id').pluck().get({ id: 2, extra: 99 });
      expect(named).toBe('beta');
    } finally {
      db.close();
      expect(db.open).toBe(false);
    }
  });

  test('pragma, transactions (default/immediate/nested/rollback), and inTransaction', () => {
    const db = new Database(':memory:');
    try {
      expect(db.pragma('foreign_keys', { simple: true })).toBe(0);
      expect(db.pragma('busy_timeout', { simple: true })).toBe(5000);
      db.pragma('foreign_keys = ON');
      expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
      db.pragma('user_version = 42');
      expect(db.pragma('user_version', { simple: true })).toBe(42);

      db.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)');
      const ins = db.prepare('INSERT INTO t VALUES (?, ?)');

      const outer = db.transaction(() => {
        expect(db.inTransaction).toBe(true);
        ins.run(1, 'outer');
        const inner = db.transaction(() => {
          ins.run(2, 'inner-fail');
          throw new Error('inner abort');
        });
        expect(() => inner()).toThrow('inner abort');
        ins.run(3, 'after-inner');
      });
      outer.immediate();
      expect(db.inTransaction).toBe(false);
      expect(db.prepare('SELECT id FROM t ORDER BY id').pluck().all()).toEqual([1, 3]);

      const failOuter = db.transaction(() => {
        ins.run(4, 'rolled-back');
        throw new Error('outer abort');
      });
      expect(() => failOuter()).toThrow('outer abort');
      expect(db.inTransaction).toBe(false);
      expect(db.prepare('SELECT id FROM t ORDER BY id').pluck().all()).toEqual([1, 3]);
    } finally {
      db.close();
    }
  });

  test('safeIntegers, >MAX_SAFE_INTEGER fallback, error codes, and readonly/fileMustExist', () => {
    const missing = path.join(tmpDir, 'missing.db');
    expect(() => new Database(missing, { fileMustExist: true })).toThrow(/unable to open/);
    try {
      new Database(missing, { readonly: true });
    } catch (e) {
      expect(e.code).toBe('SQLITE_CANTOPEN');
    }

    const file = path.join(tmpDir, 'edge.db');
    const db = new Database(file);
    try {
      db.exec('CREATE TABLE ids (k INTEGER PRIMARY KEY, big INTEGER)');
      db.prepare('INSERT INTO ids VALUES (?, ?)').run(1, 900000000000207008n);

      // Without safeIntegers(), matches better-sqlite3 by returning Number instead of ERR_OUT_OF_RANGE
      const asNum = db.prepare('SELECT big FROM ids WHERE k = 1').pluck().get();
      expect(typeof asNum).toBe('number');

      // With safeIntegers(true), returns exact BigInt
      const asBig = db.prepare('SELECT big FROM ids WHERE k = 1').safeIntegers(true).pluck().get();
      expect(asBig).toBe(900000000000207008n);

      // Extended constraint error code
      try {
        db.prepare('INSERT INTO ids VALUES (1, 0)').run();
        throw new Error('expected constraint error');
      } catch (e) {
        expect(e.code).toMatch(/^SQLITE_CONSTRAINT/);
      }
    } finally {
      db.close();
    }

    const ro = new Database(file, { readonly: true });
    try {
      expect(ro.readonly).toBe(true);
      try {
        ro.prepare('INSERT INTO ids VALUES (2, 0)').run();
        throw new Error('expected readonly error');
      } catch (e) {
        expect(e.code).toMatch(/^SQLITE_READONLY/);
      }
    } finally {
      ro.close();
    }
  });
});
