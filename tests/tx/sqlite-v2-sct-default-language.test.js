'use strict';

// The SNOMED CT edition's default language (#397, 1.0.4): the language a text or display regex
// filter searches when the request names none. The importer records the edition's language in
// cs_config, and the engine chooses the search language from it. Here: the test edition imported
// as a Dutch edition (--language nl-NL), and as an English one.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { rf2DefaultLanguage } = require('../../tx/importers/import-sct-v2.module');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { SearchFilterText } = require('../../tx/library/designations');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');
const { mergeSnapshot } = require('../helpers/sqlite-v2-test-helpers');

const SRC = path.resolve(__dirname, '../../tx/data/snomed');
let dir, op, langDefs, fromRf2, engineEn;

const config = (file) => {
  const db = new Database(file, { readonly: true });
  try { return db.prepare('SELECT default_language FROM code_system WHERE served = 1').pluck().get(); } finally { db.close(); }
};

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-sct-deflang-'));
  langDefs = await TestUtilities.loadLanguageDefinitions();
  op = new OperationContext('en', await TestUtilities.loadTranslations(langDefs));
  const snap = path.join(dir, 'Snapshot');
  mergeSnapshot(SRC, snap);
  await importSnomedV2({ source: snap, dest: path.join(dir, 'nl-rf2.db'), edition: '31000003106', version: '20250909', language: 'nl-NL', overwrite: true, normalForms: false, log: () => {} });
  await importSnomedV2({ source: snap, dest: path.join(dir, 'en-rf2.db'), edition: '31000003106', version: '20250909', language: 'en-US', overwrite: true, normalForms: false, log: () => {} });
  fromRf2 = await loadSqliteV2Factory(op.i18n, path.join(dir, 'nl-rf2.db'));
  engineEn = await loadSqliteV2Factory(op.i18n, path.join(dir, 'en-rf2.db'));
}, 180000);

afterAll(async () => {
  for (const f of [fromRf2, engineEn]) if (f) f.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

const langs = (header) => (header ? Languages.fromAcceptLanguage(header, langDefs, false) : null);

/** the codes a provider's text filter (or display regex) selects, in its order */
async function select(factory, how, header = null) {
  const p = await factory.build(op, []);
  const prep = await p.getPrepContext(true, langs(header));
  if (how.text != null) await p.searchFilter(prep, new SearchFilterText(how.text), true);
  else await p.filter(prep, true, 'display', 'regex', how.regex);
  const sets = await p.executeFilters(prep);
  const out = [];
  while (await p.filterMore(prep, sets[0])) out.push(await p.code(await p.filterConcept(prep, sets[0])));
  return out;
}

describe('SNOMED CT default language', () => {
  test('the importer records the edition\'s language', async () => {
    expect(config(path.join(dir, 'nl-rf2.db'))).toBe('nl');
    // English: as before
    expect(config(path.join(dir, 'en-rf2.db'))).toBe('en-US');
  });

  test('the RF2 importer: --language, else the edition\'s language, if the edition has descriptions in it', () => {
    expect(rf2DefaultLanguage({ edition: '11000146104' }, new Set(['en', 'nl']))).toBe('nl');
    expect(rf2DefaultLanguage({ edition: '11000146104' }, new Set(['en']))).toBe(null);
    expect(rf2DefaultLanguage({ edition: '449081005' }, new Set(['en', 'es']))).toBe('es');
    expect(rf2DefaultLanguage({ edition: '900000000000207008' }, new Set(['en']))).toBe(null);
    expect(rf2DefaultLanguage({ edition: '31000003106', language: 'nl-NL' }, new Set(['en', 'nl']))).toBe('nl');
    expect(rf2DefaultLanguage({ edition: '51000202101' }, new Set(['en', 'no']))).toBe('no');
    expect(rf2DefaultLanguage({ edition: '31000003106' }, new Set(['en', 'nl']))).toBe(null);
  });

  test('a text filter with no request language searches the edition\'s language', async () => {
    expect(await select(fromRf2, { text: 'hematoom' })).toContain('35566002');
    expect(await select(fromRf2, { text: 'hematoma' })).toEqual([]);
    // the English edition, as before
    expect(await select(engineEn, { text: 'hematoom' })).toEqual([]);
  });

  test('a display regex with no request language matches the edition\'s language', async () => {
    expect((await select(fromRf2, { regex: '.*hematoom.*' })).length).toBeGreaterThan(0);
  });

  test('a request in Norwegian finds descriptions under either "no" or "nb"/"nn" (languageBytesFor)', async () => {
    const p = await fromRf2.build(op, []);
    const store = p.store;
    const saved = store._textLangs;
    try {
      store._textLangs = new Set(['en', 'no']);
      expect(p._fileSearchLanguage(['nb'])).toBe('no');
      expect(p._fileSearchLanguage(['nn-NO'])).toBe('no');
      store._textLangs = new Set(['en', 'nb']);
      expect(p._fileSearchLanguage(['no'])).toBe('nb');
      expect(p._fileSearchLanguage(['de', 'nb'])).toBe('nb');
      // none named: the default (nl), if the edition has it, else its language with the lowest byte
      expect(p._fileSearchLanguage([])).toBe('en');
      store._textLangs = new Set(['nb', 'fr']);
      expect(p._fileSearchLanguage([])).toBe('fr');
      store._textLangs = new Set(['nl', 'en']);
      expect(p._fileSearchLanguage([])).toBe('nl');
    } finally {
      store._textLangs = saved;
    }
  });
});
