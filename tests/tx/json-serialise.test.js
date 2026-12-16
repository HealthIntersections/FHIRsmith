/**
 * The JSON of a large resource, with the JSON of its arrays kept in the XML cache for next time
 * (tx/json-serialise.js)
 */

const { resourceToJson, resourceToJsonParts, tryFastSmallJson } = require('../../tx/json-serialise');
const { XmlFragmentCache } = require('../../tx/xml/xml-fragment-cache');

const resource = () => ({
  resourceType: 'CodeSystem', id: 'cs', url: 'http://example.org/cs', missing: undefined,
  concept: Array.from({ length: 20 }, (_, i) => ({ code: 'c' + i, display: 'Concept ' + i })),
  expansion: { total: 2, contains: [{ code: 'a' }, { code: 'b' }] },
  meta: { tag: [{ code: 't' }] },
  count: 0, flag: false, nothing: null
});

describe('resourceToJson', () => {
  test('without a cache, it is JSON.stringify', () => {
    const r = resource();
    expect(resourceToJson(r, null)).toBe(JSON.stringify(r));
  });

  test('with a cache, the text is the same as JSON.stringify gives, key order included', () => {
    const r = resource();
    const cache = new XmlFragmentCache({ budgetBytes: 1e6, minMs: 0 });
    expect(resourceToJson(r, cache)).toBe(JSON.stringify(r));
    expect(resourceToJson(r, cache)).toBe(JSON.stringify(r));
    expect(resourceToJson(r, cache)).toBe(JSON.stringify(r));
  });

  test('an array expensive twice is kept, and served from the cache after that', () => {
    const r = resource();
    const cache = new XmlFragmentCache({ budgetBytes: 1e6, minMs: 0 });
    resourceToJson(r, cache);
    expect(cache.get(r.concept, 'json')).toBeNull();
    resourceToJson(r, cache);
    expect(cache.get(r.concept, 'json')).toBe(JSON.stringify(r.concept));
    expect(cache.get(r.expansion.contains, 'json')).toBe(JSON.stringify(r.expansion.contains));
    // what's kept is what's sent
    cache.put(r.concept, 'json', '["kept"]');
    expect(resourceToJson(r, cache)).toContain('"concept":["kept"]');
  });

  test('a cheap array is not kept', () => {
    const r = resource();
    const cache = new XmlFragmentCache({ budgetBytes: 1e6, minMs: 1e9 });
    resourceToJson(r, cache);
    resourceToJson(r, cache);
    expect(cache.size).toBe(0);
  });

  test('the JSON and the XML of the same array are kept apart', () => {
    const r = resource();
    const cache = new XmlFragmentCache({ budgetBytes: 1e6, minMs: 0 });
    cache.put(r.concept, 'concept|0', '<concept/>');
    resourceToJson(r, cache);
    resourceToJson(r, cache);
    expect(cache.get(r.concept, 'concept|0')).toBe('<concept/>');
    expect(cache.get(r.concept, 'json')).toBe(JSON.stringify(r.concept));
  });

  test('something with toJSON is left to JSON.stringify', () => {
    const r = { resourceType: 'X', toJSON: () => ({ replaced: true }) };
    const cache = new XmlFragmentCache({ budgetBytes: 1e6, minMs: 0 });
    expect(resourceToJson(r, cache)).toBe('{"replaced":true}');
  });
});

// tx.fhir.org, 2026-12: a search for CodeSystems, 200 a page, made a page of 89 MB and held the
// event loop for 3 seconds. A Bundle is made an entry at a time
describe('resourceToJsonParts', () => {
  const bundle = (n) => ({
    resourceType: 'Bundle', id: 'b', type: 'searchset', total: n, missing: undefined,
    link: [{ relation: 'self', url: 'http://x/CodeSystem' }],
    entry: Array.from({ length: n }, (_, i) => ({ fullUrl: 'http://x/CodeSystem/cs' + i, resource: { ...resource(), id: 'cs' + i }, search: { mode: 'match' } })),
    meta: { lastUpdated: '2026-12-01' }
  });

  test.each([null, 'cache'])('a Bundle: parts that join to what JSON.stringify gives (%s)', async (withCache) => {
    const cache = withCache ? new XmlFragmentCache({ budgetBytes: 1e6, minMs: 0 }) : null;
    for (const n of [0, 1, 2, 7]) {
      const b = bundle(n);
      const parts = await resourceToJsonParts(b, cache);
      expect(parts.join('')).toBe(JSON.stringify(b));
    }
    // an entry first, and one that is null
    const odd = { entry: [{ a: 1 }, null, { b: [1, 2] }], resourceType: 'Bundle' };
    expect((await resourceToJsonParts(odd, cache)).join('')).toBe(JSON.stringify(odd));
  });

  test('something small is one part; something not a resource is as resourceToJson gives', async () => {
    const r = resource();
    expect(await resourceToJsonParts(r, null)).toEqual([JSON.stringify(r)]);
    expect(await resourceToJsonParts([1, 2], null)).toEqual(['[1,2]']);
    expect(await resourceToJsonParts('x', null)).toEqual(['"x"']);
    const withToJson = { resourceType: 'X', toJSON: () => ({ replaced: true }) };
    expect(await resourceToJsonParts(withToJson, null)).toEqual(['{"replaced":true}']);
  });

  // tx.fhir.org, 2026-12: the whole of ICD-10-CM (28.7 MB of JSON, chapters, blocks and codes,
  // nested) held the event loop for 2.4-2.8 s
  const hierarchy = (chapters, blocks, codes) => ({
    resourceType: 'CodeSystem', id: 'icd', url: 'http://example.org/icd', count: chapters * blocks * codes,
    property: [{ code: 'p', type: 'string' }], skipped: undefined, fn: () => 1,
    concept: Array.from({ length: chapters }, (_, c) => ({
      code: 'C' + c, display: 'Chapter ' + c + ' "quoted" \u00e9',
      concept: Array.from({ length: blocks }, (_, b) => ({
        code: `C${c}B${b}`, property: [{ code: 'p', valueString: 'v' }], gone: undefined,
        concept: Array.from({ length: codes }, (_, i) => ({ code: `C${c}B${b}.${i}`, display: 'Code ' + i, designation: [] }))
      }))
    })),
    odd: [1, null, undefined, 'x', [2, 3], () => 1, { deep: Array.from({ length: 20 }, (_, i) => ({ i, a: Array(20).fill(i) })) }]
  });

  test.each([null, 'cache'])('a large resource with a hierarchy: parts that join to what JSON.stringify gives (%s)', async (withCache) => {
    const cache = withCache ? new XmlFragmentCache({ budgetBytes: 1e9, minMs: 0 }) : null;
    const r = hierarchy(20, 40, 50);
    const json = JSON.stringify(r);
    expect(json.length).toBeGreaterThan(2 * (1 << 20));
    for (let i = 0; i < 3; i++) {
      const parts = await resourceToJsonParts(r, cache);
      expect(parts.length).toBeGreaterThan(1);
      expect(parts.every(p => p.length <= 2 * (1 << 20))).toBe(true);
      expect(parts.join('')).toBe(json);
    }
    if (cache) {
      // kept after twice, as the pre-encoded UTF-8 Buffer parts it was written in, and used after that, and by resourceToJson
      const kept = cache.get(r.concept, 'json');
      expect(Array.isArray(kept)).toBe(true);
      expect(kept.every(p => Buffer.isBuffer(p))).toBe(true);
      expect(kept.join('')).toBe(JSON.stringify(r.concept));
      // exact UTF-8 byte count in cache (not UTF-16 character length)
      expect(kept.reduce((n, b) => n + b.length, 0)).toBe(Buffer.byteLength(JSON.stringify(r.concept), 'utf8'));
      const thirdParts = await resourceToJsonParts(r, cache);
      const thirdBuffers = thirdParts.filter(p => Buffer.isBuffer(p));
      expect(thirdBuffers.length).toBeGreaterThanOrEqual(kept.length);
      expect(kept.every(b => thirdBuffers.includes(b))).toBe(true);
      expect(resourceToJson(r, cache)).toBe(json);
      cache.put(r.concept, 'json', ['["kept",', '"parts"]']);
      expect((await resourceToJsonParts(r, cache)).join('')).toContain('"concept":["kept","parts"]');
    }
  });

  test('other work runs within a large resource, between its items, and it stops when no one wants it', async () => {
    const r = hierarchy(3, 4, 20);
    const now = jest.spyOn(performance, 'now');
    let t = 0;
    now.mockImplementation(() => (t += 30));
    try {
      let pauses = 0;
      const parts = await resourceToJsonParts(r, null, async () => {
        pauses++;
      });
      expect(parts.join('')).toBe(JSON.stringify(r));
      // at least once for each code
      expect(pauses).toBeGreaterThanOrEqual(3 * 4 * 20);
      await expect(resourceToJsonParts(r, null, async () => {}, () => false)).rejects.toMatchObject({ abandoned: true });
    } finally {
      now.mockRestore();
    }
  });

  test('other work runs between the entries, and it stops when no one wants it', async () => {
    const b = bundle(5);
    // every entry "takes a while"
    const now = jest.spyOn(performance, 'now');
    let t = 0;
    now.mockImplementation(() => (t += 30));
    try {
      let pauses = 0;
      const parts = await resourceToJsonParts(b, null, async () => {
        pauses++;
      });
      expect(parts.join('')).toBe(JSON.stringify(b));
      expect(pauses).toBeGreaterThanOrEqual(5);
      await expect(resourceToJsonParts(b, null, async () => {}, () => false)).rejects.toMatchObject({ abandoned: true });
    } finally {
      now.mockRestore();
    }
  });
});

describe('tryFastSmallJson', () => {
  test('matches JSON.stringify and resourceToJsonParts on small plain resources', async () => {
    const cache = new XmlFragmentCache({ budgetBytes: 1e6, minMs: 5 });
    const smallParams = {
      resourceType: 'Parameters',
      parameter: [
        { name: 'result', valueBoolean: true },
        { name: 'display', valueString: 'Example' }
      ]
    };
    const smallOutcome = {
      resourceType: 'OperationOutcome',
      issue: [{ severity: 'information', code: 'informational', diagnostics: 'ok' }]
    };

    for (const obj of [smallParams, smallOutcome]) {
      const fast = tryFastSmallJson(obj, cache);
      expect(fast).toBe(JSON.stringify(obj));
      expect(fast).toBe((await resourceToJsonParts(obj, cache)).join(''));
    }
  });

  test('falls back to null for Bundles, large arrays, toJSON, minMs <= 0, and cached fragments', () => {
    const cache = new XmlFragmentCache({ budgetBytes: 1e6, minMs: 5 });
    expect(tryFastSmallJson({ resourceType: 'Bundle', type: 'searchset', entry: [] }, cache)).toBeNull();
    expect(tryFastSmallJson({ resourceType: 'Parameters', parameter: [] }, new XmlFragmentCache({ budgetBytes: 1e6, minMs: 0 }))).toBeNull();
    expect(tryFastSmallJson({ resourceType: 'X', nested: { toJSON: () => ({ a: 1 }) } }, cache)).toBeNull();

    const large = {
      resourceType: 'ValueSet',
      expansion: { contains: Array.from({ length: 1200 }, (_, i) => ({ code: 'c' + i })) }
    };
    expect(tryFastSmallJson(large, cache)).toBeNull();

    const withCached = {
      resourceType: 'ValueSet',
      expansion: { contains: [{ code: 'a' }] }
    };
    cache.put(withCached.expansion.contains, 'json', '["cached"]');
    expect(tryFastSmallJson(withCached, cache)).toBeNull();
  });
});
