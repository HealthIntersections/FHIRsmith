//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * IPA test data from IPS documents: an IPS document (a Bundle of type document) as a transaction
 * that puts its patient's record on an endpoint, the way an IPA server holds it, so that the
 * tester's IPA runs (tester/ipa) have something to test against. Used by
 * utilities/ips-to-ipa.js and the tests.
 *
 * - each resource but the Composition is PUT at a new id ([prefix]-[its id]), and references
 *   between them (by fullUrl, urn:uuid or Type/id) are made to point at the new ids. A reference
 *   to something not in the document keeps only its display (or identifier), so the endpoint's
 *   reference checking doesn't refuse it
 * - with only (a list of types), the other types are left out: references to them are as to
 *   something not in the document (an endpoint that doesn't have every type)
 * - a Condition with no category is a problem list item (IPA's ipa-problem-list-item)
 * - a Patient with no identifier gets one (ipa-patient requires one)
 * - the document itself is a Binary, and a DocumentReference (LOINC 60591-5, Patient summary
 *   Document) refers to it: what $docref returns as the patient's summary document
 *
 * Only use documents that are test data (the IPS IG's examples, say), never a real patient's.
 *
 * @module rest/library/ips-to-ipa
 */

const LOINC = 'http://loinc.org';
const CONDITION_CATEGORY = 'http://terminology.hl7.org/CodeSystem/condition-category';
const SEED_IDENTIFIER = 'https://github.com/HealthIntersections/FHIRsmith/ipa-seed';

/** An id made of a prefix and an id: the characters a FHIR id can have, at most 64 */
function newId(prefix, id) {
  const clean = `${prefix}-${id}`.replace(/[^A-Za-z0-9\-.]/g, '-');
  return clean.length > 64 ? clean.substring(0, 64) : clean;
}

/** Every Reference in a resource (objects with a reference string), with a function to replace it */
function references(node, visit, parent = null, key = null) {
  if (Array.isArray(node)) {
    node.forEach((x, i) => references(x, visit, node, i));
  } else if (node && typeof node === 'object') {
    if (typeof node.reference === 'string' && parent !== null) {
      visit(node, (replacement) => {
        parent[key] = replacement;
      });
    }
    for (const [k, v] of Object.entries(node)) {
      if (v && typeof v === 'object') {
        references(v, visit, node, k);
      }
    }
  }
}

/**
 * An IPS document as a transaction of its patient's record
 * @param {Object} doc - a Bundle of type document (an IPS)
 * @param {Object} [options]
 * @param {string} [options.prefix] - for the new ids (default: the document's id, or 'ips')
 * @param {string[]} [options.only] - the types to put (default: all; the Patient is always put)
 * @returns {{bundle: Object, patient: string, counts: Object}} the transaction, the patient's
 *   new id, and how many of each type it puts
 */
function ipsToIpa(doc, options = {}) {
  if (!doc || doc.resourceType !== 'Bundle' || doc.type !== 'document' || !Array.isArray(doc.entry)) {
    throw new Error('That isn\'t a document Bundle');
  }
  const composition = doc.entry[0] && doc.entry[0].resource;
  if (!composition || composition.resourceType !== 'Composition') {
    throw new Error('The document\'s first entry isn\'t a Composition');
  }
  const prefix = String(options.prefix || doc.id || 'ips').substring(0, 20);
  // where each resource goes: fullUrl and Type/id -> Type/newId
  const map = new Map();
  const resources = [];
  doc.entry.forEach((e, i) => {
    const r = e && e.resource;
    if (!r || !r.resourceType || r === composition) {
      return;
    }
    if (options.only && r.resourceType !== 'Patient' && !options.only.includes(r.resourceType)) {
      return;
    }
    const target = `${r.resourceType}/${newId(prefix, r.id || String(i))}`;
    if (e.fullUrl) {
      map.set(e.fullUrl, target);
    }
    if (r.id) {
      map.set(`${r.resourceType}/${r.id}`, target);
    }
    resources.push({ resource: JSON.parse(JSON.stringify(r)), target });
  });
  const resolve = (ref) => {
    if (map.has(ref)) {
      return map.get(ref);
    }
    // an absolute reference to Type/id, as a fullUrl's server would have it
    const m = /([A-Za-z]+\/[A-Za-z0-9\-.]{1,64})(\/_history\/[^/]+)?$/.exec(ref);
    return m && map.has(m[1]) ? map.get(m[1]) : null;
  };
  const relink = (r) => {
    references(r, (ref, replace) => {
      if (ref.reference.startsWith('#')) {
        return;
      }
      const to = resolve(ref.reference);
      if (to) {
        ref.reference = to;
      } else {
        // not in the document: what it says, without the reference
        const kept = {};
        if (ref.display) {
          kept.display = ref.display;
        }
        if (ref.identifier) {
          kept.identifier = ref.identifier;
        }
        replace(Object.keys(kept).length ? kept : { display: ref.reference });
      }
    });
  };
  const subject = composition.subject && resolve(composition.subject.reference || '');
  if (!subject || !subject.startsWith('Patient/')) {
    throw new Error('The document\'s Composition has no subject that is a Patient in the document');
  }
  const entries = [];
  const counts = {};
  for (const { resource: r, target } of resources) {
    r.id = target.split('/')[1];
    if (r.meta) {
      delete r.meta.versionId;
      delete r.meta.lastUpdated;
    }
    relink(r);
    if (r.resourceType === 'Condition' && !(Array.isArray(r.category) && r.category.length)) {
      r.category = [{ coding: [{ system: CONDITION_CATEGORY, code: 'problem-list-item', display: 'Problem List Item' }] }];
    }
    if (r.resourceType === 'Patient' && !(Array.isArray(r.identifier) && r.identifier.some(i => i && i.value))) {
      r.identifier = [{ system: SEED_IDENTIFIER, value: r.id }];
    }
    entries.push({ fullUrl: `urn:fhirsmith:${target}`, resource: r, request: { method: 'PUT', url: target } });
    counts[r.resourceType] = (counts[r.resourceType] || 0) + 1;
  }
  // the document, and the DocumentReference $docref finds it by
  const binaryId = newId(prefix, 'document');
  entries.push({
    fullUrl: `urn:fhirsmith:Binary/${binaryId}`,
    resource: { resourceType: 'Binary', id: binaryId, contentType: 'application/fhir+json', data: Buffer.from(JSON.stringify(doc), 'utf8').toString('base64') },
    request: { method: 'PUT', url: `Binary/${binaryId}` }
  });
  const docRef = {
    resourceType: 'DocumentReference',
    id: newId(prefix, 'summary'),
    status: 'current',
    type: { coding: [{ system: LOINC, code: '60591-5', display: 'Patient summary Document' }] },
    subject: { reference: subject },
    date: doc.timestamp || composition.date,
    content: [{ attachment: { contentType: 'application/fhir+json', url: `Binary/${binaryId}`, ...(composition.title ? { title: composition.title } : {}) } }]
  };
  if (doc.identifier) {
    docRef.masterIdentifier = doc.identifier;
  }
  const authors = (composition.author || []).map(a => a && resolve(a.reference || '')).filter(Boolean).map(reference => ({ reference }));
  if (authors.length) {
    docRef.author = authors;
  }
  const period = (composition.event || []).map(e => e && e.period).find(p => p && (p.start || p.end));
  if (period) {
    docRef.context = { period };
  }
  if (!docRef.date) {
    delete docRef.date;
  }
  entries.push({ fullUrl: `urn:fhirsmith:DocumentReference/${docRef.id}`, resource: docRef, request: { method: 'PUT', url: `DocumentReference/${docRef.id}` } });
  counts.Binary = 1;
  counts.DocumentReference = (counts.DocumentReference || 0) + 1;
  return { bundle: { resourceType: 'Bundle', type: 'transaction', entry: entries }, patient: subject.split('/')[1], counts };
}

module.exports = { ipsToIpa, newId, SEED_IDENTIFIER };
