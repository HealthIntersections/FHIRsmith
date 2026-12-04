const path = require('path');
const { describe, beforeAll, afterAll, test, expect } = require('@jest/globals');
const { PackageManager, PackageContentLoader} = require('../../library/fhir/package-manager');
const { PackageValueSetProvider } = require('../../tx/vs/vs-package');
const folders = require('../../library/server/folder-setup');

describe('PackageValueSetProvider', () => {
  let packageManager;
  let packagePath;
  let provider;
  const packageCacheDir = folders.ensureFolder('terminology-cache');
  const packageId = 'hl7.fhir.uv.tools';
  const packageVersion = '0.8.0';

  beforeAll(async () => {
    // Setup package manager
    packageManager = new PackageManager(
      ['https://packages.simplifier.net', 'https://packages2.fhir.org/packages'],
      packageCacheDir
    );

    try {
      // Fetch the test package
      packagePath = await packageManager.fetch(packageId, packageVersion);

      // Create provider
      const fullPackagePath = path.join(packageCacheDir, packagePath);
      const loader = new PackageContentLoader(fullPackagePath);
      provider = new PackageValueSetProvider(loader);

      // Initialize provider (this creates the database if needed)
      await provider.initialize();

    } catch (error) {
      console.error('Failed to setup test package:', error);
      throw error;
    }
  }, 60000); // 60 second timeout for package fetch

  afterAll(async () => {
    // Cleanup is not strictly necessary as test files can remain
    // But we could add database cleanup here if needed
  });

  describe('Initialization and Statistics', () => {
    test('should initialize without errors', async () => {
      expect(provider).toBeDefined();
      expect(provider.initialized).toBe(true);
    });

    test('should return statistics', async () => {
      const stats = await provider.getStatistics();

      expect(stats).toHaveProperty('totalValueSets');
      expect(stats).toHaveProperty('byStatus');
      expect(stats).toHaveProperty('totalSystems');
      expect(typeof stats.totalValueSets).toBe('number');
      expect(stats.totalValueSets).toBeGreaterThan(0);
    });

    test('should have valuesets loaded in map', () => {
      const mapSize = provider.getMapSize();
      expect(mapSize).toBeGreaterThan(0);
    });
  });

  describe('fetchValueSet', () => {
    test('should fetch valueset by exact URL and version', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/additional-binding-purpose';
      const version = '0.8.0';

      const valueSet = await provider.fetchValueSet(url, version);

      expect(valueSet).toBeDefined();
      expect(valueSet.resourceType).toBe('ValueSet');
      expect(valueSet.url).toBe(url);
      expect(valueSet.version).toBe(version);
      expect(valueSet.id).toBe('additional-binding-purpose');
      expect(valueSet.name).toBe('AdditionalBindingPurposeVS');
    });

    test('should fetch valueset by URL alone when version matches', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/binding-style';
      const version = '0.8.0';

      const valueSet = await provider.fetchValueSet(url, version);

      expect(valueSet).toBeDefined();
      expect(valueSet.resourceType).toBe('ValueSet');
      expect(valueSet.url).toBe(url);
      expect(valueSet.id).toBe('binding-style');
      expect(valueSet.name).toBe('VocabBindingStylesVS');
    });

    test('should handle semver major.minor resolution', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/CDSActionType';

      // Try to fetch with a different patch version
      const valueSet = await provider.fetchValueSet(url, '0.8.1');

      expect(valueSet).toBeDefined();
      expect(valueSet.url).toBe(url);
      expect(valueSet.version).toBe('0.8.0'); // Should resolve to existing 0.8.0
    });

    test('should return null non-existent valueset', async () => {
      const result = await provider.fetchValueSet('http://example.com/non-existent', '1.0.0')
      expect(result).toBeNull();
    });

    test('should validate input parameters', async () => {
      await expect(
        provider.fetchValueSet('', '1.0.0')
      ).rejects.toThrow('URL must be a non-empty string');

      await expect(
        provider.fetchValueSet('http://example.com/test', 1.0)
      ).rejects.toThrow('Version must be a string');
    });
  });

  describe('searchValueSets', () => {
    test('should search by status', async () => {
      const results = await provider.searchValueSets([
        { name: 'status', value: 'active' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // All results should have active status
      for (const vs of results) {
        expect(vs.status).toBe('active');
      }
    });

    test('should search by publisher', async () => {
      const results = await provider.searchValueSets([
        { name: 'publisher', value: 'HL7' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // All results should have publisher containing 'HL7'
      for (const vs of results) {
        expect(vs.jsonObj.publisher).toContain('HL7');
      }
    });

    test('should search by name pattern', async () => {
      const results = await provider.searchValueSets([
        { name: 'name', value: 'CDS' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // All results should have name containing 'CDS'
      for (const vs of results) {
        expect(vs.name).toContain('CDS');
      }
    });

    test('should search by url', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/primitive-types';
      const results = await provider.searchValueSets([
        { name: 'url', value: url }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(1);
      expect(results[0].url).toBe(url);
      expect(results[0].name).toBe('PrimitiveTypesVS');
    });

    test('url is an exact match: a url that starts with it is not a match', async () => {
      // a prefix of a url is not that url (VSAC's ...1267.3 is not ...1267.39)
      expect((await provider.searchValueSets([{ name: 'url', value: 'http://hl7.org/fhir/tools/ValueSet/primitive-' }])).length).toBe(0);
      expect((await provider.searchValueSets([{ name: 'url', value: 'http://hl7.org/fhir/tools/ValueSet/primitive-type' }])).length).toBe(0);
      // and with _elements (built from the indexed columns)
      expect((await provider.searchValueSets([{ name: 'url', value: 'http://hl7.org/fhir/tools/ValueSet/primitive-' }], ['url'])).length).toBe(0);
      // not anywhere in the url, and case-sensitive
      expect((await provider.searchValueSets([{ name: 'url', value: 'tools/ValueSet/primitive-types' }])).length).toBe(0);
      expect((await provider.searchValueSets([{ name: 'url', value: 'HTTP://hl7.org/fhir/tools/ValueSet/primitive-types' }])).length).toBe(0);
    });

    test('url:below is a left match: the url starts with it', async () => {
      const prefix = 'http://hl7.org/fhir/tools/ValueSet/primitive-';
      for (const elements of [null, ['url']]) {
        const results = await provider.searchValueSets([{ name: 'url:below', value: prefix }], elements);
        expect(results.length).toBeGreaterThan(0);
        expect(results.some(r => r.url === 'http://hl7.org/fhir/tools/ValueSet/primitive-types')).toBe(true);
        for (const r of results) {
          expect(r.url.startsWith(prefix)).toBe(true);
        }
      }
      // the whole url is below itself
      expect((await provider.searchValueSets([{ name: 'url:below', value: 'http://hl7.org/fhir/tools/ValueSet/primitive-types' }])).some(r => r.url === 'http://hl7.org/fhir/tools/ValueSet/primitive-types')).toBe(true);
      // not anywhere in the url, and case-sensitive
      expect((await provider.searchValueSets([{ name: 'url:below', value: 'tools/ValueSet/primitive-' }])).length).toBe(0);
      expect((await provider.searchValueSets([{ name: 'url:below', value: 'HTTP://hl7.org/fhir/tools/ValueSet/primitive-' }])).length).toBe(0);
    });

    test('url:contains (the HTML search form): anywhere in the url, without regard to case', async () => {
      for (const value of ['tools/ValueSet/primitive-types', 'PRIMITIVE-TYPES', 'http://hl7.org/fhir/tools/ValueSet/primitive-types']) {
        const results = await provider.searchValueSets([{ name: 'url:contains', value }]);
        expect(results.some(r => r.url === 'http://hl7.org/fhir/tools/ValueSet/primitive-types')).toBe(true);
        for (const r of results) {
          expect(r.url.toLowerCase()).toContain(value.toLowerCase());
        }
      }
      // with _elements (built from the indexed columns) too
      const indexed = await provider.searchValueSets([{ name: 'url:contains', value: 'Primitive-Types' }], ['url']);
      expect(indexed.some(r => r.url === 'http://hl7.org/fhir/tools/ValueSet/primitive-types')).toBe(true);
      expect((await provider.searchValueSets([{ name: 'url:contains', value: 'no-such-value-set-anywhere' }])).length).toBe(0);
    });

    test('version is matched version-aware, not as a substring (K8)', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/primitive-types';
      const search = async (version, elements = null) =>
        (await provider.searchValueSets([{ name: 'url', value: url }, { name: 'version', value: version }], elements)).length;
      expect(await search('0.8.0')).toBe(1);
      expect(await search('0.8.x')).toBe(1);
      expect(await search('0.x.x')).toBe(1);
      expect(await search('0.8')).toBe(0);   // a partial version isn't a wildcard: 0.8.x is
      expect(await search('0')).toBe(0);   // a substring of 0.8.0, but not a match
      expect(await search('8.0')).toBe(0);
      expect(await search('0.9.x')).toBe(0);
      // the same with only some elements (selected from the index columns)
      expect(await search('0.8.x', ['url'])).toBe(1);
      expect(await search('0', ['url'])).toBe(0);
    });

    test('should search with multiple criteria', async () => {
      const results = await provider.searchValueSets([
        { name: 'status', value: 'active' },
        { name: 'publisher', value: 'HL7' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // All results should match both criteria
      for (const vs of results) {
        expect(vs.status).toBe('active');
        expect(vs.jsonObj.publisher).toContain('HL7');
      }
    });

    test('should search by system in compose', async () => {
      const results = await provider.searchValueSets([
        { name: 'system', value: 'http://hl7.org/fhir/tools/CodeSystem/additional-binding-purpose' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);
    });

    test('should handle empty search criteria', async () => {
      const results = await provider.searchValueSets([]);
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);
    });

    test('should validate search parameters', async () => {
      await expect(
        provider.searchValueSets('not an array')
      ).rejects.toThrow('Search parameters must be an array');

      await expect(
        provider.searchValueSets([{ name: 123, value: 'test' }])
      ).rejects.toThrow('Search parameter must have string name and value properties');
    });
  });

  describe('Specific ValueSet Content Validation', () => {
    test('should correctly load primitive-types ValueSet', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/primitive-types';
      const version = '0.8.0';

      const valueSet = await provider.fetchValueSet(url, version);

      expect(valueSet.id).toBe('primitive-types');
      expect(valueSet.name).toBe('PrimitiveTypesVS');
      expect(valueSet.title).toBe('Primitive Types ValueSet');
      expect(valueSet.status).toBe('active');
      expect(valueSet.jsonObj.experimental).toBe(false);
      expect(valueSet.jsonObj.compose.include).toHaveLength(1);
      expect(valueSet.jsonObj.compose.include[0].system).toBe('http://hl7.org/fhir/fhir-types');
      expect(valueSet.jsonObj.compose.include[0].concept).toHaveLength(20); // Should have 20 primitive types
    });

    test('should correctly load retired ValueSet', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/select-by-map-filter';
      const version = '0.8.0';

      const valueSet = await provider.fetchValueSet(url, version);

      expect(valueSet.id).toBe('select-by-map-filter');
      expect(valueSet.status).toBe('retired');
      expect(valueSet.jsonObj.compose.include).toHaveLength(2);

      // Check the valueSet include
      expect(valueSet.jsonObj.compose.include[0].valueSet).toContain('http://hl7.org/fhir/ValueSet/concept-map-relationship');

      // Check the system include
      expect(valueSet.jsonObj.compose.include[1].system).toBe('http://hl7.org/fhir/tools/CodeSystem/r4-equivalence');
    });

    test('should handle ValueSets with identifiers', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/additional-binding-purpose';

      const valueSet = await provider.fetchValueSet(url, '0.8.0');

      expect(valueSet.jsonObj.identifier).toHaveLength(1);
      expect(valueSet.jsonObj.identifier[0].system).toBe('urn:ietf:rfc:3986');
      expect(valueSet.jsonObj.identifier[0].value).toBe('urn:oid:2.16.840.1.113883.4.642.40.1.48.5');
    });

    test('should handle ValueSets with jurisdictions', async () => {
      const url = 'http://hl7.org/fhir/tools/ValueSet/binding-style';

      const valueSet = await provider.fetchValueSet(url, '0.8.0');

      expect(valueSet.jsonObj.jurisdiction).toHaveLength(1);
      expect(valueSet.jsonObj.jurisdiction[0].coding).toHaveLength(1);
      expect(valueSet.jsonObj.jurisdiction[0].coding[0].system).toBe('http://unstats.un.org/unsd/methods/m49/m49.htm');
      expect(valueSet.jsonObj.jurisdiction[0].coding[0].code).toBe('001');
    });
  });

  describe('Database Integrity', () => {
    test('should have consistent data between map and database', async () => {
      // Search for all active ValueSets
      const activeValueSets = await provider.searchValueSets([
        { name: 'status', value: 'active' }
      ]);

      // Verify each one can be fetched by URL
      for (const vs of activeValueSets.slice(0, 5)) { // Test first 5 to avoid long runtime
        const fetched = await provider.fetchValueSet(vs.url, vs.version);
        expect(fetched.url).toBe(vs.url);
        expect(fetched.version).toBe(vs.version);
        expect(fetched.status).toBe(vs.status);
      }
    });

    test('should maintain referential integrity', async () => {
      const stats = await provider.getStatistics();
      const mapSize = provider.getMapSize();

      // The map should contain entries for URL-only keys plus versioned keys
      // So map total should be >= database total
      expect(mapSize).toBeGreaterThan(0);
      expect(stats.totalValueSets).toBeGreaterThan(0);
      expect(mapSize).toBeGreaterThanOrEqual(stats.totalValueSets);
    });
  });

  describe('id space', () => {
    let spaced;

    beforeAll(async () => {
      // a provider of its own, so the other tests see the value sets as they are loaded
      spaced = new PackageValueSetProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await spaced.initialize();
      spaced.assignIds('tools');
    });

    test('value sets carry their prefixed id, and are fetched by it', async () => {
      const vs = [...spaced.valueSetMap.values()][0];
      expect(vs.id.startsWith('tools-')).toBe(true);
      expect(vs.jsonObj.id).toBe(vs.id);
      expect(await spaced.fetchValueSetById(vs.id)).toBe(vs);
    });

    test('a value set is not found by its unprefixed id, or by its url', async () => {
      const vs = [...spaced.valueSetMap.values()][0];
      expect(await spaced.fetchValueSetById(vs.id.substring('tools-'.length))).toBeNull();
      expect(await spaced.fetchValueSetById('tools-' + vs.url)).toBeNull();
    });

    test('search returns prefixed ids', async () => {
      for (const elements of [null, ['id', 'url']]) {
        const results = await spaced.searchValueSets([], elements);
        expect(results.length).toBeGreaterThan(0);
        for (const r of results) {
          expect((r.jsonObj || r).id.startsWith('tools-')).toBe(true);
          expect((r.jsonObj || r).id.startsWith('tools-tools-')).toBe(false);
        }
      }
    });
  });

  describe('keepPinnedOnly', () => {
    let reduced;
    let gone;

    beforeAll(async () => {
      reduced = new PackageValueSetProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await reduced.initialize();
      reduced.assignIds('core');
      gone = [...reduced.valueSetMap.values()][0];
      reduced.keepPinnedOnly(new Map([[gone.url, new Set(['999.0.0'])]]));
    });

    test('a restricted value set is still fetched by its own version, where THO does not have that version', async () => {
      expect(gone.version).toBeTruthy();
      expect(await reduced.fetchValueSet(gone.url, gone.version)).toBe(gone);
    });

    test('a restricted value set is not fetched by a version that THO has', async () => {
      const thoToo = new PackageValueSetProvider(reduced.packageLoader);
      await thoToo.initialize();
      thoToo.assignIds('core');
      const r = [...thoToo.valueSetMap.values()].find(x => x.url === gone.url);
      thoToo.keepPinnedOnly(new Map([[r.url, new Set([r.version])]]));
      expect(await thoToo.fetchValueSet(r.url, r.version)).toBeNull();
      expect(await thoToo.fetchValueSet(r.url, null)).toBeNull();
    });

    test('a restricted value set is not fetched without a version, or by id', async () => {
      expect(await reduced.fetchValueSet(gone.url, null)).toBeNull();
      expect(await reduced.fetchValueSetById(gone.id)).toBeNull();
    });

    test('a restricted value set is not found by search, or listed', async () => {
      for (const elements of [null, ['id', 'url']]) {
        const results = await reduced.searchValueSets([], elements);
        expect(results.length).toBeGreaterThan(0);
        expect(results.some(r => (r.jsonObj || r).id === gone.id)).toBe(false);
      }
      expect(await reduced.listAllValueSets()).not.toContain(gone.url);
    });

    test('the other value sets are still there', async () => {
      const other = [...reduced.valueSetMap.values()].find(vs => vs.url !== gone.url);
      expect(await reduced.fetchValueSetById(other.id)).toBe(other);
    });
  });

  describe('incomplete cache', () => {
    // a cache whose population was cut short (process killed part way through) has no
    // complete marker, and must be rebuilt rather than trusted with what it holds
    const sqlite3 = require('../../library/sql/sqlite3');
    const exec = (dbPath, sql) => new Promise((resolve, reject) => {
      const db = new sqlite3.Database(dbPath, (err) => {
        if (err) { reject(err); return; }
        db.exec(sql, (err) => db.close(() => err ? reject(err) : resolve()));
      });
    });

    test('a finished cache is marked complete', async () => {
      expect(await provider.database.isComplete()).toBe(true);
    });

    test('a cache without the complete marker is rebuilt', async () => {
      const fullSize = provider.getMapSize();
      const dbPath = provider.dbPath;
      await provider.close?.();
      // simulate a truncated population: half the rows written, no marker
      await exec(dbPath, `DELETE FROM valuesets WHERE rowid % 2 = 0; DELETE FROM vsac_settings WHERE key = 'cache-complete';`);

      const again = new PackageValueSetProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await again.initialize();
      expect(again.getMapSize()).toBe(fullSize);
      expect(await again.database.isComplete()).toBe(true);
      await again.close?.();
    });

    // a server upgraded in place: a cache made by the old code (another version of what it
    // holds, or none - one from before there were versions) is rebuilt, not served
    const { PACKAGE_CACHE_VERSION } = require('../../tx/library/package-cache-version');
    test.each([
      ['an earlier version', `UPDATE vsac_settings SET value = '0' WHERE key = 'cache-version'`],
      ['no version', `DELETE FROM vsac_settings WHERE key = 'cache-version'`]
    ])('a complete cache with %s is rebuilt', async (_label, sql) => {
      const fullSize = provider.getMapSize();
      const dbPath = provider.dbPath;
      await provider.close?.();
      // what the old code made: here, half of it
      await exec(dbPath, `DELETE FROM valuesets WHERE rowid % 2 = 0; ${sql};`);
      const probe = new PackageValueSetProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      expect(await probe.database.isComplete()).toBe(true);
      expect(await probe.database.isComplete(PACKAGE_CACHE_VERSION)).toBe(false);

      const again = new PackageValueSetProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await again.initialize();
      expect(again.getMapSize()).toBe(fullSize);
      expect(await again.database.isComplete(PACKAGE_CACHE_VERSION)).toBe(true);
      await again.close?.();
    });
  });
});
