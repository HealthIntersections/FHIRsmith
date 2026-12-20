// FHIRsmith as a SMART App Launch client (library/fhir/smart-client.js, library/security/smart),
// and the tester's IPA runs authorized with it: against a fake SMART authorization server in
// front of the rest endpoint, which checks what a real one would (PKCE, the redirect URI, the
// client's authentication: the client secret, or the client assertion against the JWKS the
// client registered)

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const jose = require('jose');
const { auth, ADMIN_PASSWORD, setupAuth, mountAuth, makeUser, login, csrfOf } = require('../helpers/auth');
const keystore = require('../../library/security/keystore');
const smart = require('../../library/security/smart');
const htmlServer = require('../../library/html/html-server');
const TesterModule = require('../../tester/tester');
const { makeApp } = require('../rest/helpers');
const P = require('../../tester/ipa/profiles');
const { ipsToIpa } = require('../../rest/library/ips-to-ipa');
const { SmartClient, SmartError, ASSERTION_TYPE, challengeOf, redactTokens } = require('../../library/fhir/smart-client');
const DOCUMENT = require('../../rest/samples/ipa/ips-all-sections.json');

const FHIR_JSON = 'application/fhir+json';
const TOKEN = 'the-rest-endpoint-s-token';
const quiet = { info() {}, warn() {}, error() {}, debug() {} };
htmlServer.useLog(quiet);

async function principalOf(req) {
  return req.headers.authorization === `Bearer ${TOKEN}` ? { id: 1, login: 'client', isAdmin: true, has: () => true, scopes: () => [''] } : null;
}

function fakeValidator() {
  return {
    async validate() {
      return { resourceType: 'OperationOutcome', issue: [{ severity: 'information', code: 'informational', details: { text: 'All OK' } }] };
    }
  };
}

const TYPES = ['Patient', 'Practitioner', 'PractitionerRole', 'Organization', 'AllergyIntolerance', 'Condition', 'DocumentReference', 'Immunization',
  'MedicationRequest', 'MedicationStatement', 'Medication', 'Observation', 'Device', 'Binary'];

async function seed(base, doc, prefix) {
  const { bundle, patient } = ipsToIpa(doc, { prefix, only: TYPES });
  const res = await fetch(base, { method: 'POST', headers: { 'Content-Type': FHIR_JSON, Accept: FHIR_JSON, Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(bundle) });
  if (res.status !== 200) {
    throw new Error(`the transaction failed: ${res.status} ${await res.text()}`);
  }
  return patient;
}

function listen(handler) {
  const server = http.createServer(handler);
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function close(server) {
  server.closeAllConnections();
  return new Promise(resolve => server.close(resolve));
}

const random = () => crypto.randomBytes(18).toString('base64url');

/**
 * A SMART authorization server, with the FHIR server (the rest endpoint, at target) behind it at
 * /fhir: its own access tokens are swapped for the endpoint's. clients: client_id -> { type,
 * secret, jwks (URL), redirectUri }. What it refused, and why, is in refusals
 */
async function fakeSmart(target) {
  const s = { clients: new Map(), codes: new Map(), access: new Set(), refresh: new Map(), jtis: new Set(), refusals: [], patient: null, deny: false, origin: null };
  const { publicKey, privateKey } = await jose.generateKeyPair('ES256');
  const idpKey = { ...(await jose.exportJWK(publicKey)), kid: 'idp', alg: 'ES256', use: 'sig' };
  const app = express();
  const refuse = (res, status, error, why) => {
    s.refusals.push(why);
    res.status(status).json({ error, error_description: why });
  };
  app.get('/fhir/.well-known/smart-configuration', (req, res) => res.json({
    issuer: `${s.origin}/auth`, authorization_endpoint: `${s.origin}/auth/authorize`, token_endpoint: `${s.origin}/auth/token`,
    code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['private_key_jwt', 'client_secret_basic'],
    token_endpoint_auth_signing_alg_values_supported: ['ES384', 'RS384'], grant_types_supported: ['authorization_code', 'refresh_token'],
    scopes_supported: ['openid', 'fhirUser', 'launch/patient', 'offline_access', 'patient/*.rs'], capabilities: [...P.SMART_CAPABILITIES, 'client-confidential-symmetric']
  }));
  app.get('/auth/.well-known/openid-configuration', (req, res) => res.json({ issuer: `${s.origin}/auth`, jwks_uri: `${s.origin}/auth/jwks` }));
  app.get('/auth/jwks', (req, res) => res.json({ keys: [idpKey] }));
  app.get('/auth/authorize', (req, res) => {
    const q = req.query;
    const c = s.clients.get(q.client_id);
    if (!c) {
      return res.status(400).send(s.refusals.push('unknown client') && 'unknown client');
    }
    for (const [k, v] of [['response_type', 'code'], ['redirect_uri', c.redirectUri], ['aud', `${s.origin}/fhir`], ['code_challenge_method', 'S256']]) {
      if (q[k] !== v) {
        return res.status(400).send(s.refusals.push(`${k} is ${q[k]}`) && 'bad request');
      }
    }
    if (!q.state || !q.code_challenge || !q.scope) {
      return res.status(400).send(s.refusals.push('no state, challenge or scope') && 'bad request');
    }
    const back = new URL(c.redirectUri);
    back.searchParams.set('state', q.state);
    if (s.deny) {
      back.searchParams.set('error', 'access_denied');
      back.searchParams.set('error_description', 'The user said no');
    } else {
      const code = random();
      s.codes.set(code, { clientId: q.client_id, challenge: q.code_challenge, scope: q.scope, nonce: q.nonce, redirectUri: q.redirect_uri });
      back.searchParams.set('code', code);
    }
    res.redirect(302, back.toString());
  });
  // the client's authentication: which client, or null (refused, and said why)
  async function authenticate(req, res) {
    const b = req.body;
    if (req.headers.authorization) {
      const [id, secret] = Buffer.from(req.headers.authorization.replace(/^Basic /, ''), 'base64').toString().split(':').map(decodeURIComponent);
      const c = s.clients.get(id);
      if (!c || c.type !== 'symmetric' || c.secret !== secret) {
        return refuse(res, 401, 'invalid_client', 'the client secret is wrong');
      }
      return id;
    }
    if (b.client_assertion_type) {
      if (b.client_assertion_type !== ASSERTION_TYPE) {
        return refuse(res, 401, 'invalid_client', 'the assertion type is wrong');
      }
      const claims = jose.decodeJwt(b.client_assertion);
      const header = jose.decodeProtectedHeader(b.client_assertion);
      const c = s.clients.get(claims.iss);
      if (!c || c.type !== 'asymmetric') {
        return refuse(res, 401, 'invalid_client', 'not an asymmetric client');
      }
      if (header.jku !== c.jwks || !['ES384', 'RS384'].includes(header.alg) || header.typ !== 'JWT') {
        return refuse(res, 401, 'invalid_client', `the assertion's header is wrong: ${JSON.stringify(header)}`);
      }
      try {
        const keys = await (await fetch(c.jwks)).json();
        await jose.jwtVerify(b.client_assertion, jose.createLocalJWKSet(keys), { issuer: claims.iss, subject: claims.iss, audience: `${s.origin}/auth/token`, algorithms: ['ES384', 'RS384'] });
      } catch (e) {
        return refuse(res, 401, 'invalid_client', `the assertion doesn't check out: ${e.message}`);
      }
      if (!claims.jti || s.jtis.has(claims.jti) || claims.exp - Math.floor(Date.now() / 1000) > 300) {
        return refuse(res, 401, 'invalid_client', 'the assertion\'s jti or exp is wrong');
      }
      s.jtis.add(claims.jti);
      return claims.iss;
    }
    const c = s.clients.get(b.client_id);
    if (!c || c.type !== 'public') {
      return refuse(res, 401, 'invalid_client', 'a confidential client without its authentication');
    }
    return b.client_id;
  }
  async function tokens(clientId, grant) {
    const scopes = grant.scope.split(' ');
    const out = { access_token: random(), token_type: 'Bearer', expires_in: 3600, scope: grant.scope, patient: grant.patient };
    s.access.add(out.access_token);
    if (scopes.includes('offline_access')) {
      out.refresh_token = random();
      s.refresh.set(out.refresh_token, { ...grant, clientId });
    }
    if (scopes.includes('openid')) {
      out.id_token = await new jose.SignJWT({ fhirUser: `Patient/${grant.patient}`, ...(grant.nonce ? { nonce: grant.nonce } : {}) })
        .setProtectedHeader({ alg: 'ES256', kid: 'idp' }).setIssuer(`${s.origin}/auth`).setAudience(clientId).setSubject('user-1')
        .setIssuedAt().setExpirationTime('5m').sign(privateKey);
    }
    return out;
  }
  app.post('/auth/token', express.urlencoded({ extended: false }), async (req, res) => {
    const clientId = await authenticate(req, res);
    if (!clientId || res.headersSent) {
      return;
    }
    const b = req.body;
    if (b.grant_type === 'authorization_code') {
      const g = s.codes.get(b.code);
      s.codes.delete(b.code);
      if (!g || g.clientId !== clientId || g.redirectUri !== b.redirect_uri || challengeOf(b.code_verifier || '') !== g.challenge) {
        return refuse(res, 400, 'invalid_grant', 'the code, the redirect URI or the verifier is wrong');
      }
      return res.json(await tokens(clientId, { scope: g.scope, nonce: g.nonce, patient: s.patient }));
    }
    if (b.grant_type === 'refresh_token') {
      const g = s.refresh.get(b.refresh_token);
      s.refresh.delete(b.refresh_token);
      if (!g || g.clientId !== clientId) {
        return refuse(res, 400, 'invalid_grant', 'the refresh token is wrong');
      }
      return res.json(await tokens(clientId, { scope: g.scope, patient: g.patient }));
    }
    refuse(res, 400, 'unsupported_grant_type', b.grant_type);
  });
  // the FHIR server: the access token swapped for the endpoint's
  app.use('/fhir', async (req, res) => {
    const given = (req.headers.authorization || '').replace(/^Bearer /, '');
    const up = await fetch(target + req.url, { headers: { Accept: req.headers.accept || FHIR_JSON, ...(s.access.has(given) ? { Authorization: `Bearer ${TOKEN}` } : {}) } });
    res.status(up.status).type(up.headers.get('content-type') || FHIR_JSON).send(Buffer.from(await up.arrayBuffer()));
  });
  s.server = await listen(app);
  s.origin = `http://127.0.0.1:${s.server.address().port}`;
  return s;
}

describe('the SMART client', () => {
  test('a configuration: what a standalone launch needs', () => {
    expect(SmartClient.problemsOf({ authorization_endpoint: 'https://a/authorize', token_endpoint: 'https://a/token', code_challenge_methods_supported: ['S256'] })).toEqual([]);
    expect(SmartClient.problemsOf({ code_challenge_methods_supported: ['plain'] })).toEqual([
      'It has no authorization_endpoint', 'It has no token_endpoint', 'Its code_challenge_methods_supported doesn\'t include S256 (SMART requires PKCE S256)']);
  });

  test('the authorization request: PKCE, aud, state, and a nonce with openid', () => {
    const c = new SmartClient();
    const b = c.begin({ config: { authorization_endpoint: 'https://auth.example.org/authorize?x=1' }, base: 'https://fhir.example.org/r4/', clientId: 'me',
      redirectUri: 'https://fhirsmith.example.org/smart/callback', scope: 'launch/patient openid patient/*.rs' });
    const u = new URL(b.url);
    expect(u.searchParams.get('x')).toBe('1');
    expect(u.searchParams.get('aud')).toBe('https://fhir.example.org/r4');
    expect(u.searchParams.get('code_challenge')).toBe(challengeOf(b.verifier));
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(u.searchParams.get('state')).toBe(b.state);
    expect(u.searchParams.get('nonce')).toBe(b.nonce);
    expect(new URL(c.begin({ config: { authorization_endpoint: 'https://a/authorize' }, base: 'https://b', clientId: 'me', redirectUri: 'https://c', scope: 'patient/*.rs' }).url)
      .searchParams.has('nonce')).toBe(false);
  });

  test('only https, unless private addresses are allowed; no credentials in URLs', () => {
    const c = new SmartClient();
    expect(() => c.begin({ config: { authorization_endpoint: 'http://a/authorize' }, base: 'https://b', clientId: 'me', redirectUri: 'https://c', scope: 'x' })).toThrow(SmartError);
    expect(() => c.checkAddress('https://u:p@a/token', 'token endpoint')).toThrow(/user name or password/);
    expect(new SmartClient({ allowPrivateAddresses: true }).checkAddress('http://127.0.0.1/token', 'token endpoint').host).toBe('127.0.0.1');
  });

  test('assertion algorithms: what the server takes, of ES384 and RS384', () => {
    expect(SmartClient.assertionAlgs({})).toEqual(['ES384', 'RS384']);
    expect(SmartClient.assertionAlgs({ token_endpoint_auth_signing_alg_values_supported: ['RS384', 'RS256'] })).toEqual(['RS384']);
    expect(SmartClient.assertionAlgs({ token_endpoint_auth_signing_alg_values_supported: ['RS256'] })).toEqual([]);
  });

  test('records leave the tokens out', () => {
    expect(redactTokens({ access_token: 'a', refresh_token: 'b', id_token: 'c', scope: 'x' })).toEqual(
      { access_token: '(not shown)', refresh_token: '(not shown)', id_token: '(not shown)', scope: 'x' });
  });

  test('no nonce is kept when none is sent (no openid)', () => {
    const b = new SmartClient().begin({ config: { authorization_endpoint: 'https://a/authorize' }, base: 'https://b', clientId: 'me', redirectUri: 'https://c', scope: 'patient/*.rs' });
    expect(b.nonce).toBeNull();
  });

  test('a server that sends its headers, then trickles: the deadline is for the whole response', async () => {
    const slow = await listen((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.write('{');
      const t = setInterval(() => res.write(' '), 100);
      res.on('close', () => clearInterval(t));
    });
    try {
      const started = Date.now();
      await expect(new SmartClient({ allowPrivateAddresses: true, timeoutMs: 500 }).getJson(`http://127.0.0.1:${slow.address().port}/x`, 'The configuration'))
        .rejects.toThrow('The configuration: no complete response within 0.5 s');
      expect(Date.now() - started).toBeLessThan(3000);
    } finally {
      await close(slow);
    }
  });

  test('a private address: refused, without naming what the host resolves to', async () => {
    const e = await new SmartClient().getJson('https://localhost:1/x', 'The configuration').catch(x => x);
    expect(e).toBeInstanceOf(SmartError);
    expect(e.message).toBe('The configuration: the address isn\'t a public one');
  });
});

describe('checking an id_token', () => {
  let issuer;
  let origin;
  let keys;
  let oidcIssuer;
  const client = new SmartClient({ allowPrivateAddresses: true });

  beforeAll(async () => {
    keys = await jose.generateKeyPair('ES256');
    const jwk = { ...(await jose.exportJWK(keys.publicKey)), kid: 'k1', alg: 'ES256', use: 'sig' };
    const app = express();
    app.get('/.well-known/openid-configuration', (req, res) => res.json({ issuer: oidcIssuer, jwks_uri: `${origin}/jwks` }));
    app.get('/jwks', (req, res) => res.json({ keys: [jwk] }));
    issuer = await listen(app);
    origin = `http://127.0.0.1:${issuer.address().port}`;
  });

  afterAll(() => close(issuer));

  beforeEach(() => {
    oidcIssuer = origin;
  });

  function token(claims, { exp = true, iat = true } = {}) {
    let t = new jose.SignJWT({ nonce: 'n', ...claims }).setProtectedHeader({ alg: 'ES256', kid: 'k1' }).setIssuer(origin).setAudience('me').setSubject('user-1');
    if (iat) {
      t = t.setIssuedAt();
    }
    if (exp) {
      t = t.setExpirationTime('5m');
    }
    return t.sign(keys.privateKey);
  }

  test('a good one: no problems', async () => {
    expect((await client.checkIdToken(await token({}), { clientId: 'me', nonce: 'n', issuer: origin })).problems).toEqual([]);
  });

  test('no exp: refused', async () => {
    const { problems } = await client.checkIdToken(await token({}, { exp: false }), { clientId: 'me', nonce: 'n', issuer: origin });
    expect(problems).toEqual([expect.stringContaining('"exp"')]);
  });

  test('HS256 (a key the client doesn\'t share): refused', async () => {
    const t = await new jose.SignJWT({ nonce: 'n' }).setProtectedHeader({ alg: 'HS256', kid: 'k1' }).setIssuer(origin).setAudience('me').setSubject('u')
      .setIssuedAt().setExpirationTime('5m').sign(crypto.randomBytes(32));
    const { problems } = await client.checkIdToken(t, { clientId: 'me', nonce: 'n', issuer: origin });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^The id_token doesn't check out/);
  });

  test('no issuer in the SMART configuration: said, since the token\'s own iss chose the keys', async () => {
    const { problems } = await client.checkIdToken(await token({}), { clientId: 'me', nonce: 'n' });
    expect(problems).toEqual(['The SMART configuration has no issuer, so the id_token\'s iss can\'t be checked against the server']);
  });

  test('an OpenID configuration that names another issuer: said', async () => {
    oidcIssuer = 'https://elsewhere.example.org';
    const { problems } = await client.checkIdToken(await token({}), { clientId: 'me', nonce: 'n', issuer: origin });
    expect(problems).toEqual([`The OpenID configuration at ${origin} names another issuer (https://elsewhere.example.org)`]);
  });
});

describe('IPA runs authorized with SMART App Launch', () => {
  let rest;
  let patient;
  let idp;
  let fhirBase;
  let app;
  let server;
  let origin;
  let tester;
  let dir;
  let carol;
  let admin;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tester-smart-'));
    rest = await makeApp('sqlite', { settings: { instantiates: [P.IPA_CAPABILITY_STATEMENTS[0]] }, principal: principalOf });
    const restBase = `http://127.0.0.1:${rest.app.address().port}/r4`;
    patient = await seed(restBase, DOCUMENT, 'ips');
    idp = await fakeSmart(restBase);
    idp.patient = patient;
    fhirBase = `${idp.origin}/fhir`;
    app = express();
    server = await listen(app);
    origin = `http://127.0.0.1:${server.address().port}`;
    setupAuth({ publicUrl: origin });
    admin = await makeUser('admin', ADMIN_PASSWORD, { admin: true });
    carol = await makeUser('carol', 'carol-password-long-enough');
    await makeUser('dave', 'dave-password-long-enough');
    mountAuth(app);
    keystore.initialize({ database: ':memory:', privateDatabase: ':memory:' }, { log: quiet, auth });
    smart.initialize({ database: ':memory:', allowPrivateAddresses: true }, { log: quiet, dataDir: dir, auth, keystore });
    app.use('/smart', smart.router());
    tester = new TesterModule({ countRequest() {}, addTask() {}, taskDone() {}, taskError() {} }, quiet);
    await tester.initialize({ database: path.join(dir, 'tester.db'), allowPrivateAddresses: true, npm: { control: false } },
      { queueMs: 60 * 60 * 1000, autoStart: false, ipaValidator: fakeValidator(), txValidator: {}, smart });
    app.use('/tester', tester.router);
  }, 60000);

  afterAll(async () => {
    await tester.shutdown();
    smart.shutdown();
    keystore.shutdown();
    await close(server);
    await close(idp.server);
    await rest.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  async function as(name, password) {
    const { agent } = await login(server, name, password);
    return { agent, csrf: await csrfOf(agent, '/tester?kind=ipa') };
  }

  async function finish() {
    for (let i = 0; i < 100 && (tester.current || tester.store.nextQueued()); i++) {
      if (tester.current) {
        await tester.current.done;
      } else {
        await tester.next();
      }
    }
  }

  /** The form posted; the authorization server's answer; the callback: each step's response */
  async function launch(agent, csrf, fields) {
    const out = { start: await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: fhirBase, _csrf: csrf, ...fields }) };
    if (out.start.status !== 303) {
      return out;
    }
    out.authz = await fetch(out.start.headers.location, { redirect: 'manual' });
    if (out.authz.status !== 302) {
      return out;
    }
    const back = new URL(out.authz.headers.get('location'));
    out.done = await agent.get(back.pathname + back.search);
    out.runId = out.done.status === 303 ? out.done.headers.location.split('/').pop() : null;
    return out;
  }

  function smartResults(id) {
    return Object.fromEntries(tester.store.results(id).filter(r => r.GroupName === 'SMART App Launch').map(r => [r.Name, `${r.Outcome}${r.Message ? ': ' + r.Message : ''}`]));
  }

  const ALL_PASS = {
    'A standalone launch (launch-standalone)': 'pass',
    'The patient in context (context-standalone-patient)': 'pass',
    'Patient scopes (permission-patient)': 'pass',
    'OpenID Connect (sso-openid-connect)': 'pass',
    'Refreshing the token (permission-offline)': 'pass'
  };

  function expectAllPass(id) {
    const got = smartResults(id);
    for (const [name, outcome] of Object.entries(ALL_PASS)) {
      expect([name, got[name].split(':')[0]]).toEqual([name, outcome]);
    }
  }

  test('the administrator registers known servers; others can\'t', async () => {
    const { agent } = await login(server, 'admin', ADMIN_PASSWORD);
    const csrf = await csrfOf(agent, '/smart/admin');
    const page = await agent.get('/smart/admin');
    expect(page.status).toBe(200);
    expect(page.text).toContain(`${origin}/smart/callback`);
    expect(page.text).toContain(`${origin}/smart/jwks/system.json`);
    const add = (fields) => agent.post('/smart/admin/add').type('form').send({ _csrf: csrf, label: 'Test IdP', base: fhirBase, clientId: 'fhirsmith', clientType: 'asymmetric', enabled: '1', ...fields });
    // refused: no label; a secret from anywhere; a base with a query
    for (const [fields, message] of [[{ label: '' }, 'needs a label'], [{ clientType: 'symmetric', secretEnv: 'HOME' }, 'must start FHIRSMITH_SMART_'],
      [{ clientType: 'symmetric', secretFile: '../config.json' }, 'is a name in the data folder'], [{ base: `${fhirBase}?x=1` }, 'no user name, password, query']]) {
      await add(fields);
      expect((await agent.get('/smart/admin')).text).toContain(message);
    }
    expect(smart.servers()).toEqual([]);
    expect((await add({})).status).toBe(302);
    expect((await add({ label: 'Again' })).status).toBe(302);
    expect((await agent.get('/smart/admin')).text).toContain('already has a registration with that client_id');
    expect(smart.servers().map(s => [s.label, s.client_type])).toEqual([['Test IdP', 'asymmetric']]);
    idp.clients.set('fhirsmith', { type: 'asymmetric', jwks: `${origin}/smart/jwks/system.json`, redirectUri: `${origin}/smart/callback` });
    // the check: the configuration is fine, but there's no system key yet
    await agent.post(`/smart/admin/${smart.servers()[0].id}/check`).type('form').send({ _csrf: csrf });
    expect((await agent.get('/smart/admin')).text).toContain('the system has no EC P-384 or RSA key pair');
    // not for anyone else
    const { agent: c } = await login(server, 'carol', 'carol-password-long-enough');
    expect((await c.get('/smart/admin')).status).toBe(403);
    expect((await c.post('/smart/admin/add').type('form').send({ _csrf: await csrfOf(c, '/smart'), label: 'x', base: fhirBase, clientId: 'x', clientType: 'public' })).status).toBe(403);
  });

  test('an administrator withdraws a known server by unticking "Available to users" (an unticked box isn\'t sent)', async () => {
    const { agent } = await login(server, 'admin', ADMIN_PASSWORD);
    const csrf = await csrfOf(agent, '/smart/admin');
    const id = smart.servers()[0].id;
    const fields = { _csrf: csrf, label: 'Test IdP', base: fhirBase, clientId: 'fhirsmith', clientType: 'asymmetric' };
    expect((await agent.post(`/smart/admin/${id}/save`).type('form').send(fields)).status).toBe(302);
    expect(smart.server(id).enabled).toBeFalsy();
    const c = await as('carol', 'carol-password-long-enough');
    const r = await c.agent.post('/tester/run').type('form').send({ kind: 'ipa', server: fhirBase, _csrf: c.csrf, authorize: 'known', smartServer: id, patient });
    expect(r.status).toBe(400);
    expect(r.text).toContain('That known server isn&#39;t available');
    // the administrator can still check it (it gets as far as the system's keys)
    await agent.post(`/smart/admin/${id}/check`).type('form').send({ _csrf: csrf });
    const page = (await agent.get('/smart/admin')).text;
    expect(page).toContain('the system has no EC P-384 or RSA key pair');
    expect(page).not.toContain('isn&#39;t available');
    expect((await agent.post(`/smart/admin/${id}/save`).type('form').send({ ...fields, enabled: '1' })).status).toBe(302);
    expect(smart.server(id).enabled).toBeTruthy();
  });

  test('the JWKS: system keys for known servers, a user\'s own keys at their own URL; standard members only', async () => {
    await keystore.create(auth.principalById(admin), 'EC-P384', { system: true });
    // (a key type SMART doesn't sign with isn't listed)
    await keystore.create(auth.principalById(admin), 'Ed25519', { system: true });
    await keystore.create(auth.principalById(carol), 'EC-P384');
    const system = (await request(server).get('/smart/jwks/system.json')).body;
    expect(system.keys.map(k => [k.kty, k.crv, k.alg])).toEqual([['EC', 'P-384', 'ES384']]);
    expect(Object.keys(system.keys[0]).sort()).toEqual(['alg', 'crv', 'kid', 'kty', 'use', 'x', 'y']);
    const mine = (await request(server).get(new URL(smart.jwksUrl(origin, carol)).pathname)).body;
    expect(mine.keys).toHaveLength(1);
    expect(mine.keys[0].kid).not.toBe(system.keys[0].kid);
    expect((await request(server).get('/smart/jwks/not-a-handle-at-all.json')).status).toBe(404);
    expect((await request(server).get('/smart/jwks/x.json')).status).toBe(404);
    // the /smart page says what to register with
    const { agent } = await login(server, 'carol', 'carol-password-long-enough');
    const page = await agent.get('/smart');
    expect(page.text).toContain(smart.jwksUrl(origin, carol));
    expect(page.text).toContain('Test IdP');
  });

  test('the form offers SMART: the known servers, the redirect URI and the user\'s JWKS URL', async () => {
    const { agent } = await as('carol', 'carol-password-long-enough');
    const page = await agent.get('/tester?kind=ipa');
    expect(page.text).toContain('name="authorize" value="known"');
    expect(page.text).toContain('Test IdP');
    expect(page.text).toContain(`${origin}/smart/callback`);
    expect(page.text).toContain(smart.jwksUrl(origin, carol));
    expect(page.text).toContain('(your keys: ES384)');
    expect(page.text).toContain('The run can be authorized with SMART App Launch');
    expect(page.text).not.toContain('(yet)');
  });

  test('a known server (asymmetric, the system key): the run uses the tokens; the SMART tests pass; nothing secret is kept or shown', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const r = await launch(agent, csrf, { authorize: 'known', smartServer: smart.servers()[0].id, patient });
    expect(r.start.status).toBe(303);
    expect(r.authz.status).toBe(302);
    expect(r.done.status).toBe(303);
    expect(r.done.headers.location).toBe(`/tester/runs/${r.runId}`);
    expect(idp.refusals).toEqual([]);
    const queued = tester.store.db.prepare('SELECT Token, Smart FROM Runs WHERE Id = ?').get(r.runId);
    expect(queued.Token).toBeTruthy();
    expect(JSON.parse(queued.Smart).refreshToken).toBeTruthy();
    await finish();
    const run = tester.store.get(r.runId);
    expect(run.Status).toBe('completed');
    expect(run.Patient).toBe(patient);
    expect(run.Pass).toBeGreaterThan(50);
    expectAllPass(r.runId);
    expect(smartResults(r.runId)['The patient in context (context-standalone-patient)']).toBe('pass');
    expect(idp.refusals).toEqual([]);
    // the token and the SMART details are gone; the pages show none of the tokens
    expect(tester.store.db.prepare('SELECT Token, Smart FROM Runs WHERE Id = ?').get(r.runId)).toEqual({ Token: null, Smart: null });
    const page = await request(server).get(`/tester/runs/${r.runId}`);
    expect(page.text).toContain('SMART App Launch');
    for (const t of [...idp.access]) {
      expect(page.text).not.toContain(t);
    }
    const seq = tester.store.results(r.runId).find(x => x.Name === 'A standalone launch (launch-standalone)').Seq;
    const detail = await request(server).get(`/tester/runs/${r.runId}/tests/${seq}`);
    expect(detail.text).toContain(`POST ${idp.origin}/auth/token`);
    expect(detail.text).toContain('(not shown)');
    expect(detail.text).toContain('client-confidential-asymmetric');
  }, 120000);

  test('the user\'s own registration: public, and the patient chosen in the launch', async () => {
    idp.clients.set('carol-public', { type: 'public', redirectUri: `${origin}/smart/callback` });
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const r = await launch(agent, csrf, { authorize: 'own', clientId: 'carol-public', clientType: 'public', patient: '' });
    expect(r.done.status).toBe(303);
    await finish();
    expect(tester.store.get(r.runId).Patient).toBe(patient);
    expectAllPass(r.runId);
  }, 120000);

  test('the user\'s own registration: symmetric, with the secret given on the form', async () => {
    idp.clients.set('carol-symmetric', { type: 'symmetric', secret: 'carol-s-client-secret', redirectUri: `${origin}/smart/callback` });
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    // the secret waits sealed: in the session until the callback, then with the queued run
    const start = await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: fhirBase, _csrf: csrf, authorize: 'own', clientId: 'carol-symmetric',
      clientType: 'symmetric', clientSecret: 'carol-s-client-secret', patient });
    expect(start.status).toBe(303);
    const sessions = () => JSON.stringify(auth.store.db.prepare('SELECT * FROM sessions').all());
    expect(sessions()).toContain('sealedSecret');
    expect(sessions()).not.toContain('carol-s-client-secret');
    const back = new URL((await fetch(start.headers.location, { redirect: 'manual' })).headers.get('location'));
    const done = await agent.get(back.pathname + back.search);
    expect(done.status).toBe(303);
    const r = { runId: done.headers.location.split('/').pop() };
    const queued = tester.store.db.prepare('SELECT Smart FROM Runs WHERE Id = ?').get(r.runId).Smart;
    expect(queued).toContain('sealedSecret');
    expect(queued).not.toContain('carol-s-client-secret');
    await finish();
    expectAllPass(r.runId);
    const all = tester.store.results(r.runId).map(x => tester.store.result(r.runId, x.Seq));
    expect(JSON.stringify(all)).not.toContain('carol-s-client-secret');
    // the wrong secret: the token endpoint refuses, and the page says so
    const wrong = await launch(agent, csrf, { authorize: 'own', clientId: 'carol-symmetric', clientType: 'symmetric', clientSecret: 'not-it', patient });
    expect(wrong.done.status).toBe(502);
    expect(wrong.done.text).toContain('invalid_client');
  }, 120000);

  test('the user\'s own registration: asymmetric, signed with their own key - not the system\'s', async () => {
    idp.clients.set('carol-asymmetric', { type: 'asymmetric', jwks: smart.jwksUrl(origin, carol), redirectUri: `${origin}/smart/callback` });
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const r = await launch(agent, csrf, { authorize: 'own', clientId: 'carol-asymmetric', clientType: 'asymmetric', patient });
    expect(r.done.status).toBe(303);
    await finish();
    expectAllPass(r.runId);
    // the known server's client_id, as their own: signed with their key, which isn't the one registered
    idp.refusals.length = 0;
    const stolen = await launch(agent, csrf, { authorize: 'own', clientId: 'fhirsmith', clientType: 'asymmetric', patient });
    expect(stolen.done.status).toBe(502);
    expect(idp.refusals[0]).toMatch(/header is wrong|doesn't check out/);
    // dave has no key: refused before the browser goes anywhere
    idp.clients.set('dave-asymmetric', { type: 'asymmetric', jwks: smart.jwksUrl(origin, 3), redirectUri: `${origin}/smart/callback` });
    const d = await as('dave', 'dave-password-long-enough');
    const none = await launch(d.agent, d.csrf, { authorize: 'own', clientId: 'dave-asymmetric', clientType: 'asymmetric', patient });
    expect(none.done.status).toBe(400);
    expect(none.done.text).toContain('You have no EC P-384 or RSA key pair');
  }, 120000);

  test('the callback: only once, only for who began it, and the server\'s refusal said', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const start = await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: fhirBase, _csrf: csrf, authorize: 'known', smartServer: smart.servers()[0].id, patient });
    const back = new URL((await fetch(start.headers.location, { redirect: 'manual' })).headers.get('location'));
    // someone else, with carol's code and state
    const d = await as('dave', 'dave-password-long-enough');
    expect((await d.agent.get(back.pathname + back.search)).status).toBe(400);
    // a state that isn't the one sent; one of the same length in characters, but not in bytes
    expect((await agent.get(`/smart/callback?code=x&state=${'y'.repeat(32)}`)).status).toBe(400);
    expect((await agent.get(`/smart/callback?code=x&state=${encodeURIComponent('é'.repeat(32))}`)).status).toBe(400);
    // (that used up carol's pending authorization too)
    expect((await agent.get(back.pathname + back.search)).status).toBe(400);
    expect(tester.store.activeFor(carol)).toBeNull();
    // the server refused
    idp.deny = true;
    try {
      const r = await launch(agent, csrf, { authorize: 'known', smartServer: smart.servers()[0].id, patient });
      expect(r.done.status).toBe(400);
      expect(r.done.text).toContain('access was refused');
    } finally {
      idp.deny = false;
    }
  }, 60000);

  test('two callbacks at once with the same code and state: one run', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const start = await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: fhirBase, _csrf: csrf, authorize: 'known', smartServer: smart.servers()[0].id, patient });
    const back = new URL((await fetch(start.headers.location, { redirect: 'manual' })).headers.get('location'));
    const both = await Promise.all([agent.get(back.pathname + back.search), agent.get(back.pathname + back.search)]);
    expect(both.map(x => x.status).sort()).toEqual([303, 400]);
    await finish();
  }, 120000);

  test('a private run authorized with SMART: its launch, and the token exchange, are only for who asked', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const r = await launch(agent, csrf, { authorize: 'known', smartServer: smart.servers()[0].id, patient, private: 'on' });
    expect(r.done.status).toBe(303);
    await finish();
    expect(Number(tester.store.get(r.runId).Private)).toBe(1);
    const seq = tester.store.results(r.runId).find(x => x.Name === 'A standalone launch (launch-standalone)').Seq;
    const path = `/tester/runs/${r.runId}/tests/${seq}`;
    expect((await agent.get(path)).text).toContain(`POST ${idp.origin}/auth/token`);
    const d = await as('dave', 'dave-password-long-enough');
    for (const page of [await d.agent.get(path), await request(server).get(path)]) {
      expect(page.text).toContain('The run is private');
      expect(page.text).not.toContain('/auth/token');
    }
  }, 120000);

  test('a run with a token given: the SMART tests are skipped', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const r = await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: fhirBase, _csrf: csrf, authorize: 'token', token: [...idp.access][0], patient });
    expect(r.status).toBe(303);
    await finish();
    const id = r.headers.location.split('/').pop();
    expect(Object.values(smartResults(id)).every(x => x.startsWith('skip'))).toBe(true);
  }, 120000);
});
