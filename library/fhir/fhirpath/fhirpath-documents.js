//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath functions that use the host's services or work on documents: resolve(),
 * conformsTo(), memberOf(), htmlChecks(), hasTemplateIdOf(), and the document functions
 * (section(), entry(), entryIn(), resources(), resourcesIn(), sameSubject(), isKnown(), hasData(),
 * hasCoding()). A port of the Java FHIRPathEngine's and of Java's DocumentFunctions (the R6 engine,
 * org.hl7.fhir.services.fhirpath, core commit 51c48e6c9c), as methods on the engine's class. See
 * DocumentFunctions.java for what the document functions do.
 *
 * The host services they use (claude/js-validator-design.md 3.6.1), all optional, given the
 * evaluation's frame after the app context:
 *  - resources.resolveReference(engine, appContext, frame, url, identifier, refContext), and
 *    resources.findContainingResource(appContext, item)
 *  - conformance.conformsTo(engine, appContext, frame, item, url)
 *  - terminology.resolveValueSet(engine, appContext, frame, url): the ValueSet, or null; and
 *    terminology.validateCode(engine, appContext, frame, item, valueSet, options), for a code, Coding
 *    or CodeableConcept (an Element): { ok, errorClass, unknownSystems, message }, where errorClass is
 *    the name of Java's TerminologyServiceErrorClass. The options are the frame's
 *    settings.terminologyServiceOptions, with guessSystem where Java adds it (see terminologyOptions)
 *
 * @module library/fhir/fhirpath/fhirpath-documents
 */

const { XMLParser, XMLValidator } = require('fast-xml-parser');
const parse5 = require('parse5');
const { javaTrim } = require('./fhirpath-strings');
const { addAll } = require('../../utils/utilities');

/** An answer from the terminology service that couldn't decide (Java's isInfrastructure, and the others) */
const INFRASTRUCTURE_ERRORS = ['NOSERVICE', 'SERVER_ERROR', 'VALUESET_UNSUPPORTED'];
const MEMBERSHIP_UNDECIDED = [...INFRASTRUCTURE_ERRORS, 'CODESYSTEM_UNSUPPORTED', 'CODESYSTEM_UNSUPPORTED_VERSION', 'INTERNAL_ERROR',
  'TOO_COSTLY', 'VALUESET_UNKNOWN'];
const DOCUMENT_UNDECIDED = [...INFRASTRUCTURE_ERRORS, 'VALUESET_UNKNOWN', 'TOO_COSTLY', 'INTERNAL_ERROR'];

const CODE_ELEMENTS = ['code', 'vaccineCode', 'medication'];

/**
 * The options for the terminology service: the frame's settings.terminologyServiceOptions, with what
 * the function adds (as Java's ValidationOptions.withGuessSystem()), in a new object
 */
function terminologyOptions(frame, extra = {}) {
  return { ...frame.settings.terminologyServiceOptions, ...extra };
}
const LIST_EMPTY_REASON = 'http://terminology.hl7.org/CodeSystem/list-empty-reason';

const isEmptyString = (s) => s == null || s === '';
const sameString = (a, b) => (a == null ? b == null : a === b);
const isAsciiLetterOrDigit = (ch) => /^[a-zA-Z0-9]$/.test(ch);

/** As Java's Utilities.isAbsoluteUrl */
function isAbsoluteUrl(ref) {
  if (ref == null || !ref.includes(':')) {
    return false;
  }
  const scheme = ref.substring(0, ref.indexOf(':'));
  const details = ref.substring(ref.indexOf(':') + 1);
  const isToken = /^[0-9a-zA-Z_][0-9a-zA-Z_.-]*$/.test(scheme);
  return (['http', 'https', 'urn', 'file:'].includes(scheme) || (isToken && scheme === scheme.toLowerCase())
    || ['urn:iso:', 'urn:iso-iec:', 'urn:iso-cie:', 'urn:iso-astm:', 'urn:iso-ieee:', 'urn:iec:'].some(p => ref.startsWith(p)))
    && details.length > 0 && !details.includes(' ');
}

// ---- access to elements -----------------------------------------------------------------------

const children = (item, name) => (item == null || item.isSystem() ? [] : item.getChildrenByName(name));
const single = (item, name) => children(item, name)[0] || null;
const primitive = (item, name) => {
  const v = single(item, name);
  return v == null ? null : v.primitiveValue();
};
/** As Java's getIdBase: a resource's id */
const idOf = (item) => primitive(item, 'id');

/** min and max: min a non-negative integer, max an integer no less than min, or -1 (no maximum) */
class Bounds {
  constructor(min, max) {
    this.min = min;
    this.max = max;
  }

  within(count) {
    return count >= this.min && (this.max < 0 || count <= this.max);
  }
}

Bounds.ANY = new Bounds(0, -1);
Bounds.ONE = new Bounds(1, 1);

const isOmitted = (param) => param == null || param.length === 0;

function nonNegative(s) {
  if (s == null || s === '' || s.length > 9 || !/^[0-9]+$/.test(s)) {
    return null;
  }
  return Number(s);
}

/** a canonical URL: scheme:rest, with |version or not, no whitespace */
function isCanonical(url) {
  if (url == null || url.length > 320) {
    return false;
  }
  const colon = url.indexOf(':');
  if (colon < 1 || !/\p{L}/u.test(url.charAt(0))) {
    return false;
  }
  for (let i = 0; i < colon; i++) {
    const ch = url.charAt(i);
    if (!(/[\p{L}\p{Nd}]/u.test(ch) || ch === '+' || ch === '.' || ch === '-')) {
      return false;
    }
  }
  const bar = url.indexOf('|');
  if (bar >= 0 && (bar === url.length - 1 || url.indexOf('|', bar + 1) >= 0)) {
    return false;
  }
  if (colon === (bar >= 0 ? bar : url.length) - 1) {
    return false;
  }
  return !/\s/.test(url);
}

const isTypeName = (s) => s != null && s.length >= 2 && s.length <= 64 && /^[A-Z][A-Za-z]*$/.test(s);

function isRestfulId(id) {
  return id.length > 0 && id.length <= 64 && /^[A-Za-z0-9.-]+$/.test(id);
}

/** The base a relative reference is resolved against (see DocumentFunctions.restfulBase) */
function restfulBase(fullUrl, type, id) {
  if (fullUrl == null || type == null || id == null || !isRestfulId(id)) {
    return null;
  }
  const own = type + '/' + id;
  if (!fullUrl.endsWith(own)) {
    return null;
  }
  const base = fullUrl.substring(0, fullUrl.length - own.length);
  if (base === '') {
    return base;
  }
  let rest;
  if (base.startsWith('http://')) {
    rest = base.substring(7);
  } else if (base.startsWith('https://')) {
    rest = base.substring(8);
  } else {
    return null;
  }
  if (rest !== '' && !rest.endsWith('/')) {
    return null;
  }
  for (const ch of rest) {
    if (!(isAsciiLetterOrDigit(ch) || '\\.:%$-_/'.includes(ch))) {
      return null;
    }
  }
  return base;
}

/**
 * The document functions for one function call (Java's DocumentFunctions): it keeps the sections of
 * each Composition and the index of each document, so a call on many sections doesn't walk the
 * document again for each one
 */
class DocumentFunctions {
  constructor(engine, context, expr) {
    this.engine = engine;
    this.context = context;
    this.expr = expr;
    this.sectionsOf = new Map();
    this.bundleIndexes = new Map();
  }

  check() {
    this.engine.checkLimits(this.context, this.expr, null);
  }

  checkNow() {
    this.engine.checkLimitsNow(this.context, this.expr);
  }

  error(id, ...args) {
    return this.engine.makeException(this.context.frame, null, id, ...args);
  }

  // ---- parameters ---------------------------------------------------------------------------

  bounds(fn, min, max, defaults) {
    const smin = isOmitted(min) ? String(defaults.min) : this.string(min);
    const smax = isOmitted(max) ? (defaults.max < 0 ? '*' : String(defaults.max)) : this.string(max);
    const imin = nonNegative(smin);
    const imax = smax === '*' ? -1 : nonNegative(smax);
    if (imin == null || imax == null || (imax >= 0 && imax < imin)) {
      throw this.error('FHIRPATH_DOC_BOUNDS', fn, smin, smax);
    }
    return new Bounds(imin, imax);
  }

  valueSet(fn, param) {
    if (isOmitted(param)) {
      return null;
    }
    const url = this.string(param);
    if (!isCanonical(url)) {
      throw this.error('FHIRPATH_DOC_VALUESET', fn, url);
    }
    return url;
  }

  resourceType(fn, param) {
    if (isOmitted(param)) {
      return null;
    }
    const type = this.string(param);
    if (!isTypeName(type)) {
      throw this.error('FHIRPATH_DOC_TYPE', fn, type);
    }
    return type;
  }

  string(param) {
    if (param == null || param.length !== 1 || param[0] == null) {
      return null;
    }
    return param[0].primitiveValue();
  }

  // ---- the functions ------------------------------------------------------------------------

  section(focus, system, code, bounds) {
    const result = [];
    for (const item of focus) {
      this.check();
      const comp = this.composition(item);
      if (comp != null) {
        const found = [];
        for (const s of this.allSections(comp, [])) {
          this.check();
          if (this.conceptHasCoding(single(s, 'code'), system, code)) {
            found.push(s);
          }
        }
        if (bounds.within(found.length)) {
          addAll(result, found);
        }
      }
    }
    return result;
  }

  async entry(appInfo, root, focusResource, focus, system, code, bounds) {
    const result = [];
    for (const item of focus) {
      this.check();
      const entries = await this.sectionEntries(appInfo, root, focusResource, item);
      if (entries != null) {
        const found = entries.filter(r => this.hasCode(r, system, code));
        if (bounds.within(found.length)) {
          addAll(result, found);
        }
      }
    }
    return result;
  }

  async entryIn(appInfo, root, focusResource, focus, fn, url, bounds) {
    const result = [];
    if (url == null) {
      return result;
    }
    let vs = null;
    for (const item of focus) {
      this.check();
      const entries = await this.sectionEntries(appInfo, root, focusResource, item);
      if (entries != null) {
        if (vs == null && entries.length > 0) {
          vs = await this.findValueSet(appInfo, fn, url);
        }
        const found = [];
        for (const r of entries) {
          this.check();
          if (await this.inValueSet(appInfo, fn, url, vs, r)) {
            found.push(r);
          }
        }
        if (bounds.within(found.length)) {
          addAll(result, found);
        }
      }
    }
    return result;
  }

  resources(root, focusResource, focus, system, code, type) {
    return this.documentResources(root, focusResource, focus, type).filter(r => {
      this.check();
      return this.hasCode(r, system, code);
    });
  }

  async resourcesIn(appInfo, root, focusResource, focus, fn, url, type) {
    const result = [];
    if (url == null) {
      return result;
    }
    const candidates = this.documentResources(root, focusResource, focus, type);
    if (candidates.length > 0) {
      const vs = await this.findValueSet(appInfo, fn, url);
      for (const r of candidates) {
        this.check();
        if (await this.inValueSet(appInfo, fn, url, vs, r)) {
          result.push(r);
        }
      }
    }
    return result;
  }

  sameSubject(root, focusResource, focus, other) {
    if (focus.length !== 1 || focus[0] == null) {
      return null;
    }
    // a section: its focus, if it has one, against the Composition's subject (or other's)
    const comp = this.sectionComposition(root, focusResource, focus[0]);
    if (comp != null) {
      const sectionFocus = single(focus[0], 'focus');
      if (sectionFocus == null) {
        return true;
      }
      let target;
      if (other != null) {
        if (other.length !== 1) {
          return null;
        }
        target = this.subjectOf(other[0]);
      } else {
        target = this.subjectOf(comp);
      }
      return target == null ? null : this.sameReference(sectionFocus, target);
    }
    let o;
    if (other != null) {
      if (other.length !== 1) {
        return null;
      }
      o = other[0];
    } else {
      const doc = this.document(root, focusResource);
      o = doc != null && primitive(doc, 'type') === 'document' ? this.composition(doc) : null;
    }
    const a = this.subjectOf(focus[0]);
    const b = o == null ? null : this.subjectOf(o);
    if (a == null || b == null) {
      return null;
    }
    return this.sameReference(a, b);
  }

  sameReference(a, b) {
    const refA = primitive(a, 'reference');
    const refB = primitive(b, 'reference');
    if (!isEmptyString(refA) && !isEmptyString(refB)) {
      return refA === refB;
    }
    const idA = single(a, 'identifier');
    const idB = single(b, 'identifier');
    if (idA != null && idB != null) {
      const valueA = primitive(idA, 'value');
      return !isEmptyString(valueA) && valueA === primitive(idB, 'value') && sameString(primitive(idA, 'system'), primitive(idB, 'system'));
    }
    return false;
  }

  isKnown(root, focusResource, focus) {
    if (focus.length === 0) {
      return null;
    }
    for (const item of focus) {
      this.check();
      if (this.sectionComposition(root, focusResource, item) == null) {
        return false;
      }
      const reason = single(item, 'emptyReason');
      if (reason != null && !this.conceptHasCoding(reason, LIST_EMPTY_REASON, 'nilknown')) {
        return false;
      }
    }
    return true;
  }

  hasData(root, focusResource, focus) {
    if (focus.length === 0) {
      return null;
    }
    for (const item of focus) {
      this.check();
      if (this.sectionComposition(root, focusResource, item) == null) {
        return false;
      }
      if (single(item, 'emptyReason') == null && children(item, 'entry').length === 0) {
        return false;
      }
    }
    return true;
  }

  hasCoding(focus, system, code, version) {
    if (focus.length === 0) {
      return null;
    }
    for (const item of focus) {
      this.check();
      if (item == null) {
        continue;
      }
      if (item.fhirType() === 'Coding') {
        if (codingMatches(item, system, code, version)) {
          return true;
        }
      } else if (item.fhirType() === 'CodeableConcept') {
        for (const c of children(item, 'coding')) {
          this.check();
          if (codingMatches(c, system, code, version)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  subjectOf(resource) {
    if (resource.isPrimitive()) {
      return null;
    }
    let list = children(resource, 'subject');
    if (list.length === 0) {
      list = children(resource, 'patient');
    }
    return list.length === 1 ? list[0] : null;
  }

  // ---- documents ----------------------------------------------------------------------------

  composition(item) {
    if (item == null) {
      return null;
    }
    if (item.fhirType() === 'Composition') {
      return item;
    }
    if (item.fhirType() === 'Bundle') {
      for (const e of children(item, 'entry')) {
        this.check();
        const r = single(e, 'resource');
        if (r != null && r.fhirType() === 'Composition') {
          return r;
        }
      }
    }
    return null;
  }

  allSections(parent, list) {
    for (const s of children(parent, 'section')) {
      this.check();
      list.push(s);
      this.allSections(s, list);
    }
    return list;
  }

  sectionComposition(root, focusResource, item) {
    if (item == null || item.isSystem() || item.isResource() || item.isPrimitive()) {
      return null;
    }
    const bundle = this.document(root, focusResource);
    if (bundle != null) {
      for (const e of children(bundle, 'entry')) {
        this.check();
        const r = single(e, 'resource');
        if (r != null && r.fhirType() === 'Composition' && this.containsSection(r, item)) {
          return r;
        }
      }
    }
    const r = root != null && root.fhirType() === 'Composition' ? root : focusResource;
    return r != null && r.fhirType() === 'Composition' && this.containsSection(r, item) ? r : null;
  }

  fullUrl(bundle, resource) {
    for (const e of children(bundle, 'entry')) {
      this.check();
      if (single(e, 'resource') === resource) {
        return primitive(e, 'fullUrl');
      }
    }
    return null;
  }

  document(root, focusResource) {
    if (root != null && root.fhirType() === 'Bundle') {
      return root;
    }
    if (focusResource != null && focusResource.fhirType() === 'Bundle') {
      return focusResource;
    }
    return null;
  }

  documentResources(root, focusResource, focus, type) {
    const result = [];
    const seen = new Set();
    for (const item of focus) {
      this.check();
      const bundle = item != null && item.fhirType() === 'Bundle' ? item : this.document(root, focusResource);
      if (bundle != null && !seen.has(bundle)) {
        seen.add(bundle);
        for (const e of children(bundle, 'entry')) {
          this.check();
          const r = single(e, 'resource');
          if (r != null && (type == null || type === r.fhirType())) {
            result.push(r);
          }
        }
      }
    }
    return result;
  }

  /** A section's entries, resolved; null if the item can't be a section (see Java's sectionEntries) */
  async sectionEntries(appInfo, root, focusResource, section) {
    if (section == null || section.isSystem() || section.isResource() || section.isPrimitive()) {
      return null;
    }
    const bundle = this.document(root, focusResource);
    const comp = this.sectionComposition(root, focusResource, section);
    const compFullUrl = bundle != null && comp != null ? this.fullUrl(bundle, comp) : null;
    const result = [];
    const resolveReference = this.engine.service('resources', 'resolveReference');
    for (const ref of children(section, 'entry')) {
      this.check();
      const reference = primitive(ref, 'reference');
      if (isEmptyString(reference)) {
        continue;
      }
      let res = null;
      if (reference.startsWith('#')) {
        if (comp != null) {
          const id = reference.substring(1);
          res = children(comp, 'contained').find(c => idOf(c) === id) || null;
        }
      } else if (bundle != null) {
        res = this.inBundle(bundle, reference, comp, compFullUrl);
      } else if (resolveReference) {
        try {
          this.checkNow();
          res = await resolveReference(this.engine, appInfo, this.context.frame, reference, null, ref);
        } catch (e) {
          res = null;
        }
      }
      if (res != null) {
        result.push(res);
      }
    }
    return result;
  }

  containsSection(comp, section) {
    let sections = this.sectionsOf.get(comp);
    if (sections == null) {
      sections = new Set(this.allSections(comp, []));
      this.sectionsOf.set(comp, sections);
    }
    return sections.has(section);
  }

  bundleIndex(bundle) {
    let index = this.bundleIndexes.get(bundle);
    if (index == null) {
      index = { byFullUrl: new Map(), byTypeAndId: new Map() };
      const add = (map, key, entry) => {
        if (key != null) {
          if (!map.has(key)) {
            map.set(key, []);
          }
          map.get(key).push(entry);
        }
      };
      for (const e of children(bundle, 'entry')) {
        this.check();
        const fu = primitive(e, 'fullUrl');
        add(index.byFullUrl, fu, e);
        const r = single(e, 'resource');
        if (r != null) {
          const id = idOf(r);
          if (id != null) {
            add(index.byTypeAndId, r.fhirType() + '/' + id, e);
          }
          const meta = single(r, 'meta');
          const versionId = meta == null ? null : primitive(meta, 'versionId');
          if (fu != null && versionId != null) {
            add(index.byFullUrl, fu + '/_history/' + versionId, e);
          }
        }
      }
      this.bundleIndexes.set(bundle, index);
    }
    return index;
  }

  /**
   * A reference resolved in a document, as the validator's resolveInBundle does: by fullUrl for an
   * absolute one, against the base of the Composition's fullUrl for a relative one (and before R4 -
   * never here, as the engine is R6 - by type and id). More than one match is no match
   */
  inBundle(bundle, reference, comp, compFullUrl) {
    const index = this.bundleIndex(bundle);
    const ref = reference.includes('#') ? reference.substring(0, reference.indexOf('#')) : reference;
    if (isAbsoluteUrl(ref)) {
      return resourceOf(index.byFullUrl.get(ref));
    }
    const base = comp == null ? null : restfulBase(compFullUrl, comp.fhirType(), idOf(comp));
    if (base != null) {
      const el = index.byFullUrl.get(base + ref);
      if (el != null && el.length > 0) {
        return resourceOf(el);
      }
    }
    return null;
  }

  // ---- codes --------------------------------------------------------------------------------

  codes(resource) {
    const result = [];
    for (const name of CODE_ELEMENTS) {
      for (const v of children(resource, name)) {
        this.check();
        if (v.fhirType() === 'CodeableConcept') {
          result.push(v);
        } else if (v.fhirType() === 'CodeableReference') {
          const c = single(v, 'concept');
          if (c != null) {
            result.push(c);
          }
        }
      }
    }
    return result;
  }

  hasCode(resource, system, code) {
    return this.codes(resource).some(cc => this.conceptHasCoding(cc, system, code));
  }

  conceptHasCoding(concept, system, code) {
    if (concept == null) {
      return false;
    }
    return children(concept, 'coding').some(c => {
      this.check();
      return codingMatches(c, system, code, null);
    });
  }

  async findValueSet(appInfo, fn, url) {
    this.checkNow();
    const resolve = this.engine.service('terminology', 'resolveValueSet');
    const vs = resolve ? await resolve(this.engine, appInfo, this.context.frame, url) : null;
    if (vs == null) {
      throw this.error('FHIRPATH_DOC_VALUESET_UNKNOWN', fn, url);
    }
    return vs;
  }

  async inValueSet(appInfo, fn, url, vs, resource) {
    const validate = this.engine.service('terminology', 'validateCode');
    for (const cc of this.codes(resource)) {
      this.check();
      if (children(cc, 'coding').length === 0) {
        continue;
      }
      if (!validate) {
        throw this.error('FHIRPATH_DOC_VALUESET_NO_ANSWER', fn, url, 'No terminology service');
      }
      this.checkNow();
      const vr = await validate(this.engine, appInfo, this.context.frame, cc, vs, terminologyOptions(this.context.frame));
      if (vr && vr.ok) {
        return true;
      }
      if (vr == null || DOCUMENT_UNDECIDED.includes(vr.errorClass)) {
        throw this.error('FHIRPATH_DOC_VALUESET_NO_ANSWER', fn, url, vr ? vr.message : 'No answer');
      }
    }
    return false;
  }
}

function codingMatches(coding, system, code, version) {
  return (system == null || system === primitive(coding, 'system'))
    && (code == null || code === primitive(coding, 'code'))
    && (version == null || version === primitive(coding, 'version'));
}

function resourceOf(entries) {
  return entries == null || entries.length !== 1 ? null : single(entries[0], 'resource');
}

// ---- xhtml ------------------------------------------------------------------------------------

const XML_ENTITIES = ['&lt;', '&gt;', '&amp;', '&quot;', '&apos;'];
const decodedReferences = new Map();

/** What a browser reads an entity or character reference as (parse5's decoding); the same text if it's not one */
function decodeReference(ref) {
  let v = decodedReferences.get(ref);
  if (v === undefined) {
    v = parse5.parseFragment(ref).childNodes.map(n => n.value || '').join('');
    if (decodedReferences.size < 10000) {
      decodedReferences.set(ref, v);
    }
  }
  return v;
}

const escapeXmlText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The xhtml with every entity and character reference other than XML's own (&lt; &gt; &amp; &quot;
 * &apos;) replaced by what it stands for, as a browser reads it, and any other & made &amp;: so the
 * narrative is read as Java's XhtmlParser reads it. (Java's parser also reports the references XML
 * doesn't have - an error in the narrative - but that's the parser's work, not htmlChecks'.)
 */
function resolveReferences(xml) {
  return xml.replace(/&(#[0-9]+;?|#[xX][0-9a-fA-F]+;?|[A-Za-z][A-Za-z0-9]*;?)?/g, (ref) => {
    if (XML_ENTITIES.includes(ref)) {
      return ref;
    }
    const v = ref.length > 1 ? decodeReference(ref) : ref;
    return v === ref ? '&amp;' + ref.substring(1) : escapeXmlText(v);
  });
}

/**
 * xhtml as a tree of { type: element | text | comment, name, attributes, content, children }, or
 * null if it isn't well formed. HTML's entities (&nbsp;) are read, as Java's XhtmlParser reads them,
 * rather than making the xhtml not well formed: htmlChecks() is about the elements and attributes
 */
function parseXhtml(xhtml) {
  const xml = resolveReferences(xhtml);
  if (/<!DOCTYPE/i.test(xml)) {
    return { type: 'element', name: 'div', attributes: {}, children: [{ type: 'comment', content: 'DOCTYPE', children: [] }] };
  }
  if (XMLValidator.validate(xml) !== true) {
    return null;
  }
  const parser = new XMLParser({
    preserveOrder: true, ignoreAttributes: false, attributeNamePrefix: '', commentPropName: '#comment', trimValues: false,
    parseTagValue: false, parseAttributeValue: false, processEntities: true
  });
  const convert = (node) => {
    if ('#text' in node) {
      return { type: 'text', content: String(node['#text']), children: [] };
    }
    if ('#comment' in node) {
      const c = node['#comment'];
      return { type: 'comment', content: Array.isArray(c) ? c.map(x => x['#text']).join('') : String(c), children: [] };
    }
    const name = Object.keys(node).find(k => k !== ':@');
    return { type: 'element', name, attributes: node[':@'] || {}, children: (node[name] || []).map(convert) };
  };
  const nodes = parser.parse(xml).map(convert);
  return nodes.find(n => n.type === 'element') || null;
}

const BLOCK_NAMES = ['p', 'br', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'span', 'b', 'em', 'i', 'strong',
  'small', 'big', 'tt', 'dfn', 'q', 'var', 'abbr', 'acronym', 'cite', 'blockquote', 'hr', 'address', 'bdo', 'kbd', 'sub', 'sup',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'pre', 'table', 'caption', 'colgroup', 'col', 'thead', 'tr', 'tfoot', 'tbody', 'th', 'td',
  'code', 'samp', 'img', 'map', 'area'];
const INLINE_NAMES = ['a', 'span', 'b', 'em', 'i', 'strong', 'small', 'big', 'q', 'var', 'abbr', 'acronym', 'cite', 'kbd', 'sub', 'sup',
  'code', 'samp', 'img', 'map', 'area', 'br', 'tt', 'dfn', 'bdo'];
const ATTRIBUTE_NAMES = ['title', 'style', 'class', 'id', 'lang', 'xml:lang', 'xml:space', 'dir', 'accesskey', 'tabindex',
  'span', 'width', 'align', 'valign', 'char', 'charoff', 'abbr', 'axis', 'headers', 'scope', 'rowspan', 'colspan'];
const ELEMENT_ATTRIBUTE_NAMES = ['a.href', 'a.name', 'img.src', 'img.border', 'div.xmlns', 'blockquote.cite', 'q.cite',
  'a.charset', 'a.type', 'a.hreflang', 'a.rel', 'a.rev', 'a.shape', 'a.coords', 'img.alt', 'img.longdesc', 'img.height',
  'img.width', 'img.usemap', 'img.ismap', 'map.name', 'area.shape', 'area.coords', 'area.href', 'area.nohref', 'area.alt',
  'table.summary', 'table.width', 'table.border', 'table.frame', 'table.rules', 'table.cellspacing', 'table.cellpadding',
  'pre.space', 'td.nowrap', 'th.nowrap'];

/** Whether the elements and attributes are those the narrative may have (Java's checkHtmlNames) */
function checkHtmlNames(node, block) {
  if (node.type === 'comment' && node.content.startsWith('DOCTYPE')) {
    return false;
  }
  if (node.type === 'element') {
    if (!(block ? BLOCK_NAMES : INLINE_NAMES).includes(node.name)) {
      return false;
    }
    for (const an of Object.keys(node.attributes)) {
      if (!(an.startsWith('xmlns') || ATTRIBUTE_NAMES.includes(an) || ELEMENT_ATTRIBUTE_NAMES.includes(node.name + '.' + an))) {
        return false;
      }
    }
    // (a p can only contain inline content)
    return node.children.every(c => checkHtmlNames(c, block && node.name !== 'p'));
  }
  return true;
}


/** Whether there's some text, or an image */
function checkForContent(x) {
  if ((x.type === 'text' && javaTrim(x.content) !== '') || (x.type === 'element' && x.name === 'img')) {
    return true;
  }
  return x.children.some(checkForContent);
}

/** An item's xhtml (an xhtml element, parsed), undefined if it isn't one */
function xhtmlOf(item) {
  if (item.fhirType() === 'xhtml' && !item.isSystem()) {
    const v = item.primitiveValue();
    return v == null ? null : parseXhtml(v);
  }
  return undefined;
}

// ---- the functions ----------------------------------------------------------------------------

const methods = {

  async funcResolve(context, focus, exp) {
    const result = [];
    const resolveReference = this.service('resources', 'resolveReference');
    const findContainingResource = this.service('resources', 'findContainingResource');
    for (const item of focus) {
      this.checkLimits(context, exp, null);
      let url = null;
      let id = null;
      if (item.fhirType() === 'Reference') {
        const r = single(item, 'reference');
        if (r != null) {
          url = this.convertItemToString(r);
        }
        id = single(item, 'identifier');
      } else if (item.isPrimitive()) {
        url = item.primitiveValue();
      }
      if (url != null || id != null) {
        let res = null;
        if (url != null && url.startsWith('#')) {
          const t = url.substring(1);
          let containing = findContainingResource ? await findContainingResource(context.appInfo, item) : null;
          if (containing == null) {
            containing = context.getRootResource();
          }
          res = children(containing, 'contained').find(c => idOf(c) === t) || null;
        } else if (resolveReference) {
          try {
            this.checkLimitsNow(context, exp);
            res = await resolveReference(this, context.appInfo, context.frame, url, id, item);
          } catch (e) {
            res = null;
          }
        }
        if (res != null) {
          result.push(res);
        }
      }
    }
    return result;
  },

  async funcConformsTo(context, focus, exp) {
    const conformsTo = this.service('conformance', 'conformsTo');
    if (!conformsTo) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_HO_HOST_SERVICES', 'conformsTo');
    }
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const url = this.convertToString(await this.execute(context, this.thisList(context), exp.parameters[0], true));
    this.checkLimitsNow(context, exp);
    return this.makeBoolean(!!(await conformsTo(this, context.appInfo, context.frame, focus[0], url)));
  },

  async funcMemberOf(context, focus, exp) {
    const nl = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    if (nl.length !== 1 || focus.length !== 1) {
      return [];
    }
    const url = nl[0].primitiveValue();
    const resolveValueSet = this.service('terminology', 'resolveValueSet');
    this.checkLimitsNow(context, exp);
    const vs = resolveValueSet ? await resolveValueSet(this, context.appInfo, context.frame, url) : null;
    if (vs == null) {
      return [];
    }
    const l = focus[0];
    if (!['code', 'string', 'uri', 'Coding', 'CodeableConcept'].includes(l.fhirType())) {
      return [];
    }
    const member = await this.membership(context, l, vs);
    return member == null ? [] : this.makeBoolean(member);
  },

  /** Whether the code, Coding or CodeableConcept is in the value set (null: can't tell) */
  async membership(context, l, vs) {
    const validate = this.service('terminology', 'validateCode');
    if (!validate) {
      return null;
    }
    if (l.fhirType() === 'CodeableConcept') {
      // a CodeableConcept is in the value set if any of its codings is: each is asked about on its own, so that
      // a coding that isn't valid doesn't hide one that is in the value set
      let unknown = false;
      for (const c of l.getChildrenByName('coding')) {
        const member = await this.membership(context, c, vs);
        if (member == null) {
          unknown = true;
        } else if (member) {
          return true;
        }
      }
      return unknown ? null : false;
    }
    this.checkLimitsNow(context, null);
    // the question is whether the code is in the value set: a display that isn't right is a warning, and doesn't
    // make the answer false
    const vr = await validate(this, context.appInfo, context.frame, l, vs, terminologyOptions(context.frame,
      { lenientDisplayValidation: true, guessSystem: ['code', 'string', 'uri'].includes(l.fhirType()) }));
    if (vr == null || vr.errorClass === 'BLOCKED_BY_OPTIONS') {
      return null;
    }
    if (vr.ok) {
      return true;
    }
    if (MEMBERSHIP_UNDECIDED.includes(vr.errorClass) || (vr.unknownSystems && vr.unknownSystems.length > 0)) {
      return null;
    }
    return false;
  },

  funcHtmlChecks1(context, focus) {
    if (focus.length !== 1) {
      return [];
    }
    const n = focus[0];
    let x = xhtmlOf(n);
    if (x === undefined) {
      if (n.isPrimitive() && n.fhirType() === 'string') {
        x = parseXhtml('<div xmlns="http://www.w3.org/1999/xhtml">' + n.primitiveValue() + '</div>');
      } else {
        return [];
      }
    }
    if (x == null) {
      return this.makeBoolean(false);
    }
    // (R6: there has to be some content too)
    return this.makeBoolean(checkHtmlNames(x, true) && checkForContent(x));
  },

  funcHtmlChecks2(context, focus) {
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const x = xhtmlOf(focus[0]);
    return this.makeBoolean(x != null && checkForContent(x));
  },

  async funcHasTemplateIdOf(context, focus, exp) {
    const sw = this.convertToString(await this.execute(context, this.thisList(context), exp.parameters[0], true));
    const sd = this.worker.findProfile(sw);
    if (focus.length !== 1 || sd == null) {
      return [];
    }
    let found = false;
    for (const id of sd.identifier || []) {
      const v = id.value || '';
      if (v.startsWith('urn:hl7ii:')) {
        const p = v.split(':');
        if (p.length === 4) {
          found = found || hasTemplateId(focus[0], p[2], p[3]);
        }
      } else if (v.startsWith('urn:oid:')) {
        found = found || hasTemplateId(focus[0], v.substring(8));
      }
    }
    return this.makeBoolean(found);
  },

  // ---- document functions -------------------------------------------------------------------

  /** The parameters' values (null for one not given) */
  async docParams(context, exp) {
    const result = [];
    for (const p of exp.parameters) {
      result.push(await this.execute(context, this.thisList(context), p, true));
    }
    return result;
  },

  async funcSection(context, focus, exp) {
    const p = await this.docParams(context, exp);
    if (anyCollection(p)) {
      return [];
    }
    const df = new DocumentFunctions(this, context, exp);
    return df.section(focus, df.string(p[0]), df.string(p[1]), df.bounds('section', p[2], p[3], Bounds.ONE));
  },

  async funcEntry(context, focus, exp) {
    const p = await this.docParams(context, exp);
    if (anyCollection(p)) {
      return [];
    }
    const df = new DocumentFunctions(this, context, exp);
    return df.entry(context.appInfo, context.rootResource, context.focusResource, focus, df.string(p[0]), df.string(p[1]),
      df.bounds('entry', p[2], p[3], Bounds.ANY));
  },

  async funcEntryIn(context, focus, exp) {
    const p = await this.docParams(context, exp);
    if (anyCollection(p)) {
      return [];
    }
    const df = new DocumentFunctions(this, context, exp);
    const vs = df.valueSet('entryIn', p[0]);
    return df.entryIn(context.appInfo, context.rootResource, context.focusResource, focus, 'entryIn', vs,
      df.bounds('entryIn', p[1], p[2], Bounds.ANY));
  },

  async funcResources(context, focus, exp) {
    const p = await this.docParams(context, exp);
    if (anyCollection(p)) {
      return [];
    }
    const df = new DocumentFunctions(this, context, exp);
    return df.resources(context.rootResource, context.focusResource, focus, df.string(p[0]), df.string(p[1]), df.resourceType('resources', p[2]));
  },

  async funcResourcesIn(context, focus, exp) {
    const p = await this.docParams(context, exp);
    if (anyCollection(p)) {
      return [];
    }
    const df = new DocumentFunctions(this, context, exp);
    const vs = df.valueSet('resourcesIn', p[0]);
    return df.resourcesIn(context.appInfo, context.rootResource, context.focusResource, focus, 'resourcesIn', vs, df.resourceType('resourcesIn', p[1]));
  },

  async funcSameSubject(context, focus, exp) {
    const other = exp.parameters.length > 0 ? await this.execute(context, this.thisList(context), exp.parameters[0], true) : null;
    const same = new DocumentFunctions(this, context, exp).sameSubject(context.rootResource, context.focusResource, focus, other);
    return same == null ? [] : this.makeBoolean(same);
  },

  funcIsKnown(context, focus, exp) {
    const known = new DocumentFunctions(this, context, exp).isKnown(context.rootResource, context.focusResource, focus);
    return known == null ? [] : this.makeBoolean(known);
  },

  funcHasData(context, focus, exp) {
    const has = new DocumentFunctions(this, context, exp).hasData(context.rootResource, context.focusResource, focus);
    return has == null ? [] : this.makeBoolean(has);
  },

  async funcHasCoding(context, focus, exp) {
    const p = await this.docParams(context, exp);
    if (anyCollection(p)) {
      return [];
    }
    const df = new DocumentFunctions(this, context, exp);
    const has = df.hasCoding(focus, df.string(p[0]), df.string(p[1]), df.string(p[2]));
    return has == null ? [] : this.makeBoolean(has);
  }
};

const anyCollection = (params) => params.some(p => p != null && p.length > 1);

function hasTemplateId(base, rv, ev = undefined) {
  for (const templateId of children(base, 'templateId')) {
    const root = single(templateId, 'root');
    const extension = single(templateId, 'extension');
    if (ev === undefined) {
      if (extension == null && root != null && rv === root.primitiveValue()) {
        return true;
      }
    } else if (extension != null && ev === extension.primitiveValue() && root != null && rv === root.primitiveValue()) {
      return true;
    }
  }
  return false;
}

function install(FHIRPathEngine) {
  Object.assign(FHIRPathEngine.prototype, methods);
}

module.exports = {
  install, DocumentFunctions, terminologyOptions, isCanonical, isTypeName, restfulBase, isAbsoluteUrl, parseXhtml, checkHtmlNames, checkForContent };
