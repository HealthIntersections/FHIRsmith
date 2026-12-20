// library/security/smart/pages.js
// /smart: what to register FHIRsmith with a server (the redirect URI, the JWKS URLs) and the
// known servers; the JWKS client assertions are checked with (the system's, and each user's by
// their handle); the authorization callback; and the administrator's page of known servers.
//
// Every page with a form has auth.session + auth.csrf; every form post has sameOrigin,
// session, the form parser and csrf, written out per route as in library/security/auth/pages.js.

const express = require('express');
const rateLimit = require('express-rate-limit');
const escape = require('escape-html');
const { SmartError, str } = require('../../fhir/smart-client');
const { CLIENT_TYPES, DEFAULT_SCOPE, SECRET_ENV_PREFIX, SECRET_FOLDER } = require('./registry');

function csrfField(res) {
  return `<input type="hidden" name="_csrf" value="${escape(res.locals._csrf || '')}"/>`;
}

function flash(req, text, level = 'success') {
  if (req.session) {
    req.session.smartFlash = { text, level };
  }
}

function takeFlash(req) {
  const f = req.session && req.session.smartFlash;
  if (f) {
    delete req.session.smartFlash;
    return `<div class="alert alert-${escape(f.level)}" role="${f.level === 'danger' ? 'alert' : 'status'}">${escape(f.text)}</div>`;
  }
  return '';
}

function serverForm(res, action, s, button) {
  const v = (k) => escape(s ? str(s[k]) : '');
  const opt = (k, label) => `<option value="${k}"${s && s.client_type === k ? ' selected' : ''}>${escape(label)}</option>`;
  return `<form method="post" action="${escape(action)}" style="max-width: 50em">${csrfField(res)}` +
    `<div class="mb-2"><label class="form-label" for="s-label">Label</label><input class="form-control" id="s-label" name="label" maxlength="100" required="required" value="${v('label')}"/></div>` +
    `<div class="mb-2"><label class="form-label" for="s-base">FHIR base</label><input class="form-control" id="s-base" name="base" required="required" placeholder="https://example.org/fhir" value="${v('base')}"/></div>` +
    `<div class="mb-2"><label class="form-label" for="s-client">client_id</label><input class="form-control" id="s-client" name="clientId" maxlength="256" required="required" value="${v('client_id')}"/></div>` +
    '<div class="mb-2"><label class="form-label" for="s-type">Registered as</label><select class="form-select" id="s-type" name="clientType">' +
    Object.entries(CLIENT_TYPES).map(([k, l]) => opt(k, l)).join('') + '</select></div>' +
    `<div class="mb-2"><label class="form-label" for="s-env">Symmetric only: the secret's environment variable (${SECRET_ENV_PREFIX}...)</label><input class="form-control" id="s-env" name="secretEnv" value="${v('secret_env')}"/></div>` +
    `<div class="mb-2"><label class="form-label" for="s-file">or its file, in the data folder's ${SECRET_FOLDER}/</label><input class="form-control" id="s-file" name="secretFile" value="${v('secret_file')}"/></div>` +
    `<div class="mb-2"><label class="form-label" for="s-scope">Scope (default: ${escape(DEFAULT_SCOPE)})</label><input class="form-control" id="s-scope" name="scope" maxlength="1000" value="${v('scope')}"/></div>` +
    `<div class="mb-2"><label class="form-label" for="s-notes">Notes</label><textarea class="form-control" id="s-notes" name="notes" rows="2" maxlength="2000">${v('notes')}</textarea></div>` +
    `<div class="mb-2"><label><input type="checkbox" name="enabled" value="1"${!s || s.enabled ? ' checked="checked"' : ''}/> Available to users</label></div>` +
    `<button type="submit" class="btn btn-primary btn-sm">${escape(button)}</button></form>`;
}

function buildRouter(reg) {
  const auth = reg.auth;
  const { render, sendError } = require('../auth/pages');
  const r = express.Router();
  r.use(rateLimit(auth.credentialLimits()));
  const { session, csrf, form, sameOrigin } = auth;
  const admin = auth.requireAdmin();
  const page = (req, res, title, content, status = 200) => render(auth, req, res, title, content, status);
  const error = (req, res, status, message) => sendError(auth, req, res, status, message);
  const h = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(e => {
    if (e instanceof SmartError) {
      // (e.what: the other server's answer, whose status isn't this page's)
      return error(req, res, e.what ? 502 : e.status && e.status >= 400 && e.status < 600 ? e.status : 400, e.message);
    }
    reg.log.error(`SMART page ${req.method} ${req.path}: ${e.message}`);
    if (res.headersSent) {
      return next(e);
    }
    error(req, res, 500, 'Something went wrong; the log says what');
  });
  // a form action: done (a message for the next page) or refused (the message, as an error), back to `to`
  const act = (fn, to) => h(async (req, res) => {
    try {
      flash(req, await fn(req, res));
    } catch (e) {
      if (!(e instanceof SmartError)) {
        throw e;
      }
      flash(req, e.message, 'danger');
    }
    res.redirect(typeof to === 'function' ? to(req) : to);
  });

  // ---- what to register, and the known servers ----

  r.get('/', ...auth.web, h((req, res) => {
    const me = auth.currentUser(req);
    const base = reg.publicUrl(req);
    let c = '<p>This server can use other FHIR servers as a SMART App Launch client (a standalone launch, done on this server: ' +
      'tokens never reach the browser). To register it with a server:</p><ul>' +
      `<li>Redirect URI: <code>${escape(`${base}/smart/callback`)}</code></li>` +
      `<li>As a confidential asymmetric client: your own JWKS URL (below), so the client assertions are signed with your own key</li>` +
      '<li>As a public client, or a confidential symmetric one: nothing else (you give the client_id, and the secret, when you use it)</li></ul>';
    if (me) {
      const keys = reg.jwks(me.id).keys;
      c += `<p>Your JWKS URL: <code>${escape(reg.jwksUrl(base, me.id))}</code> - ` +
        (keys.length ? `${keys.length} key${keys.length === 1 ? '' : 's'} (${keys.map(k => escape(k.alg)).join(', ')})` :
          'no keys yet: <a href="/keys/mine">make an EC P-384 or RSA key pair</a> (the server holds the private key, and signs with it for you)') + '</p>';
    }
    const servers = reg.servers({ enabledOnly: true });
    c += '<h3>Known servers</h3>';
    c += servers.length
      ? '<table class="table table-sm"><thead><tr><th>Server</th><th>FHIR base</th><th>Registered as</th></tr></thead><tbody>' +
        servers.map(s => `<tr><td>${escape(s.label)}</td><td><code>${escape(s.base)}</code></td><td>${escape(CLIENT_TYPES[s.client_type] || s.client_type)}</td></tr>`).join('') +
        '</tbody></table>'
      : '<p>None yet.</p>';
    c += `<p>Known servers are registered by an administrator: as an asymmetric client, with the system's JWKS URL, <code>${escape(`${base}/smart/jwks/system.json`)}</code>.</p>`;
    page(req, res, 'SMART on FHIR', c);
  }));

  // ---- the keys client assertions are checked with ----

  const sendJwks = (res, owner) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(reg.jwks(owner)));
  };
  r.get('/jwks/system.json', h((req, res) => sendJwks(res, reg.keystore.SYSTEM)));
  r.get('/jwks/:file', h((req, res) => {
    const m = /^([A-Za-z0-9_-]{10,64})\.json$/.exec(req.params.file);
    const owner = m ? reg.db.ownerOfHandle(m[1]) : null;
    if (!owner) {
      return res.status(404).json({ error: 'not-found', message: 'No such JWKS' });
    }
    sendJwks(res, Number(owner));
  }));

  // ---- the callback ----

  r.get('/callback', session, h(async (req, res) => {
    await reg.callback(req, res);
  }));

  // ---- the administrator's ----

  r.get('/admin', session, csrf, admin, h((req, res) => {
    const base = reg.publicUrl(req);
    let c = takeFlash(req);
    c += '<p>The servers FHIRsmith is registered with, for everyone logged in to use. Register it there with the redirect URI ' +
      `<code>${escape(`${base}/smart/callback`)}</code> and, as an asymmetric client, the system's JWKS URL <code>${escape(`${base}/smart/jwks/system.json`)}</code>` +
      ` (its keys: ${reg.jwks(reg.keystore.SYSTEM).keys.map(k => escape(k.alg)).join(', ') || 'none yet - <a href="/keys/admin">make a system EC P-384 or RSA key pair</a>'}).</p>`;
    const servers = reg.servers();
    if (servers.length) {
      c += '<table class="table table-sm"><thead><tr><th>Server</th><th>FHIR base</th><th>client_id</th><th>As</th><th></th></tr></thead><tbody>' +
        servers.map(s => `<tr${s.enabled ? '' : ' class="text-muted"'}><td><a href="/smart/admin/${s.id}">${escape(s.label)}</a>${s.enabled ? '' : ' (not available)'}</td>` +
          `<td><code>${escape(s.base)}</code></td><td><code>${escape(s.client_id)}</code></td><td>${escape(s.client_type)}</td>` +
          `<td><form method="post" action="/smart/admin/${s.id}/check" style="display: inline">${csrfField(res)}<button class="btn btn-sm btn-secondary" type="submit">Check</button></form></td></tr>`).join('') +
        '</tbody></table>';
    }
    c += '<h3>Add a server</h3>' + serverForm(res, '/smart/admin/add', null, 'Add');
    page(req, res, 'SMART servers', c);
  }));

  r.post('/admin/add', sameOrigin, session, form, csrf, admin, act(req => {
    reg.addServer(auth.currentUser(req), req.body || {});
    return 'Added';
  }, '/smart/admin'));

  r.get('/admin/:id', session, csrf, admin, h((req, res) => {
    const s = reg.server(req.params.id);
    if (!s) {
      return error(req, res, 404, 'No such server');
    }
    let c = takeFlash(req) + `<p><a href="/smart/admin">All servers</a></p>`;
    c += serverForm(res, `/smart/admin/${s.id}/save`, s, 'Save');
    c += `<form method="post" action="/smart/admin/${s.id}/delete" class="mt-3" data-confirm="Delete ${escape(s.label)}?" onsubmit="return confirm(this.dataset.confirm)">` +
      `${csrfField(res)}<button type="submit" class="btn btn-sm btn-danger">Delete</button></form>`;
    page(req, res, `SMART server: ${s.label}`, c);
  }));

  r.post('/admin/:id/save', sameOrigin, session, form, csrf, admin, act(req => {
    reg.updateServer(req.params.id, req.body || {});
    return 'Saved';
  }, req => `/smart/admin/${Number(req.params.id) || ''}`));

  r.post('/admin/:id/delete', sameOrigin, session, form, csrf, admin, act(req => {
    reg.deleteServer(req.params.id);
    return 'Deleted';
  }, '/smart/admin'));

  // does the server's SMART configuration do, and can the registration's credentials be had
  r.post('/admin/:id/check', sameOrigin, session, form, csrf, admin, act(async req => {
    const s = reg.server(req.params.id);
    if (!s) {
      throw new SmartError('No such server');
    }
    const config = await reg.client().discover(s.base);
    if (config.problems.length) {
      throw new SmartError(`${s.label}: ${config.problems.join('; ')}`);
    }
    // (a server that isn't available to users can be checked too: before it's made available, or after it's withdrawn)
    const c = reg.knownClient(s, auth.currentUser(req).id, reg.publicUrl(req));
    if (s.client_type === 'asymmetric' && !reg.assertionKeys(reg.keystore.SYSTEM).length) {
      throw new SmartError(`${s.label}: the SMART configuration is fine, but the system has no EC P-384 or RSA key pair to sign client assertions with`);
    }
    return `${s.label}: the SMART configuration is fine (authorization ${config.authorization_endpoint}, token ${config.token_endpoint})` +
      (c.client.secret ? ', and the secret is there' : '');
  }, '/smart/admin'));

  return r;
}

module.exports = { buildRouter };
