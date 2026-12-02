/**
 * What an RxNorm code system has located, it remembers.
 *
 * A page showing an RxNorm value set checks every code on it (Provider.resolveCodes), and
 * the same value sets are viewed again and again - many of their codes not current, each a
 * query into the archive as well. A loaded release doesn't change, so the factory keeps
 * what it found - the concept, or that the code isn't there - for every provider it builds.
 *
 * These build a small database with just the tables load() reads, so they run without the
 * RxNorm import the main cs-rxnorm suite depends on.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const sqlite3 = require('sqlite3');
const { RxNormServicesFactory, LocatedCache } = require('../../tx/cs/cs-rxnorm');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');

function exec(dbPath, sql) {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath);
    db.exec(sql, err => db.close(() => err ? reject(err) : resolve()));
  });
}

async function makeDb(dbPath) {
  await exec(dbPath, `
    CREATE TABLE RXNCONSO (RXCUI TEXT, RXAUI TEXT, SAB TEXT, TTY TEXT, CODE TEXT, STR TEXT, SUPPRESS TEXT);
    CREATE TABLE RXNREL (RXCUI1 TEXT, RXAUI1 TEXT, REL TEXT, RXCUI2 TEXT, RXAUI2 TEXT, RELA TEXT, SAB TEXT);
    CREATE TABLE RXNSTY (RXCUI TEXT, TUI TEXT);
    CREATE TABLE RXNSTEMS (stem TEXT, CUI TEXT);
    CREATE TABLE RXNVer (version TEXT);
    CREATE TABLE RXNATOMARCHIVE (RXAUI TEXT PRIMARY KEY, STR TEXT, RXCUI TEXT, SAB TEXT, TTY TEXT);
    INSERT INTO RXNVer VALUES ('TEST');
    INSERT INTO RXNCONSO VALUES ('1', 'A1', 'RXNORM', 'IN', '1', 'one', 'N');
    INSERT INTO RXNATOMARCHIVE VALUES ('A9', 'nine (archived)', '9', 'RXNORM', 'IN');
  `);
}

describe('RxNorm located codes', () => {
  let dir;
  let i18n;

  beforeAll(async () => {
    i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
  });

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rxnorm-located-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('a later provider gets what an earlier one found, without asking the database', async () => {
    const dbPath = path.join(dir, 'rx.db');
    await makeDb(dbPath);
    const factory = new RxNormServicesFactory(i18n, dbPath);
    await factory.load();

    const first = await factory.build(new OperationContext('en', i18n), []);
    try {
      expect((await first.locate('1')).context.display).toBe('one');
      expect((await first.locate('9')).context.archived).toBe(true);
      expect((await first.locate('12345')).context).toBeNull();
    } finally {
      first.close();
    }

    const second = await factory.build(new OperationContext('en', i18n), []);
    try {
      second.db.all = () => { throw new Error('the database was asked'); };
      const found = await second.locate('1');
      expect(found).toEqual({ context: expect.objectContaining({ code: '1', display: 'one' }), message: null });
      expect((await second.locate('9')).context.archived).toBe(true);
      const unknown = await second.locate('12345');
      expect(unknown.context).toBeNull();
      expect(unknown.message).toBeUndefined();
    } finally {
      second.close();
    }
  });
});

describe('LocatedCache', () => {
  test('keeps the most recently used codes, up to its size', () => {
    const cache = new LocatedCache(2);
    cache.set('a', { code: 'a' });
    cache.set('b', null);
    expect(cache.get('a')).toEqual({ code: 'a' }); // a is now the most recent
    cache.set('c', { code: 'c' });
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toEqual({ code: 'a' });
    expect(cache.get('c')).toEqual({ code: 'c' });
  });

  test('a code that is not there is remembered as null, not unknown', () => {
    const cache = new LocatedCache(10);
    cache.set('x', null);
    expect(cache.get('x')).toBeNull();
    expect(cache.get('y')).toBeUndefined();
  });
});
