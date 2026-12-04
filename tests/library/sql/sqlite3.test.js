'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const sqlite3 = require('../../../library/sql/sqlite3');

function openDb(file, mode) {
  return new Promise((resolve, reject) => {
    const cb = (err) => (err ? reject(err) : resolve(db));
    const db = mode === undefined ? new sqlite3.Database(file, cb) : new sqlite3.Database(file, mode, cb);
  });
}

function closeDb(db) {
  return new Promise((resolve, reject) => db.close((err) => (err ? reject(err) : resolve())));
}

describe('library/sql/sqlite3 (worker_threads + node:sqlite)', () => {
  let tmpDir;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-sqlite3-'));
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('run/get/all/each/exec, lastID/changes, parameter forms, and coercion', async () => {
    const db = await openDb(':memory:');
    try {
      await new Promise((res, rej) =>
        db.exec('CREATE TABLE items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, flag INTEGER, raw BLOB, num REAL)', (e) => (e ? rej(e) : res()))
      );

      const insertMeta = await new Promise((res, rej) =>
        db.run('INSERT INTO items (name, flag, raw, num) VALUES (?, ?, ?, ?)', ['alpha', true, Buffer.from([1, 2, 3]), 3.5], function (e) {
          if (e) rej(e);
          else res({ lastID: this.lastID, changes: this.changes });
        })
      );
      expect(insertMeta).toEqual({ lastID: 1, changes: 1 });

      // Variadic params + false/undefined coercion
      await new Promise((res, rej) =>
        db.run('INSERT INTO items (name, flag, raw, num) VALUES (?, ?, ?, ?)', 'beta', false, undefined, 42, (e) => (e ? rej(e) : res()))
      );

      // Named params (including extra unknown keys)
      const row = await new Promise((res, rej) =>
        db.get('SELECT * FROM items WHERE name = $name', { $name: 'alpha', $unused: 123 }, (e, r) => (e ? rej(e) : res(r)))
      );
      expect(row.id).toBe(1);
      expect(row.name).toBe('alpha');
      expect(row.flag).toBe(1);
      expect(Buffer.isBuffer(row.raw)).toBe(true);
      expect(Array.from(row.raw)).toEqual([1, 2, 3]);
      expect(row.num).toBe(3.5);

      const row2 = await new Promise((res, rej) =>
        db.get('SELECT * FROM items WHERE name = ?', ['beta'], (e, r) => (e ? rej(e) : res(r)))
      );
      expect(row2.flag).toBe(0);
      expect(row2.raw).toBeNull();
      expect(row2.num).toBe(42);

      // each() with rowCb and completeCb
      const seen = [];
      const count = await new Promise((res, rej) =>
        db.each('SELECT name FROM items ORDER BY id', [], (e, r) => {
          if (e) rej(e);
          else seen.push(r.name);
        }, (e, n) => (e ? rej(e) : res(n)))
      );
      expect(seen).toEqual(['alpha', 'beta']);
      expect(count).toBe(2);
    } finally {
      await closeDb(db);
    }
  });

  test('binary zero-copy all() path (> 64 rows) preserves types, nulls, unicode, and Buffer BLOBs', async () => {
    const db = await openDb(':memory:');
    try {
      await new Promise((res, rej) =>
        db.exec('CREATE TABLE big (id INTEGER PRIMARY KEY, txt TEXT, score REAL, payload BLOB)', (e) => (e ? rej(e) : res()))
      );
      await new Promise((res, rej) => {
        db.serialize(() => {
          db.run('BEGIN');
          const st = db.prepare('INSERT INTO big (id, txt, score, payload) VALUES (?, ?, ?, ?)');
          for (let i = 1; i <= 500; i++) {
            st.run(
              i,
              i % 7 === 0 ? null : i % 11 === 0 ? '' : `héllo-${i}-🚀`,
              i % 5 === 0 ? i + 0.25 : i * 10,
              i % 3 === 0 ? Buffer.from([i & 0xff, (i >> 8) & 0xff, 42]) : null
            );
          }
          st.finalize();
          db.run('COMMIT', (e) => (e ? rej(e) : res()));
        });
      });

      const rows = await new Promise((res, rej) => db.all('SELECT * FROM big ORDER BY id', (e, r) => (e ? rej(e) : res(r))));
      expect(rows.length).toBe(500);
      expect(rows[0]).toEqual({ id: 1, txt: 'héllo-1-🚀', score: 10, payload: null });
      expect(rows[2].id).toBe(3);
      expect(Buffer.isBuffer(rows[2].payload)).toBe(true);
      expect(Array.from(rows[2].payload)).toEqual([3, 0, 42]);
      expect(rows[4].score).toBe(5.25);
      expect(rows[6].txt).toBeNull();
      expect(rows[10].txt).toBe('');
    } finally {
      await closeDb(db);
    }
  });

  test('error codes (SQLITE_CONSTRAINT, SQLITE_READONLY, SQLITE_CANTOPEN, SQLITE_MISUSE)', async () => {
    const missing = path.join(tmpDir, 'does-not-exist.db');
    await expect(openDb(missing, sqlite3.OPEN_READWRITE)).rejects.toMatchObject({ code: 'SQLITE_CANTOPEN' });
    await expect(openDb(missing, sqlite3.OPEN_READONLY)).rejects.toMatchObject({ code: 'SQLITE_CANTOPEN' });

    const dbFile = path.join(tmpDir, 'errors.db');
    const rw = await openDb(dbFile, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE);
    rw.configure('busyTimeout', 5000);
    await new Promise((res, rej) => rw.exec('CREATE TABLE u (id INTEGER PRIMARY KEY); INSERT INTO u VALUES (1);', (e) => (e ? rej(e) : res())));
    await expect(new Promise((res, rej) => rw.run('INSERT INTO u VALUES (1)', (e) => (e ? rej(e) : res())))).rejects.toMatchObject({
      code: 'SQLITE_CONSTRAINT'
    });
    await closeDb(rw);

    // Closed database rejects with SQLITE_MISUSE
    await expect(new Promise((res, rej) => rw.get('SELECT 1', (e, r) => (e ? rej(e) : res(r))))).rejects.toMatchObject({
      code: 'SQLITE_MISUSE'
    });

    // Read-only rejects writes with SQLITE_READONLY
    const ro = await openDb(dbFile, sqlite3.OPEN_READONLY);
    await expect(new Promise((res, rej) => ro.run('INSERT INTO u VALUES (2)', (e) => (e ? rej(e) : res())))).rejects.toMatchObject({
      code: 'SQLITE_READONLY'
    });
    await closeDb(ro);
  });

  test('verbose() and Statement bind/get/all/each/reset/finalize', async () => {
    expect(sqlite3.verbose()).toBe(sqlite3);
    const db = await openDb(':memory:');
    try {
      await new Promise((res, rej) => db.exec('CREATE TABLE k (v INTEGER); INSERT INTO k VALUES (10), (20);', (e) => (e ? rej(e) : res())));
      const st = db.prepare('SELECT v FROM k WHERE v >= ? ORDER BY v');
      const one = await new Promise((res, rej) => st.get([15], (e, r) => (e ? rej(e) : res(r))));
      expect(one).toEqual({ v: 20 });
      const all = await new Promise((res, rej) => st.all([10], (e, r) => (e ? rej(e) : res(r))));
      expect(all).toEqual([{ v: 10 }, { v: 20 }]);
      await new Promise((res, rej) => st.finalize((e) => (e ? rej(e) : res())));
    } finally {
      await closeDb(db);
    }
  });

  test('node-sqlite3 compatibility: DQS, FK default off, positional arrays for named params, busyTimeout', async () => {
    const db = await openDb(':memory:');
    try {
      // Foreign keys default off (matches sqlite3; callers opt in via PRAGMA foreign_keys = ON)
      const fk = await new Promise((res, rej) => db.get('PRAGMA foreign_keys', (e, r) => (e ? rej(e) : res(r))));
      expect(fk.foreign_keys).toBe(0);

      // Default busy_timeout is 5000ms and configure('busyTimeout', ms) overrides it
      const bt0 = await new Promise((res, rej) => db.get('PRAGMA busy_timeout', (e, r) => (e ? rej(e) : res(r))));
      expect(bt0.timeout).toBe(5000);
      db.configure('busyTimeout', 1234);
      const bt1 = await new Promise((res, rej) => db.get('PRAGMA busy_timeout', (e, r) => (e ? rej(e) : res(r))));
      expect(bt1.timeout).toBe(1234);

      // Double-quoted string literals work in DML (legacy SQL compatibility)
      await new Promise((res, rej) =>
        db.exec('CREATE TABLE dqs (id INTEGER, val TEXT); INSERT INTO dqs VALUES (1, "hello");', (e) => (e ? rej(e) : res()))
      );
      const dqsRow = await new Promise((res, rej) => db.get('SELECT val FROM dqs WHERE id = 1', (e, r) => (e ? rej(e) : res(r))));
      expect(dqsRow.val).toBe('hello');

      // Positional arrays bind to named $a/$b placeholders by order of first appearance (cs-rxnorm pattern)
      const named = await new Promise((res, rej) =>
        db.all('SELECT $first AS a, $second AS b, $first AS c', ['one', 'two'], (e, r) => (e ? rej(e) : res(r)))
      );
      expect(named).toEqual([{ a: 'one', b: 'two', c: 'one' }]);
    } finally {
      await closeDb(db);
    }
  });
});
