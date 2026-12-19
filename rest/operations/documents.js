//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * DocumentReference/$docref (http://hl7.org/fhir/uv/ipa/OperationDefinition/docref, IPA's,
 * after US Core's): the references to a patient's documents, as a searchset of
 * DocumentReferences.
 *
 * - patient (1..1): the patient's id (or Patient/[id])
 * - type (0..*): document types (system|code, or a Coding when POSTed): the DocumentReferences
 *   of any of them
 * - start, end (0..1): care dates, as DocumentReference.context.period (the period search parameter)
 * - with none of these but the patient: the patient's most current summary document - the
 *   newest (by date) DocumentReference of type LOINC 60591-5 (an IPS) or 34133-9 (a CCD)
 * - on-demand and profile: this server has only the documents it stores, so these are taken and
 *   have no effect
 *
 * The answer is a search (paged as any other), so a document must already be on the server, as
 * a DocumentReference (the rest module doesn't make documents).
 *
 * @module rest/operations/documents
 */

const { badRequest } = require('../library/errors');
const { param } = require('../request');

const LOINC = 'http://loinc.org';
// the summary document types: IPS, and C-CDA's CCD
const SUMMARY_TYPES = ['60591-5', '34133-9'];
const NAMES = ['patient', 'type', 'start', 'end', 'on-demand', 'profile'];

/** The operation's parameters, from the query and (for a POST) a Parameters body: [[name, text]] */
function inputOf(freq) {
  const out = freq.params.filter(([n]) => NAMES.includes(n));
  const b = freq.body;
  if (b && b.resourceType === 'Parameters') {
    for (const p of b.parameter || []) {
      if (!p || !NAMES.includes(p.name)) {
        continue;
      }
      const c = p.valueCoding;
      const v = c ? `${c.system || ''}|${c.code || ''}` : [p.valueId, p.valueString, p.valueDateTime, p.valueDate, p.valueCanonical, p.valueUri]
        .find(x => typeof x === 'string') ?? (typeof p.valueBoolean === 'boolean' ? String(p.valueBoolean) : undefined);
      if (v !== undefined) {
        out.push([p.name, v]);
      }
    }
  }
  return out;
}

/** A date for the period search, or a 400 */
function dateOf(name, text) {
  if (!/^\d{4}(-\d{2}(-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?)?)?$/.test(text)) {
    throw badRequest(`${name} must be a date or dateTime, not '${text}'`);
  }
  return text;
}

async function docref(ep, freq, ctx) {
  if (param(freq, '_getpages') !== undefined) {
    return ep.searcher.search(freq, ctx);
  }
  const input = inputOf(freq);
  const all = (name) => input.filter(([n]) => n === name).map(([, v]) => String(v).trim()).filter(v => v);
  const patients = all('patient');
  if (patients.length !== 1) {
    throw badRequest('$docref needs one patient (the patient\'s id)');
  }
  const id = patients[0].replace(/^Patient\//, '');
  if (!/^[A-Za-z0-9\-.]{1,64}$/.test(id)) {
    throw badRequest(`'${patients[0]}' isn't a patient's id`);
  }
  const types = all('type').flatMap(t => t.split(',')).map(t => t.trim()).filter(t => t);
  const start = all('start')[0];
  const end = all('end')[0];
  const params = [['patient', id]];
  if (types.length) {
    params.push(['type', types.join(',')]);
  }
  if (start) {
    params.push(['period', 'ge' + dateOf('start', start)]);
  }
  if (end) {
    params.push(['period', 'le' + dateOf('end', end)]);
  }
  if (!types.length && !start && !end) {
    // the most current summary document
    params.push(['type', SUMMARY_TYPES.map(c => `${LOINC}|${c}`).join(',')], ['_sort', '-date'], ['_count', '1']);
  } else {
    const count = param(freq, '_count');
    if (count !== undefined) {
      params.push(['_count', count]);
    }
  }
  const r = await ep.searcher.search({ ...freq, params }, ctx);
  r.resource.type = 'searchset';
  return r;
}

module.exports = { docref, SUMMARY_TYPES };
