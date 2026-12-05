/**
 * Closing a sqlite-backed provider while a query is in flight
 *
 * A request's providers are closed when the client disconnects, which can be
 * while one of them is half way through a lookup. UNII's locate()
 * runs a second query from the first one's callback. close() used to set the
 * connection to null, so that callback threw - outside any promise - and the
 * uncaught exception took the process down. Now the queries already under way
 * finish, and one asked for after the connection has closed fails as an error.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { SqliteDatabase, SqliteWorkerPool } = require('../../library/sql/node-sqlite');
const { UniiServices } = require('../../tx/cs/cs-unii');
const { LoincServices } = require('../../tx/cs/cs-loinc');
const { NdcServices } = require('../../tx/cs/cs-ndc');
const { CPTServices } = require('../../tx/cs/cs-cpt');
const { OMOPServices } = require('../../tx/cs/cs-omop');
const { ICD11Services } = require('../../tx/cs/cs-icd11');
const { OperationContext } = require('../../tx/operation-context');
const { Languages } = require('../../library/i18n/languages');

describe('sqlite provider close() with a query in flight', () => {
  let dir;
  let dbPath;
  const uncaught = [];
  const onUncaught = (e) => uncaught.push(e);

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sqlite-close-'));
    dbPath = path.join(dir, 'unii.db');
    const db = new SqliteDatabase(dbPath);
    try {
      db.exec(`
        CREATE TABLE Unii (UniiKey INTEGER PRIMARY KEY, Code TEXT, Display TEXT);
        CREATE TABLE UniiDesc (UniiKey INTEGER, Display TEXT);
        INSERT INTO Unii VALUES (1, 'G9ZF61LE7G', 'TEST SUBSTANCE');
        INSERT INTO UniiDesc VALUES (1, 'Another name');
      `);
    } finally {
      db.close();
    }
    process.prependListener('uncaughtException', onUncaught);
  });

  afterAll(() => {
    process.removeListener('uncaughtException', onUncaught);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function provider() {
    return new UniiServices(new OperationContext(new Languages(null)), [], new SqliteDatabase(dbPath, { readOnly: true }), '1');
  }

  test('a lookup under way when close() is called on a shared pool completes, and no error is uncaught', async () => {
    const pool = await SqliteWorkerPool.open(dbPath, { size: 1, readOnly: true });
    try {
      const csp = new UniiServices(new OperationContext(new Languages(null)), [], pool, '1', false);
      const located = csp.locate('G9ZF61LE7G');
      csp.close();
      csp.close(); // closing twice is harmless
      const result = await located;
      expect(result.context.display).toBe('TEST SUBSTANCE');
      expect(result.context.others).toEqual(['Another name']);
      await new Promise((resolve) => setImmediate(resolve));
      expect(uncaught).toEqual([]);
    } finally {
      await pool.close();
    }
  });

  test('a lookup under way when an owned connection is closed rejects cleanly, with no uncaught exception', async () => {
    const csp = provider();
    const located = csp.locate('G9ZF61LE7G');
    csp.close();
    csp.close(); // closing twice is harmless
    await expect(located).rejects.toThrow(/not open/i);
    await new Promise((resolve) => setImmediate(resolve));
    expect(uncaught).toEqual([]);
  });

  test('a lookup asked for after the connection has closed fails as an error', async () => {
    const csp = provider();
    csp.close();
    await expect(csp.locate('G9ZF61LE7G')).rejects.toThrow(/not open/i);
    expect(uncaught).toEqual([]);

    const pool = await SqliteWorkerPool.open(dbPath, { size: 1, readOnly: true });
    const pooled = new UniiServices(new OperationContext(new Languages(null)), [], pool, '1', true);
    pooled.close();
    await pool.close();
    await expect(pooled.locate('G9ZF61LE7G')).rejects.toThrow(/database is closed/i);
    expect(uncaught).toEqual([]);
  });
});

describe.each(Object.entries({ LoincServices, UniiServices, NdcServices, CPTServices, OMOPServices, ICD11Services }))(
  '%s close()', (name, Services) => {
    test('closes the connection once, and keeps the handle', () => {
      const db = { close: jest.fn() };
      const csp = Object.create(Services.prototype);
      csp.db = db;
      csp.close();
      csp.close();
      expect(db.close).toHaveBeenCalledTimes(1);
      expect(csp.db).toBe(db);
    });
  });

