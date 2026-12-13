'use strict';

const path = require('path');
const fs = require('fs');

const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedFileReader } = require('../../tx/sct/structures');
const { OperationContext } = require('../../tx/operation-context');
const { SearchFilterText } = require('../../tx/library/designations');
const { LanguageDefinitions, Languages } = require('../../library/i18n/languages');
const { I18nSupport } = require('../../library/i18n/i18nsupport');
const folders = require('../../library/server/folder-setup');

const testCachePath = folders.ensureFilePath('snomed-testing.cache');
const committedCachePath = path.resolve(__dirname, '../../tx/data/snomed-testing.cache');
const cacheFile = fs.existsSync(testCachePath) && SnomedFileReader.isCurrent(testCachePath)
  ? testCachePath
  : (fs.existsSync(committedCachePath) ? committedCachePath : null);

describe('ISS-25: SNOMED #addCodeMatches deduplicates concepts on numeric text search', () => {
  if (!cacheFile) {
    test.skip('needs the SNOMED CT test cache', () => {});
    return;
  }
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

  test.each(['0', '00', '000', '64572001', '2229'])('searchFilter("%s") returns unique concepts without inflation', async (term) => {
    const prep = await provider.getPrepContext(true);
    const set = await provider.searchFilter(prep, new SearchFilterText(term), false);

    const indices = set.matches.map(m => m.index);
    const unique = new Set(indices);
    expect(indices.length).toBe(unique.size);
    expect(await provider.filterSize(prep, set)).toBe(unique.size);
    expect(indices.length).toBeLessThanOrEqual(provider.sct.concepts.count());
  });

  test('exact code match still ranks first', async () => {
    const prep = await provider.getPrepContext(true);
    const set = await provider.searchFilter(prep, new SearchFilterText('64572001'), false);
    expect(set.matches.length).toBeGreaterThan(0);
    expect(set.matches[0].term.toString()).toBe('64572001');
  });
});
