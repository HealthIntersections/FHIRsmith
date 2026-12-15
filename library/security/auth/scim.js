// library/security/auth/scim.js
// The users, the groups and their roles as a SCIM 2.0 API (RFC 7643, 7644), at /scim when
// auth.scim is on - for a front end or an application that manages them, in place of the pages
// under /auth/admin. It does what those pages do, by the same rules (rules.js), and no more:
//
//  - It is called with the API token of an administrator or a user administrator. Not with a
//    login session: a browser sends that by itself, and these routes take no CSRF token.
//  - It has no say in how anyone logs in: userName is the login, and is read only; there are no
//    passwords. It manages the accounts that exist - it doesn't make them, nor delete them.
//  - Users: displayName, active (enabled), the email (for a user administrator, only of an
//    account that isn't in use yet: rules.mayReset), and their roles.
//  - Groups: made, renamed, enabled and disabled (not deleted: an id is never used again),
//    their members, and their roles.
//  - Roles are in an extension (EXT), the same for a user and a group: `roles`, a list of
//    {module, role, scope}. A user also has `groupRoles` (what their groups give them, read
//    only), and `administrator` and `userAdministrator`, which only an administrator changes.
//
// What of the protocol there is: GET (one, and a list a page at a time, with a filter of one
// comparison), PUT, PATCH, POST /Groups, and the discovery endpoints. No bulk, no sorting, no
// ETags, no /Me, no .search. A list of groups leaves out their members; one group has them.
// In a PUT, what is left out is left as it is (roles above all: a client that doesn't know the
// extension must not clear them).

const express = require('express');
const rateLimit = require('express-rate-limit');
const { AuthStore, nameProblem, EMAIL_RE } = require('./store');
const { SERVER, ADMINISTRATOR, USER_ADMINISTRATOR } = require('./auth');
const rules = require('./rules');

const USER = 'urn:ietf:params:scim:schemas:core:2.0:User';
const GROUP = 'urn:ietf:params:scim:schemas:core:2.0:Group';
const EXT = 'urn:fhirsmith:params:scim:schemas:extension:2.0:Roles';
const LIST = 'urn:ietf:params:scim:api:messages:2.0:ListResponse';
const PATCH_OP = 'urn:ietf:params:scim:api:messages:2.0:PatchOp';
const ERROR = 'urn:ietf:params:scim:api:messages:2.0:Error';
const CONTENT_TYPE = 'application/scim+json';
const DEFAULT_COUNT = 50;
const MAX_COUNT = 200;
const MAX_OPERATIONS = 100;
// the members of one group, in its resource (SCIM has no way to page them)
const MAX_MEMBERS = 100000;

class ScimError extends Error {
  /**
   * @param {number} status
   * @param {string} detail
   * @param {string} [scimType] RFC 7644 3.12: invalidFilter, invalidPath, invalidValue, invalidSyntax, mutability, uniqueness, noTarget
   */
  constructor(status, detail, scimType) {
    super(detail);
    this.status = status;
    this.scimType = scimType || null;
  }
}

const bad = (detail, scimType = 'invalidValue') => new ScimError(400, detail, scimType);
const forbidden = detail => new ScimError(403, detail);

function sendError(res, status, detail, scimType) {
  if (status === 401) {
    res.setHeader('WWW-Authenticate', 'Bearer');
  }
  res.status(status).type(CONTENT_TYPE).send(JSON.stringify({ schemas: [ERROR], status: String(status), ...(scimType ? { scimType } : {}), detail }));
}

function send(res, status, body) {
  res.status(status).type(CONTENT_TYPE).send(JSON.stringify(body));
}

// ---- filters and paths ----

/** Reads `attr op "value"` comparisons joined by `and`, as a filter or inside the [] of a path */
class Scanner {
  constructor(text) {
    this.text = text;
    this.pos = 0;
  }

  skipSpaces() {
    while (this.pos < this.text.length && this.text[this.pos] === ' ') {
      this.pos++;
    }
  }

  atEnd() {
    this.skipSpaces();
    return this.pos >= this.text.length;
  }

  /** The characters up to the next space (or the end) */
  word() {
    this.skipSpaces();
    const start = this.pos;
    while (this.pos < this.text.length && this.text[this.pos] !== ' ') {
      this.pos++;
    }
    return this.text.substring(start, this.pos);
  }

  /** A JSON string, number, true or false */
  value() {
    this.skipSpaces();
    const start = this.pos;
    if (this.text[this.pos] === '"') {
      this.pos++;
      while (this.pos < this.text.length && this.text[this.pos] !== '"') {
        this.pos += this.text[this.pos] === '\\' ? 2 : 1;
      }
      this.pos++;
    } else {
      this.word();
    }
    try {
      const v = JSON.parse(this.text.substring(start, this.pos));
      if (v === null || typeof v === 'object') {
        throw new Error('not a value');
      }
      return v;
    } catch {
      throw bad(`'${this.text}' isn't a filter this server understands: a value is a string in double quotes, a number, true or false`, 'invalidFilter');
    }
  }

  /** attr op value [and attr op value]... -> [{attr (lower case), op, value}] */
  comparisons() {
    const out = [];
    for (;;) {
      const attr = this.word().toLowerCase();
      const op = this.word().toLowerCase();
      if (!attr || !op) {
        throw bad(`'${this.text}' isn't a filter this server understands`, 'invalidFilter');
      }
      out.push({ attr, op, value: this.value() });
      if (this.atEnd()) {
        return out;
      }
      if (this.word().toLowerCase() !== 'and') {
        throw bad(`'${this.text}' isn't a filter this server understands: comparisons are joined by 'and' only`, 'invalidFilter');
      }
    }
  }
}

/** The filter of a list: one comparison, {attr, op, value}, or null for none */
function parseFilter(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return null;
  }
  if (text.length > 500) {
    throw bad('The filter is too long', 'invalidFilter');
  }
  const list = new Scanner(text.trim()).comparisons();
  if (list.length !== 1) {
    throw bad('This server filters by one comparison at a time', 'invalidFilter');
  }
  return list[0];
}

/**
 * The path of a PATCH operation: `attr`, `attr.sub`, `attr[filter]`, `attr[filter].sub`, each
 * with or without the extension's URN in front
 * @returns {{attr: string, filter: Array|null, sub: string|null}} attr in lower case, 'ext.{name}' for the extension's
 */
function parsePath(path) {
  if (typeof path !== 'string' || !path.trim() || path.length > 1000) {
    throw bad('An operation\'s path is text', 'invalidPath');
  }
  let rest = path.trim();
  let ext = false;
  for (const [urn, isExt] of [[EXT, true], [USER, false], [GROUP, false]]) {
    if (rest.toLowerCase().startsWith(urn.toLowerCase() + ':')) {
      rest = rest.substring(urn.length + 1);
      ext = isExt;
      break;
    }
  }
  let filter = null;
  let sub = null;
  const open = rest.indexOf('[');
  if (open >= 0) {
    const close = rest.lastIndexOf(']');
    if (close < open) {
      throw bad(`'${path}' isn't a path this server understands`, 'invalidPath');
    }
    filter = new Scanner(rest.substring(open + 1, close)).comparisons();
    const after = rest.substring(close + 1);
    if (after) {
      if (!after.startsWith('.') || after.length < 2) {
        throw bad(`'${path}' isn't a path this server understands`, 'invalidPath');
      }
      sub = after.substring(1).toLowerCase();
    }
    rest = rest.substring(0, open);
  } else if (rest.includes('.')) {
    sub = rest.substring(rest.indexOf('.') + 1).toLowerCase();
    rest = rest.substring(0, rest.indexOf('.'));
  }
  if (!rest || rest.includes(' ')) {
    throw bad(`'${path}' isn't a path this server understands`, 'invalidPath');
  }
  return { attr: (ext ? 'ext.' : '') + rest.toLowerCase(), filter, sub };
}

/** A whole number from a query parameter, or the default */
function intParam(value, dflt, min, max) {
  if (value === undefined) {
    return dflt;
  }
  const n = Number(value);
  if (typeof value !== 'string' || !Number.isInteger(n)) {
    throw bad('startIndex and count are whole numbers');
  }
  return Math.min(max, Math.max(min, n));
}

/** A user's or a group's id from the URL or a member's value: a positive whole number, or 0 */
function idOf(value) {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string' || text.length === 0 || text.length > 15) {
    return 0;
  }
  for (const ch of text) {
    if (ch < '0' || ch > '9') {
      return 0;
    }
  }
  return Number(text);
}

// ---- resources ----

function baseOf(auth, req) {
  return auth.publicUrl(req) + req.baseUrl;
}

const plainRole = r => ({ module: r.module, role: r.role, scope: r.scope });

function userResource(auth, base, u) {
  const p = auth.principalFor(u, 'session');
  return {
    schemas: [USER, EXT],
    id: String(u.id),
    userName: u.login,
    displayName: u.name || '',
    active: u.enabled,
    ...(u.email ? { emails: [{ value: u.email, primary: true }] } : {}),
    groups: auth.store.groupsOf(u.id).map(g => ({ value: String(g.id), display: g.name, $ref: `${base}/Groups/${g.id}`, type: 'direct' })),
    [EXT]: {
      administrator: p.isAdmin,
      userAdministrator: p.ownRoles.some(r => r.module === SERVER && r.role === USER_ADMINISTRATOR),
      roles: p.ownRoles.filter(r => r.module !== SERVER).map(plainRole),
      groupRoles: auth.store.groupRolesOf(u.id).map(r => ({ ...plainRole(r), group: { value: String(r.group_id), display: r.group_name } }))
    },
    meta: { resourceType: 'User', created: u.created_at, location: `${base}/Users/${u.id}` }
  };
}

function groupResource(auth, base, g, withMembers) {
  return {
    schemas: [GROUP, EXT],
    id: String(g.id),
    displayName: g.name,
    ...(withMembers ? {
      members: auth.store.groupMembers(g.id, MAX_MEMBERS).map(m => ({ value: String(m.id), display: m.login, $ref: `${base}/Users/${m.id}`, type: 'User' }))
    } : {}),
    [EXT]: { enabled: g.enabled, roles: auth.store.groupRoles(g.id).map(plainRole) },
    meta: { resourceType: 'Group', created: g.created_at, location: `${base}/Groups/${g.id}` }
  };
}

// ---- changes ----
//
// Each takes what the client sent, checks it, and makes the change if it is one. They throw a
// ScimError; a PUT or PATCH runs them inside one transaction, so a request that fails changes
// nothing.

/** The roles a client sent: [{module, role, scope}] with scope '' when left out */
function rolesOf(value) {
  const list = Array.isArray(value) ? value : [value];
  return list.map(r => {
    if (!r || typeof r !== 'object' || typeof r.module !== 'string' || typeof r.role !== 'string' ||
      !(r.scope === undefined || r.scope === null || typeof r.scope === 'string')) {
      throw bad('A role is {"module": "...", "role": "...", "scope": "..."} (scope may be left out: every scope)');
    }
    return { module: r.module, role: r.role, scope: r.scope || '' };
  });
}

const roleKey = r => `${r.module}\u0000${r.role}\u0000${r.scope}`;

/**
 * Change the roles of a user or a group
 * @param {{kind: 'user'|'group', id: number}} subject
 * @param {'add'|'remove'|'replace'} mode
 * @param {Array<{module, role, scope}>} list
 */
function changeRoles(auth, actor, subject, mode, list) {
  const store = auth.store;
  const isUser = subject.kind === 'user';
  // (the server's own roles are not roles here: administrator, userAdministrator)
  const held = (isUser ? store.rolesOf(subject.id) : store.groupRoles(subject.id)).filter(r => r.module !== SERVER).map(plainRole);
  const heldKeys = new Set(held.map(roleKey));
  const grant = r => (isUser ? store.grant(subject.id, r.module, r.role, r.scope, actor.login) : store.grantGroup(subject.id, r.module, r.role, r.scope, actor.login));
  const revoke = r => (isUser ? store.revoke(subject.id, r.module, r.role, r.scope, actor.login) : store.revokeGroup(subject.id, r.module, r.role, r.scope, actor.login));
  if (mode === 'remove') {
    list.filter(r => heldKeys.has(roleKey(r))).forEach(revoke);
    return;
  }
  const wanted = new Set(list.map(roleKey));
  for (const r of list) {
    // a role it has already is left as it is, whatever it is (one of a module that isn't running)
    if (!heldKeys.has(roleKey(r))) {
      const problem = rules.roleProblem(auth, r.module, r.role, r.scope);
      if (problem) {
        throw bad(problem);
      }
      grant(r);
      heldKeys.add(roleKey(r));
    }
  }
  if (mode === 'replace') {
    held.filter(r => !wanted.has(roleKey(r))).forEach(revoke);
  }
}

/** The roles that match the comparisons in the [] of a path (module, role and scope, by eq) */
function matchingRoles(held, filter) {
  for (const c of filter) {
    if (!['module', 'role', 'scope'].includes(c.attr) || c.op !== 'eq' || typeof c.value !== 'string') {
      throw bad('Roles are picked by module, role and scope, each with eq', 'invalidFilter');
    }
  }
  return held.filter(r => filter.every(c => r[c.attr] === c.value));
}

/** One operation on the roles of a user or a group */
function patchRoles(auth, actor, subject, op, path, value) {
  if (path.sub) {
    throw bad('A role is changed whole: add it, or remove it', 'invalidPath');
  }
  if (op === 'remove') {
    const held = (subject.kind === 'user' ? auth.store.rolesOf(subject.id) : auth.store.groupRoles(subject.id)).filter(r => r.module !== SERVER).map(plainRole);
    const which = path.filter ? matchingRoles(held, path.filter) : value !== undefined && value !== null ? rolesOf(value) : held;
    return changeRoles(auth, actor, subject, 'remove', which);
  }
  if (path.filter) {
    throw bad('A role is changed whole: add it, or remove it', 'invalidPath');
  }
  changeRoles(auth, actor, subject, op, rolesOf(value));
}

function booleanOf(value, what) {
  if (typeof value !== 'boolean') {
    throw bad(`${what} is true or false`);
  }
  return value;
}

/** The one email address of what a client sent as `emails`, or null for none */
function emailOf(value) {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'string') {
    return value.trim() || null;
  }
  const list = (Array.isArray(value) ? value : [value]).filter(e => e !== null);
  if (list.some(e => typeof e !== 'object' || typeof e.value !== 'string')) {
    throw bad('An email is {"value": "..."}');
  }
  if (list.length > 1) {
    throw bad('An account has one email address');
  }
  return list.length ? (list[0].value.trim() || null) : null;
}

function setDisplayName(auth, actor, u, value) {
  if (typeof value !== 'string' || value.length > 200) {
    throw bad('displayName is text, of at most 200 characters');
  }
  const name = value.trim();
  if (nameProblem(name)) {
    throw bad(nameProblem(name));
  }
  if (name !== u.name) {
    auth.store.updateUser(u.id, { name });
    auth.log.info(`Auth: SCIM: name of '${u.login}' set by ${actor.login}`);
  }
}

function setActive(auth, actor, u, value) {
  const enabled = booleanOf(value, 'active');
  if (enabled === u.enabled) {
    return;
  }
  if (u.id === actor.id) {
    throw bad('You can\'t disable your own account', 'mutability');
  }
  auth.store.setEnabled(u.id, enabled);
  auth.log.info(`Auth: SCIM: '${u.login}' ${enabled ? 'enabled' : 'disabled'} by ${actor.login}`);
}

function setEmail(auth, actor, u, email) {
  if (String(email || '').toLowerCase() === String(u.email || '').toLowerCase()) {
    return;
  }
  if (email && !EMAIL_RE.test(email)) {
    throw bad('That is not an email address');
  }
  if (!rules.mayReset(auth, actor, u)) {
    throw forbidden(rules.RESET_REFUSED);
  }
  if (rules.emailProblem(auth, actor, email)) {
    throw forbidden(rules.emailProblem(auth, actor, email));
  }
  if (email && auth.store.userByEmail(email)) {
    throw new ScimError(409, 'Another account has that email address', 'uniqueness');
  }
  auth.store.updateUser(u.id, { email: email || null });
  rules.afterEmailChange(auth, u, actor.login);
}

/** administrator, userAdministrator: the administrator's to say, and not of their own account */
function setServerRole(auth, actor, u, role, value) {
  const want = booleanOf(value, role === ADMINISTRATOR ? 'administrator' : 'userAdministrator');
  const p = auth.principalFor(u, 'session');
  const has = role === ADMINISTRATOR ? p.isAdmin : p.ownRoles.some(r => r.module === SERVER && r.role === role);
  if (want === has) {
    return;
  }
  if (!actor.isAdmin) {
    throw forbidden('Only an administrator says who is an administrator or a user administrator');
  }
  if (u.id === actor.id) {
    throw bad('You can\'t change this for your own account', 'mutability');
  }
  if (role === ADMINISTRATOR && p.adminFromConfig) {
    throw bad('This account is an administrator by the configuration (auth.administrators)', 'mutability');
  }
  if (want) {
    auth.store.grant(u.id, SERVER, role, '', actor.login);
  } else {
    auth.store.revoke(u.id, SERVER, role, '', actor.login);
  }
  auth.log.info(`Auth: SCIM: '${u.login}' ${want ? 'made' : 'is no longer'} ${role === ADMINISTRATOR ? 'an administrator' : 'a user administrator'} (${actor.login})`);
}

function setGroupName(auth, actor, g, value) {
  if (typeof value !== 'string') {
    throw bad('displayName is text');
  }
  const name = value.trim();
  if (name === g.name) {
    return;
  }
  if (AuthStore.groupNameProblem(name)) {
    throw bad(AuthStore.groupNameProblem(name));
  }
  const other = auth.store.groupByName(name);
  if (other && other.id !== g.id) {
    throw new ScimError(409, `There is already a group '${name}'`, 'uniqueness');
  }
  auth.store.renameGroup(g.id, name, actor.login);
  auth.log.info(`Auth: SCIM: group '${g.name}' (${g.id}) renamed '${name}' by ${actor.login}`);
}

function setGroupEnabled(auth, actor, g, value) {
  const enabled = booleanOf(value, 'enabled');
  if (enabled !== g.enabled) {
    auth.store.setGroupEnabled(g.id, enabled, actor.login);
    auth.log.info(`Auth: SCIM: group '${g.name}' (${g.id}) ${enabled ? 'enabled' : 'disabled'} by ${actor.login}`);
  }
}

/** The user ids of what a client sent as `members` */
function memberIds(value) {
  const list = Array.isArray(value) ? value : [value];
  return [...new Set(list.map(m => {
    const id = m && typeof m === 'object' ? idOf(m.value) : 0;
    if (!id) {
      throw bad('A member is {"value": "{the user\'s id}"}');
    }
    return id;
  }))];
}

/**
 * Change who is in a group. A user administrator doesn't put an administrator in or out
 * @param {'add'|'remove'|'replace'} mode
 */
function changeMembers(auth, actor, g, mode, ids) {
  const store = auth.store;
  const now = new Set(store.groupMembers(g.id, MAX_MEMBERS).map(m => m.id));
  const want = new Set(ids);
  const change = (id, add) => {
    const u = store.userById(id);
    if (!u) {
      if (add) {
        throw bad(`There is no user ${id}`);
      }
      return;
    }
    if (!rules.mayManage(auth, actor, u)) {
      throw forbidden('Only an administrator can change an administrator\'s groups');
    }
    if (add) {
      store.addMember(g.id, id, actor.login);
    } else {
      store.removeMember(g.id, id, actor.login);
    }
  };
  if (mode !== 'remove') {
    [...want].filter(id => !now.has(id)).forEach(id => change(id, true));
  }
  if (mode === 'remove') {
    [...want].filter(id => now.has(id)).forEach(id => change(id, false));
  } else if (mode === 'replace') {
    [...now].filter(id => !want.has(id)).forEach(id => change(id, false));
  }
  auth.log.info(`Auth: SCIM: members of the group '${g.name}' (${g.id}) changed by ${actor.login}`);
}

const READ_ONLY = 'is read only';

/** One PATCH operation on a user. `u` is the account as it is now */
function patchUser(auth, actor, u, op, path, value) {
  const set = op !== 'remove';
  switch (path.attr) {
    case 'displayname':
      return setDisplayName(auth, actor, u, set ? value : '');
    case 'active':
      if (!set) {
        throw bad('active can\'t be removed: set it', 'mutability');
      }
      return setActive(auth, actor, u, value);
    case 'emails':
      // (emails[type eq "work"].value: there is one address, whatever is asked for)
      return setEmail(auth, actor, u, set ? emailOf(value) : null);
    case 'ext.roles':
      return patchRoles(auth, actor, { kind: 'user', id: u.id }, op, path, value);
    case 'ext.administrator':
      return setServerRole(auth, actor, u, ADMINISTRATOR, set ? value : false);
    case 'ext.useradministrator':
      return setServerRole(auth, actor, u, USER_ADMINISTRATOR, set ? value : false);
    case 'username':
    case 'id':
    case 'groups':
    case 'meta':
    case 'ext.grouproles':
      throw bad(`${path.attr.replace('ext.', '')} ${READ_ONLY}${path.attr === 'groups' ? ': change the group\'s members' : ''}`, 'mutability');
    default:
      throw bad(`A user has no '${path.attr}' that this server keeps`, 'invalidPath');
  }
}

function patchGroup(auth, actor, g, op, path, value) {
  const set = op !== 'remove';
  switch (path.attr) {
    case 'displayname':
      if (!set) {
        throw bad('A group needs a name', 'mutability');
      }
      return setGroupName(auth, actor, g, value);
    case 'members': {
      if (op === 'remove') {
        let ids;
        if (path.filter) {
          if (path.filter.length !== 1 || path.filter[0].attr !== 'value' || path.filter[0].op !== 'eq') {
            throw bad('Members are picked by value eq "{the user\'s id}"', 'invalidFilter');
          }
          ids = [idOf(path.filter[0].value)].filter(Boolean);
        } else {
          ids = value !== undefined && value !== null ? memberIds(value) : auth.store.groupMembers(g.id, MAX_MEMBERS).map(m => m.id);
        }
        return changeMembers(auth, actor, g, 'remove', ids);
      }
      if (path.filter || path.sub) {
        throw bad('A member is added or removed whole', 'invalidPath');
      }
      return changeMembers(auth, actor, g, op, memberIds(value));
    }
    case 'ext.enabled':
      if (!set) {
        throw bad('enabled can\'t be removed: set it', 'mutability');
      }
      return setGroupEnabled(auth, actor, g, value);
    case 'ext.roles':
      return patchRoles(auth, actor, { kind: 'group', id: g.id }, op, path, value);
    case 'id':
    case 'meta':
      throw bad(`${path.attr} ${READ_ONLY}`, 'mutability');
    default:
      throw bad(`A group has no '${path.attr}' that this server keeps`, 'invalidPath');
  }
}

/**
 * The operations of a PATCH: [{op, path, value}], with an operation that has no path (its value
 * is an object of attributes) made into one for each attribute
 */
function operationsOf(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.schemas) || !body.schemas.includes(PATCH_OP) || !Array.isArray(body.Operations)) {
    throw bad(`A PATCH is {"schemas": ["${PATCH_OP}"], "Operations": [...]}`, 'invalidSyntax');
  }
  if (body.Operations.length > MAX_OPERATIONS) {
    throw new ScimError(413, `At most ${MAX_OPERATIONS} operations in a PATCH`);
  }
  const out = [];
  for (const o of body.Operations) {
    const op = o && typeof o.op === 'string' ? o.op.toLowerCase() : '';
    if (!['add', 'remove', 'replace'].includes(op)) {
      throw bad('An operation\'s op is add, remove or replace', 'invalidSyntax');
    }
    if (o.path !== undefined && o.path !== null) {
      out.push({ op, path: parsePath(o.path), value: o.value });
      continue;
    }
    if (op === 'remove' || !o.value || typeof o.value !== 'object' || Array.isArray(o.value)) {
      throw bad('An operation with no path has a value that is an object of attributes; remove needs a path', 'noTarget');
    }
    for (const [key, v] of Object.entries(o.value)) {
      if (key.toLowerCase() === EXT.toLowerCase()) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) {
          throw bad('The roles extension is an object');
        }
        for (const [k, x] of Object.entries(v)) {
          out.push({ op, path: { attr: 'ext.' + k.toLowerCase(), filter: null, sub: null }, value: x });
        }
      } else if (key !== 'schemas') {
        out.push({ op, path: parsePath(key), value: v });
      }
    }
  }
  return out;
}

/**
 * What a PUT (or POST) of a resource sets, as operations: what is there is set, what is left
 * out is left as it is
 * @param {Object<string, number>} known - the attributes (lower case; 'ext.{name}' for the extension's) that can be set
 */
function replaceOperations(body, known) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw bad('The body is a JSON object', 'invalidSyntax');
  }
  const out = [];
  const add = (attr, value) => out.push({ op: 'replace', path: { attr, filter: null, sub: null }, value });
  for (const [key, v] of Object.entries(body)) {
    const k = key.toLowerCase();
    if (k === EXT.toLowerCase()) {
      if (!v || typeof v !== 'object' || Array.isArray(v)) {
        throw bad('The roles extension is an object');
      }
      for (const [name, x] of Object.entries(v)) {
        if (Object.hasOwn(known, 'ext.' + name.toLowerCase())) {
          add('ext.' + name.toLowerCase(), x);
        }
      }
    } else if (Object.hasOwn(known, k)) {
      add(k, v);
    }
  }
  return out;
}

// ---- discovery ----

function attribute(name, type, { mutability = 'readWrite', multiValued = false, required = false, description = '', subAttributes = null, uniqueness = 'none', caseExact = false } = {}) {
  return {
    name, type, multiValued, description, required, mutability, returned: 'default',
    ...(type === 'string' ? { caseExact, uniqueness } : {}),
    ...(subAttributes ? { subAttributes } : {})
  };
}

const ROLE_ATTRIBUTES = [
  attribute('module', 'string', { required: true, caseExact: true, description: 'The module whose role it is' }),
  attribute('role', 'string', { required: true, caseExact: true, description: 'The role' }),
  attribute('scope', 'string', { caseExact: true, description: 'What the role is for (a project, a website...); empty: every one' })
];

function schemas(base) {
  const meta = (id, name) => ({ resourceType: 'Schema', location: `${base}/Schemas/${id}` , name });
  return [{
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:Schema'], id: USER, name: 'User', description: 'An account on this server',
    attributes: [
      attribute('userName', 'string', { mutability: 'readOnly', required: true, uniqueness: 'server', description: 'The login. It can\'t be changed here' }),
      attribute('displayName', 'string', { description: 'The name shown for the account' }),
      attribute('active', 'boolean', { description: 'Enabled: a disabled account can\'t log in, and its API tokens don\'t work' }),
      attribute('emails', 'complex', { multiValued: true, description: 'The one email address of the account. A user administrator sets it only for an account that is not in use yet',
        subAttributes: [attribute('value', 'string'), attribute('primary', 'boolean', { mutability: 'readOnly' })] }),
      attribute('groups', 'complex', { multiValued: true, mutability: 'readOnly', description: 'The groups the account is in: change them at the group',
        subAttributes: [attribute('value', 'string', { mutability: 'readOnly' }), attribute('$ref', 'reference', { mutability: 'readOnly' }),
          attribute('display', 'string', { mutability: 'readOnly' }), attribute('type', 'string', { mutability: 'readOnly' })] })
    ],
    meta: meta(USER)
  }, {
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:Schema'], id: GROUP, name: 'Group', description: 'A group of users: its members have its roles as well as their own',
    attributes: [
      attribute('displayName', 'string', { required: true, uniqueness: 'server', description: 'The group\'s name' }),
      attribute('members', 'complex', { multiValued: true, description: 'The users in the group. Left out of a list of groups',
        subAttributes: [attribute('value', 'string', { mutability: 'immutable' }), attribute('$ref', 'reference', { mutability: 'immutable' }),
          attribute('display', 'string', { mutability: 'readOnly' }), attribute('type', 'string', { mutability: 'immutable' })] })
    ],
    meta: meta(GROUP)
  }, {
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:Schema'], id: EXT, name: 'Roles', description: 'The roles of a user or a group on this server',
    attributes: [
      attribute('roles', 'complex', { multiValued: true, description: 'The roles given to the user or the group itself', subAttributes: ROLE_ATTRIBUTES }),
      attribute('groupRoles', 'complex', { multiValued: true, mutability: 'readOnly', description: 'User only: the roles the user\'s enabled groups give them',
        subAttributes: [...ROLE_ATTRIBUTES.map(a => ({ ...a, mutability: 'readOnly' })), attribute('group', 'complex', { mutability: 'readOnly',
          subAttributes: [attribute('value', 'string', { mutability: 'readOnly' }), attribute('display', 'string', { mutability: 'readOnly' })] })] }),
      attribute('administrator', 'boolean', { description: 'User only: a server administrator. Only an administrator changes it' }),
      attribute('userAdministrator', 'boolean', { description: 'User only: manages users and groups. Only an administrator changes it' }),
      attribute('enabled', 'boolean', { description: 'Group only: a disabled group gives its members nothing' })
    ],
    meta: meta(EXT)
  }];
}

function resourceTypes(base) {
  const type = (name, endpoint, schema) => ({
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:ResourceType'], id: name, name, endpoint, schema,
    schemaExtensions: [{ schema: EXT, required: false }],
    meta: { resourceType: 'ResourceType', location: `${base}/ResourceTypes/${name}` }
  });
  return [type('User', '/Users', USER), type('Group', '/Groups', GROUP)];
}

function serviceProviderConfig(base) {
  return {
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:ServiceProviderConfig'],
    documentationUri: 'https://github.com/HealthIntersections/FHIRsmith/blob/main/library/security/auth/README.md',
    patch: { supported: true },
    bulk: { supported: false, maxOperations: 0, maxPayloadSize: 0 },
    filter: { supported: true, maxResults: MAX_COUNT },
    changePassword: { supported: false },
    sort: { supported: false },
    etag: { supported: false },
    authenticationSchemes: [{ type: 'oauthbearertoken', name: 'API token', primary: true,
      description: 'An API token of an administrator or a user administrator of this server, as Authorization: Bearer {token}' }],
    meta: { resourceType: 'ServiceProviderConfig', location: `${base}/ServiceProviderConfig` }
  };
}

function listResponse(resources, total, startIndex) {
  return { schemas: [LIST], totalResults: total, startIndex, itemsPerPage: resources.length, Resources: resources };
}

// ---- the router ----

const USER_FILTERS = { username: 'login', displayname: 'name', emails: 'email', 'emails.value': 'email' };
const USER_PUT = { displayname: 1, active: 1, emails: 1, 'ext.roles': 1, 'ext.administrator': 1, 'ext.useradministrator': 1 };
const GROUP_PUT = { displayname: 1, members: 1, 'ext.roles': 1, 'ext.enabled': 1 };

function buildRouter(auth) {
  const r = express.Router();
  // every route looks up whose token it is: limited, as everywhere (auth.credentialLimits)
  r.use(rateLimit(auth.credentialLimits()));
  // an administrator's or a user administrator's API token. Never a session: see the top
  r.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    void auth.principal(req).then(p => {
      if (!p) {
        return sendError(res, 401, auth.presentsToken(req) ? 'The API token is not valid' : 'An API token is required: send it as Authorization: Bearer {token}');
      }
      if (p.via !== 'token') {
        return sendError(res, 403, 'The SCIM API takes an API token (Authorization: Bearer {token}), not a login session');
      }
      if (!p.isUserAdmin) {
        return sendError(res, 403, `${p.login} is not an administrator or a user administrator`);
      }
      req.user = p;
      next();
    }).catch(next);
  });
  const json = express.json({ type: [CONTENT_TYPE, 'application/json'], limit: '1mb' });
  const h = fn => (req, res, next) => {
    try {
      fn(req, res);
    } catch (e) {
      next(e);
    }
  };
  /** Make changes all together or not at all */
  const atomically = fn => auth.store.db.transaction(fn)();
  const userOf = (req) => {
    const u = auth.store.userById(idOf(req.params.id));
    if (!u) {
      throw new ScimError(404, `There is no user ${String(req.params.id).substring(0, 40)}`);
    }
    return u;
  };
  const groupOf = (req) => {
    const g = auth.store.groupById(idOf(req.params.id));
    if (!g) {
      throw new ScimError(404, `There is no group ${String(req.params.id).substring(0, 40)}`);
    }
    return g;
  };
  /** The page of a list the request asks for: {startIndex, count} */
  const pageOf = (req) => ({
    startIndex: intParam(req.query.startIndex, 1, 1, Number.MAX_SAFE_INTEGER),
    count: intParam(req.query.count, DEFAULT_COUNT, 0, MAX_COUNT)
  });

  // ---- discovery ----

  r.get('/ServiceProviderConfig', h((req, res) => send(res, 200, serviceProviderConfig(baseOf(auth, req)))));
  r.get('/ResourceTypes', h((req, res) => {
    const list = resourceTypes(baseOf(auth, req));
    send(res, 200, listResponse(list, list.length, 1));
  }));
  r.get('/ResourceTypes/:name', h((req, res) => {
    const t = resourceTypes(baseOf(auth, req)).find(x => x.name === req.params.name);
    if (!t) {
      throw new ScimError(404, 'There is no such resource type');
    }
    send(res, 200, t);
  }));
  r.get('/Schemas', h((req, res) => {
    const list = schemas(baseOf(auth, req));
    send(res, 200, listResponse(list, list.length, 1));
  }));
  r.get('/Schemas/:id', h((req, res) => {
    const s = schemas(baseOf(auth, req)).find(x => x.id === req.params.id);
    if (!s) {
      throw new ScimError(404, 'There is no such schema');
    }
    send(res, 200, s);
  }));

  // ---- users ----

  r.get('/Users', h((req, res) => {
    const { startIndex, count } = pageOf(req);
    const f = parseFilter(req.query.filter);
    const options = { offset: startIndex - 1, limit: Math.max(count, 1) };
    if (f) {
      if (f.attr === 'groups' || f.attr === 'groups.value') {
        // the members of a group. (No such group: nobody)
        if (f.op !== 'eq') {
          throw bad('groups is filtered with eq', 'invalidFilter');
        }
        options.groupId = idOf(f.value) || -1;
      } else if (Object.hasOwn(USER_FILTERS, f.attr) && ['eq', 'sw', 'co'].includes(f.op) && typeof f.value === 'string') {
        options.match = { field: USER_FILTERS[f.attr], op: f.op, value: f.value };
      } else {
        throw bad('Users are filtered by userName, displayName or emails (eq, sw, co), or by groups (eq)', 'invalidFilter');
      }
    }
    const { total, users } = auth.store.searchUsers(options);
    const base = baseOf(auth, req);
    send(res, 200, listResponse(count === 0 ? [] : users.map(u => userResource(auth, base, u)), total, startIndex));
  }));
  r.get('/Users/:id', h((req, res) => send(res, 200, userResource(auth, baseOf(auth, req), userOf(req)))));

  /** Make the changes to a user: all of them, or none */
  const changeUser = (req, res, operations) => {
    const id = userOf(req).id;
    atomically(() => {
      for (const o of operations) {
        // (as it is now: an operation before this one may have changed it)
        const u = auth.store.userById(id);
        if (!rules.mayManage(auth, req.user, u)) {
          throw forbidden('Only an administrator can change this account');
        }
        patchUser(auth, req.user, u, o.op, o.path, o.value);
      }
    });
    send(res, 200, userResource(auth, baseOf(auth, req), auth.store.userById(id)));
  };
  r.put('/Users/:id', json, h((req, res) => {
    const u = userOf(req);
    if (req.body && typeof req.body.userName === 'string' && req.body.userName.toLowerCase() !== u.login.toLowerCase()) {
      throw bad('userName is the login: it can\'t be changed here', 'mutability');
    }
    changeUser(req, res, replaceOperations(req.body, USER_PUT));
  }));
  r.patch('/Users/:id', json, h((req, res) => changeUser(req, res, operationsOf(req.body))));

  // ---- groups ----

  r.get('/Groups', h((req, res) => {
    const { startIndex, count } = pageOf(req);
    const f = parseFilter(req.query.filter);
    let groups = auth.store.groups();
    if (f) {
      if (f.attr !== 'displayname' || !['eq', 'sw', 'co'].includes(f.op) || typeof f.value !== 'string') {
        throw bad('Groups are filtered by displayName (eq, sw, co)', 'invalidFilter');
      }
      const v = f.value.toLowerCase();
      groups = groups.filter(g => {
        const n = g.name.toLowerCase();
        return f.op === 'eq' ? n === v : f.op === 'sw' ? n.startsWith(v) : n.includes(v);
      });
    }
    const base = baseOf(auth, req);
    // (without their members: one group has them)
    send(res, 200, listResponse(groups.slice(startIndex - 1, startIndex - 1 + count).map(g => groupResource(auth, base, g, false)), groups.length, startIndex));
  }));
  r.get('/Groups/:id', h((req, res) => send(res, 200, groupResource(auth, baseOf(auth, req), groupOf(req), true))));

  const changeGroup = (req, id, operations) => {
    for (const o of operations) {
      patchGroup(auth, req.user, auth.store.groupById(id), o.op, o.path, o.value);
    }
  };
  r.post('/Groups', json, h((req, res) => {
    const operations = replaceOperations(req.body, GROUP_PUT).filter(o => o.path.attr !== 'displayname');
    const name = typeof req.body.displayName === 'string' ? req.body.displayName.trim() : '';
    if (AuthStore.groupNameProblem(name)) {
      throw bad(AuthStore.groupNameProblem(name));
    }
    if (auth.store.groupByName(name)) {
      throw new ScimError(409, `There is already a group '${name}'`, 'uniqueness');
    }
    const id = atomically(() => {
      const made = auth.store.createGroup(name, req.user.login);
      changeGroup(req, made, operations);
      return made;
    });
    auth.log.info(`Auth: SCIM: group '${name}' (${id}) made by ${req.user.login}`);
    const base = baseOf(auth, req);
    res.setHeader('Location', `${base}/Groups/${id}`);
    send(res, 201, groupResource(auth, base, auth.store.groupById(id), true));
  }));
  r.put('/Groups/:id', json, h((req, res) => {
    const id = groupOf(req).id;
    const operations = replaceOperations(req.body, GROUP_PUT);
    if (!operations.some(o => o.path.attr === 'displayname')) {
      throw bad('A group needs a displayName');
    }
    atomically(() => changeGroup(req, id, operations));
    send(res, 200, groupResource(auth, baseOf(auth, req), auth.store.groupById(id), true));
  }));
  r.patch('/Groups/:id', json, h((req, res) => {
    const id = groupOf(req).id;
    const operations = operationsOf(req.body);
    atomically(() => changeGroup(req, id, operations));
    send(res, 200, groupResource(auth, baseOf(auth, req), auth.store.groupById(id), true));
  }));

  // ---- what there isn't ----

  r.post('/Users', (req, res) => sendError(res, 405, 'Accounts are not made here: people make their own by logging in, and an administrator or user administrator makes the others on the users page'));
  r.delete('/Users/:id', (req, res) => sendError(res, 405, 'Accounts are not deleted here: set active to false to disable one'));
  r.delete('/Groups/:id', (req, res) => sendError(res, 405, 'Groups are not deleted: disable one with enabled false in the roles extension'));
  r.use((req, res) => sendError(res, 404, 'There is no such SCIM endpoint on this server'));

  // eslint-disable-next-line no-unused-vars -- express knows an error handler by its four arguments
  r.use((err, req, res, next) => {
    if (err instanceof ScimError) {
      return sendError(res, err.status, err.message, err.scimType);
    }
    if (err && err.type === 'entity.parse.failed') {
      return sendError(res, 400, 'The body is not JSON', 'invalidSyntax');
    }
    if (err && err.type === 'entity.too.large') {
      return sendError(res, 413, 'The body is too big');
    }
    auth.log.error(`Auth: SCIM ${req.method} ${req.path}: ${err && err.message}`);
    sendError(res, 500, 'Something went wrong; the log says what');
  });
  return r;
}

module.exports = { buildRouter, parseFilter, parsePath, USER, GROUP, EXT, PATCH_OP, LIST, ERROR };
