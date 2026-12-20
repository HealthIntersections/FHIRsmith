//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A run of the IPA tests (International Patient Access, hl7.fhir.uv.ipa#1.1.0) against a FHIR R4
 * server, for one patient: the same shape of run as tester/engine.js's TestRun, which it is,
 * without making anything (IPA is read only: nothing is created, so nothing is cleaned up).
 *
 * The groups, in order:
 * - Server: the CapabilityStatement (FHIR R4, instantiates IPA, Patient), read without the
 *   token too; the SMART configuration (the capabilities IPA servers SHALL have); a request
 *   without the token refused (401, 403 or 404)
 * - Patient: read, conforms to ipa-patient, and the IPA search parameters
 * - each type of the patient's data (AllergyIntolerance, Condition, DocumentReference,
 *   Immunization, MedicationRequest, MedicationStatement, Observation): listed in the
 *   CapabilityStatement (SHOULD: a warning if not), searched by patient (every match the
 *   patient's), read, conforms to its IPA profile (with a note of the Must Support elements none
 *   of them has), and each IPA search parameter, with a value from the patient's own data. A
 *   type the patient has none of is skipped, and says so
 * - Referenced resources: the Medications, Practitioners and PractitionerRoles the patient's
 *   data refers to, read and validated
 * - Documents: DocumentReference/$docref with only the patient (the most current summary
 *   document), its DocumentReferences validated, the document fetched (and validated, as an IPS
 *   when it is one), and Patient/$summary (IPS: not something IPA asks for)
 *
 * Search outcomes (the design decisions of December 2026): a SHALL search parameter refused
 * (400, 404, 405, 422, 501) is a fail; a SHOULD or MAY one refused is a skip; one ignored (the
 * search found everything of the patient's, not only what matches) is a warning, or a fail for
 * SHALL; a match that doesn't have the value searched for, or isn't the patient's, is a fail.
 *
 * The FHIR validator checks the profiles (tester/validator-service.js: the IPA and IPS packages
 * loaded); without it, the conformance tests are errors.
 *
 * @module tester/ipa/run
 */

const { TestRun, outcomeText } = require('../engine');
const { FhirClient } = require('../client');
const { Capabilities } = require('../capabilities');
const m = require('./matching');
const P = require('./profiles');
const { withoutTrailingSlashes } = require('../../library/utils/utilities');
const { LOINC, SUMMARY_TYPES, isIpsDocument } = require('../../library/fhir/summary-documents');

// the most a run takes
const IPA_RUN_LIMIT_MS = 20 * 60 * 1000;
// the most of a type's resources fetched (and pages followed), validated, and read back
const MAX_RESOURCES = 200;
const MAX_PAGES = 20;
const MAX_VALIDATE = 50;
const MAX_READS = 5;
const MAX_REFERENCED = 10;
// what the messages list, at most
const MAX_LISTED = 10;
const REFUSED = [400, 404, 405, 422, 501];

/** A query string from [name, value] pairs */
function query(params) {
  return params.map(([n, v]) => `${encodeURIComponent(n)}=${encodeURIComponent(v)}`).join('&');
}

/** What a search was, for the messages */
function shown(type, params) {
  return `${type}?${params.map(([n, v]) => `${n}=${v}`).join('&')}`;
}

/** The resources of a type a search Bundle matched (not includes) */
function matched(bundle, type) {
  return (bundle.entry || []).filter(e => e && e.resource && e.resource.resourceType === type && (!e.search || !e.search.mode || e.search.mode === 'match'))
    .map(e => e.resource);
}

/** A list, at most MAX_LISTED, and how many more */
function list(items) {
  return items.slice(0, MAX_LISTED).join(', ') + (items.length > MAX_LISTED ? ` and ${items.length - MAX_LISTED} more` : '');
}

/** The profile's name, from its url */
function profileName(url) {
  return url.substring(url.lastIndexOf('/') + 1);
}

class IpaRun extends TestRun {
  /**
   * @param {Object} options - as TestRun's, and
   * @param {string} options.patient - the patient's id
   * @param {function(): Promise<Object>} options.validator - the running FHIR validator (fhir-validator-wrapper)
   * @param {Object} [options.smart] - when the run was authorized here with SMART App Launch
   *   (tester.js): { label, clientType, scope (asked for), token: { scope, patient, expires_in,
   *   obtained, refresh (whether there's a refresh token) }, idToken: { claims, problems } or null,
   *   exchanges (the authorization's, tokens left out) }
   * @param {function(Function): Promise<Object>} [options.refresh] - new tokens from the refresh
   *   token (onExchange records the requests); the token response
   */
  constructor(options) {
    super({ ...options, limitMs: options.limitMs || IPA_RUN_LIMIT_MS });
    this.patientId = options.patient;
    this.hasToken = !!options.token;
    this.smart = options.smart || null;
    this.refreshTokens = typeof options.refresh === 'function' ? options.refresh : null;
    this.validator = null;
    this.validatorProblem = null;
    // what the tests found: the patient, and each type's { resources, truncated, scope, unsupported }
    this.data = { patient: null, types: new Map(), docrefs: [] };
  }

  async run() {
    const limitMs = this.options.limitMs;
    const timer = setTimeout(() => this.cancel(`The run took more than ${Math.round(limitMs / 60000)} minutes`), limitMs);
    timer.unref();
    this.started = new Date();
    try {
      this.status('Reading the CapabilityStatement');
      let res;
      try {
        res = await this.client.get('metadata');
      } catch (e) {
        return this.finish('error', `The server didn't answer: ${e.message}`);
      }
      if (res.status !== 200 || !res.resource || res.resource.resourceType !== 'CapabilityStatement') {
        return this.finish('error', `GET [base]/metadata didn't return a CapabilityStatement (the answer was ${res.status}${res.resource ? ', a ' + res.resource.resourceType : ''}${outcomeText(res)})`);
      }
      this.cap = new Capabilities(res.resource);
      this.capabilityStatement = res.resource;
      const own = res.resource.implementation && res.resource.implementation.url;
      if (own) {
        this.client.alias(own);
      }
      this.serverBase = own && /^https?:\/\//.test(own) ? withoutTrailingSlashes(String(own)) : this.client.base;
      if (this.cap.release !== 'R4') {
        return this.finish('error', `IPA is a FHIR R4 specification, and the server is FHIR ${this.cap.fhirVersion || '(no fhirVersion)'}`);
      }
      if (!this.cap.format('json')) {
        return this.finish('error', 'The CapabilityStatement doesn\'t list JSON as a format: the tests are in JSON');
      }
      this.client.take();
      // a token that expired while the run waited: refreshed first (the SMART tests refresh again)
      if (this.smart && this.smart.token.expires_in && this.smart.token.refresh && this.refreshTokens &&
        Date.now() > this.smart.token.obtained + (Number(this.smart.token.expires_in) - 30) * 1000) {
        this.status('Refreshing the token');
        try {
          await this.refreshNow(() => {});
        } catch (e) {
          // the SMART tests say so; the rest go on with the token there is
        }
        this.client.take();
      }
      this.status('Starting the validator');
      try {
        this.validator = await this.options.validator();
      } catch (e) {
        this.validatorProblem = e.message;
      }
      for (const group of this.groups()) {
        for (const test of group.tests) {
          await this.runTest(group, test);
        }
      }
      return this.finish(this.controller.signal.aborted ? 'cancelled' : 'completed', this.controller.signal.aborted ? this.stopReason : null);
    } finally {
      clearTimeout(timer);
    }
  }

  /** The groups of tests, in order */
  groups() {
    return [
      { name: 'Server', tests: this.serverTests() },
      { name: 'SMART App Launch', tests: this.smartTests() },
      { name: 'Patient', tests: this.patientTests() },
      ...P.CLINICAL.map(def => ({ name: def.type, tests: this.clinicalTests(def) })),
      { name: 'Referenced resources', tests: P.REFERENCED.flatMap(def => this.referencedTests(def)) },
      { name: 'Documents', tests: this.documentTests() }
    ];
  }

  // ---- SMART App Launch ----

  /** Refresh the token, and use the new one from here on; the token response */
  async refreshNow(onExchange) {
    const t = await this.refreshTokens(onExchange);
    this.client.token = t.access_token;
    this.smart.token = { ...this.smart.token, obtained: Date.now(), expires_in: t.expires_in, refresh: true };
    return t;
  }

  /** A SMART request (token endpoint, issuer's keys), in a test's record, as the client's are */
  smartExchange(e) {
    this.client.exchanges.push({
      phase: this.client.phase,
      request: { method: e.method, url: e.url, headers: {}, body: e.request ? JSON.stringify(e.request, null, 2) : null },
      response: { status: e.status, headers: {}, body: e.response ? JSON.stringify(e.response, null, 2) : null }
    });
  }

  /**
   * What the run's SMART authorization showed: the launch, the patient in context, the scopes,
   * the id_token, and the refresh token (IPA's SMART capabilities, as a client sees them). A run
   * with a token given, not authorized here, skips them
   */
  smartTests() {
    const asked = (scope) => (this.smart.scope || '').split(/\s+/).includes(scope);
    const without = 'The run wasn\'t authorized here with SMART App Launch (a token was given): choose a known server or your own registration on the form to test it';
    const needSmart = (ctx) => {
      if (!this.smart) {
        ctx.skip(without);
      }
    };
    return [{
      name: 'A standalone launch (launch-standalone)',
      run: async (ctx) => {
        needSmart(ctx);
        for (const e of this.smart.exchanges || []) {
          this.smartExchange(e);
        }
        const capability = { public: 'client-public', asymmetric: 'client-confidential-asymmetric', symmetric: 'client-confidential-symmetric' }[this.smart.clientType];
        ctx.note(`Authorized as a ${this.smart.clientType === 'public' ? 'public' : `confidential ${this.smart.clientType}`} client (${capability}), with ${this.smart.label}; ` +
          `scopes asked for: ${this.smart.scope}`);
      }
    }, {
      name: 'The patient in context (context-standalone-patient)',
      run: async (ctx) => {
        needSmart(ctx);
        const patient = this.smart.token.patient;
        ctx.must(typeof patient === 'string' && patient, 'The token response has no patient: a standalone launch with launch/patient gives the patient chosen');
        if (patient !== this.patientId) {
          ctx.note(`The patient in context is ${patient}; the run tests ${this.patientId}, as asked`);
        }
      }
    }, {
      name: 'Patient scopes (permission-patient)',
      run: async (ctx) => {
        needSmart(ctx);
        const granted = String(this.smart.token.scope || '').split(/\s+/).filter(x => x);
        ctx.must(granted.length, 'The token response has no scope (SMART: it says what was granted)');
        const patientScopes = granted.filter(x => x.startsWith('patient/'));
        ctx.must(patientScopes.length, `None of the scopes granted is a patient scope: ${granted.join(' ')}`);
        const other = granted.filter(x => /^(user|system)\//.test(x));
        ctx.should(!other.length, `Granted scopes that weren't asked for, beyond the patient's data: ${other.join(' ')}`);
        ctx.note(`Granted: ${granted.join(' ')}`);
      }
    }, {
      name: 'OpenID Connect (sso-openid-connect)',
      run: async (ctx) => {
        needSmart(ctx);
        if (!asked('openid')) {
          ctx.skip('openid wasn\'t asked for');
        }
        const t = this.smart.idToken;
        ctx.must(t, 'openid was asked for, and the token response has no id_token');
        ctx.must(!t.problems.length, t.problems.join('; '));
        if (asked('fhirUser')) {
          const fhirUser = t.claims && t.claims.fhirUser;
          ctx.must(typeof fhirUser === 'string' && fhirUser, 'fhirUser was asked for, and the id_token has no fhirUser claim');
          const target = m.targetOf({ reference: fhirUser }, ['Patient', 'Practitioner', 'PractitionerRole', 'RelatedPerson', 'Person'], this.serverBase);
          if (target) {
            const res = await this.client.get(`${target.type}/${target.id}`);
            ctx.should(res.status === 200, `The fhirUser (${fhirUser}) can't be read with the token (${res.status})`);
          } else {
            ctx.note(`The fhirUser (${fhirUser}) isn't on this server, so it wasn't read`);
          }
        }
      }
    }, {
      name: 'Refreshing the token (permission-offline)',
      run: async (ctx) => {
        needSmart(ctx);
        if (!asked('offline_access')) {
          ctx.skip('offline_access wasn\'t asked for');
        }
        ctx.must(this.smart.token.refresh, 'offline_access was asked for, and the token response has no refresh_token');
        let t;
        try {
          t = await this.refreshNow(e => this.smartExchange(e));
        } catch (e) {
          ctx.fail(`The refresh didn't work: ${e.message}`);
        }
        ctx.must(t.access_token, 'The refresh gave no access_token');
        const res = await this.client.get(`Patient/${encodeURIComponent(this.patientId)}`);
        ctx.status(res, 200, 'Reading the patient with the refreshed token');
      }
    }];
  }

  // ---- helpers ----

  /**
   * A search, every page (at most MAX_PAGES, and MAX_RESOURCES matches)
   * @returns {Promise<{refused: string|null, resources: Object[], truncated: boolean, bundle: Object}>}
   *   refused: why, when the server refused the search
   */
  async searchAll(ctx, type, params) {
    const what = `Searching ${shown(type, params)}`;
    const res = await this.client.get(`${type}?${query(params)}`);
    if (REFUSED.includes(res.status)) {
      return { refused: `${res.status}${outcomeText(res)}`, resources: [], truncated: false, bundle: null };
    }
    ctx.status(res, 200, what);
    const first = ctx.body(res, 'Bundle', what);
    ctx.must(first.type === 'searchset', `${what}: the Bundle is a ${first.type}, not a searchset`);
    ctx.should((first.link || []).some(l => l.relation === 'self'), `${what}: the search Bundle has no self link`);
    const resources = matched(first, type);
    let bundle = first;
    let truncated = false;
    for (let n = 1; ; n++) {
      const next = (bundle.link || []).find(l => l.relation === 'next');
      if (!next || !next.url) {
        break;
      }
      if (n >= MAX_PAGES || resources.length >= MAX_RESOURCES) {
        truncated = true;
        break;
      }
      const r = await this.client.get(next.url);
      ctx.status(r, 200, `${what}: the next page`);
      bundle = ctx.body(r, 'Bundle', `${what}: the next page`);
      resources.push(...matched(bundle, type));
    }
    if (resources.length > MAX_RESOURCES) {
      resources.length = MAX_RESOURCES;
      truncated = true;
    }
    return { refused: null, resources, truncated, bundle: first };
  }

  /**
   * Validate resources against their profiles: an error in any is a fail (the issues are listed);
   * at most MAX_VALIDATE are validated
   * @param {Object} ctx
   * @param {Object[]} resources
   * @param {function(Object): string[]} profilesOf
   * @param {string} what - for the message
   */
  async validateAll(ctx, resources, profilesOf, what) {
    if (!this.validator) {
      throw new Error(`The FHIR validator isn't available${this.validatorProblem ? ': ' + this.validatorProblem : ''}`);
    }
    const some = resources.slice(0, MAX_VALIDATE);
    if (resources.length > some.length) {
      ctx.note(`${some.length} of the ${resources.length} were validated`);
    }
    const errors = [];
    let warnings = 0;
    let bad = 0;
    for (const r of some) {
      const profiles = profilesOf(r);
      let oo;
      try {
        oo = await this.validator.validate(r, { profiles });
      } catch (e) {
        throw new Error(`The validator failed: ${e.message}`);
      }
      const issues = (oo && Array.isArray(oo.issue)) ? oo.issue : [];
      const errs = issues.filter(i => i && (i.severity === 'error' || i.severity === 'fatal'));
      warnings += issues.filter(i => i && i.severity === 'warning').length;
      if (errs.length) {
        bad++;
        for (const i of errs) {
          const where = (i.expression && i.expression[0]) || (i.location && i.location[0]) || '';
          errors.push(`${r.resourceType}${r.id ? '/' + r.id : ''}${where ? ' ' + where : ''}: ${(i.details && i.details.text) || i.diagnostics || i.code}`);
        }
      }
    }
    if (warnings) {
      ctx.note(`The validator gave ${warnings} warning${warnings === 1 ? '' : 's'} (not counted against the server)`);
    }
    ctx.must(!errors.length, `${bad} of the ${some.length} ${what} ${bad === 1 ? 'doesn\'t' : 'don\'t'} conform:\n${errors.slice(0, 20).join('\n')}` +
      (errors.length > 20 ? `\n... and ${errors.length - 20} more errors` : ''));
  }

  /** A note of the Must Support elements none of the resources has */
  mustSupportNote(ctx, resources, paths, type) {
    const missing = paths.filter(p => !resources.some(r => m.valuesAt(r, p).length > 0));
    if (missing.length) {
      ctx.note(`Must Support elements no ${type} here has (allowed, when the server has no data for them): ${missing.join(', ')}`);
    }
  }

  /** The patient's resources of a type (once searched), or a skip */
  dataOf(ctx, type) {
    const d = this.data.types.get(type);
    if (!d || d.unsupported) {
      ctx.skip(d && d.unsupported ? d.unsupported : `${type} wasn't searched`);
    }
    if (!d.resources.length) {
      ctx.skip(`The patient has no ${type}: nothing to test`);
    }
    return d;
  }

  // ---- the server ----

  serverTests() {
    return [{
      name: 'The CapabilityStatement says the server is an IPA server',
      run: async (ctx) => {
        const inst = (this.capabilityStatement.instantiates || []).map(u => String(u).split('|')[0]);
        ctx.must(inst.some(u => P.IPA_CAPABILITY_STATEMENTS.includes(u)),
          `The CapabilityStatement doesn't instantiate the IPA CapabilityStatement (${P.IPA_CAPABILITY_STATEMENTS[0]}): that is how a server declares conformance to IPA` +
          (inst.length ? ` (it instantiates ${inst.join(', ')})` : ''));
        ctx.must(this.cap.hasType('Patient'), 'The CapabilityStatement doesn\'t list Patient, which IPA servers SHALL support');
        for (const code of ['read', 'search-type']) {
          ctx.must(this.cap.interaction('Patient', code), `The CapabilityStatement doesn't list ${code} for Patient, which IPA servers SHALL support`);
        }
        for (const p of P.PATIENT.params.filter(x => x.expectation === 'SHALL')) {
          ctx.should(this.cap.searchParam('Patient', p.name), `The CapabilityStatement doesn't list the Patient search parameter ${p.name}, which IPA servers SHALL support`);
        }
        ctx.should(this.cap.operation('docref', 'DocumentReference'), 'The CapabilityStatement doesn\'t list $docref for DocumentReference, which IPA servers SHALL support');
      }
    }, {
      name: 'The CapabilityStatement, without the token',
      run: async (ctx) => {
        const res = await this.client.get('metadata', { anonymous: true });
        ctx.status(res, 200, 'Reading the CapabilityStatement without the token (IPA: it is available to unauthenticated clients)');
        ctx.body(res, 'CapabilityStatement', 'Reading the CapabilityStatement without the token');
        if (!this.hasToken) {
          ctx.note('No token was given, so every request of this run is made without one');
        }
      }
    }, {
      name: 'The SMART configuration',
      run: async (ctx) => {
        const res = await this.client.get('.well-known/smart-configuration', { anonymous: true, accept: 'application/json' });
        ctx.status(res, 200, 'Reading [base]/.well-known/smart-configuration without the token (IPA: it is available to unauthenticated clients)');
        ctx.must(!res.parseError && res.resource && typeof res.resource === 'object' && !Array.isArray(res.resource),
          `The SMART configuration isn't a JSON object${res.parseError ? ': ' + res.parseError : ''}`);
        const c = res.resource;
        for (const k of ['authorization_endpoint', 'token_endpoint']) {
          ctx.must(typeof c[k] === 'string' && c[k], `The SMART configuration has no ${k}`);
        }
        const has = Array.isArray(c.capabilities) ? c.capabilities : [];
        const missing = P.SMART_CAPABILITIES.filter(x => !has.includes(x));
        ctx.must(!missing.length, `The SMART configuration doesn't list these capabilities, which IPA servers SHALL support: ${missing.join(', ')}`);
      }
    }, {
      name: 'Requests without the token are refused',
      run: async (ctx) => {
        if (!this.hasToken) {
          ctx.skip('No token was given: there is no telling what the token would allow that a request without it wouldn\'t');
        }
        const res = await this.client.get(`Patient/${encodeURIComponent(this.patientId)}`, { anonymous: true });
        ctx.must([401, 403, 404].includes(res.status), `Reading the patient without the token: the server answered ${res.status}, and IPA servers SHALL refuse an ` +
          'unauthorized request with 401, 403 or 404');
      }
    }];
  }

  // ---- the patient ----

  patientTests() {
    const def = P.PATIENT;
    const tests = [{
      name: 'Read the patient',
      run: async (ctx) => {
        const what = `Reading Patient/${this.patientId}`;
        const res = ctx.status(await this.client.get(`Patient/${encodeURIComponent(this.patientId)}`), 200, what);
        const p = ctx.body(res, 'Patient', what);
        ctx.must(p.id === this.patientId, `${what}: the Patient's id is ${p.id}`);
        this.data.patient = p;
      }
    }, {
      name: `The patient conforms to ${profileName(def.profile)}`,
      run: async (ctx) => {
        const p = this.patientOrSkip(ctx);
        this.mustSupportNote(ctx, [p], def.mustSupport, 'Patient');
        await this.validateAll(ctx, [p], () => [def.profile], 'Patients');
      }
    }];
    for (const param of def.params) {
      tests.push({
        name: `Search by ${param.name} (${param.expectation})`,
        run: async (ctx) => {
          const p = this.patientOrSkip(ctx);
          const s = this.searchFor(param, p);
          if (!s) {
            ctx.skip(`The patient has no ${Array.isArray(param.path) ? param.from : param.path} to search by`);
          }
          const r = await this.searchAll(ctx, 'Patient', s.params);
          const what = shown('Patient', s.params);
          if (r.refused) {
            if (param.expectation === 'SHALL') {
              ctx.fail(`${what} was refused (${r.refused}): IPA servers SHALL support the ${param.name} search parameter on Patient`);
            }
            ctx.skip(`The server refused ${what} (${r.refused}): IPA says ${param.expectation} for this search parameter`);
          }
          ctx.must(r.resources.some(x => x.id === p.id), `${what} didn't find the patient`);
          const wrong = r.resources.filter(x => !s.matches(x)).map(x => `Patient/${x.id}`);
          ctx.must(!wrong.length, `${what} found Patients that don't match: ${list(wrong)}`);
        }
      });
    }
    return tests;
  }

  patientOrSkip(ctx) {
    if (!this.data.patient) {
      ctx.skip('The patient couldn\'t be read');
    }
    return this.data.patient;
  }

  /**
   * A search for a parameter, with a value from a resource: { params, matches(resource) }, or null
   * when the resource has no value for it
   */
  searchFor(param, r) {
    if (param.type === 'id') {
      return { params: [['_id', r.id]], matches: (x) => x.id === r.id };
    }
    if (param.type === 'identifier') {
      const id = (r.identifier || []).find(i => i && typeof i.value === 'string' && i.value);
      if (!id) {
        return null;
      }
      const value = id.system ? `${id.system}|${id.value}` : id.value;
      return { params: [[param.name, value]], matches: (x) => (x.identifier || []).some(i => i && i.value === id.value && (!id.system || i.system === id.system)) };
    }
    const values = m.valuesAt(r, param.path);
    if (param.type === 'token') {
      const token = m.tokenFrom(values, { codeOnly: param.codeOnly });
      return token === null ? null : { params: [[param.name, token]], matches: (x) => m.tokenMatches(m.valuesAt(x, param.path), token) };
    }
    if (param.type === 'date') {
      const d = m.dateSearchFrom(param.name, values);
      return d && { params: d.params, matches: (x) => m.dateMatches(m.valuesAt(x, param.path), d.range) };
    }
    if (param.type === 'string') {
      const v = m.valuesAt(r, param.from || param.path).find(x => typeof x === 'string' && x.trim());
      return v === undefined ? null : { params: [[param.name, v]], matches: (x) => m.stringMatches(m.valuesAt(x, param.path), v) };
    }
    return null;
  }

  // ---- the patient's data ----

  /**
   * Whose the references (a resource's subject) say it is: 'yes' (the patient, here), 'elsewhere' (only
   * Patient/[the id] on another base) or 'no'
   */
  whose(refs) {
    const bases = [...new Set([this.serverBase, this.client.base].filter(Boolean))];
    const kinds = refs.map(ref => m.refersTo(ref, 'Patient', this.patientId, bases));
    return kinds.includes('yes') ? 'yes' : kinds.includes('elsewhere') ? 'elsewhere' : 'no';
  }

  /** The warning for resources whose subject is Patient/[the id] on another server's base */
  elsewhereMessage(what, type, path, resources) {
    const refs = [...new Set(resources.flatMap(x => m.valuesAt(x, path)).map(r => (r && typeof r === 'object' ? r.reference : r))
      .filter(r => typeof r === 'string' && m.refersTo(r, 'Patient', this.patientId, []) === 'elsewhere'))];
    return `${what} found ${type} whose ${path} is Patient/${this.patientId} at another address (${list(refs)}), not ${this.serverBase}: ` +
      `the test can't tell whether that's this patient (${list(resources.map(x => `${type}/${x.id}`))})`;
  }

  clinicalTests(def) {
    const type = def.type;
    const pid = this.patientId;
    const owned = (r) => this.whose(m.valuesAt(r, def.subject)) === 'yes';
    // (the patient's id on another base: a warning, once, in the search by patient)
    const elsewhere = (r) => this.whose(m.valuesAt(r, def.subject)) === 'elsewhere';
    const tests = [{
      name: 'In the CapabilityStatement',
      run: async (ctx) => {
        if (!ctx.should(this.cap.hasType(type), `The CapabilityStatement doesn't list ${type}, which IPA servers SHOULD support`)) {
          return;
        }
        for (const code of ['read', 'search-type']) {
          ctx.should(this.cap.interaction(type, code), `The CapabilityStatement doesn't list ${code} for ${type}`);
        }
        for (const p of [{ name: 'patient', expectation: def.patient }, ...def.params].filter(x => x.expectation !== 'MAY')) {
          ctx.should(this.cap.searchParam(type, p.name), `The CapabilityStatement doesn't list the ${type} search parameter ${p.name} (IPA: ${p.expectation})`);
        }
      }
    }, {
      name: `Search by patient (${def.patient})`,
      run: async (ctx) => {
        const d = { resources: [], truncated: false, scope: null, unsupported: null };
        this.data.types.set(type, d);
        let scope = [['patient', pid]];
        let r = await this.searchAll(ctx, type, scope);
        if (r.refused && def.patient !== 'SHALL') {
          // (patient is only MAY: subject, FHIR's own, is what the search is then made by)
          ctx.note(`${shown(type, scope)} was refused (${r.refused}): IPA says ${def.patient} for it, so the searches are by subject`);
          scope = [['subject', `Patient/${pid}`]];
          r = await this.searchAll(ctx, type, scope);
        }
        if (r.refused) {
          if (!this.cap.hasType(type)) {
            d.unsupported = `The server doesn't support ${type}: it isn't in the CapabilityStatement, and ${shown(type, scope)} was refused (${r.refused})`;
            ctx.skip(d.unsupported);
          }
          d.unsupported = `${shown(type, scope)} was refused (${r.refused})`;
          if (def.patient === 'SHALL') {
            ctx.fail(`${d.unsupported}: IPA servers SHALL support searching ${type} by patient`);
          }
          ctx.skip(`${d.unsupported}: IPA says ${def.patient} for searching ${type} by patient`);
        }
        d.scope = scope;
        d.resources = r.resources;
        d.truncated = r.truncated;
        const others = r.resources.filter(x => !owned(x) && !elsewhere(x)).map(x => `${type}/${x.id}`);
        ctx.must(!others.length, `${shown(type, scope)} found ${type} that aren't the patient's (by ${def.subject}): ${list(others)}`);
        ctx.should(!r.resources.some(elsewhere), this.elsewhereMessage(shown(type, scope), type, def.subject, r.resources.filter(elsewhere)));
        if (!r.resources.length) {
          ctx.skip(`The patient has no ${type} on the server: nothing more of ${type} can be tested`);
        }
        ctx.note(`${r.resources.length}${r.truncated ? ' (at least: not every page was read)' : ''} ${type} found`);
      }
    }, {
      name: 'Read',
      run: async (ctx) => {
        const d = this.dataOf(ctx, type);
        for (const r of d.resources.slice(0, MAX_READS)) {
          const what = `Reading ${type}/${r.id}`;
          const x = ctx.body(ctx.status(await this.client.get(`${type}/${encodeURIComponent(r.id)}`), 200, what), type, what);
          ctx.must(x.id === r.id, `${what}: its id is ${x.id}`);
        }
      }
    }, {
      name: `Conforms to ${profileName(def.profile)}`,
      run: async (ctx) => {
        const d = this.dataOf(ctx, type);
        this.mustSupportNote(ctx, d.resources, def.mustSupport, type);
        await this.validateAll(ctx, d.resources, (r) => [def.profile, ...(def.extraProfiles ? def.extraProfiles(r) : [])], `${type} resources`);
      }
    }];
    for (const param of def.params) {
      tests.push({
        name: `Search by patient and ${param.name} (${param.expectation})`,
        run: async (ctx) => {
          const d = this.dataOf(ctx, type);
          let source = null;
          let s = null;
          for (const r of d.resources) {
            s = this.searchFor(param, r);
            if (s) {
              source = r;
              break;
            }
          }
          if (!s) {
            const path = Array.isArray(param.path) ? param.path.join(' or ') : param.path;
            // a value that can't be searched by: a code with only text, a date with only a year...
            const unusable = d.resources.some(r => m.valuesAt(r, param.path).length);
            ctx.skip(unusable
              ? `No ${type} of the patient's has a ${path} that can be searched by (${param.type === 'token' ? 'a code: these have only text' : 'these are too imprecise'}), so there is no value to search by`
              : `No ${type} of the patient's has ${path}, so there is no value to search by`);
          }
          const params = [...d.scope, ...s.params];
          const what = shown(type, params);
          const r = await this.searchAll(ctx, type, params);
          if (r.refused) {
            if (param.expectation === 'SHALL') {
              ctx.fail(`${what} was refused (${r.refused}): IPA servers SHALL support the ${param.name} search parameter on ${type}`);
            }
            ctx.skip(`The server refused ${what} (${r.refused}): IPA says ${param.expectation} for this search parameter`);
          }
          ctx.must(r.resources.some(x => x.id === source.id), `${what} didn't find ${type}/${source.id}, which has that ${param.name}`);
          const wrong = r.resources.filter(x => !s.matches(x) || !(owned(x) || elsewhere(x))).map(x => `${type}/${x.id}`);
          if (!wrong.length) {
            return;
          }
          const all = new Set(d.resources.map(x => x.id));
          const expected = d.resources.filter(x => s.matches(x)).length;
          if (!d.truncated && r.resources.length === all.size && r.resources.every(x => all.has(x.id)) && expected < all.size) {
            const message = `${what} found all ${all.size} of the patient's ${type}, as if the server ignored ${param.name} (a server that doesn't support a search parameter SHALL refuse it)`;
            if (param.expectation === 'SHALL') {
              ctx.fail(message);
            }
            ctx.should(false, message);
            return;
          }
          ctx.fail(`${what} found ${type} that don't match it, or aren't the patient's: ${list(wrong)}`);
        }
      });
    }
    return tests;
  }

  // ---- what the patient's data refers to ----

  referencedTests(def) {
    const type = def.type;
    const targets = () => {
      const seen = new Map();
      const sources = [['Patient', this.data.patient ? [this.data.patient] : []],
        ...[...this.data.types.entries()].map(([t, d]) => [t, d.resources])];
      for (const [t, resources] of sources) {
        for (const p of def.from[t] || []) {
          for (const r of resources) {
            for (const ref of m.valuesAt(r, p)) {
              const target = m.targetOf(ref, [type], this.serverBase);
              if (target && !seen.has(target.id)) {
                seen.set(target.id, target);
              }
            }
          }
        }
      }
      return [...seen.values()];
    };
    return [{
      name: `${type}: in the CapabilityStatement`,
      run: async (ctx) => {
        if (!targets().length) {
          ctx.skip(`None of the patient's data refers to a ${type} on the server`);
        }
        if (ctx.should(this.cap.hasType(type), `The patient's data refers to ${type}, and the CapabilityStatement doesn't list it, which IPA servers SHOULD support`)) {
          ctx.should(this.cap.interaction(type, 'read'), `The CapabilityStatement doesn't list read for ${type}`);
        }
      }
    }, {
      name: `${type}: read what the patient's data refers to, and conforms to ${profileName(def.profile)}`,
      run: async (ctx) => {
        const all = targets();
        if (!all.length) {
          ctx.skip(`None of the patient's data refers to a ${type} on the server`);
        }
        const some = all.slice(0, MAX_REFERENCED);
        if (all.length > some.length) {
          ctx.note(`${some.length} of the ${all.length} referred to were read`);
        }
        const resources = [];
        for (const t of some) {
          const what = `Reading ${type}/${t.id}`;
          const x = ctx.body(ctx.status(await this.client.get(`${type}/${encodeURIComponent(t.id)}`), 200, what), type, what);
          resources.push(x);
        }
        this.mustSupportNote(ctx, resources, def.mustSupport, type);
        await this.validateAll(ctx, resources, () => [def.profile], `${type} resources`);
      }
    }];
  }

  // ---- documents ----

  documentTests() {
    const pid = this.patientId;
    const docrefDef = P.CLINICAL.find(d => d.type === 'DocumentReference');
    return [{
      name: 'DocumentReference/$docref for the patient (SHALL)',
      run: async (ctx) => {
        const params = [['patient', pid]];
        const what = `DocumentReference/$docref?${query(params)}`;
        const res = await this.client.get(`DocumentReference/$docref?${query(params)}`);
        if (REFUSED.includes(res.status)) {
          ctx.fail(`${what} was refused (${res.status}${outcomeText(res)}): IPA servers SHALL support $docref`);
        }
        ctx.status(res, 200, what);
        const bundle = ctx.body(res, 'Bundle', what);
        ctx.must(bundle.type === 'searchset', `${what}: the Bundle is a ${bundle.type}, not a searchset`);
        const docs = matched(bundle, 'DocumentReference');
        const others = docs.filter(x => this.whose(m.valuesAt(x, 'subject')) === 'no').map(x => `DocumentReference/${x.id}`);
        ctx.must(!others.length, `${what} returned DocumentReferences that aren't the patient's: ${list(others)}`);
        const away = docs.filter(x => this.whose(m.valuesAt(x, 'subject')) === 'elsewhere');
        ctx.should(!away.length, this.elsewhereMessage(what, 'DocumentReference', 'subject', away));
        ctx.must(docs.length > 0, `${what} returned no DocumentReference: with only the patient, the server SHALL return a reference to the patient's most current summary document`);
        this.data.docrefs = docs;
        ctx.note(`${docs.length} DocumentReference${docs.length === 1 ? '' : 's'} returned`);
      }
    }, {
      name: `The DocumentReferences $docref returned conform to ${profileName(docrefDef.profile)}`,
      run: async (ctx) => {
        if (!this.data.docrefs.length) {
          ctx.skip('$docref returned no DocumentReferences');
        }
        await this.validateAll(ctx, this.data.docrefs, () => [docrefDef.profile], 'DocumentReferences');
      }
    }, {
      name: 'Fetch the summary document',
      run: async (ctx) => {
        const docs = this.data.docrefs;
        if (!docs.length) {
          ctx.skip('$docref returned no DocumentReferences');
        }
        const isSummary = (d) => m.valuesAt(d, 'type').flatMap(m.codingsOf).some(c => c.system === LOINC && SUMMARY_TYPES.includes(c.code));
        const doc = docs.find(isSummary) || docs[0];
        if (!isSummary(doc)) {
          ctx.note(`No DocumentReference $docref returned has a summary type (LOINC ${SUMMARY_TYPES.join(' or ')}): DocumentReference/${doc.id} is the one fetched`);
        }
        const att = m.valuesAt(doc, 'content.attachment').find(a => a && (a.url || a.data));
        ctx.must(att, `DocumentReference/${doc.id} has no attachment with a url or data`);
        const content = await this.fetchAttachment(ctx, att, `DocumentReference/${doc.id}`);
        await this.checkDocument(ctx, content, `The document DocumentReference/${doc.id} refers to`);
      }
    }, {
      name: 'Patient/$summary (IPS: not required by IPA)',
      run: async (ctx) => {
        const what = `Patient/${pid}/$summary`;
        const res = await this.client.get(`Patient/${encodeURIComponent(pid)}/$summary`);
        if (REFUSED.includes(res.status)) {
          ctx.skip(`The server refused ${what} (${res.status}${outcomeText(res)}): IPA doesn't ask for it`);
        }
        ctx.status(res, 200, what);
        let bundle = res.resource;
        if (bundle && bundle.resourceType === 'Parameters') {
          const ret = (bundle.parameter || []).find(p => p && p.name === 'return');
          bundle = ret && ret.resource;
        }
        ctx.must(bundle && bundle.resourceType === 'Bundle', `${what} didn't return a Bundle`);
        await this.checkDocument(ctx, { contentType: 'application/fhir+json', json: bundle }, what);
      }
    }];
  }

  /**
   * An attachment's content: its data, or what its url gives (on this server with the token,
   * elsewhere without it, through the SSRF guard): { contentType, json (a FHIR resource, when
   * it is one), size }
   */
  async fetchAttachment(ctx, att, what) {
    if (att.data) {
      const buf = Buffer.from(att.data, 'base64');
      return this.content(att.contentType, buf);
    }
    let url;
    try {
      url = new URL(att.url, this.client.base + '/').toString();
    } catch (e) {
      ctx.fail(`${what}: the attachment's url (${att.url}) isn't a URL`);
    }
    const scheme = new URL(url).protocol;
    if (scheme !== 'http:' && scheme !== 'https:') {
      ctx.fail(`${what}: the attachment's url (${String(att.url).substring(0, 100)}) is a ${scheme} URL: a client can only fetch the document with http or https`);
    }
    const onServer = url.startsWith(this.client.base + '/') || this.client.aliases.some(a => url.startsWith(a + '/')) || new URL(url).origin === this.client.origin;
    const accept = att.contentType || '*/*';
    let res;
    if (onServer) {
      res = await this.client.get(url, { accept });
    } else {
      ctx.note(`The document is on another server (${new URL(url).origin}): the token isn't sent there`);
      const other = new FhirClient({ base: new URL(url).origin, allowPrivate: this.options.allowPrivate, signal: this.controller.signal });
      try {
        res = await other.get(url, { accept });
      } finally {
        this.client.exchanges.push(...other.take());
      }
    }
    ctx.status(res, 200, `${what}: fetching the document (${url})`);
    // a FHIR server's Binary, as a resource (when the Accept is a FHIR one)
    if (res.resource && res.resource.resourceType === 'Binary' && typeof res.resource.data === 'string') {
      return this.content(res.resource.contentType, Buffer.from(res.resource.data, 'base64'));
    }
    const ct = String(res.headers['content-type'] || '').split(';')[0].trim();
    if (att.contentType) {
      ctx.should(ct === String(att.contentType).split(';')[0].trim(), `${what}: the document came back as ${ct || 'no content type'}, and the attachment says ${att.contentType}`);
    }
    return this.content(ct || att.contentType, res.data);
  }

  /** Content as checkDocument takes it */
  content(contentType, buf) {
    const ct = String(contentType || '').split(';')[0].trim().toLowerCase();
    let json = null;
    if (/json/.test(ct)) {
      try {
        json = JSON.parse(buf.toString('utf8'));
      } catch (e) {
        json = null;
      }
    }
    return { contentType: ct, json, size: buf.length };
  }

  /** A document: a FHIR document Bundle is validated (as an IPS, when it is one); anything else is noted */
  async checkDocument(ctx, content, what) {
    const b = content.json;
    if (!b || b.resourceType !== 'Bundle') {
      ctx.note(`${what} is ${content.contentType || 'of no stated type'}${content.size !== undefined ? ` (${content.size} bytes)` : ''}, not a FHIR Bundle: it isn't validated here`);
      return;
    }
    ctx.must(b.type === 'document', `${what} is a Bundle of type ${b.type}, not a document`);
    const ips = isIpsDocument(b);
    ctx.note(ips ? `${what} is an IPS document: validated against ${profileName(P.IPS_BUNDLE)}` : `${what} is a FHIR document, but not an IPS (its Composition's type isn't LOINC 60591-5)`);
    await this.validateAll(ctx, [b], () => (ips ? [P.IPS_BUNDLE] : []), 'documents');
  }
}

module.exports = { IpaRun, IPA_RUN_LIMIT_MS, MAX_RESOURCES, matched, isIpsDocument };
