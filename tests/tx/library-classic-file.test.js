// SNOMED CT, LOINC, RxNorm and OMOP are served from sqlite-v2 files only, and snomed:, loinc:,
// rxnorm: and omop: are the same source types as the -v2 ones. A classic file left under one of them (a
// SNOMED CT .cache, a classic LOINC database) is refused at start-up with an error that says what
// it probably is and how to replace it - not "file is not a database" (review of #520).

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Library } = require('../../tx/library');
const Database = require('../../library/sql/better-sqlite3');

describe('a classic terminology file where a sqlite-v2 one is expected', () => {
  let tmp, library;

  beforeAll(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'library-classic-'));
    // a classic SNOMED CT .cache is not an SQLite database
    fs.writeFileSync(path.join(tmp, 'sct_classic.cache'), Buffer.from('not an sqlite database, at some length, so that it is read'.repeat(40)));
    // a classic LOINC database is one, but not a terminology file
    const db = new Database(path.join(tmp, 'loinc-classic.db'));
    db.exec('CREATE TABLE Codes (CodeKey INTEGER PRIMARY KEY, Code TEXT)');
    db.close();
    library = new Library(null, null, { info() {}, debug() {}, error() {}, warn() {} }, null);
    library.cacheFolder = tmp;
  });

  afterAll(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  test('SNOMED CT: names the classic format and tx-import snomed-v2', async () => {
    await expect(library.loadSqliteV2('snomed-v2', 'sct_classic.cache', false, 'cs'))
      .rejects.toThrow(/snomed-v2:sct_classic\.cache: .*is not a sqlite-v2 terminology file.*classic format.*tx-import snomed-v2/);
  });

  test('LOINC: names the classic format and tx-import loinc-v2', async () => {
    await expect(library.loadSqliteV2('loinc-v2', 'loinc-classic.db', false, 'cs'))
      .rejects.toThrow(/loinc-v2:loinc-classic\.db: .*is not a sqlite-v2 terminology file.*classic format.*tx-import loinc-v2/);
  });

  test('OMOP: the classic OMOP database under omop: names it and tx-import omop-v2', async () => {
    fs.copyFileSync(path.resolve(__dirname, '../../tx/data/omop-fragment.db'), path.join(tmp, 'omop-classic.db'));
    await expect(library.loadSqliteV2('omop-v2', 'omop-classic.db', false, 'cs'))
      .rejects.toThrow(/omop-v2:omop-classic\.db: .*is not a sqlite-v2 terminology file.*a classic OMOP database.*tx-import omop-v2/);
  });

  test('a source type with no classic format: the plain error', async () => {
    await expect(library.loadSqliteV2('sqlite-v2', 'loinc-classic.db', false, 'cs'))
      .rejects.toThrow(/is not a sqlite-v2 terminology file \(no meta format/);
    await expect(library.loadSqliteV2('sqlite-v2', 'loinc-classic.db', false, 'cs'))
      .rejects.not.toThrow(/classic format/);
  });
});
