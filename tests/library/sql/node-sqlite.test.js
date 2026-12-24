const fs = require('fs');
const os = require('os');
const path = require('path');
const { SqliteDatabase, SqliteWorkerPool, SummarisedWarning, bigResults, lateResults, setResultLogging } = require('../../../library/sql/node-sqlite');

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

  test('a BLOB is a Buffer, as sqlite3 gave it', () => {
    db.exec('CREATE TABLE b (j BLOB)');
    db.run('INSERT INTO b VALUES (?)', [Buffer.from('xyz')]);
    const j = db.get('SELECT j FROM b').j;
    expect(Buffer.isBuffer(j)).toBe(true);
    expect(j.toString()).toBe('xyz');
    expect(Buffer.isBuffer(db.all('SELECT j FROM b')[0].j)).toBe(true);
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

  test('a BLOB arrives as a Buffer', async () => {
    pool = await SqliteWorkerPool.open(file, { readOnly: false });
    await pool.exec('CREATE TABLE IF NOT EXISTS blobs (j BLOB)');
    await pool.run('INSERT INTO blobs VALUES (?)', [Buffer.from('tarball')]);
    const row = await pool.get('SELECT j FROM blobs');
    expect(Buffer.isBuffer(row.j)).toBe(true);
    expect(row.j.toString()).toBe('tarball');
    expect(Buffer.isBuffer((await pool.all('SELECT j FROM blobs'))[0].j)).toBe(true);
    await pool.exec('DROP TABLE blobs');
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

  describe('exec and transactions (a pool that writes)', () => {
    let txFile;
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    beforeEach(() => {
      txFile = path.join(dir, `tx-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
      const db = new SqliteDatabase(txFile);
      db.exec('PRAGMA journal_mode = WAL; CREATE TABLE t (id INTEGER PRIMARY KEY, a TEXT)');
      db.close();
    });

    test('exec runs several statements', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      await pool.exec("INSERT INTO t (a) VALUES ('x'); INSERT INTO t (a) VALUES ('y')");
      expect((await pool.all('SELECT a FROM t ORDER BY id')).map(r => r.a)).toEqual(['x', 'y']);
    });

    test('a transaction commits what fn did, and gives what fn resolves to', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      const id = await pool.transaction(async (t) => {
        const r = await t.run('INSERT INTO t (a) VALUES (?)', ['one']);
        await t.run('INSERT INTO t (a) VALUES (?)', ['two']);
        return r.lastID;
      });
      expect(id).toBe(1);
      expect((await pool.all('SELECT a FROM t ORDER BY id')).map(r => r.a)).toEqual(['one', 'two']);
    });

    test('one that throws is rolled back, and its error thrown on', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      await expect(pool.transaction(async (t) => {
        await t.run('INSERT INTO t (a) VALUES (?)', ['lost']);
        throw new Error('stop');
      })).rejects.toThrow('stop');
      expect(await pool.all('SELECT a FROM t')).toEqual([]);
      // and the connection is free again
      await pool.transaction(async (t) => t.run('INSERT INTO t (a) VALUES (?)', ['after']));
      expect((await pool.get('SELECT COUNT(*) AS n FROM t')).n).toBe(1);
    });

    test('it holds its connection across awaits: a pool of one does the rest after it; a bigger one meanwhile', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      const order = [];
      const tx = pool.transaction(async (t) => {
        await t.run('INSERT INTO t (a) VALUES (?)', ['in']);
        await sleep(100); // other work (writing a file, say) in the middle of the transaction
        order.push('commit');
        await t.run('INSERT INTO t (a) VALUES (?)', ['in too']);
      });
      await sleep(20);
      const read = pool.all('SELECT a FROM t').then(rows => { order.push('read'); return rows; });
      await tx;
      expect((await read).length).toBe(2); // it ran after the commit, and saw it
      expect(order).toEqual(['commit', 'read']);
      await pool.close();

      pool = await SqliteWorkerPool.open(txFile, { size: 2, readOnly: false });
      let readDuring;
      const tx2 = pool.transaction(async (t) => {
        await t.run('INSERT INTO t (a) VALUES (?)', ['three']);
        await sleep(100);
      });
      await sleep(20);
      readDuring = await pool.all('SELECT a FROM t'); // on the other worker: doesn't wait, doesn't see the uncommitted row
      await tx2;
      expect(readDuring.length).toBe(2);
      expect((await pool.all('SELECT a FROM t')).length).toBe(3);
    });

    test('two transactions on a pool of one take turns', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      const write = (a) => pool.transaction(async (t) => {
        await t.run('INSERT INTO t (a) VALUES (?)', [a + '1']);
        await sleep(30);
        await t.run('INSERT INTO t (a) VALUES (?)', [a + '2']);
      });
      await Promise.all([write('a'), write('b')]);
      expect((await pool.all('SELECT a FROM t ORDER BY id')).map(r => r.a)).toEqual(['a1', 'a2', 'b1', 'b2']);
    });

    test('t is the transaction\'s: after it has ended, using it is an error', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      let kept;
      await pool.transaction(async (t) => { kept = t; });
      await expect(kept.run('INSERT INTO t (a) VALUES (?)', ['late'])).rejects.toThrow(/transaction has ended/);
      expect(await pool.all('SELECT a FROM t')).toEqual([]);
    });

    test('a worker that dies during a transaction: nothing is committed, and the pool carries on', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      const tx = pool.transaction(async (t) => {
        await t.run('INSERT INTO t (a) VALUES (?)', ['doomed']);
        await pool.slots[0].worker.terminate();
        await t.run('INSERT INTO t (a) VALUES (?)', ['never']);
      });
      await expect(tx).rejects.toThrow(/stopped/);
      expect(await pool.all('SELECT a FROM t')).toEqual([]);
      await pool.transaction(async (t) => t.run('INSERT INTO t (a) VALUES (?)', ['after']));
      expect((await pool.all('SELECT a FROM t')).map(r => r.a)).toEqual(['after']);
    });

    test('close lets an in-flight transaction finish and commit across awaits', async () => {
      pool = await SqliteWorkerPool.open(txFile, { size: 1, readOnly: false });
      const tx = pool.transaction(async (t) => {
        await t.run('INSERT INTO t (a) VALUES (?)', ['before-close']);
        await sleep(60);
        await t.run('INSERT INTO t (a) VALUES (?)', ['after-close']);
      });
      await sleep(20);
      expect(pool.pending).toBeGreaterThan(0);
      const closing = pool.close();
      await tx;
      await closing;
      pool = null;
      const check = new SqliteDatabase(txFile, { readOnly: true });
      try {
        expect(check.all('SELECT a FROM t ORDER BY id').map(r => r.a)).toEqual(['before-close', 'after-close']);
      } finally {
        check.close();
      }
    });
  });

  describe('iterate: a big result in chunks', () => {
    test('every row, in order, in chunks of at most the size asked for', async () => {
      pool = await SqliteWorkerPool.open(file, { size: 1 });
      const sizes = [];
      const ids = [];
      for await (const rows of pool.iterate('SELECT id, a, b FROM t WHERE id > ? ORDER BY id', [10], { chunk: 30 })) {
        sizes.push(rows.length);
        for (const r of rows) ids.push(r.id);
      }
      expect(sizes).toEqual([30, 30, 30]);
      expect(ids).toEqual(Array.from({ length: 90 }, (_, i) => i + 11));
      // ordinary rows, and the worker is free again
      expect((await pool.get('SELECT COUNT(*) AS n FROM t')).n).toBe(100);
    });

    test('an empty result is no chunks', async () => {
      pool = await SqliteWorkerPool.open(file, { size: 1 });
      const chunks = [];
      for await (const rows of pool.iterate('SELECT id FROM t WHERE id > 1000')) chunks.push(rows);
      expect(chunks).toEqual([]);
    });

    test('each chunk is sent when asked for: the worker waits while the loop works', async () => {
      pool = await SqliteWorkerPool.open(file, { size: 1 });
      const posted = [];
      const worker = pool.slots[0].worker;
      const post = worker.postMessage.bind(worker);
      worker.postMessage = (m, t) => { posted.push(m.method); return post(m, t); };
      let chunks = 0;
      for await (const rows of pool.iterate('SELECT id FROM t ORDER BY id', [], { chunk: 25 })) {
        chunks++;
        // asked for once per chunk taken: never ahead of the loop
        expect(posted.filter(m => m === 'next').length).toBe(chunks - 1);
        expect(rows.length).toBe(25);
      }
      expect(chunks).toBe(4);
    });

    test('stopping early ends the iteration, and frees the worker', async () => {
      pool = await SqliteWorkerPool.open(file, { size: 1 });
      let seen = 0;
      for await (const rows of pool.iterate('SELECT id FROM t ORDER BY id', [], { chunk: 10 })) {
        seen += rows.length;
        if (seen >= 20) break;
      }
      expect(seen).toBe(20);
      expect(pool.pending).toBe(0);
      expect((await pool.get('SELECT a FROM t WHERE id = 7')).a).toBe('row7');
    });

    test('a throw in the loop ends the iteration too', async () => {
      pool = await SqliteWorkerPool.open(file, { size: 1 });
      await expect((async () => {
        for await (const rows of pool.iterate('SELECT id FROM t', [], { chunk: 10 })) {
          if (rows.length) throw new Error('stop');
        }
      })()).rejects.toThrow('stop');
      expect((await pool.all('SELECT id FROM t WHERE id < 3')).length).toBe(2);
    });

    test('an error in the SQL is thrown from the loop', async () => {
      pool = await SqliteWorkerPool.open(file, { size: 1 });
      await expect((async () => {
        for await (const rows of pool.iterate('SELECT missing_column FROM t')) void rows;
      })()).rejects.toThrow(/no such column/);
      expect((await pool.get('SELECT a FROM t WHERE id = 1')).a).toBe('row1');
    });

    test('a worker that dies between chunks fails the iteration, and is replaced', async () => {
      pool = await SqliteWorkerPool.open(file, { size: 1 });
      await expect((async () => {
        for await (const rows of pool.iterate('SELECT id FROM t', [], { chunk: 10 })) {
          void rows;
          await pool.slots[0].worker.terminate();
        }
      })()).rejects.toThrow(/stopped during the iteration/);
      expect((await pool.get('SELECT a FROM t WHERE id = 2')).a).toBe('row2');
    });
  });

  test('runMany: one statement for many rows, in one message, with the ids it made', async () => {
    const f = path.join(dir, 'many.db');
    const db = new SqliteDatabase(f);
    db.exec('CREATE TABLE m (id INTEGER PRIMARY KEY, v TEXT, flag INTEGER)');
    db.close();
    pool = await SqliteWorkerPool.open(f, { size: 1, readOnly: false });
    const r = await pool.transaction(async (t) => t.runMany('INSERT INTO m (v, flag) VALUES (?, ?)', [['a', true], ['b', undefined], ['c', false]]));
    expect(r).toEqual({ lastIDs: [1, 2, 3], changes: 3 });
    expect(await pool.all('SELECT v, flag FROM m ORDER BY id')).toEqual([{ v: 'a', flag: 1 }, { v: 'b', flag: null }, { v: 'c', flag: 0 }]);
    expect(await pool.runMany('DELETE FROM m WHERE v = ?', [['a'], ['c']])).toEqual({ lastIDs: [3, 3], changes: 2 });
  });

  test('a big result taken whole, or one slow to reach the main thread, is logged with its SQL', async () => {
    const logger = require('../../../library/server/logger').getInstance();
    const warnings = [];
    const spy = jest.spyOn(logger, '_log').mockImplementation((level, m) => { if (level === 'warn') warnings.push(String(m)); });
    // (the first of each for a while is logged in full: as if there had been none before)
    bigResults.until = 0;
    lateResults.until = 0;
    try {
      const f = path.join(dir, 'big.db');
      const db = new SqliteDatabase(f);
      db.exec('CREATE TABLE big (id INTEGER PRIMARY KEY)');
      db.exec('WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20000) INSERT INTO big SELECT i FROM n');
      db.close();
      pool = await SqliteWorkerPool.open(f, { size: 1 });
      expect((await pool.all('SELECT id FROM big')).length).toBe(20000);
      expect(warnings.some(w => /20000 rows came back in one message \(use iterate\(\)\): SELECT id FROM big/.test(w))).toBe(true);
      // the same rows by iterate: nothing to say
      warnings.length = 0;
      let n = 0;
      for await (const rows of pool.iterate('SELECT id FROM big')) n += rows.length;
      expect(n).toBe(20000);
      expect(warnings).toEqual([]);
      // a result the main thread was too busy to take for a while
      const busy = pool.get('SELECT COUNT(*) AS n FROM big');
      const until = Date.now() + 400;
      while (Date.now() < until) { /* holding the main thread */ }
      expect((await busy).n).toBe(20000);
      expect(warnings.some(w => /took \d+ ms to reach the main thread \(get\): SELECT COUNT/.test(w))).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  test('while the server starts, large and late results are not logged (setResultLogging)', async () => {
    const logger = require('../../../library/server/logger').getInstance();
    const warnings = [];
    const spy = jest.spyOn(logger, '_log').mockImplementation((level, m) => { if (level === 'warn') warnings.push(String(m)); });
    bigResults.until = 0;
    lateResults.until = 0;
    setResultLogging(false);
    try {
      const f = path.join(dir, 'big-quiet.db');
      const db = new SqliteDatabase(f);
      db.exec('CREATE TABLE big (id INTEGER PRIMARY KEY)');
      db.exec('WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20000) INSERT INTO big SELECT i FROM n');
      db.close();
      pool = await SqliteWorkerPool.open(f, { size: 1 });
      expect((await pool.all('SELECT id FROM big')).length).toBe(20000);
      const busy = pool.get('SELECT COUNT(*) AS n FROM big');
      const until = Date.now() + 400;
      while (Date.now() < until) { /* holding the main thread, as loading does */ }
      expect((await busy).n).toBe(20000);
      expect(warnings).toEqual([]);
      // listening: logged again
      setResultLogging(true);
      expect((await pool.all('SELECT id FROM big')).length).toBe(20000);
      expect(warnings.some(w => /20000 rows came back in one message/.test(w))).toBe(true);
    } finally {
      setResultLogging(true);
      spy.mockRestore();
    }
  });

  test('a warning that comes many at once (results late while the main thread was held): the first in full, then one line for the rest', () => {
    let now = 1000;
    const logged = [];
    const timers = [];
    const w = new SummarisedWarning((n, ms, s) => `and ${n} more, the longest ${ms} ms, in ${s} s`, {
      log: () => ({ warn: (m) => logged.push(m) }), windowMs: 10000, now: () => now, schedule: (fn, ms) => timers.push({ fn, at: now + ms }) });
    const fire = () => {
      for (const t of timers.splice(0).filter(x => x.at <= now)) t.fn();
    };
    // a stall: 300 late results as the main thread frees up
    w.warn('late 1 (SELECT a)', 31000);
    for (let i = 2; i <= 300; i++) w.warn(`late ${i}`, 31000 - i);
    expect(logged).toEqual(['late 1 (SELECT a)']);
    now += 10000;
    fire();
    expect(logged).toEqual(['late 1 (SELECT a)', 'and 299 more, the longest 30998 ms, in 10 s']);
    // later, one on its own: in full, and nothing to summarise after it
    now += 60000;
    w.warn('late again (SELECT b)', 400);
    now += 10000;
    fire();
    expect(logged.slice(2)).toEqual(['late again (SELECT b)']);
  });

  test('a database that cannot be opened fails open()', async () => {
    await expect(SqliteWorkerPool.open(path.join(dir, 'missing', 'nothing.db'))).rejects.toThrow(/unable to open/i);
  });
});
