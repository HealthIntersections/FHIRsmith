'use strict';

const path = require('path');
const fs = require('fs');

const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedFileReader } = require('../../tx/sct/structures');
const { OperationContext } = require('../../tx/operation-context');
const { LanguageDefinitions, Languages } = require('../../library/i18n/languages');
const { I18nSupport } = require('../../library/i18n/i18nsupport');
const folders = require('../../library/server/folder-setup');

const testCachePath = folders.ensureFilePath('snomed-testing.cache');
const committedCachePath = path.resolve(__dirname, '../../tx/data/snomed-testing.cache');
const cacheFile = fs.existsSync(testCachePath) && SnomedFileReader.isCurrent(testCachePath)
  ? testCachePath
  : (fs.existsSync(committedCachePath) ? committedCachePath : null);

describe('ISS-24: SNOMED sole expressions = true|false filter iterates all concepts', () => {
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

  test.each([
    ['false', false],
    ['true', true],
  ])('sole expressions = %s iterates all concepts and sets filtersNotClosed = %s', async (value, expectedNotClosed) => {
    const prep = await provider.getPrepContext(true);
    await provider.filter(prep, true, 'expressions', '=', value);
    const [set] = await provider.executeFilters(prep);

    expect(await provider.filtersNotClosed(prep)).toBe(expectedNotClosed);
    const total = provider.sct.concepts.count();
    expect(total).toBeGreaterThan(0);
    expect(await provider.filterSize(prep, set)).toBe(total);

    const sample = [];
    while (await provider.filterMore(prep, set) && sample.length < 5) {
      const c = await provider.filterConcept(prep, set);
      sample.push(await provider.code(c));
    }
    expect(sample.length).toBe(5);
    expect(new Set(sample).size).toBe(5);
  });

  test('sole expressions = false accepts precoordinated concepts and rejects complex SCGs in filterLocate', async () => {
    const prep = await provider.getPrepContext(false);
    await provider.filter(prep, false, 'expressions', '=', 'false');
    const [set] = await provider.executeFilters(prep);

    const simple = await provider.filterLocate(prep, set, '64572001');
    expect(simple).not.toBeNull();
    expect(typeof simple).toBe('object');

    const complex = await provider.filterLocate(prep, set, '40468003:{363698007=181268008}');
    expect(complex).toBeNull();
  });

  test('sole expressions = true accepts both precoordinated concepts and complex SCGs in filterLocate', async () => {
    const prep = await provider.getPrepContext(false);
    await provider.filter(prep, false, 'expressions', '=', 'true');
    const [set] = await provider.executeFilters(prep);

    const simple = await provider.filterLocate(prep, set, '64572001');
    expect(simple).not.toBeNull();
    expect(typeof simple).toBe('object');

    const complex = await provider.filterLocate(prep, set, '40468003:{363698007=181268008}');
    expect(complex).not.toBeNull();
    expect(typeof complex).toBe('object');
  });

  test('non-boolean expressions filter value throws 422 VALUESET_BAD_FILTER_VALUE_BOOLEAN', async () => {
    const prep = await provider.getPrepContext(true);
    await expect(provider.filter(prep, true, 'expressions', '=', 'maybe'))
      .rejects.toMatchObject({ cause: 'invalid', msgId: 'VALUESET_BAD_FILTER_VALUE_BOOLEAN', statusCode: 422 });
  });
});
