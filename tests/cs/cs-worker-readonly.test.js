/**
 * In a tx-worker (cluster.md) the databases are the master's: the worker opens them read-only
 * ({readOnly: true}, set from the role by tx.js and the library). The NDC, UNII, CPT and OMOP
 * databases need no setup; a worker opens them read-only, writes nothing, and its connection
 * rejects writes.
 */
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { NdcServicesFactory } = require('../../tx/cs/cs-ndc');
const { NdcDataMigrator } = require('../../tx/importers/import-ndc.module');
const { UniiServicesFactory } = require('../../tx/cs/cs-unii');
const { UniiDataMigrator } = require('../../tx/importers/import-unii.module');
const { CPTServicesFactory } = require('../../tx/cs/cs-cpt');
const { OMOPServicesFactory } = require('../../tx/cs/cs-omop');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');

const NDC_SOURCE = path.resolve(__dirname, '../../tx/data/ndc');
const UNII_SOURCE = path.resolve(__dirname, '../data/unii-source-testing.txt');
const CPT_SOURCE = path.resolve(__dirname, '../../tx/data/cpt-fragment.db');
const OMOP_SOURCE = path.resolve(__dirname, '../../tx/data/omop-fragment.db');

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function tryWrite(db) {
  try {
    await db.all('CREATE TABLE write_test (x)', []);
    return null;
  } catch (err) {
    return err;
  }
}
function expectReadOnlyError(err) {
  expect(err).toBeTruthy();
  expect(err.errcode === 8 || /readonly/i.test(err.message)).toBe(true);
}

describe('NDC, UNII, CPT and OMOP databases in a tx-worker', () => {
  let fixtures; // NDC and UNII imported from the sources their own tests use; CPT and OMOP as shipped
  let dir;
  let opContext;

  beforeAll(async () => {
    opContext = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    fixtures = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-readonly-fixtures-'));
    await new NdcDataMigrator().migrate(NDC_SOURCE, path.join(fixtures, 'ndc.db'), 'NDC-TEST', { verbose: false });
    await new UniiDataMigrator().migrate(UNII_SOURCE, path.join(fixtures, 'unii.db'), '20250702', false);
    fs.copyFileSync(CPT_SOURCE, path.join(fixtures, 'cpt.db'));
    fs.copyFileSync(OMOP_SOURCE, path.join(fixtures, 'omop.db'));
  }, 60000);
  afterAll(() => {
    fs.rmSync(fixtures, { recursive: true, force: true });
  });
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-readonly-'));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test.each([
    ['NDC', 'ndc.db', NdcServicesFactory],
    ['UNII', 'unii.db', UniiServicesFactory],
    ['CPT', 'cpt.db', CPTServicesFactory],
    ['OMOP', 'omop.db', OMOPServicesFactory]
  ])('%s: the worker writes nothing and its connection rejects writes', async (name, file, Factory) => {
    const dbPath = path.join(dir, file);
    fs.copyFileSync(path.join(fixtures, file), dbPath);
    const before = sha(dbPath);
    const worker = new Factory(opContext.i18n, dbPath, { readOnly: true });
    await worker.load();
    expect(worker.version()).toBeTruthy();
    const provider = await worker.build(opContext, []);
    try {
      expectReadOnlyError(await tryWrite(provider.db));
    } finally {
      provider.close();
      if (worker.close) {
        await worker.close();
      }
    }
    expect(sha(dbPath)).toBe(before);
  });
});
