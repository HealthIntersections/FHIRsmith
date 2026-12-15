//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Authorization scripts: an endpoint's chain of scripts, registered by the server's
 * administrator, that say whether a user may read, search for or write a resource. They only
 * narrow what the roles (access.js) already allow: a request the roles refuse never gets here.
 *
 * A script is a JavaScript file in the data folder (rest/authorization/), named by the
 * endpoint's `authorization.scripts` in config.json, in the order they are asked. It sets
 * module.exports to:
 *
 *   read(request)     a resource is about to be sent: { user, interaction, type, id, resource, review }
 *   search(request)   a search is about to run: { user, interaction, types, params, compartment }
 *   write(request)    a resource is about to be written: { user, interaction, type, id, resource, current }
 *   reviewsMatches    true: read() is asked about each match (and include) of a search
 *   redacts           { Patient: ['address', 'name.given'] }: the elements read() may ask to be removed
 *   reload()          async: called before the first request, and every minute after
 *
 * Each hook answers 'allow', 'deny' or 'pass' (not my business: the next script is asked), or
 * { decision, message?, ... } - for read, with `redact` (element paths, from `redacts`) or
 * `resource` (a changed copy); for search, with `params` ([[name, value]], ANDed into the
 * search) or `compartments` (['Patient/123']). When every script passes, the endpoint's
 * `authorization.default` decides - except when the matches of a search are reviewed, where a
 * script can only remove or redact. A hook that throws, takes too long or answers something
 * else has denied. Hooks are synchronous. Administrators are not asked about.
 *
 * `user` is { id, name, groups: [{ id, name }], roles: [{ module, role, scope }] } (the roles
 * their own and their groups'), or null for nobody.
 *
 * Scripts run in a node vm context so that a hook that doesn't return can be stopped. That is
 * not a sandbox: they have require(), and the server's rights. They are the administrator's.
 *
 * @module rest/authorization
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { forbidden } = require('../library/errors');
const { SUBSETTED } = require('../search/shape');
const fhirJson = require('../../library/fhir/fhir-json');

const ALLOW = 'allow';
const DENY = 'deny';
const PASS = 'pass';
const DECISIONS = [ALLOW, DENY, PASS];
const HOOKS = ['read', 'search', 'write'];
const DEFAULT_TIMEOUT_MS = 50;
const LOAD_TIMEOUT_MS = 2000;
const RELOAD_TIMEOUT_MS = 30000;
const RELOAD_EVERY_MS = 60000;
const MAX_MESSAGE = 300;
const MAX_CONSTRAINTS = 50;
// what a redaction can't take away: the resource would no longer be what it says it is
const KEPT = new Set(['resourceType', 'id', 'meta']);

const CALL = new vm.Script('__hook(__request)');

function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** A script's file name: a name in the scripts folder, never a path */
function scriptNameProblem(name) {
  if (typeof name !== 'string' || !name.endsWith('.js') || name.length > 100) {
    return 'must be the name of a .js file';
  }
  for (const c of name) {
    const ok = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c === '.' || c === '_' || c === '-';
    if (!ok) {
      return 'must be a file name (letters, digits, ".", "_" and "-"), not a path';
    }
  }
  return name.startsWith('.') ? 'must not start with "."' : null;
}

/** An element path: names separated by dots (name.given); not the elements that are kept */
function pathProblem(p) {
  if (typeof p !== 'string' || !p || p.length > 200) {
    return 'is not an element path';
  }
  const parts = p.split('.');
  for (const part of parts) {
    if (!part || ![...part].every(c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c === '_')) {
      return 'is not an element path';
    }
  }
  return KEPT.has(parts[0]) ? `can't be removed (${parts[0]})` : null;
}

/**
 * What is wrong with an endpoint's authorization settings (config.json), and what to know.
 * @returns {{errors: string[], warnings: string[]}}
 */
function checkSettings(cfg) {
  const errors = [];
  const warnings = [];
  if (!isObject(cfg)) {
    return { errors: ['must be an object: { "scripts": [...], "default": "allow" or "deny" }'], warnings };
  }
  if (cfg.default !== ALLOW && cfg.default !== DENY) {
    errors.push('default must be "allow" or "deny": what happens when no script decides');
  }
  const scripts = cfg.scripts === undefined ? [] : cfg.scripts;
  if (!Array.isArray(scripts)) {
    errors.push('scripts must be a list of file names');
  } else {
    scripts.forEach((s, i) => {
      const p = scriptNameProblem(s);
      if (p) {
        errors.push(`scripts[${i}] ${p}`);
      }
    });
    if (new Set(scripts).size !== scripts.length) {
      errors.push('scripts names a file twice');
    }
    if (scripts.length === 0 && cfg.default === DENY) {
      warnings.push('there are no scripts and the default is "deny": only administrators can read or write anything on this endpoint');
    }
  }
  if (cfg.timeoutMs !== undefined && !(Number.isInteger(cfg.timeoutMs) && cfg.timeoutMs >= 1 && cfg.timeoutMs <= 10000)) {
    errors.push('timeoutMs must be a whole number of milliseconds, 1 to 10000');
  }
  if (cfg.track !== undefined && typeof cfg.track !== 'boolean') {
    errors.push('track must be true or false');
  }
  return { errors, warnings };
}

/** Remove an element (a path of names) from a resource, wherever it repeats. @returns {boolean} whether anything went */
function removePath(node, parts) {
  if (Array.isArray(node)) {
    let any = false;
    for (const n of node) {
      any = removePath(n, parts) || any;
    }
    return any;
  }
  if (!isObject(node)) {
    return false;
  }
  const [head, ...rest] = parts;
  if (rest.length === 0) {
    let any = false;
    // (a primitive's id and extensions are in _name)
    for (const key of [head, '_' + head]) {
      if (Object.hasOwn(node, key)) {
        delete node[key];
        any = true;
      }
    }
    return any;
  }
  return Object.hasOwn(node, head) ? removePath(node[head], rest) : false;
}

function markSubsetted(resource) {
  const meta = isObject(resource.meta) ? resource.meta : {};
  const tags = (Array.isArray(meta.tag) ? meta.tag : []).filter(t => !(t && t.system === SUBSETTED.system && t.code === SUBSETTED.code));
  resource.meta = { ...meta, tag: [...tags, SUBSETTED] };
}

/** One script: its hooks, and what it declares */
class Script {
  constructor(name, file) {
    this.name = name;
    this.file = file;
    this.hooks = {};
    this.reviewsMatches = false;
    this.redacts = new Map();
    this.reloadFn = null;
    // whether its reload() has ever worked (or it has none): until then its hooks deny
    this.ready = false;
    this.reloading = false;
  }

  /** Read and run the file. @throws when it can't be read, doesn't compile, or declares something that isn't right */
  load(log) {
    const source = fs.readFileSync(this.file, 'utf8');
    const out = {
      log: (...a) => log.info(`Rest authorization ${this.name}: ${a.map(String).join(' ')}`),
      warn: (...a) => log.warn(`Rest authorization ${this.name}: ${a.map(String).join(' ')}`),
      error: (...a) => log.error(`Rest authorization ${this.name}: ${a.map(String).join(' ')}`)
    };
    this.context = vm.createContext({ console: { log: out.log, info: out.log, warn: out.warn, error: out.error }, setTimeout, clearTimeout, URL, URLSearchParams });
    const fn = new vm.Script(`(function (module, exports, require) {${source}\n})`, { filename: this.file }).runInContext(this.context, { timeout: LOAD_TIMEOUT_MS });
    const mod = vm.runInContext('({ exports: {} })', this.context);
    this.context.__load = () => fn(mod, mod.exports, require);
    new vm.Script('__load()').runInContext(this.context, { timeout: LOAD_TIMEOUT_MS });
    const x = mod.exports;
    if (x === null || (typeof x !== 'object' && typeof x !== 'function')) {
      throw new Error('module.exports must be an object with the hooks');
    }
    for (const h of HOOKS) {
      if (x[h] !== undefined) {
        if (typeof x[h] !== 'function') {
          throw new Error(`${h} must be a function`);
        }
        this.hooks[h] = x[h];
      }
    }
    if (x.reload !== undefined) {
      if (typeof x.reload !== 'function') {
        throw new Error('reload must be a function');
      }
      this.reloadFn = x.reload;
    }
    if (x.reviewsMatches !== undefined && typeof x.reviewsMatches !== 'boolean') {
      throw new Error('reviewsMatches must be true or false');
    }
    this.reviewsMatches = x.reviewsMatches === true;
    if (this.reviewsMatches && !this.hooks.read) {
      throw new Error('reviewsMatches needs a read hook: it is what reviews the matches');
    }
    if (x.redacts !== undefined) {
      const redacts = JSON.parse(JSON.stringify(x.redacts));
      if (!isObject(redacts)) {
        throw new Error('redacts must be an object: { Patient: ["address"] }');
      }
      for (const [type, list] of Object.entries(redacts)) {
        if (!Array.isArray(list)) {
          throw new Error(`redacts.${type} must be a list of element paths`);
        }
        for (const p of list) {
          const problem = pathProblem(p);
          if (problem) {
            throw new Error(`redacts.${type}: '${p}' ${problem}`);
          }
        }
        this.redacts.set(type, new Set(list));
      }
    }
    if (HOOKS.every(h => !this.hooks[h])) {
      throw new Error('has no read, search or write hook');
    }
    this.ready = !this.reloadFn;
  }

  /** Call reload(), giving it RELOAD_TIMEOUT_MS. @throws when it fails or doesn't finish */
  async reload() {
    if (!this.reloadFn || this.reloading) {
      return;
    }
    this.reloading = true;
    let timer;
    try {
      await Promise.race([
        Promise.resolve().then(() => this.reloadFn.call(undefined)),
        new Promise((resolve, reject) => {
          timer = setTimeout(() => reject(new Error(`reload() took more than ${RELOAD_TIMEOUT_MS / 1000} seconds`)), RELOAD_TIMEOUT_MS);
          timer.unref();
        })
      ]);
      this.ready = true;
    } finally {
      clearTimeout(timer);
      this.reloading = false;
    }
  }

  /**
   * Ask a hook. @returns the answer as plain data: { decision, ... }
   * @throws when the hook throws, runs out of time, or its answer isn't one
   */
  call(hook, request, timeoutMs) {
    if (!this.ready) {
      throw new Error('its reload() has not worked yet');
    }
    this.context.__hook = this.hooks[hook];
    this.context.__request = request;
    let raw;
    try {
      raw = CALL.runInContext(this.context, { timeout: timeoutMs });
    } finally {
      this.context.__request = null;
    }
    if (typeof raw === 'string') {
      raw = { decision: raw };
    }
    if (raw === null || typeof raw !== 'object' || typeof raw.then === 'function') {
      throw new Error(`${hook}() must answer 'allow', 'deny', 'pass' or { decision } (hooks are synchronous)`);
    }
    // (as plain data of this realm: nothing of the script's is kept. A resource's decimals stay
    // as they were written: fhir-json)
    const answer = fhirJson.parse(fhirJson.stringify(raw));
    if (!isObject(answer) || !DECISIONS.includes(answer.decision)) {
      throw new Error(`${hook}() must answer 'allow', 'deny', 'pass' or { decision }`);
    }
    return answer;
  }
}

class Authorization {
  /**
   * @param {Object} options
   * @param {string} options.path - the endpoint's
   * @param {Object|undefined} options.settings - the endpoint's `authorization` (config.json); none: not active
   * @param {string} [options.scriptsDir] - where the scripts are
   * @param {string} [options.logsDir] - where decisions are tracked (settings.track)
   * @param {Object} options.log
   */
  constructor({ path: endpointPath, settings, scriptsDir, logsDir, log }) {
    this.path = endpointPath;
    this.settings = settings || null;
    this.active = !!settings;
    this.scriptsDir = scriptsDir || null;
    this.logsDir = logsDir || null;
    this.log = log;
    this.scripts = [];
    this.default = DENY;
    this.timeoutMs = DEFAULT_TIMEOUT_MS;
    this.timer = null;
    this.trackStream = null;
  }

  /** Load the scripts and run their reload hooks. @throws when the settings or a script are not right */
  async load() {
    if (!this.active) {
      return;
    }
    const { errors, warnings } = checkSettings(this.settings);
    if (errors.length) {
      throw new Error(`Rest ${this.path}: authorization: ${errors.join('; ')}`);
    }
    warnings.forEach(w => this.log.warn(`Rest ${this.path}: authorization: ${w}`));
    this.default = this.settings.default;
    this.timeoutMs = this.settings.timeoutMs || DEFAULT_TIMEOUT_MS;
    const names = this.settings.scripts || [];
    if (names.length && !this.scriptsDir) {
      throw new Error(`Rest ${this.path}: authorization: there is no folder for the scripts`);
    }
    for (const name of names) {
      const s = new Script(name, path.join(this.scriptsDir, name));
      try {
        s.load(this.log);
      } catch (e) {
        throw new Error(`Rest ${this.path}: authorization script ${name}: ${e.message}`, { cause: e });
      }
      if (s.hooks.read && !s.reviewsMatches) {
        this.log.warn(`Rest ${this.path}: authorization script ${name} has a read hook but doesn't review the matches of searches (reviewsMatches): what it would refuse or redact on a read is sent as it is in search results`);
      }
      this.scripts.push(s);
    }
    await this.reload();
    this.timer = setInterval(() => {
      void this.reload();
    }, RELOAD_EVERY_MS);
    this.timer.unref();
    if (this.settings.track && this.logsDir) {
      const file = path.join(this.logsDir, `rest-authorization${this.path.replaceAll('/', '-')}.log`);
      this.trackStream = fs.createWriteStream(file, { flags: 'a' });
      this.trackStream.on('error', (e) => {
        this.log.error(`Rest ${this.path}: authorization decisions can't be written to ${file}: ${e.message}`);
        this.trackStream = null;
      });
    }
    this.log.info(`Rest ${this.path}: authorization: ${this.scripts.length} script(s) (${names.join(', ') || 'none'}), default ${this.default}` +
      (this.trackStream ? ', decisions tracked' : ''));
  }

  /** Every script's reload(); one that fails is logged, and keeps what it had (or stays not ready) */
  async reload() {
    for (const s of this.scripts) {
      try {
        await s.reload();
      } catch (e) {
        this.log.error(`Rest ${this.path}: authorization script ${s.name}: reload failed${s.ready ? '' : ' (its hooks deny until it works)'}: ${e.message}`);
      }
    }
  }

  close() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.trackStream) {
      this.trackStream.end();
      this.trackStream = null;
    }
  }

  /** Whether the scripts are asked about a principal's requests: not an administrator's */
  applies(principal) {
    return this.active && !(principal && principal.isAdmin);
  }

  /** What a script is told about the user */
  static userOf(principal) {
    if (!principal) {
      return null;
    }
    return {
      id: principal.id,
      name: principal.name || principal.login || String(principal.id),
      groups: (principal.groups || []).map(g => ({ id: g.id, name: g.name })),
      roles: (principal.roles || []).map(r => ({ module: r.module, role: r.role, scope: r.scope }))
    };
  }

  track(hook, freq, target, steps, outcome, by) {
    if (!this.trackStream) {
      return;
    }
    const p = freq.principal;
    this.trackStream.write(JSON.stringify({
      at: new Date().toISOString(), endpoint: this.path, user: p ? p.id : null, hook, interaction: freq.interaction, target, steps, outcome, by
    }) + '\n');
  }

  /**
   * Ask the chain.
   * @param {string} hook - read, search or write
   * @param {Object} freq
   * @param {Object} request - what the hook is given, besides the user
   * @param {Object} options
   * @param {boolean} [options.review] - the matches of a search: only the scripts that review
   *   them, and when they all pass the resource is sent
   * @param {string} options.target - what it is about, for the decision log
   * @returns {{decision: string, message: string|null, by: string, resource?: Object, changed?: boolean, answer?: Object}}
   */
  run(hook, freq, request, { review = false, target }) {
    const steps = [];
    const user = Authorization.userOf(freq.principal);
    let resource = hook === 'read' ? request.resource : undefined;
    let changed = false;
    const finish = (decision, by, message, answer) => {
      this.track(review ? 'review' : hook, freq, target, steps, decision, by);
      return { decision, by, message: message || null, resource, changed, answer };
    };
    for (const s of this.scripts) {
      if (!s.hooks[hook] || (review && !s.reviewsMatches)) {
        continue;
      }
      const started = Date.now();
      let answer;
      try {
        // (its own copy of the resources: what it does to them is not what is stored or sent)
        const arg = { ...request, user, endpoint: this.path };
        if (hook === 'read') {
          arg.resource = fhirJson.clone(resource);
        } else if (hook === 'write') {
          arg.resource = request.resource ? fhirJson.clone(request.resource) : null;
          arg.current = request.current ? fhirJson.clone(request.current) : null;
        }
        answer = s.call(hook, arg, this.timeoutMs);
        if (hook === 'read') {
          const r = this.redaction(s, resource, answer);
          if (r) {
            resource = r;
            changed = true;
          }
        } else if (answer.resource !== undefined || answer.redact !== undefined) {
          throw new Error(`${hook}() can't change the resource`);
        }
        if (hook === 'search') {
          Authorization.checkConstraints(answer);
        } else if (answer.params !== undefined || answer.compartments !== undefined) {
          throw new Error(`${hook}() can't limit a search`);
        }
      } catch (e) {
        // a script that fails has denied
        const why = e && e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT' ? `took more than ${this.timeoutMs}ms` : String((e && e.message) || e);
        steps.push({ script: s.name, error: why, ms: Date.now() - started });
        this.log.error(`Rest ${this.path}: authorization script ${s.name}: ${hook}() failed (${target}): ${why}`);
        return finish(DENY, s.name, null);
      }
      steps.push({ script: s.name, answer: answer.decision, ms: Date.now() - started, ...(changed ? { redacted: true } : {}) });
      if (answer.decision !== PASS) {
        const message = typeof answer.message === 'string' && answer.message ? answer.message.slice(0, MAX_MESSAGE) : null;
        return finish(answer.decision, s.name, message, answer);
      }
    }
    return finish(review ? ALLOW : this.default, review ? 'review' : 'default', null);
  }

  /**
   * The resource as a read hook's answer leaves it: null when it asks for no change.
   * @throws when it asks for something it didn't declare, or a resource that is another
   */
  redaction(script, resource, answer) {
    let out = null;
    if (answer.resource !== undefined) {
      const r = answer.resource;
      if (!isObject(r) || r.resourceType !== resource.resourceType || r.id !== resource.id) {
        throw new Error('read() answered a resource that is not the one it was asked about');
      }
      out = r;
    }
    if (answer.redact !== undefined) {
      if (!Array.isArray(answer.redact)) {
        throw new Error('redact must be a list of element paths');
      }
      const declared = script.redacts.get(resource.resourceType) || new Set();
      out = out || fhirJson.clone(resource);
      for (const p of answer.redact) {
        if (!declared.has(p)) {
          throw new Error(`read() asked to remove ${resource.resourceType}.${p}, which the script's redacts doesn't declare`);
        }
        removePath(out, p.split('.'));
      }
    }
    if (out) {
      markSubsetted(out);
    }
    return out;
  }

  /** @throws when a search hook's limits are not ones that can be applied */
  static checkConstraints(answer) {
    if (answer.params !== undefined) {
      const ok = Array.isArray(answer.params) && answer.params.length <= MAX_CONSTRAINTS &&
        answer.params.every(p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && p[0] && typeof p[1] === 'string');
      if (!ok) {
        throw new Error('params must be a list of [name, value]');
      }
    }
    if (answer.compartments !== undefined) {
      const ok = Array.isArray(answer.compartments) && answer.compartments.length <= MAX_CONSTRAINTS &&
        answer.compartments.every(c => typeof c === 'string' && c.split('/').length === 2 && c.split('/').every(x => x));
      if (!ok) {
        throw new Error('compartments must be a list like ["Patient/123"]');
      }
    }
  }

  refusal(what, r) {
    return forbidden(r.message || `You don't have permission to ${what} (this endpoint's authorization rules)`);
  }

  // ---- what the interactions call ----

  /**
   * A resource that is about to be sent, as the user may see it.
   * @param {Object} freq
   * @param {Object} resource
   * @param {Object} [options]
   * @param {boolean} [options.quiet] - null rather than a 403 when the user may not see it
   * @returns {Object|null} the resource: itself, or a redacted copy marked SUBSETTED
   * @throws 403 when the user may not see it
   */
  read(freq, resource, options = {}) {
    if (!resource || !this.applies(freq.principal)) {
      return resource;
    }
    const target = `${resource.resourceType}/${resource.id}`;
    const r = this.run('read', freq, { interaction: freq.interaction, type: resource.resourceType, id: resource.id, resource, review: false }, { target });
    if (r.decision !== ALLOW) {
      if (options.quiet) {
        return null;
      }
      throw this.refusal(`read ${target}`, r);
    }
    return r.changed ? r.resource : resource;
  }

  /** A match (or include) of a search: null when a reviewing script takes it out */
  review(freq, resource) {
    if (!resource || !this.applies(freq.principal)) {
      return resource;
    }
    const r = this.run('read', freq, { interaction: freq.interaction, type: resource.resourceType, id: resource.id, resource, review: true },
      { review: true, target: `${resource.resourceType}/${resource.id}` });
    return r.decision !== ALLOW ? null : r.changed ? r.resource : resource;
  }

  /**
   * A search that is about to run.
   * @returns {{params: Array, compartments: string[]|null}} what to add to it
   * @throws 403 when the user may not search
   */
  search(freq, types) {
    const none = { params: [], compartments: null };
    if (!this.applies(freq.principal)) {
      return none;
    }
    const target = freq.type || (types.length <= 5 ? types.join(',') : `${types.length} types`);
    const r = this.run('search', freq, {
      interaction: freq.interaction, types: [...types], params: freq.params.map(([n, v]) => [n, v]),
      compartment: freq.compartment ? { type: freq.compartment.type, id: freq.compartment.id } : null
    }, { target });
    if (r.decision !== ALLOW) {
      throw this.refusal(`search ${target}`, r);
    }
    return r.answer ? { params: r.answer.params || [], compartments: r.answer.compartments || null } : none;
  }

  /**
   * A resource that is about to be written (resource null: deleted; current null: created).
   * @throws 403 when the user may not
   */
  write(freq, { action, type, id, resource, current }) {
    if (!this.applies(freq.principal)) {
      return;
    }
    const target = `${type}/${id || '(new)'}`;
    const r = this.run('write', freq, { interaction: action, type, id: id || null, resource: resource || null, current: current || null }, { target });
    if (r.decision !== ALLOW) {
      throw this.refusal(`${action} ${target}`, r);
    }
  }
}

module.exports = { Authorization, checkSettings, removePath, scriptNameProblem, DEFAULT_TIMEOUT_MS };
