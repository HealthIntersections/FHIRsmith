/**
 * The JSON of a large resource, with the JSON of its arrays kept in the XML cache for next time
 * (tx/json-serialise.js)
 */

const { resourceToJson, resourceToJsonParts } = require('../../tx/json-serialise');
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
      expect(parts.length).toBe(n < 2 ? 1 : n + 2);
    }
    // an entry first, and one that is null
    const odd = { entry: [{ a: 1 }, null, { b: [1, 2] }], resourceType: 'Bundle' };
    expect((await resourceToJsonParts(odd, cache)).join('')).toBe(JSON.stringify(odd));
  });

  test('anything else is one part, as resourceToJson gives', async () => {
    const r = resource();
    expect(await resourceToJsonParts(r, null)).toEqual([JSON.stringify(r)]);
    expect(await resourceToJsonParts([1, 2], null)).toEqual(['[1,2]']);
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
      expect(pauses).toBe(5);
      await expect(resourceToJsonParts(b, null, async () => {}, () => false)).rejects.toMatchObject({ abandoned: true });
    } finally {
      now.mockRestore();
    }
  });
});
