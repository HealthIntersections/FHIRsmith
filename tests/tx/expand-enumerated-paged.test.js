'use strict';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { CodeSystemProvider } = require('../../tx/cs/cs-api');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const { CodeSystem } = require('../../tx/library/codesystem');
const { pageSettings } = require('../../tx/library/expansion-pages');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { SqliteV2Provider } = require('../../tx/sqlite-v2/provider');
const { tmpDir, registerFactory } = require('../helpers/sqlite-v2-test-helpers');

const CS_URL = 'http://example.org/fhir/CodeSystem/large-enumerated-cs';
const SQLITE_CS_URL = 'http://example.org/fhir/CodeSystem/large-enumerated-sqlite-cs';
const DISPLAY_USE = { system: 'http://terminology.hl7.org/CodeSystem/designation-usage', code: 'display' };
const N_CODES = 3000;
const ALL_CODES = Array.from({ length: N_CODES }, (_, i) => 'c' + i);

const CS = {
  resourceType: 'CodeSystem',
  url: CS_URL,
  version: '1.0.0',
  status: 'active',
  content: 'complete',
  concept: ALL_CODES.map(code => ({
    code,
    display: 'Display ' + code,
    designation: [{ language: 'es', value: 'Mostrar ' + code }]
  }))
};

function normalizeExpansion(body) {
  if (!body || !body.expansion) return body;
  const copy = JSON.parse(JSON.stringify(body));
  delete copy.expansion.identifier;
  delete copy.expansion.timestamp;
  return copy;
}

describe('$expand windowed prefetch for large paged enumerated ValueSets', () => {
  let app;
  let tx;
  let spy;
  let dir;
  let sqliteFactory;

  beforeAll(async () => {
    pageSettings.enabled = false;
    dir = tmpDir('expand-enum-paged-');
    app = await getTestApp();
    tx = getTxModule();

    const csObj = new CodeSystem(CS, 'R5');
    const provider = tx.endpoints[0].provider;
    provider.codeSystems.set(CS_URL, csObj);
    provider.codeSystems.set(CS_URL + '|1.0.0', csObj);

    const file = path.join(dir, 'large-enum.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: SQLITE_CS_URL, version: '1.0.0', name: 'LargeEnumSqlite' });
    for (let i = 0; i < N_CODES; i++) {
      const code = ALL_CODES[i];
      const active = i % 25 !== 7; // deterministic inactive concepts throughout the list
      const handle = b.concept(code, { active, display: 'Display ' + code });
      b.item(handle, { language: 'es', use: DISPLAY_USE, text: 'Mostrar ' + code });
    }
    b.finish();
    sqliteFactory = await loadSqliteV2Factory(tx.i18n, file);
    registerFactory(tx, SQLITE_CS_URL, sqliteFactory, { version: '1.0.0' });
  }, 60000);

  afterAll(async () => {
    pageSettings.enabled = true;
    if (sqliteFactory) sqliteFactory.store.close();
    await shutdownTestApp();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  beforeEach(() => {
    spy = jest.spyOn(FhirCodeSystemProvider.prototype, 'prefetchCodes');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function makeVs(url, concepts, exclude = null, system = CS_URL) {
    const compose = { include: [{ system, concept: concepts }] };
    if (exclude) compose.exclude = exclude;
    return { resourceType: 'ValueSet', url, version: '1.0.0', status: 'active', compose };
  }

  function expand(vs, extra = []) {
    return request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: vs },
          ...extra
        ]
      });
  }

  test('stops at limitCount without prefetching codes past the limit and loads page designations in one batch', async () => {
    // 3,000 listed codes with 2 unknown codes at indices 450 and 1200, limitCount=1500, count=200, offset=0
    const concepts = ALL_CODES.map((code, i) => ({
      code: (i === 450 || i === 1200) ? 'UNKNOWN_' + i : code
    }));
    const vs = makeVs('http://example.org/fhir/ValueSet/large-enum-1', concepts);

    const limits = tx.expansionLimitValues;
    const prevExternal = limits.external;
    limits.external = 1500;
    try {
      const res = await expand(vs, [
        { name: 'count', valueInteger: 200 },
        { name: 'offset', valueInteger: 0 },
        { name: 'displayLanguage', valueCode: 'es' }
      ]);

      expect(res.status).toBe(200);
      expect(res.body.expansion.contains).toHaveLength(200);
      expect(res.body.expansion.contains[0]).toMatchObject({ code: 'c0', display: 'Mostrar c0' });
      expect(res.body.expansion.contains[199]).toMatchObject({ code: 'c199', display: 'Mostrar c199' });
      // Total omitted once count reaches limitCount (1500)
      expect(res.body.expansion.total).toBeUndefined();

      // Verify prefetchCodes was bounded well below the full 3,000 list, and page window asked for designations
      const calls = spy.mock.calls.filter(([list]) => list.length > 0).map(([list, withDesigs]) => ({ len: list.length, withDesigs }));
      expect(calls.length).toBeGreaterThanOrEqual(2);
      expect(calls[0]).toEqual({ len: 200, withDesigs: true });
      const totalPrefetched = calls.reduce((sum, c) => sum + c.len, 0);
      expect(totalPrefetched).toBeLessThan(1600);
    } finally {
      limits.external = prevExternal;
    }
  });

  test('preserves exact total, offset, and exclude parity when total is below limit', async () => {
    // 2,500 codes (< default limit 10,000), offset=300, count=50, excluding 2 codes before page
    const concepts = ALL_CODES.slice(0, 2500).map(code => ({ code }));
    const vs = makeVs('http://example.org/fhir/ValueSet/large-enum-2', concepts, [
      { system: CS_URL, concept: [{ code: 'c10' }, { code: 'c20' }] }
    ]);

    const res = await expand(vs, [
      { name: 'count', valueInteger: 50 },
      { name: 'offset', valueInteger: 300 }
    ]);

    expect(res.status).toBe(200);
    expect(res.body.expansion.total).toBe(2498);
    expect(res.body.expansion.offset).toBe(300);
    expect(res.body.expansion.contains).toHaveLength(50);
    // Skipping 2 excluded codes before offset 300 shifts first code on page to c302
    expect(res.body.expansion.contains[0].code).toBe('c302');
    expect(res.body.expansion.contains[49].code).toBe('c351');
  });

  describe('differential parity: SqliteV2 windowed/idsOnly prefetch vs general walk', () => {
    async function assertDifferentialParity(vs, extra, { externalLimit = null, expectIdsOnly = null } = {}) {
      const limits = tx.expansionLimitValues;
      const prevExternal = limits.external;
      if (externalLimit != null) limits.external = externalLimit;
      try {
        const origPrefetch = SqliteV2Provider.prototype.prefetchCodes;
        const callsOn = [];
        const spyOn = jest.spyOn(SqliteV2Provider.prototype, 'prefetchCodes').mockImplementation(function (codes, withDesigs, hints) {
          if (this.system() === SQLITE_CS_URL) {
            callsOn.push({ len: codes.length, withDesigs, hints: hints || {} });
          }
          return origPrefetch.call(this, codes, withDesigs, hints);
        });
        const resOn = await expand(vs, extra);
        spyOn.mockRestore();

        // Reference run: disable prefetch handle so every code takes the general locate + #beforePage walk
        const spyOff = jest.spyOn(SqliteV2Provider.prototype, 'prefetchCodes').mockImplementation(async function (codes, withDesigs, hints) {
          if (this.system() === SQLITE_CS_URL) {
            return null;
          }
          return origPrefetch.call(this, codes, withDesigs, hints);
        });
        const resOff = await expand(vs, extra);
        spyOff.mockRestore();

        expect(resOn.status).toBe(200);
        expect(resOff.status).toBe(200);
        expect(normalizeExpansion(resOn.body)).toEqual(normalizeExpansion(resOff.body));

        if (expectIdsOnly === true) {
          expect(callsOn.some(c => c.hints && c.hints.idsOnly === true)).toBe(true);
        } else if (expectIdsOnly === false) {
          expect(callsOn.every(c => !(c.hints && c.hints.idsOnly))).toBe(true);
        }
        return { body: resOn.body, callsOn };
      } finally {
        limits.external = prevExternal;
      }
    }

    const CONCEPTS_WITH_MISSING = ALL_CODES.slice(0, 2600).map((code, i) => ({
      code: (i === 15 || i === 420 || i === 1170 || i === 2400) ? 'MISSING_' + i : code
    }));

    test('matches general walk across offset=0, mid-page, and past-end with missing codes and excludes', async () => {
      const vs = makeVs(
        'http://example.org/fhir/ValueSet/sqlite-diff-offsets',
        CONCEPTS_WITH_MISSING,
        [{ system: SQLITE_CS_URL, concept: [{ code: 'c10' }, { code: 'c410' }, { code: 'c411' }] }],
        SQLITE_CS_URL
      );

      // offset = 0
      const r0 = await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 0 },
        { name: 'count', valueInteger: 40 }
      ], { expectIdsOnly: true });
      expect(r0.body.expansion.contains).toHaveLength(40);

      // mid-page offset = 400 (crosses both missing codes and excludes before and inside page)
      const rMid = await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 400 },
        { name: 'count', valueInteger: 60 }
      ], { expectIdsOnly: true });
      expect(rMid.body.expansion.contains).toHaveLength(60);
      expect(rMid.body.expansion.offset).toBe(400);

      // past-end offset = 3000
      const rPast = await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 3000 },
        { name: 'count', valueInteger: 50 }
      ], { expectIdsOnly: true });
      expect(rPast.body.expansion.contains || []).toHaveLength(0);
    });

    test('matches general walk with displayLanguage=es, activeOnly=true, and compose.inactive=false', async () => {
      const vs = makeVs(
        'http://example.org/fhir/ValueSet/sqlite-diff-lang-active',
        CONCEPTS_WITH_MISSING,
        null,
        SQLITE_CS_URL
      );

      const rEs = await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 350 },
        { name: 'count', valueInteger: 35 },
        { name: 'displayLanguage', valueCode: 'es' }
      ], { expectIdsOnly: true });
      expect(rEs.body.expansion.contains[0].display).toMatch(/^Mostrar c/);

      // activeOnly disables idsOnly counting so inactive concepts are accurately filtered
      const rActive = await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 200 },
        { name: 'count', valueInteger: 40 },
        { name: 'activeOnly', valueBoolean: true }
      ], { expectIdsOnly: false });
      expect(rActive.body.expansion.contains).toHaveLength(40);

      // compose.inactive=false (excludeInactive) uses full-row prefetch + locatePrefetchedSync().inactive
      const vsNoInactive = makeVs(
        'http://example.org/fhir/ValueSet/sqlite-diff-no-inactive',
        CONCEPTS_WITH_MISSING,
        null,
        SQLITE_CS_URL
      );
      vsNoInactive.compose.inactive = false;
      const rNoInactive = await assertDifferentialParity(vsNoInactive, [
        { name: 'offset', valueInteger: 200 },
        { name: 'count', valueInteger: 40 }
      ], { expectIdsOnly: false });
      expect(rNoInactive.body.expansion.contains).toHaveLength(40);
    });

    test('matches general walk at and around the limitCount boundary without reading past the limit', async () => {
      const vs = makeVs(
        'http://example.org/fhir/ValueSet/sqlite-diff-limit',
        CONCEPTS_WITH_MISSING,
        null,
        SQLITE_CS_URL
      );

      // Below limit boundary: offset=0, count=100, limitCount=1200 -> total omitted once counted reaches limitCount
      const rStart = await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 0 },
        { name: 'count', valueInteger: 100 }
      ], { externalLimit: 1200, expectIdsOnly: true });
      expect(rStart.body.expansion.total).toBeUndefined();
      const totalPrefetched = rStart.callsOn.reduce((sum, c) => sum + c.len, 0);
      expect(totalPrefetched).toBeLessThan(1300);

      // Exact boundary: offset=1100, count=100, limitCount=1200
      await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 1100 },
        { name: 'count', valueInteger: 100 }
      ], { externalLimit: 1200, expectIdsOnly: true });

      // Straddling boundary: offset=1150, count=100, limitCount=1200
      await assertDifferentialParity(vs, [
        { name: 'offset', valueInteger: 1150 },
        { name: 'count', valueInteger: 100 }
      ], { externalLimit: 1200, expectIdsOnly: true });
    });
  });
});

describe('CodeSystemProvider and SqliteV2Provider locatePrefetchedSync', () => {
  test('CodeSystemProvider default locatePrefetchedSync returns undefined', () => {
    expect(CodeSystemProvider.prototype.locatePrefetchedSync.call(null, 'c1', null)).toBeUndefined();
  });

  test('prefetchCodes with idsOnly resolves via store.resolveCodes and locatePrefetchedSync answers synchronously', async () => {
    let rowsCalls = 0;
    let resolveCalls = 0;
    const provider = Object.create(SqliteV2Provider.prototype);
    provider.store = {
      hasCodeIdentifiers: false,
      resolveCodes(codes) {
        resolveCalls++;
        const m = new Map();
        for (const c of codes) {
          m.set(c, c === 'missing' ? null : Number(c.slice(1)));
        }
        return m;
      },
      rowsForCodes() {
        rowsCalls++;
        return new Map();
      }
    };
    provider.opContext = null;
    provider._trace = null;
    provider._stats = () => null;
    provider._pause = () => null;
    provider.normaliseCode = (c) => String(c);

    const handle = await provider.prefetchCodes(['c1', 'c2', 'missing'], false, { idsOnly: true });
    expect(resolveCalls).toBe(1);
    expect(rowsCalls).toBe(0);
    expect(provider.locatePrefetchedSync('c1', handle)).toEqual({ context: null, inactive: undefined });
    expect(provider.locatePrefetchedSync('missing', handle)).toBeNull();
    expect(provider.locatePrefetchedSync('not-in-handle', handle)).toBeUndefined();
  });

  test('locatePrefetchedSync reports inactive flag from full-row prefetch handle', async () => {
    const provider = Object.create(SqliteV2Provider.prototype);
    provider.concepts = new Map();
    provider.store = {
      hasCodeIdentifiers: false,
      rowsForCodes(codes) {
        const m = new Map();
        for (const c of codes) {
          if (c === 'active1') m.set(c, { concept_id: 1, code: 'active1', active: 1, display: 'Active' });
          if (c === 'inactive1') m.set(c, { concept_id: 2, code: 'inactive1', active: 0, display: 'Inactive' });
        }
        return m;
      }
    };
    provider.opContext = null;
    provider._trace = null;
    provider._stats = () => null;
    provider._pause = () => null;
    provider._loadRows = () => {};
    provider.normaliseCode = (c) => String(c);

    const handle = await provider.prefetchCodes(['active1', 'inactive1', 'missing'], false, {});
    const activeRes = provider.locatePrefetchedSync('active1', handle);
    expect(activeRes.inactive).toBe(false);
    expect(activeRes.context).toBeTruthy();

    const inactiveRes = provider.locatePrefetchedSync('inactive1', handle);
    expect(inactiveRes.inactive).toBe(true);
    expect(inactiveRes.context).toBeTruthy();

    expect(provider.locatePrefetchedSync('missing', handle)).toBeNull();
    expect(provider.locatePrefetchedSync('not-in-handle', handle)).toBeUndefined();
  });

  test('provider with hasCodeIdentifiers ignores idsOnly hint and returns undefined from locatePrefetchedSync', async () => {
    let rowsCalls = 0;
    let resolveCalls = 0;
    const provider = Object.create(SqliteV2Provider.prototype);
    provider.concepts = new Map();
    provider.store = {
      hasCodeIdentifiers: true,
      resolveCodes() {
        resolveCalls++;
        return new Map();
      },
      rowsForCodes(codes) {
        rowsCalls++;
        const m = new Map();
        for (const c of codes) {
          if (c === 'c1') m.set(c, { concept_id: 1, code: 'c1', active: 1, display: 'C1' });
        }
        return m;
      }
    };
    provider.opContext = null;
    provider._trace = null;
    provider._stats = () => null;
    provider._pause = () => null;
    provider._loadRows = () => {};
    provider.normaliseCode = (c) => String(c);

    const handle = await provider.prefetchCodes(['c1', 'alias1'], false, { idsOnly: true });
    expect(resolveCalls).toBe(0);
    expect(rowsCalls).toBe(1);
    expect(provider.locatePrefetchedSync('c1', handle)).toBeUndefined();
    expect(provider.locatePrefetchedSync('alias1', handle)).toBeUndefined();
  });
});
