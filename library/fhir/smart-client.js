//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A SMART App Launch client (https://hl7.org/fhir/smart-app-launch/), done on the server: the
 * browser only carries the redirects, and tokens never reach it. Standalone launch: discovery,
 * the authorization request (authorization code, PKCE S256), the token exchange and refresh with
 * the client's authentication, and checking an OpenID Connect id_token.
 *
 * Client types (a `client`: { clientId, type, secret?, sign? }):
 * - public: no client authentication; PKCE (and client_id in the request) only
 * - asymmetric: a client assertion (private_key_jwt), RS384 or ES384, made by client.sign(claims)
 *   (which picks the key and the algorithm: library/security/smart signs with the keystore)
 * - symmetric: the client secret, HTTP Basic
 *
 * Every request goes through the SSRF guard (the server's configuration is someone else's: its
 * endpoints, JWKS and issuer are addresses it chose), with no redirects followed, a size limit
 * and a timeout. Nothing here is stored: the caller keeps what begin() returns (the state, the
 * PKCE verifier and the nonce) until the callback.
 *
 * @module library/fhir/smart-client
 */

const crypto = require('crypto');
const axios = require('axios');
const jose = require('jose');
const { createGuardedAgents } = require('../security/ssrf-guard');
const { requestDeadline, describeRequestFailure } = require('../server/http-limits');
const { withoutTrailingSlashes } = require('../utils/utilities');

const TIMEOUT_MS = 20000;
const MAX_BYTES = 1024 * 1024;
const ASSERTION_TYPE = 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer';
const ASSERTION_SECONDS = 300;
// what SMART allows for client assertions, and what IPA servers SHALL support
const ASSERTION_ALGS = ['ES384', 'RS384'];
// how far an id_token's times may be from ours
const CLOCK_TOLERANCE_SECONDS = 120;
// what an id_token may be signed with: asymmetric only (not none, not HS*: the client has no shared key)
const ID_TOKEN_ALGS = ['RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512', 'ES256', 'ES384', 'ES512', 'EdDSA'];
const ID_TOKEN_CLAIMS = ['iss', 'sub', 'aud', 'exp', 'iat'];
// the SSRF guard's refusal names the host and its address: the user is told less
const GUARD_REFUSAL = 'Blocked request to non-public address';

/** A SMART step that didn't work: what happened, for the user (and a test's message) */
class SmartError extends Error {
  /**
   * @param {string} message
   * @param {Object} [details] - status, error, error_description (the server's), what
   */
  constructor(message, details = {}) {
    super(message);
    this.name = 'SmartError';
    Object.assign(this, details);
  }
}

/** A string, or '' for anything else (what came in a form or a JSON body) */
function str(v) {
  return typeof v === 'string' ? v : '';
}

/** A random, URL-safe string */
function random(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

/** The PKCE S256 challenge for a verifier */
function challengeOf(verifier) {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

/** A FHIR base without a trailing slash */
function baseOf(url) {
  return withoutTrailingSlashes(String(url || ''));
}

/** Scopes as a list */
function scopesOf(s) {
  return str(s).split(/\s+/).filter(x => x);
}

class SmartClient {
  /**
   * @param {Object} [options]
   * @param {boolean} [options.allowPrivateAddresses] - servers on private addresses too (tests)
   * @param {number} [options.timeoutMs]
   * @param {number} [options.maxBytes]
   * @param {Object} [options.agents] - guarded agents ({httpAgent, httpsAgent}) to share; made here otherwise
   * @param {function(Object)} [options.onExchange] - each request and response, with secrets and
   *   tokens left out: { what, method, url, status, request, response } (a test's record)
   */
  constructor(options = {}) {
    this.allowPrivate = !!options.allowPrivateAddresses;
    this.timeoutMs = options.timeoutMs || TIMEOUT_MS;
    this.maxBytes = options.maxBytes || MAX_BYTES;
    this.onExchange = typeof options.onExchange === 'function' ? options.onExchange : null;
    this.agents = options.agents || createGuardedAgents({ allowPrivate: this.allowPrivate });
  }

  /** An address the client may use: https, or (when private addresses are allowed, for tests) http */
  checkAddress(url, what) {
    let u;
    try {
      u = new URL(url);
    } catch (e) {
      throw new SmartError(`The ${what} (${String(url).substring(0, 200)}) isn't a URL`);
    }
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && this.allowPrivate)) {
      throw new SmartError(`The ${what} (${u.href}) isn't https`);
    }
    if (u.username || u.password) {
      throw new SmartError(`The ${what} has a user name or password in it`);
    }
    return u;
  }

  async request(what, config) {
    const started = Date.now();
    // axios's timeout is only the wait for the headers: the deadline is for the whole response
    const deadline = requestDeadline(this.timeoutMs);
    let res;
    try {
      res = await axios.request({
        timeout: this.timeoutMs, maxRedirects: 0, maxContentLength: this.maxBytes, maxBodyLength: this.maxBytes,
        responseType: 'text', transformResponse: x => x, validateStatus: () => true,
        httpAgent: this.agents.httpAgent, httpsAgent: this.agents.httpsAgent, ...config, signal: deadline.signal
      });
    } catch (e) {
      const message = (e && e.message) || '';
      const why = message.includes(GUARD_REFUSAL) ? 'the address isn\'t a public one'
        : describeRequestFailure(e, { timeoutMs: this.timeoutMs, maxBytes: this.maxBytes, deadline });
      throw new SmartError(`${what}: ${why}`, { what });
    }
    let body = null;
    try {
      body = res.data ? JSON.parse(res.data) : null;
    } catch (e) {
      body = null;
    }
    return { status: res.status, headers: res.headers, body, text: typeof res.data === 'string' ? res.data : '', ms: Date.now() - started };
  }

  record(entry) {
    if (this.onExchange) {
      try {
        this.onExchange(entry);
      } catch (e) {
        // a record that can't be kept doesn't stop the flow
      }
    }
  }

  /** GET a JSON document */
  async getJson(url, what) {
    this.checkAddress(url, what);
    const r = await this.request(what, { method: 'GET', url, headers: { Accept: 'application/json' } });
    this.record({ what, method: 'GET', url, status: r.status, response: r.body });
    if (r.status !== 200) {
      throw new SmartError(`${what}: ${url} answered ${r.status}`, { status: r.status, what });
    }
    if (!r.body || typeof r.body !== 'object' || Array.isArray(r.body)) {
      throw new SmartError(`${what}: ${url} didn't answer with a JSON object`, { status: r.status, what });
    }
    return r.body;
  }

  /**
   * The server's SMART configuration ([base]/.well-known/smart-configuration)
   * @returns {Promise<Object>} it, with problems: what's wrong with it (an empty list when nothing is)
   */
  async discover(base) {
    const config = await this.getJson(`${baseOf(base)}/.well-known/smart-configuration`, 'The SMART configuration');
    return { ...config, problems: SmartClient.problemsOf(config) };
  }

  /** What a SMART configuration lacks, for a standalone launch */
  static problemsOf(config) {
    const out = [];
    for (const k of ['authorization_endpoint', 'token_endpoint']) {
      if (!str(config[k])) {
        out.push(`It has no ${k}`);
      }
    }
    const methods = Array.isArray(config.code_challenge_methods_supported) ? config.code_challenge_methods_supported : [];
    if (!methods.includes('S256')) {
      out.push('Its code_challenge_methods_supported doesn\'t include S256 (SMART requires PKCE S256)');
    }
    return out;
  }

  /**
   * The authorization request: where to send the browser, and what to keep until the callback
   * @param {Object} args
   * @param {Object} args.config - from discover()
   * @param {string} args.base - the FHIR server (aud)
   * @param {string} args.clientId
   * @param {string} args.redirectUri
   * @param {string} args.scope
   * @returns {{url: string, state: string, verifier: string, nonce: string|null}} nonce: null when
   *   it isn't sent (no openid in the scope)
   */
  begin({ config, base, clientId, redirectUri, scope }) {
    const endpoint = this.checkAddress(str(config.authorization_endpoint), 'authorization endpoint');
    const state = random(24);
    const verifier = random(48);
    const nonce = scopesOf(scope).includes('openid') ? random(24) : null;
    const url = new URL(endpoint.href);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', scope);
    url.searchParams.set('state', state);
    url.searchParams.set('aud', baseOf(base));
    url.searchParams.set('code_challenge', challengeOf(verifier));
    url.searchParams.set('code_challenge_method', 'S256');
    if (nonce) {
      url.searchParams.set('nonce', nonce);
    }
    return { url: url.toString(), state, verifier, nonce };
  }

  /** The claims of a client assertion for a token endpoint */
  static assertionClaims(clientId, tokenEndpoint) {
    const now = Math.floor(Date.now() / 1000);
    return { iss: clientId, sub: clientId, aud: tokenEndpoint, jti: random(24), iat: now, exp: now + ASSERTION_SECONDS };
  }

  /** The algorithm for a client assertion: the first of ES384, RS384 the server says it takes (both, if it doesn't say) */
  static assertionAlgs(config) {
    const said = Array.isArray(config.token_endpoint_auth_signing_alg_values_supported) ? config.token_endpoint_auth_signing_alg_values_supported : null;
    return said ? ASSERTION_ALGS.filter(a => said.includes(a)) : [...ASSERTION_ALGS];
  }

  /**
   * POST to the token endpoint, with the client's authentication
   * @returns {Promise<Object>} the token response
   */
  async token(config, params, client, what) {
    const endpoint = this.checkAddress(str(config.token_endpoint), 'token endpoint').href;
    const body = { ...params };
    const headers = { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' };
    if (client.type === 'symmetric') {
      if (!client.secret) {
        throw new SmartError('A confidential symmetric client needs its secret');
      }
      headers.Authorization = 'Basic ' + Buffer.from(`${encodeURIComponent(client.clientId)}:${encodeURIComponent(client.secret)}`).toString('base64');
    } else if (client.type === 'asymmetric') {
      if (typeof client.sign !== 'function') {
        throw new SmartError('A confidential asymmetric client needs a key to sign with');
      }
      const algs = SmartClient.assertionAlgs(config);
      if (!algs.length) {
        throw new SmartError('The server takes neither ES384 nor RS384 client assertions (token_endpoint_auth_signing_alg_values_supported)');
      }
      body.client_assertion_type = ASSERTION_TYPE;
      body.client_assertion = await client.sign(SmartClient.assertionClaims(client.clientId, endpoint), algs);
    } else {
      body.client_id = client.clientId;
    }
    const r = await this.request(what, { method: 'POST', url: endpoint, headers, data: new URLSearchParams(body).toString() });
    // the record leaves out the code, the verifier, the assertion, the secret and the tokens
    const shown = Object.fromEntries(Object.entries(body).map(([k, v]) =>
      [k, ['code', 'code_verifier', 'client_assertion', 'refresh_token'].includes(k) ? '(not shown)' : v]));
    this.record({ what, method: 'POST', url: endpoint, status: r.status,
      request: { ...shown, ...(headers.Authorization ? { authorization: 'Basic (the client secret: not shown)' } : {}) },
      response: r.body && typeof r.body === 'object' ? redactTokens(r.body) : null });
    if (r.status !== 200 || !r.body || typeof r.body !== 'object') {
      const e = r.body && typeof r.body.error === 'string' ? `: ${r.body.error}${typeof r.body.error_description === 'string' ? ` (${r.body.error_description.substring(0, 300)})` : ''}` : '';
      throw new SmartError(`${what}: the token endpoint answered ${r.status}${e}`, {
        status: r.status, error: r.body && r.body.error, error_description: r.body && r.body.error_description, what });
    }
    if (!str(r.body.access_token)) {
      throw new SmartError(`${what}: the token endpoint's answer has no access_token`, { status: r.status, what });
    }
    return r.body;
  }

  /** The authorization code for tokens */
  exchange({ config, code, verifier, redirectUri, client }) {
    return this.token(config, { grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: verifier }, client, 'Exchanging the code for a token');
  }

  /** A refresh token for new tokens */
  refresh({ config, refreshToken, client, scope }) {
    return this.token(config, { grant_type: 'refresh_token', refresh_token: refreshToken, ...(scope ? { scope } : {}) }, client, 'Refreshing the token');
  }

  /**
   * Check an OpenID Connect id_token: signed by its issuer (the keys from the issuer's
   * openid-configuration jwks_uri, which names the same issuer), with an asymmetric algorithm,
   * for this client, with iss, sub, aud, exp and iat, not expired, with the nonce sent
   * @param {string} idToken
   * @param {{clientId: string, nonce?: string, issuer?: string}} expected - issuer: the
   *   SMART configuration's, when it gives one
   * @returns {Promise<{claims: Object, problems: string[]}>} problems: what's wrong (empty when nothing)
   */
  async checkIdToken(idToken, expected) {
    let claims;
    try {
      claims = jose.decodeJwt(idToken);
    } catch (e) {
      return { claims: null, problems: [`The id_token isn't a JWT: ${e.message}`] };
    }
    const problems = [];
    const iss = str(claims.iss);
    if (!iss) {
      return { claims, problems: ['The id_token has no iss'] };
    }
    if (!expected.issuer) {
      // the token's own iss picks the keys it's checked with: that proves nothing about who made it
      problems.push('The SMART configuration has no issuer, so the id_token\'s iss can\'t be checked against the server');
    } else if (baseOf(expected.issuer) !== baseOf(iss)) {
      problems.push(`The id_token's iss (${iss}) isn't the SMART configuration's issuer (${expected.issuer})`);
    }
    try {
      const oidc = await this.getJson(`${baseOf(iss)}/.well-known/openid-configuration`, 'The issuer\'s OpenID configuration');
      if (baseOf(str(oidc.issuer)) !== baseOf(iss)) {
        problems.push(`The OpenID configuration at ${baseOf(iss)} names another issuer (${str(oidc.issuer).substring(0, 200) || 'none'})`);
      }
      const jwks = await this.getJson(str(oidc.jwks_uri), 'The issuer\'s keys (jwks_uri)');
      await jose.jwtVerify(idToken, jose.createLocalJWKSet(jwks), { issuer: iss, audience: expected.clientId, clockTolerance: CLOCK_TOLERANCE_SECONDS,
        algorithms: ID_TOKEN_ALGS, requiredClaims: ID_TOKEN_CLAIMS });
    } catch (e) {
      problems.push(e instanceof SmartError ? e.message : `The id_token doesn't check out: ${e.message}`);
    }
    if (expected.nonce && claims.nonce !== expected.nonce) {
      problems.push('The id_token\'s nonce isn\'t the one sent');
    }
    return { claims, problems };
  }
}

/** A token response, with the tokens themselves left out */
function redactTokens(body) {
  const out = { ...body };
  for (const k of ['access_token', 'refresh_token', 'id_token']) {
    if (out[k]) {
      out[k] = '(not shown)';
    }
  }
  return out;
}

module.exports = { SmartClient, SmartError, ASSERTION_ALGS, ASSERTION_TYPE, scopesOf, baseOf, challengeOf, redactTokens, str };
