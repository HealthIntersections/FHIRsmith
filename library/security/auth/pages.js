// library/security/auth/pages.js
// The pages under /auth: login (GitHub, Google, HL7 or a password), logout, forgotten password and the
// one-time password links, a user's own account, and the users and groups pages (for administrators
// and user administrators).
//
// Every page with a form has auth.session + auth.csrf; every form post has sameOrigin,
// session, the form parser and csrf - written out per route so the CSRF middleware is visible
// on every cookie-using route.

const express = require('express');
const rateLimit = require('express-rate-limit');
const escape = require('escape-html');
const bcrypt = require('bcrypt');
const oauth = require('./oauth');
const { AuthStore, nameProblem } = require('./store');
const { mayManage, mayReset, RESET_REFUSED, emailProblem, afterEmailChange, scopeValues } = require('./rules');
const { safeReturn, redirectBack, SERVER, ADMINISTRATOR, USER_ADMINISTRATOR, MIN_PASSWORD, EXPENSIVE } = require('./auth');

const TEMPLATE = 'root';
// accounts, passwords, GitHub, roles and API tokens, for the people who use the pages
// users on a page of the users list; members shown on a group's page (the users list has them all)
const PAGE_SIZE = 50;
const MEMBERS_SHOWN = 50;
// changes to roles and groups shown on a user's or a group's page (the database keeps them all)
const HISTORY_SHOWN = 50;
const HELP_URL = 'https://github.com/HealthIntersections/FHIRsmith/blob/main/library/auth/README.md';

// ---- rendering ----

function render(auth, req, res, title, content, status = 200) {
  const htmlServer = require('../../html/html-server');
  let html;
  if (htmlServer.hasTemplate(TEMPLATE)) {
    // the template's top menu ends with the user's name, or Login ([%account%])
    html = htmlServer.renderPage(TEMPLATE, title, content);
  } else {
    html = `<!DOCTYPE html><html><head><title>${escape(title)}</title></head><body><p style="text-align: right">${auth.accountLink(req)}</p>` +
      `<h2>${escape(title)}</h2>${content}</body></html>`;
  }
  res.status(status);
  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Cache-Control', 'no-store');
  auth.denyFraming(res);
  res.send(html);
}

function sendError(auth, req, res, status, message) {
  render(auth, req, res, 'Error', `<div class="alert alert-danger">${escape(message)}</div>`, status);
}

function str(v) {
  return typeof v === 'string' ? v : '';
}

function csrfField(res) {
  return `<input type="hidden" name="_csrf" value="${escape(res.locals._csrf || '')}"/>`;
}

function alert(message) {
  if (!message) {
    return '';
  }
  const text = typeof message === 'string' ? message : message.text;
  const level = typeof message === 'string' ? 'info' : (message.level || 'info');
  return `<div class="alert alert-${escape(level)}">${escape(text)}</div>`;
}

function field(name, label, type, { help = '', required = false, value, autocomplete } = {}) {
  return `<div class="mb-3"><label for="f-${name}" class="form-label">${escape(label)}</label>` +
    `<input type="${type}" class="form-control" id="f-${name}" name="${name}"${required ? ' required' : ''}` +
    `${value !== undefined && value !== null ? ` value="${escape(value)}"` : ''}` +
    `${autocomplete ? ` autocomplete="${autocomplete}"` : ''}/>` +
    (help ? `<div class="form-text">${escape(help)}</div>` : '') + '</div>';
}

function postButton(res, action, label, cls = 'btn-secondary', confirmText = null, hidden = {}) {
  const extra = Object.entries(hidden).map(([k, v]) => `<input type="hidden" name="${escape(k)}" value="${escape(v)}"/>`).join('');
  // the question is in an attribute, not in the script: an apostrophe in it (escaped as &#39;,
  // which the browser turns back into ') would end a quoted string there, the script would
  // fail, and the form would post without asking
  return `<form method="post" action="${escape(action)}" style="display: inline"${confirmText ? ` data-confirm="${escape(confirmText)}" onsubmit="return confirm(this.dataset.confirm)"` : ''}>` +
    `${csrfField(res)}${extra}<button type="submit" class="btn btn-sm ${cls}">${escape(label)}</button></form>`;
}

function day(iso) {
  return iso ? String(iso).substring(0, 10) : '';
}

function ago(iso, t0 = Date.now()) {
  if (!iso) {
    return 'never';
  }
  const ms = t0 - new Date(iso).getTime();
  if (!(ms >= 0)) {
    return day(iso);
  }
  const min = Math.floor(ms / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const hours = Math.floor(min / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} days ago`;
}

/** A message for the next page */
function flash(req, text, level = 'success') {
  req.session.flash = { text, level };
}

function takeFlash(req) {
  const f = req.session && req.session.flash;
  if (f) {
    delete req.session.flash;
  }
  return f || null;
}

function regenerate(req) {
  return new Promise((resolve, reject) => req.session.regenerate(e => (e ? reject(e) : resolve())));
}

/** Log a user in: a new session (no fixation), remembering the user's epoch */
async function logIn(auth, req, user) {
  await regenerate(req);
  req.session.auth = { uid: user.id, epoch: user.epoch };
  auth.store.touchLogin(user.id);
}

function shown(text) {
  return String(text || '').replace(/[^\x20-\x7e]/g, '?').substring(0, 100);
}

// ---- the router ----

function buildRouter(auth) {
  const r = express.Router();
  // everything here may look someone up: limited, for logins and tokens (auth.credentialLimits)
  r.use(rateLimit(auth.credentialLimits()));
  const { session, csrf, preLoginCsrf, form, sameOrigin } = auth;
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: auth.config.loginAttemptsPerWindow ?? 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => sendError(auth, req, res, 429, 'Too many attempts - try again later')
  });
  const user = auth.requirePage();
  const admin = auth.requireAdmin();
  // the users and groups pages: administrators, and user administrators
  const userAdmin = auth.requireUserAdmin();
  const h = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(e => {
    auth.log.error(`Auth page ${req.method} ${req.originalUrl.replace(/\/reset\/[^/?]+/, '/reset/...')}: ${e.message}`);
    if (res.headersSent) {
      return next(e);
    }
    sendError(auth, req, res, 500, 'Something went wrong; the log says what');
  });

  // ---- login / logout ----

  r.get('/login', session, preLoginCsrf, h((req, res) => sendLogin(auth, req, res, 200)));
  r.get('/why-login', h((req, res) => sendWhyLogin(auth, req, res)));
  r.post('/login', sameOrigin, limiter, session, form, preLoginCsrf, h((req, res) => login(auth, req, res)));
  r.post('/logout', sameOrigin, session, form, csrf, h((req, res) => {
    const back = str(req.body.return);
    req.session.destroy(() => redirectBack(res, back, auth.afterLogout()));
  }));

  // ---- GitHub, Google, HL7 (oauth.js) ----

  for (const p of Object.values(oauth.PROVIDERS)) {
    // the routes exist whether or not the provider is configured: 404 if it isn't
    const configured = (req, res) => {
      if (!auth.providers[p.key]) {
        sendError(auth, req, res, 404, `${p.label} login is not configured on this server`);
        return false;
      }
      return true;
    };
    r.get(`/${p.key}`, session, h((req, res) => {
      if (configured(req, res)) {
        oauth.start(auth, p, req, res, { returnTo: safeReturn(str(req.query.return), '/auth/account') });
      }
    }));
    r.get(`/${p.key}/callback`, session, h((req, res) => (configured(req, res) ? providerCallback(auth, p, req, res) : null)));
    r.post(`/account/${p.key}/link`, sameOrigin, session, form, csrf, user, h((req, res) => {
      if (configured(req, res)) {
        oauth.start(auth, p, req, res, { returnTo: '/auth/account', link: req.user.id });
      }
    }));
    r.post(`/account/${p.key}/unlink`, sameOrigin, session, form, csrf, user, h((req, res) => {
      const u = auth.store.userById(req.user.id);
      if (!u.password_hash && !linkedProviders(u).some(o => o.key !== p.key)) {
        flash(req, `Set a password first: without one, and without ${p.label}, you could not log in`, 'danger');
      } else {
        auth.store.setIdentity(p.key, u.id, null, null);
        auth.log.info(`Auth: '${u.login}' unlinked ${p.label}`);
        flash(req, `${p.label} is no longer linked to your account`);
      }
      res.redirect('/auth/account');
    }));
    r.post(`/admin/users/:id/${p.key}/unlink`, sameOrigin, session, form, csrf, admin, h((req, res) => {
      const u = targetUser(auth, req);
      if (!u) {
        return sendError(auth, req, res, 404, 'No such user');
      }
      auth.store.setIdentity(p.key, u.id, null, null);
      auth.log.info(`Auth: ${p.label} unlinked from '${u.login}' by ${req.user.login}`);
      flash(req, `${p.label} unlinked`);
      res.redirect(`/auth/admin/users/${u.id}`);
    }));
  }

  // ---- forgotten passwords, and the links that set one ----

  r.get('/forgot', session, preLoginCsrf, h((req, res) => sendForgot(auth, req, res, 200)));
  r.post('/forgot', sameOrigin, limiter, session, form, preLoginCsrf, h((req, res) => forgot(auth, req, res)));
  r.get('/reset/:secret', session, preLoginCsrf, h((req, res) => sendReset(auth, req, res, 200)));
  r.post('/reset/:secret', sameOrigin, limiter, session, form, preLoginCsrf, h((req, res) => reset(auth, req, res)));

  // ---- a user's own account ----

  r.get('/account', session, csrf, user, h((req, res) => sendAccount(auth, req, res)));
  // who is logged in, for a page's script (a demo page that calls an API with the login's
  // session): {login, name, administrator}, or 401 with the login page that comes back to
  // ?return= (a path on this server)
  r.get('/me', session, h(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const p = await auth.principal(req);
    if (!p || p.via === 'internal') {
      return res.status(401).json({ error: 'not logged in', login: auth.loginUrl(req, safeReturn(str(req.query.return), '/')) });
    }
    res.json({ login: p.login, name: p.name, administrator: p.isAdmin });
  }));
  r.post('/account/name', sameOrigin, session, form, csrf, user, h((req, res) => {
    const name = str(req.body.name).trim().substring(0, 200);
    if (nameProblem(name)) {
      flash(req, nameProblem(name), 'danger');
    } else {
      auth.store.updateUser(req.user.id, { name });
      flash(req, 'Saved');
    }
    res.redirect('/auth/account');
  }));
  r.post('/account/password', sameOrigin, limiter, session, form, csrf, user, h((req, res) => changePassword(auth, req, res)));
  r.post('/account/password-link', sameOrigin, limiter, session, form, csrf, user, h(async (req, res) => {
    const u = auth.store.userById(req.user.id);
    if (await auth.emailPasswordLink(u, req, 'reset')) {
      flash(req, `A link to set your password has been sent to ${u.email}`);
    } else {
      flash(req, u.email ? 'This server can\'t send email: ask the administrator for a link' : 'Your account has no email address: ask the administrator for a link', 'warning');
    }
    res.redirect('/auth/account');
  }));
  r.post('/account/tokens', sameOrigin, session, form, csrf, user, h((req, res) => issueToken(auth, req, res, req.user.id, '/auth/account')));
  r.post('/account/tokens/:tid/revoke', sameOrigin, session, form, csrf, user, h((req, res) => revokeToken(auth, req, res, req.user.id, '/auth/account')));
  r.post('/account/logout-everywhere', sameOrigin, session, form, csrf, user, h((req, res) => {
    auth.store.endSessions(req.user.id);
    req.session.destroy(() => res.redirect('/auth/login'));
  }));

  // ---- administration ----

  // What a user administrator does to an account: not to an administrator's (mayManage). The rest - tokens, removing a password, unlinking a
  // login provider, deleting - is the administrator's
  const manages = fn => h((req, res) => {
    const u = targetUser(auth, req);
    if (!u) {
      return sendError(auth, req, res, 404, 'No such user');
    }
    if (!mayManage(auth, req.user, u)) {
      return sendError(auth, req, res, 403, 'Only an administrator can change this account');
    }
    return fn(req, res);
  });
  r.get('/admin/users', session, csrf, userAdmin, h((req, res) => sendUsers(auth, req, res)));
  r.post('/admin/users', sameOrigin, session, form, csrf, userAdmin, h((req, res) => createUser(auth, req, res)));
  r.get('/admin/users/:id', session, csrf, userAdmin, manages((req, res) => sendUser(auth, req, res)));
  r.post('/admin/users/:id', sameOrigin, session, form, csrf, userAdmin, manages((req, res) => updateUser(auth, req, res)));
  r.post('/admin/users/:id/roles', sameOrigin, session, form, csrf, userAdmin, manages((req, res) => updateRoles(auth, req, res)));
  r.post('/admin/users/:id/groups', sameOrigin, session, form, csrf, userAdmin, manages((req, res) => updateUserGroups(auth, req, res)));
  r.post('/admin/users/:id/link', sameOrigin, session, form, csrf, userAdmin, manages((req, res) => adminLink(auth, req, res)));

  r.get('/admin/groups', session, csrf, userAdmin, h((req, res) => sendGroups(auth, req, res)));
  r.post('/admin/groups', sameOrigin, session, form, csrf, userAdmin, h((req, res) => createGroup(auth, req, res)));
  r.get('/admin/groups/:id', session, csrf, userAdmin, h((req, res) => sendGroup(auth, req, res)));
  r.post('/admin/groups/:id', sameOrigin, session, form, csrf, userAdmin, h((req, res) => updateGroup(auth, req, res)));
  r.post('/admin/groups/:id/roles', sameOrigin, session, form, csrf, userAdmin, h((req, res) => updateGroupRoles(auth, req, res)));
  r.post('/admin/groups/:id/members', sameOrigin, session, form, csrf, userAdmin, h((req, res) => addGroupMember(auth, req, res)));
  r.post('/admin/groups/:id/members/:uid/remove', sameOrigin, session, form, csrf, userAdmin, h((req, res) => removeGroupMember(auth, req, res)));
  r.post('/admin/users/:id/password/remove', sameOrigin, session, form, csrf, admin, h(async (req, res) => {
    const u = targetUser(auth, req);
    if (!u) {
      return sendError(auth, req, res, 404, 'No such user');
    }
    await auth.store.setPassword(u.id, null);
    auth.log.info(`Auth: password of '${u.login}' removed by ${req.user.login}`);
    flash(req, 'Password removed: the user can only log in with GitHub, Google or HL7, or after setting a new one from a link');
    res.redirect(`/auth/admin/users/${u.id}`);
  }));
  r.post('/admin/users/:id/sessions', sameOrigin, session, form, csrf, userAdmin, manages((req, res) => {
    const u = targetUser(auth, req);
    auth.store.endSessions(u.id);
    flash(req, 'Every session of the user has ended');
    res.redirect(`/auth/admin/users/${u.id}`);
  }));
  r.post('/admin/users/:id/tokens', sameOrigin, session, form, csrf, admin, h((req, res) => issueToken(auth, req, res, userParam(req), `/auth/admin/users/${userParam(req)}`)));
  r.post('/admin/users/:id/tokens/:tid/revoke', sameOrigin, session, form, csrf, admin, h((req, res) => revokeToken(auth, req, res, userParam(req), `/auth/admin/users/${userParam(req)}`)));
  r.post('/admin/users/:id/delete', sameOrigin, session, form, csrf, admin, h((req, res) => {
    const u = targetUser(auth, req);
    if (!u) {
      return sendError(auth, req, res, 404, 'No such user');
    }
    if (u.id === req.user.id) {
      return sendError(auth, req, res, 400, 'You can\'t delete your own account');
    }
    auth.store.deleteUser(u.id);
    auth.log.info(`Auth: user '${u.login}' deleted by ${req.user.login}`);
    flash(req, `User ${u.login} deleted`);
    res.redirect('/auth/admin/users');
  }));

  // lusca rejects a form post with a missing or wrong token by passing on an error
  r.use((err, req, res, next) => {
    if (err && typeof err.message === 'string' && err.message.startsWith('CSRF token')) {
      return sendError(auth, req, res, 403, 'The form has expired or did not come from this site - reload the page and try again');
    }
    next(err);
  });
  return r;
}

// ---- login ----

// the providers' marks, shown on a white badge so each keeps its own colours on the button. Served
// from here (inline, or this server's assets), never from the providers' sites
const PROVIDER_ICONS = {
  github: '<svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path fill="#24292f" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>',
  google: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  hl7: '<img src="/assets/images/hl7-logo.png" width="20" height="20" alt="" style="width: 20px; height: 20px; object-fit: contain"/>'
};

/** A button to log in with another site's account, coming back with query `q` */
function providerButton(p, q) {
  const icon = PROVIDER_ICONS[p.key];
  const badge = icon
    ? '<span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin-right: 10px; ' +
      `background: #fff; border-radius: 4px; vertical-align: middle">${icon}</span>`
    : '';
  return '<a class="btn btn-primary" role="button" rel="nofollow" style="margin: 0 8px 8px 0; min-width: 200px; display: inline-flex; align-items: center; justify-content: center" ' +
    `href="/auth/${p.key}${q}">${badge}<span>Log in with ${p.label}</span></a>`;
}

function sendLogin(auth, req, res, status, error) {
  const ret = safeReturn(str(req.query.return || req.body?.return), '');
  const q = ret ? `?return=${escape(encodeURIComponent(ret))}` : '';
  let h = alert(error ? { text: error, level: 'danger' } : takeFlash(req));
  // first, logging in with another site's account: anyone can, and the first time makes an account
  const providers = Object.values(oauth.PROVIDERS).filter(p => auth.providers[p.key]);
  if (providers.length > 0) {
    h += '<p>' + providers.map(p => providerButton(p, q)).join('') + '</p>' +
      `<p class="text-muted"><small>Logging in with ${providers.map(p => p.label).join(' or ')} the first time makes you an account. ` +
      (auth.loginKinds().length > 0
        ? `With it you can see the things on this server that <a href="${WHY_LOGIN_PATH}">need a login</a>, and make API tokens for your software; anything more needs a role, which the administrator gives.`
        : 'It can\'t do anything until the administrator gives it a role.') + '</small></p><hr/>' +
      '<p>Or log in with the username and password of an account you have been given:</p>';
  }
  h += `<form method="post" action="/auth/login" style="max-width: 420px">${csrfField(res)}` +
    (ret ? `<input type="hidden" name="return" value="${escape(ret)}"/>` : '') +
    field('login', 'Username or email', 'text', { required: true, autocomplete: 'username' }) +
    field('password', 'Password', 'password', { required: true, autocomplete: 'current-password' }) +
    '<button type="submit" class="btn btn-primary">Log in</button> &nbsp; ' +
    `<a href="/auth/forgot${q}" rel="nofollow">Forgotten your password?</a></form>`;
  h += `<p class="text-muted"><small><a href="${HELP_URL}">How logging in works</a></small></p>`;
  h += loginNotes(auth, ret);
  render(auth, req, res, 'Log in', h, status);
}

// ---- login for expensive operations (auth.loginForExpensive) ----

const WHY_LOGIN_PATH = '/auth/why-login';

/** The notes modules added for the page being returned to (Auth.addLoginNote), as HTML */
function loginNotes(auth, ret) {
  return auth.loginNotesFor(ret).map(n => `<div class="alert alert-info" style="margin-top: 16px">${n.html}</div>`).join('');
}

/** The ways to log in, as buttons, coming back to `back` (a path on this server) */
function loginButtons(auth, back) {
  const q = back ? `?return=${escape(encodeURIComponent(back))}` : '';
  const providers = Object.values(oauth.PROVIDERS).filter(p => auth.providers[p.key]);
  return '<p>' + providers.map(p => providerButton(p, q)).join('') +
    `<a class="btn btn-${providers.length ? 'outline-secondary' : 'primary'}" role="button" rel="nofollow" style="margin: 0 8px 8px 0" href="/auth/login${q}">${providers.length ? 'Other ways to log in' : 'Log in'}</a></p>`;
}

/**
 * The page for someone not logged in who asked for something that needs a login (401: the
 * status is set already, see Auth.refuseAnonymous)
 * @param {string} what - what they asked for, as a phrase ("search results past the first page")
 * @param {string|null} back - what they can see without logging in, if there's a page for that
 */
function sendLoginNeeded(auth, req, res, what, back) {
  const ret = req.method === 'GET' ? safeReturn(req.originalUrl, '') : '';
  const providers = Object.values(oauth.PROVIDERS).filter(p => auth.providers[p.key]).map(p => p.label);
  let h = `<p>To see ${escape(what)}, please log in.</p>` +
    '<p>This costs the server a lot to make, and web crawlers were asking for it thousands of times an hour, so it is ' +
    'for people who are logged in. Everything else here stays open to anyone.</p>' +
    loginButtons(auth, ret) +
    (providers.length
      ? `<p class="text-muted"><small>Any ${escape(providers.join(' or '))} account will do. The first time, it makes you an account here; nothing else is needed.</small></p>`
      : '') +
    (back ? `<p><a href="${escape(back)}">Back to what you can see without logging in</a></p>` : '') +
    `<p class="text-muted"><small><a href="${WHY_LOGIN_PATH}">What needs a login, and why</a></small></p>` +
    loginNotes(auth, ret);
  render(auth, req, res, 'Please log in', h, 401);
}

/** /auth/why-login: what needs a login, why, and how software logs in */
function sendWhyLogin(auth, req, res) {
  const providers = Object.values(oauth.PROVIDERS).filter(p => auth.providers[p.key]).map(p => p.label);
  const kinds = auth.loginKinds();
  const item = k => `<li>${escape(auth.describeLoginFor(k).replace(/^./, c => c.toUpperCase()))}</li>`;
  let h = '<p>Almost everything on this server is open to anyone, without logging in. ';
  if (kinds.length === 0) {
    h += 'This server can ask for a login for a few things that cost it a lot to make (web crawlers were asking for them ' +
      'thousands of times an hour), but doesn\'t at the moment.</p>';
  } else {
    h += 'These need you to be logged in:</p><ul>' + kinds.map(item).join('') + '</ul>';
    if (kinds.some(k => EXPENSIVE.includes(k))) {
      h += '<p>Most of these cost the server a lot to make, and web crawlers were asking for them thousands of times an hour, ' +
        'from tens of thousands of addresses, slowing the server down for everyone. The first page of everything and every resource page stay open.</p>';
    }
    if (kinds.includes('old-tool')) {
      h += '<p>The FHIR validator and IG Publisher say which version they are from version 7.0.7 of the FHIR core library ' +
        '(the validator 7.0.7, and IG Publisher releases built on it): upgrade, and they need no login. ' +
        '(A build from source doesn\'t know its version: log in.)</p>';
    }
    if (kinds.includes('other-client')) {
      h += '<p>Other software uses the terminology API with an API token. Web pages stay open.</p>';
    } else if (kinds.includes('xml')) {
      h += '<p>Everything in JSON from the terminology API stays open.</p>';
    }
  }
  h += '<p>Package downloads and the package API never need a login.</p>';
  h += '<h4>Logging in</h4><p>' + (providers.length
    ? `Any ${escape(providers.join(' or '))} account will do: the first time, logging in makes you an account here. No role or approval is needed.`
    : 'Log in with the account the administrator has given you.') + '</p>' + loginButtons(auth, '/auth/account');
  h += '<h4>Software: API tokens</h4>' +
    '<p>Software logs in with an API token. Log in, open <a href="/auth/account">your account</a>, and under <i>API tokens</i> make a new one (copy it: it is shown only once). ' +
    'Send it as <code>Authorization: Bearer {token}</code>. A client with a token gets a bigger client side cache (<code>$cache-control</code>) on the terminology server.</p>' +
    '<p>The FHIR IG Publisher and validator read it from <code>fhir-settings.json</code>:</p>' +
    `<pre>"servers": [\n  { "url": "${escape(auth.publicUrl(req) || 'https://tx.fhir.org')}", "type": "fhir", "authenticationType": "token", "token": "fhs_..." }\n]</pre>` +
    '<p class="text-muted"><small>Treat a token as a password: it acts as your account. Revoke it on your account page if it gets out.</small></p>';
  render(auth, req, res, 'Why log in?', h);
}

/** The providers whose identity is linked to this user row: [{key, label, handle}] */
function linkedProviders(u) {
  return Object.values(oauth.PROVIDERS).map(p => ({ p, i: AuthStore.identityOf(u, p.key) }))
    .filter(x => x.i).map(x => ({ key: x.p.key, label: x.p.label, handle: x.i.handle }));
}

async function login(auth, req, res) {
  const name = str(req.body.login).trim();
  const password = str(req.body.password);
  const u = name ? auth.store.userByLoginOrEmail(name) : null;
  // the comparison is made whether or not there is such a user, so the time taken doesn't say
  // which usernames exist
  const ok = await bcrypt.compare(password, u && u.password_hash ? u.password_hash : auth.store.dummyHash());
  if (!ok || !u || !u.password_hash || !u.enabled) {
    // counted for the daily report: for the account, or (no account by that name) for none
    auth.store.recordLogin('failed', 'password', u ? u.id : null);
    auth.log.info(`Auth: failed login for '${shown(name)}' from ${req.ip}`);
    return sendLogin(auth, req, res, 401, 'Unknown username or wrong password');
  }
  await logIn(auth, req, u);
  auth.store.recordLogin('login', 'password', u.id);
  auth.log.info(`Auth: '${u.login}' logged in from ${req.ip}`);
  redirectBack(res, str(req.body.return), '/auth/account');
}

async function providerCallback(auth, p, req, res) {
  let o;
  let who;
  try {
    o = oauth.checkState(auth, p, req, res);
    who = await oauth.identity(auth, p, req, o);
  } catch (e) {
    auth.log.info(`Auth: ${p.label} login failed from ${req.ip}: ${e.message}`);
    return sendError(auth, req, res, 400, e.message);
  }
  const bound = auth.store.userByIdentity(p.key, who.id);
  if (o.link) {
    // linking to the account logged in when it started (and still logged in)
    const me = auth.currentUser(req);
    if (!me || me.id !== o.link) {
      return sendError(auth, req, res, 400, 'You are no longer logged in as the account you were linking');
    }
    if (bound && bound.id !== me.id) {
      return sendError(auth, req, res, 400, `The ${p.label} account ${who.handle} is already linked to another account here`);
    }
    auth.store.setIdentity(p.key, me.id, who.id, who.handle);
    auth.log.info(`Auth: '${me.login}' linked ${p.label} ${who.handle} (${who.id})`);
    flash(req, `${p.label} ${who.handle} is linked: you can log in with it now`);
    return res.redirect('/auth/account');
  }
  let u = bound;
  if (u) {
    const had = AuthStore.identityOf(u, p.key);
    if (had.handle !== who.handle) {
      auth.store.setIdentity(p.key, u.id, who.id, who.handle); // renamed on GitHub, a new address at Google
      u = auth.store.userById(u.id);
    }
  } else {
    // a new account, with no roles. The email is the provider's verified one, unless an account
    // here already has it - accounts are never matched by email
    const email = who.email && !auth.store.userByEmail(who.email) ? who.email : null;
    // a provider's name the server keeps for itself ("System") isn't taken: the login shows instead
    const name = [who.name, who.login].find(n => n && !nameProblem(n)) || '';
    const id = auth.store.createUser({
      login: auth.store.freeLogin(who.login), name, email,
      identity: { provider: p.key, id: who.id, handle: who.handle }, notes: `Made by logging in with ${p.label}`
    });
    u = auth.store.userById(id);
    auth.log.info(`Auth: account '${u.login}' made by ${p.label} login ${who.handle} (${who.id}) from ${req.ip}`);
  }
  if (!u.enabled) {
    auth.store.recordLogin('failed', p.key, u.id);
    return sendError(auth, req, res, 403, 'This account is disabled');
  }
  await logIn(auth, req, u);
  auth.store.recordLogin('login', p.key, u.id);
  auth.log.info(`Auth: '${u.login}' logged in with ${p.label} from ${req.ip}`);
  redirectBack(res, o.returnTo, '/auth/account');
}

// ---- forgotten passwords ----

/** The page to come back to after logging in: a path on this server, or '' */
function returnOf(req) {
  return safeReturn(str(req.query.return || req.body?.return), '');
}

function sendForgot(auth, req, res, status, message) {
  const ret = returnOf(req);
  let h = alert(message);
  if (!auth.canEmail()) {
    h += '<p>This server can\'t send email. Ask the administrator for a link to set your password.</p>';
  } else {
    h += '<p>Say who you are, and a link to set your password will be sent to the email address of the account.</p>' +
      `<form method="post" action="/auth/forgot" style="max-width: 420px">${csrfField(res)}` +
      (ret ? `<input type="hidden" name="return" value="${escape(ret)}"/>` : '') +
      field('login', 'Username or email', 'text', { required: true, autocomplete: 'username' }) +
      '<button type="submit" class="btn btn-primary">Send the link</button></form>';
  }
  render(auth, req, res, 'Forgotten password', h, status);
}

async function forgot(auth, req, res) {
  const name = str(req.body.login).trim();
  const u = name ? auth.store.userByLoginOrEmail(name) : null;
  if (u && u.enabled && u.email) {
    // the link brings the user back to where they started logging in. Not waited for: the
    // answer would take as long as sending an email only when there is such an account, and
    // so say which accounts exist
    auth.emailPasswordLink(u, req, 'reset', returnOf(req)).then(sent => {
      if (sent) {
        auth.log.info(`Auth: password link for '${u.login}' emailed (asked from ${req.ip})`);
      }
    }).catch(e => auth.log.error(`Auth: could not email a password link to '${u.login}': ${e.message}`));
  } else {
    auth.log.info(`Auth: password link asked for '${shown(name)}' from ${req.ip}: no such enabled account with an email`);
  }
  // the same answer either way, so this doesn't say which accounts exist
  sendForgot(auth, req, res, 200, { text: 'If there is an account with an email address by that name, a link has been sent to it.', level: 'info' });
}

// The link's secret is in the URL, so the reset page doesn't send it as a referrer to other
// sites. Not 'no-referrer': with that, browsers send 'Origin: null' on the form post, and
// sameOrigin refuses it.
const RESET_REFERRER_POLICY = 'same-origin';

function sendReset(auth, req, res, status, error) {
  res.setHeader('Referrer-Policy', RESET_REFERRER_POLICY);
  const u = auth.store.checkLink(req.params.secret);
  if (!u) {
    return render(auth, req, res, 'Set your password', '<div class="alert alert-warning">This link has been used, has expired, or is not right. ' +
      '<a href="/auth/forgot">Ask for another</a>.</div>', 404);
  }
  let h = alert(error ? { text: error, level: 'danger' } : null);
  h += `<p>Choose a password for <b>${escape(u.login)}</b>${u.email ? ` (${escape(u.email)})` : ''}. It must be at least ${MIN_PASSWORD} characters; a password manager is a good idea.</p>` +
    `<form method="post" action="/auth/reset/${escape(encodeURIComponent(req.params.secret))}" style="max-width: 420px">${csrfField(res)}` +
    (returnOf(req) ? `<input type="hidden" name="return" value="${escape(returnOf(req))}"/>` : '') +
    `<input type="text" name="username" value="${escape(u.login)}" autocomplete="username" style="display: none"/>` +
    field('password', 'New password', 'password', { required: true, autocomplete: 'new-password' }) +
    field('confirm', 'The same again', 'password', { required: true, autocomplete: 'new-password' }) +
    '<button type="submit" class="btn btn-primary">Set password</button></form>';
  render(auth, req, res, 'Set your password', h, status);
}

async function reset(auth, req, res) {
  res.setHeader('Referrer-Policy', RESET_REFERRER_POLICY);
  const u = auth.store.checkLink(req.params.secret);
  if (!u) {
    return sendReset(auth, req, res, 404);
  }
  const problem = auth.passwordProblem(str(req.body.password), str(req.body.confirm));
  if (problem) {
    return sendReset(auth, req, res, 400, problem);
  }
  if (!auth.store.useLink(req.params.secret)) {
    return sendReset(auth, req, res, 404);
  }
  await auth.store.setPassword(u.id, str(req.body.password));
  auth.log.info(`Auth: password of '${u.login}' set from a link, from ${req.ip}`);
  await logIn(auth, req, auth.store.userById(u.id));
  flash(req, 'Your password is set, and you are logged in');
  // back where logging in started (a forgotten password from the login page), else the account
  redirectBack(res, str(req.query.return || req.body?.return), '/auth/account');
}

// ---- a user's account ----

function describeRole(auth, r) {
  if (r.module === SERVER && r.role === ADMINISTRATOR) {
    return 'Administrator';
  }
  if (r.module === SERVER && r.role === USER_ADMINISTRATOR) {
    return 'User administrator';
  }
  const def = (auth.roleDefs.get(r.module) || []).find(d => d.role === r.role);
  let text = `${r.module}: ${def ? def.label : r.role}`;
  if (r.scope) {
    let label = r.scope;
    if (def && def.scope) {
      try {
        const v = (def.scope.values() || []).find(x => String(x.value) === r.scope);
        label = v ? v.label : `${r.scope} (gone)`;
      } catch {
        // the module can't say: the raw scope
      }
    }
    text += ` - ${def && def.scope ? def.scope.label + ' ' : ''}${label}`;
  } else if (def && def.scope) {
    text += ` - every ${def.scope.label.toLowerCase()}`;
  }
  return text;
}

/**
 * What the user can do, from their roles: one line per role, linked to the module, with what
 * the role lets them do; for an administrator, the pages only administrators have
 */
function canDoHtml(auth, p) {
  let h = '<h4 style="margin-top: 1.5em">What you can do</h4><ul>';
  if (p.isAdmin) {
    h += `<li><b>Administrator</b>${p.adminFromConfig ? ' (from the configuration)' : ''}: everything on this server, in every module</li>`;
  } else if (p.isUserAdmin) {
    h += '<li><b>User administrator</b>: the users and groups of this server, and their roles (not the administrators)</li>';
  }
  if (p.isUserAdmin) {
    h += '<li><a href="/auth/admin/users">Users</a>: the accounts on this server, and their roles</li>' +
      '<li><a href="/auth/admin/groups">Groups</a>: groups of users, and the roles their members have</li>';
  }
  if (p.isAdmin) {
    for (const [module, info] of [...auth.moduleInfo.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      for (const page of info.adminPages || []) {
        h += `<li>${escape(info.title || module)}: <a href="${escape(page.path)}">${escape(page.label)}</a>` +
          (page.description ? ` - ${escape(page.description)}` : '') + '</li>';
      }
    }
  }
  // (the server's own roles are said above)
  const roles = p.roles.filter(r => r.module !== SERVER);
  for (const r of roles) {
    const info = auth.moduleInfo.get(r.module) || {};
    const def = (auth.roleDefs.get(r.module) || []).find(d => d.role === r.role);
    const text = escape(describeRole(auth, r));
    h += `<li>${info.path ? `<a href="${escape(info.path)}">${text}</a>` : text}` +
      (def && def.description ? ` - ${escape(def.description)}` : '') +
      (r.group ? ` <small class="text-muted">(from the group ${escape(r.group)})</small>` : '') + '</li>';
  }
  if (!p.isUserAdmin && roles.length === 0) {
    h += '<li>Read what this server shows everyone, and look after your account (below). ' +
      'You have no roles yet: an administrator gives them.</li>';
  }
  // what every user has (library/security/auth addAccountPage)
  for (const [, info] of [...auth.moduleInfo.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    for (const page of info.accountPages || []) {
      h += `<li><a href="${escape(page.path)}">${escape(page.label)}</a>` +
        (page.description ? ` - ${escape(page.description)}` : '') + '</li>';
    }
  }
  return h + '</ul>';
}

function sendAccount(auth, req, res) {
  const u = auth.store.userById(req.user.id);
  const p = req.user;
  let h = alert(takeFlash(req)) + newTokenBanner(req);
  h += `<p>You are logged in as <b>${escape(u.name || u.login)}</b>. ` +
    postButton(res, '/auth/logout', 'Logout', 'btn-outline-secondary') + '</p>';
  h += '<table class="grid" style="margin-bottom: 1em">' +
    `<tr><td><b>Login</b></td><td>${escape(u.login)}</td></tr>` +
    `<tr><td><b>Email</b></td><td>${escape(u.email || '(none)')} <small class="text-muted">(the administrator changes this)</small></td></tr>` +
    Object.values(oauth.PROVIDERS).filter(o => auth.providers[o.key] || AuthStore.identityOf(u, o.key)).map(o => {
      const i = AuthStore.identityOf(u, o.key);
      return `<tr><td><b>${o.label}</b></td><td>${i ? escape(i.handle) : '(not linked)'}</td></tr>`;
    }).join('') +
    (p.groups.length ? `<tr><td><b>Groups</b></td><td>${p.groups.map(g => escape(g.name)).join(', ')}</td></tr>` : '') +
    `<tr><td><b>Since</b></td><td>${escape(day(u.created_at))}</td></tr>` +
    '</table>';
  h += canDoHtml(auth, p);
  h += '<h4 style="margin-top: 1.5em">Your account</h4>';
  h += `<h5>Name</h5><form method="post" action="/auth/account/name" class="row g-2" style="max-width: 560px">${csrfField(res)}` +
    `<div class="col"><input type="text" class="form-control" name="name" value="${escape(u.name)}" maxlength="200"/></div>` +
    '<div class="col-auto"><button type="submit" class="btn btn-secondary">Save</button></div></form>';

  h += '<h5 style="margin-top: 1.5em">Password</h5>';
  if (u.password_hash) {
    h += `<form method="post" action="/auth/account/password" style="max-width: 420px">${csrfField(res)}` +
      `<input type="text" name="username" value="${escape(u.login)}" autocomplete="username" style="display: none"/>` +
      field('current', 'Current password', 'password', { required: true, autocomplete: 'current-password' }) +
      field('password', 'New password', 'password', { required: true, autocomplete: 'new-password', help: `At least ${MIN_PASSWORD} characters` }) +
      field('confirm', 'The same again', 'password', { required: true, autocomplete: 'new-password' }) +
      '<button type="submit" class="btn btn-secondary">Change password</button></form>' +
      '<p class="text-muted"><small>Changing your password logs you out everywhere else.</small></p>';
  } else {
    const via = linkedProviders(u).map(o => o.label).join(' or ');
    h += `<p>Your account has no password: you log in with ${escape(via || 'a password link')}. ` +
      (u.email ? postButton(res, '/auth/account/password-link', 'Email me a link to set one') : 'To have one, ask the administrator for a link.') + '</p>';
  }

  for (const o of Object.values(oauth.PROVIDERS)) {
    const i = AuthStore.identityOf(u, o.key);
    if (!auth.providers[o.key] && !i) {
      continue;
    }
    h += `<h5 style="margin-top: 1.5em">${o.label}</h5>`;
    if (i) {
      h += `<p>You can log in with the ${o.label} account <b>${escape(i.handle)}</b>. ` +
        postButton(res, `/auth/account/${o.key}/unlink`, `Unlink ${o.label}`, 'btn-outline-danger', `Unlink ${o.label} from your account?`) + '</p>';
    } else {
      h += `<p>Link a ${o.label} account, and you can log in with it as well. ` +
        postButton(res, `/auth/account/${o.key}/link`, `Link ${o.label} account`, 'btn-outline-dark') + '</p>';
    }
  }

  h += tokensSection(auth, res, auth.store.tokensForUser(u.id), '/auth/account/tokens');
  h += '<h5 style="margin-top: 1.5em">Sessions</h5><p>' +
    postButton(res, '/auth/account/logout-everywhere', 'Log out everywhere', 'btn-outline-danger', 'End every session of your account, this one too?') + '</p>';
  render(auth, req, res, u.name || u.login, h);
}

async function changePassword(auth, req, res) {
  const u = auth.store.userById(req.user.id);
  if (!(await auth.store.checkPassword(u, str(req.body.current)))) {
    flash(req, 'The current password is wrong', 'danger');
    return res.redirect('/auth/account');
  }
  const problem = auth.passwordProblem(str(req.body.password), str(req.body.confirm));
  if (problem) {
    flash(req, problem, 'danger');
    return res.redirect('/auth/account');
  }
  await auth.store.setPassword(u.id, str(req.body.password));
  // this session goes on (in the new epoch); the user's others end
  await logIn(auth, req, auth.store.userById(u.id));
  auth.log.info(`Auth: '${u.login}' changed their password`);
  flash(req, 'Password changed');
  res.redirect('/auth/account');
}

// ---- tokens ----

function issueToken(auth, req, res, userId, back) {
  const u = auth.store.userById(userId);
  if (!u) {
    return sendError(auth, req, res, 404, 'No such user');
  }
  const label = str(req.body.label).trim().substring(0, 100);
  const days = Number(str(req.body.expires));
  const expiresInDays = Number.isFinite(days) && days > 0 ? Math.min(Math.floor(days), 3650) : null;
  const t = auth.store.issueToken(u.id, { label, expiresInDays });
  auth.log.info(`Auth: token ${t.prefix}... issued for '${u.login}' by ${req.user.login}`);
  // shown once, on the next page
  req.session.newToken = t.token;
  res.redirect(back);
}

function revokeToken(auth, req, res, userId, back) {
  const tid = Number(req.params.tid);
  if (Number.isInteger(tid) && auth.store.revokeToken(userId, tid)) {
    auth.log.info(`Auth: token ${tid} of user ${userId} revoked by ${req.user.login}`);
    flash(req, 'Token revoked');
  }
  res.redirect(back);
}

function newTokenBanner(req) {
  const token = req.session.newToken;
  if (!token) {
    return '';
  }
  delete req.session.newToken;
  return '<div class="alert alert-success"><b>New token:</b> <code style="font-size: 110%">' + escape(token) + '</code>' +
    '<br/><small>Copy it now - it is not stored and can\'t be shown again. Send it as <code>Authorization: Bearer ' +
    escape(token.substring(0, 12)) + '...</code></small></div>';
}

function tokensSection(auth, res, tokens, issueUrl) {
  let h = '<h4 style="margin-top: 1.5em">API tokens</h4>' +
    '<p class="text-muted"><small>For software acting as this account: a token can do what the account\'s roles allow, no more.</small></p>';
  h += '<table class="grid"><thead><tr><th>Token</th><th>Label</th><th>Status</th><th>Created</th><th>Expires</th><th>Uses</th><th>Last used</th><th></th></tr></thead><tbody>';
  for (const t of tokens) {
    h += `<tr><td><code>${escape(t.prefix)}...</code></td><td>${escape(t.label)}</td><td>${escape(t.status)}</td>` +
      `<td>${escape(day(t.created_at))}</td><td>${escape(day(t.expires_at) || 'never')}</td><td>${t.use_count}</td><td>${escape(ago(t.last_used_at))}</td><td>`;
    if (t.status === 'active') {
      h += postButton(res, `${issueUrl}/${t.id}/revoke`, 'Revoke', 'btn-outline-danger', 'Revoke this token?');
    }
    h += '</td></tr>';
  }
  if (tokens.length === 0) {
    h += '<tr><td colspan="8"><i>no tokens</i></td></tr>';
  }
  h += '</tbody></table>';
  h += `<form method="post" action="${escape(issueUrl)}" class="row g-2" style="max-width: 640px; margin-top: 0.5em">${csrfField(res)}` +
    '<div class="col"><input type="text" class="form-control" name="label" placeholder="Label (what uses it)" maxlength="100"/></div>' +
    '<div class="col"><input type="number" class="form-control" name="expires" placeholder="Expires in days (optional)" min="1" max="3650"/></div>' +
    '<div class="col-auto"><button type="submit" class="btn btn-primary">New token</button></div></form>' +
    '<p class="text-muted"><small>To rotate a token: make a new one, move the software to it, then revoke the old one.</small></p>';
  return h;
}

// ---- administration ----

function userParam(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function targetUser(auth, req) {
  return auth.store.userById(userParam(req));
}

function roleKey(module, role, scope) {
  return `${module}\u0000${role}\u0000${scope}`;
}

/**
 * The table of the running modules' roles, a checkbox for each role and scope (posted as `role`)
 * @param {Set<string>} held - the roleKey()s that are checked
 * @param {Map<string, string[]>} [also] - roleKey() -> the groups that give the role as well
 */
function rolesTable(auth, held, also = new Map()) {
  let h = '<table class="grid">';
  for (const [module, defs] of auth.roleDefs) {
    if (module === SERVER) {
      continue;
    }
    for (const d of defs) {
      h += `<tr><td><b>${escape(module)}</b></td><td>${escape(d.label)}${d.description ? `<br/><small class="text-muted">${escape(d.description)}</small>` : ''}</td><td>`;
      const box = (scope, label) => {
        const key = roleKey(module, d.role, scope);
        const from = also.get(key);
        return `<label style="margin-right: 1em"><input type="checkbox" name="role" value="${escape(JSON.stringify([module, d.role, scope]))}"${held.has(key) ? ' checked' : ''}/> ${escape(label)}` +
          (from ? ` <small class="text-muted">(from ${escape(from.join(', '))})</small>` : '') + '</label>';
      };
      if (d.scope) {
        h += box('', `every ${d.scope.label.toLowerCase()}`);
        for (const v of scopeValues(auth, module, d)) {
          h += box(String(v.value), v.label);
        }
      } else {
        h += box('', 'yes');
      }
      h += '</td></tr>';
    }
  }
  return h + '</table>';
}

/**
 * Set the roles a roles form posted: each role (and scope) the running modules define is
 * given or taken away; the roles of modules that aren't running are left as they are
 * @param {function(string, string, string)} grant - (module, role, scope)
 * @param {function(string, string, string)} revoke
 */
function applyRoles(auth, req, grant, revoke) {
  const wanted = new Set();
  for (const raw of [].concat(req.body.role || [])) {
    try {
      const [m, role, scope] = JSON.parse(raw);
      wanted.add(roleKey(m, role, scope));
    } catch {
      // not one of ours: ignored
    }
  }
  for (const [module, defs] of auth.roleDefs) {
    if (module === SERVER) {
      continue;
    }
    for (const d of defs) {
      for (const scope of ['', ...scopeValues(auth, module, d).map(v => String(v.value))]) {
        if (wanted.has(roleKey(module, d.role, scope))) {
          grant(module, d.role, scope);
        } else {
          revoke(module, d.role, scope);
        }
      }
    }
  }
}

/** A change to who has what role (store.track), in words, for the page of a user or a group */
function describeChange(auth, c, on) {
  const role = () => describeRole(auth, { module: c.module, role: c.role, scope: c.scope || '' });
  switch (c.action) {
    case 'grant': return `given ${role()}`;
    case 'revoke': return `no longer has ${role()}`;
    case 'join': return on === 'group' ? `${c.other} added` : `added to the group ${c.subject}`;
    case 'leave': return on === 'group' ? `${c.other} removed` : `removed from the group ${c.subject}`;
    case 'create': return 'made';
    case 'rename': return `renamed (it was ${c.other})`;
    case 'enable': return 'enabled';
    case 'disable': return 'disabled';
    default: return c.action;
  }
}

/** The latest changes to a user's or a group's roles and members: when, who by, what */
function historySection(auth, changes, on) {
  let h = '<h4 style="margin-top: 1.5em">Changes to roles and groups</h4>';
  if (changes.length === 0) {
    return h + '<p><i>none recorded</i></p>';
  }
  h += '<table class="grid"><thead><tr><th>When</th><th>By</th><th>What</th></tr></thead><tbody>';
  for (const c of changes) {
    h += `<tr><td>${escape(String(c.at).substring(0, 16).replace('T', ' '))}</td><td>${escape(c.by || '')}</td><td>${escape(describeChange(auth, c, on))}</td></tr>`;
  }
  h += '</tbody></table>';
  if (changes.length === HISTORY_SHOWN) {
    h += `<p class="text-muted"><small>The latest ${HISTORY_SHOWN}; the auth database (role_changes) has them all.</small></p>`;
  }
  return h;
}

/** A page number from the query (1 if it isn't one) */
function pageOf(req) {
  const n = Number(str(req.query.page));
  return Number.isInteger(n) && n > 0 && n < 1000000 ? n : 1;
}

function sendUsers(auth, req, res, message, status = 200) {
  // there can be many users: a page at a time, found by login, name or email, or by group
  const q = str(req.query.q).trim().substring(0, 100);
  const gid = Number(str(req.query.group));
  const group = Number.isInteger(gid) && gid > 0 ? auth.store.groupById(gid) : null;
  const page = pageOf(req);
  const { total, users } = auth.store.searchUsers({ text: q, groupId: group ? group.id : null, offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE });
  const link = (n) => {
    const params = new URLSearchParams();
    if (q) {
      params.set('q', q);
    }
    if (group) {
      params.set('group', String(group.id));
    }
    if (n > 1) {
      params.set('page', String(n));
    }
    const text = params.toString();
    return `/auth/admin/users${text ? `?${text}` : ''}`;
  };
  let h = '<p><a href="/auth/admin/groups">Groups</a></p>' + alert(message || takeFlash(req));
  h += '<form method="get" action="/auth/admin/users" class="row g-2" style="max-width: 640px; margin-bottom: 1em">' +
    `<div class="col"><input type="search" class="form-control" name="q" value="${escape(q)}" placeholder="Login, name or email" maxlength="100"/></div>` +
    (group ? `<input type="hidden" name="group" value="${group.id}"/>` : '') +
    '<div class="col-auto"><button type="submit" class="btn btn-secondary">Find</button></div></form>';
  if (group) {
    h += `<p>The members of the group <a href="/auth/admin/groups/${group.id}">${escape(group.name)}</a>. <a href="/auth/admin/users${q ? `?q=${escape(encodeURIComponent(q))}` : ''}">Every user</a></p>`;
  }
  h += '<table class="grid"><thead><tr><th>Login</th><th>Name</th><th>Email</th><th>Logs in with</th><th>Password</th><th>Roles</th><th>Groups</th><th>Last login</th></tr></thead><tbody>';
  for (const u of users) {
    const p = auth.principalFor(u, 'session');
    const roles = (p.isAdmin ? ['Administrator'] : p.isUserAdmin ? ['User administrator'] : [])
      .concat(p.ownRoles.filter(r => r.module !== SERVER).map(r => describeRole(auth, r)));
    const groups = auth.store.groupsOf(u.id);
    // (a user administrator doesn't change an administrator's account: no link to it)
    const name = req.user.isAdmin || !p.isAdmin ? `<a href="/auth/admin/users/${u.id}">${escape(u.login)}</a>` : escape(u.login);
    h += `<tr${u.enabled ? '' : ' class="text-muted"'}><td>${name}${u.enabled ? '' : ' (disabled)'}</td>` +
      `<td>${escape(u.name)}</td><td>${escape(u.email || '')}</td><td>${linkedProviders(u).map(o => `${escape(o.label)}: ${escape(o.handle)}`).join('<br/>')}</td><td>${u.password_hash ? 'yes' : ''}</td>` +
      `<td>${roles.length ? roles.map(x => escape(x)).join('<br/>') : '<i>none</i>'}</td>` +
      `<td>${groups.map(g => `<a href="/auth/admin/groups/${g.id}">${escape(g.name)}</a>${g.enabled ? '' : ' (disabled)'}`).join('<br/>')}</td>` +
      `<td>${escape(ago(u.last_login_at))}</td></tr>`;
  }
  if (users.length === 0) {
    h += `<tr><td colspan="8"><i>${total === 0 && !q && !group ? 'no users yet' : 'no users found'}</i></td></tr>`;
  }
  h += '</tbody></table>';
  const first = (page - 1) * PAGE_SIZE;
  h += `<p style="margin-top: 0.5em">${users.length ? `${first + 1} to ${first + users.length} of ${total}` : `${total} in all`}` +
    (page > 1 ? ` &nbsp; <a href="${escape(link(page - 1))}">&laquo; previous</a>` : '') +
    (first + users.length < total ? ` &nbsp; <a href="${escape(link(page + 1))}">next &raquo;</a>` : '') + '</p>';
  h += '<h4 style="margin-top: 1.5em">New account</h4>' +
    '<p class="text-muted"><small>People who log in with GitHub, Google or HL7 make their own accounts. Make one here for someone who will log in with a password, ' +
    `or for software (no email - it uses API tokens). ${auth.canEmail() ? 'Someone with an email address is sent a link to set their password.' : 'This server can\'t send email: you\'ll be shown the link that sets the password, to pass on.'}</small></p>` +
    `<form method="post" action="/auth/admin/users" style="max-width: 480px">${csrfField(res)}` +
    field('login', 'Login', 'text', { required: true, help: 'Letters, digits, and . _ + - (not an email address)' }) +
    field('name', 'Name', 'text', { help: 'Who or what this is' }) +
    field('email', 'Email', 'email', { help: 'Where password links go; leave out for software' }) +
    '<button type="submit" class="btn btn-primary">Make the account</button></form>';
  render(auth, req, res, 'Users', h, status);
}

async function createUser(auth, req, res) {
  const login = str(req.body.login).trim();
  const name = str(req.body.name).trim().substring(0, 200);
  const email = str(req.body.email).trim();
  if (auth.store.userByLogin(login)) {
    return sendUsers(auth, req, res, { text: `There is already a user '${login}'`, level: 'danger' }, 400);
  }
  if (email && auth.store.userByEmail(email)) {
    return sendUsers(auth, req, res, { text: `There is already a user with the email ${email}`, level: 'danger' }, 400);
  }
  if (emailProblem(auth, req.user, email)) {
    return sendUsers(auth, req, res, { text: emailProblem(auth, req.user, email), level: 'danger' }, 403);
  }
  let id;
  try {
    id = auth.store.createUser({ login, name, email: email || null, notes: `Made by ${req.user.login}` });
  } catch (e) {
    return sendUsers(auth, req, res, { text: e.message, level: 'danger' }, 400);
  }
  auth.log.info(`Auth: user '${login}' made by ${req.user.login}`);
  const u = auth.store.userById(id);
  if (u.email) {
    await sendOrShowLink(auth, req, u, 'new');
  } else {
    flash(req, req.user.isAdmin ? 'Account made. Give it roles, and an API token for the software that will use it'
      : 'Account made. Give it roles; an administrator makes the API token for the software that will use it');
  }
  res.redirect(`/auth/admin/users/${id}`);
}

/** Email the user a link to set their password, or if that can't be done, keep it to show the administrator */
async function sendOrShowLink(auth, req, u, reason) {
  let sent = false;
  try {
    sent = await auth.emailPasswordLink(u, req, reason);
  } catch (e) {
    auth.log.error(`Auth: could not email a password link to '${u.login}': ${e.message}`);
  }
  if (sent) {
    flash(req, `A link to set the password has been emailed to ${u.email}`);
    return;
  }
  const link = auth.passwordLink(u.id, req);
  if (link) {
    req.session.newLink = link;
    flash(req, 'The link that sets the password is below: pass it on to the user (it is shown once)', 'warning');
  } else {
    flash(req, 'No link that sets a password can be made: set auth.publicUrl (or hostName) in config.json', 'danger');
  }
}

function sendUser(auth, req, res, message, status = 200) {
  const u = targetUser(auth, req);
  if (!u) {
    return sendError(auth, req, res, 404, 'No such user');
  }
  const p = auth.principalFor(u, 'session');
  const isSelf = u.id === req.user.id;
  // an administrator does everything here; a user administrator the details, roles and groups
  const full = req.user.isAdmin;
  const reset = mayReset(auth, req.user, u);
  let h = '<p><a href="/auth/admin/users">&laquo; all users</a></p>' + alert(message || takeFlash(req)) + newTokenBanner(req);
  if (req.session.newLink) {
    h += `<div class="alert alert-warning"><b>Password link:</b> <code>${escape(req.session.newLink)}</code><br/><small>It works once, for ${auth.linkMinutes} minutes.</small></div>`;
    delete req.session.newLink;
  }
  h += `<p><b>Login:</b> ${escape(u.login)} &nbsp; <b>Made:</b> ${escape(day(u.created_at))} &nbsp; <b>Last login:</b> ${escape(ago(u.last_login_at))}` +
    linkedProviders(u).map(o => ` &nbsp; <b>${escape(o.label)}:</b> ${escape(o.handle)}`).join('') + ` &nbsp; <b>Password:</b> ${u.password_hash ? 'yes' : 'no'}</p>`;
  h += `<form method="post" action="/auth/admin/users/${u.id}" style="max-width: 560px">${csrfField(res)}` +
    field('name', 'Name', 'text', { value: u.name }) +
    field('email', 'Email', 'email', { value: u.email || '', help: `Where password links go.${full ? ' An address named in auth.administrators makes the account an administrator' : reset ? '' : ' Only an administrator changes it, now the account is in use'}` }) +
    field('notes', 'Notes', 'text', { value: u.notes }) +
    `<div class="mb-3"><label><input type="checkbox" name="enabled" value="1"${u.enabled ? ' checked' : ''}${isSelf ? ' disabled' : ''}/> Enabled (a disabled account can't log in, and its tokens don't work)</label></div>`;
  if (full) {
    const isRoleUserAdmin = p.ownRoles.some(r => r.module === SERVER && r.role === USER_ADMINISTRATOR);
    h += `<div class="mb-3"><label><input type="checkbox" name="admin" value="1"${p.isAdmin ? ' checked' : ''}${p.adminFromConfig || isSelf ? ' disabled' : ''}/> Administrator (server wide)` +
      `${p.adminFromConfig ? ' - from the configuration (auth.administrators)' : ''}</label></div>` +
      `<div class="mb-3"><label><input type="checkbox" name="useradmin" value="1"${isRoleUserAdmin ? ' checked' : ''}${isSelf ? ' disabled' : ''}/> User administrator ` +
      '(the users and groups, and their roles - not the administrators, nor who is one)</label></div>';
  }
  h += '<button type="submit" class="btn btn-primary">Save</button></form>';

  // the groups
  h += '<h4 style="margin-top: 1.5em">Groups</h4>';
  const groups = auth.store.groups();
  if (groups.length === 0) {
    h += '<p><i>There are no groups.</i> <a href="/auth/admin/groups">Make one</a></p>';
  } else {
    const inGroups = new Set(auth.store.groupsOf(u.id).map(g => g.id));
    h += `<form method="post" action="/auth/admin/users/${u.id}/groups">${csrfField(res)}` +
      groups.map(g => `<label style="margin-right: 1em"><input type="checkbox" name="group" value="${g.id}"${inGroups.has(g.id) ? ' checked' : ''}/> ` +
        `<a href="/auth/admin/groups/${g.id}">${escape(g.name)}</a>${g.enabled ? '' : ' (disabled)'}</label>`).join('') +
      '<br/><button type="submit" class="btn btn-primary" style="margin-top: 0.5em">Save groups</button></form>' +
      '<p class="text-muted"><small>A member of a group has the group\'s roles as well as their own.</small></p>';
  }

  // the modules' roles
  h += '<h4 style="margin-top: 1.5em">Roles</h4>';
  if (auth.roleDefs.size === 0) {
    h += '<p><i>No module that is running has roles.</i></p>';
  } else {
    // the account's own roles are what is set here; what its groups give is said beside them
    const held = new Set(p.ownRoles.map(r => roleKey(r.module, r.role, r.scope)));
    const also = new Map();
    for (const r of auth.store.groupRolesOf(u.id)) {
      const key = roleKey(r.module, r.role, r.scope);
      also.set(key, [...(also.get(key) || []), r.group_name]);
    }
    h += `<form method="post" action="/auth/admin/users/${u.id}/roles">${csrfField(res)}${rolesTable(auth, held, also)}` +
      '<button type="submit" class="btn btn-primary" style="margin-top: 0.5em">Save roles</button></form>';
    if (p.isAdmin) {
      h += '<p class="text-muted"><small>An administrator has every role anyway.</small></p>';
    }
  }

  h += '<h4 style="margin-top: 1.5em">Password and login</h4><p>';
  if (reset) {
    h += postButton(res, `/auth/admin/users/${u.id}/link`, u.email && auth.canEmail() ? 'Email a link to set the password' : 'Make a link to set the password') + ' ';
  }
  if (full) {
    if (u.password_hash) {
      h += postButton(res, `/auth/admin/users/${u.id}/password/remove`, 'Remove the password', 'btn-outline-danger', 'Remove this user\'s password?') + ' ';
    }
    for (const o of linkedProviders(u)) {
      h += postButton(res, `/auth/admin/users/${u.id}/${o.key}/unlink`, `Unlink ${o.label}`, 'btn-outline-danger', `Unlink ${o.label} from this account?`) + ' ';
    }
  }
  h += postButton(res, `/auth/admin/users/${u.id}/sessions`, 'End their sessions', 'btn-outline-secondary') + '</p>';

  if (full) {
    h += tokensSection(auth, res, auth.store.tokensForUser(u.id), `/auth/admin/users/${u.id}/tokens`);
    if (!isSelf) {
      h += '<h4 style="margin-top: 1.5em">Delete</h4><p>' +
        postButton(res, `/auth/admin/users/${u.id}/delete`, 'Delete the account', 'btn-danger', 'Delete this account, its roles and its tokens?') + '</p>';
    }
  }
  h += historySection(auth, auth.store.changesOfUser(u.id, HISTORY_SHOWN), 'user');
  render(auth, req, res, `User ${u.login}`, h, status);
}

async function updateUser(auth, req, res) {
  const u = targetUser(auth, req);
  if (!u) {
    return sendError(auth, req, res, 404, 'No such user');
  }
  const isSelf = u.id === req.user.id;
  const email = str(req.body.email).trim();
  const emailChanged = email.toLowerCase() !== String(u.email || '').toLowerCase();
  if (email && emailChanged && auth.store.userByEmail(email)) {
    return sendUser(auth, req, res, { text: `Another account has the email ${email}`, level: 'danger' }, 400);
  }
  if (emailChanged && !mayReset(auth, req.user, u)) {
    return sendUser(auth, req, res, { text: RESET_REFUSED, level: 'danger' }, 403);
  }
  if (emailChanged && emailProblem(auth, req.user, email)) {
    return sendUser(auth, req, res, { text: emailProblem(auth, req.user, email), level: 'danger' }, 403);
  }
  try {
    auth.store.updateUser(u.id, {
      name: str(req.body.name).trim().substring(0, 200),
      email: email || null,
      notes: str(req.body.notes).trim().substring(0, 1000)
    });
  } catch (e) {
    return sendUser(auth, req, res, { text: e.message, level: 'danger' }, 400);
  }
  if (emailChanged) {
    // (its password links and sessions end)
    afterEmailChange(auth, u, req.user.login);
    if (isSelf) {
      // this session goes on
      await logIn(auth, req, auth.store.userById(u.id));
    }
  }
  if (!isSelf) {
    const enabled = req.body.enabled === '1';
    if (enabled !== u.enabled) {
      auth.store.setEnabled(u.id, enabled);
      auth.log.info(`Auth: '${u.login}' ${enabled ? 'enabled' : 'disabled'} by ${req.user.login}`);
    }
  }
  // who is an administrator, or a user administrator, is the administrator's to say (the form a
  // user administrator posts has neither box: it must not read as both unticked)
  if (!isSelf && req.user.isAdmin) {
    const p = auth.principalFor(auth.store.userById(u.id), 'session');
    if (!p.adminFromConfig) {
      const wantAdmin = req.body.admin === '1';
      const isRoleAdmin = p.ownRoles.some(r => r.module === SERVER && r.role === ADMINISTRATOR);
      if (wantAdmin && !isRoleAdmin) {
        auth.store.grant(u.id, SERVER, ADMINISTRATOR, '', req.user.login);
        auth.log.info(`Auth: '${u.login}' made an administrator by ${req.user.login}`);
      } else if (!wantAdmin && isRoleAdmin) {
        auth.store.revoke(u.id, SERVER, ADMINISTRATOR, '', req.user.login);
        auth.log.info(`Auth: '${u.login}' is no longer an administrator (${req.user.login})`);
      }
    }
    const wantUserAdmin = req.body.useradmin === '1';
    const isRoleUserAdmin = p.ownRoles.some(r => r.module === SERVER && r.role === USER_ADMINISTRATOR);
    if (wantUserAdmin && !isRoleUserAdmin) {
      auth.store.grant(u.id, SERVER, USER_ADMINISTRATOR, '', req.user.login);
      auth.log.info(`Auth: '${u.login}' made a user administrator by ${req.user.login}`);
    } else if (!wantUserAdmin && isRoleUserAdmin) {
      auth.store.revoke(u.id, SERVER, USER_ADMINISTRATOR, '', req.user.login);
      auth.log.info(`Auth: '${u.login}' is no longer a user administrator (${req.user.login})`);
    }
  }
  flash(req, 'Saved');
  res.redirect(`/auth/admin/users/${u.id}`);
}

function updateRoles(auth, req, res) {
  const u = targetUser(auth, req);
  if (!u) {
    return sendError(auth, req, res, 404, 'No such user');
  }
  applyRoles(auth, req, (m, role, scope) => auth.store.grant(u.id, m, role, scope, req.user.login), (m, role, scope) => auth.store.revoke(u.id, m, role, scope, req.user.login));
  auth.log.info(`Auth: roles of '${u.login}' set by ${req.user.login}`);
  flash(req, 'Roles saved');
  res.redirect(`/auth/admin/users/${u.id}`);
}

function updateUserGroups(auth, req, res) {
  const u = targetUser(auth, req);
  if (!u) {
    return sendError(auth, req, res, 404, 'No such user');
  }
  const ids = [].concat(req.body.group || []).map(Number).filter(n => Number.isInteger(n) && n > 0);
  auth.store.setGroupsOf(u.id, ids, req.user.login);
  auth.log.info(`Auth: groups of '${u.login}' set by ${req.user.login}`);
  flash(req, 'Groups saved');
  res.redirect(`/auth/admin/users/${u.id}`);
}

// ---- groups ----

function targetGroup(auth, req) {
  return auth.store.groupById(userParam(req));
}

function sendGroups(auth, req, res, message, status = 200) {
  const groups = auth.store.groups();
  let h = '<p><a href="/auth/admin/users">Users</a></p>' + alert(message || takeFlash(req));
  h += '<p class="text-muted"><small>A member of a group has the group\'s roles as well as their own. A group\'s id never changes, whatever it is called.</small></p>';
  h += '<table class="grid"><thead><tr><th>Group</th><th>Id</th><th>Members</th><th>Roles</th></tr></thead><tbody>';
  for (const g of groups) {
    const roles = auth.store.groupRoles(g.id).map(r => describeRole(auth, r));
    h += `<tr${g.enabled ? '' : ' class="text-muted"'}><td><a href="/auth/admin/groups/${g.id}">${escape(g.name)}</a>${g.enabled ? '' : ' (disabled)'}</td>` +
      `<td>${g.id}</td><td><a href="/auth/admin/users?group=${g.id}">${g.members}</a></td>` +
      `<td>${roles.length ? roles.map(x => escape(x)).join('<br/>') : '<i>none</i>'}</td></tr>`;
  }
  if (groups.length === 0) {
    h += '<tr><td colspan="4"><i>no groups yet</i></td></tr>';
  }
  h += '</tbody></table>';
  h += '<h4 style="margin-top: 1.5em">New group</h4>' +
    `<form method="post" action="/auth/admin/groups" style="max-width: 480px">${csrfField(res)}` +
    field('name', 'Name', 'text', { required: true }) +
    '<button type="submit" class="btn btn-primary">Make the group</button></form>';
  render(auth, req, res, 'Groups', h, status);
}

function createGroup(auth, req, res) {
  let id;
  try {
    id = auth.store.createGroup(str(req.body.name), req.user.login);
  } catch (e) {
    return sendGroups(auth, req, res, { text: e.message, level: 'danger' }, 400);
  }
  auth.log.info(`Auth: group '${auth.store.groupById(id).name}' (${id}) made by ${req.user.login}`);
  flash(req, 'Group made. Give it roles and members');
  res.redirect(`/auth/admin/groups/${id}`);
}

function sendGroup(auth, req, res, message, status = 200) {
  const g = targetGroup(auth, req);
  if (!g) {
    return sendError(auth, req, res, 404, 'No such group');
  }
  let h = '<p><a href="/auth/admin/groups">&laquo; all groups</a></p>' + alert(message || takeFlash(req));
  h += `<p><b>Id:</b> ${g.id} &nbsp; <b>Made:</b> ${escape(day(g.created_at))}${g.created_by ? ` by ${escape(g.created_by)}` : ''}</p>`;
  h += `<form method="post" action="/auth/admin/groups/${g.id}" style="max-width: 560px">${csrfField(res)}` +
    field('name', 'Name', 'text', { value: g.name, required: true }) +
    `<div class="mb-3"><label><input type="checkbox" name="enabled" value="1"${g.enabled ? ' checked' : ''}/> Enabled (a disabled group keeps its members and roles, but gives its members nothing)</label></div>` +
    '<button type="submit" class="btn btn-primary">Save</button></form>';

  h += '<h4 style="margin-top: 1.5em">Roles</h4>';
  if (auth.roleDefs.size === 0) {
    h += '<p><i>No module that is running has roles.</i></p>';
  } else {
    const held = new Set(auth.store.groupRoles(g.id).map(r => roleKey(r.module, r.role, r.scope)));
    h += `<form method="post" action="/auth/admin/groups/${g.id}/roles">${csrfField(res)}${rolesTable(auth, held)}` +
      '<button type="submit" class="btn btn-primary" style="margin-top: 0.5em">Save roles</button></form>' +
      '<p class="text-muted"><small>Every member has these roles. Administrator and user administrator are given to accounts, not groups.</small></p>';
  }

  h += `<h4 style="margin-top: 1.5em">Members (${g.members})</h4>`;
  const members = auth.store.groupMembers(g.id, MEMBERS_SHOWN);
  h += '<table class="grid"><thead><tr><th>Login</th><th>Name</th><th>Email</th><th></th></tr></thead><tbody>';
  for (const m of members) {
    h += `<tr${m.enabled ? '' : ' class="text-muted"'}><td>${escape(m.login)}${m.enabled ? '' : ' (disabled)'}</td><td>${escape(m.name)}</td><td>${escape(m.email || '')}</td>` +
      `<td>${postButton(res, `/auth/admin/groups/${g.id}/members/${m.id}/remove`, 'Remove', 'btn-outline-danger')}</td></tr>`;
  }
  if (members.length === 0) {
    h += '<tr><td colspan="4"><i>no members</i></td></tr>';
  }
  h += '</tbody></table>';
  if (g.members > members.length) {
    h += `<p>The first ${members.length}. <a href="/auth/admin/users?group=${g.id}">All ${g.members} members</a></p>`;
  }
  h += `<form method="post" action="/auth/admin/groups/${g.id}/members" class="row g-2" style="max-width: 560px; margin-top: 0.5em">${csrfField(res)}` +
    '<div class="col"><input type="text" class="form-control" name="login" placeholder="Login or email of the user to add" required maxlength="320"/></div>' +
    '<div class="col-auto"><button type="submit" class="btn btn-primary">Add member</button></div></form>' +
    '<p class="text-muted"><small>A user\'s groups can also be set on <a href="/auth/admin/users">the user\'s page</a>.</small></p>';
  h += historySection(auth, auth.store.changesOfGroup(g.id, HISTORY_SHOWN), 'group');
  render(auth, req, res, `Group ${g.name}`, h, status);
}

function updateGroup(auth, req, res) {
  const g = targetGroup(auth, req);
  if (!g) {
    return sendError(auth, req, res, 404, 'No such group');
  }
  const name = str(req.body.name).trim();
  if (name !== g.name) {
    try {
      auth.store.renameGroup(g.id, name, req.user.login);
    } catch (e) {
      return sendGroup(auth, req, res, { text: e.message, level: 'danger' }, 400);
    }
    auth.log.info(`Auth: group '${g.name}' (${g.id}) renamed '${name}' by ${req.user.login}`);
  }
  const enabled = req.body.enabled === '1';
  if (enabled !== g.enabled) {
    auth.store.setGroupEnabled(g.id, enabled, req.user.login);
    auth.log.info(`Auth: group '${name}' (${g.id}) ${enabled ? 'enabled' : 'disabled'} by ${req.user.login}`);
  }
  flash(req, 'Saved');
  res.redirect(`/auth/admin/groups/${g.id}`);
}

function updateGroupRoles(auth, req, res) {
  const g = targetGroup(auth, req);
  if (!g) {
    return sendError(auth, req, res, 404, 'No such group');
  }
  applyRoles(auth, req, (m, role, scope) => auth.store.grantGroup(g.id, m, role, scope, req.user.login), (m, role, scope) => auth.store.revokeGroup(g.id, m, role, scope, req.user.login));
  auth.log.info(`Auth: roles of the group '${g.name}' (${g.id}) set by ${req.user.login}`);
  flash(req, 'Roles saved');
  res.redirect(`/auth/admin/groups/${g.id}`);
}

function addGroupMember(auth, req, res) {
  const g = targetGroup(auth, req);
  if (!g) {
    return sendError(auth, req, res, 404, 'No such group');
  }
  const name = str(req.body.login).trim();
  const u = name ? auth.store.userByLoginOrEmail(name) : null;
  if (!u) {
    return sendGroup(auth, req, res, { text: `There is no user '${shown(name)}'`, level: 'danger' }, 400);
  }
  if (!mayManage(auth, req.user, u)) {
    return sendGroup(auth, req, res, { text: 'Only an administrator can change an administrator\'s groups', level: 'danger' }, 403);
  }
  if (auth.store.addMember(g.id, u.id, req.user.login)) {
    auth.log.info(`Auth: '${u.login}' added to the group '${g.name}' (${g.id}) by ${req.user.login}`);
    flash(req, `${u.login} added`);
  } else {
    flash(req, `${u.login} is already a member`, 'info');
  }
  res.redirect(`/auth/admin/groups/${g.id}`);
}

function removeGroupMember(auth, req, res) {
  const g = targetGroup(auth, req);
  if (!g) {
    return sendError(auth, req, res, 404, 'No such group');
  }
  const uid = Number(req.params.uid);
  const member = Number.isInteger(uid) ? auth.store.userById(uid) : null;
  if (member && !mayManage(auth, req.user, member)) {
    return sendGroup(auth, req, res, { text: 'Only an administrator can change an administrator\'s groups', level: 'danger' }, 403);
  }
  if (member && auth.store.removeMember(g.id, uid, req.user.login)) {
    auth.log.info(`Auth: user ${uid} removed from the group '${g.name}' (${g.id}) by ${req.user.login}`);
    flash(req, 'Member removed');
  }
  res.redirect(`/auth/admin/groups/${g.id}`);
}

async function adminLink(auth, req, res) {
  const u = targetUser(auth, req);
  if (!u) {
    return sendError(auth, req, res, 404, 'No such user');
  }
  if (!mayReset(auth, req.user, u)) {
    return sendUser(auth, req, res, { text: RESET_REFUSED, level: 'danger' }, 403);
  }
  await sendOrShowLink(auth, req, u, u.password_hash ? 'reset' : 'new');
  auth.log.info(`Auth: password link for '${u.login}' made by ${req.user.login}`);
  res.redirect(`/auth/admin/users/${u.id}`);
}

module.exports = { sendLoginNeeded, sendWhyLogin, buildRouter, sendError, render, describeRole };
