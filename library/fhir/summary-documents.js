//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A patient's summary documents, as the rest module's $docref gives them out, the tester's IPA runs
 * look for them, and the IPS module's Fetch Summary checks what it got: the document types (LOINC),
 * and whether a Bundle is an IPS document.
 *
 * @module library/fhir/summary-documents
 */

const LOINC = 'http://loinc.org';
// an IPS: Patient summary Document
const IPS_CODE = '60591-5';
// the summary document types: IPS, and C-CDA's CCD
const SUMMARY_TYPES = [IPS_CODE, '34133-9'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Whether a Bundle is an IPS document: a document whose Composition has the IPS type (LOINC 60591-5) */
function isIpsDocument(bundle) {
  if (!isObject(bundle) || bundle.resourceType !== 'Bundle' || bundle.type !== 'document') {
    return false;
  }
  const comp = Array.isArray(bundle.entry) && isObject(bundle.entry[0]) ? bundle.entry[0].resource : null;
  const codings = isObject(comp) && isObject(comp.type) && Array.isArray(comp.type.coding) ? comp.type.coding : [];
  return isObject(comp) && comp.resourceType === 'Composition' && codings.some(c => isObject(c) && c.system === LOINC && c.code === IPS_CODE);
}

module.exports = { LOINC, IPS_CODE, SUMMARY_TYPES, isIpsDocument };
