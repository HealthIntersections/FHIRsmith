//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Fetch Summary: get a patient's IPS from another FHIR server, with the IPS $summary operation
 * (http://hl7.org/fhir/uv/ips/OperationDefinition/summary) - its CapabilityStatement says how
 * to search for the patient, the search finds them, and $summary gets the document, which can
 * then be added to a project.
 *
 * The requests are made here, on the server (so a server that doesn't allow cross-origin
 * requests still works), through the SSRF guard: no private or loopback addresses unless
 * modules.ips.summary.allowPrivateAddresses says so, and https, except for the servers the
 * configuration lists. Each request is logged in a Trace (ips/viewer.js), headers and bodies
 * too, as the SHL viewer logs its requests: the point is as much finding out what a server
 * does as getting the document. A server can need credentials - a bearer token, or a user name
 * and password for Basic authentication; the user's, or ones the configuration gives the server -
 * which are sent as Authorization, never logged, and not sent on to another origin when a request
 * is redirected.
 *
 * @module ips/summary-fetch
 */

const crypto = require('crypto');
const axios = require('axios');
const { createGuardedAgents } = require('../library/security/ssrf-guard');
const { requestDeadline, describeRequestFailure } = require('../library/server/http-limits');
const { Trace, IPS_CODE } = require('./viewer');
const { withoutTrailingSlashes } = require('../library/utils/utilities');

const FHIR_JSON = 'application/fhir+json';
const LOINC = 'http://loinc.org';
const DEFAULT_TIMEOUT_SECONDS = 30;
const DEFAULT_MAX_MB = 10;
const MAX_REDIRECTS = 5;
const MAX_URL_LENGTH = 2048;
// the patients a search shows
const SEARCH_COUNT = 20;
// how long a server's CapabilityStatement is remembered, and for how many servers
const CAPABILITY_KEEP_MS = 10 * 60 * 1000;
const MAX_CAPABILITIES = 200;
// the most search parameters the form offers, and the most a search sends
const MAX_SEARCH_PARAMS = 60;
const MAX_VALUE_LENGTH = 200;
// the patient search parameters most people want, first, in this order (the rest follow by name)
const COMMON_PARAMS = ['name', 'family', 'given', 'identifier', 'birthdate', 'gender', '_id', 'phone', 'email', 'address', 'address-city',
  'address-postalcode', 'address-country', 'general-practitioner', 'organization'];
// what a server that doesn't say offers
const DEFAULT_PARAMS = [
  { name: 'name', type: 'string' }, { name: 'family', type: 'string' }, { name: 'given', type: 'string' }, { name: 'identifier', type: 'token' },
  { name: 'birthdate', type: 'date' }, { name: 'gender', type: 'token' }, { name: '_id', type: 'token' }
];
const PARAM_NAME_RE = /^[A-Za-z_][A-Za-z0-9_.:-]{0,63}$/;
const MAX_BEARER_LENGTH = 8192;
const MAX_BASIC_LENGTH = 1024;

const str = (v) => (typeof v === 'string' ? v : '');
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Whether a string has only characters that can go in a credential: none of the controls. */
function noControls(t) {
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) {
      return false;
    }
  }
  return true;
}

/**
 * Credentials for a server: {scheme: 'Bearer', token} or {scheme: 'Basic', username, password},
 * and an id - random, given when the credentials are - that the CapabilityStatement cache is kept
 * by. Nothing is derived from the secret itself: a hash of a token or password, kept even in memory,
 * is something to guess passwords against. A string is a bearer token (with no id: not cached).
 * Anything else is none.
 */
function credentialOf(c) {
  if (typeof c === 'string') {
    return c ? { scheme: 'Bearer', token: c } : null;
  }
  const id = isObject(c) && str(c.id) ? c.id : undefined;
  if (isObject(c) && c.scheme === 'Bearer' && str(c.token)) {
    return { scheme: 'Bearer', token: c.token, id };
  }
  if (isObject(c) && c.scheme === 'Basic' && str(c.username)) {
    return { scheme: 'Basic', username: c.username, password: str(c.password), id };
  }
  return null;
}

/** A random id for credentials (see credentialOf). */
function newCredentialsId() {
  return crypto.randomBytes(16).toString('base64url');
}

/** The Authorization header for credentials (RFC 6750, RFC 7617 - UTF-8). */
function authorizationOf(c) {
  return c.scheme === 'Bearer' ? `Bearer ${c.token}` : `Basic ${Buffer.from(`${c.username}:${c.password}`, 'utf8').toString('base64')}`;
}

/** What the log says was sent: never the secret (nor, for Basic, the user name, which is in it). */
function describeAuthorization(c) {
  return c.scheme === 'Bearer' ? `Bearer (a token, ${c.token.length} characters, not shown)` : 'Basic (a user name and password, not shown)';
}

/** Stops a fetch: what went wrong is in the trace. */
function failed(trace, message, detail) {
  trace.add('error', message, detail);
  const e = new Error(message);
  e.traced = true;
  return e;
}

/** A patient, as the search list shows it: {id, name, gender, birthDate, identifiers: [{system, value}]}. */
function patientSummary(p) {
  const names = (Array.isArray(p.name) ? p.name : []).filter(isObject);
  const n = names.find(x => x.use === 'official') || names[0];
  const name = n ? (str(n.text) || [...(Array.isArray(n.given) ? n.given : []), n.family].filter(x => typeof x === 'string' && x).join(' ')) : '';
  return {
    id: str(p.id),
    name,
    gender: str(p.gender),
    birthDate: str(p.birthDate),
    identifiers: (Array.isArray(p.identifier) ? p.identifier : []).filter(isObject).filter(i => str(i.value))
      .slice(0, 3).map(i => ({ system: str(i.system), value: i.value }))
  };
}

/** Whether a Bundle is an IPS document: a document whose Composition has the IPS type (LOINC 60591-5). */
function isIpsDocument(bundle) {
  if (!isObject(bundle) || bundle.resourceType !== 'Bundle' || bundle.type !== 'document') {
    return false;
  }
  const comp = Array.isArray(bundle.entry) ? bundle.entry[0]?.resource : null;
  return isObject(comp) && comp.resourceType === 'Composition' &&
    (Array.isArray(comp.type?.coding) ? comp.type.coding : []).some(c => isObject(c) && c.system === LOINC && c.code === IPS_CODE);
}

class SummaryFetcher {
  /**
   * @param {Object} config - modules.ips.summary: servers ([{name, url}]), allowPrivateAddresses,
   *   timeout (seconds per request), maxMB (the most a response can be)
   * @param {{log?: Object}} [options]
   */
  constructor(config = {}, options = {}) {
    this.config = config || {};
    this.log = options.log || null;
    this.allowPrivate = this.config.allowPrivateAddresses === true;
    this.timeoutMs = (typeof this.config.timeout === 'number' && this.config.timeout > 0 ? this.config.timeout : DEFAULT_TIMEOUT_SECONDS) * 1000;
    this.maxBytes = Math.round((typeof this.config.maxMB === 'number' && this.config.maxMB > 0 ? this.config.maxMB : DEFAULT_MAX_MB) * 1024 * 1024);
    this.agents = createGuardedAgents({ allowPrivate: this.allowPrivate });
    // base (and credentials) -> { at, capability }
    this.capabilities = new Map();
  }

  /** The servers the configuration lists: [{name, url, hasCredentials}] (not the credentials). */
  servers() {
    return (Array.isArray(this.config.servers) ? this.config.servers : []).filter(s => isObject(s) && str(s.url))
      .map(s => ({ name: str(s.name) || s.url, url: withoutTrailingSlashes(s.url), hasCredentials: !!SummaryFetcher.configuredCredentials(s) }));
  }

  /**
   * The credentials a configured server entry gives: its token, or its username and password. Their
   * id is the entry's place in the list: the same for everyone using them.
   */
  static configuredCredentials(s, index = 0) {
    if (str(s.token)) {
      return { scheme: 'Bearer', token: s.token, id: `configured-${index}` };
    }
    return str(s.username) ? { scheme: 'Basic', username: s.username, password: str(s.password), id: `configured-${index}` } : null;
  }

  /** The credentials the configuration gives a server, if it lists the server with some. */
  credentialsFor(base) {
    const list = Array.isArray(this.config.servers) ? this.config.servers : [];
    const i = list.findIndex(x => isObject(x) && withoutTrailingSlashes(str(x.url)) === base);
    return i >= 0 ? SummaryFetcher.configuredCredentials(list[i], i) : null;
  }

  /** How the page says what a server is being used with: 'a token', 'a user name and password', or null. */
  static credentialsLabel(c) {
    const cred = credentialOf(c);
    return !cred ? null : cred.scheme === 'Bearer' ? 'a token' : 'a user name and password';
  }

  /**
   * A bearer token as given (trimmed, without any "Bearer " prefix), or an error message.
   * @returns {{bearer?: string|null, error?: string}} bearer is null when none is given
   */
  static bearerOf(text) {
    const t = str(text).trim().replace(/^Bearer\s+/i, '');
    if (!t) {
      return { bearer: null };
    }
    if (t.length > MAX_BEARER_LENGTH) {
      return { error: `The token is too long (the limit is ${MAX_BEARER_LENGTH} characters)` };
    }
    // printable ASCII: what goes in an HTTP header
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      if (c < 0x21 || c > 0x7e) {
        return { error: 'The token can only have printable ASCII characters, with no spaces' };
      }
    }
    return { bearer: t };
  }

  /**
   * A user name and password for Basic authentication, as given, or an error message. The
   * user name is trimmed; the password is as given. Neither can have control characters, and the
   * user name can't have a colon (RFC 7617: the colon is what separates them).
   * @returns {{basic?: Object|null, error?: string}} basic is null when neither is given
   */
  static basicOf(username, password) {
    const u = str(username).trim();
    const p = str(password);
    if (!u && !p) {
      return { basic: null };
    }
    if (!u) {
      return { error: 'Give the user name as well as the password' };
    }
    if (u.length > MAX_BASIC_LENGTH || p.length > MAX_BASIC_LENGTH) {
      return { error: `The user name or password is too long (the limit is ${MAX_BASIC_LENGTH} characters)` };
    }
    if (u.includes(':')) {
      return { error: 'A user name for Basic authentication can\'t have a colon (:) in it' };
    }
    if (!noControls(u) || !noControls(p)) {
      return { error: 'The user name and password can\'t have control characters in them' };
    }
    return { basic: { scheme: 'Basic', username: u, password: p } };
  }

  /**
   * The credentials a form gives (bearer, or username and password - not both), or an error.
   * @returns {{credentials?: Object|null, error?: string}} credentials is null when none are given
   */
  static credentialsOf(body) {
    const b = SummaryFetcher.bearerOf(body?.bearer);
    if (b.error) {
      return { error: b.error };
    }
    const basic = SummaryFetcher.basicOf(body?.username, body?.password);
    if (basic.error) {
      return { error: basic.error };
    }
    if (b.bearer && basic.basic) {
      return { error: 'Give a bearer token, or a user name and password - not both' };
    }
    const credentials = b.bearer ? { scheme: 'Bearer', token: b.bearer } : basic.basic;
    return { credentials: credentials ? { ...credentials, id: newCredentialsId() } : null };
  }

  /**
   * A server's base URL as given (a URL, http(s), no query or fragment; no trailing /), or an
   * error message.
   * @returns {{base?: string, error?: string}}
   */
  baseOf(text) {
    // the length first: nothing else need look at a long string
    if (str(text).length > MAX_URL_LENGTH * 2) {
      return { error: 'The URL is too long' };
    }
    const t = withoutTrailingSlashes(str(text).trim());
    if (!t) {
      return { error: 'Choose a server, or give its base URL' };
    }
    if (t.length > MAX_URL_LENGTH) {
      return { error: 'The URL is too long' };
    }
    let u;
    try {
      u = new URL(t);
    } catch {
      return { error: `Not a URL: ${t}` };
    }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      return { error: `Not an http(s) URL: ${t}` };
    }
    if (u.search || u.hash || u.username || u.password) {
      return { error: 'The base URL can\'t have a query, a fragment, or a user name or password in it' };
    }
    if (u.protocol === 'http:' && !this.allowPrivate && !this.servers().some(s => s.url === t)) {
      return { error: `${t} is not https: only the servers listed here can be used over http` };
    }
    return { base: t };
  }

  /**
   * One GET, logged in full: what was sent, what came back. Redirects are followed here (and
   * logged), as long as they stay http(s), and https when the request was.
   * @returns {Promise<{status: number, headers: Object, text: string, json: Object|null}>}
   */
  async get(url, trace, what, credentials = null) {
    let target = url;
    let cred = credentialOf(credentials);
    for (let hop = 0; ; hop++) {
      const headers = { Accept: FHIR_JSON };
      if (cred) {
        headers.Authorization = authorizationOf(cred);
      }
      trace.info(`${what}: GET ${target}`, `Accept: ${FHIR_JSON}` + (cred ? `\nAuthorization: ${describeAuthorization(cred)}` : ''));
      const deadline = requestDeadline(this.timeoutMs);
      const started = Date.now();
      let r;
      try {
        r = await axios.request({
          method: 'GET', url: target, headers,
          responseType: 'text', transformResponse: x => x, validateStatus: () => true, maxRedirects: 0,
          maxContentLength: this.maxBytes, signal: deadline.signal,
          httpAgent: this.agents.httpAgent, httpsAgent: this.agents.httpsAgent
        });
      } catch (e) {
        throw failed(trace, `${what}: ${describeRequestFailure(e, { timeoutMs: this.timeoutMs, maxBytes: this.maxBytes, deadline })}`);
      }
      const text = typeof r.data === 'string' ? r.data : (r.data === undefined || r.data === null ? '' : String(r.data));
      const level = r.status >= 200 && r.status < 300 ? 'ok' : (r.status >= 300 && r.status < 400 ? 'info' : 'error');
      const headerText = Object.entries(r.headers || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n');
      trace.add(level, `${what}: HTTP ${r.status} in ${Date.now() - started} ms` + (r.headers['content-type'] ? `, ${r.headers['content-type']}` : '') +
        `, ${Buffer.byteLength(text, 'utf8')} bytes`, `${headerText}\n\n${text}`);
      if (r.status >= 300 && r.status < 400 && r.headers.location) {
        if (hop >= MAX_REDIRECTS) {
          throw failed(trace, `${what}: more than ${MAX_REDIRECTS} redirects`);
        }
        const next = new URL(r.headers.location, target);
        if ((next.protocol !== 'https:' && next.protocol !== 'http:') || (next.protocol === 'http:' && new URL(target).protocol === 'https:' && !this.allowPrivate)) {
          throw failed(trace, `${what}: redirected to ${next} - not followed`);
        }
        if (cred && next.origin !== new URL(target).origin) {
          trace.warning(`${what}: the redirect is to another origin (${next.origin}): the ${cred.scheme === 'Bearer' ? 'token is' : 'user name and password are'} not sent there`);
          cred = null;
        }
        target = next.toString();
        continue;
      }
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      return { status: r.status, headers: r.headers, text, json };
    }
  }

  /** What an OperationOutcome says, briefly. */
  static outcomeText(json) {
    if (!isObject(json) || json.resourceType !== 'OperationOutcome' || !Array.isArray(json.issue)) {
      return '';
    }
    return json.issue.filter(isObject).map(i => str(i.details?.text) || str(i.diagnostics) || str(i.code)).filter(Boolean).slice(0, 3).join('; ');
  }

  /**
   * What the server's CapabilityStatement says about patients: {software, fhirVersion,
   * patient: boolean (it has Patient), search: boolean (it says it can search for them),
   * params: [{name, type, documentation}] (as the form offers them: common ones first;
   * the defaults when it doesn't say), summary: {type, instance, declared}}. Remembered for
   * CAPABILITY_KEEP_MS.
   * @returns {Promise<Object>} throws when there is no CapabilityStatement
   */
  async capability(base, trace, credentials = null, nowMs = Date.now()) {
    // kept per credentials (by their id - see credentialOf): a server can say different things to
    // different clients. Credentials with no id aren't kept
    const cred = credentialOf(credentials);
    const key = !cred ? base : cred.id ? `${base}#${cred.id}` : null;
    const kept = key ? this.capabilities.get(key) : null;
    if (kept && nowMs - kept.at < CAPABILITY_KEEP_MS) {
      trace.info(`The CapabilityStatement of ${base}, as read ${Math.round((nowMs - kept.at) / 1000)} s ago`);
      return kept.capability;
    }
    const r = await this.get(`${base}/metadata`, trace, 'CapabilityStatement', cred);
    if (r.status !== 200 || !isObject(r.json) || r.json.resourceType !== 'CapabilityStatement') {
      const why = r.status !== 200 ? `HTTP ${r.status}${SummaryFetcher.outcomeText(r.json) ? ` (${SummaryFetcher.outcomeText(r.json)})` : ''}` :
        isObject(r.json) ? `a ${str(r.json.resourceType) || 'resource with no resourceType'}` : 'not JSON';
      throw failed(trace, `${base}/metadata is not a CapabilityStatement: ${why}`);
    }
    const cs = r.json;
    const rest = (Array.isArray(cs.rest) ? cs.rest : []).filter(isObject).find(x => x.mode === 'server') || null;
    const patient = rest && Array.isArray(rest.resource) ? rest.resource.filter(isObject).find(x => x.type === 'Patient') : null;
    const interactions = new Set((Array.isArray(patient?.interaction) ? patient.interaction : []).filter(isObject).map(i => str(i.code)));
    const declared = (Array.isArray(patient?.searchParam) ? patient.searchParam : []).filter(isObject).filter(p => PARAM_NAME_RE.test(str(p.name)))
      .map(p => ({ name: p.name, type: str(p.type), documentation: str(p.documentation).substring(0, 300) }));
    const rank = (n) => (COMMON_PARAMS.includes(n) ? COMMON_PARAMS.indexOf(n) : COMMON_PARAMS.length);
    const params = (declared.length ? declared : DEFAULT_PARAMS).slice()
      .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name)).slice(0, MAX_SEARCH_PARAMS);
    // $summary: declared on Patient (type or instance), or on the system
    const ops = [...(Array.isArray(patient?.operation) ? patient.operation : []), ...(Array.isArray(rest?.operation) ? rest.operation : [])].filter(isObject);
    const summaryOp = ops.find(o => str(o.name).replace(/^\$/, '') === 'summary' || str(o.definition).startsWith('http://hl7.org/fhir/uv/ips/OperationDefinition/summary'));
    const capability = {
      software: [str(cs.software?.name), str(cs.software?.version)].filter(Boolean).join(' ') || str(cs.name) || '',
      fhirVersion: str(cs.fhirVersion),
      patient: !!patient,
      search: interactions.has('search-type'),
      declaredParams: declared.length > 0,
      params,
      summary: { declared: !!summaryOp, definition: summaryOp ? str(summaryOp.definition) : '' }
    };
    trace.ok(`${capability.software || 'The server'} (FHIR ${capability.fhirVersion || 'version not given'}): ` +
      (capability.patient ? `Patient${capability.search ? ', with search' : ', but no search'}${declared.length ? ` (${declared.length} search parameters)` : ''}` : 'no Patient') +
      `; $summary ${capability.summary.declared ? 'is declared' : 'is not declared'}`);
    if (this.capabilities.size >= MAX_CAPABILITIES) {
      this.capabilities.delete(this.capabilities.keys().next().value);
    }
    if (key) {
      this.capabilities.set(key, { at: nowMs, capability });
    }
    return capability;
  }

  /**
   * The search the form asks for: the parameters the capability offers that have a value
   * (others are left out), as [name, value] pairs.
   * @param {Object} capability
   * @param {Object} query - the request's query
   */
  static searchOf(capability, query) {
    const out = [];
    for (const p of capability.params) {
      const v = query[`p.${p.name}`];
      const value = typeof v === 'string' ? v.trim() : '';
      if (value) {
        out.push([p.name, value.substring(0, MAX_VALUE_LENGTH)]);
      }
    }
    return out;
  }

  /**
   * Search for patients: [base]/Patient?{search}&_count=20.
   * @returns {Promise<{patients: Array<Object>, total: number|null, more: boolean}>}
   */
  async searchPatients(base, search, trace, credentials = null) {
    const q = new URLSearchParams([...search, ['_count', String(SEARCH_COUNT)]]);
    const r = await this.get(`${base}/Patient?${q}`, trace, 'Patient search', credentials);
    if (r.status !== 200 || !isObject(r.json) || r.json.resourceType !== 'Bundle') {
      throw failed(trace, `The search failed: ${r.status !== 200 ? `HTTP ${r.status}` : 'the answer is not a Bundle'}` +
        (SummaryFetcher.outcomeText(r.json) ? ` (${SummaryFetcher.outcomeText(r.json)})` : ''));
    }
    const entries = (Array.isArray(r.json.entry) ? r.json.entry : []).filter(isObject).map(e => e.resource)
      .filter(x => isObject(x) && x.resourceType === 'Patient' && str(x.id));
    const patients = entries.slice(0, SEARCH_COUNT).map(patientSummary);
    const more = (Array.isArray(r.json.link) ? r.json.link : []).some(l => isObject(l) && l.relation === 'next');
    trace.ok(`${patients.length} patient${patients.length === 1 ? '' : 's'}` + (typeof r.json.total === 'number' ? ` of ${r.json.total}` : '') + (more ? ', and more' : ''));
    return { patients, total: typeof r.json.total === 'number' ? r.json.total : null, more };
  }

  /**
   * The patient's summary: [base]/Patient/[id]/$summary, or [base]/Patient/$summary?identifier=
   * when there is no id; with profile if given. The answer is the document (or a Parameters
   * with it as return).
   * @param {{id?: string, identifier?: string, profile?: string}} who
   * @returns {Promise<{state: 'ok'|'failed', message: string|null, documents: Array<{bundle: Object, ips: boolean}>, trace: Trace}>}
   */
  async summary(base, who, trace = new Trace(), credentials = null) {
    try {
      const q = new URLSearchParams();
      let url;
      if (str(who.id)) {
        url = `${base}/Patient/${encodeURIComponent(who.id)}/$summary`;
      } else if (str(who.identifier)) {
        url = `${base}/Patient/$summary`;
        q.set('identifier', who.identifier.substring(0, MAX_VALUE_LENGTH));
      } else {
        throw failed(trace, 'Which patient? There is no id or identifier');
      }
      if (str(who.profile)) {
        q.set('profile', who.profile.substring(0, MAX_VALUE_LENGTH));
      }
      const r = await this.get(q.toString() ? `${url}?${q}` : url, trace, '$summary', credentials);
      if (r.status !== 200) {
        throw failed(trace, `$summary failed: HTTP ${r.status}` + (SummaryFetcher.outcomeText(r.json) ? ` (${SummaryFetcher.outcomeText(r.json)})` : ''));
      }
      let bundle = r.json;
      if (isObject(bundle) && bundle.resourceType === 'Parameters') {
        const ret = (Array.isArray(bundle.parameter) ? bundle.parameter : []).find(p => isObject(p) && p.name === 'return');
        bundle = ret?.resource;
        trace.info('The answer is a Parameters: its return is the document');
      }
      if (!isObject(bundle) || bundle.resourceType !== 'Bundle') {
        throw failed(trace, `$summary did not return a Bundle${isObject(bundle) && str(bundle.resourceType) ? ` (it returned a ${bundle.resourceType})` : ''}`);
      }
      const ips = isIpsDocument(bundle);
      trace.add(ips ? 'ok' : 'warning', ips ? 'The answer is an IPS document' : 'The answer is a Bundle, but not an IPS document (a document Bundle whose Composition type is LOINC 60591-5)');
      return { state: 'ok', message: null, documents: [{ bundle, ips }], trace };
    } catch (e) {
      if (!e.traced) {
        trace.add('error', e.message);
      }
      return { state: 'failed', message: e.message, documents: [], trace };
    }
  }
}

module.exports = { SummaryFetcher, patientSummary, isIpsDocument, SEARCH_COUNT };
