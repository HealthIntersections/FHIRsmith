const path = require('path');
const { describe, beforeAll, afterAll, test, expect } = require('@jest/globals');
const { PackageManager, PackageContentLoader} = require('../../library/fhir/package-manager');
const { PackageConceptMapProvider } = require('../../tx/cm/cm-package');
const folders = require('../../library/server/folder-setup');

describe('PackageConceptMapProvider', () => {
  let packageManager;
  let packagePath;
  let provider;
  const packageCacheDir = folders.ensureFolder('data/terminology-cache');
  const packageId = 'ch.fhir.ig.ch-core';
  const packageVersion = '2.0.0';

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
      provider = new PackageConceptMapProvider(loader);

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

      expect(stats).toHaveProperty('totalConceptMaps');
      expect(stats).toHaveProperty('byStatus');
      expect(stats).toHaveProperty('totalSystems');
      expect(typeof stats.totalConceptMaps).toBe('number');
      expect(stats.totalConceptMaps).toBeGreaterThan(0);
    });

    test('should have conceptmaps loaded in map', () => {
      const mapSize = provider.getMapSize();
      expect(mapSize).toBeGreaterThan(0);
    });
  });

  describe('fetchConceptMap', () => {
    test('should fetch conceptmap by exact URL and version', async () => {
      const url = 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-encounter-class-to-fhir';
      const version = '2.0.0';

      const conceptMap = await provider.fetchConceptMap(url, version);

      expect(conceptMap).toBeDefined();
      expect(conceptMap.resourceType).toBe('ConceptMap');
      expect(conceptMap.url).toBe(url);
      expect(conceptMap.version).toBe(version);
      expect(conceptMap.id).toBe('bfs-encounter-class-to-fhir');
      expect(conceptMap.name).toBe('BfsEncounterClassToFhir');
    });

    test('should fetch conceptmap by URL alone when version matches', async () => {
      const url = 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-encounter-class-to-fhir';
      const version = '0.8.0';

      const conceptMap = await provider.fetchConceptMap(url, version);

      expect(conceptMap).toBeDefined();
      expect(conceptMap.resourceType).toBe('ConceptMap');
      expect(conceptMap.url).toBe(url);
      expect(conceptMap.id).toBe('bfs-encounter-class-to-fhir');
      expect(conceptMap.name).toBe('BfsEncounterClassToFhir');
    });

    test('should handle semver major.minor resolution', async () => {
      const url = 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-encounter-class-to-fhir';

      // Try to fetch with a different patch version
      const conceptMap = await provider.fetchConceptMap(url, '2.0.1');

      expect(conceptMap).toBeDefined();
      expect(conceptMap.url).toBe(url);
      expect(conceptMap.version).toBe('2.0.0'); // Should resolve to existing 0.8.0
    });

    test('should return null non-existent conceptmap', async () => {
      const result = await provider.fetchConceptMap('http://example.com/non-existent', '1.0.0')
      expect(result).toBeNull();
    });

    test('should validate input parameters', async () => {
      await expect(
        provider.fetchConceptMap('', '1.0.0')
      ).rejects.toThrow('URL must be a non-empty string');

      await expect(
        provider.fetchConceptMap('http://example.com/test', 1.0)
      ).rejects.toThrow('Version must be a string');
    });
  });

  describe('searchConceptMaps', () => {
    test('should search by status', async () => {
      const results = await provider.searchConceptMaps([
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
      const results = await provider.searchConceptMaps([
        { name: 'publisher', value: 'HL7' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // All results should have publisher containing 'HL7'
      for (const vs of results) {
        expect(vs.publisher).toContain('HL7');
      }
    });

    test('should search by name pattern', async () => {
      const results = await provider.searchConceptMaps([
        { name: 'name', value: 'Bfs' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // All results should have name containing 'CDS'
      for (const vs of results) {
        expect(vs.name).toContain('Bfs');
      }
    });

    test('url is an exact match: a url that starts with it is not a match', async () => {
      expect((await provider.searchConceptMaps([{ name: 'url', value: 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-' }])).length).toBe(0);
      expect((await provider.searchConceptMaps([{ name: 'url', value: 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-encounter-class-to-fhi' }])).length).toBe(0);
      // not anywhere in the url
      expect((await provider.searchConceptMaps([{ name: 'url', value: 'ConceptMap/bfs-encounter-class-to-fhir' }])).length).toBe(0);
    });

    test('url:below is a left match: the url starts with it', async () => {
      const prefix = 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-';
      const results = await provider.searchConceptMaps([{ name: 'url:below', value: prefix }]);
      expect(results.length).toBeGreaterThan(0);
      expect(results.some(r => r.url === 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-encounter-class-to-fhir')).toBe(true);
      for (const r of results) {
        expect(r.url.startsWith(prefix)).toBe(true);
      }
      // not anywhere in the url, and case-sensitive
      expect((await provider.searchConceptMaps([{ name: 'url:below', value: 'ConceptMap/bfs-' }])).length).toBe(0);
      expect((await provider.searchConceptMaps([{ name: 'url:below', value: 'HTTP://fhir.ch/ig/ch-core/ConceptMap/bfs-' }])).length).toBe(0);
    });

    test('url:contains (the HTML search form): anywhere in the url, without regard to case', async () => {
      const url = 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-encounter-class-to-fhir';
      for (const value of ['ConceptMap/bfs-encounter-class-to-fhir', 'BFS-ENCOUNTER', url]) {
        const results = await provider.searchConceptMaps([{ name: 'url:contains', value }]);
        expect(results.some(r => r.url === url)).toBe(true);
      }
      expect((await provider.searchConceptMaps([{ name: 'url:contains', value: 'no-such-concept-map-anywhere' }])).length).toBe(0);
    });

    test('should search by url', async () => {
      const url = 'http://fhir.ch/ig/ch-core/ConceptMap/bfs-encounter-class-to-fhir';
      const results = await provider.searchConceptMaps([
        { name: 'url', value: url }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(1);
      expect(results[0].url).toBe(url);
      expect(results[0].name).toBe('BfsEncounterClassToFhir');
    });

    test('should search with multiple criteria', async () => {
      const results = await provider.searchConceptMaps([
        { name: 'status', value: 'active' },
        { name: 'publisher', value: 'HL7' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // All results should match both criteria
      for (const vs of results) {
        expect(vs.status).toBe('active');
        expect(vs.publisher).toContain('HL7');
      }
    });

    test('should search by system in group', async () => {
      const results = await provider.searchConceptMaps([
        { name: 'source', value: 'http://fhir.ch/ig/ch-core/CodeSystem/bfs-medstats-20-encounterclass' }
      ]);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);
    });

    test('should handle empty search criteria', async () => {
      const results = await provider.searchConceptMaps([]);
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);
    });

    test('should validate search parameters', async () => {
      await expect(
        provider.searchConceptMaps('not an array')
      ).rejects.toThrow('Search parameters must be an array');

      await expect(
        provider.searchConceptMaps([{ name: 123, value: 'test' }])
      ).rejects.toThrow('Search parameter must have string name and value properties');
    });
  });

  describe('Database Integrity', () => {
    test('should have consistent data between map and database', async () => {
      // Search for all active ConceptMaps
      const activeConceptMaps = await provider.searchConceptMaps([
        { name: 'status', value: 'active' }
      ]);

      // Verify each one can be fetched by URL
      for (const vs of activeConceptMaps.slice(0, 5)) { // Test first 5 to avoid long runtime
        const fetched = await provider.fetchConceptMap(vs.url, vs.version);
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
      expect(stats.totalConceptMaps).toBeGreaterThan(0);
      expect(mapSize).toBeGreaterThanOrEqual(stats.totalConceptMaps);
    });
  });

  describe('id space', () => {
    let spaced;

    beforeAll(async () => {
      // a provider of its own, so the other tests see the concept maps as they are loaded
      spaced = new PackageConceptMapProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await spaced.initialize();
      spaced.assignIds('ch');
    });

    test('concept maps carry their prefixed id, and are fetched by it', async () => {
      const cm = [...spaced.conceptMapMap.values()][0];
      expect(cm.id.startsWith('ch-')).toBe(true);
      expect(cm.jsonObj.id).toBe(cm.id);
      expect(await spaced.fetchConceptMapById(cm.id)).toBe(cm);
    });

    test('a concept map is not found by its unprefixed id', async () => {
      const cm = [...spaced.conceptMapMap.values()][0];
      expect(await spaced.fetchConceptMapById(cm.id.substring('ch-'.length))).toBeNull();
    });

    test('search returns prefixed ids', async () => {
      for (const elements of [null, ['id', 'url']]) {
        const results = await spaced.searchConceptMaps([], elements);
        expect(results.length).toBeGreaterThan(0);
        for (const r of results) {
          expect(r.id.startsWith('ch-')).toBe(true);
          expect(r.id.startsWith('ch-ch-')).toBe(false);
        }
      }
    });
  });

  describe('keepPinnedOnly', () => {
    let reduced;
    let gone;

    beforeAll(async () => {
      reduced = new PackageConceptMapProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await reduced.initialize();
      reduced.assignIds('core');
      gone = [...reduced.conceptMapMap.values()][0];
      reduced.keepPinnedOnly(new Map([[gone.url, new Set(['999.0.0'])]]));
    });

    test('a restricted concept map is still fetched by its own version, where THO does not have that version', async () => {
      expect(gone.version).toBeTruthy();
      expect(await reduced.fetchConceptMap(gone.url, gone.version)).toBe(gone);
    });

    test('a restricted concept map is not fetched by a version that THO has', async () => {
      const thoToo = new PackageConceptMapProvider(reduced.packageLoader);
      await thoToo.initialize();
      thoToo.assignIds('core');
      const cm = [...thoToo.conceptMapMap.values()].find(r => r.url === gone.url);
      thoToo.keepPinnedOnly(new Map([[cm.url, new Set([cm.version])]]));
      expect(await thoToo.fetchConceptMap(cm.url, cm.version)).toBeNull();
      expect(await thoToo.fetchConceptMap(cm.url, null)).toBeNull();
    });

    test('a restricted concept map is not fetched without a version, or by id', async () => {
      expect(await reduced.fetchConceptMap(gone.url, null)).toBeNull();
      expect(await reduced.fetchConceptMapById(gone.id)).toBeNull();
    });

    test('a restricted concept map is not found by search', async () => {
      for (const elements of [null, ['id', 'url']]) {
        const results = await reduced.searchConceptMaps([], elements);
        expect(results.some(r => r.id === gone.id)).toBe(false);
      }
    });

    test('the package says where it came from', () => {
      expect(reduced.sourcePackage()).toBe('ch.fhir.ig.ch-core');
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
      await exec(dbPath, `DELETE FROM conceptmaps WHERE rowid % 2 = 0; DELETE FROM cache_status WHERE key = 'cache-complete';`);

      const again = new PackageConceptMapProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await again.initialize();
      expect(again.getMapSize()).toBe(fullSize);
      expect(await again.database.isComplete()).toBe(true);
      await again.close?.();
    });

    // a server upgraded in place: a cache made by the old code (another version of what it
    // holds, or none - one from before there were versions) is rebuilt, not served
    const { PACKAGE_CACHE_VERSION } = require('../../tx/library/package-cache-version');
    test.each([
      ['an earlier version', `UPDATE cache_status SET value = '0' WHERE key = 'cache-version'`],
      ['no version', `DELETE FROM cache_status WHERE key = 'cache-version'`]
    ])('a complete cache with %s is rebuilt', async (_label, sql) => {
      const fullSize = provider.getMapSize();
      const dbPath = provider.dbPath;
      await provider.close?.();
      // what the old code made: here, half of it
      await exec(dbPath, `DELETE FROM conceptmaps WHERE rowid % 2 = 0; ${sql};`);
      const probe = new PackageConceptMapProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      expect(await probe.database.isComplete()).toBe(true);
      expect(await probe.database.isComplete(PACKAGE_CACHE_VERSION)).toBe(false);

      const again = new PackageConceptMapProvider(new PackageContentLoader(path.join(packageCacheDir, packagePath)));
      await again.initialize();
      expect(again.getMapSize()).toBe(fullSize);
      expect(await again.database.isComplete(PACKAGE_CACHE_VERSION)).toBe(true);
      await again.close?.();
    });
  });
});
