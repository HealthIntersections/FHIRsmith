/**
 * Tests for local, order-preserving TX HTTP runtime optimizations:
 *  1. Bounded Accept-header negotiation memo (tx/library/accept.js)
 *  2. Skipping Express's req.query getter when the request URL has no query string
 *  3. Installing guarded express.urlencoded and trailing-slash redirect once per Express app
 *  4. Synchronous anonymous fast path in TXModule.checkLoginFast
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { FHIR_RAW_JSON_TYPES } = require('../../library/server/body-limit');
const {
  negotiateFormat,
  jsonAcceptable,
  ACCEPT_CACHE_MAX_ENTRIES,
  ACCEPT_CACHE_MAX_HEADER_LEN
} = require('../../tx/library/accept');
const { auth, setupAuth, makeUser, tokenFor } = require('../helpers/auth');

const LIBRARY = path.join(__dirname, 'fixtures', 'test-library.yaml');

describe('Accept negotiation memo and no-query-string fast path', () => {
  test('memoizes pure Accept headers and returns frozen result objects', () => {
    const req1 = { url: '/CodeSystem/$validate-code', headers: { accept: 'application/fhir+json;q=0.9, application/fhir+xml;q=0.5' } };
    const req2 = { url: '/ValueSet/$expand', headers: { accept: 'application/fhir+json;q=0.9, application/fhir+xml;q=0.5' } };
    const first = negotiateFormat(req1);
    const second = negotiateFormat(req2);

    expect(first).toEqual({ kind: 'json', mime: 'application/fhir+json' });
    expect(second).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
  });

  test('explicit _format/format query or body overrides bypass the Accept memo', () => {
    const accept = 'application/fhir+json';
    const base = negotiateFormat({ url: '/metadata', headers: { accept } });
    expect(base).toEqual({ kind: 'json', mime: 'application/fhir+json' });

    expect(negotiateFormat({
      url: '/metadata?_format=xml',
      headers: { accept },
      query: { _format: 'xml' }
    })).toEqual({ kind: 'xml', mime: 'application/fhir+xml' });

    expect(negotiateFormat({
      url: '/metadata?format=html',
      headers: { accept },
      query: { format: 'html' }
    })).toEqual({ kind: 'html', mime: 'text/html' });

    expect(negotiateFormat({
      url: '/CodeSystem/$lookup',
      headers: { accept },
      body: { _format: 'application/xml+fhir' }
    })).toEqual({ kind: 'xml', mime: 'application/xml+fhir' });

    // Base Accept memo entry remains intact
    expect(negotiateFormat({ url: '/metadata', headers: { accept } })).toBe(base);
  });

  test('does not cache Accept headers longer than ACCEPT_CACHE_MAX_HEADER_LEN', () => {
    const padding = 'application/x-pad;q=0.1, '.repeat(20);
    const longAccept = `${padding}application/fhir+xml`;
    expect(longAccept.length).toBeGreaterThan(ACCEPT_CACHE_MAX_HEADER_LEN);

    const a = negotiateFormat({ url: '/metadata', headers: { accept: longAccept } });
    const b = negotiateFormat({ url: '/metadata', headers: { accept: longAccept } });
    expect(a).toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
    expect(b).toEqual(a);
    expect(b).not.toBe(a);
  });

  test('bounds Accept cache size at ACCEPT_CACHE_MAX_ENTRIES', () => {
    const sentinel = 'application/fhir+json;v=sentinel-bound-test';
    const first = negotiateFormat({ url: '/metadata', headers: { accept: sentinel } });
    expect(negotiateFormat({ url: '/metadata', headers: { accept: sentinel } })).toBe(first);

    for (let i = 0; i <= ACCEPT_CACHE_MAX_ENTRIES; i++) {
      negotiateFormat({ url: '/metadata', headers: { accept: `application/fhir+json;v=fill-${i}` } });
    }

    const afterClear = negotiateFormat({ url: '/metadata', headers: { accept: sentinel } });
    expect(afterClear).toEqual(first);
    expect(afterClear).not.toBe(first);
  });

  test('skips req.query getter when req.url has no query string, reads it when present or url omitted', () => {
    let queryReads = 0;
    const noQueryReq = {
      url: '/CodeSystem/$validate-code',
      headers: { accept: 'application/fhir+xml, application/fhir+json' },
      get query() {
        queryReads++;
        return {};
      }
    };

    expect(negotiateFormat(noQueryReq)).toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
    expect(jsonAcceptable(noQueryReq)).toBe('application/fhir+json');
    expect(queryReads).toBe(0);

    const withQueryReq = {
      url: '/CodeSystem/$validate-code?_format=json',
      headers: { accept: 'application/fhir+xml' },
      get query() {
        queryReads++;
        return { _format: 'json' };
      }
    };
    expect(negotiateFormat(withQueryReq)).toEqual({ kind: 'json', mime: 'application/fhir+json' });
    expect(queryReads).toBe(1);

    // Synthetic unit-test request without req.url still honors req.query
    const noUrlReq = {
      headers: { accept: 'application/fhir+xml' },
      query: { _format: 'json' }
    };
    expect(negotiateFormat(noUrlReq)).toEqual({ kind: 'json', mime: 'application/fhir+json' });
  });
});

describe('TXModule per-app middleware dedup, query skip, and checkLoginFast', () => {
  let app;
  let txModule;
  let queryGetterCalls;
  let stackBeforeTx;

  beforeAll(async () => {
    queryGetterCalls = 0;
    app = express();
    app.use((req, res, next) => {
      const protoDesc = Object.getOwnPropertyDescriptor(express.request, 'query');
      if (protoDesc && protoDesc.get) {
        Object.defineProperty(req, 'query', {
          configurable: true,
          enumerable: true,
          get() {
            queryGetterCalls++;
            return protoDesc.get.call(this);
          }
        });
      }
      next();
    });
    app.use(express.raw({ type: FHIR_RAW_JSON_TYPES, limit: '50mb' }));
    app.use(express.json());

    stackBeforeTx = app.router.stack.length;

    txModule = new TXModule();
    await txModule.initialize({
      librarySource: LIBRARY,
      endpoints: [
        { path: '/r3', fhirVersion: '3.0', context: null },
        { path: '/r4', fhirVersion: '4.0', context: null },
        { path: '/r5', fhirVersion: '5.0', context: null }
      ]
    }, app);
  }, 180000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  test('installs urlencoded parser and trailing-slash redirect once across multiple endpoints', async () => {
    // 2 shared app middlewares (guarded urlencoded + trailing-slash redirect)
    // + 2 per endpoint (body-error handler + endpoint router) for 3 endpoints = 8 layers total.
    const addedLayers = app.router.stack.length - stackBeforeTx;
    expect(addedLayers).toBe(2 + 3 * 2);

    for (const ep of ['/r3', '/r4', '/r5']) {
      const redir = await request(app).get(ep);
      expect(redir.status).toBe(301);
      expect(redir.headers.location).toBe(`${ep}/`);
    }

    for (const ep of ['/r4', '/r5']) {
      const form = await request(app)
        .post(`${ep}/CodeSystem/$lookup`)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .set('Accept', 'application/fhir+json')
        .send('system=http://hl7.org/fhir/administrative-gender&code=male');
      expect(form.status).toBe(200);
      expect(form.body.resourceType).toBe('Parameters');
      expect(form.body.parameter.find(p => p.name === 'display').valueString).toBe('Male');
    }
  });

  test('skips req.query parsing on requests without a query string, validates when present', async () => {
    queryGetterCalls = 0;
    const post = await request(app)
      .post('/r5/CodeSystem/$validate-code')
      .set('Content-Type', 'application/fhir+json')
      .set('Accept', 'application/fhir+json')
      .send(JSON.stringify({
        resourceType: 'Parameters',
        parameter: [
          { name: 'url', valueUri: 'http://hl7.org/fhir/administrative-gender' },
          { name: 'code', valueCode: 'male' }
        ]
      }));
    expect(post.status).toBe(200);
    expect(post.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
    expect(queryGetterCalls).toBe(0);

    queryGetterCalls = 0;
    const badQuery = await request(app)
      .get('/r5/ValueSet/$expand?count=two')
      .set('Accept', 'application/fhir+json');
    expect(badQuery.status).toBe(400);
    expect(badQuery.body.resourceType).toBe('OperationOutcome');
    expect(queryGetterCalls).toBeGreaterThan(0);
  });

  test('checkLoginFast returns synchronous boolean for anonymous requests and Promise for credentialed requests', async () => {
    const anonCtx = {};
    const anonReq = {
      method: 'POST',
      url: '/CodeSystem/$validate-code',
      path: '/CodeSystem/$validate-code',
      originalUrl: '/r5/CodeSystem/$validate-code',
      headers: { accept: 'application/fhir+json' },
      txOpContext: anonCtx,
      get(name) {
        return this.headers[name.toLowerCase()];
      }
    };

    // With auth uninitialized: synchronous true
    const uninitResult = txModule.checkLoginFast(anonReq, {});
    expect(uninitResult).toBe(true);
    expect(anonCtx.loggedIn).toBe(false);

    // With auth initialized + loginForExpensive enabled
    setupAuth({ loginForExpensive: true, anonymousMaxRows: 3 });
    try {
      const user = await makeUser('fastcheck', 'a-long-enough-password');
      const token = tokenFor(user);

      // Anonymous JSON request: still synchronous true
      const syncJson = txModule.checkLoginFast(anonReq, {});
      expect(syncJson).toBe(true);
      expect(anonCtx.loggedIn).toBe(false);
      expect(anonReq.txLoginFor).toBe(true);

      // Anonymous XML-only request: synchronous false (401 refused)
      let refusedStatus = null;
      const xmlRes = {
        status(code) { refusedStatus = code; return this; },
        set() { return this; },
        setHeader() { return this; },
        type() { return this; },
        send() { return this; },
        json() { return this; }
      };
      const xmlReq = {
        method: 'GET',
        url: '/metadata',
        path: '/metadata',
        originalUrl: '/r5/metadata',
        headers: { accept: 'application/fhir+xml' },
        txOpContext: { id: 'tx-test' },
        get(name) {
          return this.headers[name.toLowerCase()];
        }
      };
      const syncXmlRefused = txModule.checkLoginFast(xmlReq, xmlRes);
      expect(syncXmlRefused).toBe(false);
      expect(refusedStatus).toBe(401);

      // Credentialed request (Bearer token): falls back to async checkLogin returning a Promise
      const authCtx = {};
      const authReq = {
        method: 'GET',
        url: '/metadata',
        path: '/metadata',
        originalUrl: '/r5/metadata',
        headers: {
          accept: 'application/fhir+xml',
          authorization: `Bearer ${token}`
        },
        txOpContext: authCtx,
        get(name) {
          return this.headers[name.toLowerCase()];
        }
      };
      const asyncResult = txModule.checkLoginFast(authReq, {});
      expect(typeof asyncResult.then).toBe('function');
      await expect(asyncResult).resolves.toBe(true);
      expect(authCtx.loggedIn).toBe(true);

      // Internal server header also takes async path and resolves loggedIn = true
      const internalCtx = {};
      const internalReq = {
        method: 'GET',
        url: '/metadata',
        path: '/metadata',
        originalUrl: '/r5/metadata',
        headers: {
          accept: 'application/fhir+json',
          ...auth.internalHeaders()
        },
        txOpContext: internalCtx,
        get(name) {
          return this.headers[name.toLowerCase()];
        }
      };
      const internalResult = txModule.checkLoginFast(internalReq, {});
      expect(typeof internalResult.then).toBe('function');
      await expect(internalResult).resolves.toBe(true);
      expect(internalCtx.loggedIn).toBe(true);
    } finally {
      auth.shutdown();
    }
  });
});
