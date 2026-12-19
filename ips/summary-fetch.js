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
 * The CapabilityStatement and the patient search are library/fhir/patient-lookup.js's (the
 * tester's IPA runs find their patient the same way).
 *
 * @module ips/summary-fetch
 */

const { PatientLookup, patientSummary, failed, SEARCH_COUNT, MAX_VALUE_LENGTH, isObject, str } = require('../library/fhir/patient-lookup');
const { Trace, IPS_CODE } = require('./viewer');

const LOINC = 'http://loinc.org';

/** Whether a Bundle is an IPS document: a document whose Composition has the IPS type (LOINC 60591-5). */
function isIpsDocument(bundle) {
  if (!isObject(bundle) || bundle.resourceType !== 'Bundle' || bundle.type !== 'document') {
    return false;
  }
  const comp = Array.isArray(bundle.entry) ? bundle.entry[0]?.resource : null;
  return isObject(comp) && comp.resourceType === 'Composition' &&
    (Array.isArray(comp.type?.coding) ? comp.type.coding : []).some(c => isObject(c) && c.system === LOINC && c.code === IPS_CODE);
}

/**
 * The patient lookup (library/fhir/patient-lookup.js: the server's CapabilityStatement, the
 * patient search), and the summary.
 */
class SummaryFetcher extends PatientLookup {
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
        throw failed(trace, `$summary failed: HTTP ${r.status}` + (PatientLookup.outcomeText(r.json) ? ` (${PatientLookup.outcomeText(r.json)})` : ''));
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
