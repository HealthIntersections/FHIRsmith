const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const express = require('express');
const request = require('supertest');
const {
  DEFAULT_COOKIE_NAME,
  DEFAULT_CHALLENGE_TTL_SECONDS,
  DEFAULT_VERIFY_PATH,
  sha256FallbackBytes,
  hasLeadingZeroBits,
  deriveChallengeSecret,
  buildProtectedPathRegex,
  createChallengeToken,
  verifyChallengeSolution,
  createClearanceCookieValue,
  verifyClearanceCookieValue,
  parseCookieHeader,
  solveChallenge,
  wantsHtmlResponse,
  renderChallengePage,
  createHtmlBotChallenge
} = require('../../../library/security/html-bot-challenge');
const { checkParsedConfig, runCheck } = require('../../../library/server/config-check');

const TEST_SESSION_SECRET = 'test-shared-session-secret-for-html-bot-challenge-0123456789';
const TEST_SECRET = deriveChallengeSecret(TEST_SESSION_SECRET);

function extractToken(html) {
  const match = /var token = "([^"]+)";/.exec(html);
  return match ? match[1] : null;
}

function extractInlineScript(html) {
  const match = /<script>([\s\S]*?)<\/script>/.exec(html);
  return match ? match[1] : null;
}

function makeApp(challengeConfig, options = {}) {
  const app = express();
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  const hits = [];

  const opts = {
    txEndpoints: ['/r4', '/r5'],
    sessionSecret: TEST_SESSION_SECRET,
    ...options
  };
  app.use(createHtmlBotChallenge(challengeConfig, opts));

  const record = (label) => (req, res) => {
    hits.push({ label, method: req.method, path: req.path });
    if (wantsHtmlResponse(req)) {
      res.type('text/html').send(`<html><body>REAL:${label}</body></html>`);
    } else {
      res.type('application/fhir+json').json({ resourceType: 'Parameters', label });
    }
  };

  app.all('/', record('root'));
  app.all('/robots.txt', (req, res) => {
    hits.push({ label: 'robots', method: req.method, path: req.path });
    res.type('text/plain').send('User-agent: *\n');
  });
  app.all('/dashboard', record('dashboard'));
  app.all('/health', record('health'));
  app.all('/auth/login', record('auth-login'));
  app.all('/assets/css/bootstrap.css', (req, res) => {
    hits.push({ label: 'static', method: req.method, path: req.path });
    res.type('text/css').send('body{}');
  });
  app.all('/r5', record('r5-home'));
  app.all('/r5/', record('r5-home-slash'));
  app.all('/r4/ValueSet/:id/\\$expand', record('r4-vs-expand'));
  app.all('/r5/CodeSystem/\\$lookup', record('r5-lookup'));
  app.all('/r5/\\$closure', record('r5-closure'));
  app.all('/tx/r5/CodeSystem/\\$lookup', record('tx-r5-lookup'));
  app.all('/rest/r5/Patient/\\$everything', record('rest-everything'));
  app.all('/r4/ValueSet/:id', record('r4-vs-read'));
  app.all('/r5/CodeSystem/:id', record('r5-cs-read'));
  app.all('/r5/ConceptMap/:id', record('r5-cm-read'));
  app.all('/r5/CodeSystem', record('r5-cs-search'));
  app.all('/tx/r5/CodeSystem/:id', record('tx-r5-cs-read'));

  return { app, hits };
}

/**
 * Execute the challenge page's inline <script> in a minimal mocked browser context
 * to test solving, cookie reload-loop detection, sessionStorage fallback, and iframe handling.
 */
async function runChallengeScript(html, env = {}) {
  const script = extractInlineScript(html);
  expect(script).toBeTruthy();

  const statusEl = { textContent: '' };
  const retryEl = { hidden: true };
  const newTabEl = { hidden: true, href: '' };
  const elements = { status: statusEl, retry: retryEl, newtab: newTabEl };

  const reloads = [];
  const fetchCalls = [];
  const storageMap = env.storageMap || new Map();
  const sessionStorage = env.throwStorage
    ? {
      getItem: () => { throw new Error('SecurityError'); },
      setItem: () => { throw new Error('SecurityError'); },
      removeItem: () => { throw new Error('SecurityError'); }
    }
    : {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => { storageMap.set(k, String(v)); },
      removeItem: (k) => { storageMap.delete(k); }
    };

  const windowObj = {
    name: env.windowName || '',
    sessionStorage,
    location: {
      href: env.href || 'https://tx.example.org/r5/CodeSystem/$lookup?system=http://loinc.org&code=1',
      reload: () => { reloads.push(true); }
    },
    crypto: undefined // forces pure-JS sha256Fallback, fast and deterministic at low difficulty
  };
  windowObj.self = windowObj;
  windowObj.top = env.framed ? (env.crossOriginTop ? null : {}) : windowObj;
  if (env.crossOriginTop) {
    Object.defineProperty(windowObj, 'top', {
      get() { throw new Error('Blocked a frame with origin'); }
    });
  }

  const sandbox = {
    window: windowObj,
    document: { getElementById: (id) => elements[id] || null },
    navigator: { cookieEnabled: env.cookieEnabled !== undefined ? env.cookieEnabled : true },
    TextEncoder,
    Uint8Array,
    Int32Array,
    DataView,
    Promise,
    Date: env.nowMs !== undefined ? { now: () => env.nowMs } : Date,
    setTimeout,
    fetch: (url, opts) => {
      fetchCalls.push({ url, opts });
      return Promise.resolve({ ok: env.verifyOk !== false, status: env.verifyOk === false ? 403 : 200 });
    }
  };

  vm.runInNewContext(script, sandbox);
  // Allow solver microtasks + setTimeout(chunk, 0) + fetch promise chain to settle
  await new Promise(resolve => setTimeout(resolve, 40));

  return { statusEl, retryEl, newTabEl, reloads, fetchCalls, windowObj, storageMap };
}

describe('html-bot-challenge pure crypto and helpers', () => {
  test('sha256FallbackBytes matches Node crypto SHA-256 across edge lengths and UTF-8', () => {
    const inputs = [
      '',
      'a',
      'abc',
      'a'.repeat(55),
      'a'.repeat(56),
      'a'.repeat(63),
      'a'.repeat(64),
      'a'.repeat(65),
      'a'.repeat(128),
      'v1.abc123def456ghi789.1700000300.16.sig_value:42',
      'terminology café 日本語 🩺'
    ];
    for (const s of inputs) {
      const expected = crypto.createHash('sha256').update(s, 'utf8').digest('hex');
      const actual = Buffer.from(sha256FallbackBytes(Buffer.from(s, 'utf8'))).toString('hex');
      expect(actual).toBe(expected);
    }
  });

  test('hasLeadingZeroBits checks exact bit boundaries', () => {
    expect(hasLeadingZeroBits(Buffer.from([0xff, 0xff]), 0)).toBe(true);
    expect(hasLeadingZeroBits(Buffer.from([0x7f, 0xff]), 1)).toBe(true);
    expect(hasLeadingZeroBits(Buffer.from([0x80, 0xff]), 1)).toBe(false);
    expect(hasLeadingZeroBits(Buffer.from([0x0f, 0xff]), 4)).toBe(true);
    expect(hasLeadingZeroBits(Buffer.from([0x10, 0xff]), 4)).toBe(false);
    expect(hasLeadingZeroBits(Buffer.from([0x00, 0xff]), 8)).toBe(true);
    expect(hasLeadingZeroBits(Buffer.from([0x01, 0x00]), 8)).toBe(false);
    expect(hasLeadingZeroBits(Buffer.from([0x00, 0x0f, 0xff]), 12)).toBe(true);
    expect(hasLeadingZeroBits(Buffer.from([0x00, 0x10, 0x00]), 12)).toBe(false);
    expect(hasLeadingZeroBits(Buffer.from([0x00, 0x00, 0x7f]), 17)).toBe(true);
    expect(hasLeadingZeroBits(Buffer.from([0x00, 0x00, 0x80]), 17)).toBe(false);
  });

  test('deriveChallengeSecret derives a deterministic domain-separated 32-byte key from auth.sessionSecret', () => {
    const k1 = deriveChallengeSecret('shared-session-secret');
    const k2 = deriveChallengeSecret('shared-session-secret');
    const k3 = deriveChallengeSecret('different-session-secret');
    expect(Buffer.isBuffer(k1)).toBe(true);
    expect(k1.length).toBe(32);
    expect(k1.equals(k2)).toBe(true);
    expect(k1.equals(k3)).toBe(false);
    expect(k1.toString('utf8')).not.toBe('shared-session-secret');
  });

  test('buildProtectedPathRegex covers operations under configured TX endpoints and leaves resource reads and other modules untouched', () => {
    const re = buildProtectedPathRegex([{ path: '/tx/r5/' }, '/r4']);
    expect(re).toBeInstanceOf(RegExp);

    // Operations under configured endpoints -> matched
    for (const p of [
      '/tx/r5/CodeSystem/$lookup',
      '/tx/r5/CodeSystem/my-cs/$lookup',
      '/tx/r5/ValueSet/$expand',
      '/tx/r5/ValueSet/my-vs/$expand',
      '/tx/r5/ConceptMap/$translate',
      '/tx/r5/ValueSet/$validate-code',
      '/tx/r5/CodeSystem/$subsumes',
      '/tx/r5/ValueSet/$batch-validate-code',
      '/tx/r5/$closure',
      '/r4/CodeSystem/$lookup',
      '/r4/$versions'
    ]) {
      expect(re.test(p)).toBe(true);
    }

    // Resource reads, searches, landing pages, unconfigured endpoints, and other modules -> NOT matched
    for (const p of [
      '/tx/r5',
      '/tx/r5/',
      '/tx/r5/CodeSystem',
      '/tx/r5/CodeSystem/my-cs',
      '/tx/r5/ValueSet/my-vs',
      '/tx/r5/ConceptMap/my-cm',
      '/tx/r5/metadata',
      '/r4/CodeSystem/my-cs',
      '/r5/CodeSystem/$lookup',
      '/rest/r5/Patient/$everything',
      '/r40/CodeSystem/$lookup'
    ]) {
      expect(re.test(p)).toBe(false);
    }

    // Root endpoint ('/') matches root operations but not resource reads
    const rootRe = buildProtectedPathRegex(['/']);
    expect(rootRe.test('/CodeSystem/$lookup')).toBe(true);
    expect(rootRe.test('/$closure')).toBe(true);
    expect(rootRe.test('/CodeSystem/my-cs')).toBe(false);

    // No endpoints -> null
    expect(buildProtectedPathRegex([])).toBeNull();
    expect(buildProtectedPathRegex(undefined)).toBeNull();
  });

  test('challenge token issue, solve, and verification rejects tampering and expiry', () => {
    const now = 1700000000;
    const token = createChallengeToken({ secret: TEST_SECRET, difficulty: 8, ttlSeconds: 300, nowSeconds: now });
    const solution = solveChallenge(token, 8);

    expect(verifyChallengeSolution({ token, solution, secret: TEST_SECRET, nowSeconds: now + 10 }))
      .toEqual({ ok: true, difficulty: 8, expiresAt: now + 300 });

    // Expired
    expect(verifyChallengeSolution({ token, solution, secret: TEST_SECRET, nowSeconds: now + 301 }))
      .toEqual({ ok: false, reason: 'expired-token' });

    // Wrong secret
    expect(verifyChallengeSolution({ token, solution, secret: deriveChallengeSecret('other-secret'), nowSeconds: now }))
      .toEqual({ ok: false, reason: 'invalid-token' });

    // Tampered difficulty in token body
    const tampered = token.replace('.8.', '.1.');
    expect(verifyChallengeSolution({ token: tampered, solution, secret: TEST_SECRET, nowSeconds: now }))
      .toEqual({ ok: false, reason: 'invalid-token' });

    // Invalid solution format
    expect(verifyChallengeSolution({ token, solution: 'not-a-number', secret: TEST_SECRET, nowSeconds: now }))
      .toEqual({ ok: false, reason: 'invalid-solution-format' });
  });

  test('clearance cookie signing, verification, and parsing', () => {
    const now = 1700000000;
    const val = createClearanceCookieValue({ secret: TEST_SECRET, ttlSeconds: 3600, nowSeconds: now });
    expect(verifyClearanceCookieValue({ value: val, secret: TEST_SECRET, nowSeconds: now + 100 })).toBe(true);
    expect(verifyClearanceCookieValue({ value: val, secret: TEST_SECRET, nowSeconds: now + 3601 })).toBe(false);
    expect(verifyClearanceCookieValue({ value: val + 'x', secret: TEST_SECRET, nowSeconds: now })).toBe(false);
    expect(verifyClearanceCookieValue({ value: val, secret: deriveChallengeSecret('wrong-secret'), nowSeconds: now })).toBe(false);

    expect(parseCookieHeader(`a=1; ${DEFAULT_COOKIE_NAME}=${val}; b=2`, DEFAULT_COOKIE_NAME)).toBe(val);
    expect(parseCookieHeader('a=1; b=2', DEFAULT_COOKIE_NAME)).toBeNull();
  });
});

describe('html-bot-challenge middleware', () => {
  test('is disabled by default and passes all HTML requests straight through', async () => {
    const { app, hits } = makeApp({});
    const res = await request(app)
      .get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1234-5')
      .set('Accept', 'text/html')
      .expect(200);
    expect(res.text).toContain('REAL:r5-lookup');
    expect(hits).toHaveLength(1);
  });

  test('bypasses FHIR JSON/XML API clients, resource reads, searches, POSTs, and exempt/landing paths', async () => {
    const { app, hits } = makeApp({ enabled: true, difficulty: 8 });

    // FHIR JSON / XML / wildcard / missing Accept
    for (const accept of [
      'application/fhir+json',
      'application/json',
      'application/fhir+xml',
      'application/xml',
      '*/*',
      null
    ]) {
      const req = request(app).get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1');
      if (accept) {
        req.set('Accept', accept);
      }
      const res = await req.expect(200);
      expect(res.body.label).toBe('r5-lookup');
    }

    // Explicit _format=json / _format=xml even with Accept: text/html
    for (const fmt of ['json', 'xml', 'application/fhir+json']) {
      const res = await request(app)
        .get(`/r5/CodeSystem/$lookup?system=http://loinc.org&code=1&_format=${encodeURIComponent(fmt)}`)
        .set('Accept', 'text/html')
        .expect(200);
      expect(res.body.label).toBe('r5-lookup');
    }

    // Non-GET/HEAD methods bypass even with Accept: text/html
    const postRes = await request(app)
      .post('/r5/CodeSystem/$lookup')
      .set('Accept', 'text/html')
      .send({ resourceType: 'Parameters' })
      .expect(200);
    expect(postRes.text).toContain('REAL:r5-lookup');

    // Resource reads and searches must NOT be challenged so search engines can index resource pages
    for (const p of ['/r4/ValueSet/example', '/r5/CodeSystem/foo', '/r5/ConceptMap/bar', '/r5/CodeSystem?url=http://example.org']) {
      const res = await request(app).get(p).set('Accept', 'text/html').expect(200);
      expect(res.text).toContain('REAL:');
      expect(res.text).not.toContain('Checking your browser');
    }

    // Other modules and exempt/landing paths bypass
    for (const p of ['/', '/robots.txt', '/dashboard', '/health', '/auth/login', '/assets/css/bootstrap.css', '/r5', '/r5/', '/rest/r5/Patient/$everything']) {
      const res = await request(app).get(p).set('Accept', 'text/html').expect(200);
      expect(res.text).not.toContain('Checking your browser');
    }

    expect(hits.length).toBeGreaterThanOrEqual(23);
  });

  test('challenges unauthenticated HTML GET and HEAD to operations on configured TX endpoints', async () => {
    const { app, hits } = makeApp({ enabled: true, difficulty: 8 });

    const res = await request(app)
      .get('/r5/CodeSystem/$lookup?system=http://snomed.info/sct&code=40541001')
      .set('Accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8')
      .expect(200);

    expect(res.headers['content-type']).toMatch(/^text\/html/);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(res.text).toContain('<meta name="robots" content="noindex, nofollow"/>');
    expect(res.text).toContain('<noscript>');
    expect(res.text).toContain('application/fhir+json');
    expect(res.text).toContain('application/fhir+xml');
    expect(extractToken(res.text)).toBeTruthy();

    // Also challenges instance-level operations with explicit _format=html even with Accept: */*
    const fmtRes = await request(app)
      .get('/r4/ValueSet/example/$expand?_format=html')
      .set('Accept', '*/*')
      .expect(200);
    expect(fmtRes.headers['cache-control']).toBe('no-store');
    expect(extractToken(fmtRes.text)).toBeTruthy();

    // System-level operations ($closure) are challenged too
    const closureRes = await request(app)
      .get('/r5/$closure')
      .set('Accept', 'text/html')
      .expect(200);
    expect(extractToken(closureRes.text)).toBeTruthy();

    // HEAD is intercepted too without running backend
    const headRes = await request(app)
      .head('/r5/CodeSystem/$lookup?system=http://snomed.info/sct&code=40541001')
      .set('Accept', 'text/html')
      .expect(200);
    expect(headRes.headers['cache-control']).toBe('no-store');
    expect(headRes.headers['x-robots-tag']).toBe('noindex, nofollow');

    expect(hits).toHaveLength(0);
  });

  test('derives protected paths from custom TX mount points (e.g. /tx/r5) and supports protectedPathPattern override', async () => {
    const { app, hits } = makeApp({ enabled: true, difficulty: 4 }, { txEndpoints: ['/tx/r5'] });

    // /tx/r5 operation -> challenged
    const challenged = await request(app)
      .get('/tx/r5/CodeSystem/$lookup?system=http://loinc.org&code=1')
      .set('Accept', 'text/html')
      .expect(200);
    expect(extractToken(challenged.text)).toBeTruthy();

    // /tx/r5 resource read -> NOT challenged
    const readRes = await request(app)
      .get('/tx/r5/CodeSystem/my-id')
      .set('Accept', 'text/html')
      .expect(200);
    expect(readRes.text).toContain('REAL:tx-r5-cs-read');

    // Unconfigured /r5 operation and /rest/r5 operation -> NOT challenged
    const unconfigured = await request(app)
      .get('/r5/CodeSystem/$lookup')
      .set('Accept', 'text/html')
      .expect(200);
    expect(unconfigured.text).toContain('REAL:r5-lookup');

    const restRes = await request(app)
      .get('/rest/r5/Patient/$everything')
      .set('Accept', 'text/html')
      .expect(200);
    expect(restRes.text).toContain('REAL:rest-everything');
    expect(hits).toHaveLength(3);

    // Explicit protectedPathPattern override takes precedence
    const { app: overrideApp } = makeApp(
      { enabled: true, difficulty: 4, protectedPathPattern: '^/rest/r5/.+' },
      { txEndpoints: ['/tx/r5'] }
    );
    const overrideRes = await request(overrideApp)
      .get('/rest/r5/Patient/$everything')
      .set('Accept', 'text/html')
      .expect(200);
    expect(extractToken(overrideRes.text)).toBeTruthy();
  });

  test('end-to-end solve, verify, cookie issuance, cross-worker shared auth.sessionSecret, and expiry', async () => {
    let nowMs = 1700000000 * 1000;
    // Simulate separate worker and master processes sharing auth.sessionSecret
    const worker = makeApp(
      { enabled: true, difficulty: 8, cookieTtlSeconds: 3600 },
      { now: () => nowMs }
    );
    const master = makeApp(
      { enabled: true, difficulty: 8, cookieTtlSeconds: 3600 },
      { now: () => nowMs }
    );

    // 1. Worker issues challenge on HTML GET
    const challengeRes = await request(worker.app)
      .get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1234-5')
      .set('Accept', 'text/html')
      .expect(200);
    const token = extractToken(challengeRes.text);
    expect(token).toBeTruthy();
    expect(worker.hits).toHaveLength(0);

    // 2. Master verifies solution and issues clearance cookie
    const solution = solveChallenge(token, 8);
    const verifyRes = await request(master.app)
      .post(DEFAULT_VERIFY_PATH)
      .set('Content-Type', 'application/json')
      .send({ token, solution })
      .expect(200);
    expect(verifyRes.body).toEqual({ ok: true });
    expect(verifyRes.headers['cache-control']).toBe('no-store');

    const setCookies = verifyRes.headers['set-cookie'];
    expect(Array.isArray(setCookies)).toBe(true);
    const cookieHeader = setCookies[0];
    expect(cookieHeader).toContain(`${DEFAULT_COOKIE_NAME}=`);
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Lax');
    expect(cookieHeader).toContain('Path=/');
    expect(cookieHeader).toContain('Max-Age=3600');
    expect(cookieHeader).not.toContain('Secure');

    const cookiePair = cookieHeader.split(';')[0];

    // 3. Worker accepts clearance cookie issued by master -> real content!
    const okRes = await request(worker.app)
      .get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1234-5')
      .set('Accept', 'text/html')
      .set('Cookie', cookiePair)
      .expect(200);
    expect(okRes.text).toContain('REAL:r5-lookup');
    expect(worker.hits).toHaveLength(1);

    // 4. Advance clock past cookie TTL -> re-challenged
    nowMs += 3601 * 1000;
    const expiredRes = await request(worker.app)
      .get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1234-5')
      .set('Accept', 'text/html')
      .set('Cookie', cookiePair)
      .expect(200);
    expect(expiredRes.text).toContain('Checking your browser');
    expect(worker.hits).toHaveLength(1);
  });

  test('sets Secure cookie attribute when X-Forwarded-Proto is https', async () => {
    const { app } = makeApp({ enabled: true, difficulty: 4 });
    const challengeRes = await request(app)
      .get('/r5/CodeSystem/$lookup')
      .set('Accept', 'text/html')
      .set('X-Forwarded-Proto', 'https')
      .expect(200);
    const token = extractToken(challengeRes.text);
    const solution = solveChallenge(token, 4);

    const verifyRes = await request(app)
      .post(DEFAULT_VERIFY_PATH)
      .set('X-Forwarded-Proto', 'https')
      .send({ token, solution })
      .expect(200);
    expect(verifyRes.headers['set-cookie'][0]).toContain('Secure');
  });

  test('rejects tampered/expired tokens, wrong solutions, tampered cookies, bad payloads, and cross-origin POSTs', async () => {
    let nowMs = 1700000000 * 1000;
    const { app, hits } = makeApp(
      { enabled: true, difficulty: 12 },
      { now: () => nowMs }
    );

    const challengeRes = await request(app)
      .get('/r5/CodeSystem/$lookup')
      .set('Accept', 'text/html')
      .expect(200);
    const token = extractToken(challengeRes.text);
    const validSolution = solveChallenge(token, 12);

    // Find a definitely-wrong solution
    let wrongSolution = '0';
    for (let i = 0; i < 1000; i++) {
      const digest = crypto.createHash('sha256').update(`${token}:${i}`).digest();
      if (!hasLeadingZeroBits(digest, 12)) {
        wrongSolution = String(i);
        break;
      }
    }

    // Wrong solution -> 403, no cookie
    const wrongRes = await request(app).post(DEFAULT_VERIFY_PATH).send({ token, solution: wrongSolution }).expect(403);
    expect(wrongRes.headers['set-cookie']).toBeUndefined();

    // Tampered token -> 403
    const tamperedRes = await request(app).post(DEFAULT_VERIFY_PATH).send({ token: token + 'x', solution: validSolution }).expect(403);
    expect(tamperedRes.headers['set-cookie']).toBeUndefined();

    // Cross-origin -> 403
    await request(app)
      .post(DEFAULT_VERIFY_PATH)
      .set('Origin', 'https://evil.example')
      .send({ token, solution: validSolution })
      .expect(403);

    // Missing / malformed payloads -> 400
    await request(app).post(DEFAULT_VERIFY_PATH).send({}).expect(400);
    await request(app).post(DEFAULT_VERIFY_PATH).send({ token, solution: 'abc' }).expect(400);
    await request(app).post(DEFAULT_VERIFY_PATH).set('Content-Type', 'application/json').send('{bad-json').expect(400);

    // Oversized body (> 4 KB) -> 413
    await request(app)
      .post(DEFAULT_VERIFY_PATH)
      .send({ token, solution: '1', pad: 'x'.repeat(6000) })
      .expect(413);

    // GET on verify path -> 405
    const getVerify = await request(app).get(DEFAULT_VERIFY_PATH).expect(405);
    expect(getVerify.headers.allow).toBe('POST');

    // Expired token -> 403
    nowMs += (DEFAULT_CHALLENGE_TTL_SECONDS + 1) * 1000;
    const expRes = await request(app).post(DEFAULT_VERIFY_PATH).send({ token, solution: validSolution }).expect(403);
    expect(expRes.body.error).toBe('expired-token');

    // Tampered clearance cookie -> still challenged
    const badCookieRes = await request(app)
      .get('/r5/CodeSystem/$lookup')
      .set('Accept', 'text/html')
      .set('Cookie', `${DEFAULT_COOKIE_NAME}=v1.fakenonce12345.9999999999.invalidsig`)
      .expect(200);
    expect(badCookieRes.text).toContain('Checking your browser');
    expect(hits).toHaveLength(0);
  });

  test('warns in single-process mode without auth.sessionSecret, and refuses to enable the gate in multi-process mode', async () => {
    const warnings = [];
    const errors = [];
    const log = { warn: (msg) => warnings.push(msg), error: (msg) => errors.push(msg) };

    // Single process without sessionSecret -> warns, gate stays active with ephemeral key
    const single = makeApp({ enabled: true, difficulty: 4 }, { sessionSecret: null, multiProcess: false, log });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('auth.sessionSecret');
    expect(errors).toHaveLength(0);
    const singleRes = await request(single.app).get('/r5/CodeSystem/$lookup').set('Accept', 'text/html').expect(200);
    expect(extractToken(singleRes.text)).toBeTruthy();

    // Multi-process without sessionSecret -> logs error and refuses to enable the gate
    const multi = makeApp({ enabled: true, difficulty: 4 }, { sessionSecret: null, multiProcess: true, log });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('auth.sessionSecret');
    const multiRes = await request(multi.app).get('/r5/CodeSystem/$lookup').set('Accept', 'text/html').expect(200);
    expect(multiRes.text).toContain('REAL:r5-lookup');
  });
});

describe('html-bot-challenge client script reload-loop detection', () => {
  test('solves and reloads on round 1, then stops with cookies-required message on round 2 (sessionStorage)', async () => {
    const token = createChallengeToken({ secret: TEST_SECRET, difficulty: 4 });
    const html = renderChallengePage({ token, difficulty: 4, verifyPath: DEFAULT_VERIFY_PATH });
    const storageMap = new Map();

    // Round 1: solves, verifies, marks attempt, and reloads
    const r1 = await runChallengeScript(html, { storageMap, nowMs: 1700000000000 });
    expect(r1.fetchCalls).toHaveLength(1);
    expect(r1.fetchCalls[0].url).toBe(DEFAULT_VERIFY_PATH);
    expect(r1.reloads).toHaveLength(1);
    expect(storageMap.size).toBe(1);

    // Round 2 (1s later, browser did not retain cookie): detects loop and stops without solving or reloading
    const r2 = await runChallengeScript(html, { storageMap, nowMs: 1700000001000 });
    expect(r2.fetchCalls).toHaveLength(0);
    expect(r2.reloads).toHaveLength(0);
    expect(r2.statusEl.textContent).toMatch(/cookies are required/i);
    expect(r2.retryEl.hidden).toBe(false);
    expect(r2.newTabEl.hidden).toBe(true);
    // Marker cleared so a manual retry starts fresh
    expect(storageMap.size).toBe(0);
  });

  test('detects reload loop via window.name fallback when sessionStorage throws SecurityError', async () => {
    const token = createChallengeToken({ secret: TEST_SECRET, difficulty: 4 });
    const html = renderChallengePage({ token, difficulty: 4, verifyPath: DEFAULT_VERIFY_PATH });

    const r1 = await runChallengeScript(html, { throwStorage: true, windowName: 'my-tab', nowMs: 1700000000000 });
    expect(r1.fetchCalls).toHaveLength(1);
    expect(r1.reloads).toHaveLength(1);
    expect(r1.windowObj.name).toContain('__fhirsmith_hc__:');

    // Round 2 with carried-over window.name: stops and restores original window.name
    const r2 = await runChallengeScript(html, {
      throwStorage: true,
      windowName: r1.windowObj.name,
      nowMs: 1700000002000
    });
    expect(r2.fetchCalls).toHaveLength(0);
    expect(r2.reloads).toHaveLength(0);
    expect(r2.statusEl.textContent).toMatch(/cookies are required/i);
    expect(r2.windowObj.name).toBe('my-tab');
  });

  test('explains cross-site frame cookie blocking and offers an open-in-new-tab link when embedded in an iframe', async () => {
    const token = createChallengeToken({ secret: TEST_SECRET, difficulty: 4 });
    const html = renderChallengePage({ token, difficulty: 4, verifyPath: DEFAULT_VERIFY_PATH });
    const storageMap = new Map();
    const pageUrl = 'https://tx.example.org/r5/CodeSystem/$lookup?system=http://loinc.org&code=1';

    await runChallengeScript(html, { storageMap, framed: true, crossOriginTop: true, href: pageUrl, nowMs: 1700000000000 });
    const r2 = await runChallengeScript(html, { storageMap, framed: true, crossOriginTop: true, href: pageUrl, nowMs: 1700000001000 });
    expect(r2.fetchCalls).toHaveLength(0);
    expect(r2.reloads).toHaveLength(0);
    expect(r2.statusEl.textContent).toMatch(/cookies are required/i);
    expect(r2.statusEl.textContent).toMatch(/new tab/i);
    expect(r2.newTabEl.hidden).toBe(false);
    expect(r2.newTabEl.href).toBe(pageUrl);
  });

  test('stops immediately when navigator.cookieEnabled is false', async () => {
    const token = createChallengeToken({ secret: TEST_SECRET, difficulty: 4 });
    const html = renderChallengePage({ token, difficulty: 4, verifyPath: DEFAULT_VERIFY_PATH });

    const r1 = await runChallengeScript(html, { cookieEnabled: false });
    expect(r1.fetchCalls).toHaveLength(0);
    expect(r1.reloads).toHaveLength(0);
    expect(r1.statusEl.textContent).toMatch(/cookies are required/i);
    expect(r1.retryEl.hidden).toBe(false);
  });
});

describe('html-bot-challenge config-check validation', () => {
  let tmp;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-hbc-check-'));
  });
  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  test('validates server.htmlBotChallenge settings, warns in single-process without auth.sessionSecret, and errors in multi-process without auth.sessionSecret', () => {
    const ok = checkParsedConfig({
      auth: { sessionSecret: 'shared-session-secret', publicUrl: 'https://tx.example.org' },
      server: {
        cluster: { workers: 2 },
        htmlBotChallenge: {
          enabled: true,
          difficulty: 16,
          cookieTtlSeconds: 86400,
          cookieName: 'fhirsmith_html_clearance',
          protectedPathPattern: '^/tx/r5/.+',
          exemptPaths: ['/robots.txt', '/dashboard']
        }
      }
    }, { dataDir: tmp, environment: false });
    expect(ok.errors).toEqual([]);
    expect(ok.warnings.filter(w => w.where.startsWith('server.htmlBotChallenge'))).toEqual([]);

    // Single process without auth.sessionSecret -> warning only
    const singleNoSecret = checkParsedConfig({
      server: { htmlBotChallenge: { enabled: true } }
    }, { dataDir: tmp, environment: false });
    expect(singleNoSecret.errors).toEqual([]);
    expect(singleNoSecret.warnings.map(w => w.where)).toContain('server.htmlBotChallenge');

    // Multi-process (server.cluster.workers > 0) without auth.sessionSecret -> ERROR
    const multiNoSecret = checkParsedConfig({
      server: {
        cluster: { workers: 2 },
        htmlBotChallenge: { enabled: true }
      }
    }, { dataDir: tmp, environment: false });
    expect(multiNoSecret.ok).toBe(false);
    expect(multiNoSecret.errors.map(e => e.where)).toContain('server.htmlBotChallenge');
    expect(multiNoSecret.errors.find(e => e.where === 'server.htmlBotChallenge').message).toContain('auth.sessionSecret');

    // Removed secret setting is flagged as unknown; invalid option values are errors
    const bad = checkParsedConfig({
      auth: { sessionSecret: 'shared-session-secret', publicUrl: 'https://tx.example.org' },
      server: {
        htmlBotChallenge: {
          enabled: true,
          difficulty: 99,
          cookieTtlSeconds: 10,
          cookieName: 'bad cookie;',
          secret: 'legacy',
          protectedPathPattern: '[unclosed'
        }
      }
    }, { dataDir: tmp, environment: false });
    expect(bad.errors.map(e => e.where).sort()).toEqual([
      'server.htmlBotChallenge.cookieName',
      'server.htmlBotChallenge.cookieTtlSeconds',
      'server.htmlBotChallenge.difficulty',
      'server.htmlBotChallenge.protectedPathPattern'
    ]);
    expect(bad.warnings.map(w => w.where)).toContain('server.htmlBotChallenge.secret');
  });

  test('runCheck reports an error for cluster.js --check and --role=tx-worker when htmlBotChallenge is enabled without auth.sessionSecret', () => {
    const { loadSettings } = require('../../../cluster');
    const libPath = path.join(tmp, 'lib.yml');
    fs.writeFileSync(libPath, 'base:\n  url: https://example.org\nsources:\n  - internal:lang\n');

    const cfg = {
      server: {
        port: 3000,
        administratorEmail: 'admin@example.org',
        htmlBotChallenge: { enabled: true }
      },
      modules: {
        tx: {
          enabled: true,
          instanceCode: 'm0',
          librarySource: libPath,
          endpoints: [{ path: '/tx/r5', fhirVersion: '5.0' }]
        }
      }
    };
    fs.writeFileSync(path.join(tmp, 'config.json'), JSON.stringify(cfg));

    // cluster.js --check --workers=2 without auth.sessionSecret -> exit 1 + error
    let clusterText = '';
    const clusterCode = runCheck(['--check', '--workers=2'], { FHIRSMITH_DATA_DIR: tmp }, {
      cluster: true,
      loadSettings,
      out: (t) => { clusterText += t; }
    });
    expect(clusterCode).toBe(1);
    expect(clusterText).toContain('[error] server.htmlBotChallenge:');
    expect(clusterText).toContain('auth.sessionSecret');

    // server.js --check --role=tx-worker --instance-code=tx1 without auth.sessionSecret -> exit 1 + error
    let workerText = '';
    const workerCode = runCheck(['--check', '--role=tx-worker', '--instance-code=tx1'], { FHIRSMITH_DATA_DIR: tmp }, {
      out: (t) => { workerText += t; }
    });
    expect(workerCode).toBe(1);
    expect(workerText).toContain('[error] server.htmlBotChallenge:');

    // With auth.sessionSecret configured -> exit 0!
    cfg.auth = { sessionSecret: 'shared-secret', publicUrl: 'https://tx.example.org' };
    fs.writeFileSync(path.join(tmp, 'config.json'), JSON.stringify(cfg));
    let okText = '';
    const okCode = runCheck(['--check', '--workers=2'], { FHIRSMITH_DATA_DIR: tmp }, {
      cluster: true,
      loadSettings,
      out: (t) => { okText += t; }
    });
    expect(okCode).toBe(0);
    expect(okText).not.toContain('[error] server.htmlBotChallenge');
  });
});
