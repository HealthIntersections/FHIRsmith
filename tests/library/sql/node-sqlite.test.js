const fs = require('fs');
const os = require('os');
const path = require('path');
const { SqliteDatabase, SqliteWorkerPool } = require('../../../library/sql/node-sqlite');

// a good part of a second of work for SQLite, on one connection
const SLOW_COUNT = 12000000;
const SLOW = `WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < ${SLOW_COUNT}) SELECT COUNT(*) AS n FROM c`;

describe('SqliteDatabase', () => {
  let db;
  beforeEach(() => {
    db = new SqliteDatabase(':memory:');
    db.exec('CREATE TABLE parent (id INTEGER PRIMARY KEY); CREATE TABLE t (id INTEGER PRIMARY KEY AUTOINCREMENT, a TEXT, b INTEGER, p INTEGER REFERENCES parent (id))');
  });
  afterEach(() => db.close());

  test('binds undefined as NULL and booleans as 1 and 0, as sqlite3 did', () => {
    const r = db.run('INSERT INTO t (a, b) VALUES (?, ?)', [undefined, true]);
    expect(r).toEqual({ lastID: 1, changes: 1 });
    db.run('INSERT INTO t (a, b) VALUES (?, ?)', ['x', false]);
    expect(db.all('SELECT a, b FROM t ORDER BY id')).toEqual([{ a: null, b: 1 }, { a: 'x', b: 0 }]);
  });

  test('rows are ordinary objects; no row is undefined', () => {
    db.run('INSERT INTO t (a) VALUES (?)', ['x']);
    expect(Object.getPrototypeOf(db.get('SELECT * FROM t'))).toBe(Object.prototype);
    expect(db.get('SELECT * FROM t WHERE id = ?', [99])).toBeUndefined();
  });

  test('foreign keys are not enforced unless asked for', () => {
    expect(() => db.run('INSERT INTO t (p) VALUES (?)', [42])).not.toThrow();
    const strict = new SqliteDatabase(':memory:', { enableForeignKeyConstraints: true });
    strict.exec('CREATE TABLE parent (id INTEGER PRIMARY KEY); CREATE TABLE t (p INTEGER REFERENCES parent (id))');
    expect(() => strict.run('INSERT INTO t (p) VALUES (?)', [42])).toThrow(/FOREIGN KEY/);
    strict.close();
  });

  test('a transaction commits when fn returns, and rolls back when it throws', () => {
    expect(db.transaction(() => db.run('INSERT INTO t (a) VALUES (?)', ['in']).lastID)).toBe(1);
    expect(() => db.transaction(() => {
      db.run('INSERT INTO t (a) VALUES (?)', ['lost']);
      throw new Error('stop');
    })).toThrow('stop');
    expect(db.all('SELECT a FROM t').map(r => r.a)).toEqual(['in']);
    // and the connection is usable after
    db.transaction(() => db.run('INSERT INTO t (a) VALUES (?)', ['after']));
    expect(db.get('SELECT COUNT(*) AS n FROM t').n).toBe(2);
  });

  test('a prepared statement takes its parameters as an array', () => {
    const insert = db.statement('INSERT INTO t (a, b) VALUES (?, ?)');
    insert.run(['one', true]);
    insert.run(['two', undefined]);
    const select = db.statement('SELECT a, b FROM t WHERE a = ?');
    expect(select.get(['two'])).toEqual({ a: 'two', b: null });
    expect(db.statement('SELECT a FROM t ORDER BY id').all([]).map(r => r.a)).toEqual(['one', 'two']);
  });
});

describe('SqliteWorkerPool', () => {
  let dir;
  let file;
  let pool;

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'node-sqlite-pool-'));
    file = path.join(dir, 'test.db');
    const db = new SqliteDatabase(file);
    db.exec('PRAGMA journal_mode = WAL; CREATE TABLE t (id INTEGER PRIMARY KEY, a TEXT, b INTEGER)');
    db.transaction(() => {
      for (let i = 1; i <= 100; i++) {
        db.run('INSERT INTO t (a, b) VALUES (?, ?)', ['row' + i, i % 2 === 0]);
      }
    });
    db.close();
  });

  afterEach(async () => {
    if (pool) {
      await pool.close();
      pool = null;
    }
  });

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  test('reads, with ordinary rows and the bindings sqlite3 allowed', async () => {
    pool = await SqliteWorkerPool.open(file, { size: 2 });
    expect(pool.size).toBe(2);
    const row = await pool.get('SELECT a, b FROM t WHERE id = ?', [2]);
    expect(row).toEqual({ a: 'row2', b: 1 });
    // an ordinary object (from the worker it is the main realm's Object, which isn't jest's, so not toBe)
    expect(Object.getPrototypeOf(row)).not.toBeNull();
    expect(typeof row.toString).toBe('function');
    expect(await pool.get('SELECT * FROM t WHERE id = ?', [999])).toBeUndefined();
    expect((await pool.all('SELECT id FROM t WHERE b = ?', [true])).length).toBe(50);
    expect(await pool.get('SELECT COUNT(*) AS n FROM t WHERE a IS ?', [undefined])).toEqual({ n: 0 });
  });

  test('read-only unless asked otherwise', async () => {
    pool = await SqliteWorkerPool.open(file);
    await expect(pool.run('INSERT INTO t (a) VALUES (?)', ['x'])).rejects.toThrow(/readonly/i);
    await pool.close();
    pool = await SqliteWorkerPool.open(file, { readOnly: false, pragmas: ['PRAGMA busy_timeout = 5000'] });
    const r = await pool.run('INSERT INTO t (a) VALUES (?)', ['written']);
    expect(r.changes).toBe(1);
    expect((await pool.get('SELECT a FROM t WHERE id = ?', [r.lastID])).a).toBe('written');
    await pool.run('DELETE FROM t WHERE id = ?', [r.lastID]);
  });

  test('an error keeps its SQLite details and says which SQL', async () => {
    pool = await SqliteWorkerPool.open(file);
    const err = await pool.all('SELECT * FROM nope').catch(e => e);
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toMatch(/no such table: nope/);
    expect(err.code).toBe('ERR_SQLITE_ERROR');
    expect(err.sql).toBe('SELECT * FROM nope');
    // and the worker carries on
    expect((await pool.get('SELECT COUNT(*) AS n FROM t')).n).toBe(100);
  });

  test('more queries than workers: they queue, and all are answered', async () => {
    pool = await SqliteWorkerPool.open(file, { size: 2 });
    const answers = await Promise.all(Array.from({ length: 25 }, (_, i) => pool.get('SELECT a FROM t WHERE id = ?', [i + 1])));
    expect(answers.map(r => r.a)).toEqual(Array.from({ length: 25 }, (_, i) => 'row' + (i + 1)));
    expect(pool.pending).toBe(0);
  });

  test('a slow query does not hold the event loop, nor the other workers', async () => {
    pool = await SqliteWorkerPool.open(file, { size: 2 });
    let ticks = 0;
    const timer = setInterval(() => ticks++, 10);
    try {
      const started = Date.now();
      const slow = pool.get(SLOW);
      // the other worker answers while the slow one runs
      expect((await pool.get('SELECT a FROM t WHERE id = 1')).a).toBe('row1');
      const quickAt = Date.now() - started;
      expect((await slow).n).toBe(SLOW_COUNT);
      const slowTook = Date.now() - started;
      expect(quickAt).toBeLessThan(slowTook / 2);
      // the timer kept firing (it couldn't at all if the query ran on this thread)
      expect(ticks).toBeGreaterThan(slowTook / 10 / 3);
    } finally {
      clearInterval(timer);
    }
  });

  test('a worker that dies fails its query, and is replaced', async () => {
    pool = await SqliteWorkerPool.open(file, { size: 1 });
    const slow = pool.get(SLOW);
    const waiting = pool.get('SELECT a FROM t WHERE id = 3');
    await new Promise(resolve => setTimeout(resolve, 50));
    await pool.slots[0].worker.terminate();
    await expect(slow).rejects.toThrow(/stopped while running the query/);
    // the one waiting runs on the replacement
    expect((await waiting).a).toBe('row3');
    expect((await pool.get('SELECT COUNT(*) AS n FROM t')).n).toBe(100);
  });

  test('close lets a running query finish, fails those waiting, and refuses new ones', async () => {
    pool = await SqliteWorkerPool.open(file, { size: 1 });
    const running = pool.get(SLOW);
    const waiting = pool.get('SELECT 1 AS one');
    await new Promise(resolve => setTimeout(resolve, 20));
    const closing = pool.close();
    await expect(waiting).rejects.toThrow(/closed before the query ran/);
    expect((await running).n).toBe(SLOW_COUNT);
    await closing;
    await expect(pool.get('SELECT 1')).rejects.toThrow(/closed/);
    expect(pool.slots.every(slot => slot.worker === null)).toBe(true);
    pool = null;
  });

  test('connections reading a WAL database for the first time all at once wait for each other, not fail', async () => {
    // the first read sets up the WAL index under a lock: without a busy timeout the others got
    // 'database is locked' (about a third of the time)
    for (let i = 0; i < 10; i++) {
      const walFile = path.join(dir, `wal-${i}.db`);
      const db = new SqliteDatabase(walFile);
      db.exec('PRAGMA journal_mode = WAL; CREATE TABLE t (id INTEGER PRIMARY KEY, a TEXT)');
      db.transaction(() => {
        for (let k = 1; k <= 20; k++) {
          db.run('INSERT INTO t (a) VALUES (?)', ['x' + k]);
        }
      });
      db.close();
      pool = await SqliteWorkerPool.open(walFile, { size: 4 });
      const rows = await Promise.all(Array.from({ length: 20 }, (_, k) => pool.get('SELECT a FROM t WHERE id = ?', [k + 1])));
      expect(rows.map(r => r.a)).toEqual(Array.from({ length: 20 }, (_, k) => 'x' + (k + 1)));
      await pool.close();
      pool = null;
    }
  });

  test('a query waits for a lock another connection holds (busyTimeout), or fails at once with 0', async () => {
    const lockFile = path.join(dir, 'lock.db');
    const writer = new SqliteDatabase(lockFile);
    writer.exec('CREATE TABLE t (a TEXT); INSERT INTO t VALUES (\'x\')'); // a rollback journal: an exclusive lock keeps readers out
    pool = await SqliteWorkerPool.open(lockFile, { size: 1 });
    const impatient = await SqliteWorkerPool.open(lockFile, { size: 1, busyTimeout: 0 });
    try {
      writer.exec('BEGIN EXCLUSIVE');
      setTimeout(() => writer.exec('COMMIT'), 200);
      await expect(impatient.get('SELECT a FROM t')).rejects.toThrow(/locked/);
      expect(await pool.get('SELECT a FROM t')).toEqual({ a: 'x' });
    } finally {
      await impatient.close();
      writer.close();
    }
  });

  test('a script that awaits close() carries on after it (the workers keep the process alive while they stop)', () => {
    const script = `
      const { SqliteWorkerPool } = require(${JSON.stringify(path.join(__dirname, '../../../library/sql/node-sqlite.js'))});
      (async () => {
        const pool = await SqliteWorkerPool.open(':memory:', { readOnly: false });
        await pool.get('SELECT 1');
        await pool.close();
        console.log('after close');
      })();`;
    const out = require('child_process').execFileSync(process.execPath, ['--no-warnings', '-e', script], { encoding: 'utf8', timeout: 20000 });
    expect(out.trim()).toBe('after close');
  });

  test('a database that cannot be opened fails open()', async () => {
    await expect(SqliteWorkerPool.open(path.join(dir, 'missing', 'nothing.db'))).rejects.toThrow(/unable to open/i);
  });
});
