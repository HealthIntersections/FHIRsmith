//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The processing pipeline: what happens to an IPS document once it has been received.
 * One process works through the queue (ips.js: processQueue), and runs these steps over
 * each document, in this order:
 *
 *   0. signatures    check the document's signatures (signatures.js), with the server's key store (signature-keys.js)
 *   1. nationality   which nation the document is from, as far as it says (nationality.js)
 *   2. analysis      look at each resource and section for what a reader should know (analysis.js)
 *   3. translate     translate CodeableConcepts that fail the terminology check to codes that pass it
 *   4. narrative     generate the narrative with the IPS presenter (presenter.js), into the analysed copy
 *   5. validation    validate the (translated) document with the FHIR validator (fhir-validator-wrapper)
 *   6. national      validate it against each national profile (the national IGs' profiles on Bundle)
 *   7. terminology   check each CodeableConcept against the value sets for international exchange
 *   8. piqi          measure the quality of the document with PIQI                        (not yet)
 *   9. profiles      check the document against each clinical profile (profiles.js)
 *  10. ai            assess the document for consistency and its terminology with an AI service (ai-client.js)
 *  11. reports       run the document through every report's ViewDefinition, into the report tables (reports.js)
 *
 * Each step is { name, run(row, project, module) -> result }. A step keeps what it finds in
 * one of two places: as a result stored against the document (store.saveResult - the
 * validation outcome), or written into row.analysed, a second copy of the document that
 * the steps adorn with extensions (the terminology check); the master document is never
 * changed. A step that throws marks the document 'error' with its message and stops the
 * pipeline; a step that returns normally gives a note for the document's status line.
 * Steps not yet written are simply not in the list.
 *
 * @module ips/pipeline
 */

const { terminologyOf } = require('./terminology');
const { isHl7System } = require('./ips-valuesets');
const { Presenter } = require('./presenter');
const { removePatientNotes, patientNotesMarkdown, PATIENT_COMMENT_MAX } = require('./patient-comments');

// who wrote a patient comment read from the document's own patient notes section
const PATIENT_NOTES_SOURCE = 'the document\'s patient notes section';
const ai = require('./ai-client');
const { FHIRPathEngine } = require('../library/fhir/fhirpath/fhirpath-engine');
const { Element } = require('../library/fhir/element-model');
const { sharedUcumService } = require('../tx/library/ucum-service');
const { checkNarrative } = require('../library/fhir/narrative-check');
const { analysisStep } = require('./analysis');
const { nationalityStep } = require('./nationality');
const signatures = require('./signatures');
const { KeyStoreKeyProvider } = require('./signature-keys');

const IPS_BUNDLE_PROFILE = 'http://hl7.org/fhir/uv/ips/StructureDefinition/Bundle-uv-ips';
const VALIDATE_TIMEOUT_MS = 120000;

// the extension the terminology check leaves on each CodeableConcept in the analysed copy
const CHECK_EXTENSION = 'http://healthintersections.com.au/fhirsmith/StructureDefinition/ips-valueset-check';
// its result codes
const CHECK_RESULTS = ['in', 'international', 'not-in', 'no-codes', 'unknown'];
// what the check says of a concept with no codings (before 'no-codes', it was a 'not-in' with this message)
const NO_CODINGS = 'The concept has no codings';
// the extension the translate step leaves on each Coding it adds: where it came from
const TRANSLATION_EXTENSION = 'http://healthintersections.com.au/fhirsmith/StructureDefinition/ips-translation';
// how the step marks a Coding's extension list, so a resubmitted analysed copy can be cleaned
const OUR_EXTENSIONS = new Set([CHECK_EXTENSION, TRANSLATION_EXTENSION]);
// the most terminology-server questions asked for one document; beyond it, concepts are
// left unknown. A document is the submitter's, and each question carries a value set
const MAX_CHECKS_PER_DOCUMENT = 2000;
// answers remembered across documents
const MAX_CACHED_ANSWERS = 20000;
// the most notes kept from one $translate answer (its issues: why each map gave no translation), and how long each can be
const MAX_TRANSLATE_NOTES = 20;
const MAX_NOTE_LENGTH = 1000;

/** The counts of an OperationOutcome's issues, by severity. */
function issueCounts(outcome) {
  const counts = { fatal: 0, error: 0, warning: 0, information: 0 };
  for (const i of Array.isArray(outcome?.issue) ? outcome.issue : []) {
    if (i && typeof i.severity === 'string' && counts[i.severity] !== undefined) {
      counts[i.severity]++;
    }
  }
  return counts;
}

/** "2 errors, 5 warnings" / "no issues" */
function issueSummary(counts) {
  const parts = [];
  const word = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
  if (counts.fatal) {
    parts.push(word(counts.fatal, 'fatal error'));
  }
  if (counts.error) {
    parts.push(word(counts.error, 'error'));
  }
  if (counts.warning) {
    parts.push(word(counts.warning, 'warning'));
  }
  if (counts.information) {
    parts.push(word(counts.information, 'note'));
  }
  return parts.length ? parts.join(', ') : 'no issues';
}

const SIGNATURE_STATUSES = ['error', 'warning', 'information'];
// how long verify() has (signatures.js): a check that takes longer is an error outcome
const VERIFY_TIMEOUT_MS = 60000;

/** A promise's result, or a rejection with `message` after `ms` (the work itself isn't stopped) */
function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
      timer.unref();
    })
  ]).finally(() => clearTimeout(timer));
}
const SIGNATURE_DESCRIPTION_MAX = 2000;

/**
 * An outcome of verify() as it is kept: one of the form signatures.js says, or an error saying
 * what was wrong with it
 */
function signatureOutcome(o) {
  if (!o || typeof o !== 'object' || !SIGNATURE_STATUSES.includes(o.status) || typeof o.description !== 'string' ||
    !(o.keyId === undefined || o.keyId === null || typeof o.keyId === 'string')) {
    return { status: 'error', keyId: null, description: 'The signature check gave an outcome that is not of the right form: ' + String(JSON.stringify(o)).substring(0, 200) };
  }
  return { status: o.status, keyId: o.keyId || null, description: o.description.substring(0, SIGNATURE_DESCRIPTION_MAX) };
}

/**
 * Signatures: the document's signatures are checked (signatures.js), on a copy of the
 * document as received - without any patient notes section (LOINC 51855-5) - with keys from the server's key store (signature-keys.js; a test, or
 * another key store, sets module.keyProvider). What it says is kept as the step's result, and
 * shown at the top of the analysis view. It gives no note for the status line, and a check
 * that fails is an error outcome, not a failed step: the rest of the processing goes on.
 * A patient notes section (LOINC 51855-5) in the document becomes the document's patient comment,
 * converted to markdown (turndown), when it has none yet.
 */
const signaturesStep = {
  name: 'signatures',
  async run(row, project, module) {
    const started = Date.now();
    let outcomes;
    try {
      // without any patient notes section (LOINC 51855-5): a copy downloaded or shared with the
      // patient's comments has them added there after signing, so the signatures don't cover it
      const found = await withTimeout(signatures.verify(removePatientNotes(row.bundle), module.keyProvider || new KeyStoreKeyProvider(),
        { receivedAt: row.received || null, log: module.log }), module.verifyTimeoutMs || VERIFY_TIMEOUT_MS, `it took more than ${(module.verifyTimeoutMs || VERIFY_TIMEOUT_MS) / 1000} seconds`);
      outcomes = Array.isArray(found) ? found.map(signatureOutcome) :
        [{ status: 'error', keyId: null, description: 'The signature check did not return a list of outcomes' }];
    } catch (e) {
      module.log.error(`IPS module: document ${row.id}: the signature check failed: ${e.message}`);
      outcomes = [{ status: 'error', keyId: null, description: `The signature check failed: ${e.message}` }];
    }
    module.store.saveResult(row.id, 'signatures', { ms: Date.now() - started, outcomes });
    // a patient notes section the document came with becomes its patient comment (as markdown),
    // unless it has one already - one written here is not overwritten by processing again
    try {
      const md = patientNotesMarkdown(row.bundle);
      if (md && !module.store.patientComment(row.id)) {
        module.store.savePatientComment(row.id, md.length > PATIENT_COMMENT_MAX ? md.substring(0, PATIENT_COMMENT_MAX) : md, PATIENT_NOTES_SOURCE);
      }
    } catch (e) {
      module.log.error(`IPS module: document ${row.id}: the patient notes section could not be read as the patient's comments: ${e.message}`);
    }
    return null;
  }
};

/**
 * Validation: the document goes to the FHIR validator (started by the module from
 * modules.ips.validator), against the IPS Bundle profile unless the configuration says
 * otherwise, with the validator's IPS code checks on, and the OperationOutcome is kept.
 */
const validation = {
  name: 'validation',
  async run(row, project, module) {
    const v = module.validator;
    if (!v) {
      throw new Error('The validator is not configured (modules.ips.validator)');
    }
    if (!v.isRunning()) {
      throw new Error('The validator is not running');
    }
    const cfg = module.config.validator || {};
    const profiles = Array.isArray(cfg.profiles) ? cfg.profiles : [IPS_BUNDLE_PROFILE];
    // no checkIpsCodes: validator 7.0.4 dropped its IPS code checks, and refuses the parameter
    // ("Unable to process param checkIpsCodes"), failing every validation
    const started = Date.now();
    // fhir-validator-wrapper 1.5.0 or later: earlier versions sent the profiles in a form the
    // validator service refuses
    // displayWarnings: a wrong display is a warning, not an error (validator 7.0.10 and later,
    // fhir-validator-wrapper 1.8.0 and later; for earlier ones, the validator is started with
    // -display-issues-are-warnings)
    // the analysed copy: the translations are in it, and the validator should see them
    const outcome = await v.validate(JSON.stringify(row.analysed || row.bundle), { profiles, displayWarnings: true, timeout: VALIDATE_TIMEOUT_MS });
    if (!outcome || outcome.resourceType !== 'OperationOutcome') {
      throw new Error('The validator did not return an OperationOutcome');
    }
    const counts = issueCounts(outcome);
    module.store.saveResult(row.id, 'validation', {
      ms: Date.now() - started,
      profiles,
      validatorVersion: typeof v.jarVersion === 'function' ? v.jarVersion() : null,
      counts,
      outcome
    });
    return `validation: ${issueSummary(counts)}`;
  }
};

/**
 * National profiles: the document is validated against each national profile - the
 * national IG's package is loaded into the validator first (once), then the document is
 * validated against the IG's profile on Bundle, as the validation step validates it. For
 * each profile, the result keeps the OperationOutcome and whether the document passed: no
 * errors (or fatal issues). A profile whose package can't be loaded, or that the validator
 * can't validate against, is kept with the reason (pass is then null), and doesn't stop the
 * pipeline.
 */
const national = {
  name: 'national',
  async run(row, project, module) {
    const list = module.store.nationalProfiles();
    const started = Date.now();
    if (list.length === 0) {
      module.store.saveResult(row.id, 'national', { ms: 0, profiles: [] });
      return 'national profiles: none';
    }
    const v = module.validator;
    if (!v) {
      throw new Error('The validator is not configured (modules.ips.validator)');
    }
    if (!v.isRunning()) {
      throw new Error('The validator is not running');
    }
    const doc = JSON.stringify(row.analysed || row.bundle);
    const profiles = [];
    for (const np of list) {
      const entry = { id: np.id, jurisdiction: np.jurisdiction, packageId: np.packageId, version: np.version, url: np.url };
      const t0 = Date.now();
      try {
        await module.loadNationalPackage(np.packageId, np.version);
        const outcome = await v.validate(doc, { profiles: [np.url], displayWarnings: true, timeout: VALIDATE_TIMEOUT_MS });
        if (!outcome || outcome.resourceType !== 'OperationOutcome') {
          throw new Error('The validator did not return an OperationOutcome');
        }
        entry.counts = issueCounts(outcome);
        entry.pass = !entry.counts.error && !entry.counts.fatal;
        entry.outcome = outcome;
      } catch (e) {
        entry.pass = null;
        entry.error = e.message;
      }
      entry.ms = Date.now() - t0;
      profiles.push(entry);
    }
    module.store.saveResult(row.id, 'national', {
      ms: Date.now() - started,
      validatorVersion: typeof v.jarVersion === 'function' ? v.jarVersion() : null,
      profiles
    });
    const passed = profiles.filter(p => p.pass === true).length;
    const failed = profiles.filter(p => p.pass === false).length;
    const unchecked = profiles.length - passed - failed;
    return `national profiles: ${passed} passed, ${failed} failed` + (unchecked ? `, ${unchecked} not checked` : '');
  }
};

// ---- the terminology check ------------------------------------------------------------

/**
 * Ask the terminology server whether a coding is in a value set. The value set itself goes
 * with the request (as the operation's valueSet parameter), and so do the value sets it
 * includes and the code systems of our own it draws on (as tx-resource parameters), so the
 * server needn't know them.
 *
 * @returns {Promise<{result: boolean|null, message: string|null}>} null when the server
 *   didn't say true or false
 */
async function validateCodeInValueSet(tx, valueSets, valueSetUrl, coding) {
  const vs = valueSets.valueSet(valueSetUrl);
  const params = { resourceType: 'Parameters', parameter: [] };
  if (vs) {
    params.parameter.push({ name: 'valueSet', resource: vs });
    for (const other of valueSets.referencedResources(valueSetUrl)) {
      params.parameter.push({ name: 'tx-resource', resource: other });
    }
  } else {
    params.parameter.push({ name: 'url', valueUri: valueSetUrl });
  }
  // the code, not its display: the question is whether the code is suitable (the validator
  // checks displays), and the answer is cached by system, version and code alone
  params.parameter.push({ name: 'coding', valueCoding: codeOnly(coding) });
  return answerOf(tx, await ask(tx, '/ValueSet/$validate-code', params));
}

/**
 * Ask the terminology server whether a code is in a code system at all (the fallback for a
 * code in an HL7 terminology, which has no value set here).
 */
async function validateCodeInSystem(tx, coding) {
  const params = { resourceType: 'Parameters', parameter: [{ name: 'url', valueUri: coding.system }] };
  if (typeof coding.version === 'string') {
    params.parameter.push({ name: 'version', valueString: coding.version });
  }
  params.parameter.push({ name: 'code', valueCode: coding.code });
  // no display, for the same reason as validateCodeInValueSet
  return answerOf(tx, await ask(tx, '/CodeSystem/$validate-code', params));
}

/** A coding's system, version and code - what a membership question is about. */
function codeOnly(coding) {
  const c = { system: coding.system, code: coding.code };
  if (typeof coding.version === 'string') {
    c.version = coding.version;
  }
  return c;
}

function plainCoding(coding) {
  const c = { system: coding.system, code: coding.code };
  if (typeof coding.version === 'string') {
    c.version = coding.version;
  }
  if (typeof coding.display === 'string') {
    c.display = coding.display;
  }
  return c;
}

async function ask(tx, operation, params) {
  try {
    return await tx.post(operation, params);
  } catch (e) {
    // the detail (host, port, path) is for the log, not the page
    if (tx.log) {
      tx.log.error(`IPS module: the terminology server could not be reached: ${e.message}`);
    }
    return null;
  }
}

/**
 * What a $validate-code response says: true, false, or null with the reason it said neither;
 * and whether the server called the code inactive.
 */
function answerOf(tx, r) {
  if (!r) {
    return { result: null, message: 'The terminology server could not be reached' };
  }
  const res = r.resource;
  const issueText = (oo) => (Array.isArray(oo?.issue) ? oo.issue : []).map(i => i?.details?.text || i?.diagnostics).filter(Boolean).join('; ');
  if (res?.resourceType === 'Parameters') {
    const result = (res.parameter || []).find(p => p?.name === 'result');
    if (result && typeof result.valueBoolean === 'boolean') {
      const message = (res.parameter || []).find(p => p?.name === 'message');
      const inactive = (res.parameter || []).find(p => p?.name === 'inactive');
      // a no because the server doesn't know the code system, or that version of it (a
      // SNOMED CT release it doesn't hold), isn't a no: the server couldn't say
      const unknown = (res.parameter || []).filter(p => p?.name === 'x-unknown-system' || p?.name === 'x-caused-by-unknown-system')
        .map(p => p.valueCanonical || p.valueUri).filter(x => typeof x === 'string');
      if (!result.valueBoolean && unknown.length > 0) {
        return {
          result: null,
          message: (typeof message?.valueString === 'string' && message.valueString) ? message.valueString : `The terminology server does not know ${unknown.join(', ')}`
        };
      }
      return { result: result.valueBoolean, message: typeof message?.valueString === 'string' ? message.valueString : null, inactive: inactive?.valueBoolean === true };
    }
    const issues = (res.parameter || []).find(p => p?.name === 'issues');
    return { result: null, message: issueText(issues?.resource) || 'The terminology server gave no result' };
  }
  if (res?.resourceType === 'OperationOutcome') {
    return { result: null, message: issueText(res) || `The terminology server answered HTTP ${r.status}` };
  }
  if (r.status === 404 && tx.internal) {
    return { result: null, message: 'The terminology server is not configured correctly (see the server log)' };
  }
  return { result: null, message: `The terminology server answered HTTP ${r.status}` };
}

/**
 * Check a CodeableConcept: is any coding in the element's value set (if it has one)? If
 * not, is any coding international anyway - in the fallback value set (SNOMED CT
 * International, LOINC), or a code in an HL7 terminology? Answers are cached on the module
 * (module.txCache) across documents.
 *
 * @param {Object} concept
 * @param {string|null} valueSetUrl - the element's value set, or null when it has none
 * @returns {Promise<{result: 'in'|'international'|'not-in'|'no-codes'|'unknown', valueSet?: string,
 *   system?: string, coding?: Object, message: string}>} - result 'in' when a coding is in
 *   the element's value set, or when the element has no value set and a coding is
 *   international; 'international' when the element has a value set but only the fallback
 *   accepts a coding; 'no-codes' when the concept has no codings (only text): not an error,
 *   but nothing to check
 */
async function checkConcept(module, concept, valueSetUrl, budget = { left: Infinity }) {
  const codings = (Array.isArray(concept.coding) ? concept.coding : [])
    .filter(c => c && typeof c === 'object' && typeof c.system === 'string' && typeof c.code === 'string');
  if (codings.length === 0) {
    return { result: 'no-codes', message: NO_CODINGS };
  }
  const valueSets = module.valueSets;
  const cache = module.txCache || (module.txCache = new Map());
  const remember = (key, answer) => {
    if (cache.size >= MAX_CACHED_ANSWERS) {
      // the oldest goes: a Map iterates in insertion order
      cache.delete(cache.keys().next().value);
    }
    cache.set(key, answer);
  };
  const unknowns = [];
  // one question, through the cache and the budget
  const answered = async (key, what, question) => {
    let answer = cache.get(key);
    if (answer === undefined) {
      if (budget.left <= 0) {
        unknowns.push(`${what}: not checked - the document has more codes than are checked (${MAX_CHECKS_PER_DOCUMENT})`);
        return null;
      }
      budget.left--;
      answer = await question();
      // a server that could not answer is asked again next time; true and false are kept
      if (answer.result !== null) {
        remember(key, answer);
      }
    }
    if (answer.result === null) {
      unknowns.push(`${what}: ${answer.message}`);
    }
    return answer;
  };
  const inactive = (answer) => (answer.inactive ? ' (the code is inactive)' : '');
  const codingKey = (c) => `${c.system}|${c.version || ''}|${c.code}`;
  if (valueSetUrl) {
    for (const coding of codings) {
      const r = await answered(`${valueSetUrl}|${codingKey(coding)}`, `${coding.system}|${coding.code} in ${valueSetUrl}`,
        () => validateCodeInValueSet(module.tx, valueSets, valueSetUrl, coding));
      if (r?.result === true) {
        return { result: 'in', valueSet: valueSetUrl, coding, message: `${coding.system}|${coding.code} is in ${valueSetUrl}${inactive(r)}` };
      }
    }
  }
  // the fallback: international anyway?
  for (const coding of codings) {
    if (isHl7System(coding.system)) {
      const r = await answered(`${coding.system}|${codingKey(coding)}`, `${coding.system}|${coding.code}`,
        () => validateCodeInSystem(module.tx, coding));
      if (r?.result === true) {
        return {
          result: valueSetUrl ? 'international' : 'in', system: coding.system, coding,
          message: `${coding.system}|${coding.code} is a code in an HL7 terminology` + (valueSetUrl ? `, but not in ${valueSetUrl}` : '') + inactive(r)
        };
      }
    } else {
      const r = await answered(`${valueSets.fallback}|${codingKey(coding)}`, `${coding.system}|${coding.code} in ${valueSets.fallback}`,
        () => validateCodeInValueSet(module.tx, valueSets, valueSets.fallback, coding));
      if (r?.result === true) {
        return {
          result: valueSetUrl ? 'international' : 'in', valueSet: valueSets.fallback, coding,
          message: `${coding.system}|${coding.code} is in ${valueSets.fallback}` + (valueSetUrl ? `, but not in ${valueSetUrl}` : '') + inactive(r)
        };
      }
    }
  }
  if (unknowns.length > 0) {
    return { result: 'unknown', message: 'Could not be determined - ' + unknowns.join('; ') };
  }
  return {
    result: 'not-in',
    message: (valueSetUrl ? `No coding is in ${valueSetUrl}, and none` : 'No coding') + ' is in an international terminology (SNOMED CT International, LOINC, or an HL7 terminology)'
  };
}

/** The check's extension on a CodeableConcept in the analysed copy, if there is one. */
function checkOf(concept) {
  const ext = (Array.isArray(concept?.extension) ? concept.extension : []).find(e => e?.url === CHECK_EXTENSION);
  if (!ext) {
    return null;
  }
  const sub = (name) => (Array.isArray(ext.extension) ? ext.extension : []).filter(e => e?.url === name);
  let result = sub('result')[0]?.valueCode;
  // a document checked before there was 'no-codes'
  if (result === 'not-in' && sub('message')[0]?.valueString === NO_CODINGS) {
    result = 'no-codes';
  }
  return {
    result: CHECK_RESULTS.includes(result) ? result : 'unknown',
    valueSet: sub('valueSet')[0]?.valueCanonical || null,
    system: sub('system')[0]?.valueUri || null,
    coding: sub('coding')[0]?.valueCoding || null,
    message: sub('message')[0]?.valueString || null
  };
}

/**
 * Remove the check's and the translations' extensions from a document - a resubmitted
 * analysed copy carries the last run's; the analysed copy starts clean. (A translated coding
 * stays: resubmitted, it is the submitter's.)
 */
function stripChecks(node) {
  if (Array.isArray(node)) {
    node.forEach(stripChecks);
  } else if (node && typeof node === 'object') {
    if (Array.isArray(node.extension)) {
      node.extension = node.extension.filter(e => !OUR_EXTENSIONS.has(e?.url));
      if (node.extension.length === 0) {
        delete node.extension;
      }
    }
    Object.values(node).forEach(stripChecks);
  }
  return node;
}

/**
 * Write the check's extension onto a CodeableConcept (in the analysed copy): the result, the
 * value set the element is held to (or, for a fallback answer, the value set or code system
 * that accepted the coding), the coding that was accepted, and the message.
 */
function addCheck(concept, outcome, valueSetUrl) {
  const ext = { url: CHECK_EXTENSION, extension: [{ url: 'result', valueCode: outcome.result }] };
  const vs = outcome.result === 'in' || outcome.result === 'international' ? outcome.valueSet : valueSetUrl;
  if (vs) {
    ext.extension.push({ url: 'valueSet', valueCanonical: vs });
  }
  if (outcome.system) {
    ext.extension.push({ url: 'system', valueUri: outcome.system });
  }
  if (outcome.coding) {
    ext.extension.push({ url: 'coding', valueCoding: outcome.coding });
  }
  if (outcome.message) {
    ext.extension.push({ url: 'message', valueString: outcome.message });
  }
  if (!Array.isArray(concept.extension)) {
    concept.extension = [];
  }
  concept.extension.push(ext);
}

/**
 * Terminology: every CodeableConcept the terminology view lists (terminology.js), checked
 * against the value set this module holds its element to for international exchange
 * (ips-valuesets.js), and failing that against the international fallback. The answer goes
 * on the concept in the analysed copy as an extension - in, international (but not in the
 * element's value set), not-in, no-codes (the concept has only text), or unknown when the
 * server could not say.
 */
const terminology = {
  name: 'terminology',
  async run(row, project, module) {
    if (!module.tx) {
      throw new Error('No terminology server is configured (modules.ips.txServer)');
    }
    const valueSets = module.valueSets;
    if (!valueSets || !valueSets.loaded) {
      throw new Error('The value sets have not been loaded');
    }
    if (!row.analysed) {
      throw new Error('No analysed copy of the document to write to');
    }
    // (without the R4 definitions, anything that looks like a CodeableConcept is one)
    const t = terminologyOf(row.analysed, await module.structures().catch(() => null));
    const concepts = [...t.composition];
    for (const s of t.sections) {
      for (const e of s.entries) {
        concepts.push(...e.concepts);
      }
    }
    const counts = { in: 0, international: 0, 'not-in': 0, 'no-codes': 0, unknown: 0 };
    const budget = { left: MAX_CHECKS_PER_DOCUMENT };
    // the same concept (same codings, same value set) is answered once per document
    const answered = new Map();
    for (const c of concepts) {
      if (checkOf(c.concept)) {
        continue; // the same resource in two sections
      }
      const valueSetUrl = valueSets.valueSetFor(c.element);
      const key = JSON.stringify([c.concept.coding, valueSetUrl]);
      let outcome = answered.get(key);
      if (!outcome) {
        outcome = await checkConcept(module, c.concept, valueSetUrl, budget);
        answered.set(key, outcome);
      }
      addCheck(c.concept, outcome, valueSetUrl);
      counts[outcome.result]++;
    }
    return `terminology: ${counts.in} in, ${counts.international} international only, ${counts['not-in']} not in, ${counts.unknown} unknown` +
      (counts['no-codes'] ? `, ${counts['no-codes']} with no codes` : '');
  }
};

// ---- translation ------------------------------------------------------------------------

/**
 * Ask the terminology server to translate a CodeableConcept into a value set
 * (ConceptMap/$translate with sourceCodeableConcept and targetScope; the value set and what
 * it draws on go as tx-resource). The server picks the concept maps.
 *
 * @returns {Promise<{matches: Array<{coding: Object, relationship: string|null, conceptMap: string|null}>, message: string|null, failed: boolean}>}
 */
async function translateConcept(tx, valueSets, concept, valueSetUrl) {
  const params = { resourceType: 'Parameters', parameter: [
    { name: 'sourceCodeableConcept', valueCodeableConcept: concept },
    { name: 'targetScope', valueUri: valueSetUrl }
  ] };
  const vs = valueSets.valueSet(valueSetUrl);
  if (vs) {
    params.parameter.push({ name: 'tx-resource', resource: vs });
    for (const other of valueSets.referencedResources(valueSetUrl)) {
      params.parameter.push({ name: 'tx-resource', resource: other });
    }
  }
  const r = await ask(tx, '/ConceptMap/$translate', params);
  const answer = answerOf(tx, r);
  if (answer.result === null) {
    return { matches: [], message: answer.message, failed: true };
  }
  const matches = [];
  const part = (m, name) => (Array.isArray(m.part) ? m.part : []).find(p => p?.name === name);
  for (const m of (r.resource.parameter || []).filter(p => p?.name === 'match')) {
    const coding = part(m, 'concept')?.valueCoding;
    if (!coding || typeof coding.system !== 'string' || typeof coding.code !== 'string') {
      continue;
    }
    // R5 names, and the R4 ones a server may still use
    const rel = part(m, 'relationship')?.valueCode || part(m, 'equivalence')?.valueCode || null;
    const mapPart = part(m, 'originMap') || part(m, 'source');
    const conceptMap = mapPart?.valueCanonical || mapPart?.valueUri || mapPart?.valueString || null;
    matches.push({ coding: plainCoding(coding), relationship: typeof rel === 'string' ? rel : null, conceptMap: typeof conceptMap === 'string' ? conceptMap : null });
  }
  return { matches, message: answer.message, notes: translateNotes(r.resource), failed: false };
}

/**
 * What a $translate answer's issues say - why the map the client named, or each candidate map,
 * gave no translation (FHIRsmith's TRANSLATE_CONCEPTMAP_* messages) - as notes: [{severity,
 * text, id}], each said once.
 */
function translateNotes(parameters) {
  const notes = [];
  for (const p of (Array.isArray(parameters?.parameter) ? parameters.parameter : []).filter(x => x?.name === 'issues')) {
    for (const i of Array.isArray(p.resource?.issue) ? p.resource.issue : []) {
      const text = typeof i?.details?.text === 'string' ? i.details.text : (typeof i?.diagnostics === 'string' ? i.diagnostics : '');
      if (!text || notes.some(n => n.text === text.substring(0, MAX_NOTE_LENGTH))) {
        continue;
      }
      const id = (Array.isArray(i.extension) ? i.extension : []).find(e => e?.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id')?.valueString;
      notes.push({ severity: typeof i.severity === 'string' ? i.severity : 'information', text: text.substring(0, MAX_NOTE_LENGTH), ...(typeof id === 'string' ? { id } : {}) });
      if (notes.length >= MAX_TRANSLATE_NOTES) {
        return notes;
      }
    }
  }
  return notes;
}

/** The translation's extension on a Coding in the analysed copy, if there is one. */
function translationOf(coding) {
  const ext = (Array.isArray(coding?.extension) ? coding.extension : []).find(e => e?.url === TRANSLATION_EXTENSION);
  if (!ext) {
    return null;
  }
  const sub = (name) => (Array.isArray(ext.extension) ? ext.extension : []).find(e => e?.url === name);
  return {
    server: sub('server')?.valueUri || null,
    conceptMap: sub('conceptMap')?.valueCanonical || null,
    relationship: sub('relationship')?.valueCode || null
  };
}

const SNOMED_CT = 'http://snomed.info/sct';

/**
 * The SNOMED CT edition a document's codes are taken to be from when they don't say: the
 * edition of a national profile for the nation the document is from (the nationality step).
 * Only the translate step uses it - the terminology check takes the codes as they are, so a
 * code that is fine as it is passes whatever its edition, and one whose edition says otherwise
 * doesn't.
 * @returns {{edition: string, packageId: string, version: string, jurisdiction: string}|null}
 */
function defaultSnomedEdition(module, row) {
  const jurisdiction = module.store.readResult(row.id, 'nationality')?.result?.jurisdiction;
  if (!jurisdiction) {
    return null;
  }
  const np = module.store.nationalProfiles().find(p => p.jurisdiction === jurisdiction && p.snomedEdition);
  return np ? { edition: np.snomedEdition, packageId: np.packageId, version: np.version, jurisdiction } : null;
}

/** A concept with its SNOMED CT codings that have no version given the edition (a copy; the concept is unchanged). */
function withSnomedEdition(concept, edition) {
  if (!edition || !Array.isArray(concept.coding)) {
    return concept;
  }
  return { ...concept, coding: concept.coding.map(c => (c && c.system === SNOMED_CT && !c.version ? { ...c, version: `${SNOMED_CT}/${edition}` } : c)) };
}

/** The SNOMED CT edition a version names (its module id, without the release date), or the version itself. */
function editionOf(system, version) {
  if (system === SNOMED_CT && typeof version === 'string') {
    const m = version.match(/^http:\/\/snomed\.info\/x?sct\/(\d+)(?:\/version\/\d+)?$/);
    if (m) {
      return m[1];
    }
  }
  return version;
}

/**
 * Whether a concept already has a coding: the same system and code, and - when both say - the
 * same version. A version that differs makes it a different coding: the same SNOMED CT code in
 * the International Edition is what a translation from a national edition is for, even though
 * the code is the same (SNOMED CT versions are compared by edition, not release). A coding with
 * no version already stands for the code, whatever the translation's version.
 */
function hasCoding(codings, coding) {
  return codings.some(x => x && x.system === coding.system && x.code === coding.code &&
    (!x.version || !coding.version || editionOf(x.system, x.version) === editionOf(coding.system, coding.version)));
}

/** A CodeableConcept as the server should see it: without our extensions. */
function withoutOurExtensions(concept) {
  const c = structuredClone(concept);
  stripChecks(c);
  return c;
}

/**
 * Translate: every CodeableConcept that fails the terminology check (no coding in the
 * element's value set - or, for an element with none, in the international fallback) is
 * sent to the terminology server to translate into that value set, and the matches are
 * added to it as codings in the analysed copy, each with an extension saying which server
 * (and concept map, and with what relationship) it came from. The terminology step then
 * checks the document again, translations included. What happened to each concept is kept
 * as the step's result (store.saveResult), for the translation view.
 */
const translate = {
  name: 'translate',
  async run(row, project, module) {
    if (!module.tx) {
      throw new Error('No terminology server is configured (modules.ips.txServer)');
    }
    const valueSets = module.valueSets;
    if (!valueSets || !valueSets.loaded) {
      throw new Error('The value sets have not been loaded');
    }
    if (!row.analysed) {
      throw new Error('No analysed copy of the document to write to');
    }
    // (without the R4 definitions, anything that looks like a CodeableConcept is one)
    const t = terminologyOf(row.analysed, await module.structures().catch(() => null));
    const concepts = [...t.composition];
    for (const s of t.sections) {
      for (const e of s.entries) {
        concepts.push(...e.concepts);
      }
    }
    const counts = { tried: 0, translated: 0, codings: 0, failed: 0 };
    const budget = { left: MAX_CHECKS_PER_DOCUMENT };
    const cache = module.txCache || (module.txCache = new Map());
    const started = Date.now();
    // SNOMED CT codes with no version are taken to be from the edition of the document's nation
    const defaultEdition = defaultSnomedEdition(module, row);
    // what happened to each concept, for the translation view
    const entries = [];
    // the same resource in two sections, and the same concept in two places: once
    const seen = new Set();
    const done = new Map();
    for (const c of concepts) {
      if (seen.has(c.concept)) {
        continue;
      }
      seen.add(c.concept);
      const valueSetUrl = valueSets.valueSetFor(c.element);
      const target = valueSetUrl || valueSets.fallback;
      const codings = Array.isArray(c.concept.coding) ? c.concept.coding : [];
      const entry = {
        path: c.path, element: c.element, target, ownValueSet: !!valueSetUrl,
        codings: codings.filter(x => x && typeof x === 'object').map(plainCoding), text: typeof c.concept.text === 'string' ? c.concept.text : null,
        outcome: null, check: null, message: null, added: []
      };
      entries.push(entry);
      if (codings.length === 0) {
        entry.outcome = 'no-codings';
        entry.message = 'The concept has no codings to translate from';
        continue;
      }
      const key = JSON.stringify([target, codings]);
      let translation = done.get(key);
      if (!translation) {
        const check = await checkConcept(module, c.concept, valueSetUrl, budget);
        if (check.result === 'in' || check.result === 'unknown') {
          translation = { matches: [], skipped: true, check };
        } else if (budget.left <= 0) {
          translation = { matches: [], failed: true, check, message: `not translated - the document has more codes than are checked (${MAX_CHECKS_PER_DOCUMENT})` };
        } else {
          const cacheKey = `translate|${defaultEdition ? defaultEdition.edition : ''}|${key}`;
          translation = cache.get(cacheKey);
          if (!translation) {
            budget.left--;
            translation = await translateConcept(module.tx, valueSets, withSnomedEdition(withoutOurExtensions(c.concept), defaultEdition?.edition), target);
            if (!translation.failed) {
              if (cache.size >= MAX_CACHED_ANSWERS) {
                cache.delete(cache.keys().next().value);
              }
              cache.set(cacheKey, translation);
            }
          }
          translation = { ...translation, check };
        }
        done.set(key, translation);
      }
      entry.check = { result: translation.check.result, message: translation.check.message };
      if (translation.skipped) {
        entry.outcome = translation.check.result === 'in' ? 'not-needed' : 'not-checked';
        entry.message = translation.check.message;
        continue;
      }
      counts.tried++;
      if (translation.failed) {
        counts.failed++;
        entry.outcome = 'failed';
        entry.message = translation.message;
        if (module.log) {
          module.log.warn(`IPS module: document ${row.id}: ${c.path} could not be translated: ${translation.message}`);
        }
        continue;
      }
      let added = 0;
      for (const m of translation.matches) {
        if (hasCoding(codings, m.coding)) {
          entry.added.push({ ...m, present: true });
          continue; // already there
        }
        const ext = { url: TRANSLATION_EXTENSION, extension: [{ url: 'server', valueUri: module.tx.url }] };
        if (m.conceptMap) {
          ext.extension.push({ url: 'conceptMap', valueCanonical: m.conceptMap });
        }
        if (m.relationship) {
          ext.extension.push({ url: 'relationship', valueCode: m.relationship });
        }
        c.concept.coding.push({ ...m.coding, extension: [ext] });
        entry.added.push(m);
        added++;
      }
      if (added > 0) {
        counts.translated++;
        counts.codings += added;
        entry.outcome = 'translated';
        entry.message = `${added} coding${added === 1 ? '' : 's'} added`;
      } else {
        entry.outcome = 'no-translation';
        // why it was translated at all: no coding is in the value set (the check said so); and
        // then what the server said about the translation
        const why = `No coding is in '${target}'`;
        entry.message = translation.matches.length > 0 ? `${why}, and the translation gave only codings the concept already has` :
          `${why}, and the terminology server has no translation into it: ${translation.message || 'it gave no reason'}`;
        // and why each map gave none, as the server tells it
        if (Array.isArray(translation.notes) && translation.notes.length > 0) {
          entry.notes = translation.notes;
        }
      }
    }
    module.store.saveResult(row.id, 'translate', { ms: Date.now() - started, server: module.tx.url, counts, entries, ...(defaultEdition ? { defaultEdition } : {}) });
    return `translate: ${counts.translated} of ${counts.tried} concepts translated (${counts.codings} codings added)` +
      (counts.failed ? `, ${counts.failed} not translated (see the log)` : '');
  }
};

// ---- narrative --------------------------------------------------------------------------

// the most $lookup questions the narrative asks for one document
const MAX_LOOKUPS_PER_DOCUMENT = 500;

/**
 * Ask the terminology server for a coding's display (CodeSystem/$lookup).
 * @returns {Promise<{display: string|null, definite: boolean}>} definite: the server
 *   answered (with a display, or saying it has none) - not an error, a timeout, or no answer
 */
async function lookupDisplayAnswer(tx, coding) {
  const q = `system=${encodeURIComponent(coding.system)}&code=${encodeURIComponent(coding.code)}` +
    (typeof coding.version === 'string' ? `&version=${encodeURIComponent(coding.version)}` : '');
  let r;
  try {
    r = await tx.get(`/CodeSystem/$lookup?${q}`);
  } catch (e) {
    if (tx.log) {
      tx.log.error(`IPS module: the terminology server could not be reached: ${e.message}`);
    }
    return { display: null, definite: false };
  }
  if (r?.resource?.resourceType !== 'Parameters') {
    // an unknown code or code system is an answer; anything else (5xx, nothing there yet) isn't
    return { display: null, definite: r?.status === 404 || (r?.status >= 400 && r?.status < 500 && r?.resource?.resourceType === 'OperationOutcome') };
  }
  const display = (r.resource.parameter || []).find(p => p?.name === 'display');
  return { display: typeof display?.valueString === 'string' && display.valueString ? display.valueString : null, definite: true };
}

/**
 * Ask the terminology server for a coding's display (CodeSystem/$lookup).
 * @returns {Promise<string|null>} null when it has none, or could not say
 */
async function lookupDisplay(tx, coding) {
  return (await lookupDisplayAnswer(tx, coding)).display;
}

/**
 * The displays of some codings, from the module's terminology server (CodeSystem/$lookup),
 * through the module's cache (module.txCache, the same answers the narrative step keeps), asked
 * in parallel. A coding the server doesn't know, or couldn't answer for, has none.
 * @param {Object} module - the IPS module (tx, txCache)
 * @param {Array<{system: string, code: string, version?: string}>} codings
 * @returns {Promise<Map<string, string>>} display by `system|code` (or `system|version|code` for a coding with a version)
 */
async function lookupDisplays(module, codings) {
  const found = new Map();
  if (!module.tx) {
    return found;
  }
  const cache = module.txCache || (module.txCache = new Map());
  const keyOf = (c) => c.version ? `${c.system}|${c.version}|${c.code}` : `${c.system}|${c.code}`;
  const seen = new Set();
  const asked = codings.filter(c => c && typeof c.system === 'string' && typeof c.code === 'string' && !seen.has(keyOf(c)) && seen.add(keyOf(c)));
  await Promise.all(asked.map(async (c) => {
    const key = `lookup|${c.system}|${c.version || ''}|${c.code}`;
    let display = cache.get(key);
    if (display === undefined && !cache.has(key)) {
      const answer = await lookupDisplayAnswer(module.tx, c);
      display = answer.display;
      // a server that was down or slow isn't an answer: asked again next time
      if (answer.definite) {
        if (cache.size >= MAX_CACHED_ANSWERS) {
          cache.delete(cache.keys().next().value);
        }
        cache.set(key, display);
      }
    }
    if (display) {
      found.set(keyOf(c), display);
    }
  }));
  return found;
}

/**
 * Generate a document's narrative with the IPS presenter - displays from the module's
 * terminology server, if it has one (cached, bounded) - and write it into the document, as the
 * Composition's and each section's text (status generated). Used by the narrative step, and for
 * a copy downloaded or shared with "Regenerate narrative" (ips.js preparedCopy).
 * @param {Object} doc - the document: changed
 * @returns {Promise<{out: Object, lookups: number}>} the presenter's output, and how many lookups it made
 */
async function generateNarrative(doc, module) {
  const cache = module.txCache || (module.txCache = new Map());
  const budget = { left: MAX_LOOKUPS_PER_DOCUMENT };
  const counts = { lookups: 0 };
  const lookup = module.tx ? async (coding) => {
    const key = `lookup|${coding.system}|${coding.version || ''}|${coding.code}`;
    if (cache.has(key)) {
      return cache.get(key);
    }
    if (budget.left <= 0) {
      return null;
    }
    budget.left--;
    counts.lookups++;
    const { display, definite } = await lookupDisplayAnswer(module.tx, coding);
    // a server that was down or slow isn't an answer: asked again next time
    if (definite) {
      if (cache.size >= MAX_CACHED_ANSWERS) {
        cache.delete(cache.keys().next().value);
      }
      cache.set(key, display);
    }
    return display;
  } : null;
  const presenter = new Presenter({ lookup });
  const out = await presenter.render(doc);
  // the presenter escapes what it takes from the document; checked anyway, as every
  // narrative a document brings is, before it is written anywhere or shown
  for (const html of [out.html, out.header, ...out.sections.map(s => s.html)]) {
    const problem = checkNarrative(html);
    if (problem) {
      throw new Error(`the generated narrative failed the active content check (${problem})`);
    }
  }
  const composition = doc.entry?.[0]?.resource;
  if (composition && composition.resourceType === 'Composition') {
    composition.text = { status: 'generated', div: out.header };
    for (const s of out.sections) {
      s.section.text = { status: 'generated', div: s.html };
    }
  }
  return { out, lookups: counts.lookups };
}

/**
 * Narrative: generate the document's narrative with the IPS presenter, after translation
 * (so the translated codings are in it) and before validation (so the validator sees it).
 * The narrative is kept as the step's result (the whole document, and each section), and
 * written into the analysed copy as the Composition's and each section's text.
 */
const narrative = {
  name: 'narrative',
  async run(row, project, module) {
    if (!row.analysed) {
      throw new Error('No analysed copy of the document to write to');
    }
    const started = Date.now();
    const { out, lookups } = await generateNarrative(row.analysed, module);
    module.store.saveResult(row.id, 'narrative', {
      ms: Date.now() - started,
      lookups,
      html: out.html,
      sections: out.sections.map(s => ({ title: s.title, level: s.level, html: s.html }))
    });
    return `narrative: ${out.sections.length} section${out.sections.length === 1 ? '' : 's'}` + (lookups ? ` (${lookups} display lookup${lookups === 1 ? '' : 's'})` : '');
  }
};

// ---- the AI assessment --------------------------------------------------------------------

// what the document can be, as JSON, before it is too big to send
const DEFAULT_AI_MAX_BYTES = 300000;
const DEFAULT_AI_DAILY_CAP = 50;
// what is kept of the model's raw answer
const MAX_RAW_ANSWER = 64 * 1024;
const GRADES = ['A', 'B', 'C', 'D', 'F'];
const SEVERITIES = ['high', 'medium', 'low'];

// what an attachment's content is replaced with before the document goes to the AI service
const ATTACHMENT_PLACEHOLDER = '[attachment removed]';

const AI_SYSTEM_PROMPT = `You are a clinical informatics reviewer assessing an International Patient Summary (IPS), a FHIR R4 document Bundle in JSON.
The document has been processed: some CodeableConcepts carry codings that were added by translation (with an extension whose url ends in /ips-translation), and most carry an extension (url ending in /ips-valueset-check) recording whether a coding is in the value set preferred for international exchange ('in'), only in an international terminology ('international'), in neither ('not-in'), has no codings at all - only text ('no-codes'), or could not be checked ('unknown').

Assess the document in two ways:
1. As a whole, for consistency and integrity: do its details agree with each other and with the overall picture of the patient (ages and dates, sexes, problems against medications and procedures, allergies against medications, results against problems, immunizations against age, and so on)? Is anything missing that a summary of this patient would be expected to have, or that one part of the document implies another part should hold?
2. Its terminology: are the codes consistent with each other and with the text and displays they sit beside? Are any codes wrong, contradictory, in the wrong element, duplicated with different meanings, or failing the international check in a way that matters clinically? Mention specific codes as system|code.

Attachments - the content of Attachments (Attachment.data), Binary resources and base64Binary values, and images embedded in the narrative - have been removed before the document was sent, and replaced with a placeholder ("${ATTACHMENT_PLACEHOLDER}"). Ignore attachments altogether: do not assess what they might contain, and do not report them as missing, empty or unreadable.

Be concrete and brief. Do not restate the document. Do not invent findings: when the document is consistent, say so.
`;

const AI_NARRATIVE_PROMPT = `The narratives (the text.div of the Composition, its sections and the resources) are as the sender wrote them - they have not been generated from the structured data. A third, important assessment: what does the narrative say that the structured data does not back up, and what does the structured data hold that the narrative leaves out or contradicts? Report these as consistency findings, saying which it is.
`;

const AI_NO_NARRATIVE_PROMPT = `The narratives have been removed from the document to save space.
`;

const AI_ANSWER_PROMPT = `

Answer with a single JSON object and nothing else, of this shape:
{
  "grade": "A" | "B" | "C" | "D" | "F",
  "summary": "two or three sentences on the document as a whole",
  "consistency": [{ "severity": "high" | "medium" | "low", "finding": "...", "where": "the resource or section it concerns" }],
  "missing": ["..."],
  "terminology": [{ "severity": "high" | "medium" | "low", "finding": "...", "codes": ["system|code"] }]
}
Grade A: consistent and complete; B: minor issues; C: issues a clinician should notice; D: significant inconsistencies; F: not usable as a summary. Empty arrays are fine.`;

/** The whole system prompt, with or without the narrative's part. */
function aiSystemPrompt(withNarrative) {
  return AI_SYSTEM_PROMPT + (withNarrative ? AI_NARRATIVE_PROMPT : AI_NO_NARRATIVE_PROMPT) + AI_ANSWER_PROMPT;
}

// an image (or anything else) carried in the narrative as a data: URI
const DATA_URI = /(\b(?:src|href|data)\s*=\s*)(["'])data:[^"']*\2/gi;

/**
 * Replace the content of every attachment in the document with a placeholder: most of a big
 * document is usually its attachments, which the model is told to ignore anyway. That is
 * Attachment.data (an object with a string data - but not SampledData), a Binary's data, any base64Binary value
 * (valueBase64Binary), and data: URIs in the narrative.
 * @returns {number} how many were replaced
 */
function stripAttachments(node) {
  let n = 0;
  const walk = (x) => {
    if (Array.isArray(x)) {
      x.forEach(walk);
    } else if (x && typeof x === 'object') {
      for (const [k, v] of Object.entries(x)) {
        // (SampledData has a data too - observations, not an attachment: it has an origin)
        if (typeof v === 'string' && ((k === 'data' && !('origin' in x)) || k === 'valueBase64Binary') && v !== ATTACHMENT_PLACEHOLDER) {
          x[k] = ATTACHMENT_PLACEHOLDER;
          n++;
        } else if (typeof v === 'string' && k === 'div') {
          x[k] = v.replace(DATA_URI, (m, attr, q) => {
            n++;
            return `${attr}${q}${ATTACHMENT_PLACEHOLDER}${q}`;
          });
        } else {
          walk(v);
        }
      }
    }
  };
  walk(node);
  return n;
}

/**
 * The document as the model sees it: the analysed copy, either without any narrative, or
 * with the narratives as the sender wrote them (from the master: the analysed copy's were
 * generated by the narrative step). The two copies have the same entries and sections, in
 * the same order, so the narratives are matched by position. Attachments are replaced with a
 * placeholder (stripAttachments); stats.attachments says how many.
 */
function documentForAi(analysed, master = null, stats = {}) {
  const copy = structuredClone(analysed);
  const strip = (node) => {
    if (Array.isArray(node)) {
      node.forEach(strip);
    } else if (node && typeof node === 'object') {
      if (node.text && typeof node.text === 'object' && typeof node.text.div === 'string') {
        delete node.text;
      }
      Object.values(node).forEach(strip);
    }
  };
  strip(copy);
  if (!master) {
    stats.attachments = stripAttachments(copy);
    return copy;
  }
  const narrative = (from, to) => {
    if (from && typeof from === 'object' && from.text && typeof from.text === 'object' && typeof from.text.div === 'string' && to && typeof to === 'object') {
      to.text = { status: from.text.status, div: from.text.div };
    }
  };
  const sections = (from, to) => {
    const a = Array.isArray(from?.section) ? from.section : [];
    const b = Array.isArray(to?.section) ? to.section : [];
    for (let i = 0; i < a.length && i < b.length; i++) {
      narrative(a[i], b[i]);
      sections(a[i], b[i]);
    }
  };
  const a = Array.isArray(master.entry) ? master.entry : [];
  const b = Array.isArray(copy.entry) ? copy.entry : [];
  for (let i = 0; i < a.length && i < b.length; i++) {
    narrative(a[i]?.resource, b[i]?.resource);
    if (a[i]?.resource?.resourceType === 'Composition') {
      sections(a[i].resource, b[i].resource);
    }
  }
  stats.attachments = stripAttachments(copy);
  return copy;
}

/** The model's answer, tidied into what the view expects (anything odd dropped). */
function assessmentOf(json) {
  if (!json || typeof json !== 'object') {
    return null;
  }
  const str = (v, max = 2000) => (typeof v === 'string' ? v.substring(0, max) : '');
  const sev = (v) => (SEVERITIES.includes(v) ? v : 'medium');
  const grade = typeof json.grade === 'string' ? json.grade.trim().toUpperCase().charAt(0) : '';
  return {
    grade: GRADES.includes(grade) ? grade : null,
    summary: str(json.summary, 4000),
    consistency: (Array.isArray(json.consistency) ? json.consistency : []).filter(x => x && typeof x === 'object').slice(0, 100)
      .map(x => ({ severity: sev(x.severity), finding: str(x.finding), where: str(x.where, 300) })).filter(x => x.finding),
    missing: (Array.isArray(json.missing) ? json.missing : []).slice(0, 100).map(x => (typeof x === 'string' ? x : (x && typeof x === 'object' ? str(x.finding || x.item) : ''))).filter(Boolean).map(x => x.substring(0, 2000)),
    terminology: (Array.isArray(json.terminology) ? json.terminology : []).filter(x => x && typeof x === 'object').slice(0, 100)
      .map(x => ({ severity: sev(x.severity), finding: str(x.finding), codes: (Array.isArray(x.codes) ? x.codes : []).filter(c => typeof c === 'string').slice(0, 20).map(c => c.substring(0, 300)) })).filter(x => x.finding)
  };
}

/**
 * AI: the analysed document (narratives stripped) goes to the project's AI service - or
 * the server's default one - to be graded for consistency and integrity, and for its
 * terminology. The project must have turned the assessment on; a project with no account
 * of its own uses the server's; a project over its daily cap, or a document too big to
 * send, is skipped with a note (the step does not fail). The assessment, and what the
 * model answered, is the step's result, for the AI view.
 */
// ---- clinical profiles -----------------------------------------------------------------

// a constraint's evaluation that takes longer than this is reported as an error
const CONSTRAINT_TIMEOUT_MS = 60000;

/** The value sets an expression names in entryIn() or resourcesIn(). */
function valueSetsIn(expression) {
  const out = [];
  const re = /\b(?:entryIn|resourcesIn)\s*\(\s*'((?:[^'\\]|\\.)*)'/g;
  for (let m = re.exec(expression); m; m = re.exec(expression)) {
    out.push(m[1].replace(/\\(.)/g, '$1'));
  }
  return out;
}

/**
 * A rule (a FHIRPath expression) evaluated on a document, with the engine's document functions
 * (section(), entryIn()... as Java's DocumentFunctions) and UCUM.
 * @param {Object} structures - the R4 StructureDefinitions (library/fhir/fhir-model.js loadStructures)
 * @param {Object|Element} doc - the document (a Bundle), as JSON, or as an element (made once
 *   for all the rules on a document: its children are made as they are first asked for, and kept)
 * @param {string} expression
 * @param {Object} [options]
 * @param {Object} [options.terminology] - the engine's terminology service (a MembershipSession's terminology())
 * @param {number} [options.maxExecutionMillis]
 * @returns {Promise<Element[]>}
 */
async function evaluateRule(structures, doc, expression, options = {}) {
  const engine = new FHIRPathEngine(structures, { maxExecutionMillis: options.maxExecutionMillis });
  engine.services.ucum = sharedUcumService();
  if (options.terminology) {
    engine.services.terminology = options.terminology;
  }
  return engine.evaluate(engine.newFrame(), doc instanceof Element ? doc : Element.fromResource(doc, structures), expression);
}

/**
 * One constraint on the document: passed, failed, or not checked - an error in the
 * expression, or a value set the terminology server couldn't answer for (a failure for
 * that reason isn't the document's).
 * @param {Object} structures - the R4 StructureDefinitions
 * @returns {Promise<{passed: boolean, reason?: 'failed'|'unresolved'|'error', message?: string}>}
 */
async function checkConstraint(structures, doc, constraint, session) {
  let result = null;
  let error = null;
  let timer;
  try {
    result = await Promise.race([
      evaluateRule(structures, doc, constraint.expression, { terminology: session.terminology(), maxExecutionMillis: CONSTRAINT_TIMEOUT_MS }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`took longer than ${CONSTRAINT_TIMEOUT_MS / 1000} seconds`)), CONSTRAINT_TIMEOUT_MS);
      })
    ]);
  } catch (e) {
    error = e;
  } finally {
    clearTimeout(timer);
  }
  // a value set the server couldn't answer for makes the result meaningless either way (and
  // the engine stops with an error when it can't tell whether a code is in one)
  const unresolved = valueSetsIn(constraint.expression).filter(url => session.problems.has(url));
  if (unresolved.length) {
    return { passed: false, reason: 'unresolved', message: unresolved.map(url => `${url}: ${session.problems.get(url)}`).join('; ') };
  }
  if (error) {
    const message = String(error.message || error).replace(/^Error evaluating FHIRPath expression: /, '');
    return { passed: false, reason: 'error', message: message.split('\n')[0].substring(0, 300) };
  }
  // true, and only true, passes (as a FHIR invariant must evaluate to true)
  if (result.length === 1 && result[0].fhirType() === 'boolean' && result[0].primitiveValue() === 'true') {
    return { passed: true };
  }
  return { passed: false, reason: 'failed' };
}

/**
 * Profiles: the document against each clinical profile. Every constraint is evaluated on
 * the analysed copy (so the translations count); the profile's outcome is 'conforms' when
 * all pass, 'fails' when any plainly fails, and 'unknown' when the only failures are ones
 * that couldn't be checked. Value set membership is asked of the terminology server, once
 * per question for the whole document (one membership session across the profiles). The
 * profiles are as they are when the document is processed: the result keeps their titles
 * and the failed constraints' descriptions.
 */
const profilesStep = {
  name: 'profiles',
  async run(row, project, module) {
    const started = Date.now();
    const doc = row.analysed || row.bundle;
    const list = module.store.profiles();
    const session = module.membershipSession();
    // the rules run on the R4 definitions; if they can't be had, every rule is an error
    let structures = null;
    let noStructures = null;
    if (list.length > 0) {
      try {
        structures = await module.structures();
      } catch (e) {
        noStructures = `The FHIR R4 definitions could not be loaded: ${e.message}`;
      }
    }
    const results = [];
    // one element tree for every rule (made when the first is checked)
    let root = null;
    for (const p of list) {
      // read now, not with the list: one deleted meanwhile is passed over
      const sd = module.store.profile(p.id);
      if (!sd) {
        continue;
      }
      const constraints = sd.differential?.element?.[0]?.constraint || [];
      const failed = [];
      for (const c of constraints) {
        if (typeof c?.expression !== 'string') {
          continue;
        }
        if (!noStructures && !root) {
          try {
            root = Element.fromResource(doc, structures);
          } catch (e) {
            noStructures = `The document could not be read: ${e.message}`;
          }
        }
        const r = noStructures ? { passed: false, reason: 'error', message: noStructures } : await checkConstraint(structures, root, c, session);
        if (!r.passed) {
          failed.push({ key: c.key, human: c.human || c.key, reason: r.reason, ...(r.message ? { message: r.message } : {}) });
        }
      }
      const outcome = failed.length === 0 ? 'conforms' : (failed.some(f => f.reason === 'failed') ? 'fails' : 'unknown');
      results.push({ id: sd.id, url: sd.url, title: sd.title, constraints: constraints.length, outcome, failed });
    }
    module.store.saveResult(row.id, 'profiles', { ms: Date.now() - started, questions: session.questions, profiles: results, unresolved: session.unresolved() });
    if (results.length === 0) {
      return 'profiles: none defined';
    }
    const n = (o) => results.filter(r => r.outcome === o).length;
    return `profiles: ${n('conforms')} conform, ${n('fails')} do not` + (n('unknown') ? `, ${n('unknown')} could not be fully checked` : '');
  }
};

const aiStep = {
  name: 'ai',
  async run(row, project, module) {
    if (!row.analysed) {
      throw new Error('No analysed copy of the document to assess');
    }
    const started = Date.now();
    const settings = module.store.projectAi(project);
    // not assessed this time: an assessment an earlier run made (which the store kept aside when
    // the document was queued again: clearResults) is kept, marked as not updated
    const skip = (reason) => {
      const previous = module.store.readResult(row.id, 'ai-kept')?.result || null;
      module.store.saveResult(row.id, 'ai', { ms: Date.now() - started, skipped: reason, ...(previous ? { previous } : {}) });
      return `ai: ${reason}` + (previous ? ` (the assessment of ${previous.made} is kept)` : '');
    };
    if (settings.enabled !== true) {
      return skip('not enabled for this project');
    }
    const resolved = module.aiAccountFor(project);
    if (!resolved) {
      return skip('no AI account: the project has none and the server has no default (modules.ips.ai)');
    }
    const cfg = module.config.ai || {};
    const cap = Number.isInteger(settings.dailyCap) ? settings.dailyCap : (Number.isInteger(cfg.dailyCap) ? cfg.dailyCap : DEFAULT_AI_DAILY_CAP);
    const since = Date.now() - 24 * 60 * 60 * 1000;
    if (cap >= 0 && module.store.aiCallsSince(project.id, since) >= cap) {
      return skip(`the project's daily cap of ${cap} assessments is spent`);
    }
    // the narratives as submitted, when the project (else the server) says so
    const withNarrative = typeof settings.sendNarrative === 'boolean' ? settings.sendNarrative : cfg.sendNarrative === true;
    // attachments are replaced with a placeholder (and the model told to ignore them)
    const stats = {};
    const payload = JSON.stringify(documentForAi(row.analysed, withNarrative ? row.bundle : null, stats));
    const maxBytes = Number.isInteger(cfg.maxBytes) && cfg.maxBytes > 0 ? cfg.maxBytes : DEFAULT_AI_MAX_BYTES;
    if (Buffer.byteLength(payload, 'utf8') > maxBytes) {
      return skip(`the document is too big to send (${Buffer.byteLength(payload, 'utf8')} bytes${stats.attachments ? `, after removing ${stats.attachments} attachment${stats.attachments === 1 ? '' : 's'}` : ''}; the limit is ${maxBytes})`);
    }
    const callId = module.store.recordAiCall(project.id);
    const answer = await ai.complete(resolved.account, {
      system: aiSystemPrompt(withNarrative),
      user: `Assess this IPS document:\n\n${payload}`,
      maxTokens: Number.isInteger(cfg.maxTokens) ? cfg.maxTokens : undefined,
      timeoutMs: Number.isInteger(cfg.timeout) ? cfg.timeout * 1000 : undefined,
      fetch: module.aiFetch || undefined
    });
    const assessment = assessmentOf(ai.jsonIn(answer.text));
    // the cost: what the service said, else from the price list (the project's, else the server's)
    const cost = ai.costOf(answer.usage, answer.model, { ...ai.DEFAULT_PRICES, ...(settings.prices || cfg.prices || {}) });
    module.store.finishAiCall(callId, { model: answer.model, input: answer.usage.input, output: answer.usage.output, cost });
    module.store.saveResult(row.id, 'ai', {
      ms: Date.now() - started,
      provider: answer.provider,
      model: answer.model,
      account: resolved.source,
      withNarrative,
      usage: answer.usage,
      cost,
      truncated: answer.truncated,
      maxTokens: answer.maxTokens,
      bytesSent: Buffer.byteLength(payload, 'utf8'),
      attachmentsRemoved: stats.attachments,
      assessment,
      raw: answer.text.length > MAX_RAW_ANSWER ? answer.text.substring(0, MAX_RAW_ANSWER) + '\n...' : answer.text
    });
    // this is the assessment now: the earlier one is not needed
    module.store.deleteResult(row.id, 'ai-kept');
    if (!assessment) {
      return `ai: ${answer.model} answered, but not with the expected JSON${answer.truncated ? ` - the answer was cut off at ${answer.maxTokens} tokens (modules.ips.ai.maxTokens)` : ''} (see the AI view)`;
    }
    const n = assessment.consistency.length + assessment.missing.length + assessment.terminology.length;
    return `ai: grade ${assessment.grade || '?'}, ${n} finding${n === 1 ? '' : 's'} (${answer.model})`;
  }
};

/** The steps, in order. Only the ones that exist yet. */
/**
 * Reports: the document's rows are deleted from every report table, and it is run through
 * every report's ViewDefinition again (reports.js) - the document as submitted, as processed,
 * or its validation outcome, as the report says. Last, so the processed copy and the outcome
 * are there. A view that fails on the document is recorded against the report (and shown with
 * it), not against the document: the report is what needs fixing.
 */
const reportsStep = {
  name: 'reports',
  async run(row, project, module) {
    const reports = module.reports;
    if (!reports || reports.count() === 0) {
      module.store.saveResult(row.id, 'reports', { ms: 0, skipped: 'no reports' });
      return 'reports: none';
    }
    const started = Date.now();
    const outcome = module.store.readResult(row.id, 'validation')?.result?.outcome || null;
    const r = await reports.processDocument({ id: row.id, projectId: row.project_id, bundle: row.bundle, analysed: row.analysed, outcome });
    module.store.saveResult(row.id, 'reports', { ms: Date.now() - started, ...r });
    return `reports: ${r.rows} row${r.rows === 1 ? '' : 's'} in ${r.reports} table${r.reports === 1 ? '' : 's'}` +
      (r.errors.length ? `; ${r.errors.length} failed (${r.errors.map(e => e.report).join(', ')})` : '');
  }
};

const STEPS = [signaturesStep, nationalityStep, analysisStep, translate, narrative, validation, national, terminology, profilesStep, aiStep, reportsStep];

module.exports = {
  STEPS, generateNarrative, signatures: signaturesStep, signatureOutcome, withTimeout, VERIFY_TIMEOUT_MS, analysis: analysisStep, reports: reportsStep, translate, narrative, validation, national, terminology, profiles: profilesStep, ai: aiStep, checkConstraint, evaluateRule, valueSetsIn, lookupDisplay, lookupDisplays, checkConcept, documentForAi, stripAttachments, ATTACHMENT_PLACEHOLDER, assessmentOf, aiSystemPrompt, AI_SYSTEM_PROMPT, checkOf, addCheck, stripChecks, translateConcept, translationOf, defaultSnomedEdition, withSnomedEdition, hasCoding,
  validateCodeInValueSet, validateCodeInSystem, issueCounts, issueSummary,
  IPS_BUNDLE_PROFILE, CHECK_EXTENSION, TRANSLATION_EXTENSION, MAX_CHECKS_PER_DOCUMENT, MAX_CACHED_ANSWERS
};
