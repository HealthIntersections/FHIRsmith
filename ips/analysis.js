//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The analysis step: a look at each resource in the document (and at the Composition
 * section by section) for the things a reader should know before trusting it - extensions
 * (with their definitions, where they can be found), modifier extensions and implicitRules,
 * records that are inactive, entered in error or of unknown status, narrative or the lack of
 * it, a subject other than the document's or a focus, dates in the future, clinical dates after
 * the record date, a section's entry recorded after the document's date (what the structure
 * view marks "after document"), and for a few
 * resources, things particular to them (a Patient's links, a Composition that isn't final,
 * a section's emptyReason or author). And for the document as a whole, on the Composition: the
 * entries nothing in the document refers to (they aren't in the structure); how
 * it says there's nothing to report (negation) - with a section's emptyReason (the IPS
 * pattern), with entries whose codes say so, like No known allergy (the US Core pattern), or
 * not at all - with a warning when it uses more than one (common enough, but a consumer of the
 * document has to look for both); and an error when it has SNOMED CT codes that
 * don't say which edition they are from, and its nationality is unknown (so the edition can't
 * be worked out: the International Edition is assumed).
 *
 * It walks the same tree as the structure view (structure.js), and keeps a list of findings
 * for each resource and section, by the node's key; the analysis view shows the tree with
 * the findings under each node.
 *
 * A finding is { kind, text } - or for an extension { kind, url, path, found, title?,
 * description? } - where kind is one of
 *   error      SNOMED CT codes with no edition in a document of unknown nationality (red)
 *   ok         nothing to comment on
 *   narrative  whether there's narrative (always there; doesn't count against ok)
 *   extension  an extension (but not textLink)
 *   modifier   a modifier extension, or implicitRules (maroon)
 *   status     inactive, entered in error, unknown, or missing status (navy)
 *   subject    a subject other than the document's, or a focus (dark green)
 *   attention  a date in the future where one isn't expected, a clinical date after the
 *              date the resource was recorded, a section's entry recorded after the
 *              document's date, a primitive that has an
 *              extension instead of a value (a data-absent-reason, say), a Patient's link, a
 *              Composition that isn't final, an entry nothing in the document refers to (on
 *              the Composition, and on a section with an emptyReason when the entry is of
 *              the kind that would go in it)
 *   negation   how the document does negation (on the Composition; like narrative, always
 *              there, and doesn't count against ok); with warning: true when the document
 *              uses more than one approach - that's common, and not a problem, but
 *              consumers of the document need to pay attention to it
 *   note       anything else (a section's emptyReason, a section's author)
 *
 * @module ips/analysis
 */

const { contactFindings } = require('./contact-check');
const { structureTree, flatten, isObject, text, recordedOf, conceptWords, whatOf, whenOf } = require('./structure');
const { typeOf } = require('./terminology');
const { parseDate, documentDate, documentDateSource, isAfter } = require('./age');

// the resources whose status (or lifecycleStatus) is required, as the element that holds it
const STATUS_ELEMENTS = {
  Observation: 'status', DiagnosticReport: 'status', MedicationStatement: 'status', MedicationUsage: 'status', MedicationRequest: 'status',
  MedicationAdministration: 'status', MedicationDispense: 'status', Immunization: 'status', Procedure: 'status', CarePlan: 'status',
  ClinicalImpression: 'status', Flag: 'status', Consent: 'status', Encounter: 'status', DeviceUseStatement: 'status', DeviceUsage: 'status',
  Composition: 'status', Goal: 'lifecycleStatus', ServiceRequest: 'status', ImagingStudy: 'status', FamilyMemberHistory: 'status',
  RiskAssessment: 'status', DocumentReference: 'status', QuestionnaireResponse: 'status', NutritionOrder: 'status', ImmunizationRecommendation: null
};

// extensions not worth mentioning
const IGNORED_EXTENSIONS = new Set(['http://hl7.org/fhir/StructureDefinition/textLink']);

// ---- dates in the future ----
//
// Only elements the (R4) type model says are dates (date, dateTime, instant) are looked at,
// so a string or an identifier that happens to look like a date isn't one. Some dates are
// about the future by their nature, wherever they are; some resources are about the future
// - always, or while their status says the thing hasn't happened yet.

// the statuses of a request (or plan) that is over: its dates should be past
const CLOSED = new Set(['completed', 'revoked', 'cancelled', 'entered-in-error', 'stopped', 'failed', 'rejected']);
const open = (r) => !CLOSED.has(r.status);

// resources whose dates may be in the future, by type: a function of the resource that says
// whether they may (for that resource as it is)
const FUTURE_INTENT = {
  // about the future, whatever their status
  Appointment: () => true,
  AppointmentResponse: () => true,
  ImmunizationRecommendation: () => true,
  Schedule: () => true,
  Slot: () => true,
  // requests and plans, until they are over
  ServiceRequest: open,
  MedicationRequest: open,
  DeviceRequest: open,
  NutritionOrder: open,
  CommunicationRequest: open,
  SupplyRequest: open,
  VisionPrescription: open,
  CarePlan: open,
  Task: open,
  Goal: (r) => !CLOSED.has(r.lifecycleStatus),
  // events, while they are still to come
  Procedure: (r) => r.status === 'preparation',
  Encounter: (r) => r.status === 'planned',
  MedicationStatement: (r) => r.status === 'intended',
  MedicationUsage: (r) => r.status === 'intended',
  DeviceUseStatement: (r) => r.status === 'intended',
  DeviceUsage: (r) => r.status === 'intended'
};

/** Whether a resource's dates may be in the future. */
function mayBeFuture(r) {
  const f = FUTURE_INTENT[r.resourceType];
  return !!f && f(r);
}

// dates that are about the future by their nature, wherever they are: the end of a period
// (a name, an address, an identifier valid until; a prescription's validity), an expiry,
// a due date. By element name, or by the type they are in (a Timing is a schedule)
const FUTURE_ELEMENTS = new Set(['end', 'expirationDate', 'dueDate']);
const FUTURE_TYPES = new Set(['Timing']);
const DATE_TYPES = new Set(['date', 'dateTime', 'instant']);

const DATE_VALUE = /^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?)?)?)?$/;

/**
 * The earliest moment a date/dateTime/instant can mean, as ms, or null if it isn't one. With
 * local, a value with no time zone is taken as UTC (to compare with another with none).
 */
function earliest(v, local = false) {
  const m = DATE_VALUE.exec(v);
  if (!m) {
    return null;
  }
  const [, y, mo, d, h, mi, sec, tz] = m;
  if (h && tz) {
    const t = Date.parse(v);
    return Number.isNaN(t) ? null : t;
  }
  // no time zone: the earliest it could be anywhere (UTC+14)
  return Date.UTC(+y, mo ? +mo - 1 : 0, d ? +d : 1, h ? +h : 0, mi ? +mi : 0, sec ? +sec : 0) - (local ? 0 : 14 * 3600000);
}

/**
 * Walk a resource (or a section), calling visit(key, value, path) for every property, at
 * any depth, but not into contained resources (they are nodes of their own) nor into the
 * keys skipped. path is FHIRPath-like, from prefix; a primitive's extensions (_birthDate)
 * are at the primitive's path.
 */
function walk(node, prefix, skip, visit) {
  const go = (v, path) => {
    if (Array.isArray(v)) {
      v.forEach((x, i) => go(x, `${path}[${i}]`));
    } else if (isObject(v)) {
      for (const [k, x] of Object.entries(v)) {
        if (k === 'contained' || (path === prefix && skip.includes(k))) {
          continue;
        }
        const name = k.startsWith('_') ? k.substring(1) : k;
        visit(k, x, path, `${path}.${name}`);
        go(x, `${path}.${name}`);
      }
    }
  };
  go(node, prefix);
}

/**
 * The primitives that have an extension instead of a value: in JSON, a "_name" with
 * extensions and no "name" (or, in a list, a null where the "_name" entry has extensions). A
 * data-absent-reason, or some other extension standing in for the value - legal almost
 * everywhere in IPS, but often misread. As [path, urls].
 */
function extensionsWithoutValues(node, prefix, skip) {
  const out = [];
  const urlsOf = (e) => (isObject(e) && Array.isArray(e.extension) ? e.extension.filter(x => isObject(x) && text(x.url)).map(x => x.url) : []);
  const go = (v, path) => {
    if (Array.isArray(v)) {
      v.forEach((x, i) => go(x, `${path}[${i}]`));
      return;
    }
    if (!isObject(v)) {
      return;
    }
    for (const [k, x] of Object.entries(v)) {
      if (k === 'contained' || (path === prefix && skip.includes(k))) {
        continue;
      }
      if (k.startsWith('_') && k.length > 1) {
        const name = k.substring(1);
        const value = v[name];
        if (Array.isArray(x)) {
          x.forEach((e, i) => {
            const urls = urlsOf(e);
            const missing = !Array.isArray(value) || value[i] === null || value[i] === undefined;
            if (urls.length && missing) {
              out.push([`${path}.${name}[${i}]`, urls]);
            }
          });
        } else {
          const urls = urlsOf(x);
          if (urls.length && (value === null || value === undefined)) {
            out.push([`${path}.${name}`, urls]);
          }
        }
        continue;
      }
      go(x, `${path}.${k}`);
    }
  };
  go(node, prefix);
  return out;
}

/** The extensions and modifier extensions on a resource or section, as [kind, url, path]. */
function extensionsIn(node, prefix, skip) {
  const out = [];
  walk(node, prefix, skip, (k, v, at) => {
    if ((k === 'extension' || k === 'modifierExtension') && Array.isArray(v)) {
      for (const ext of v) {
        // an extension's own parts (relative urls) are part of it, not extensions of their own
        if (isObject(ext) && text(ext.url) && /^[a-z][a-z0-9+.-]*:/i.test(ext.url) && !IGNORED_EXTENSIONS.has(ext.url)) {
          out.push([k === 'modifierExtension' ? 'modifier' : 'extension', ext.url, at]);
        }
      }
    }
  });
  return out;
}

/** Just after the latest moment a date/dateTime/instant can mean (the end of it, exclusive), as ms, or null if it isn't one. local as for earliest. */
function latest(v, local = false) {
  const m = DATE_VALUE.exec(v);
  if (!m) {
    return null;
  }
  const [, y, mo, d, h, mi, sec, tz] = m;
  const end = !mo ? Date.UTC(+y + 1, 0, 1) : !d ? Date.UTC(+y, +mo, 1) : !h ? Date.UTC(+y, +mo - 1, +d + 1) :
    Date.UTC(+y, +mo - 1, +d, +h, +mi, sec ? +sec + 1 : 60);
  if (h && tz) {
    const offset = tz === 'Z' ? 0 : (tz[0] === '-' ? -1 : 1) * (parseInt(tz.substring(1, 3), 10) * 60 + parseInt(tz.substring(4, 6), 10));
    return end - offset * 60000;
  }
  // no time zone: the latest it could be anywhere (UTC-12, with a margin)
  return end + (local ? 0 : 14 * 3600000);
}

// ---- when it happened, and when it was recorded ----
//
// What a resource records can't have happened after it was recorded: its clinical dates (the
// start of a period, or a point in time) should be on or before its record date (structure.js
// recordedOf). Not for resources about the future (FUTURE_INTENT), and not period ends: an
// end can be planned. Partial dates and dates with no time zone are given the benefit of the
// doubt: it's only after if it can't be otherwise - but two dates with no time zone are taken
// to be in the same one.

// the clinical dates, by element path (an element in an array is looked at in each)
const CLINICAL_PATHS = [
  'onsetDateTime', 'onsetPeriod.start', 'abatementDateTime', 'abatementPeriod.start', 'lastOccurrence', 'reaction.onset',
  'occurrenceDateTime', 'occurrencePeriod.start', 'performedDateTime', 'performedPeriod.start', 'effectiveDateTime', 'effectiveInstant',
  'effectivePeriod.start', 'whenPrepared', 'whenHandedOver'
];

/** The values at a path, through arrays, as [path, value]. */
function valuesAt(node, parts, path, out = []) {
  if (Array.isArray(node)) {
    node.forEach((v, i) => valuesAt(v, parts, `${path}[${i}]`, out));
  } else if (parts.length === 0) {
    if (typeof node === 'string') {
      out.push([path, node]);
    }
  } else if (isObject(node)) {
    valuesAt(node[parts[0]], parts.slice(1), `${path}.${parts[0]}`, out);
  }
  return out;
}

/**
 * The clinical dates in a resource that are after it was recorded, as [path, value], with the
 * record date ({ path, value }); none if it doesn't say when it was recorded.
 */
function afterRecorded(r, prefix) {
  const rec = recordedOf(r);
  if (!rec || latest(rec.value) === null) {
    return { recorded: rec, after: [] };
  }
  const zoned = (v) => /T.*(Z|[+-]\d\d:\d\d)$/.test(v);
  const after = [];
  for (const p of CLINICAL_PATHS) {
    for (const [path, v] of valuesAt(r, p.split('.'), prefix)) {
      const local = !zoned(v) && !zoned(rec.value);
      const t = earliest(v, local);
      if (t !== null && t >= latest(rec.value, local)) {
        after.push([path, v]);
      }
    }
  }
  return { recorded: rec, after };
}

/**
 * The dates after now in a resource or section, as [path, value]: the elements whose type is
 * date, dateTime or instant, walking the resource with the type model - but not those about
 * the future by their nature (FUTURE_ELEMENTS, FUTURE_TYPES), nor inside extensions (what
 * their dates mean isn't known), nor elements the model doesn't know.
 * @param {Object} node - the resource, or a section
 * @param {string} modelPath - the model's path for node: the resource type, or Composition.section
 * @param {string} prefix - the path shown for node
 * @param {string[]} skip - keys of node not to look in (a Composition's sections)
 * @param {number} now - in ms
 * @param {Object|null} structures - the R4 StructureDefinitions (none: no dates are found)
 */
function futureDates(node, modelPath, prefix, skip, now, structures) {
  const out = [];
  const go = (obj, model, shown, top) => {
    for (const [k, v] of Object.entries(obj)) {
      if (v === null || k === 'resourceType' || k === 'contained' || k === 'extension' || k === 'modifierExtension' ||
        k.startsWith('_') || (top && skip.includes(k)) || FUTURE_ELEMENTS.has(k)) {
        continue;
      }
      const resolved = typeOf(structures, `${model}.${k}`);
      if (!resolved || FUTURE_TYPES.has(resolved.type)) {
        continue;
      }
      const items = Array.isArray(v) ? v : [v];
      items.forEach((item, i) => {
        const path = `${shown}.${k}${Array.isArray(v) ? `[${i}]` : ''}`;
        if (DATE_TYPES.has(resolved.type)) {
          const t = typeof item === 'string' ? earliest(item) : null;
          if (t !== null && t > now) {
            out.push([path, item]);
          }
        } else if (isObject(item)) {
          if (resolved.type === 'BackboneElement' || resolved.type === 'Element') {
            go(item, resolved.path, path, false);
          } else if (/^[A-Z]/.test(resolved.type) && !['Resource', 'Narrative', 'Extension'].includes(resolved.type)) {
            // a datatype: its own elements are defined on the type
            go(item, resolved.type, path, false);
          }
        }
      });
    }
  };
  go(node, modelPath, prefix, true);
  return out;
}

/** A CodeableConcept or Coding's code is one of codes. */
const hasCode = (cc, codes) => (Array.isArray(cc?.coding) ? cc.coding : []).some(c => isObject(c) && codes.includes(c.code));

/** A Reference, as words. */
function referenceWords(ref) {
  if (!isObject(ref)) {
    return '';
  }
  const id = isObject(ref.identifier) ? [text(ref.identifier.system), text(ref.identifier.value)].filter(Boolean).join('|') : '';
  return [text(ref.reference) || id, text(ref.display) ? `"${ref.display}"` : ''].filter(Boolean).join(' ') || '(empty reference)';
}

/**
 * Whether two references are to the same thing: they resolve to the same resource in the
 * document, or are the same string, or have the same identifier (system and value).
 */
function sameReference(a, fromA, b, fromB, resolve) {
  if (text(a.reference) && text(b.reference)) {
    const ta = resolve(fromA, a.reference);
    const tb = resolve(fromB, b.reference);
    if (ta && tb) {
      return ta.key === tb.key;
    }
    if (a.reference === b.reference) {
      return true;
    }
  }
  const ia = a.identifier;
  const ib = b.identifier;
  return isObject(ia) && isObject(ib) && text(ia.value) !== '' && ia.system === ib.system && ia.value === ib.value;
}

/** The findings common to resources and sections: extensions, narrative, focus, future dates. */
async function common(findings, thing, modelPath, prefix, skip, options, cache) {
  for (const [kind, url, path] of extensionsIn(thing, prefix, skip)) {
    if (!cache.has(url)) {
      let def = null;
      if (options.lookupExtension) {
        try {
          def = await options.lookupExtension(url);
        } catch (e) {
          def = null;
        }
      }
      cache.set(url, def);
    }
    const def = cache.get(url);
    findings.push({ kind, url, path, found: !!def, ...(def ? { title: text(def.title) || text(def.name), description: text(def.description) } : {}) });
  }
  for (const [path, urls] of extensionsWithoutValues(thing, prefix, skip)) {
    findings.push({ kind: 'attention', text: `There is no value at "${path}" - instead, the extension ${urls.join(', ')} is found. ` +
      'Check that this is truly necessary - such values are often misinterpreted' });
  }
  const focus = Array.isArray(thing.focus) ? thing.focus.filter(isObject) : isObject(thing.focus) ? [thing.focus] : [];
  if (focus.length) {
    findings.push({ kind: 'subject', text: `Has a focus: ${focus.map(referenceWords).join(', ')}` });
  }
  if (!mayBeFuture(thing)) {
    for (const [path, v] of futureDates(thing, modelPath, prefix, skip, options.now, options.structures || null)) {
      findings.push({ kind: 'attention', text: `A date in the future: ${path} = ${v}` });
    }
  }
}

/** The narrative finding. */
function narrativeOf(thing) {
  const div = text(thing.text?.div);
  return div ? { kind: 'narrative', text: `Has narrative${text(thing.text.status) ? ` (${thing.text.status})` : ''}` } : { kind: 'narrative', text: 'No narrative' };
}

/** What to say about a resource (the Composition without its sections). */
async function analyseResource(node, ctx, parent = null) {
  const r = node.resource;
  const type = r.resourceType;
  const prefix = type || 'Resource';
  const skip = node.kind === 'root' ? ['section'] : [];
  const findings = [];
  if (text(r.implicitRules)) {
    findings.push({ kind: 'modifier', text: `implicitRules: ${r.implicitRules}` });
  }
  // status: inactive, entered in error, unknown, or missing
  if (r.active === false) {
    findings.push({ kind: 'status', text: 'Not active (active = false)' });
  }
  const statusElement = Object.prototype.hasOwnProperty.call(STATUS_ELEMENTS, type) ? STATUS_ELEMENTS[type] : 'status';
  const status = statusElement ? r[statusElement] : undefined;
  if (status === 'entered-in-error') {
    findings.push({ kind: 'status', text: `Entered in error (${statusElement} = entered-in-error)` });
  } else if (status === 'unknown') {
    findings.push({ kind: 'status', text: `Status unknown (${statusElement} = unknown)` });
  } else if (status === undefined && statusElement && STATUS_ELEMENTS[type]) {
    findings.push({ kind: 'status', text: `No ${statusElement} (a ${type} should have one)` });
  }
  if ((type === 'Condition' || type === 'AllergyIntolerance') && hasCode(r.verificationStatus, ['entered-in-error'])) {
    findings.push({ kind: 'status', text: 'Entered in error (verificationStatus = entered-in-error)' });
  }
  if (type === 'Composition' && text(status) && status !== 'final' && status !== 'entered-in-error' && status !== 'unknown') {
    findings.push({ kind: 'attention', text: `The Composition's status is ${status}, not final` });
  }
  // the subject: is it the document's?
  if (node.kind !== 'root') {
    const subject = isObject(r.subject) ? r.subject : isObject(r.patient) ? r.patient : null;
    const docSubject = ctx.comp.subject;
    if (subject && isObject(docSubject) && !sameReference(subject, node.entry, docSubject, ctx.rootEntry, ctx.resolve)) {
      findings.push({ kind: 'subject', text: `The subject (${referenceWords(subject)}) is not the document's subject (${referenceWords(docSubject)})` });
    }
  }
  if (type === 'Patient') {
    for (const link of Array.isArray(r.link) ? r.link.filter(isObject) : []) {
      const target = isObject(link.other) && text(link.other.reference) ? ctx.resolve(node.entry, link.other.reference) : null;
      findings.push({ kind: 'attention', text: `Linked${text(link.type) ? ` (${link.type})` : ''} to ${referenceWords(link.other)}${target ? '' : ' - not in the document'}` });
    }
  }
  // email addresses and phone numbers that may reach a real person (contact-check.js)
  for (const t of contactFindings(r, prefix, skip, ctx.options.jurisdiction || null)) {
    findings.push({ kind: 'attention', text: t });
  }
  await common(findings, r, type || 'Resource', prefix, skip, ctx.options, ctx.cache);
  if (node.kind !== 'root' && !mayBeFuture(r)) {
    const { recorded, after } = afterRecorded(r, prefix);
    for (const [path, v] of after) {
      findings.push({ kind: 'attention', text: `${path} (${v}) is after the date it was recorded (${prefix}.${recorded.path} = ${recorded.value})` });
    }
  }
  // a section's entry recorded after the document's date: the document can't hold what was
  // recorded after it was written. The same test as the structure view's age column (age.js)
  if (ctx.docDate && parent?.kind === 'section' && node.path.startsWith('entry[')) {
    const rec = recordedOf(r);
    const when = rec ? parseDate(rec.value) : null;
    if (when && isAfter(when, ctx.docDate)) {
      findings.push({ kind: 'attention', text: `Recorded after the document: ${prefix}.${rec.path} (${rec.value}) is after the document's date (${ctx.docDateSource} = ${ctx.docDate.value})` });
    }
  }
  return finish(findings, narrativeOf(r));
}

/** What to say about a section. */
async function analyseSection(node, ctx) {
  const sec = node.section;
  const findings = [];
  if (isObject(sec.emptyReason)) {
    // why it is empty: worth saying, but not a problem
    findings.push({ kind: 'empty', text: `Empty: ${conceptWords(sec.emptyReason) || '(no reason given)'}` });
    // but the document has what would go in it, in no section
    const unplaced = node.children.length ? [] : (ctx.unreferenced || []).filter(u => belongsIn(sec, u.resource));
    if (unplaced.length) {
      findings.push({ kind: 'attention', text: `The emptyReason says ${conceptWords(sec.emptyReason) || '(no reason given)'}, but the document has ` +
        `${unplaced.length === 1 ? 'an entry' : `${unplaced.length} entries`} that would belong in this section, and ${unplaced.length === 1 ? 'is' : 'are'} not referenced from it ` +
        `(or from anything else in the document): ${unplaced.map(u => u.words).join('; ')}` });
    }
  }
  const own = Array.isArray(sec.author) ? sec.author.filter(isObject) : [];
  if (own.length) {
    const parent = node.parentAuthors || [];
    const same = own.length === parent.length && own.every(a => parent.some(b => sameReference(a, ctx.rootEntry, b, ctx.rootEntry, ctx.resolve)));
    if (!same) {
      findings.push({ kind: 'note', text: `The author (${own.map(referenceWords).join(', ')}) is not ${node.nested ? 'the containing section\'s' : 'the Composition\'s'}` +
        (parent.length ? ` (${parent.map(referenceWords).join(', ')})` : ' (none)') });
    }
  }
  await common(findings, sec, 'Composition.section', 'section', ['section'], ctx.options, ctx.cache);
  return finish(findings, narrativeOf(sec));
}

// ---- saying there's nothing to report ----
//
// There are two ways: the section is empty, and its emptyReason says why (nilknown - nothing
// known - or notasked / unavailable - no information), which is the IPS pattern; or the
// section has an entry whose code says so (No known allergy; No information about allergies),
// which is the US Core pattern. Either is fine, but a document that uses both makes the
// reader (and a program) look for it in two places.

// the emptyReasons that say there's nothing to report (not withheld, closed or not started)
const NOTHING_REASONS = new Set(['nilknown', 'notasked', 'unavailable']);
// the IPS absent-unknown codes: no-known-* (a negation) and no-*-info (no information)
const IPS_ABSENT_UNKNOWN = 'http://hl7.org/fhir/uv/ips/CodeSystem/absent-unknown-uv-ips';
const SCT = 'http://snomed.info/sct';
// SNOMED CT codes that say there's nothing to report: the US Core refutation codes (No known
// allergy, ...drug, environmental, food, latex and insect allergy), No current problems or
// disability, and Patient not asked
const SCT_NOTHING = new Set(['716186003', '409137002', '428607008', '429625007', '716184000', '1003774007', '160245001', '1631000175102']);
// where a resource's code that would say so is
const CODE_ELEMENTS = ['code', 'medicationCodeableConcept', 'vaccineCode'];

/** The coding in a resource that says there's nothing to report, if there is one. */
function nothingCoding(r) {
  for (const e of CODE_ELEMENTS) {
    for (const c of Array.isArray(r[e]?.coding) ? r[e].coding.filter(isObject) : []) {
      if ((c.system === IPS_ABSENT_UNKNOWN && text(c.code)) || (c.system === SCT && SCT_NOTHING.has(c.code))) {
        return c;
      }
    }
  }
  return null;
}

/** A section node's title, as plain text. */
const sectionTitle = (node) => text(node.section.title) ? node.section.title : text(node.section.code?.text) ? node.section.code.text :
  (Array.isArray(node.section.code?.coding) && node.section.code.coding.find(c => text(c?.display))?.display) || node.path;

/**
 * How the document does negation: a finding of kind negation - for none, one approach, or more
 * than one (with warning: true: consumers of the document need to look for each).
 * @param {Object} top - the structure tree
 */
function negationOf(top) {
  const reasons = [];
  const codes = [];
  const sectionOf = new Map();
  for (const [node, , parent] of flatten(top)) {
    const section = node.kind === 'section' ? node : parent ? sectionOf.get(parent) : null;
    sectionOf.set(node, section);
    if (node.kind === 'section') {
      const reason = (Array.isArray(node.section.emptyReason?.coding) ? node.section.emptyReason.coding : []).find(c => isObject(c) && NOTHING_REASONS.has(c.code));
      if (reason) {
        reasons.push(`${sectionTitle(node)}: ${conceptWords(node.section.emptyReason)}`);
      }
    } else if (node.kind === 'resource' && section && isObject(node.resource)) {
      const c = nothingCoding(node.resource);
      if (c) {
        codes.push(`${sectionTitle(section)}: ${text(c.display) || c.code}`);
      }
    }
  }
  const byReason = `section emptyReason (${reasons.join('; ')})`;
  const byCode = `codes in entries (${[...new Set(codes)].join('; ')})`;
  if (reasons.length && codes.length) {
    return { kind: 'negation', warning: true, text: `Negation: more than one approach - ${byReason}, and ${byCode}. Consumers of this document need to pay attention to both` };
  }
  if (reasons.length || codes.length) {
    return { kind: 'negation', text: `Negation: ${reasons.length ? byReason : byCode}` };
  }
  return { kind: 'negation', text: 'Negation: none observed' };
}

// ---- SNOMED CT codes with no edition ----
//
// A SNOMED CT code means what its edition says it means, and only the version says which edition
// that is (http://snomed.info/sct/[module](/version/[date])). With none, the edition comes from the
// nation the document is from (the nationality step, and the national profile's edition) - and
// when that isn't known either, there's no telling: the International Edition is assumed.

// a version that names an edition
const SCT_EDITION = /^http:\/\/snomed\.info\/x?sct\/\d+(\/version\/\d+)?$/;
// how many codes the finding names
const MAX_NAMED_CODES = 3;

/** The SNOMED CT codings (and Quantities) anywhere in a resource that don't name an edition. */
function noEdition(node, out) {
  if (Array.isArray(node)) {
    for (const n of node) {
      noEdition(n, out);
    }
  } else if (isObject(node)) {
    if (node.system === SCT && text(node.code) && !(typeof node.version === 'string' && SCT_EDITION.test(node.version))) {
      out.push(node);
    }
    for (const v of Object.values(node)) {
      if (typeof v === 'object') {
        noEdition(v, out);
      }
    }
  }
  return out;
}

/**
 * The error when the document has SNOMED CT codes with no edition and its nationality is unknown,
 * or null.
 * @param {Object} bundle - the document
 */
function unknownEdition(bundle) {
  const codes = noEdition(Array.isArray(bundle.entry) ? bundle.entry.map(e => isObject(e) ? e.resource : null) : [], []);
  if (!codes.length) {
    return null;
  }
  const named = [...new Set(codes.map(c => text(c.display) ? `${c.code} ${c.display}` : c.code))];
  const list = named.slice(0, MAX_NAMED_CODES).join(', ') + (named.length > MAX_NAMED_CODES ? `, and ${named.length - MAX_NAMED_CODES} more` : '');
  return { kind: 'error', text: `${codes.length} SNOMED CT code${codes.length === 1 ? ' does' : 's do'} not say which edition ${codes.length === 1 ? 'it is' : 'they are'} from (${list}), ` +
    'and the jurisdiction of the document is unknown, so the edition cannot be worked out. The International Edition of SNOMED CT is assumed' };
}

// ---- entries nothing refers to ----
//
// A document's entries should all be reached from the Composition, through the references in it
// and in what it refers to; the validator says so too (BUNDLE_BUNDLE_ENTRY_ORPHAN_DOCUMENT, or a
// warning that the entry is only reached by a link back from it). As there, a Provenance (which
// refers to what it is about, and is expected not to be referred to) is left out. An entry
// nothing refers to doesn't appear in the structure, so it's said on the Composition - and on a
// section that says it's empty, when the entry is of the kind that would go in it.

/** The entities escape-html makes, back to text (whatOf and whenOf give html). */
function unescapeHtml(s) {
  return s.split('&lt;').join('<').split('&gt;').join('>').split('&quot;').join('"').split('&#39;').join('\'').split('&amp;').join('&');
}

/**
 * The entries the structure doesn't reach, as {index, resource, words}.
 * @param {Object} bundle
 * @param {Object} top - the structure tree
 */
function unreferencedOf(bundle, top) {
  const reached = new Set();
  for (const [node] of flatten(top)) {
    if (typeof node.key === 'string' && node.key.startsWith('e')) {
      reached.add(node.key.split('#')[0]);
    }
  }
  const entries = Array.isArray(bundle.entry) ? bundle.entry : [];
  const out = [];
  entries.forEach((e, i) => {
    const r = e?.resource;
    if (i === 0 || !isObject(r) || reached.has(`e${i}`) || r.resourceType === 'Provenance') {
      return;
    }
    const what = unescapeHtml(whatOf(r));
    const when = unescapeHtml(whenOf(r));
    const about = [what, when ? `(${when})` : ''].filter(Boolean).join(' ');
    out.push({ index: i, resource: r, words: `entry[${i}] ${r.resourceType || '?'}${text(r.id) ? `/${r.id}` : ''}${about ? ` - ${about}` : ''}` });
  });
  return out;
}

const LOINC = 'http://loinc.org';
const OBS_CATEGORY = 'http://terminology.hl7.org/CodeSystem/observation-category';
// the vital signs (the FHIR vital signs profiles' codes), for an Observation that doesn't say
// it's one with its category
const VITAL_SIGNS = new Set(['85353-1', '9279-1', '8867-4', '2708-6', '59408-5', '8310-5', '8302-2', '9843-4', '29463-7', '39156-5', '85354-9', '8480-6', '8462-4']);

/** An Observation's categories (codes in observation-category), and vital-signs if its code is one. */
function observationCategories(r) {
  const out = new Set();
  for (const cc of Array.isArray(r.category) ? r.category : [r.category]) {
    for (const c of Array.isArray(cc?.coding) ? cc.coding : []) {
      if (isObject(c) && c.system === OBS_CATEGORY && text(c.code)) {
        out.add(c.code);
      }
    }
  }
  if ((Array.isArray(r.code?.coding) ? r.code.coding : []).some(c => isObject(c) && c.system === LOINC && VITAL_SIGNS.has(c.code))) {
    out.add('vital-signs');
  }
  return out;
}

// what goes in the IPS sections, by the section's LOINC code: resource types, or for
// Observations, the categories
const SECTION_CONTENT = {
  '11450-4': { types: ['Condition'] },
  '11348-0': { types: ['Condition'] },
  '48765-2': { types: ['AllergyIntolerance'] },
  '10160-0': { types: ['MedicationStatement', 'MedicationUsage', 'MedicationRequest', 'MedicationAdministration', 'MedicationDispense'] },
  '11369-6': { types: ['Immunization', 'ImmunizationRecommendation'] },
  '47519-4': { types: ['Procedure'] },
  '46264-8': { types: ['DeviceUseStatement', 'DeviceUsage'] },
  '30954-2': { types: ['DiagnosticReport'], categories: ['laboratory', 'imaging'] },
  '8716-3': { categories: ['vital-signs'] },
  '29762-2': { categories: ['social-history'] },
  '18776-5': { types: ['CarePlan'] },
  '42348-3': { types: ['Consent'] },
  '104605-1': { types: ['Flag'] }
};

/** Whether a resource is of the kind that goes in a section (by the section's LOINC code). */
function belongsIn(sec, r) {
  const codes = (Array.isArray(sec.code?.coding) ? sec.code.coding : []).filter(c => isObject(c) && c.system === LOINC).map(c => c.code);
  return codes.some(code => {
    const content = SECTION_CONTENT[code];
    if (!content) {
      return false;
    }
    if (r.resourceType === 'Observation') {
      const cats = observationCategories(r);
      return (content.categories || []).some(c => cats.has(c));
    }
    return (content.types || []).includes(r.resourceType);
  });
}

/** All OK when there's nothing but the narrative to say; the narrative last. */
function finish(findings, narrative) {
  return findings.length === 0 ? [{ kind: 'ok', text: 'All OK' }, narrative] : [...findings, narrative];
}

/**
 * Analyse a document.
 * @param {Object} bundle - the document
 * @param {{lookupExtension?: Function, now?: number, jurisdiction?: string|null, structures?: Object}} options -
 *   lookupExtension(url) -> a definition ({title, name, description}) or null, perhaps async;
 *   now in ms; jurisdiction: the nation the document is from (the nationality step) - null when
 *   it isn't known, and then SNOMED CT codes with no edition are an error. Left out, they aren't
 *   looked at. structures: the R4 StructureDefinitions, for the types of elements (dates in the
 *   future); without them, dates aren't looked at
 * @returns {Promise<{items: Object, counts: Object}|null>} the findings by node key, or
 *   null when the document has no Composition
 */
async function analyseDocument(bundle, options = {}) {
  const top = structureTree(bundle);
  if (!top) {
    return null;
  }
  const ctx = {
    options: { ...options, now: typeof options.now === 'number' ? options.now : Date.now() },
    cache: new Map(), comp: top.resource, rootEntry: top.entry, resolve: top.resolve, unreferenced: unreferencedOf(bundle, top),
    // the document's date (Composition.date, else Bundle.timestamp), parsed; null if it has none
    docDate: parseDate(documentDate(bundle)), docDateSource: documentDateSource(bundle)
  };
  const items = {};
  const counts = { nodes: 0, ok: 0, extensions: 0, notFound: 0 };
  for (const [node, , parent] of flatten(top)) {
    if (node.kind !== 'root' && node.kind !== 'resource' && node.kind !== 'section') {
      continue;
    }
    const findings = node.kind === 'section' ? await analyseSection(node, ctx) : await analyseResource(node, ctx, parent);
    items[node.key] = findings;
    counts.nodes++;
    for (const f of findings) {
      if (f.kind === 'ok') {
        counts.ok++;
      } else if (f.url) {
        counts.extensions++;
        if (!f.found) {
          counts.notFound++;
        }
      }
    }
  }
  // the document as a whole, on the Composition, before its narrative
  const whole = [];
  if (options.jurisdiction === null) {
    const edition = unknownEdition(bundle);
    if (edition) {
      whole.push(edition);
    }
  }
  for (const u of ctx.unreferenced) {
    whole.push({ kind: 'attention', text: `Not referenced from the Composition, or from anything it refers to: ${u.words}` });
  }
  whole.push(negationOf(top));
  const findings = items[top.key];
  if (whole.some(f => f.kind !== 'negation') && findings[0].kind === 'ok') {
    findings.shift();
    counts.ok--;
  }
  findings.splice(findings.length - 1, 0, ...whole);
  return { items, counts };
}

/**
 * The analysis step: the document as submitted (the master - it runs first, before anything
 * adorns the analysed copy) is analysed, and the findings kept as the step's result.
 */
const analysisStep = {
  name: 'analysis',
  async run(row, project, module) {
    const started = Date.now();
    const lookupExtension = typeof module.lookupExtension === 'function' ? (url) => module.lookupExtension(url) : null;
    // the nation the document is from: the nationality step runs first (null when it isn't known)
    const jurisdiction = module.store.readResult(row.id, 'nationality')?.result?.jurisdiction || null;
    const structures = await module.structures().catch(() => null);
    const out = await analyseDocument(row.bundle, { lookupExtension, jurisdiction, structures });
    if (!out) {
      throw new Error('The document has no Composition');
    }
    module.store.saveResult(row.id, 'analysis', { ms: Date.now() - started, ...out });
    const { nodes, ok, extensions } = out.counts;
    return `analysis: ${nodes - ok} of ${nodes} resources and sections with something to note` +
      (extensions ? `, ${extensions} extension${extensions === 1 ? '' : 's'}` : '');
  }
};

module.exports = { analyseDocument, analysisStep, extensionsIn, futureDates, mayBeFuture, earliest, latest, afterRecorded, CLINICAL_PATHS, STATUS_ELEMENTS, FUTURE_INTENT };
