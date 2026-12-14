'use strict';

// SNOMED CT English dialects on the engine: the designations (and so the displays) it reports,
// for the test edition read as four kinds of edition:
//  - the International edition (display reference set: US English) - en and en-US get the US
//    preferred term, en-GB the GB one
//  - a UK edition (display reference set: GB English) - en and en-GB get the GB term, en-US the US one
//  - a national edition with no entry of its own (display reference sets: US then GB English)
//  - an Australian edition (Australian, GB, then US English; the test data has no Australian
//    reference set, so GB then US English)
// Each edition is built from the RF2 files.
// 262797004 has the GB synonym "Subcapsular liver haematoma" stored before the US "Subcapsular
// liver hematoma"; 35566002 has "Hematoma" (US) before "Haematoma" (GB); 64572001 "Disease" is
// preferred in both.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { Designations } = require('../../tx/library/designations');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');
const { walk, mergeSnapshot } = require('../helpers/sqlite-v2-test-helpers');

const SRC = path.resolve(__dirname, '../../tx/data/snomed');
const EDITIONS = { intl: '31000003106', uk: '83821000000107', national: '11000146104', au: '32506021000036107' };
let dir, op, langDefs;
const engine = {};

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-sct-dialects-'));
  langDefs = await TestUtilities.loadLanguageDefinitions();
  op = new OperationContext('en', await TestUtilities.loadTranslations(langDefs));
  const snap = path.join(dir, 'Snapshot');
  mergeSnapshot(SRC, snap);
  for (const [name, edition] of Object.entries(EDITIONS)) {
    await importSnomedV2({ source: snap, dest: path.join(dir, name + '.db'), edition, version: '20250909', overwrite: true, normalForms: false, log: () => {} });
    engine[name] = await loadSqliteV2Factory(op.i18n, path.join(dir, name + '.db'));
  }
}, 240000);

afterAll(async () => {
  for (const f of Object.values(engine)) if (f) f.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

async function designations(factory, code, significantOnly) {
  const p = await factory.build(op, []);
  const { context } = await p.locate(code);
  const list = new Designations(langDefs);
  await p.designations(context, list, significantOnly);
  list.source = p;
  return list;
}
const rows = (list) => list.designations.map((d) => `${d.language.code}|${d.use ? d.use.code : ''}|${d.status || ''}|${d.value}`);
async function display(factory, code, lang, significantOnly) {
  const list = await designations(factory, code, significantOnly);
  const pd = list.preferredDesignation(lang ? Languages.fromAcceptLanguage(lang, langDefs, false) : null);
  return pd ? pd.value : null;
}

describe('SNOMED CT English dialects (engine)', () => {
  test('the four files are the editions meant: their display reference sets', () => {
    const codes = (f) => f.displayRefsetIds().map((id) => f.store.conceptRows([id]).get(id).code);
    expect(codes(engine.intl)).toEqual(['900000000000509007']);
    expect(codes(engine.uk)).toEqual(['900000000000508004']);
    expect(codes(engine.national)).toEqual(['900000000000509007', '900000000000508004']);
    expect(codes(engine.au)).toEqual(['900000000000508004', '900000000000509007']);
    expect(engine.intl.store.db.prepare('SELECT count(*) FROM item WHERE rank IS NOT NULL').pluck().get()).toBeGreaterThan(0); // item.rank: acceptability is read only where needed
  });

  for (const significantOnly of [true, false]) {
    const op2 = significantOnly ? '$expand' : '$lookup';

    test(op2 + ' designations: International edition - US term for en and en-US, GB term for en-GB', async () => {
      for (const lang of [null, 'en', 'en-US']) {
        expect(await display(engine.intl, '262797004', lang, significantOnly)).toBe('Subcapsular liver hematoma');
        expect(await display(engine.intl, '35566002', lang, significantOnly)).toBe('Hematoma');
        expect(await display(engine.intl, '64572001', lang, significantOnly)).toBe('Disease');
      }
      expect(await display(engine.intl, '262797004', 'en-GB', significantOnly)).toBe('Subcapsular liver haematoma');
      expect(await display(engine.intl, '35566002', 'en-GB', significantOnly)).toBe('Haematoma');
      expect(await display(engine.intl, '64572001', 'en-GB', significantOnly)).toBe('Disease');
      expect(await display(engine.intl, '262797004', 'nl', significantOnly)).toBe('subcapsulair leverhematoom');
    });

    test(op2 + ' designations: UK edition - GB term for en and en-GB, US term for en-US', async () => {
      for (const lang of [null, 'en', 'en-GB']) {
        expect(await display(engine.uk, '262797004', lang, significantOnly)).toBe('Subcapsular liver haematoma');
        expect(await display(engine.uk, '35566002', lang, significantOnly)).toBe('Haematoma');
      }
      expect(await display(engine.uk, '262797004', 'en-US', significantOnly)).toBe('Subcapsular liver hematoma');
      expect(await display(engine.uk, '35566002', 'en-US', significantOnly)).toBe('Hematoma');
    });
  }

  test('$expand designations: the display, one FSN and one synonym per language, and the other dialect where it differs', async () => {
    expect(rows(await designations(engine.intl, '262797004', true))).toEqual([
      'en-US|preferredForLanguage|active|Subcapsular liver hematoma',
      'en|900000000000003001|active|Subcapsular liver hematoma (disorder)',
      'en|900000000000013009|active|Subcapsular liver hematoma',
      'nl|900000000000013009|active|subcapsulair leverhematoom',
      'en-GB|900000000000013009|active|Subcapsular liver haematoma'
    ]);
  });

  test('a page read for its displays only: a UK edition reads the designations when en-US is asked for', async () => {
    const ask = async (factory, header) => {
      const ctx = new OperationContext(Languages.fromAcceptLanguage(header, langDefs, false), op.i18n);
      const p = await factory.build(ctx, []);
      const handle = await p.prefetchCodes(['262797004'], true, { displayOnly: true });
      const { context } = await p.locate('262797004', handle);
      const list = new Designations(langDefs);
      await p.designations(context, list, true);
      list.source = p;
      return list.preferredDesignation(ctx.langs).value;
    };
    expect(await ask(engine.uk, 'en-US')).toBe('Subcapsular liver hematoma');
    expect(await ask(engine.uk, 'en')).toBe('Subcapsular liver haematoma');
    expect(await ask(engine.intl, 'en-US')).toBe('Subcapsular liver hematoma');
    expect(await ask(engine.intl, 'en')).toBe('Subcapsular liver hematoma');
  });

  test('an Australian edition with no Australian reference set displays GB English', async () => {
    expect(await display(engine.au, '262797004', null, true)).toBe('Subcapsular liver haematoma');
    expect(await display(engine.au, '262797004', 'en-US', true)).toBe('Subcapsular liver hematoma');
  });
});

// An Australian release as shipped: its own English reference set has the members, the GB and US
// reference set concepts are in the release with no members. That imports without --force (the
// empty refsets are fallbacks).
describe('display reference sets without members (Australian edition)', () => {
  const AU = '32570271000036106', GB = '900000000000508004', US = '900000000000509007';
  let au, sum = {};
  const lines = (f) => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean);
  const file = (snap, re) => walk(snap).find((f) => re.test(path.basename(f)));
  // the merged snapshot with an Australian English refset concept (is-a English language refset);
  // `langRows(refset)` -> the refset id a GB / US row is moved to (null: the row is dropped)
  function auSnapshot(name, langRows) {
    const snap = path.join(dir, name);
    mergeSnapshot(SRC, snap);
    fs.appendFileSync(file(snap, /^sct2_Concept_Snapshot_/), `${AU}\t20230731\t1\t31000003106\t900000000000074008\n`);
    fs.appendFileSync(file(snap, /^sct2_Description_Snapshot-en_/),
      `9000001000036110\t20230731\t1\t31000003106\t${AU}\ten\t900000000000003001\tAustralian English language reference set (foundation metadata concept)\t900000000000017005\n`);
    fs.appendFileSync(file(snap, /^sct2_Relationship_Snapshot_/),
      `9000001000036121\t20230731\t1\t31000003106\t${AU}\t900000000000507009\t0\t116680003\t900000000000011006\t900000000000451002\n`);
    const lang = file(snap, /^der2_cRefset_LanguageSnapshot-en_/);
    const [head, ...rows] = lines(lang);
    const out = [head];
    for (const r of rows) {
      const c = r.split('\t');
      if (c[4] !== GB && c[4] !== US) { out.push(r); continue; }
      const to = langRows(c[4]);
      if (to) { c[4] = to; out.push(c.join('\t')); }
    }
    fs.writeFileSync(lang, out.join('\n') + '\n');
    return snap;
  }
  const db = (name) => path.join(dir, name + '.db');

  beforeAll(async () => {
    // the GB rows become the Australian refset's; the US ones are dropped
    const shipped = auSnapshot('au-shipped', (r) => (r === GB ? AU : null));
    sum.rf2 = await importSnomedV2({ source: shipped, dest: db('au-shipped'), edition: EDITIONS.au, version: '20230731', overwrite: true, normalForms: false, log: () => {} });
    au = await loadSqliteV2Factory(op.i18n, db('au-shipped'));
  }, 120000);
  afterAll(() => { if (au) au.store.close(); });

  test('the shipped layout imports without --force; the empty fallbacks are warnings', async () => {
    const codes = au.displayRefsetIds().map((id) => au.store.conceptRows([id]).get(id).code);
    expect(codes).toEqual([AU, GB, US]);
    expect(sum.rf2.importer.displayRefsetWarnings.map((x) => x.split(' ')[3]).sort()).toEqual([GB, US].sort());
    expect(await display(au, '262797004', null, true)).toBe('Subcapsular liver haematoma');
    expect(await display(au, '35566002', null, true)).toBe('Haematoma');
  });
});
