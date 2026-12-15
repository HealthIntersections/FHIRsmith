//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Opt-in, stateless, HTML-only browser proof-of-work gate for terminology operation
 * pages. Acts as a lightweight JavaScript speed bump that stops automated HTML
 * scrapers that do not execute JavaScript, without affecting FHIR JSON/XML API
 * clients or showing visible CAPTCHAs to human browsers.
 *
 * Limitations: this is a speed bump, not a strong security boundary. A bot that
 * adapts can solve the default difficulty in ~20 ms in Node, the clearance cookie
 * is not bound to an IP address or client fingerprint (one solve works from any
 * address for the cookie TTL), and a solved token is accepted repeatedly until it
 * expires.
 *
 * Uses only Node's built-in crypto (HMAC-SHA256 + SHA-256) and browser WebCrypto
 * (with a compact pure-JS SHA-256 fallback for plain-HTTP non-localhost origins).
 *
 * @module library/security/html-bot-challenge
 */

const crypto = require('crypto');
const express = require('express');
const { negotiateFormat } = require('../../tx/library/accept');
const { isSameOrigin } = require('./same-origin');

const DEFAULT_DIFFICULTY = 16;
const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 28;
const DEFAULT_COOKIE_TTL_SECONDS = 86400; // 24 hours
const DEFAULT_CHALLENGE_TTL_SECONDS = 300; // 5 minutes
const DEFAULT_COOKIE_NAME = 'fhirsmith_html_clearance';
const DEFAULT_VERIFY_PATH = '/_html-challenge/verify';
const SECRET_DERIVATION_CONTEXT = 'fhirsmith-html-bot-challenge-v1';
const DEFAULT_EXEMPT_PATHS = [
  '/robots.txt',
  '/favicon.ico',
  '/dashboard',
  '/health',
  '/fhirsmith',
  '/auth',
  '/login',
  '/logout',
  '/assets',
  '/js',
  '/dist',
  '/images',
  '/a11y',
  '/fhir.css',
  '/favicon.png',
  '/icon-fhir-16.png'
];

const TOKEN_VERSION = 'v1';
const NONCE_RE = /^[A-Za-z0-9_-]{12,64}$/;
const UINT_RE = /^[0-9]{1,20}$/;
const MAX_TOKEN_LEN = 256;
const VERIFY_MAX_BODY = '4kb';

// Compact pure-JS SHA-256 fallback (FIPS 180-4) used in the browser only when
// window.crypto.subtle is unavailable (e.g. non-localhost plain HTTP).
// Exported for unit testing against Node's crypto.createHash('sha256').
function sha256FallbackBytes(bytes) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const len = bytes.length;
  const total = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const bitLenHi = Math.floor(len / 0x20000000);
  const bitLenLo = (len << 3) >>> 0;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, bitLenHi, false);
  dv.setUint32(total - 4, bitLenLo, false);

  const w = new Int32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = dv.getInt32(off + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3];
    let e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) {
    odv.setUint32(i * 4, H[i] >>> 0, false);
  }
  return out;
}

/**
 * Check whether a SHA-256 digest starts with at least `bits` zero bits.
 *
 * @param {Uint8Array|Buffer} digest
 * @param {number} bits
 * @returns {boolean}
 */
function hasLeadingZeroBits(digest, bits) {
  if (!digest || typeof bits !== 'number' || !Number.isInteger(bits) || bits < 0 || bits > digest.length * 8) {
    return false;
  }
  const fullBytes = Math.floor(bits / 8);
  for (let i = 0; i < fullBytes; i++) {
    if (digest[i] !== 0) {
      return false;
    }
  }
  const rem = bits % 8;
  if (rem > 0) {
    if ((digest[fullBytes] >>> (8 - rem)) !== 0) {
      return false;
    }
  }
  return true;
}

/**
 * Derive a dedicated HMAC key from `auth.sessionSecret` with domain separation
 * so challenge tokens and clearance cookies do not sign with the raw session secret.
 *
 * @param {string} sessionSecret
 * @returns {Buffer}
 */
function deriveChallengeSecret(sessionSecret) {
  return crypto.createHmac('sha256', sessionSecret)
    .update(SECRET_DERIVATION_CONTEXT)
    .digest();
}

/**
 * Escape a string for literal inclusion inside a RegExp.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build the default protected-path regex covering FHIR operations (`$lookup`,
 * `$expand`, `$validate-code`, `$subsumes`, `$closure`, `$translate`, etc.)
 * under the configured TX endpoint prefixes. Resource reads (e.g.
 * `/r5/CodeSystem/my-id`), searches, landing pages, and other modules are not
 * matched so search engines can keep indexing resource pages.
 *
 * @param {Array<string|{path: string}>} [txEndpoints]
 * @returns {RegExp|null}
 */
function buildProtectedPathRegex(txEndpoints) {
  if (!Array.isArray(txEndpoints) || txEndpoints.length === 0) {
    return null;
  }
  const prefixes = [];
  const seen = new Set();
  for (const entry of txEndpoints) {
    const raw = typeof entry === 'string' ? entry : (entry && typeof entry.path === 'string' ? entry.path : '');
    const trimmed = raw.trim();
    if (!trimmed.startsWith('/')) {
      continue;
    }
    const clean = trimmed.replace(/\/+$/, '');
    if (!seen.has(clean)) {
      seen.add(clean);
      prefixes.push(escapeRegex(clean));
    }
  }
  if (prefixes.length === 0) {
    return null;
  }
  return new RegExp(`^(?:${prefixes.join('|')})/(?:[^/]+/(?:[^/]+/)?)?(?:\\$|%24)[A-Za-z0-9_-]+/?$`, 'i');
}

/**
 * Compute an HMAC-SHA256 base64url signature bound to a domain-separation purpose.
 *
 * @param {string|Buffer} secret
 * @param {string} purpose
 * @param {string} payload
 * @returns {string}
 */
function hmacSign(secret, purpose, payload) {
  return crypto.createHmac('sha256', secret).update(`${purpose}\n${payload}`).digest('base64url');
}

/**
 * Constant-time string comparison for fixed-format signatures.
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function timingSafeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || b.length === 0) {
    return false;
  }
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) {
    return false;
  }
  return crypto.timingSafeEqual(ba, bb);
}

/**
 * Issue a stateless, HMAC-signed proof-of-work challenge token.
 * Format: v1.<nonce>.<expiresAt>.<difficulty>.<sig>
 *
 * @param {Object} params
 * @param {string} params.secret
 * @param {number} [params.difficulty=16]
 * @param {number} [params.ttlSeconds=300]
 * @param {number} [params.nowSeconds]
 * @returns {string}
 */
function createChallengeToken({
  secret,
  difficulty = DEFAULT_DIFFICULTY,
  ttlSeconds = DEFAULT_CHALLENGE_TTL_SECONDS,
  nowSeconds = Math.floor(Date.now() / 1000)
}) {
  const nonce = crypto.randomBytes(16).toString('base64url');
  const expiresAt = Math.floor(nowSeconds) + ttlSeconds;
  const body = `${TOKEN_VERSION}.${nonce}.${expiresAt}.${difficulty}`;
  const sig = hmacSign(secret, 'html-challenge', body);
  return `${body}.${sig}`;
}

/**
 * Verify a submitted proof-of-work challenge token and solution.
 *
 * @param {Object} params
 * @param {string} params.token
 * @param {string|number} params.solution
 * @param {string} params.secret
 * @param {number} [params.nowSeconds]
 * @returns {{ok: true, difficulty: number, expiresAt: number} | {ok: false, reason: string}}
 */
function verifyChallengeSolution({
  token,
  solution,
  secret,
  nowSeconds = Math.floor(Date.now() / 1000)
}) {
  if (typeof token !== 'string' || token.length === 0 || token.length > MAX_TOKEN_LEN) {
    return { ok: false, reason: 'invalid-token' };
  }
  const solutionStr = typeof solution === 'number' && Number.isInteger(solution) && solution >= 0
    ? String(solution)
    : solution;
  if (typeof solutionStr !== 'string' || !UINT_RE.test(solutionStr)) {
    return { ok: false, reason: 'invalid-solution-format' };
  }

  const parts = token.split('.');
  if (parts.length !== 5) {
    return { ok: false, reason: 'invalid-token' };
  }
  const [ver, nonce, expStr, diffStr, sig] = parts;
  if (ver !== TOKEN_VERSION || !NONCE_RE.test(nonce) || !UINT_RE.test(expStr) || !UINT_RE.test(diffStr)) {
    return { ok: false, reason: 'invalid-token' };
  }

  const body = `${ver}.${nonce}.${expStr}.${diffStr}`;
  const expectedSig = hmacSign(secret, 'html-challenge', body);
  if (!timingSafeStringEqual(sig, expectedSig)) {
    return { ok: false, reason: 'invalid-token' };
  }

  const expiresAt = Number(expStr);
  const difficulty = Number(diffStr);
  if (!Number.isSafeInteger(expiresAt) || nowSeconds > expiresAt) {
    return { ok: false, reason: 'expired-token' };
  }
  if (!Number.isInteger(difficulty) || difficulty < MIN_DIFFICULTY || difficulty > MAX_DIFFICULTY) {
    return { ok: false, reason: 'invalid-difficulty' };
  }

  const digest = crypto.createHash('sha256').update(`${token}:${solutionStr}`, 'utf8').digest();
  if (!hasLeadingZeroBits(digest, difficulty)) {
    return { ok: false, reason: 'invalid-solution' };
  }

  return { ok: true, difficulty, expiresAt };
}

/**
 * Create a signed clearance cookie value valid for `ttlSeconds`.
 * Format: v1.<nonce>.<expiresAt>.<sig>
 *
 * @param {Object} params
 * @param {string} params.secret
 * @param {number} [params.ttlSeconds=86400]
 * @param {number} [params.nowSeconds]
 * @returns {string}
 */
function createClearanceCookieValue({
  secret,
  ttlSeconds = DEFAULT_COOKIE_TTL_SECONDS,
  nowSeconds = Math.floor(Date.now() / 1000)
}) {
  const nonce = crypto.randomBytes(12).toString('base64url');
  const expiresAt = Math.floor(nowSeconds) + ttlSeconds;
  const body = `${TOKEN_VERSION}.${nonce}.${expiresAt}`;
  const sig = hmacSign(secret, 'html-clearance', body);
  return `${body}.${sig}`;
}

/**
 * Verify a clearance cookie value's HMAC signature and expiration.
 *
 * @param {Object} params
 * @param {string} params.value
 * @param {string} params.secret
 * @param {number} [params.nowSeconds]
 * @returns {boolean}
 */
function verifyClearanceCookieValue({
  value,
  secret,
  nowSeconds = Math.floor(Date.now() / 1000)
}) {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_TOKEN_LEN) {
    return false;
  }
  const parts = value.split('.');
  if (parts.length !== 4) {
    return false;
  }
  const [ver, nonce, expStr, sig] = parts;
  if (ver !== TOKEN_VERSION || !NONCE_RE.test(nonce) || !UINT_RE.test(expStr)) {
    return false;
  }
  const body = `${ver}.${nonce}.${expStr}`;
  const expectedSig = hmacSign(secret, 'html-clearance', body);
  if (!timingSafeStringEqual(sig, expectedSig)) {
    return false;
  }
  const expiresAt = Number(expStr);
  return Number.isSafeInteger(expiresAt) && nowSeconds <= expiresAt;
}

/**
 * Extract a named cookie value from an HTTP Cookie header.
 *
 * @param {string|undefined} header
 * @param {string} name
 * @returns {string|null}
 */
function parseCookieHeader(header, name) {
  if (!header || typeof header !== 'string') {
    return null;
  }
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) {
      continue;
    }
    if (part.slice(0, eq).trim() === name) {
      return part.slice(eq + 1).trim();
    }
  }
  return null;
}

/**
 * Solve a challenge token synchronously using Node's crypto (helper for tests/clients).
 *
 * @param {string} token
 * @param {number} difficulty
 * @returns {string}
 */
function solveChallenge(token, difficulty) {
  for (let n = 0; ; n++) {
    const candidate = String(n);
    const digest = crypto.createHash('sha256').update(`${token}:${candidate}`, 'utf8').digest();
    if (hasLeadingZeroBits(digest, difficulty)) {
      return candidate;
    }
  }
}

/**
 * Determine whether a request negotiates an HTML response using FHIRsmith's
 * exact TX negotiation rules (_format/format query parameter or Accept header).
 *
 * @param {import('express').Request} req
 * @returns {boolean}
 */
function wantsHtmlResponse(req) {
  return negotiateFormat(req).kind === 'html';
}

/**
 * Check whether a request path is protected by the HTML challenge.
 *
 * @param {string} reqPath
 * @param {RegExp|null} protectedRegex
 * @param {string[]} exemptPaths
 * @param {string} verifyPath
 * @returns {boolean}
 */
function isProtectedPath(reqPath, protectedRegex, exemptPaths, verifyPath) {
  if (!reqPath || !protectedRegex || reqPath === '/' || reqPath === verifyPath) {
    return false;
  }
  for (const exempt of exemptPaths) {
    if (reqPath === exempt || reqPath.startsWith(exempt.endsWith('/') ? exempt : exempt + '/')) {
      return false;
    }
  }
  return protectedRegex.test(reqPath);
}

/**
 * Determine whether the client connection is HTTPS (directly or behind a proxy).
 *
 * @param {import('express').Request} req
 * @returns {boolean}
 */
function isSecureRequest(req) {
  if (req.secure) {
    return true;
  }
  const forwarded = String(req.headers?.['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return forwarded === 'https';
}

/**
 * Render the lightweight, self-contained HTML challenge page.
 *
 * @param {Object} params
 * @param {string} params.token
 * @param {number} params.difficulty
 * @param {string} params.verifyPath
 * @returns {string}
 */
function renderChallengePage({ token, difficulty, verifyPath }) {
  const tokenJson = JSON.stringify(token);
  const verifyPathJson = JSON.stringify(verifyPath);
  const diffNum = Number(difficulty);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta name="robots" content="noindex, nofollow"/>
  <title>Checking your browser…</title>
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:34rem;margin:12vh auto;padding:0 1.25rem;color:#1f2937;line-height:1.5}
    .box{border:1px solid #d1d5db;border-radius:8px;padding:1.5rem;background:#f9fafb}
    h1{font-size:1.25rem;margin:0 0 .5rem}
    p{margin:.5rem 0;color:#4b5563;font-size:.95rem}
    code{background:#e5e7eb;padding:.1rem .3rem;border-radius:3px;font-size:.9em}
    button,.btn{display:inline-block;margin-top:.75rem;margin-right:.5rem;padding:.45rem .9rem;border:1px solid #9ca3af;border-radius:4px;background:#fff;color:#1f2937;text-decoration:none;font-size:.9rem;cursor:pointer}
  </style>
</head>
<body>
  <div class="box">
    <h1>Checking your browser…</h1>
    <p id="status" role="status">Completing a brief automatic check before loading this terminology page.</p>
    <p id="retry" hidden><button type="button" onclick="window.location.reload()">Try again</button><a id="newtab" class="btn" hidden target="_blank" rel="noopener noreferrer">Open in a new tab</a></p>
    <noscript>
      <p><strong>JavaScript and cookies are required</strong> to view terminology operation HTML pages in a browser.</p>
      <p>Programmatic and FHIR API clients should request <code>Accept: application/fhir+json</code> or <code>Accept: application/fhir+xml</code> (or pass <code>?_format=json</code>), which bypasses this check completely.</p>
    </noscript>
  </div>
  <script>
  (function(){
    var token = ${tokenJson};
    var difficulty = ${diffNum};
    var verifyPath = ${verifyPathJson};
    var statusEl = document.getElementById('status');
    var retryEl = document.getElementById('retry');
    var newTabEl = document.getElementById('newtab');
    var enc = new TextEncoder();
    var MARKER_KEY = 'fhirsmith_html_challenge_ts';
    var NAME_PREFIX = '__fhirsmith_hc__:';
    var LOOP_WINDOW_MS = 15000;

    function isFramed() {
      try { return window.self !== window.top; } catch (_) { return true; }
    }

    function readAttemptTs() {
      try {
        var v = window.sessionStorage.getItem(MARKER_KEY);
        if (v) {
          window.sessionStorage.removeItem(MARKER_KEY);
          return Number(v);
        }
      } catch (_) { /* sessionStorage unavailable */ }
      try {
        if (typeof window.name === 'string' && window.name.indexOf(NAME_PREFIX) === 0) {
          var rest = window.name.slice(NAME_PREFIX.length);
          var sep = rest.indexOf(':');
          if (sep > 0) {
            var ts = Number(rest.slice(0, sep));
            window.name = rest.slice(sep + 1);
            return ts;
          }
        }
      } catch (_) { /* window.name unavailable */ }
      return 0;
    }

    function writeAttemptTs(ts) {
      try {
        window.sessionStorage.setItem(MARKER_KEY, String(ts));
        return;
      } catch (_) { /* fall back to window.name */ }
      try {
        var prev = typeof window.name === 'string' ? window.name : '';
        if (prev.indexOf(NAME_PREFIX) === 0) {
          var sep = prev.indexOf(':', NAME_PREFIX.length);
          prev = sep > 0 ? prev.slice(sep + 1) : '';
        }
        window.name = NAME_PREFIX + String(ts) + ':' + prev;
      } catch (_) { /* ignore */ }
    }

    function fail(msg) {
      if (statusEl) statusEl.textContent = msg;
      if (retryEl) retryEl.hidden = false;
    }

    function showCookieRequired() {
      var framed = isFramed();
      var msg = 'Cookies are required to view this page. Enable cookies for this site and try again.';
      if (framed) {
        msg += ' If this page is embedded in a frame on another site, open it directly in a new tab.';
        if (newTabEl) {
          newTabEl.href = window.location.href;
          newTabEl.hidden = false;
        }
      }
      fail(msg);
    }

    var prevTs = readAttemptTs();
    var now = Date.now();
    if ((typeof navigator !== 'undefined' && navigator.cookieEnabled === false) ||
        (prevTs > 0 && now >= prevTs - 1000 && (now - prevTs) < LOOP_WINDOW_MS)) {
      showCookieRequired();
      return;
    }

    function hasZeros(buf, bits) {
      var full = bits >> 3;
      for (var i = 0; i < full; i++) { if (buf[i] !== 0) return false; }
      var rem = bits & 7;
      return rem === 0 || (buf[full] >>> (8 - rem)) === 0;
    }

    var sha256Fallback = ${sha256FallbackBytes.toString()};

    function solveSubtle() {
      var batch = 64, n = 0;
      function step() {
        var ps = [];
        for (var i = 0; i < batch; i++) {
          ps.push(crypto.subtle.digest('SHA-256', enc.encode(token + ':' + (n + i))));
        }
        return Promise.all(ps).then(function(digests) {
          for (var i = 0; i < digests.length; i++) {
            if (hasZeros(new Uint8Array(digests[i]), difficulty)) {
              return String(n + i);
            }
          }
          n += batch;
          return step();
        });
      }
      return step();
    }

    function solveFallback() {
      return new Promise(function(resolve) {
        var n = 0;
        function chunk() {
          for (var i = 0; i < 512; i++, n++) {
            if (hasZeros(sha256Fallback(enc.encode(token + ':' + n)), difficulty)) {
              return resolve(String(n));
            }
          }
          setTimeout(chunk, 0);
        }
        chunk();
      });
    }

    var solver = (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === 'function')
      ? solveSubtle : solveFallback;

    solver().then(function(solution) {
      return fetch(verifyPath, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token, solution: solution })
      });
    }).then(function(res) {
      if (!res.ok) throw new Error('Verification failed (' + res.status + ')');
      writeAttemptTs(Date.now());
      window.location.reload();
    }).catch(function(err) {
      fail('Automatic check could not complete: ' + (err && err.message ? err.message : 'unknown error'));
    });
  })();
  </script>
</body>
</html>`;
}

/**
 * Create the opt-in HTML proof-of-work challenge Express router/middleware.
 *
 * When disabled (the default), returns a zero-overhead pass-through middleware.
 * The HMAC secret is derived from `options.sessionSecret` (`auth.sessionSecret`);
 * when running more than one process without `auth.sessionSecret`, the gate refuses
 * to enable (logs an error and returns a pass-through middleware).
 *
 * @param {Object} [config]
 * @param {boolean} [config.enabled=false]
 * @param {number} [config.difficulty=16]
 * @param {number} [config.cookieTtlSeconds=86400]
 * @param {number} [config.challengeTtlSeconds=300]
 * @param {string} [config.cookieName='fhirsmith_html_clearance']
 * @param {string|RegExp} [config.protectedPathPattern] - optional override; by default derived from options.txEndpoints (operations only)
 * @param {string[]} [config.exemptPaths]
 * @param {string} [config.verifyPath='/_html-challenge/verify']
 * @param {Object} [options]
 * @param {string} [options.sessionSecret] - shared auth.sessionSecret from config.json
 * @param {Array<string|{path: string}>} [options.txEndpoints] - configured TX endpoint paths
 * @param {boolean} [options.multiProcess=false] - true when running under cluster/multi-worker mode
 * @param {Object} [options.log] - logger with .info()/.warn()/.error()
 * @param {function(): number} [options.now] - clock returning ms since epoch (for tests)
 * @returns {import('express').RequestHandler}
 */
function createHtmlBotChallenge(config = {}, options = {}) {
  if (!config || config.enabled !== true) {
    return (req, res, next) => next();
  }

  const log = options.log || null;
  const nowMs = typeof options.now === 'function' ? options.now : () => Date.now();
  const nowSeconds = () => Math.floor(nowMs() / 1000);

  const difficulty = Number.isInteger(config.difficulty) &&
    config.difficulty >= MIN_DIFFICULTY && config.difficulty <= MAX_DIFFICULTY
    ? config.difficulty : DEFAULT_DIFFICULTY;
  const cookieTtlSeconds = Number.isInteger(config.cookieTtlSeconds) && config.cookieTtlSeconds >= 60
    ? config.cookieTtlSeconds : DEFAULT_COOKIE_TTL_SECONDS;
  const challengeTtlSeconds = Number.isInteger(config.challengeTtlSeconds) && config.challengeTtlSeconds >= 10
    ? config.challengeTtlSeconds : DEFAULT_CHALLENGE_TTL_SECONDS;
  const cookieName = typeof config.cookieName === 'string' && config.cookieName.length > 0
    ? config.cookieName : DEFAULT_COOKIE_NAME;
  const verifyPath = typeof config.verifyPath === 'string' && config.verifyPath.startsWith('/')
    ? config.verifyPath : DEFAULT_VERIFY_PATH;

  const sessionSecret = typeof options.sessionSecret === 'string' && options.sessionSecret.trim().length > 0
    ? options.sessionSecret : null;
  let secret;
  if (sessionSecret) {
    secret = deriveChallengeSecret(sessionSecret);
  } else if (options.multiProcess === true) {
    if (log && typeof log.error === 'function') {
      log.error('server.htmlBotChallenge is disabled: auth.sessionSecret is required when running more than one process so challenge tokens and clearance cookies are valid across all workers');
    }
    return (req, res, next) => next();
  } else {
    secret = crypto.randomBytes(32);
    if (log && typeof log.warn === 'function') {
      log.warn('server.htmlBotChallenge: auth.sessionSecret is not configured; using an ephemeral secret so clearance cookies will not survive a restart');
    }
  }

  let protectedRegex;
  if (config.protectedPathPattern instanceof RegExp) {
    protectedRegex = config.protectedPathPattern;
  } else if (typeof config.protectedPathPattern === 'string' && config.protectedPathPattern.length > 0) {
    protectedRegex = new RegExp(config.protectedPathPattern);
  } else {
    protectedRegex = buildProtectedPathRegex(options.txEndpoints);
  }

  const exemptPaths = Array.isArray(config.exemptPaths) ? config.exemptPaths : DEFAULT_EXEMPT_PATHS;

  const router = express.Router();
  const parseSmallJson = express.json({ limit: VERIFY_MAX_BODY, strict: true });

  // Verify endpoint: validates solved PoW token and issues signed HttpOnly clearance cookie
  router.post(
    verifyPath,
    (req, res, next) => {
      if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
        return next();
      }
      return parseSmallJson(req, res, next);
    },
    (err, req, res, next) => {
      if (!err) {
        return next();
      }
      const status = err.status === 413 || err.type === 'entity.too.large' ? 413 : 400;
      res.setHeader('Cache-Control', 'no-store');
      res.status(status).json({ ok: false, error: status === 413 ? 'Payload too large' : 'Invalid JSON payload' });
    },
    (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      if (!isSameOrigin(req)) {
        return res.status(403).json({ ok: false, error: 'Cross-origin verification is not permitted' });
      }
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ ok: false, error: 'Missing challenge verification payload' });
      }
      const { token, solution } = body;
      if (typeof token !== 'string' || (typeof solution !== 'string' && typeof solution !== 'number')) {
        return res.status(400).json({ ok: false, error: 'Both token and solution are required' });
      }

      const result = verifyChallengeSolution({
        token,
        solution,
        secret,
        nowSeconds: nowSeconds()
      });
      if (!result.ok) {
        const status = result.reason === 'invalid-solution-format' ? 400 : 403;
        return res.status(status).json({ ok: false, error: result.reason });
      }

      const cookieValue = createClearanceCookieValue({
        secret,
        ttlSeconds: cookieTtlSeconds,
        nowSeconds: nowSeconds()
      });
      res.cookie(cookieName, cookieValue, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: cookieTtlSeconds * 1000,
        secure: isSecureRequest(req)
      });
      return res.status(200).json({ ok: true });
    }
  );

  router.all(verifyPath, (req, res) => {
    res.setHeader('Allow', 'POST');
    res.setHeader('Cache-Control', 'no-store');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
  });

  // Challenge gate for unverified HTML GET/HEAD requests to protected terminology paths
  router.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }
    if (!isProtectedPath(req.path, protectedRegex, exemptPaths, verifyPath)) {
      return next();
    }
    if (!wantsHtmlResponse(req)) {
      return next();
    }
    const existing = parseCookieHeader(req.headers.cookie, cookieName);
    if (existing && verifyClearanceCookieValue({ value: existing, secret, nowSeconds: nowSeconds() })) {
      return next();
    }

    const token = createChallengeToken({
      secret,
      difficulty,
      ttlSeconds: challengeTtlSeconds,
      nowSeconds: nowSeconds()
    });
    const html = renderChallengePage({ token, difficulty, verifyPath });
    res.status(200);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.send(html);
  });

  return router;
}

module.exports = {
  DEFAULT_DIFFICULTY,
  DEFAULT_COOKIE_TTL_SECONDS,
  DEFAULT_CHALLENGE_TTL_SECONDS,
  DEFAULT_COOKIE_NAME,
  DEFAULT_VERIFY_PATH,
  SECRET_DERIVATION_CONTEXT,
  DEFAULT_EXEMPT_PATHS,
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
  isProtectedPath,
  isSecureRequest,
  renderChallengePage,
  createHtmlBotChallenge
};
