const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const {
  DEFAULT_COOKIE_NAME,
  DEFAULT_VERIFY_PATH,
  sha256FallbackBytes,
  hasLeadingZeroBits,
  createChallengeToken,
  verifyChallengeSolution,
  createClearanceCookieValue,
  verifyClearanceCookieValue,
  parseCookieHeader,
  solveChallenge,
  wantsHtmlResponse,
  createHtmlBotChallenge
} = require('../../../library/security/html-bot-challenge');
const { checkParsedConfig } = require('../../../library/server/config-check');

const TEST_SECRET = 'test-shared-secret-for-html-bot-challenge-0123456789';

function extractToken(html) {
  const match = /var token = "([^"]+)";/.exec(html);
  return match ? match[1] : null;
}

function makeApp(challengeConfig, options = {}) {
  const app = express();
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  const hits = [];

  app.use(createHtmlBotChallenge(challengeConfig, options));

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
  app.all('/r4/ValueSet/:id', record('r4-vs'));
  app.all('/r5/CodeSystem/\\$lookup', record('r5-lookup'));

  return { app, hits };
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
    expect(verifyChallengeSolution({ token, solution, secret: 'other-secret', nowSeconds: now }))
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
    expect(verifyClearanceCookieValue({ value: val, secret: 'wrong-secret', nowSeconds: now })).toBe(false);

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

  test('bypasses FHIR JSON/XML API clients, wildcards, POSTs, and exempt/landing paths', async () => {
    const { app, hits } = makeApp({ enabled: true, difficulty: 8, secret: TEST_SECRET });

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

    // Exempt paths and root/version landing pages bypass
    for (const p of ['/', '/robots.txt', '/dashboard', '/health', '/auth/login', '/assets/css/bootstrap.css', '/r5', '/r5/']) {
      const res = await request(app).get(p).set('Accept', 'text/html').expect(200);
      expect(res.text).not.toContain('Checking your browser');
    }

    expect(hits.length).toBeGreaterThanOrEqual(18);
  });

  test('challenges unauthenticated HTML GET and HEAD to protected terminology routes', async () => {
    const { app, hits } = makeApp({ enabled: true, difficulty: 8, secret: TEST_SECRET });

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

    // Also challenges explicit _format=html even with Accept: */*
    const fmtRes = await request(app)
      .get('/r4/ValueSet/example?_format=html')
      .set('Accept', '*/*')
      .expect(200);
    expect(fmtRes.headers['cache-control']).toBe('no-store');
    expect(extractToken(fmtRes.text)).toBeTruthy();

    // HEAD is intercepted too without running backend
    const headRes = await request(app)
      .head('/r5/CodeSystem/$lookup?system=http://snomed.info/sct&code=40541001')
      .set('Accept', 'text/html')
      .expect(200);
    expect(headRes.headers['cache-control']).toBe('no-store');
    expect(headRes.headers['x-robots-tag']).toBe('noindex, nofollow');

    expect(hits).toHaveLength(0);
  });

  test('end-to-end solve, verify, cookie issuance, and replay grants access until expiry', async () => {
    let nowMs = 1700000000 * 1000;
    const { app, hits } = makeApp(
      { enabled: true, difficulty: 8, cookieTtlSeconds: 3600, secret: TEST_SECRET },
      { now: () => nowMs }
    );

    // 1. Initial HTML GET receives challenge
    const challengeRes = await request(app)
      .get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1234-5')
      .set('Accept', 'text/html')
      .expect(200);
    const token = extractToken(challengeRes.text);
    expect(token).toBeTruthy();
    expect(hits).toHaveLength(0);

    // 2. Solve PoW and POST to verify endpoint
    const solution = solveChallenge(token, 8);
    const verifyRes = await request(app)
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

    // 3. Replay original HTML GET with clearance cookie -> real content!
    const okRes = await request(app)
      .get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1234-5')
      .set('Accept', 'text/html')
      .set('Cookie', cookiePair)
      .expect(200);
    expect(okRes.text).toContain('REAL:r5-lookup');
    expect(hits).toHaveLength(1);

    // 4. Advance clock past cookie TTL -> re-challenged
    nowMs += 3601 * 1000;
    const expiredRes = await request(app)
      .get('/r5/CodeSystem/$lookup?system=http://loinc.org&code=1234-5')
      .set('Accept', 'text/html')
      .set('Cookie', cookiePair)
      .expect(200);
    expect(expiredRes.text).toContain('Checking your browser');
    expect(hits).toHaveLength(1);
  });

  test('sets Secure cookie attribute when X-Forwarded-Proto is https', async () => {
    const { app } = makeApp({ enabled: true, difficulty: 4, secret: TEST_SECRET });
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
      { enabled: true, difficulty: 12, challengeTtlSeconds: 60, secret: TEST_SECRET },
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
    nowMs += 61 * 1000;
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

  test('logs a warning when enabled without a configured secret', () => {
    const warnings = [];
    const log = { warn: (msg) => warnings.push(msg) };
    createHtmlBotChallenge({ enabled: true }, { log });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('server.htmlBotChallenge.secret');
  });

  test('config-check validates server.htmlBotChallenge settings and warns on missing secret', () => {
    const ok = checkParsedConfig({
      server: {
        htmlBotChallenge: {
          enabled: true,
          difficulty: 16,
          cookieTtlSeconds: 86400,
          cookieName: 'fhirsmith_html_clearance',
          secret: 'shared-secret',
          protectedPathPattern: '^/r[2-6][^/]*/.+',
          exemptPaths: ['/robots.txt', '/dashboard']
        }
      }
    }, { environment: false });
    expect(ok.errors).toEqual([]);
    expect(ok.warnings.filter(w => w.where.startsWith('server.htmlBotChallenge'))).toEqual([]);

    const noSecret = checkParsedConfig({
      server: { htmlBotChallenge: { enabled: true } }
    }, { environment: false });
    expect(noSecret.errors).toEqual([]);
    expect(noSecret.warnings.map(w => w.where)).toContain('server.htmlBotChallenge.secret');

    const bad = checkParsedConfig({
      server: {
        htmlBotChallenge: {
          enabled: true,
          difficulty: 99,
          cookieTtlSeconds: 10,
          cookieName: 'bad cookie;',
          protectedPathPattern: '[unclosed'
        }
      }
    }, { environment: false });
    expect(bad.errors.map(e => e.where).sort()).toEqual([
      'server.htmlBotChallenge.cookieName',
      'server.htmlBotChallenge.cookieTtlSeconds',
      'server.htmlBotChallenge.difficulty',
      'server.htmlBotChallenge.protectedPathPattern'
    ]);
  });
});
