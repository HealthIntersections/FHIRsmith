// library/security/auth/rules.js
// What those who manage users and groups may do to an account - the same for the pages
// (pages.js) and for the SCIM API (scim.js), so the two can't come to differ.
//
//  - An administrator does anything to any account.
//  - A user administrator is otherwise a user like any other. They manage the accounts that
//    aren't administrators' (mayManage), but not what would let them log in as an account that
//    is in use (mayReset), nor an email address that makes its account an administrator
//    (emailProblem). Who is an administrator, or a user administrator, is the administrator's
//    to say.

const SERVER = require('./store').SERVER_MODULE;

/**
 * May `actor` (who manages users) change the account `u`? An administrator, any account. A
 * user administrator, any but an administrator's
 */
function mayManage(auth, actor, u) {
  return actor.isAdmin || !auth.principalFor(u, 'session').isAdmin;
}

/**
 * Is this an account someone uses (or could): it has a password, a login provider, or an API
 * token, or has logged in? Whoever can point its email somewhere else, or is shown a link that
 * sets its password, can log in as it - with its tokens, its keys and everything that is its
 * own. So for such an account those two are the administrator's (mayReset); a user administrator
 * does them for an account that is new
 */
function inUse(auth, u) {
  return !!u.password_hash || !!u.last_login_at || !!u.github_id || !!u.google_id || !!u.hl7_id ||
    auth.store.tokensForUser(u.id).length > 0;
}

/** May `actor` change the email of the account `u`, or make a link that sets its password? */
function mayReset(auth, actor, u) {
  return actor.isAdmin || !inUse(auth, u);
}

const RESET_REFUSED = 'Only an administrator can change the email, or make a password link, of an account that is in use';

/**
 * Why `actor` can't give an account this email address, or ''. An address named in
 * auth.administrators makes its account an administrator, so only an administrator sets one
 */
function emailProblem(auth, actor, email) {
  if (email && !actor.isAdmin && auth.configuredAdministrators().emails.has(email.toLowerCase())) {
    return 'Only an administrator can give an account that email address';
  }
  return '';
}

/**
 * After an account's email has changed. The address may have changed because the old one is no
 * longer the user's: a link sent to it stops working, and so does every session
 */
function afterEmailChange(auth, u, by) {
  auth.store.dropLinks(u.id);
  auth.store.endSessions(u.id);
  auth.log.info(`Auth: email of '${u.login}' changed by ${by}: its password links and sessions ended`);
}

/** The values of a scoped role's scope, as the module lists them now: [{value, label}] */
function scopeValues(auth, module, d) {
  if (!d.scope) {
    return [];
  }
  try {
    return d.scope.values() || [];
  } catch (e) {
    auth.log.error(`Auth: ${module} could not list the ${d.scope.label}s: ${e.message}`);
    return [];
  }
}

/**
 * Why a role (in a scope) can't be given, or '': it must be one a running module defines, and
 * the scope one the module lists now ('' is every scope). The server's own roles aren't given
 * this way
 */
function roleProblem(auth, module, role, scope) {
  if (module === SERVER) {
    return 'The server\'s own roles are not given as roles';
  }
  const d = (auth.roleDefs.get(module) || []).find(x => x.role === role);
  if (!d) {
    return `No module that is running has the role ${module}/${role}`;
  }
  if (scope !== '' && !scopeValues(auth, module, d).some(v => String(v.value) === scope)) {
    return d.scope ? `${module}/${role} has no ${d.scope.label.toLowerCase()} '${scope}'` : `${module}/${role} has no scopes`;
  }
  return '';
}

module.exports = { mayManage, inUse, mayReset, RESET_REFUSED, emailProblem, afterEmailChange, scopeValues, roleProblem };
