/**
 * X-Cache-Added: every answer to a request with a client side cache (X-Cache-Id) says whether the
 * request added the resources it supplied to that cache - "true" (all of them are in it now) or
 * "false" (none were added) - whatever its status. A client keeping a record of what the cache holds
 * goes by this, not by the status: a 422 refusal (a resource sent again, a request too big for any
 * cache) adds nothing, while an operation that fails after the resources were added (an $expand of
 * a value set that can't be expanded) has added them. An answer without the header didn't come from
 * the server (a proxy's 502, say), and the client can't know. See "Knowing what a request added" in
 * the tools IG's terminology-caching page
 */

const express = require('express');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { preBodyMiddleware } = require('../../library/server/pre-body');

const VALIDATE = '/tx/r5/ValueSet/$validate-code';
const EXPAND = '/tx/r5/ValueSet/$expand';
const BATCH = '/tx/r5/ValueSet/$batch-validate-code';

const colorsCS = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cache-added-test/colors',
  version: '1.0.0',
  status: 'active',
  content: 'complete',
  concept: [
    { code: 'red', display: 'Red' },
    { code: 'green', display: 'Green' },
    { code: 'blue', display: 'Blue' }
  ]
};

const colorsVS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/cache-added-test/colors-vs',
  version: '1.0.0',
  status: 'active',
  compose: { include: [{ system: colorsCS.url }] }
};

// a value set from a code system that no one has: its $expand fails
const missingVS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/cache-added-test/missing-vs',
  version: '1.0.0',
  status: 'active',
  compose: { include: [{ system: 'http://example.org/cache-added-test/no-such-system' }] }
};

describe('X-Cache-Added', () => {
  let app;
  let cache;

  beforeAll(async () => {
    const txApp = await getTestApp();
    cache = getTxModule().endpoints.find(e => e.path === '/tx/r5').resourceCache;
    // as server.js: the checks made before the body is read, then the module
    app = express();
    app.use(preBodyMiddleware());
    app.use(txApp);
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  async function startCache(sealed = false) {
    const res = await request(app).post('/tx/r5/$cache-control').query({ mode: 'start' })
      .set('Accept', 'application/json').set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [{ name: 'sealed', valueBoolean: sealed }] });
    return res.body.parameter.find(p => p.name === 'cache-id').valueId;
  }

  function post(url, cid, parameter) {
    const r = request(app).post(url).set('Accept', 'application/json').set('Content-Type', 'application/json');
    if (cid) {
      r.set('x-cache-id', cid);
    }
    return r.send({ resourceType: 'Parameters', parameter });
  }

  const supplying = (cs = colorsCS) => [
    { name: 'tx-resource', resource: cs },
    { name: 'valueSet', resource: colorsVS },
    { name: 'coding', valueCoding: { system: colorsCS.url, code: 'red' } }
  ];
  const byUrl = [
    { name: 'url', valueString: colorsVS.url },
    { name: 'coding', valueCoding: { system: colorsCS.url, code: 'red' } }
  ];

  test('resources added to an unsealed cache: true', async () => {
    const cid = await startCache();
    const r = await post(VALIDATE, cid, supplying());
    expect(r.status).toBe(200);
    expect(r.headers['x-cache-added']).toBe('true');
  });

  test('resources the cache already holds, sent again (under the resend limit): true', async () => {
    const cid = await startCache();
    await post(VALIDATE, cid, supplying());
    const r = await post(VALIDATE, cid, supplying());
    expect(r.status).toBe(200);
    expect(r.headers['x-cache-added']).toBe('true');
  });

  test('a request that supplies nothing: false', async () => {
    const cid = await startCache();
    await post(VALIDATE, cid, supplying());
    const r = await post(VALIDATE, cid, byUrl);
    expect(r.status).toBe(200);
    expect(r.headers['x-cache-added']).toBe('false');
  });

  test('a sealed cache, which doesn\'t grow: false', async () => {
    const cid = await startCache(true);
    const r = await post(VALIDATE, cid, supplying());
    expect(r.status).toBe(200);
    expect(r.headers['x-cache-added']).toBe('false');
  });

  test('an operation that fails after the resources were added: true, whatever the status', async () => {
    const cid = await startCache();
    const r = await post(EXPAND, cid, [
      { name: 'tx-resource', resource: colorsCS },
      { name: 'valueSet', resource: missingVS }
    ]);
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.headers['x-cache-added']).toBe('true');
    expect(cache.heldConcepts(cid, colorsCS)).toBe(3);
  });

  test('a resource sent again over the resend limit (422 CACHE_RESOURCE_RESENT): false, and the others in the request are not added', async () => {
    const saved = [cache.maxResendConcepts, cache.resendCheckPrimary];
    try {
      cache.setResendLimit(2, false);
      const cid = await startCache();
      expect((await post(VALIDATE, cid, supplying())).status).toBe(200);
      const shadesCS = { ...colorsCS, url: 'http://example.org/cache-added-test/shades' };
      const r = await post(VALIDATE, cid, [
        { name: 'tx-resource', resource: colorsCS },
        { name: 'tx-resource', resource: shadesCS },
        { name: 'valueSet', resource: colorsVS },
        { name: 'coding', valueCoding: { system: colorsCS.url, code: 'red' } }
      ]);
      expect(r.status).toBe(422);
      expect(r.headers['x-cache-added']).toBe('false');
      expect(cache.heldConcepts(cid, shadesCS)).toBeNull();
    } finally {
      cache.setResendLimit(...saved);
    }
  });

  test('a request too big for any cache (422 CACHE_REQUEST_TOO_BIG): false', async () => {
    const saved = [cache.maxConceptsPerCache, cache.maxTotalConcepts];
    try {
      const cid = await startCache();
      cache.setLimits(2, Infinity);
      const r = await post(VALIDATE, cid, supplying());
      expect(r.status).toBe(422);
      expect(r.headers['x-cache-added']).toBe('false');
    } finally {
      cache.setLimits(...saved);
    }
  });

  test('a cache dropped because it grew too large (404): false', async () => {
    const saved = [cache.maxConceptsPerCache, cache.maxTotalConcepts];
    try {
      const cid = await startCache();
      cache.setLimits(4, Infinity);
      await post(VALIDATE, cid, supplying({ ...colorsCS, url: 'http://example.org/cache-added-test/shades' }));
      const r = await post(VALIDATE, cid, supplying());
      expect(r.status).toBe(404);
      expect(r.headers['x-cache-added']).toBe('false');
    } finally {
      cache.setLimits(...saved);
    }
  });

  test('a cache this server doesn\'t have, answered before the body is read (404): false', async () => {
    const r = await post(VALIDATE, 'no-such-cache', supplying());
    expect(r.status).toBe(404);
    expect(r.headers['x-cache-added']).toBe('false');
  });

  test('a $batch-validate-code that front-loads its resources: true', async () => {
    const cid = await startCache();
    const r = await post(BATCH, cid, [
      { name: 'tx-resource', resource: colorsCS },
      { name: 'valueSet', resource: colorsVS },
      { name: 'validation', resource: { resourceType: 'Parameters', parameter: [
        { name: 'coding', valueCoding: { system: colorsCS.url, code: 'red' } }
      ] } }
    ]);
    expect(r.status).toBe(200);
    expect(r.headers['x-cache-added']).toBe('true');
  });

  test('$cache-control on a cache (mode=check): false', async () => {
    const cid = await startCache();
    const r = await request(app).post('/tx/r5/$cache-control').query({ mode: 'check' })
      .set('Accept', 'application/json').set('Content-Type', 'application/json').set('x-cache-id', cid)
      .send({ resourceType: 'Parameters', parameter: [] });
    expect(r.status).toBe(200);
    expect(r.headers['x-cache-added']).toBe('false');
  });

  test('a request with no cache-id: no header', async () => {
    const r = await post(VALIDATE, null, supplying());
    expect(r.status).toBe(200);
    expect(r.headers['x-cache-added']).toBeUndefined();
  });
});
