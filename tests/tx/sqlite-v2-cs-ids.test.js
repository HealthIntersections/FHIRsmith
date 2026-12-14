'use strict';

// The CodeSystem id of each system the sqlite-v2 engine serves natively (read.js and search.js
// serve it as CodeSystem/x-<id>, as tx.fhir.org does: x-loinc2.82, x-RxNorm-03022026,
// x-SCT-900000000000207008-20260701), as the classic providers gave it. First over the test
// fixtures; then the engine's id() over a table of versions, each called on a factory that has
// only its version (and edition) set. The classic providers are gone: their answers were recorded
// before they were removed (RxNorm: tests/data/rxnorm-v1-answers.json; LOINC and SNOMED CT here).

const fs = require('fs');
const path = require('path');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { importLoincV2 } = require('../../tx/importers/import-loinc-v2.module');
const { importRxNormV2 } = require('../../tx/importers/import-rxnorm-v2.module');
const { rxnormV1 } = require('../helpers/rxnorm-v1-answers');
const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');

const LOINC = 'http://loinc.org';
const RXNORM = 'http://www.nlm.nih.gov/research/umls/rxnorm';
const SCT = 'http://snomed.info/sct';
const DATA = path.resolve(__dirname, '../../tx/data');
const LOINC_VERSION = '2.80-test';
const RXNORM_VERSION = '08242025';

let dir, op;
const loaded = {}; // system -> factory

// The id needs only the version, so RxNorm comes from the first rows of each fixture file: the
// whole fixture (43 MB) took 12 of this setup's 15 s alone, and over jest's hook limit when the
// tx suites run in parallel. The importer reads a trimmed copy (main's answers were recorded on the same one).
const RXNORM_ROWS = 2000;
function trimmedRxNorm(dest) {
  fs.mkdirSync(dest);
  for (const f of fs.readdirSync(path.join(DATA, 'rxnorm'))) {
    if (!f.endsWith('.RRF')) continue;
    const text = fs.readFileSync(path.join(DATA, 'rxnorm', f), 'utf8');
    let end = 0;
    for (let k = 0; k < RXNORM_ROWS && end >= 0; k++) end = text.indexOf('\n', end + 1);
    fs.writeFileSync(path.join(dest, f), end < 0 ? text : text.slice(0, end + 1));
  }
  return dest;
}

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-cs-ids-');
  op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
  const rxnorm = trimmedRxNorm(path.join(dir, 'rxnorm-src'));
  await importLoincV2({ source: path.join(DATA, 'loinc'), dest: path.join(dir, 'loinc.db'), version: LOINC_VERSION, overwrite: true, log: () => {} });
  await importRxNormV2({ source: rxnorm, dest: path.join(dir, 'rxnorm.db'), version: RXNORM_VERSION, overwrite: true, log: () => {} });
  const load = async (f) => { await f.load(); return f; };
  loaded[LOINC] = await load(new SqliteV2Factory(op.i18n, path.join(dir, 'loinc.db')));
  loaded[RXNORM] = await load(new SqliteV2Factory(op.i18n, path.join(dir, 'rxnorm.db')));
  loaded[SCT] = await load(new SnomedV2Factory(op.i18n, await importSnomedTestEdition(dir)));
}, 180000);

afterAll(() => {
  for (const f of Object.values(loaded)) { try { if (f.close) f.close(); else if (f.store) f.store.close(); } catch { /* closing only */ } }
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

describe('over the test fixtures', () => {
  const rx = rxnormV1('cs-ids', 'fixture'); // main's, recorded
  test.each([
    [LOINC, LOINC, LOINC_VERSION, 'loinc2.80-test'],
    [RXNORM, rx.system, rx.version, rx.id],
    [SCT, SCT, 'http://snomed.info/xsct/31000003106/version/20250909', 'xSCT-31000003106-20250909'] // the fixture is a test edition (snomed.info/xsct): see SnomedV2Factory.id()
  ])('%s', (system, wantSystem, version, id) => {
    const v2 = loaded[system];
    expect(v2.system()).toBe(wantSystem);
    expect(v2.version()).toBe(version);
    expect(v2.id()).toBe(id);
  });
});

describe('the engine\'s id(), over a table of versions', () => {
  const mainRxNorm = (v) => ({ id: () => rxnormV1('cs-ids', 'id ' + v) }); // main's, recorded
  // the engine's id is the stored CodeSystem resource's id, which the importers form (their
  // catalog-id functions), and the factory reads
  const { loincCatalogId } = require('../../tx/importers/import-loinc-v2.module');
  const { rxnormCatalogId } = require('../../tx/importers/import-rxnorm-v2.module');
  const { sctCatalogId, sctCatalogName } = require('../../tx/importers/sct-v2-common');
  const resource = (id, name) => JSON.stringify({ resourceType: 'CodeSystem', ...(id ? { id: 'x-' + id } : {}), ...(name ? { name } : {}) });
  const v2 = (cls, system, version, cs = {}) => Object.assign(Object.create(cls.prototype), { store: { system, version, cs } });

  test.each(['2.77', '2.78', '2.81', '2.82', '2.83', '2.80-test'])('LOINC %s', (v) => {
    expect(loincCatalogId(v)).toBe('loinc' + v);
    expect(v2(SqliteV2Factory, LOINC, v, { resource: resource(loincCatalogId(v)) }).id()).toBe('loinc' + v);
  });

  test.each(['03022026', '11042024', '01012026'])('RxNorm %s', (v) => {
    expect(rxnormCatalogId(v)).toBe(mainRxNorm(v).id());
    expect(v2(SqliteV2Factory, RXNORM, v, { name: 'RxNorm', resource: resource(rxnormCatalogId(v)) }).id()).toBe('RxNorm-' + v);
  });

  test.each([
    ['900000000000207008', 'http://snomed.info/sct/900000000000207008/version/20260701', 'SCT-900000000000207008-20260701', 'SCT Intl'], // International
    ['731000124108', 'http://snomed.info/sct/731000124108/version/20250901', 'SCT-731000124108-20250901', 'SCT US'], // US
    ['83821000000107', 'http://snomed.info/sct/83821000000107/version/20251001', 'SCT-83821000000107-20251001', 'SCT UK'], // UK
    ['11000172109', 'http://snomed.info/sct/11000172109/version/20251115', 'SCT-11000172109-20251115', 'SCT BE'], // Belgium
    ['900000000000207008', 'http://snomed.info/sct/900000000000207008', null, 'SCT Intl'], // no version: no id
    ['31000003106', 'http://snomed.info/xsct/31000003106/version/20250909', 'xSCT-31000003106-20250909', 'SCT Test Set'], // test edition
    ['11010000107', 'http://snomed.info/sct/11010000107/version/20261021', 'SCT-11010000107-20261021', 'SCT LOINC'], // LOINC extension
    ['123456789', 'http://snomed.info/sct/123456789/version/20261021', 'SCT-123456789-20261021', 'SCT Unknown Edition'], // not in the edition list
    ['900000000000207008', 'http://snomed.info/xsct/900000000000207008/version/20250814', 'xSCT-900000000000207008-20250814', 'SCT Test Set'],
    ['31000003106', 'http://snomed.info/xsct/31000003106', null, 'SCT Test Set'] // undated test edition: no id, as for sct
  ])('SNOMED CT %s %s', (edition, v, id, name) => {
    expect(sctCatalogId(v)).toBe(id);
    const engine = v2(SnomedV2Factory, SCT, v, { edition, resource: resource(sctCatalogId(v), sctCatalogName(v, edition)) });
    expect(engine.id()).toBe(id);
    // the placeholder's name too (search and read show it): 'SCT Unknown Edition' for an unlisted edition
    expect(engine.name()).toBe(name);
    // worked out at load, not read from the file: a file written with another name gets this one
    expect(v2(SnomedV2Factory, SCT, v, { edition, resource: resource(sctCatalogId(v), 'SCT Unknown Edition') }).name()).toBe(name);
  });

  test('two dated test editions have different ids', () => {
    const at = (v) => v2(SnomedV2Factory, SCT, v, { edition: '31000003106', resource: resource(sctCatalogId(v)) });
    const a = at('http://snomed.info/xsct/31000003106/version/20250909');
    const b = at('http://snomed.info/xsct/31000003106/version/20240909');
    expect(a.id()).toBe('xSCT-31000003106-20250909');
    expect(a.id()).not.toBe(b.id());
  });
});
