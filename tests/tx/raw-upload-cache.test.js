/**
 * Content-hashed raw JSON Parameters resource slice cache (tx/library/raw-upload-cache.js)
 * and shared CanonicalResource.expansionKeyHash WeakMap memo.
 */

const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const {
  RawUploadCache,
  getCachedWrapper,
  setCachedWrapper,
  locateParameterResourceSpans,
  parseParametersBufferAsync,
  DEFAULT_MAX_PREFIX_CANDIDATES
} = require('../../tx/library/raw-upload-cache');
const { parseJsonAsync } = require('../../library/fhir/json-async-parse');
const { CodeSystem } = require('../../tx/library/codesystem');
const ValueSet = require('../../tx/library/valueset');
const { ConceptMap } = require('../../tx/library/conceptmap');
const { CanonicalResource } = require('../../tx/library/canonical-resource');
const { TerminologyWorker } = require('../../tx/workers/worker');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');

function bigCodeSystem(tag = 'v1', count = 120) {
  return {
    resourceType: 'CodeSystem',
    url: `http://example.org/fhir/CodeSystem/raw-cache-${tag}`,
    version: '1.0.0',
    status: 'active',
    content: 'complete',
    concept: Array.from({ length: count }, (_, i) => ({
      code: `C${String(i).padStart(4, '0')}`,
      display: `Concept ${i} (${tag}) with "quotes" \\ backslash and Ünïcödé`
    }))
  };
}

function makeParamsBuffer(code, resources, { resourceFirst = false, urlParam = 'url' } = {}) {
  const parameter = [
    { name: urlParam, valueUri: resources[0].url },
    { name: 'code', valueCode: code }
  ];
  for (const res of resources) {
    parameter.push(resourceFirst
      ? { resource: res, name: 'tx-resource' }
      : { name: 'tx-resource', resource: res });
  }
  return Buffer.from(JSON.stringify({ resourceType: 'Parameters', parameter }), 'utf8');
}

describe('RawUploadCache LRU and byte budget', () => {
  test('enforces byte budget and evicts least recently used entries including prefix index', () => {
    const cache = new RawUploadCache({ budgetBytes: 250, maxEntries: 10 });
    const p1 = 'a'.repeat(64);
    const p2 = 'b'.repeat(64);
    const p3 = 'c'.repeat(64);
    expect(cache.put('5.0', 'h1', 100, p1, { id: 1 })).toBe(true);
    expect(cache.put('5.0', 'h2', 100, p2, { id: 2 })).toBe(true);
    // Touch h1 so h2 becomes LRU
    expect(cache.get('5.0', 'h1').r5Object).toEqual({ id: 1 });
    expect(cache.put('5.0', 'h3', 100, p3, { id: 3 })).toBe(true);
    expect(cache.size).toBe(2);
    expect(cache.bytes).toBe(200);
    expect(cache.get('5.0', 'h2')).toBeNull();
    expect(cache.candidatesForPrefix('5.0', Buffer.from(p2, 'latin1'), 0)).toBeNull();
    expect(cache.get('5.0', 'h1').r5Object).toEqual({ id: 1 });
    expect(cache.get('5.0', 'h3').r5Object).toEqual({ id: 3 });
  });

  test('enforces maxEntries and refuses entries larger than budgetBytes', () => {
    const cache = new RawUploadCache({ budgetBytes: 1000, maxEntries: 2 });
    const p = (ch) => ch.repeat(64);
    expect(cache.put('5.0', 'huge', 1001, p('z'), { id: 'huge' })).toBe(false);
    expect(cache.size).toBe(0);
    cache.put('5.0', 'h1', 100, p('a'), { id: 1 });
    cache.put('5.0', 'h2', 100, p('b'), { id: 2 });
    cache.put('5.0', 'h3', 100, p('c'), { id: 3 });
    expect(cache.size).toBe(2);
    expect(cache.get('5.0', 'h1')).toBeNull();
    expect(cache.clear()).toBe(200);
    expect(cache.size).toBe(0);
    expect(cache.bytes).toBe(0);
    expect(cache.candidatesForPrefix('5.0', Buffer.from(p('c'), 'latin1'), 0)).toBeNull();
  });
});

describe('parseParametersBufferAsync', () => {
  // tx.fhir.org, 2026-12: a $validate-code with many resources held the event loop for 1.3 s: those
  // under asyncParseBytes were parsed one after another with nothing else let run between them
  // tx.fhir.org, 2026-12: JSON.parse of one resource of nearly 10 MB (under asyncParseMB) held the
  // event loop for 1.3 s
  test('a resource of 1 MB or more is parsed a piece at a time, under asyncParseBytes too', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024, budgetBytes: 256 * 1024 * 1024 });
    const big = bigCodeSystem('big-slice', 12000);
    const small = bigCodeSystem('small-slice', 60);
    const buf = makeParamsBuffer('C0001', [big, small]);
    expect(Buffer.byteLength(JSON.stringify(big))).toBeGreaterThan(1024 * 1024);
    const { parseJsonAsync } = require('../../library/fhir/json-async-parse');
    const parseJson = jest.fn(parseJsonAsync);
    const r = await parseParametersBufferAsync(buf, { fhirVersion: '4.0.1', cache, parseJson, asyncParseBytes: 10 * 1024 * 1024 });
    expect(r).not.toBeNull();
    expect(r.body.parameter[2].resource.concept.length).toBe(12000);
    expect(r.body.parameter[3].resource.url).toBe(small.url);
    // the big one alone: the shell and the small one are under the thresholds
    expect(parseJson).toHaveBeenCalledTimes(1);
    expect(parseJson.mock.calls[0][0].length).toBeGreaterThan(1024 * 1024);
    // asyncParseMB 0 (never): JSON.parse, whatever the size
    const parseNever = jest.fn(parseJsonAsync);
    const again = await parseParametersBufferAsync(makeParamsBuffer('C0002', [bigCodeSystem('big-never', 12000)]), { fhirVersion: '4.0.1', cache, parseJson: parseNever });
    expect(again).not.toBeNull();
    expect(parseNever).not.toHaveBeenCalled();
  });

  test('a body of many resources lets other work run while they are worked through', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024, budgetBytes: 256 * 1024 * 1024, maxEntries: 10000 });
    const resources = Array.from({ length: 400 }, (_, i) => bigCodeSystem('many-' + i, 60));
    const buf = makeParamsBuffer('C0001', resources);
    const busy = (ms) => { const until = performance.now() + ms; while (performance.now() < until) { /* parsing */ } };
    const convertResource = async (obj) => { busy(1); return obj; };
    let pauses = 0;
    let longest = 0;
    let since = performance.now();
    const pause = () => new Promise((resolve) => setImmediate(() => {
      pauses++;
      resolve();
    }));
    const ticking = setInterval(() => {
      const now = performance.now();
      longest = Math.max(longest, now - since);
      since = now;
    }, 1);
    try {
      const r = await parseParametersBufferAsync(buf, { fhirVersion: '4.0.1', cache, convertResource, pause });
      expect(r).not.toBeNull();
      expect(r.body.parameter.length).toBe(402);
      expect(r.body.parameter[401].resource.url).toBe(resources[399].url);
    } finally {
      clearInterval(ticking);
    }
    // 400 ms of work, with a pause at least every 10 ms or so
    expect(pauses).toBeGreaterThanOrEqual(20);
    expect(longest).toBeLessThan(150);
  });

  test('reuses cached tx-resource across requests with different query codes (both key orders)', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024 });
    const cs = bigCodeSystem('reuse', 120);
    const buf1 = makeParamsBuffer('C0001', [cs]);
    const buf2 = makeParamsBuffer('C0099', [cs], { resourceFirst: true });

    const convertSpy = jest.fn(async (obj) => obj);
    const r1 = await parseParametersBufferAsync(buf1, { fhirVersion: '4.0.1', cache, convertResource: convertSpy });
    expect(r1).not.toBeNull();
    expect(r1.body.parameter[1].valueCode).toBe('C0001');
    expect(r1.body.parameter[2].resource.url).toBe(cs.url);
    expect(cache.misses).toBe(1);
    expect(cache.hits).toBe(0);
    expect(convertSpy).toHaveBeenCalledTimes(1);

    const r2 = await parseParametersBufferAsync(buf2, { fhirVersion: '4.0.1', cache, convertResource: convertSpy });
    expect(r2).not.toBeNull();
    expect(r2.body.parameter[1].valueCode).toBe('C0099');
    expect(r2.body.parameter[2].resource).toBe(r1.body.parameter[2].resource);
    expect(r2.preConverted.has(r2.body.parameter[2].resource)).toBe(true);
    expect(cache.hits).toBe(1);
    expect(cache.misses).toBe(1);
    expect(convertSpy).toHaveBeenCalledTimes(1);
  });

  test('changing a single character past the 64-byte prefix (same byte length) never serves stale data', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024 });
    const csA = bigCodeSystem('same', 120);
    const csB = structuredClone(csA);
    // Mutate a single byte near the very end while keeping identical prefix and exact same byte length
    csB.concept[csB.concept.length - 1].code = 'X0119';

    const bufA = makeParamsBuffer('C0001', [csA]);
    const bufB = makeParamsBuffer('C0001', [csB]);
    expect(bufA.length).toBe(bufB.length);

    const rA = await parseParametersBufferAsync(bufA, { fhirVersion: '5.0', cache });
    const rB = await parseParametersBufferAsync(bufB, { fhirVersion: '5.0', cache });
    expect(rA.body.parameter[2].resource).not.toBe(rB.body.parameter[2].resource);
    expect(rA.body.parameter[2].resource.concept[119].code).toBe('C0119');
    expect(rB.body.parameter[2].resource.concept[119].code).toBe('X0119');
    expect(cache.misses).toBe(2);
    expect(cache.hits).toBe(0);
  });

  test('isolates cached entries across FHIR versions', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024 });
    const cs = bigCodeSystem('ver', 120);
    const buf = makeParamsBuffer('C0001', [cs]);
    const r4 = await parseParametersBufferAsync(buf, { fhirVersion: '4.0.1', cache });
    const r5 = await parseParametersBufferAsync(buf, { fhirVersion: '5.0.0', cache });
    expect(r4.body.parameter[2].resource).not.toBe(r5.body.parameter[2].resource);
    expect(cache.size).toBe(2);
  });

  test('returns null (falls back to full parser & duplicate scanner) on duplicate keys anywhere or malformed JSON', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024 });
    const cs = bigCodeSystem('dup', 120);
    // Warm the cache with clean cs first
    const cleanBuf = makeParamsBuffer('C0001', [cs]);
    expect(await parseParametersBufferAsync(cleanBuf, { fhirVersion: '5.0', cache })).not.toBeNull();
    expect(cache.size).toBe(1);

    // 1. Duplicate key inside tx-resource (never cached, falls back)
    const dirtyCsJson = JSON.stringify(cs).replace('"status":"active"', '"status":"active","status":"draft"');
    const dirtyInnerBuf = Buffer.from(
      `{"resourceType":"Parameters","parameter":[{"name":"code","valueCode":"C0001"},{"name":"tx-resource","resource":${dirtyCsJson}}]}`,
      'utf8'
    );
    expect(await parseParametersBufferAsync(dirtyInnerBuf, { fhirVersion: '5.0', cache })).toBeNull();
    expect(cache.size).toBe(1);

    // 2. Duplicate key in outer Parameters shell (even when tx-resource is cached!)
    const dirtyOuterBuf = Buffer.from(
      `{"resourceType":"Parameters","resourceType":"Parameters","parameter":[{"name":"tx-resource","resource":${JSON.stringify(cs)}}]}`,
      'utf8'
    );
    expect(await parseParametersBufferAsync(dirtyOuterBuf, { fhirVersion: '5.0', cache })).toBeNull();

    // 3. Duplicate "resource" key inside parameter entry
    const dupResourceKeyBuf = Buffer.from(
      `{"resourceType":"Parameters","parameter":[{"name":"tx-resource","resource":${JSON.stringify(cs)},"resource":${JSON.stringify(cs)}}]}`,
      'utf8'
    );
    expect(locateParameterResourceSpans(dupResourceKeyBuf, { minSliceBytes: 1024 })).toBeNull();

    // 4. Malformed JSON inside tx-resource
    const badInnerJson = JSON.stringify(cs).replace('"status":"active"', '"status":broken');
    const badInnerBuf = Buffer.from(
      `{"resourceType":"Parameters","parameter":[{"name":"tx-resource","resource":${badInnerJson}}]}`,
      'utf8'
    );
    expect(await parseParametersBufferAsync(badInnerBuf, { fhirVersion: '5.0', cache })).toBeNull();

    // 5. Trailing garbage after root object
    const trailingBuf = Buffer.concat([cleanBuf, Buffer.from(' trailing')]);
    expect(locateParameterResourceSpans(trailingBuf, { minSliceBytes: 1024 })).toBeNull();
  });

  test('CanonicalResource shares expansionKeyHash across wrappers of the same cached jsonObj', () => {
    const json = bigCodeSystem('hash', 20);
    const cs1 = new CodeSystem(json, 'R5');
    const h1 = cs1.expansionKeyHash();
    const cs2 = new CodeSystem(json, 'R5');
    const spy = jest.spyOn(crypto, 'createHash');
    try {
      expect(cs2.expansionKeyHash()).toBe(h1);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    // Replacing jsonObj still recomputes
    cs2.jsonObj = bigCodeSystem('hash-other', 20);
    expect(cs2.expansionKeyHash()).not.toBe(h1);
    expect(cs2.expansionKeyHash()).toBe(CanonicalResource.computeExpansionKeyHash(cs2.jsonObj));
  });
});

describe('RawUploadCache cached immutable wrapper shells', () => {
  function makeDummyWorker(fhirVersion = '4.0.1') {
    const worker = new TerminologyWorker(null, null, { getFhirVersion: () => fhirVersion }, null, null);
    worker.checkAndYield = async () => {};
    return worker;
  }

  test('reuses prebuilt CodeSystem maps across requests with zero cross-request state leakage', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024 });
    const csRaw = bigCodeSystem('wrap-cs', 120);
    csRaw.caseSensitive = false;
    csRaw.concept[0].concept = [{ code: 'C0000-CHILD', display: 'Child concept' }];
    const buf1 = makeParamsBuffer('C0001', [csRaw]);
    const buf2 = makeParamsBuffer('C0050', [csRaw]);

    const r1 = await parseParametersBufferAsync(buf1, { fhirVersion: '4.0.1', cache });
    const r2 = await parseParametersBufferAsync(buf2, { fhirVersion: '4.0.1', cache });
    expect(r1.body.parameter[2].resource).toBe(r2.body.parameter[2].resource);

    const worker = makeDummyWorker('4.0.1');
    const createSpy = jest.spyOn(CodeSystem, 'createAsync');
    try {
      const w1 = await worker.wrapRawResourceAsync(r1.body.parameter[2].resource);
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(w1.conceptCount()).toBe(121);
      expect(w1.getConceptByCode('c0000-child').code).toBe('C0000-CHILD');
      expect(w1.getChildren('C0000')).toEqual(['C0000-CHILD']);
      expect(w1.vurl).toBe(`${csRaw.url}|${csRaw.version}`);

      // Simulate per-request / ResourceCache mutations on the first wrapper
      Object.defineProperty(w1, 'isCached', { value: true, enumerable: false, configurable: true, writable: true });
      w1.sourcePackage = 'pkg-request-1';
      w1.jsonObj = { resourceType: 'CodeSystem', url: 'http://mutated.example/cs' };

      // Second request gets a fresh wrapper shell sharing the exact prebuilt maps without re-indexing
      const w2 = await worker.wrapRawResourceAsync(r2.body.parameter[2].resource);
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(w2).not.toBe(w1);
      expect(w2.codeMap).toBe(w1.codeMap);
      expect(w2.codeMapNC).toBe(w1.codeMapNC);
      expect(w2.displayMap).toBe(w1.displayMap);
      expect(w2.parentToChildrenMap).toBe(w1.parentToChildrenMap);
      expect(w2.childToParentsMap).toBe(w1.childToParentsMap);
      expect(w2.conceptCount()).toBe(121);
      expect(w2.jsonObj).toBe(r2.body.parameter[2].resource);
      expect(w2.vurl).toBe(`${csRaw.url}|${csRaw.version}`);
      // Zero cross-request state leakage
      expect(w2.isCached).toBeUndefined();
      expect(w2.sourcePackage).toBeNull();
    } finally {
      createSpy.mockRestore();
    }

    // Clearing cache detaches the cached wrapper template
    cache.clear();
    expect(getCachedWrapper(r1.body.parameter[2].resource, '4.0.1')).toBeNull();
  });

  test('shares lazily built CodeSystem codeMapNC via cached template without tripping verifyImmutability', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024, verifyImmutability: true });
    // Supplement omitting caseSensitive defers codeMapNC until the first case-insensitive lookup
    const suppRaw = bigCodeSystem('lazy-nc-supp', 80);
    delete suppRaw.caseSensitive;
    suppRaw.content = 'supplement';
    suppRaw.supplements = 'http://example.org/fhir/CodeSystem/base-ci';

    const buf = makeParamsBuffer('C0001', [suppRaw]);
    const r1 = await parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache });
    expect(r1).not.toBeNull();

    const worker = makeDummyWorker('5.0');
    const w1 = await worker.wrapRawResourceAsync(r1.body.parameter[2].resource);
    expect(w1.codeMapNC).toBeUndefined();

    // Two shells cloned before any case-insensitive lookup both start with codeMapNC undefined
    const shell1 = await worker.wrapRawResourceAsync(r1.body.parameter[2].resource);
    const shell2 = await worker.wrapRawResourceAsync(r1.body.parameter[2].resource);
    expect(shell1.codeMapNC).toBeUndefined();
    expect(shell2.codeMapNC).toBeUndefined();

    // First case-insensitive lookup builds codeMapNC once on the cached template
    expect(shell1.getConceptByCode('c0005', false).code).toBe('C0005');
    expect(shell1.codeMapNC).toBeInstanceOf(Map);

    // Second shell (even though cloned before shell1 built it) reuses the exact same Map
    expect(shell2.hasCode('c0010', false)).toBe(true);
    expect(shell2.codeMapNC).toBe(shell1.codeMapNC);

    // A shell cloned after the lazy build inherits codeMapNC immediately
    const shell3 = await worker.wrapRawResourceAsync(r1.body.parameter[2].resource);
    expect(shell3.codeMapNC).toBe(shell1.codeMapNC);

    // Request 1's original wrapper also shares the template's codeMapNC
    expect(w1.getConceptByCode('c0020', false).code).toBe('C0020');
    expect(w1.codeMapNC).toBe(shell1.codeMapNC);

    // Building codeMapNC on the template never mutates the cached JSON object
    const r2 = await parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache });
    expect(r2.body.parameter[2].resource).toBe(r1.body.parameter[2].resource);
    expect(getCachedWrapper(r2.body.parameter[2].resource, '5.0', 'CodeSystem').codeMapNC).toBe(shell1.codeMapNC);

    // Also verify when request 1's wrapper triggers the lazy build first
    const supp2 = bigCodeSystem('lazy-nc-req1', 80);
    delete supp2.caseSensitive;
    supp2.content = 'supplement';
    supp2.supplements = 'http://example.org/fhir/CodeSystem/base-ci-2';
    const r3 = await parseParametersBufferAsync(makeParamsBuffer('C0001', [supp2]), { fhirVersion: '5.0', cache });
    const req1 = await worker.wrapRawResourceAsync(r3.body.parameter[2].resource);
    expect(req1.codeMapNC).toBeUndefined();
    expect(req1.getConceptByCode('c0001', false).code).toBe('C0001');
    const req2 = await worker.wrapRawResourceAsync(r3.body.parameter[2].resource);
    expect(req2.codeMapNC).toBe(req1.codeMapNC);
  });

  test('reuses ValueSet and ConceptMap cached wrapper shells without leaking per-request flags', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 512, minSliceBytes: 512 });
    const vsRaw = {
      resourceType: 'ValueSet',
      url: 'http://example.org/fhir/ValueSet/raw-wrap-vs',
      version: '1.0.0',
      status: 'active',
      expansion: {
        timestamp: '2026-01-01T00:00:00Z',
        contains: Array.from({ length: 40 }, (_, i) => ({
          system: 'http://example.org/cs',
          code: `V${i}`,
          display: `Value ${i}`
        }))
      }
    };
    const cmRaw = {
      resourceType: 'ConceptMap',
      url: 'http://example.org/fhir/ConceptMap/raw-wrap-cm',
      version: '1.0.0',
      status: 'active',
      group: [{
        source: 'http://example.org/src',
        target: 'http://example.org/tgt',
        element: Array.from({ length: 30 }, (_, i) => ({
          code: `S${i}`,
          target: [{ code: `T${i}`, relationship: 'equivalent' }]
        }))
      }]
    };
    const buf = makeParamsBuffer('V1', [vsRaw, cmRaw]);
    const parsed = await parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache });
    const worker = makeDummyWorker('5.0');

    const vs1 = await worker.wrapRawResourceAsync(parsed.body.parameter[2].resource);
    expect(vs1).toBeInstanceOf(ValueSet);
    expect(vs1.conceptCount()).toBe(40);
    Object.defineProperty(vs1, 'isCached', { value: true, enumerable: false, configurable: true, writable: true });
    vs1.isContained = true;
    vs1.container = vs1;

    const vs2 = await worker.wrapRawResourceAsync(parsed.body.parameter[2].resource);
    expect(vs2).toBeInstanceOf(ValueSet);
    expect(vs2).not.toBe(vs1);
    expect(vs2.jsonObj).toBe(vs1.jsonObj);
    expect(vs2.conceptCount()).toBe(40);
    expect(vs2.vurl).toBe('http://example.org/fhir/ValueSet/raw-wrap-vs|1.0.0');
    expect(vs2.isCached).toBeUndefined();
    expect(vs2.isContained).toBeUndefined();
    expect(vs2.container).toBeUndefined();

    const cm1 = await worker.wrapRawResourceAsync(parsed.body.parameter[3].resource);
    expect(cm1).toBeInstanceOf(ConceptMap);
    expect(cm1.conceptCount()).toBe(60);
    Object.defineProperty(cm1, 'isCached', { value: true, enumerable: false, configurable: true, writable: true });

    const cm2 = await worker.wrapRawResourceAsync(parsed.body.parameter[3].resource);
    expect(cm2).toBeInstanceOf(ConceptMap);
    expect(cm2).not.toBe(cm1);
    expect(cm2.jsonObj).toBe(cm1.jsonObj);
    expect(cm2.conceptCount()).toBe(60);
    expect(cm2.vurl).toBe('http://example.org/fhir/ConceptMap/raw-wrap-cm|1.0.0');
    expect(cm2.isCached).toBeUndefined();

    // Uncached plain objects are never attached
    const uncached = bigCodeSystem('uncached', 5);
    expect(setCachedWrapper(uncached, new CodeSystem(uncached, 'R5'))).toBe(false);
    expect(getCachedWrapper(uncached, 'R5')).toBeNull();
  });

  test('verifyImmutability debug guard detects mutation of a cached resource on next reuse', async () => {
    // Off by default
    expect(new RawUploadCache().verifyImmutability).toBe(false);

    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 1024, verifyImmutability: true });
    const cs = bigCodeSystem('immut', 60);
    const buf = makeParamsBuffer('C0001', [cs]);

    const first = await parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache });
    expect(first).not.toBeNull();
    // Unmodified reuse passes cleanly
    const second = await parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache });
    expect(second.body.parameter[2].resource).toBe(first.body.parameter[2].resource);

    // Attach wrapper template, then deliberately mutate the shared cached object
    const worker = makeDummyWorker('5.0');
    const wrapped = await worker.wrapRawResourceAsync(first.body.parameter[2].resource);
    expect(wrapped).toBeInstanceOf(CodeSystem);

    first.body.parameter[2].resource.concept[0].display = 'CORRUPTED';

    // Both RawUploadCache reuse and cached wrapper retrieval throw immediately
    await expect(parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache }))
      .rejects.toThrow(/RawUploadCache immutability violation/);
    expect(() => getCachedWrapper(first.body.parameter[2].resource, '5.0', 'CodeSystem'))
      .toThrow(/RawUploadCache immutability violation/);
  });

  test('parses large outer shell asynchronously via parseJsonAsync above asyncParseBytes', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 1024, minSliceBytes: 4096 });
    const bigCs = bigCodeSystem('async-shell', 100); // > 8 KB slice
    // One large cached resource + many small (<4 KB) parameters so stripped outer shell > 4 KB
    const params = [
      { name: 'url', valueUri: bigCs.url },
      { name: 'code', valueCode: 'C0001' },
      { name: 'tx-resource', resource: bigCs },
      ...Array.from({ length: 120 }, (_, i) => ({
        name: 'tx-resource',
        resource: { resourceType: 'ValueSet', url: `http://example.org/vs/small-${i}`, status: 'active' }
      }))
    ];
    const buf = Buffer.from(JSON.stringify({ resourceType: 'Parameters', parameter: params }), 'utf8');

    const parseCalls = [];
    const spyParseJson = async (text, opts) => {
      parseCalls.push({ len: text.length, opts });
      return parseJsonAsync(text, opts);
    };

    // Shell exceeds asyncParseBytes (2048): must route through parseJsonAsync
    const res1 = await parseParametersBufferAsync(buf, {
      fhirVersion: '5.0',
      cache,
      parseJson: spyParseJson,
      asyncParseBytes: 2048
    });
    expect(res1).not.toBeNull();
    expect(res1.body.parameter).toHaveLength(123);
    expect(parseCalls.length).toBeGreaterThanOrEqual(1);
    expect(parseCalls[0].opts).toEqual({ duplicates: true });

    // Second call hits cache for bigCs while still parsing the large outer shell asynchronously
    parseCalls.length = 0;
    const res2 = await parseParametersBufferAsync(buf, {
      fhirVersion: '5.0',
      cache,
      parseJson: spyParseJson,
      asyncParseBytes: 2048
    });
    expect(res2).not.toBeNull();
    expect(res2.body.parameter[2].resource).toBe(res1.body.parameter[2].resource);
    expect(parseCalls).toHaveLength(1);

    // Duplicate key in a large async outer shell falls back cleanly to null
    const dupBuf = Buffer.from(
      buf.toString('utf8').replace('"name":"code"', '"name":"code","name":"code"'),
      'utf8'
    );
    const resDup = await parseParametersBufferAsync(dupBuf, {
      fhirVersion: '5.0',
      cache,
      parseJson: spyParseJson,
      asyncParseBytes: 2048
    });
    expect(resDup).toBeNull();
  });

  test('caps prefix-index SHA-256 candidates per slice to bound hash work under colliding prefixes', async () => {
    const cache = new RawUploadCache({ minBodyBytes: 512, minSliceBytes: 512, maxPrefixCandidates: DEFAULT_MAX_PREFIX_CANDIDATES });
    // Build 15 distinct-length CodeSystems sharing the exact same first 64+ bytes
    const sharedPrefixUrl = 'http://example.org/fhir/CodeSystem/identical-prefix-collision-test-0001';
    const makeColliding = (extraPad) => ({
      resourceType: 'CodeSystem',
      url: sharedPrefixUrl,
      status: 'active',
      content: 'complete',
      concept: [
        { code: 'A', display: 'x'.repeat(600) },
        { code: 'B', display: 'y'.repeat(extraPad) }
      ]
    });

    // Populate 15 entries with different lengths under the same 64-byte prefix
    for (let i = 1; i <= 15; i++) {
      const cs = makeColliding(i * 50);
      const b = makeParamsBuffer('A', [cs]);
      const parsed = await parseParametersBufferAsync(b, { fhirVersion: '5.0', cache });
      expect(parsed).not.toBeNull();
    }
    expect(cache.size).toBe(15);

    // Craft a body sharing the exact same 64-byte prefix whose payload embeds `},` at all
    // 15 cached candidate lengths so every candidate passes the closing-brace/delimiter guard
    const candLengths = [...cache._entries.values()].map(e => e.rawLength).sort((a, b) => a - b);
    const baseHead = JSON.stringify({ resourceType: 'CodeSystem', url: sharedPrefixUrl, status: 'active', content: 'complete', concept: [{ code: 'A', display: '' }] });
    // Build a valid JSON CodeSystem whose string value contains `},` at each candidate end-1..end
    const targetLen = candLengths[candLengths.length - 1] + 200;
    const prefixStr = baseHead.slice(0, baseHead.indexOf('""') + 1); // up to opening quote of display
    const suffixStr = baseHead.slice(baseHead.indexOf('""') + 1);
    const chars = Array(targetLen - prefixStr.length - suffixStr.length).fill('z');
    for (const cLen of candLengths) {
      const rel = cLen - prefixStr.length;
      if (rel >= 1 && rel < chars.length) {
        chars[rel - 1] = '}';
        chars[rel] = ',';
      }
    }
    const hostileSlice = prefixStr + chars.join('') + suffixStr;
    // Sanity check it's valid JSON
    expect(JSON.parse(hostileSlice).resourceType).toBe('CodeSystem');
    const hostileBuf = Buffer.from(
      `{"resourceType":"Parameters","parameter":[{"name":"url","valueUri":"${sharedPrefixUrl}"},{"name":"tx-resource","resource":${hostileSlice}}]}`,
      'utf8'
    );

    const hashSpy = jest.spyOn(crypto, 'createHash');
    try {
      const out = await parseParametersBufferAsync(hostileBuf, { fhirVersion: '5.0', cache });
      expect(out).not.toBeNull();
      // At most DEFAULT_MAX_PREFIX_CANDIDATES prefix probes + 1 fallback slice hash
      expect(hashSpy.mock.calls.length).toBeLessThanOrEqual(DEFAULT_MAX_PREFIX_CANDIDATES + 1);
    } finally {
      hashSpy.mockRestore();
    }
  });

  test('holds >256 entries within the 64 MB byte budget (100% reuse for an IG-sized 350-resource upload)', async () => {
    const cache = new RawUploadCache();
    expect(cache.maxEntries).toBeGreaterThanOrEqual(16384);
    const pad = 'd'.repeat(4200);
    const resources = Array.from({ length: 350 }, (_, i) => ({
      resourceType: 'ValueSet',
      url: `http://example.org/fhir/ValueSet/ig-res-${i}`,
      version: '1.0.0',
      status: 'active',
      description: pad
    }));
    const buf = makeParamsBuffer('X', resources);
    const r1 = await parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache });
    expect(r1).not.toBeNull();
    expect(cache.size).toBe(350);
    expect(cache.misses).toBe(350);
    expect(cache.hits).toBe(0);

    const r2 = await parseParametersBufferAsync(buf, { fhirVersion: '5.0', cache });
    expect(r2).not.toBeNull();
    expect(cache.hits).toBe(350);
    expect(cache.misses).toBe(350);
  });
});

describe('HTTP integration: raw upload cache on /tx/r5/CodeSystem/$validate-code', () => {
  let app;
  let tx;

  beforeAll(async () => {
    const baseApp = await getTestApp();
    // Mirror server.js: application/fhir+json arrives as a raw Buffer at the tx router
    app = express();
    app.use(express.raw({ type: ['application/fhir+json', 'application/json+fhir'], limit: '50mb' }));
    app.use(baseApp);
    tx = getTxModule();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  test('reuses large tx-resource across application/fhir+json requests and rejects duplicates accurately', async () => {
    const cs = bigCodeSystem('http', 400); // > 40 KB raw JSON
    const raw1 = makeParamsBuffer('C0010', [cs]);
    const raw2 = makeParamsBuffer('C0350', [cs]);
    expect(raw1.byteLength).toBeGreaterThanOrEqual(tx.rawUploadCache.minBodyBytes);

    tx.rawUploadCache.clear();
    const beforeHits = tx.rawUploadCache.hits;
    const createSpy = jest.spyOn(CodeSystem, 'createAsync');
    try {
      const r1 = await request(app)
        .post('/tx/r5/CodeSystem/$validate-code')
        .set('Content-Type', 'application/fhir+json')
        .set('Accept', 'application/fhir+json')
        .send(raw1.toString('utf8'));
      expect(r1.status).toBe(200);
      expect(r1.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
      expect(r1.body.parameter.find(p => p.name === 'display').valueString).toContain('Concept 10 (http)');
      expect(createSpy).toHaveBeenCalledTimes(1);

      const r2 = await request(app)
        .post('/tx/r5/CodeSystem/$validate-code')
        .set('Content-Type', 'application/fhir+json')
        .set('Accept', 'application/fhir+json')
        .send(raw2.toString('utf8'));
      expect(r2.status).toBe(200);
      expect(r2.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
      expect(r2.body.parameter.find(p => p.name === 'display').valueString).toContain('Concept 350 (http)');
      expect(tx.rawUploadCache.hits).toBeGreaterThan(beforeHits);
      // Second request reuses cached CodeSystem wrapper without calling CodeSystem.createAsync again
      expect(createSpy).toHaveBeenCalledTimes(1);
    } finally {
      createSpy.mockRestore();
    }

    // Modifying a single character inside the tx-resource must reflect immediately (no stale hit)
    const csMod = structuredClone(cs);
    csMod.concept[350].display = csMod.concept[350].display.replace('Concept 350', 'Changed 350');
    const r3 = await request(app)
      .post('/tx/r5/CodeSystem/$validate-code')
      .set('Content-Type', 'application/fhir+json')
      .set('Accept', 'application/fhir+json')
      .send(makeParamsBuffer('C0350', [csMod]).toString('utf8'));
    expect(r3.status).toBe(200);
    expect(r3.body.parameter.find(p => p.name === 'display').valueString).toContain('Changed 350 (http)');

    // Duplicate key inside tx-resource must still return 400 OperationOutcome
    const dupCs = JSON.stringify(cs).replace('"code":"C0350"', '"code":"C0350","code":"C0350"');
    const dupBody = `{"resourceType":"Parameters","parameter":[{"name":"url","valueUri":"${cs.url}"},{"name":"code","valueCode":"C0350"},{"name":"tx-resource","resource":${dupCs}}]}`;
    const rDup = await request(app)
      .post('/tx/r5/CodeSystem/$validate-code')
      .set('Content-Type', 'application/fhir+json')
      .set('Accept', 'application/fhir+json')
      .send(dupBody);
    expect(rDup.status).toBe(400);
    expect(rDup.body.resourceType).toBe('OperationOutcome');
    expect(rDup.body.issue[0].expression[0]).toContain('parameter[2].resource.concept[350]');

    // Test setup (tests/tx/setup.js) turns on verifyImmutability and TXModule exposes the cache on /caches
    expect(tx.rawUploadCache.verifyImmutability).toBe(true);
    const report = tx.caches.report();
    const row = report.find(r => r.name === 'Uploaded inline resources (Parameters)');
    expect(row).toBeDefined();
    expect(row.heldUnit).toBe('MB');
    expect(row.entries).toBeGreaterThan(0);
    expect(row.limit).toContain('rawUploadCacheMB');
  }, 60000);
});
