'use strict';

const path = require('path');
const fs = require('fs');

const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedFileReader } = require('../../tx/sct/structures');
const { OperationContext } = require('../../tx/operation-context');
const { Issue } = require('../../tx/library/operation-outcome');
const { LanguageDefinitions, Languages } = require('../../library/i18n/languages');
const { I18nSupport } = require('../../library/i18n/i18nsupport');
const folders = require('../../library/server/folder-setup');

const testCachePath = folders.ensureFilePath('snomed-testing.cache');
const committedCachePath = path.resolve(__dirname, '../../tx/data/snomed-testing.cache');
const cacheFile = fs.existsSync(testCachePath) && SnomedFileReader.isCurrent(testCachePath)
  ? testCachePath
  : (fs.existsSync(committedCachePath) ? committedCachePath : null);

(cacheFile ? describe : describe.skip)('ISS-14: SNOMED concept in <language-refset> rejects non-concept refsets cleanly', () => {
  const US_ENGLISH = '900000000000509007';
  const GB_ENGLISH = '900000000000508004';
  let factory;
  let provider;

  beforeAll(async () => {
    const langDefs = await LanguageDefinitions.fromFiles(path.resolve(__dirname, '../../tx/data'));
    const i18n = new I18nSupport(path.resolve(__dirname, '../../translations'), langDefs);
    await i18n.load();
    factory = new SnomedServicesFactory(i18n, cacheFile);
    await factory.load();
    const opContext = new OperationContext(Languages.fromAcceptLanguage('en', langDefs, false), i18n);
    provider = await factory.build(opContext, []);
  }, 60000);

  test('filter() throws HTTP 400 Issue on language refsets instead of returning bogus description offsets', async () => {
    for (const value of [US_ENGLISH, GB_ENGLISH, `64572001,${US_ENGLISH}`]) {
      const prep = await provider.getPrepContext(true);
      let caught = null;
      try {
        await provider.filter(prep, true, 'concept', 'in', value);
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(Issue);
      expect(caught.statusCode).toBe(400);
      expect(caught.cause).toBe('invalid');
      expect(caught.issueCode).toBe('vs-invalid');
      expect(caught.msgId).toBe('SNOMED_REFSET_NOT_CONCEPTS');
      expect(caught.isHandleAsOO()).toBe(true);
      expect(caught.message).toContain('descriptions, not concepts');
    }
  });

  test('doesFilter() returns false for language refsets and true for concept refsets and plain concepts', async () => {
    expect(await provider.doesFilter('concept', 'in', US_ENGLISH)).toBe(false);
    expect(await provider.doesFilter('concept', 'in', GB_ENGLISH)).toBe(false);
    expect(await provider.doesFilter('concept', 'in', `64572001,${US_ENGLISH}`)).toBe(false);
    expect(await provider.doesFilter('concept', 'in', '64572001')).toBe(true);
    expect(await provider.doesFilter('concept', 'in', '900000000000526001')).toBe(true);
  });

  test('concept in <concept-refset> and plain concepts still resolve valid concept codes', async () => {
    const prep = await provider.getPrepContext(true);
    await provider.filter(prep, true, 'concept', 'in', '900000000000526001');
    const [set] = await provider.executeFilters(prep);
    const size = await provider.filterSize(prep, set);
    expect(size).toBeGreaterThan(0);
    while (await provider.filterMore(prep, set)) {
      const c = await provider.filterConcept(prep, set);
      const code = await provider.code(c);
      expect(provider.sct.conceptExists(code)).toBe(true);
    }
  });
});
