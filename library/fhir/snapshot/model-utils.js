//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * What the snapshot generator (a port of org.hl7.fhir.services conformance/profile) needs of the
 * Java object model, over plain R6 JSON. See README.md for how the Java is carried across.
 *
 *  - emptiness: isEmpty, has (Java hasX(): content all the way down)
 *  - copy (Java copy(Base.COPY_DATA)): a deep copy that keeps the user data, and how decimals were
 *    written, at every level
 *  - compareDeep / equalsDeep (Java Base.compareDeep, equalsDeep): structural equality, where
 *    absent and empty are the same
 *  - user data (Java setUserData and friends): kept in a WeakMap against the object. A primitive
 *    has no object of its own in JSON, so a primitive element is a PrimitiveElement (el()):
 *    the same object for the same owner and name, which carries the primitive's user data
 *  - primitive elements (Java getXElement / setXElement): el(), setEl(), copyEl()
 *  - repeating primitives (Java getXList of PrimitiveType): primitives() gives holders
 *    ({ value, id, extension }), setPrimitives() writes a list back
 *  - choice values (fixed[x], pattern[x], defaultValue[x], minValue[x], maxValue[x], value[x]):
 *    { type, v } (v is a holder for a primitive type)
 *  - extensions (Java ExtensionUtilities / Element.getExtensionByUrl...)
 *  - the hand-written parts of the Java ElementDefinition, TypeRefComponent and
 *    StructureDefinition (getWorkingCode, typeSummary, getName...)
 *  - prune: Java doesn't write empty elements; the JSON is pruned of them when generation is done
 *
 * @module library/fhir/snapshot/model-utils
 */

const { clone: cloneJson, copyNotes, writtenAs, remember } = require('../fhir-json');

// ---- exceptions ------------------------------------------------------------------------------

class FHIRException extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'FHIRException';
    if (cause) {
      this.cause = cause;
    }
  }
}

class DefinitionException extends FHIRException {
  constructor(message, cause) {
    super(message, cause);
    this.name = 'DefinitionException';
  }
}

class FHIRFormatError extends FHIRException {
  constructor(message, cause) {
    super(message, cause);
    this.name = 'FHIRFormatError';
  }
}

// ---- constants -------------------------------------------------------------------------------

/** org.hl7.fhir.model.extensions.ExtensionDefinitions (the ones the generator uses) */
const ExtensionDefinitions = Object.freeze({
  EXT_ADDITIONAL_BASE: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-additionalBase',
  EXT_BINDING_ADDITIONAL: 'http://hl7.org/fhir/tools/StructureDefinition/additional-binding',
  EXT_BINDING_STYLE: 'http://hl7.org/fhir/tools/StructureDefinition/elementdefinition-binding-style',
  EXT_ED_SUPPRESS: 'http://hl7.org/fhir/StructureDefinition/elementdefinition-suppress',
  EXT_EXP_TOOCOSTLY: 'http://hl7.org/fhir/StructureDefinition/valueset-toocostly',
  EXT_EXTENSION_STYLE_NEW: 'http://hl7.org/fhir/tools/StructureDefinition/extension-style',
  EXT_FHIR_TYPE: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-fhir-type',
  EXT_FHIRVERSION_SPECIFIC_USE: 'http://hl7.org/fhir/StructureDefinition/version-specific-use',
  EXT_FHIRVERSION_SPECIFIC_USE_END: 'endFhirVersion',
  EXT_FHIRVERSION_SPECIFIC_USE_START: 'startFhirVersion',
  EXT_IMPLIED_TYPE_SLICE: 'http://hl7.org/fhir/tools/StructureDefinition/implied-type-slice',
  EXT_MAX_DECIMALS: 'http://hl7.org/fhir/StructureDefinition/maxDecimalPlaces',
  EXT_MAX_SIZE: 'http://hl7.org/fhir/StructureDefinition/maxSize',
  EXT_MIN_LENGTH: 'http://hl7.org/fhir/StructureDefinition/minLength',
  EXT_OBLIGATION_CORE: 'http://hl7.org/fhir/StructureDefinition/obligation',
  EXT_OBLIGATION_INHERITS_NEW: 'http://hl7.org/fhir/StructureDefinition/inherit-obligations',
  EXT_OBLIGATION_INHERITS_OLD: 'http://hl7.org/fhir/tools/StructureDefinition/inherit-obligations',
  EXT_OBLIGATION_PROFILE_FLAG: 'http://hl7.org/fhir/StructureDefinition/obligation-profile-flag',
  EXT_OBLIGATION_PROFILE_FLAG_OLD: 'http://hl7.org/fhir/tools/StructureDefinition/obligation-profile',
  EXT_OBLIGATION_PROFILE_FLAG_NEW: 'http://hl7.org/fhir/StructureDefinition/obligation-profile',
  EXT_OBLIGATION_SOURCE: 'http://hl7.org/fhir/tools/StructureDefinition/snapshot-source',
  EXT_OBLIGATION_SOURCE_SHORT: 'source',
  EXT_OBLIGATION_TOOLS: 'http://hl7.org/fhir/tools/StructureDefinition/obligation',
  EXT_PROFILE_ELEMENT: 'http://hl7.org/fhir/StructureDefinition/elementdefinition-profile-element',
  EXT_SD_IMPOSE_PROFILE: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-imposeProfile',
  EXT_SNAPSHOT_BEHAVIOR: 'http://hl7.org/fhir/tools/StructureDefinition/snapshot-behavior',
  EXT_TRANSLATABLE: 'http://hl7.org/fhir/StructureDefinition/elementdefinition-translatable',
  EXT_TRANSLATION: 'http://hl7.org/fhir/StructureDefinition/translation',
  EXT_TYPE_CHARACTERISTICS: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-type-characteristics',
  EXT_TYPE_PARAMETER: 'http://hl7.org/fhir/tools/StructureDefinition/type-parameter',
  EXT_TYPE_PROFILE_CONSTRAINTS: 'http://hl7.org/fhir/tools/StructureDefinition/type-profile-constraints',
  EXT_TYPE_SPEC: 'http://hl7.org/fhir/tools/StructureDefinition/type-specifier',
  EXT_VERSION_BASE: 'http://hl7.org/fhir/tools/StructureDefinition/snapshot-base-version',
  EXT_XML_TYPE: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-xml-type'
});

/** org.hl7.fhir.utilities.UserDataNames (the ones the generator uses) */
const UserDataNames = Object.freeze({
  DN_TRANSIENT: 'DN_TRANSIENT',
  SNAPSHOT_BASE_MODEL: 'base.model',
  SNAPSHOT_BASE_PATH: 'base.path',
  SNAPSHOT_DERIVATION_DIFF: 'profileutilities.snapshot.diffsource',
  SNAPSHOT_DERIVATION_EQUALS: 'derivation.equals',
  SNAPSHOT_DERIVATION_POINTER: 'derived.pointer',
  SNAPSHOT_DIFF_ERROR_REPORTED: 'profileutilities.snapshot.error-reported',
  SNAPSHOT_EXTENSION_SOURCE: 'SNAPSHOT_EXTENSION_SOURCE',
  SNAPSHOT_GENERATED: 'profileutils.snapshot.generated',
  SNAPSHOT_GENERATED_IN_SNAPSHOT: 'profileutilities.snapshot.processed',
  SNAPSHOT_GENERATED_MESSAGES: 'profileutils.snapshot.generated.messages',
  SNAPSHOT_IMPLIED_SLICE: 'snapshot.implied-slice', // a slice element added to the working differential, for a rule on something in a slice that has no slice element before it
  SNAPSHOT_INHERITED_INLINE_EXTENSION: 'SNAPSHOT_INHERITED_INLINE_EXTENSION',
  SNAPSHOT_IS_DERIVED: 'derived.fact',
  SNAPSHOT_ORIGINAL_MARKDOWN: 'SNAPSHOT_ORIGINAL_MARKDOWN',
  SNAPSHOT_SORT_ed_index: 'ed.index',
  SNAPSHOT_auto_added_slicing: 'auto-added-slicing',
  SNAPSHOT_diff_doc_changed: 'diff-doc-changed',
  SNAPSHOT_diff_source: 'diff-source',
  UD_DERIVATION_POINTER: 'derived.pointer',
  mappings_inherited: 'private-marked-as-derived',
  render_webroot: 'webroot'
});

// ---- emptiness -------------------------------------------------------------------------------

/** Java isEmpty(): no content, all the way down (resourceType doesn't count) */
function isEmpty(v) {
  if (v === undefined || v === null) {
    return true;
  }
  if (Array.isArray(v)) {
    return v.every(isEmpty);
  }
  if (v instanceof PrimitiveElement) {
    return v.isEmpty();
  }
  if (typeof v === 'object') {
    for (const k of Object.keys(v)) {
      if (k !== 'resourceType' && !isEmpty(v[k])) {
        return false;
      }
    }
    return true;
  }
  return v === '';
}

/** Java hasX(): obj.name (or, for a primitive, its _name part) has content */
function has(obj, name) {
  return !!obj && (!isEmpty(obj[name]) || !isEmpty(obj['_' + name]));
}

/** Java hasXElement() / a primitive's hasValue(): obj.name has a value (extensions don't count) */
function hasValue(obj, name) {
  return !!obj && obj[name] !== undefined && obj[name] !== null && obj[name] !== '';
}

// ---- user data -------------------------------------------------------------------------------

const USER_DATA = new WeakMap();

function setUserData(o, name, value) {
  let m = USER_DATA.get(o);
  if (!m) {
    m = new Map();
    USER_DATA.set(o, m);
  }
  m.set(name, value);
}

function getUserData(o, name) {
  const m = o !== null && typeof o === 'object' ? USER_DATA.get(o) : undefined;
  const v = m ? m.get(name) : undefined;
  return v === undefined ? null : v;
}

function hasUserData(o, name) {
  return getUserData(o, name) !== null;
}

function getUserString(o, name) {
  const v = getUserData(o, name);
  return v === null ? null : String(v);
}

function clearUserData(o, name) {
  const m = o !== null && typeof o === 'object' ? USER_DATA.get(o) : undefined;
  if (m) {
    m.delete(name);
  }
}

/** Java copyUserData: the other's user data merged into o's */
function copyUserData(from, to) {
  const m = USER_DATA.get(from);
  if (m && m.size) {
    for (const [k, v] of m) {
      setUserData(to, k, v);
    }
  }
}

// ---- primitive elements ----------------------------------------------------------------------

// owner -> Map(name -> PrimitiveElement): so the same primitive is the same object (for its user data)
const PRIMITIVES = new WeakMap();

/**
 * A primitive element (Java PrimitiveType): owner[name] is the value, owner['_' + name] the id
 * and extensions. The same owner and name always give the same object, which is where the
 * primitive's user data is kept.
 */
class PrimitiveElement {
  constructor(owner, name) {
    this.owner = owner;
    this.name = name;
  }

  get value() {
    const v = this.owner[this.name];
    return v === undefined ? null : v;
  }

  set value(v) {
    if (v === null || v === undefined) {
      delete this.owner[this.name];
    } else {
      this.owner[this.name] = v;
    }
  }

  /** Java getValue() for a string-ish primitive, primitiveValue() for others (a decimal as written) */
  primitiveValue() {
    const v = this.value;
    if (v === null) {
      return null;
    }
    if (typeof v === 'number') {
      const t = writtenAs(this.owner, this.name);
      return t !== undefined ? t : String(v);
    }
    return String(v);
  }

  hasValue() {
    const v = this.value;
    return v !== null && v !== '';
  }

  get element() {
    return this.owner['_' + this.name] || null;
  }

  /** the _name part, made if need be */
  elementForWrite() {
    if (!this.owner['_' + this.name] || typeof this.owner['_' + this.name] !== 'object') {
      this.owner['_' + this.name] = {};
    }
    return this.owner['_' + this.name];
  }

  get id() {
    return this.element ? this.element.id || null : null;
  }

  get extension() {
    const e = this.element;
    return e && Array.isArray(e.extension) ? e.extension : [];
  }

  hasExtension(url) {
    return url ? this.extension.some(x => x && x.url === url) : this.extension.length > 0;
  }

  getExtensionByUrl(url) {
    return this.extension.find(x => x && x.url === url) || null;
  }

  getExtensionString(url) {
    return extensionString(this.getExtensionByUrl(url));
  }

  isEmpty() {
    return !this.hasValue() && isEmpty(this.element);
  }

  /** Java's PrimitiveType as a holder ({ value, id, extension, text }) - a copy */
  holder() {
    return holderOf(this.owner, this.name);
  }
}

/** The primitive element owner.name (Java getXElement()) */
function el(owner, name) {
  let m = PRIMITIVES.get(owner);
  if (!m) {
    m = new Map();
    PRIMITIVES.set(owner, m);
  }
  let p = m.get(name);
  if (!p) {
    p = new PrimitiveElement(owner, name);
    m.set(name, p);
  }
  return p;
}

/** a holder ({ value, id, extension, text }) for owner.name, deep copied, or null if there's nothing */
function holderOf(owner, name) {
  const v = owner[name];
  const e = owner['_' + name];
  if ((v === undefined || v === null) && isEmpty(e)) {
    return null;
  }
  const h = {};
  if (v !== undefined && v !== null) {
    h.value = v;
    if (typeof v === 'number') {
      const t = writtenAs(owner, name);
      if (t !== undefined) {
        h.text = t;
      }
    }
  }
  if (e && e.id) {
    h.id = e.id;
  }
  if (e && Array.isArray(e.extension) && e.extension.length) {
    h.extension = copy(e.extension);
  }
  return h;
}

/**
 * Java setXElement(): owner.name is set from a holder, or a PrimitiveElement (whose user data
 * goes with it), or cleared (null)
 */
function setEl(owner, name, src) {
  if (src instanceof PrimitiveElement) {
    const h = src.holder();
    setEl(owner, name, h);
    const target = el(owner, name);
    USER_DATA.delete(target);
    copyUserData(src, target);
    return;
  }
  if (src && src.value !== undefined && src.value !== null) {
    owner[name] = src.value;
    if (src.text !== undefined) {
      remember(owner, name, src.text);
    }
  } else if (name in owner) {
    delete owner[name];
  }
  const part = {};
  if (src && src.id) {
    part.id = src.id;
  }
  if (src && Array.isArray(src.extension) && src.extension.length) {
    part.extension = src.extension;
  }
  if (Object.keys(part).length) {
    owner['_' + name] = part;
  } else if (('_' + name) in owner) {
    delete owner['_' + name];
  }
}

/** Java dst.setXElement(src.getYElement().copy()): value, extensions and user data */
function copyEl(src, srcName, dst, dstName = srcName) {
  setEl(dst, dstName, el(src, srcName));
}

/** Java getXList() of a repeating primitive, as holders (copies; write back with setPrimitives) */
function primitives(owner, name) {
  if (!owner) {
    return [];
  }
  const vs = Array.isArray(owner[name]) ? owner[name] : (owner[name] === undefined || owner[name] === null ? [] : [owner[name]]);
  const es = Array.isArray(owner['_' + name]) ? owner['_' + name] : (owner['_' + name] ? [owner['_' + name]] : []);
  const res = [];
  for (let i = 0; i < Math.max(vs.length, es.length); i++) {
    const v = vs[i];
    const e = es[i];
    if ((v === undefined || v === null) && isEmpty(e)) {
      continue;
    }
    const h = {};
    if (v !== undefined && v !== null) {
      h.value = v;
      if (typeof v === 'number') {
        const t = writtenAs(vs, i);
        if (t !== undefined) {
          h.text = t;
        }
      }
    }
    if (e && e.id) {
      h.id = e.id;
    }
    if (e && Array.isArray(e.extension) && e.extension.length) {
      h.extension = copy(e.extension);
    }
    res.push(h);
  }
  return res;
}

/** the values of a repeating primitive (Java: for (PrimitiveType p : getXList()) p.getValue()) */
function primitiveValues(owner, name) {
  return primitives(owner, name).filter(h => h.value !== undefined).map(h => h.value);
}

/** Write a repeating primitive from holders (an empty list removes it) */
function setPrimitives(owner, name, holders) {
  const list = (holders || []).filter(h => h && ((h.value !== undefined && h.value !== null) || !isEmpty(h.extension) || h.id));
  delete owner[name];
  delete owner['_' + name];
  if (!list.length) {
    return;
  }
  if (list.some(h => h.value !== undefined && h.value !== null)) {
    owner[name] = list.map(h => (h.value === undefined ? null : h.value));
    list.forEach((h, i) => {
      if (h.text !== undefined) {
        remember(owner[name], i, h.text);
      }
    });
  }
  if (list.some(h => h.id || !isEmpty(h.extension))) {
    owner['_' + name] = list.map(h => {
      const p = {};
      if (h.id) {
        p.id = h.id;
      }
      if (!isEmpty(h.extension)) {
        p.extension = h.extension;
      }
      return Object.keys(p).length ? p : null;
    });
  }
}

/** Java addX(value) on a repeating primitive */
function addPrimitive(owner, name, h) {
  const list = primitives(owner, name);
  list.push(typeof h === 'object' && h !== null ? h : { value: h });
  setPrimitives(owner, name, list);
}

/** a holder for a value */
function holder(value) {
  return value === null || value === undefined ? {} : { value };
}

// ---- complex elements ------------------------------------------------------------------------

/** Java getXList() of a complex element: the array (made, and attached, if there isn't one) */
function list(owner, name) {
  let v = owner[name];
  if (!Array.isArray(v)) {
    v = v === undefined || v === null ? [] : [v];
    owner[name] = v;
  }
  return v;
}

/** the items of a repeating element, for reading (nothing is attached to the owner) */
function items(owner, name) {
  if (!owner) {
    return [];
  }
  const v = owner[name];
  if (v === undefined || v === null) {
    return [];
  }
  return (Array.isArray(v) ? v : [v]).filter(x => x !== null && x !== undefined);
}

/** Java getX() of a complex element with auto-create: the object (made, and attached, if there isn't one) */
function obj(owner, name) {
  let v = owner[name];
  if (v === undefined || v === null || typeof v !== 'object') {
    v = {};
    owner[name] = v;
  }
  return v;
}

/** Java getXFirstRep(): the first item (made, and attached, if there isn't one) */
function firstRep(owner, name) {
  const l = list(owner, name);
  if (!l.length) {
    l.push({});
  }
  return l[0];
}

// ---- copying ---------------------------------------------------------------------------------

/**
 * Java copy(Base.COPY_DATA) (withUserData) or copy() (not): a deep copy. How decimals were written
 * goes with it, and (withUserData) the user data of every object and primitive in it
 */
function copy(value, withUserData = true) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (value instanceof PrimitiveElement) {
    return value.holder();
  }
  if (!withUserData) {
    return cloneJson(value);
  }
  let out;
  if (Array.isArray(value)) {
    out = value.map(v => copy(v, true));
  } else {
    out = {};
    for (const k of Object.keys(value)) {
      out[k] = copy(value[k], true);
    }
    const prims = PRIMITIVES.get(value);
    if (prims) {
      for (const [name, p] of prims) {
        if (USER_DATA.has(p)) {
          copyUserData(p, el(out, name));
        }
      }
    }
  }
  copyNotes(value, out);
  copyUserData(value, out);
  return out;
}

// ---- equality --------------------------------------------------------------------------------

/**
 * Java Base.compareDeep(e1, e2, allowNull) for JSON: structural equality, where an absent value
 * and an empty one are the same (both absent: equal only if allowNull, as Java). Property order
 * doesn't matter; array order does.
 */
function compareDeep(e1, e2, allowNull = false) {
  const n1 = e1 instanceof PrimitiveElement ? e1.holder() : e1;
  const n2 = e2 instanceof PrimitiveElement ? e2.holder() : e2;
  const empty1 = isEmpty(n1);
  const empty2 = isEmpty(n2);
  if (empty1 && empty2) {
    return allowNull || (n1 !== null && n1 !== undefined && n2 !== null && n2 !== undefined);
  }
  if (empty1 || empty2) {
    return false;
  }
  return deepEqual(n1, n2);
}

function deepEqual(a, b) {
  if (isEmpty(a) && isEmpty(b)) {
    return true;
  }
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    if (typeof a === 'number' || typeof b === 'number') {
      return Number(a) === Number(b);
    }
    return a === b;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    const la = Array.isArray(a) ? a : [a];
    const lb = Array.isArray(b) ? b : [b];
    if (la.length !== lb.length) {
      return false;
    }
    for (let i = 0; i < la.length; i++) {
      if (!deepEqual(la[i], lb[i])) {
        return false;
      }
    }
    return true;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (!deepEqual(a[k], b[k])) {
      return false;
    }
  }
  return true;
}

/** Java a.equalsDeep(b) */
function equalsDeep(a, b) {
  if (b === null || b === undefined) {
    return false;
  }
  return deepEqual(a instanceof PrimitiveElement ? a.holder() : a, b instanceof PrimitiveElement ? b.holder() : b);
}

/** Java Base.compareValues for primitives: the values only */
function compareValues(v1, v2, allowNull) {
  const a = v1 instanceof PrimitiveElement ? v1.value : v1;
  const b = v2 instanceof PrimitiveElement ? v2.value : v2;
  const noA = a === null || a === undefined || a === '';
  const noB = b === null || b === undefined || b === '';
  if (noA && noB && allowNull) {
    return true;
  }
  if (noA !== noB) {
    return false;
  }
  return deepEqual(a, b);
}

// ---- typed (choice) values -------------------------------------------------------------------

const ALL_TYPES = ['base64Binary', 'boolean', 'canonical', 'code', 'date', 'dateTime', 'decimal', 'id', 'instant', 'integer', 'integer64',
  'markdown', 'oid', 'positiveInt', 'string', 'time', 'unsignedInt', 'uri', 'url', 'uuid', 'Address', 'Age', 'Annotation', 'Attachment',
  'CodeableConcept', 'CodeableReference', 'Coding', 'ContactPoint', 'Count', 'Distance', 'Duration', 'HumanName', 'Identifier', 'Money',
  'Period', 'Quantity', 'Range', 'Ratio', 'RatioRange', 'Reference', 'SampledData', 'Signature', 'Timing', 'ContactDetail',
  'DataRequirement', 'Expression', 'ParameterDefinition', 'RelatedArtifact', 'TriggerDefinition', 'UsageContext', 'Availability',
  'ExtendedContactDetail', 'VirtualServiceDetail', 'Dosage', 'Meta', 'Contributor'];

const isPrimitiveTypeName = (t) => typeof t === 'string' && t.length > 0 && t[0] === t[0].toLowerCase();
const capitalize = (s) => (s ? s[0].toUpperCase() + s.substring(1) : s);
const uncapitalize = (s) => (s ? s[0].toLowerCase() + s.substring(1) : s);

/** the JSON property name and type of a choice element: { name, type } or null */
function typedName(owner, base) {
  if (!owner) {
    return null;
  }
  for (const k of Object.keys(owner)) {
    const name = k.startsWith('_') ? k.substring(1) : k;
    if (name.length > base.length && name.startsWith(base)) {
      const t = name.substring(base.length);
      if (t[0] === t[0].toUpperCase()) {
        const type = ALL_TYPES.includes(t) ? t : (ALL_TYPES.includes(uncapitalize(t)) ? uncapitalize(t) : t);
        return { name, type };
      }
    }
  }
  return null;
}

/** Java getX() of a choice element (fixed, pattern...): { type, v } (v a holder for a primitive), or null */
function getTyped(owner, base) {
  const n = typedName(owner, base);
  if (!n) {
    return null;
  }
  if (isPrimitiveTypeName(n.type)) {
    const h = holderOf(owner, n.name);
    return h ? { type: n.type, v: h } : null;
  }
  return isEmpty(owner[n.name]) ? null : { type: n.type, v: owner[n.name] };
}

function hasTyped(owner, base) {
  const t = getTyped(owner, base);
  return !!t && !isEmpty(t.v);
}

function removeTyped(owner, base) {
  const n = typedName(owner, base);
  if (n) {
    delete owner[n.name];
    delete owner['_' + n.name];
  }
}

/** Java setX(value) of a choice element, from { type, v } (null removes it). The value isn't copied. */
function setTyped(owner, base, tv) {
  removeTyped(owner, base);
  if (!tv || isEmpty(tv.v)) {
    return;
  }
  const name = base + capitalize(tv.type);
  if (isPrimitiveTypeName(tv.type)) {
    setEl(owner, name, tv.v);
  } else {
    owner[name] = tv.v;
  }
}

/** a copy of a typed value */
function copyTyped(tv) {
  return tv ? { type: tv.type, v: copy(tv.v) } : null;
}

/** Java primitiveValue() of a typed value (null for a complex type) */
function typedPrimitiveValue(tv) {
  if (!tv || !isPrimitiveTypeName(tv.type) || !tv.v || tv.v.value === undefined || tv.v.value === null) {
    return null;
  }
  return tv.v.text !== undefined ? tv.v.text : String(tv.v.value);
}

// ---- extensions ------------------------------------------------------------------------------

function extensions(o) {
  if (o instanceof PrimitiveElement) {
    return o.extension;
  }
  return o && Array.isArray(o.extension) ? o.extension.filter(x => x) : [];
}

function getExtensionsByUrl(o, url) {
  return extensions(o).filter(x => x.url === url);
}

function getExtensionByUrl(o, url) {
  return extensions(o).find(x => x.url === url) || null;
}

function hasExtension(o, ...urls) {
  return extensions(o).some(x => urls.includes(x.url));
}

/** an extension's value as { type, v }, or null */
function extensionValue(ext) {
  return ext ? getTyped(ext, 'value') : null;
}

/** Java getExtensionString / readStringExtension: the primitive value of the extension, or null */
function extensionString(ext) {
  return typedPrimitiveValue(extensionValue(ext));
}

function readStringExtension(o, ...urls) {
  for (const url of urls) {
    const ext = getExtensionByUrl(o, url);
    if (ext) {
      const v = extensionString(ext);
      if (v !== null) {
        return v;
      }
    }
  }
  return null;
}

function readBoolExtension(o, url) {
  const tv = extensionValue(getExtensionByUrl(o, url));
  return !!tv && tv.type === 'boolean' && tv.v.value === true;
}

/** Java ExtensionUtilities.readStringSubExtension(ext, name) */
function readStringSubExtension(ext, name) {
  return readStringExtension(ext, name);
}

function removeExtension(o, ...urls) {
  if (o instanceof PrimitiveElement) {
    const e = o.element;
    if (e && Array.isArray(e.extension)) {
      e.extension = e.extension.filter(x => !x || !urls.includes(x.url));
      if (!e.extension.length) {
        delete e.extension;
      }
    }
    return;
  }
  if (o && Array.isArray(o.extension)) {
    o.extension = o.extension.filter(x => !x || !urls.includes(x.url));
    if (!o.extension.length) {
      delete o.extension;
    }
  }
}

/** Java addExtension(url, value): value as { type, v }. @returns the new extension */
function addExtension(o, url, tv) {
  const ext = { url };
  if (tv) {
    setTyped(ext, 'value', tv);
  }
  const target = o instanceof PrimitiveElement ? o.elementForWrite() : o;
  list(target, 'extension').push(ext);
  return ext;
}

/** Java ExtensionUtilities.setCanonicalExtension / setStringExtension etc: replace any with one */
function setExtension(o, url, tv) {
  removeExtension(o, url);
  return addExtension(o, url, tv);
}

/** Java ExtensionUtilities.getVersionResolutionRules: the rules aren't used here (see README) */
function getVersionResolutionRules() {
  return null;
}

// ---- the hand-written parts of the Java model ------------------------------------------------

/** TypeRefComponent.getWorkingCode(): the FHIR type (the fhir-type extension, or the code) */
function workingCode(tr) {
  if (!tr) {
    return null;
  }
  if (hasExtension(tr, ExtensionDefinitions.EXT_FHIR_TYPE)) {
    return readStringExtension(tr, ExtensionDefinitions.EXT_FHIR_TYPE);
  }
  const code = el(tr, 'code');
  if (!code.hasValue()) {
    return null;
  }
  if (code.hasExtension(ExtensionDefinitions.EXT_XML_TYPE)) {
    const s = code.getExtensionString(ExtensionDefinitions.EXT_XML_TYPE);
    const map = {
      'xsd:gyear or xsd:gyearmonth or xsd:date or xsd:datetime': 'dateTime',
      'xsd:gyear or xsd:gyearmonth or xsd:date': 'date',
      'xsd:datetime': 'instant'
    };
    const ci = s ? map[s.toLowerCase()] : undefined;
    if (ci) {
      return ci;
    }
    const cs = {
      'xsd:token': 'code', 'xsd:boolean': 'boolean', 'xsd:string': 'string', 'xsd:time': 'time', 'xsd:int': 'integer',
      'xsd:decimal OR xsd:double': 'decimal', 'xsd:base64Binary': 'base64Binary', 'xsd:positiveInteger': 'positiveInt',
      'xsd:nonNegativeInteger': 'unsignedInt', 'xsd:anyURI': 'uri'
    };
    if (s && cs[s]) {
      return cs[s];
    }
  }
  return tr.code;
}

/** ElementDefinition.getName(): the last part of the path */
function edName(ed) {
  const p = ed ? ed.path : null;
  return p ? (p.includes('.') ? p.substring(p.lastIndexOf('.') + 1) : p) : null;
}

function isChoice(ed) {
  return typeof ed.path === 'string' && ed.path.endsWith('[x]');
}

function maxAsInt(ed) {
  return ed.max === '*' ? Number.MAX_SAFE_INTEGER : parseInt(ed.max, 10);
}

function isMandatory(ed) {
  return (ed.min || 0) > 0;
}

function isInlineType(ed) {
  const t = items(ed, 'type');
  return t.length === 1 && ['Element', 'BackboneElement'].includes(t[0].code);
}

function hasFixedOrPattern(ed) {
  return hasTyped(ed, 'fixed') || hasTyped(ed, 'pattern');
}

function idOrPath(ed) {
  return ed.id ? ed.id : ed.path;
}

/** ElementDefinition.typeSummary() */
function typeSummary(ed) {
  return items(ed, 'type').filter(tr => tr.code).map(workingCode).join(', ');
}

function typeNameList(ed) {
  return items(ed, 'type').filter(tr => tr.code).map(workingCode);
}

/** ElementDefinition.hasConstraint(key) */
function hasConstraintKey(ed, key) {
  return items(ed, 'constraint').some(c => c.key === key);
}

/**
 * whether the list has the value. An entry that has no value (only an id or extensions) is legal, and never matches
 * (Java ProfileUtilities.listHasValue)
 */
function listHasValue(values, value) {
  return value !== null && value !== undefined && values.some(v => v !== null && v !== undefined && String(v) === String(value));
}

/** ElementDefinition.hasCondition(id) */
function hasCondition(ed, id) {
  return primitiveValues(ed, 'condition').includes(id);
}

/** CanonicalResource.getVersionedUrl() */
function versionedUrl(r) {
  return r.version ? r.url + '|' + r.version : r.url;
}

/** StructureDefinition.getTypeName(): the type, its tail if it's a url */
function sdTypeName(sd) {
  const t = sd.type;
  return t && t.includes('/') ? t.substring(t.lastIndexOf('/') + 1) : t;
}

/** StructureDefinition.getBaseDefinitionNoVersion() */
function baseDefinitionNoVersion(sd) {
  const b = sd.baseDefinition;
  return b && b.includes('|') ? b.substring(0, b.indexOf('|')) : b;
}

/** StructureDefinition.getElementById (the snapshot) */
function elementById(sd, id) {
  return items(sd.snapshot, 'element').find(ed => ed.id === id) || null;
}

/** Java Utilities.existsInList */
function existsInList(v, ...values) {
  return values.includes(v);
}

/** Java Utilities.noString */
function noString(s) {
  return s === null || s === undefined || s === '';
}

// ---- pruning ---------------------------------------------------------------------------------

/**
 * Remove empty values (null, '', [], {}) from a resource, all the way down, as Java's composer
 * leaves them out. Parallel primitive arrays (name and _name) keep their nulls.
 */
function prune(o) {
  if (o === null || typeof o !== 'object') {
    return o;
  }
  if (Array.isArray(o)) {
    for (const v of o) {
      prune(v);
    }
    return o;
  }
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (v === null || v === undefined || v === '') {
      delete o[k];
    } else if (typeof v === 'object') {
      prune(v);
      if (Array.isArray(v) ? v.every(x => x === null || isEmpty(x)) : isEmpty(v)) {
        delete o[k];
      } else if (Array.isArray(v) && !k.startsWith('_') && !Array.isArray(o['_' + k]) && v.some(x => x === null || (typeof x === 'object' && isEmpty(x)))) {
        o[k] = v.filter(x => x !== null && !(typeof x === 'object' && isEmpty(x)));
      }
    }
  }
  return o;
}

module.exports = {
  FHIRException,
  DefinitionException,
  FHIRFormatError,
  ExtensionDefinitions,
  UserDataNames,
  isEmpty,
  has,
  hasValue,
  setUserData,
  getUserData,
  hasUserData,
  getUserString,
  clearUserData,
  copyUserData,
  PrimitiveElement,
  el,
  holderOf,
  setEl,
  copyEl,
  primitives,
  primitiveValues,
  setPrimitives,
  addPrimitive,
  holder,
  list,
  items,
  obj,
  firstRep,
  copy,
  compareDeep,
  equalsDeep,
  compareValues,
  ALL_TYPES,
  isPrimitiveTypeName,
  capitalize,
  uncapitalize,
  typedName,
  getTyped,
  hasTyped,
  removeTyped,
  setTyped,
  copyTyped,
  typedPrimitiveValue,
  extensions,
  getExtensionsByUrl,
  getExtensionByUrl,
  hasExtension,
  extensionValue,
  extensionString,
  readStringExtension,
  readBoolExtension,
  readStringSubExtension,
  removeExtension,
  addExtension,
  setExtension,
  getVersionResolutionRules,
  workingCode,
  edName,
  isChoice,
  maxAsInt,
  isMandatory,
  isInlineType,
  hasFixedOrPattern,
  idOrPath,
  typeSummary,
  typeNameList,
  hasConstraintKey,
  hasCondition,
  listHasValue,
  versionedUrl,
  sdTypeName,
  baseDefinitionNoVersion,
  elementById,
  existsInList,
  noString,
  prune
};
