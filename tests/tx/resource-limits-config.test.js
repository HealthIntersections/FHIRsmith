/**
 * The memory limits (cacheMaxConcepts, cacheMaxTotalConcepts, usageTrackerMaxCodes,
 * usageTrackerMaxCodeLength, languageTagCacheSize) are read from the tx config: left out
 * or null = the default, 0 = no limit. See tx/README.md, "Configuration Options".
 */
const path = require('path');
const express = require('express');
const TXModule = require('../../tx/tx');
const Logger = require('../../library/server/logger');
const { ResourceCache } = require('../../tx/operation-context');
const ConceptUsageTracker = require('../../tx/usage-tracker');
const { LanguageDefinitions } = require('../../library/i18n/languages');
const { LibraryFilterMemos } = require('../../tx/library/filter-memo');
const { DEFAULT_MAX_CONCEPTS: ECL_DEFAULT_MAX_CONCEPTS } = require('../../tx/sqlite-v2/sct-main-ecl');

const DEFAULTS = {
  cacheMaxConcepts: ResourceCache.MAX_CONCEPTS_PER_CACHE,
  cacheMaxConceptsLoggedIn: ResourceCache.MAX_CONCEPTS_PER_CACHE,
  cacheMaxTotalConcepts: ResourceCache.MAX_TOTAL_CONCEPTS,
  cacheResendMaxConcepts: ResourceCache.MAX_RESEND_CONCEPTS,
  usageTrackerMaxCodes: ConceptUsageTracker.MAX_CODES,
  usageTrackerMaxCodeLength: ConceptUsageTracker.MAX_CODE_LENGTH,
  languageTagCacheSize: LanguageDefinitions.MAX_PARSED,
  filterMemoMaxConcepts: LibraryFilterMemos.DEFAULT_MAX_CONCEPTS,
  eclCacheMaxConcepts: ECL_DEFAULT_MAX_CONCEPTS
};

describe('TXModule.resourceLimits', () => {
  test('left out or null = the default', () => {
    expect(TXModule.resourceLimits({})).toEqual(DEFAULTS);
    expect(TXModule.resourceLimits({ cacheMaxConcepts: null, languageTagCacheSize: undefined })).toEqual(DEFAULTS);
    expect(DEFAULTS).toEqual({ cacheMaxConcepts: 250000, cacheMaxConceptsLoggedIn: 250000, cacheMaxTotalConcepts: 1000000,
      cacheResendMaxConcepts: 20000, usageTrackerMaxCodes: 1000000, usageTrackerMaxCodeLength: 100, languageTagCacheSize: 1000, filterMemoMaxConcepts: 10000000,
      eclCacheMaxConcepts: 2000000 });
  });

  test('set values are used; 0 = no limit; anything not a number = the default', () => {
    expect(TXModule.resourceLimits({ cacheMaxConcepts: 7, cacheMaxTotalConcepts: 0, usageTrackerMaxCodes: '3',
      usageTrackerMaxCodeLength: 'lots', languageTagCacheSize: -1, filterMemoMaxConcepts: 0, eclCacheMaxConcepts: 5 })).toEqual({ cacheMaxConcepts: 7,
      cacheMaxConceptsLoggedIn: 7, cacheMaxTotalConcepts: Infinity, cacheResendMaxConcepts: 20000, usageTrackerMaxCodes: 3, usageTrackerMaxCodeLength: 100, languageTagCacheSize: 1000,
      filterMemoMaxConcepts: Infinity, eclCacheMaxConcepts: 5 });
  });

  test('a client logged in may have a bigger cache, never a smaller one', () => {
    expect(TXModule.resourceLimits({ cacheMaxConceptsLoggedIn: 500000 }).cacheMaxConceptsLoggedIn).toBe(500000);
    expect(TXModule.resourceLimits({ cacheMaxConcepts: 100, cacheMaxConceptsLoggedIn: 50 }).cacheMaxConceptsLoggedIn).toBe(100);
    expect(TXModule.resourceLimits({ cacheMaxConceptsLoggedIn: 0 }).cacheMaxConceptsLoggedIn).toBe(Infinity);
    expect(TXModule.resourceLimits({ cacheMaxConcepts: 0 }).cacheMaxConceptsLoggedIn).toBe(Infinity);
  });

  test('no limit really is none', () => {
    const tracker = new ConceptUsageTracker(Infinity, Infinity, true);
    tracker.codes = ConceptUsageTracker.MAX_CODES;
    tracker.seeConcept('http://a', 'x'.repeat(ConceptUsageTracker.MAX_CODE_LENGTH + 1));
    expect(tracker.usages('http://a').size).toBe(1);
  });
});

describe('TXModule.expansionCacheMinMs', () => {
  test('left out or null = 250; set values (including 0) are used; invalid falls back to 250', () => {
    expect(TXModule.expansionCacheMinMs({})).toBe(250);
    expect(TXModule.expansionCacheMinMs({ expansionCacheMinMs: null })).toBe(250);
    expect(TXModule.expansionCacheMinMs({ expansionCacheMinMs: undefined })).toBe(250);
    expect(TXModule.expansionCacheMinMs({ expansionCacheMinMs: 10 })).toBe(10);
    expect(TXModule.expansionCacheMinMs({ expansionCacheMinMs: 0 })).toBe(0);
    expect(TXModule.expansionCacheMinMs({ expansionCacheMinMs: -1 })).toBe(250);
    expect(TXModule.expansionCacheMinMs({ expansionCacheMinMs: 'fast' })).toBe(250);
    expect(TXModule.expansionCacheMinMs({ expansionCacheMinMs: false })).toBe(250);
  });
});

describe('the tx module applies the configured limits, and logs them', () => {
  let tx;
  let logged;

  beforeAll(async () => {
    const logger = Logger.getInstance();
    const spy = jest.spyOn(logger, '_log');
    tx = new TXModule();
    await tx.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }],
      cacheMaxConcepts: 7, cacheMaxTotalConcepts: 0,
      usageTrackerMaxCodes: 3, usageTrackerMaxCodeLength: 0, languageTagCacheSize: 5, cacheResendPrimary: true,
      expansionCacheMinMs: 10
    }, express());
    logged = spy.mock.calls.map(c => String(c[1]));
    spy.mockRestore();
  }, 60000);
  afterAll(async () => { await tx.shutdown(); });

  test('every limit reaches what it bounds', () => {
    const cache = tx.endpoints[0].resourceCache;
    expect(cache.maxConceptsPerCache).toBe(7);
    expect(cache.maxTotalConcepts).toBe(Infinity);
    expect(cache.maxResendConcepts).toBe(20000);
    expect(cache.resendCheckPrimary).toBe(true);
    expect(tx.endpoints[0].expansionCache.minCacheTimeMs).toBe(10);
    expect(tx.usageTracker.maxCodes).toBe(3);
    expect(tx.usageTracker.maxCodeLength).toBe(Infinity);
    expect(tx.languages.maxParsed).toBe(5);
  });

  test('one startup line gives them all', () => {
    expect(logged.filter(m => m.includes('Limits: '))).toEqual([expect.stringContaining(
      'Limits: operationTimeLimit=20s, cacheTimeout=30min, cacheMaxConcepts=7, cacheMaxConceptsLoggedIn=7, cacheMaxTotalConcepts=unlimited, cacheResendMaxConcepts=20000, ' +
      'usageTrackerMaxCodes=3, usageTrackerMaxCodeLength=unlimited, languageTagCacheSize=5')]);
    expect(logged.filter(m => m.includes('Expansion cache for /tx/r5:'))).toEqual([
      expect.stringContaining('Expansion cache for /tx/r5: max 1000 entries, min 10ms, no memory threshold')
    ]);
  });
});
