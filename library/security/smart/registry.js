// library/security/smart/registry.js
// FHIRsmith as a SMART App Launch client, for any module (the tester's IPA runs first): the
// known servers an administrator registered FHIRsmith with, the users' own registrations, the
// keys client assertions are signed with, and the authorization flow's two ends - begin(), which
// sends the browser to the server, and the callback (/smart/callback), which exchanges the code
// and hands the tokens to the module that began it. See README.md.
//
// Keys (library/security/keystore): a known server's assertions are signed with a system key,
// and its JWKS (/smart/jwks/system.json) has only system keys; a user's own registration is
// signed with their own key pair, and their JWKS (/smart/jwks/{handle}.json) has only theirs. So
// a user who types a known server's client_id as their own gets nothing: the server doesn't know
// their key for that client.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { SmartDb } = require('./store');
const { SmartClient, SmartError, baseOf, str } = require('../../fhir/smart-client');
const { createGuardedAgents } = require('../ssrf-guard');
const { tokenMatches } = require('../request-token');

const DEFAULT_DATABASE = 'smart.db';
const CLIENT_TYPES = { public: 'public', asymmetric: 'confidential asymmetric (private_key_jwt)', symmetric: 'confidential symmetric (client secret)' };
// what a standalone patient launch asks for, unless the registration says otherwise
const DEFAULT_SCOPE = 'launch/patient openid fhirUser offline_access patient/*.rs';
// the key types SMART client assertions can be signed with, and the algorithm for each
const ASSERTION_KEYS = { ES384: 'EC-P384', RS384: 'RSA' };
const STATE_MS = 10 * 60 * 1000;
const SECRET_ENV_PREFIX = 'FHIRSMITH_SMART_';
const SECRET_FOLDER = 'smart-secrets';
const LABEL_MAX = 100;
// a user's own client secret is kept sealed (AES-256-GCM, a key derived from auth.sessionSecret)
// wherever it waits - the session until the callback, a run's record until the run ends - and
// opened only to make a request
const SEAL_INFO = 'fhirsmith smart client secret';

/** A string, trimmed; '' for anything else */
function trimmed(v) {
  return str(v).trim();
}

class SmartRegistry {
  constructor() {
    this.initialized = false;
    this.handlers = new Map();
  }

  /**
   * @param {Object} config - the top-level smart block: { enabled, database, allowPrivateAddresses, timeout, scope }
   * @param {Object} options
   * @param {Object} [options.log]
   * @param {string} [options.databasesDir]
   * @param {string} [options.dataDir] - for symmetric secrets' files (smart-secrets/)
   * @param {Object} [options.auth] - library/security/auth (default: the server's)
   * @param {Object} [options.keystore] - library/security/keystore (default: the server's)
   */
  initialize(config, { log, databasesDir, dataDir, auth, keystore } = {}) {
    this.shutdown();
    this.config = config || {};
    this.log = log || console;
    this.auth = auth || require('../auth');
    this.keystore = keystore || require('../keystore');
    const folders = require('../../server/folder-setup');
    this.dataDir = dataDir || folders.dataDir();
    const db = this.config.database || DEFAULT_DATABASE;
    this.dbPath = db === ':memory:' || path.isAbsolute(db) ? db : path.join(databasesDir || folders.databasesDir(), db);
    this.db = new SmartDb(this.dbPath);
    this.allowPrivate = !!this.config.allowPrivateAddresses;
    this.timeoutMs = (typeof this.config.timeout === 'number' && this.config.timeout > 0 ? this.config.timeout : 20) * 1000;
    this.defaultScope = trimmed(this.config.scope) || DEFAULT_SCOPE;
    // one set of guarded agents for every SMART request (not a keep-alive pool per flow)
    this.agents = createGuardedAgents({ allowPrivate: this.allowPrivate });
    const secret = typeof this.auth.cookieSecret === 'string' && this.auth.cookieSecret ? this.auth.cookieSecret : crypto.randomBytes(64).toString('hex');
    this.sealKey = Buffer.from(crypto.hkdfSync('sha256', secret, Buffer.alloc(0), SEAL_INFO, 32));
    this.initialized = true;
    this.log.info(`SMART: known servers in ${this.dbPath}`);
  }

  shutdown() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
    if (this.agents) {
      this.agents.httpAgent.destroy();
      this.agents.httpsAgent.destroy();
      this.agents = null;
    }
    this.initialized = false;
  }

  requireInitialized() {
    if (!this.initialized) {
      throw new SmartError('SMART on FHIR isn\'t turned on on this server (the smart block in config.json)');
    }
  }

  /** A SMART client, with the registry's settings; onExchange records the requests (a test's) */
  client(onExchange) {
    return new SmartClient({ allowPrivateAddresses: this.allowPrivate, timeoutMs: this.timeoutMs, agents: this.agents, onExchange });
  }

  /** A secret, sealed: base64url(iv | tag | ciphertext) */
  seal(text) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', this.sealKey, iv);
    const out = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
    return Buffer.concat([iv, c.getAuthTag(), out]).toString('base64url');
  }

  /** A sealed secret, opened; throws SmartError when it can't be (another server's, or tampered with) */
  unseal(sealed) {
    try {
      const b = Buffer.from(String(sealed), 'base64url');
      if (b.length < 29) {
        throw new Error('too short');
      }
      const d = crypto.createDecipheriv('aes-256-gcm', this.sealKey, b.subarray(0, 12));
      d.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
    } catch (e) {
      throw new SmartError('Your registration\'s secret can\'t be read here: start again');
    }
  }

  /** The server's address for links and the redirect URI */
  publicUrl(req) {
    return this.auth.publicUrl(req);
  }

  /** The JWKS URL for an owner's client assertions: the system's, or the user's (by their handle) */
  jwksUrl(publicUrl, owner) {
    return owner === this.keystore.SYSTEM ? `${publicUrl}/smart/jwks/system.json` : `${publicUrl}/smart/jwks/${this.db.handleFor(owner)}.json`;
  }

  // ---- known servers ----

  servers({ enabledOnly = false } = {}) {
    this.requireInitialized();
    return this.db.servers().filter(s => !enabledOnly || s.enabled);
  }

  server(id) {
    this.requireInitialized();
    return this.db.server(Number(id));
  }

  /** A known server's fields from a form, checked; throws SmartError */
  checkServerFields(input) {
    const s = {
      label: trimmed(input.label).substring(0, LABEL_MAX), base: baseOf(trimmed(input.base)), clientId: trimmed(input.clientId), clientType: trimmed(input.clientType),
      secretEnv: trimmed(input.secretEnv), secretFile: trimmed(input.secretFile), scope: trimmed(input.scope),
      // (an unticked checkbox isn't sent at all: only a ticked one, or true, is enabled)
      enabled: input.enabled === true || input.enabled === '1' || input.enabled === 'on',
      notes: trimmed(input.notes).substring(0, 2000)
    };
    if (!s.label) {
      throw new SmartError('A known server needs a label');
    }
    let u;
    try {
      u = new URL(s.base);
    } catch (e) {
      throw new SmartError('The server\'s FHIR base isn\'t a URL');
    }
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && this.allowPrivate)) {
      throw new SmartError('The server\'s FHIR base must be https');
    }
    if (u.username || u.password || u.search || u.hash) {
      throw new SmartError('The server\'s FHIR base has no user name, password, query or fragment');
    }
    if (!s.clientId || s.clientId.length > 256) {
      throw new SmartError('A known server needs the client_id it gave FHIRsmith');
    }
    if (!Object.prototype.hasOwnProperty.call(CLIENT_TYPES, s.clientType)) {
      throw new SmartError('Which kind of client is FHIRsmith registered as: public, asymmetric or symmetric?');
    }
    if (s.clientType === 'symmetric') {
      if (!s.secretEnv === !s.secretFile) {
        throw new SmartError('A symmetric client\'s secret: give an environment variable or a file (one of them)');
      }
      this.checkSecretName(s.secretEnv, s.secretFile);
    } else {
      s.secretEnv = '';
      s.secretFile = '';
    }
    if (s.scope.length > 1000) {
      throw new SmartError('The scope is too long');
    }
    return s;
  }

  /**
   * Where a symmetric secret may come from: an environment variable named FHIRSMITH_SMART_..., or
   * a file in the data folder's smart-secrets/ - not any variable or file on the machine (an
   * administrator could otherwise send a database password to a server of their choosing)
   */
  checkSecretName(env, file) {
    if (env && !(/^[A-Z0-9_]{1,100}$/.test(env) && env.startsWith(SECRET_ENV_PREFIX) && env.length > SECRET_ENV_PREFIX.length)) {
      throw new SmartError(`The environment variable's name must start ${SECRET_ENV_PREFIX} (capitals, digits and _)`);
    }
    if (file && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(file)) {
      throw new SmartError(`The file is a name in the data folder's ${SECRET_FOLDER}/ folder (letters, digits, . _ -)`);
    }
  }

  addServer(p, input) {
    this.requireInitialized();
    const s = this.checkServerFields(input);
    try {
      return this.db.insertServer(s, p ? p.id : null);
    } catch (e) {
      if (/UNIQUE/.test(e.message)) {
        throw new SmartError('That server already has a registration with that client_id');
      }
      throw e;
    }
  }

  updateServer(id, input) {
    this.requireInitialized();
    if (!this.db.server(Number(id))) {
      throw new SmartError('No such server', { status: 404 });
    }
    const s = this.checkServerFields(input);
    try {
      this.db.updateServer(Number(id), s);
    } catch (e) {
      if (/UNIQUE/.test(e.message)) {
        throw new SmartError('That server already has a registration with that client_id');
      }
      throw e;
    }
  }

  deleteServer(id) {
    this.requireInitialized();
    this.db.deleteServer(Number(id));
  }

  /** A known server's symmetric secret, from its environment variable or file */
  secretOf(server) {
    if (server.secret_env) {
      this.checkSecretName(server.secret_env, '');
      const v = process.env[server.secret_env];
      if (!v) {
        throw new SmartError(`The secret for ${server.label} is in ${server.secret_env}, which isn't set`);
      }
      return v;
    }
    if (server.secret_file) {
      this.checkSecretName('', server.secret_file);
      const f = path.join(this.dataDir, SECRET_FOLDER, server.secret_file);
      try {
        const v = fs.readFileSync(f, 'utf8').trim();
        if (v) {
          return v;
        }
      } catch (e) {
        // said below
      }
      throw new SmartError(`The secret for ${server.label} is in ${SECRET_FOLDER}/${server.secret_file}, which can't be read`);
    }
    throw new SmartError(`${server.label} has no secret`);
  }

  // ---- keys ----

  /** The owner's key pairs client assertions can be signed with: active, the server holds them, EC P-384 or RSA */
  assertionKeys(owner) {
    if (!this.keystore.initialized) {
      return [];
    }
    const o = owner === this.keystore.SYSTEM ? this.keystore.SYSTEM : String(owner);
    return Object.entries(ASSERTION_KEYS).map(([alg, kty]) => ({ alg, row: this.keystore.usableKey(o, [kty]) })).filter(k => k.row);
  }

  /** A JWKS of the owner's assertion keys: plain JWKs (no FHIRsmith members), with the SMART algorithm */
  jwks(owner) {
    return {
      keys: this.assertionKeys(owner).map(({ alg, row }) => {
        const j = this.keystore.jwk(row);
        // (use, not key_ops as well: RFC 7517 says they SHOULD NOT both be there)
        const out = { kty: j.kty, kid: j.kid, use: 'sig', alg };
        for (const k of ['crv', 'x', 'y', 'n', 'e']) {
          if (j[k]) {
            out[k] = j[k];
          }
        }
        return out;
      })
    };
  }

  /**
   * What signs an owner's client assertions: (claims, algs) -> a compact JWS, with the first of
   * algs the owner has a key pair for. The header says the key (kid) and where its JWKS is (jku)
   */
  signer(owner, jku, actor) {
    return async (claims, algs) => {
      if (!this.keystore.initialized) {
        throw new SmartError('This server has no key store to sign client assertions with (keystore in config.json)');
      }
      const keys = this.assertionKeys(owner).filter(k => algs.includes(k.alg));
      if (!keys.length) {
        throw new SmartError(owner === this.keystore.SYSTEM
          ? `The system has no ${algs.map(a => ASSERTION_KEYS[a] === 'RSA' ? 'RSA' : 'EC P-384').join(' or ')} key pair to sign client assertions with (an administrator makes one on the Keys page)`
          : `You have no ${algs.map(a => ASSERTION_KEYS[a] === 'RSA' ? 'RSA' : 'EC P-384').join(' or ')} key pair to sign client assertions with: make one on Your keys (/keys/mine)`);
      }
      const { alg, row } = keys[0];
      return this.keystore.signJws({ owner: owner === this.keystore.SYSTEM ? this.keystore.SYSTEM : Number(owner), purpose: 'smart:client-assertion',
        payload: JSON.stringify(claims), header: { typ: 'JWT', jku }, detached: false, kty: row.kty, alg, actor: actor ?? undefined });
    };
  }

  // ---- registrations ----

  /**
   * A known server's registration as the client the flow uses, whether or not it's available to users
   * (the admin page's Check); clientFor() for a flow
   */
  knownClient(s, userId, publicUrl) {
    const owner = this.keystore.SYSTEM;
    return {
      known: s, owner, label: s.label, scope: s.scope || this.defaultScope,
      client: { clientId: s.client_id, type: s.client_type, secret: s.client_type === 'symmetric' ? this.secretOf(s) : undefined,
        sign: s.client_type === 'asymmetric' ? this.signer(owner, this.jwksUrl(publicUrl, owner), userId) : undefined }
    };
  }

  /**
   * A registration, as the client the flow uses.
   * @param {Object} registration - { server: id } (a known server), or { clientId, type, secret?,
   *   sealedSecret? } (the user's own: secret as typed, or sealedSecret as begin() keeps it)
   * @param {number} userId - who it's for (an own registration's key is theirs)
   * @param {string} publicUrl - this server's, for the JWKS URL (jku)
   * @returns {{client: Object, label: string, scope: string, known: Object|null, owner: number|string}}
   */
  clientFor(registration, userId, publicUrl) {
    this.requireInitialized();
    if (registration.server) {
      const s = this.db.server(Number(registration.server));
      if (!s || !s.enabled) {
        throw new SmartError('That known server isn\'t available');
      }
      return this.knownClient(s, userId, publicUrl);
    }
    const clientId = trimmed(registration.clientId);
    const type = trimmed(registration.type);
    if (!clientId || clientId.length > 256) {
      throw new SmartError('Your registration needs the client_id the server gave you');
    }
    if (!Object.prototype.hasOwnProperty.call(CLIENT_TYPES, type)) {
      throw new SmartError('Which kind of client did you register: public, asymmetric or symmetric?');
    }
    const secret = type !== 'symmetric' ? undefined
      : (registration.sealedSecret ? trimmed(this.unseal(registration.sealedSecret)) : trimmed(registration.secret));
    if (type === 'symmetric' && !secret) {
      throw new SmartError('A symmetric client needs its secret');
    }
    return {
      known: null, owner: userId, label: 'your registration', scope: trimmed(registration.scope) || this.defaultScope,
      client: { clientId, type, secret,
        sign: type === 'asymmetric' ? this.signer(userId, this.jwksUrl(publicUrl, userId), userId) : undefined }
    };
  }

  // ---- the flow ----

  /** A module that begins authorizations: handler({ req, res, user, kept, token, idToken }) answers the callback */
  register(module, handler) {
    this.handlers.set(module, handler);
  }

  /**
   * Begin an authorization: the server's SMART configuration, then where to send the browser.
   * What the callback needs is kept in the session (shared by the server's processes), never in
   * the URL
   * @param {Object} req - a logged in user's
   * @param {Object} args
   * @param {string} args.module - whose handler gets the tokens
   * @param {string} args.base - the FHIR server
   * @param {Object} args.registration - { server } or { clientId, type, secret?, scope? }
   * @param {Object} [args.data] - the module's own, for the callback (what the run is to be)
   * @returns {Promise<string>} the URL to send the browser to
   */
  async begin(req, { module, base, registration, data = {} }) {
    this.requireInitialized();
    const user = this.auth.currentUser(req);
    if (!user) {
      throw new SmartError('Log in first', { status: 401 });
    }
    if (!this.handlers.has(module)) {
      throw new SmartError(`Nothing here takes SMART authorizations for ${module}`);
    }
    const publicUrl = this.publicUrl(req);
    const reg = this.clientFor(registration, user.id, publicUrl);
    if (reg.known && reg.known.base !== baseOf(base)) {
      throw new SmartError(`${reg.known.label} is registered for ${reg.known.base}, not ${baseOf(base)}`);
    }
    const sc = this.client();
    const config = await sc.discover(base);
    if (config.problems.length) {
      throw new SmartError(`The server's SMART configuration won't do: ${config.problems.join('; ')}`);
    }
    const redirectUri = `${publicUrl}/smart/callback`;
    const b = sc.begin({ config, base, clientId: reg.client.clientId, redirectUri, scope: reg.scope });
    req.session.smart = {
      state: b.state, verifier: b.verifier, nonce: b.nonce, at: Date.now(), userId: user.id, module, base: baseOf(base), redirectUri, publicUrl,
      scope: reg.scope,
      registration: reg.known ? { server: reg.known.id } : { clientId: reg.client.clientId, type: reg.client.type, scope: registration.scope,
        ...(reg.client.secret ? { sealedSecret: this.seal(reg.client.secret) } : {}) },
      config: { issuer: config.issuer, authorization_endpoint: config.authorization_endpoint, token_endpoint: config.token_endpoint,
        token_endpoint_auth_signing_alg_values_supported: config.token_endpoint_auth_signing_alg_values_supported, capabilities: config.capabilities },
      data
    };
    await new Promise((resolve, reject) => req.session.save(e => (e ? reject(e) : resolve())));
    return b.url;
  }

  /**
   * The callback: check the state against the session, exchange the code, check the id_token,
   * then the module's handler answers. Throws SmartError (the page says so)
   */
  async callback(req, res) {
    this.requireInitialized();
    const kept = req.session && req.session.smart;
    if (kept) {
      // used up whatever happens next, and saved now: two callbacks at once don't both get it
      delete req.session.smart;
      await new Promise((resolve, reject) => req.session.save(e => (e ? reject(e) : resolve())));
    }
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const user = this.auth.currentUser(req);
    if (!kept || typeof kept.state !== 'string' || !tokenMatches(kept.state, state) || Date.now() - kept.at > STATE_MS) {
      throw new SmartError('That authorization didn\'t start here, or took too long: start again', { status: 400 });
    }
    if (!user || user.id !== kept.userId) {
      throw new SmartError('That authorization was started by someone else', { status: 403 });
    }
    if (typeof req.query.error === 'string') {
      const d = typeof req.query.error_description === 'string' ? ` (${req.query.error_description.substring(0, 300)})` : '';
      throw new SmartError(req.query.error === 'access_denied' ? `The server says access was refused${d}` : `The server said: ${req.query.error}${d}`, { status: 400, error: req.query.error });
    }
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    if (!code) {
      throw new SmartError('The server didn\'t give a code', { status: 400 });
    }
    const handler = this.handlers.get(kept.module);
    if (!handler) {
      throw new SmartError(`Nothing here takes SMART authorizations for ${kept.module}`);
    }
    const reg = this.clientFor(kept.registration, user.id, kept.publicUrl);
    const exchanges = [];
    const sc = this.client(e => exchanges.push(e));
    const token = await sc.exchange({ config: kept.config, code, verifier: kept.verifier, redirectUri: kept.redirectUri, client: reg.client });
    const idToken = typeof token.id_token === 'string' && token.id_token
      ? await sc.checkIdToken(token.id_token, { clientId: reg.client.clientId, nonce: kept.nonce, issuer: kept.config.issuer })
      : null;
    return handler({ req, res, user, kept, token, idToken, exchanges, registration: reg });
  }

  /**
   * New tokens from a refresh token, for a registration kept from begin() (with its config and publicUrl)
   * @returns {Promise<Object>} the token response
   */
  refresh({ config, registration, userId, publicUrl, refreshToken, onExchange }) {
    const reg = this.clientFor(registration, userId, publicUrl);
    return this.client(onExchange).refresh({ config, refreshToken, client: reg.client });
  }
}

module.exports = { SmartRegistry, CLIENT_TYPES, DEFAULT_SCOPE, SECRET_ENV_PREFIX, SECRET_FOLDER, STATE_MS };
