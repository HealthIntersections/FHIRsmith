'use strict';

// sqlite-v2: the stored sets read, kept between requests (set-cache.js), and the long reads done in
// pieces with a pause between (settings.propInChunk, settings.prefetchChunk).
//
// tx.fhir.org, 2026-12: a client asked for 20 variants of one SNOMED CT refinement
// (<404684003:363713009=(<<17621005 OR <<281301001), with MINUS and AND), each reading and merging
// the attribute's value sets in one step of 1.5-2.3 s, and each reading them again; a value set
// listing thousands of codes was read, rows and designations, in one step of 2.7 s.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { RoaringBitmap32 } = require('roaring-js');
const { importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { settings } = require('../../tx/sqlite-v2/settings');
const { SetCache, setCache, entryCost } = require('../../tx/sqlite-v2/set-cache');
const { Evaluator } = require('../../tx/sqlite-v2/engine/evaluate');
const { KIND } = require('../../tx/sqlite-v2/store');
const { TestUtilities } = require('../test-utilities');

// a refinement: clinical findings by finding site, a body structure or below
const REFINEMENT = '< 404684003 : 363698007 = << 123037004';

describe('SetCache', () => {
  const saved = settings.setCacheMB;
  afterEach(() => { settings.setCacheMB = saved; });
  const bm = (n) => new RoaringBitmap32(Array.from({ length: n }, (_, i) => i * 3));

  test('keeps sets frozen, least recently used dropped first, within setCacheMB', () => {
    const c = new SetCache();
    // room for three sets of 100 bytes (each counted with what its entry costs: entryCost)
    settings.setCacheMB = 3 * entryCost('1:a', 100) / 1048576;
    const a = c.put('1:a', bm(10), 100);
    expect(a.isFrozen).toBe(true);
    expect(() => a.add(99999)).toThrow(/frozen/);
    c.put('1:b', bm(10), 100);
    c.put('1:c', bm(10), 100);
    expect(c.get('1:a')).toBe(a); // most recently used now
    c.put('1:d', bm(10), 100);
    expect(c.get('1:b')).toBeUndefined();
    expect(c.get('1:a')).toBe(a);
    expect(c.bytes).toBe(3 * entryCost('1:a', 100));
    expect(c.stats.evictions).toBe(1);
  });

  test('one bigger than the bound, or with setCacheMB 0, is not kept (nor frozen)', () => {
    const c = new SetCache();
    settings.setCacheMB = entryCost('1:x', 100) / 1048576;
    const big = c.put('1:x', bm(10), 101);
    expect(big.isFrozen).toBe(false);
    expect(c.size).toBe(0);
    settings.setCacheMB = 0;
    c.put('1:y', bm(1), 1);
    expect(c.size).toBe(0);
    expect(c.stats.uncached).toBe(2);
  });

  // a key with no set in the file is kept as the empty set, 16 bytes: a million of them were counted
  // as 15 MB and held 150 MB of the heap
  test('an entry is counted with what keeping it costs, so small sets cannot outgrow the bound', () => {
    const c = new SetCache();
    settings.setCacheMB = 1;
    const empty = new RoaringBitmap32();
    for (let i = 0; i < 50000; i++) c.put('1:7:5:' + i + ':0', empty, 16);
    expect(c.bytes).toBeLessThanOrEqual(1048576);
    // (16 bytes each would be 65,536 of them in 1 MB: all 50,000 kept)
    expect(c.size).toBeLessThan(10000);
    expect(c.size * entryCost('1:7:5:49999:0', 16)).toBeGreaterThan(1048576 - 2 * entryCost('1:7:5:49999:0', 16));
  });

  // dropping the oldest by iterating the Map from its start walked over every entry deleted before
  // it: each put into a full cache took longer than the last (20,000 puts: 90 ms, then 630 ms and
  // climbing), and a request reading 340,000 sets after one that filled the cache timed out
  test('adding to a full cache costs the same however many have been dropped before', () => {
    const c = new SetCache();
    settings.setCacheMB = 8;
    const empty = new RoaringBitmap32();
    let k = 0;
    while (c.stats.evictions === 0) c.put('a:' + (k++), empty, 16);
    const full = c.size;
    const round = () => {
      const t = performance.now();
      for (let i = 0; i < 20000; i++) c.put('b:' + (k++), empty, 16);
      return performance.now() - t;
    };
    const first = round();
    let last = 0;
    for (let i = 0; i < 12; i++) last = round();
    expect(c.size).toBeLessThanOrEqual(full + 1);
    // (it grew sevenfold in five rounds; the margin is for a busy machine)
    expect(last).toBeLessThan(Math.max(first * 4, 50));
  });

  test('the order sets are dropped in follows their use, through gets and replacements', () => {
    const c = new SetCache();
    settings.setCacheMB = 3 * entryCost('1:a', 10) / 1048576;
    c.put('1:a', bm(1), 10);
    c.put('1:b', bm(1), 10);
    c.put('1:c', bm(1), 10);
    c.get('1:a');
    c.put('1:b', bm(2), 10); // replaced: most recently used
    c.put('1:d', bm(1), 10); // c goes
    expect([...c.entries.keys()].sort()).toEqual(['1:a', '1:b', '1:d']);
    c.put('1:e', bm(1), 10); // a goes
    expect([...c.entries.keys()].sort()).toEqual(['1:b', '1:d', '1:e']);
    expect(c.get('1:b').size).toBe(2);
    c.dropStore(1);
    expect([c.size, c.bytes, c.oldest, c.newest]).toEqual([0, 0, null, null]);
  });

  test('a file\'s sets go when it is closed; clear', () => {
    const c = new SetCache();
    settings.setCacheMB = 1;
    c.put('7:a', bm(2), 10);
    c.put('7:b', bm(2), 10);
    c.put('8:a', bm(2), 10);
    c.dropStore(7);
    expect([c.size, c.bytes]).toEqual([1, entryCost('8:a', 10)]);
    expect(c.clear()).toBe(1);
    expect([c.size, c.bytes]).toEqual([0, 0]);
  });
});

describe('sqlite-v2 SNOMED CT: sets kept between requests, long reads in pieces', () => {
  let dir;
  let op;
  let factory;
  const saved = { ...settings };

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-set-cache-'));
    op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    fs.renameSync(await importSnomedTestEdition(dir), path.join(dir, 't.db'));
    factory = await loadSqliteV2Factory(op.i18n, path.join(dir, 't.db'));
  }, 180000);

  afterAll(() => {
    if (factory) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  afterEach(() => {
    Object.assign(settings, saved);
    jest.restoreAllMocks();
  });

  /** the codes an ECL filter selects, in the provider's order; and how often the request paused */
  async function ecl(text) {
    const pause = jest.spyOn(op, 'checkAndYield');
    try {
      const p = await factory.build(op, []);
      const prep = await p.getPrepContext(true, null);
      await p.filter(prep, true, 'constraint', '=', text);
      const sets = await p.executeFilters(prep);
      const out = [];
      while (await p.filterMore(prep, sets[0])) out.push(await p.code(await p.filterConcept(prep, sets[0])));
      return { codes: out, pauses: pause.mock.calls.length };
    } finally {
      pause.mockRestore();
    }
  }

  test('an attribute\'s value sets are read in pieces, with a pause between, and the answer is the same', async () => {
    const propIn = jest.spyOn(Evaluator.prototype, '_propIn');
    // this edition's 2,286 concepts are few enough that the planner probes the candidates' links
    // (PROBE_MAX) rather than reading the value sets; a full edition's are not: read them, as there
    const isFree = Evaluator.prototype.isFree;
    jest.spyOn(Evaluator.prototype, 'isFree').mockImplementation(function (node) { return node.t === 'propIn' || isFree.call(this, node); });
    settings.propInChunk = 100000;
    setCache.clear();
    const whole = await ecl(REFINEMENT);
    expect(propIn).toHaveBeenCalled();
    expect(whole.codes.length).toBeGreaterThan(1);
    settings.propInChunk = 2;
    setCache.clear();
    const pieces = await ecl(REFINEMENT);
    expect(pieces.codes).toEqual(whole.codes);
    expect(pieces.pauses).toBeGreaterThan(whole.pauses);
  });

  test('the sets read by one request are kept for the next: it reads none of them again', async () => {
    setCache.clear();
    const readSets = jest.spyOn(factory.store, '_readSets');
    const first = await ecl(REFINEMENT);
    const reads = readSets.mock.calls.length;
    expect(reads).toBeGreaterThan(0);
    expect(setCache.size).toBeGreaterThan(0);
    // another variant over the same values (as the client's were): no set read from the file
    const variant = await ecl(REFINEMENT.replace('<< 123037004', '(<< 123037004 MINUS 123037004)'));
    expect(readSets.mock.calls.length).toBe(reads);
    for (const code of variant.codes) expect(first.codes).toContain(code);
    // and the same again: the same answer
    expect((await ecl(REFINEMENT)).codes).toEqual(first.codes);
    expect(readSets.mock.calls.length).toBe(reads);
    // what is kept is frozen
    const kept = factory.store.active();
    expect(kept.isFrozen).toBe(true);
    expect(() => kept.add(1)).toThrow(/frozen/);
  });

  test('with setCacheMB 0 each request reads them again, with the same answer', async () => {
    setCache.clear();
    settings.setCacheMB = 0;
    const readSets = jest.spyOn(factory.store, '_readSets');
    const first = await ecl(REFINEMENT);
    const reads = readSets.mock.calls.length;
    const second = await ecl(REFINEMENT);
    expect(readSets.mock.calls.length).toBe(2 * reads);
    expect(second.codes).toEqual(first.codes);
    expect(setCache.size).toBe(0);
  });

  test('a store\'s kept sets go when it is closed', async () => {
    setCache.clear();
    await ecl(REFINEMENT);
    const n = setCache.size;
    expect(n).toBeGreaterThan(0);
    const other = await loadSqliteV2Factory(op.i18n, path.join(dir, 't.db'));
    other.store.getSet(KIND.active, 0, 0);
    expect(setCache.size).toBe(n + 1);
    other.store.close();
    expect(setCache.size).toBe(n);
  });

  test('prefetchCodes reads the listed codes in pieces, with a pause between: the same concepts', async () => {
    const p = await factory.build(op, []);
    const codes = (await ecl('< 138875005')).codes.slice(0, 40);
    expect(codes.length).toBe(40);
    const read = async (chunk) => {
      settings.prefetchChunk = chunk;
      const pause = jest.spyOn(op, 'checkAndYield');
      try {
        const got = await p.prefetchCodes([...codes, 'not-a-code', codes[0]], true);
        return { ids: [...got.ids.entries()], concepts: got.concepts.size, pauses: pause.mock.calls.length };
      } finally {
        pause.mockRestore();
      }
    };
    const whole = await read(1000);
    const pieces = await read(7);
    expect(pieces.ids).toEqual(whole.ids);
    expect(pieces.concepts).toBe(40);
    expect(whole.pauses).toBe(0);
    expect(pieces.pauses).toBe(Math.ceil(41 / 7) - 1);
  });
});
