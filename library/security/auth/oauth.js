// library/security/auth/oauth.js
// Logging in with another site's account - GitHub, Google or HL7: the OAuth 2 authorization code
// flow, done directly (a redirect, then two or three HTTPS calls from the server) rather than
// through passport.
//
// Each provider is a definition below: where to send the browser, what to ask for, and how to
// turn the code that comes back into who the user is. The account here is tied to the
// provider's own id for the user - GitHub's numeric user id, Google's "sub", HL7's Salesforce
// user id - never to a name or an email address, which can change or be reused.
//
//   GitHub: https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
//   Google: https://developers.google.com/identity/openid-connect/openid-connect
//   HL7:    HL7's member portal, a Salesforce Experience Cloud site, as an OpenID Connect provider
//           ({issuer}/.well-known/openid-configuration). It requires PKCE (S256)

const crypto = require('crypto');

const STATE_MS = 10 * 60 * 1000;
const OAUTH_COOKIE = 'fhirsmith.oauth';
const TIMEOUT_MS = 15000;
// HL7's member portal: auth.hl7.issuer overrides it (a Salesforce sandbox, for testing)
const HL7_ISSUER = 'https://hl7.my.site.com/LightningMemberPortal';

function hl7Issuer(cfg) {
  const i = cfg && typeof cfg.issuer === 'string' && cfg.issuer ? cfg.issuer : HL7_ISSUER;
  return i.endsWith('/') ? i.substring(0, i.length - 1) : i;
}

async function getJson(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!r.ok) {
    throw new Error(`${new URL(url).host} answered ${r.status}`);
  }
  return r.json();
}

/**
 * POST a form to an OAuth token endpoint. An OAuth error comes back as a 400 with {error,
 * error_description} in the body: that is what is reported, not just the status
 */
async function postToken(url, params) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  let body = null;
  try {
    body = await r.json();
  } catch {
    // not JSON: only the status is reported
  }
  if (!r.ok || !body || typeof body !== 'object') {
    const e = body && typeof body.error === 'string' ? `: ${body.error}${typeof body.error_description === 'string' ? ` (${body.error_description.substring(0, 200)})` : ''}` : '';
    throw new Error(`${new URL(url).host} answered ${r.status}${e}`);
  }
  return body;
}

/** A PKCE code verifier (RFC 7636): 43 characters of base64url, from 32 random bytes */
function pkceVerifier() {
  return crypto.randomBytes(32).toString('base64url');
}

function pkceChallenge(verifier) {
  return crypto.createHash('sha256').update(verifier, 'ascii').digest('base64url');
}

/**
 * The providers. identity() gets {id, handle, name, email}: id is the provider's id for the
 * user; handle what is shown for the identity (and matched by "{provider}:{handle}" in
 * auth.administrators); email a verified address, or null. A provider with pkce: true is sent
 * a code challenge, and identity() gets the verifier
 */
const PROVIDERS = {
  github: {
    key: 'github',
    label: 'GitHub',
    authorize: 'https://github.com/login/oauth/authorize',
    scope: 'read:user user:email',
    params: {},
    async identity(cfg, code, redirectUri) {
      const t = await getJson('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: cfg.clientId, client_secret: cfg.clientSecret, code, redirect_uri: redirectUri })
      });
      if (!t.access_token) {
        throw new Error(`GitHub did not give an access token${t.error ? `: ${t.error}` : ''}`);
      }
      const headers = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${t.access_token}`, 'User-Agent': 'FHIRsmith' };
      const user = await getJson('https://api.github.com/user', { headers });
      if (!user || (typeof user.id !== 'number' && typeof user.id !== 'string') || typeof user.login !== 'string') {
        throw new Error('GitHub did not say who the user is');
      }
      let email = null;
      try {
        const emails = await getJson('https://api.github.com/user/emails', { headers });
        const primary = Array.isArray(emails) ? emails.find(e => e && e.primary && e.verified && typeof e.email === 'string') : null;
        email = primary ? primary.email : null;
      } catch {
        // no email: the account is made without one
      }
      return { id: String(user.id), handle: user.login, name: typeof user.name === 'string' ? user.name : '', email, login: user.login };
    }
  },
  google: {
    key: 'google',
    label: 'Google',
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    scope: 'openid email profile',
    // let someone signed in to more than one Google account choose
    params: { response_type: 'code', prompt: 'select_account' },
    async identity(cfg, code, redirectUri) {
      const t = await getJson('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code, client_id: cfg.clientId, client_secret: cfg.clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code' }).toString()
      }).catch(e => {
        throw new Error(`Google did not give an access token: ${e.message}`);
      });
      if (!t.access_token) {
        throw new Error(`Google did not give an access token${t.error ? `: ${t.error}` : ''}`);
      }
      // the user's claims, straight from Google over TLS with the token just issued: no need to
      // check the id_token's signature as well
      const info = await getJson('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Accept: 'application/json', Authorization: `Bearer ${t.access_token}` } });
      if (!info || typeof info.sub !== 'string' || !info.sub) {
        throw new Error('Google did not say who the user is');
      }
      const verified = info.email_verified === true || info.email_verified === 'true';
      const email = verified && typeof info.email === 'string' ? info.email : null;
      if (!email) {
        throw new Error('Google did not give a verified email address for the account');
      }
      return { id: info.sub, handle: email.toLowerCase(), name: typeof info.name === 'string' ? info.name : '', email, login: email.split('@')[0] };
    }
  },
  hl7: {
    key: 'hl7',
    label: 'HL7',
    authorize: cfg => `${hl7Issuer(cfg)}/services/oauth2/authorize`,
    scope: 'openid email profile',
    params: { response_type: 'code' },
    pkce: true,
    async identity(cfg, code, redirectUri, verifier) {
      const issuer = hl7Issuer(cfg);
      const t = await postToken(`${issuer}/services/oauth2/token`, {
        grant_type: 'authorization_code', code, client_id: cfg.clientId, client_secret: cfg.clientSecret,
        redirect_uri: redirectUri, code_verifier: verifier
      }).catch(e => {
        throw new Error(`HL7 did not give an access token: ${e.message}`);
      });
      if (typeof t.access_token !== 'string' || !t.access_token) {
        throw new Error('HL7 did not give an access token');
      }
      // the user's claims, from HL7's portal over TLS with the token just issued (as for Google)
      const info = await getJson(`${issuer}/services/oauth2/userinfo`, { headers: { Accept: 'application/json', Authorization: `Bearer ${t.access_token}` } });
      // Salesforce's user id (005...): its "sub" is a URL with the org and site in it as well
      if (!info || typeof info.user_id !== 'string' || !info.user_id) {
        throw new Error('HL7 did not say who the user is');
      }
      const verified = info.email_verified === true || info.email_verified === 'true';
      const email = verified && typeof info.email === 'string' && info.email.includes('@') ? info.email : null;
      // without a verified address, the Salesforce username - which looks like an email address but
      // says nothing about owning it - so it is marked, and can't match an hl7:{email} administrator
      const username = typeof info.preferred_username === 'string' && info.preferred_username ? info.preferred_username : null;
      const handle = email ? email.toLowerCase() : username ? `username:${username.toLowerCase()}` : `#${info.user_id}`;
      const name = typeof info.name === 'string' ? info.name : '';
      return { id: info.user_id, handle, name, email, login: (email || username || 'hl7-user').split('@')[0] };
    }
  }
};

function callbackUrl(auth, provider, req) {
  const cfg = auth.providers[provider.key];
  if (typeof cfg.callbackUrl === 'string' && cfg.callbackUrl) {
    return cfg.callbackUrl;
  }
  return `${auth.publicUrl(req)}/auth/${provider.key}/callback`;
}

/**
 * Send the browser to the provider. `link` is the id of the logged in user whose account the
 * identity is to be linked to, or null to log in
 */
function start(auth, provider, req, res, { returnTo, link = null }) {
  const state = crypto.randomBytes(24).toString('base64url');
  const kept = { provider: provider.key, state, returnTo, link, at: Date.now() };
  const verifier = provider.pkce ? pkceVerifier() : null;
  if (verifier) {
    // kept with the state: in the session, or the signed (httpOnly) cookie, never in the URL
    kept.verifier = verifier;
  }
  if (link) {
    // linking to the account logged in: in its session
    req.session.oauth = kept;
  } else {
    // logging in: in a signed cookie, not a session (crawlers followed these links too)
    auth.setSignedCookie(res, OAUTH_COOKIE, kept, STATE_MS);
  }
  const cfg = auth.providers[provider.key];
  const url = new URL(typeof provider.authorize === 'function' ? provider.authorize(cfg) : provider.authorize);
  url.searchParams.set('client_id', cfg.clientId);
  url.searchParams.set('redirect_uri', callbackUrl(auth, provider, req));
  url.searchParams.set('scope', provider.scope);
  url.searchParams.set('state', state);
  for (const [k, v] of Object.entries(provider.params)) {
    url.searchParams.set(k, v);
  }
  if (verifier) {
    url.searchParams.set('code_challenge', pkceChallenge(verifier));
    url.searchParams.set('code_challenge_method', 'S256');
  }
  if (link) {
    req.session.save(() => res.redirect(url.toString()));
  } else {
    res.redirect(url.toString());
  }
}

/** Check the callback's state against what start() kept (session or cookie); returns it, or throws */
function checkState(auth, provider, req, res) {
  const cookie = auth.takeSignedCookie(req, res, OAUTH_COOKIE);
  let o = req.session && req.session.oauth;
  if (o) {
    delete req.session.oauth;
  } else {
    o = cookie;
  }
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  if (!o || o.provider !== provider.key || typeof o.state !== 'string' || !state || state.length !== o.state.length ||
    !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(o.state)) || Date.now() - o.at > STATE_MS) {
    throw new Error(`The ${provider.label} login did not start here, or took too long - try again`);
  }
  if (typeof req.query.error === 'string') {
    throw new Error(req.query.error === 'access_denied' ? `${provider.label} login was cancelled` : `${provider.label} said: ${req.query.error}`);
  }
  if (typeof req.query.code !== 'string' || !req.query.code) {
    throw new Error(`${provider.label} did not give a code`);
  }
  if (provider.pkce && (typeof o.verifier !== 'string' || !o.verifier)) {
    throw new Error(`The ${provider.label} login did not start here, or took too long - try again`);
  }
  return o;
}

/**
 * Exchange the callback's code for who the user is: {id, handle, name, email, login}. `kept`
 * is what checkState() returned (it has the PKCE verifier)
 */
function identity(auth, provider, req, kept) {
  return provider.identity(auth.providers[provider.key], req.query.code, callbackUrl(auth, provider, req), kept && kept.verifier);
}

module.exports = { PROVIDERS, start, checkState, identity, callbackUrl, HL7_ISSUER };
