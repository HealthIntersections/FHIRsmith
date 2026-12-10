/**
 * What an ECL expression evaluated to is kept for the process (tx/sct/ecl-memo.js), so a
 * client sending the same expression again and again (a type-ahead search on an implicit
 * fhir_vs=ecl/ value set) doesn't have it evaluated each time
 */

const { join } = require('node:path');
const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { OperationContext } = require('../../tx/operation-context');
const { EclResultMemo, eclResultMemo, sortedHas } = require('../../tx/sct/ecl-memo');
const { TestUtilities } = require('../test-utilities');

describe('EclResultMemo', () => {
  const plain = (n, start = 0) => ({ descendants: Array.from({ length: n }, (_, i) => start + n - i), eclAst: { n } });

  test('keeps a plain list of concepts, in order, and sorted', () => {
    const memo = new EclResultMemo(100);
    const entry = memo.offer('a', plain(5));
    expect(Array.from(entry.descendants)).toEqual([5, 4, 3, 2, 1]);
    expect(Array.from(entry.sorted)).toEqual([1, 2, 3, 4, 5]);
    expect(memo.get('a')).toBe(entry);
    expect(memo.get('b')).toBeNull();
    expect(memo.total).toBe(5);
    expect(memo.hits).toBe(1);
  });

  test.each([
    ['a wildcard', { eclWildcard: true, descendants: [] }],
    ['a materialised wildcard', { iterationSensitive: true, descendants: [1, 2] }],
    ['a refset\'s members', { descendants: [], members: [{ ref: 1 }] }],
    ['a text search', { descendants: [], matches: [{ index: 1 }] }],
    ['nothing', null]
  ])('doesn\'t keep %s', (_, resolved) => {
    const memo = new EclResultMemo(100);
    expect(memo.offer('a', resolved)).toBeNull();
    expect(memo.size).toBe(0);
  });

  test('doesn\'t keep a list bigger than the limit', () => {
    const memo = new EclResultMemo(10);
    expect(memo.offer('a', plain(11))).toBeNull();
    expect(memo.offer('b', plain(10))).not.toBeNull();
    expect(memo.size).toBe(1);
  });

  test('lets the least recently used go to stay within the limit', () => {
    const memo = new EclResultMemo(10);
    memo.offer('a', plain(4));
    memo.offer('b', plain(4));
    memo.get('a');
    memo.offer('c', plain(4));
    expect(memo.get('b')).toBeNull();
    expect(memo.get('a')).not.toBeNull();
    expect(memo.get('c')).not.toBeNull();
    expect(memo.total).toBe(8);
  });

  test('no limit keeps them all; clear lets them all go', () => {
    const memo = new EclResultMemo(Infinity);
    memo.offer('a', plain(1000));
    memo.offer('a', plain(3));
    memo.offer('b', plain(2000));
    expect(memo.total).toBe(2003);
    expect(memo.clear()).toBe(2);
    expect(memo.size).toBe(0);
    expect(memo.total).toBe(0);
  });

  test('sortedHas', () => {
    const sorted = Uint32Array.from([2, 3, 5, 8, 13, 4000000000]);
    for (const v of [2, 3, 5, 8, 13, 4000000000]) {
      expect(sortedHas(sorted, v)).toBe(true);
    }
    for (const v of [0, 1, 4, 9, 14, 4000000001]) {
      expect(sortedHas(sorted, v)).toBe(false);
    }
    expect(sortedHas(new Uint32Array(0), 1)).toBe(false);
  });
});

describe('ECL results kept for the process', () => {
  const ECL = '<< 404684003 OR << 71388002';
  let provider;
  let max;

  beforeAll(async () => {
    const opContext = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const factory = new SnomedServicesFactory(opContext.i18n, join(__dirname, '../../tx/data/snomed-testing.cache'));
    provider = await factory.build(opContext, []);
    max = eclResultMemo.maxConcepts;
  });

  beforeEach(() => {
    eclResultMemo.maxConcepts = EclResultMemo.DEFAULT_MAX_CONCEPTS;
    eclResultMemo.clear();
  });

  afterAll(() => {
    eclResultMemo.maxConcepts = max;
    eclResultMemo.clear();
    if (provider) {
      provider.sct.close();
    }
  });

  async function prepare(expression) {
    const fc = await provider.getPrepContext(true);
    await provider.filter(fc, true, 'constraint', '=', expression);
    const [set] = await provider.executeFilters(fc);
    return { fc, set };
  }

  async function codes(expression) {
    const { fc, set } = await prepare(expression);
    const out = [];
    while (await provider.filterMore(fc, set)) {
      out.push(await provider.code(await provider.filterConcept(fc, set)));
    }
    return out;
  }

  test('the second request with an expression doesn\'t evaluate it, and gets the same concepts, in the same order', async () => {
    const spy = jest.spyOn(provider.sct, 'filterECL');
    try {
      const first = await codes(ECL);
      expect(first.length).toBeGreaterThan(1);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(eclResultMemo.size).toBe(1);
      expect(eclResultMemo.total).toBe(first.length);

      const second = await codes(ECL);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(second).toEqual(first);
      expect(eclResultMemo.hits).toBe(1);

      // written differently, it is another expression
      await codes(ECL.replace(' OR ', '  OR '));
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      spy.mockRestore();
    }
  });

  test('membership of a kept result is as before', async () => {
    eclResultMemo.maxConcepts = 0;
    const fresh = await prepare(ECL);
    expect(fresh.set._descSorted).toBeUndefined();
    eclResultMemo.maxConcepts = EclResultMemo.DEFAULT_MAX_CONCEPTS;
    await prepare(ECL);
    const kept = await prepare(ECL);
    expect(kept.set._descSorted).toBeInstanceOf(Uint32Array);

    const members = await codes(ECL);
    for (const code of [...members.slice(0, 20), '138875005', '123037004']) {
      const located = await provider.locate(code);
      const expected = members.includes(code);
      expect(await provider.filterCheck(fresh.fc, fresh.set, located.context)).toBe(expected);
      expect(await provider.filterCheck(kept.fc, kept.set, located.context)).toBe(expected);
      expect(!!(await provider.filterLocate(kept.fc, kept.set, code)) && typeof (await provider.filterLocate(kept.fc, kept.set, code)) !== 'string').toBe(expected);
    }
  });

  test('a result bigger than the limit is evaluated each time', async () => {
    eclResultMemo.maxConcepts = 1;
    const spy = jest.spyOn(provider.sct, 'filterECL');
    try {
      await codes(ECL);
      await codes(ECL);
      expect(spy).toHaveBeenCalledTimes(2);
      expect(eclResultMemo.size).toBe(0);
    } finally {
      spy.mockRestore();
    }
  });

  test('a wildcard is not kept', async () => {
    await codes('*');
    expect(eclResultMemo.size).toBe(0);
  });
});
