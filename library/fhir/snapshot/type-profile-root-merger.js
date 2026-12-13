//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A port of org.hl7.fhir.services.conformance.profile.TypeProfileRootMerger (core 4f65eba80a).
 * See README.md for how the Java is carried across.
 *
 * Also has the value comparison helpers the snapshot generator's other ports share (Java's
 * Utilities.isDecimal, and comparing date/time values as Java's Date does).
 *
 * @module library/fhir/snapshot/type-profile-root-merger
 */

const M = require('./model-utils');
const { I18nConstants } = require('./i18n-constants');
const { BigDecimal } = require('../../utils/big-decimal');

// Java: the subclasses of Quantity, IntegerType, BaseDateTimeType (the FHIR type names)
const QUANTITY_TYPES = ['Quantity', 'Age', 'Count', 'Distance', 'Duration', 'MoneyQuantity', 'SimpleQuantity'];
const NUMBER_TYPES = ['integer', 'integer64', 'decimal', 'positiveInt', 'unsignedInt'];
const DATE_TIME_TYPES = ['date', 'dateTime', 'instant'];

/**
 * Java Utilities.isDecimal(value, allowExponent): digits with an optional sign, point and exponent,
 * and no leading zeros (Java's limits on how long it can be only change the status it reports, not
 * whether it's a decimal)
 */
function isDecimal(value, allowExponent = true) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return false;
  }
  value = String(value);
  for (const sign of ['', '-', '+']) {
    if (value.startsWith(sign + '0') && value !== sign + '0' && !value.startsWith(sign + '0.')) {
      return false;
    }
  }
  if (value.endsWith('.')) {
    return false;
  }
  let havePeriod = false;
  let haveExponent = false;
  let haveSign = false;
  let haveDigits = false;
  for (const next of value) {
    if (next === '.') {
      if (!haveDigits || havePeriod || haveExponent) {
        return false;
      }
      havePeriod = true;
    } else if (next === '-' || next === '+') {
      if (haveDigits || haveSign) {
        return false;
      }
      haveSign = true;
    } else if (next === 'e' || next === 'E') {
      if (!haveDigits || haveExponent || !allowExponent) {
        return false;
      }
      haveExponent = true;
      haveSign = false;
      haveDigits = false;
    } else if (next < '0' || next > '9') {
      return false;
    } else {
      haveDigits = true;
    }
  }
  return !(haveExponent && !haveDigits);
}

/**
 * The instant (ms) of a FHIR date, dateTime or instant, as Java's BaseDateTimeType.getValue(): a
 * partial date is the start of it, and no time zone is the local one. null if it isn't one.
 */
function parseDateTime(s) {
  if (typeof s !== 'string' || s.length < 4) {
    return null;
  }
  let t = s;
  if (s.length === 4) {
    t = s + '-01-01T00:00:00';
  } else if (s.length === 7) {
    t = s + '-01T00:00:00';
  } else if (s.length === 10) {
    t = s + 'T00:00:00';
  }
  const ms = Date.parse(t);
  return Number.isNaN(ms) ? null : ms;
}

/** a BigDecimal for a primitive value (as written), or null */
function bigDecimalOf(s) {
  if (s === null || s === undefined) {
    return null;
  }
  try {
    return BigDecimal.parse(String(s));
  } catch {
    return null;
  }
}

/** Java Base.compareDeep(DataType, DataType, false) for typed values ({ type, v }) */
function typedCompareDeep(a, b) {
  if (!a || !b) {
    return false;
  }
  return a.type === b.type && M.compareDeep(a.v, b.v, false);
}

function sign(n) {
  return n < 0 ? -1 : (n > 0 ? 1 : 0);
}

/**
 * When an element in a profile is given a data type profile (type.profile), the constraints that the data type
 * profile makes on its root element also apply to the element. This class merges those constraints into the
 * snapshot element.
 *
 * Only what the type profile adds over the root of the underlying type (e.g. CodeableConcept) is migrated.
 * The rules, property by property:
 *   - slicing: an error if the type profile root has any
 *   - code: merged (though sdf-9 doesn't allow code on a root anyway)
 *   - label, short, definition, comment, requirements, alias, example, meaningWhenMissing, orderMeaning: never merged
 *   - min: the highest; max: the lowest
 *   - base, contentReference, type, condition, isModifier, isModifierReason, isSummary: ignored
 *   - defaultValue, fixed, pattern: an error if both have values that do not agree
 *   - minValue: the highest; maxValue: the lowest; maxLength: the lowest
 *   - constraint: merged by key. Same key and expression: ignored; same key, different expression: an error
 *   - mustHaveValue, mustSupport: true if either is true
 *   - valueAlternatives: the intersection, if both have some
 *   - mapping: merged by identity + map
 *   - binding: the type profile's binding replaces the element's (and the differential can then replace that);
 *     additional bindings are merged by key. But if the element already has a required binding that is different,
 *     the two can't be merged (the implications of the two value sets differ, and snapshot generation doesn't try
 *     to reason about them). The element keeps its binding, the type profile's binding still applies through the
 *     type profile, and the type profile is not fully merged (see isComplete())
 * Extensions on the root are not migrated.
 *
 * Problems are returned as messages, not thrown, so the caller decides how to report them
 */
class TypeProfileRootMerger {
  /**
   * @param {import('./worker-context').SnapshotWorkerContext} context
   */
  constructor(context) {
    this.context = context;
    this.complete = false;
  }

  /**
   * Merge the root of the type profile into the element.
   *
   * @param {Object} element the snapshot element being generated - modified in place
   * @param {Object} typeProfile the data type profile named in the element's type.profile (with a snapshot)
   * @param {string} path the path of the element, for messages
   * @return {Object[]} any problems found (ValidationMessages)
   */
  merge(element, typeProfile, path) {
    const typeElements = M.items(typeProfile.snapshot, 'element');
    const typeRoot = typeElements.length === 0 ? null : typeElements[0];
    if (typeRoot === null) {
      return [];
    }
    const core = this.context.fetchTypeDefinition(typeProfile.type);
    const coreElements = core ? M.items(core.snapshot, 'element') : [];
    const coreRoot = coreElements.length === 0 ? {} : coreElements[0];
    // unversioned, like the other constraint sources snapshot generation fills in
    return this.mergeRoots(element, typeRoot, coreRoot, typeProfile.url, path);
  }

  /**
   * Merge the root of the type profile into the element. (Java: the 5 argument merge)
   *
   * @param {Object} element the snapshot element being generated - modified in place
   * @param {Object} typeRoot the root element of the type profile's snapshot
   * @param {Object} coreRoot the root element of the underlying type's snapshot - only what typeRoot adds over this is migrated
   * @param {string} profileUrl the type profile's url, for messages and for constraint.source
   * @param {string} path the path of the element, for messages
   * @return {Object[]} any problems found (ValidationMessages)
   */
  mergeRoots(element, typeRoot, coreRoot, profileUrl, path) {
    const issues = [];
    this.complete = true;

    if (M.has(typeRoot, 'slicing')) {
      this.error(issues, path, I18nConstants.SNAPSHOT_TYPE_ROOT_SLICING, profileUrl, path);
    }

    for (const c of M.items(typeRoot, 'code')) {
      if (!this.hasCode(element, c)) {
        M.list(element, 'code').push(M.copy(c));
      }
    }

    // cardinality
    if (M.has(typeRoot, 'min') && (!M.has(element, 'min') || typeRoot.min > element.min)) {
      element.min = typeRoot.min;
    }
    if (M.has(typeRoot, 'max') && (!M.has(element, 'max') || this.maxAsInt(typeRoot.max) < this.maxAsInt(element.max))) {
      element.max = typeRoot.max;
    }

    // values
    if (M.hasTyped(typeRoot, 'defaultValue')) {
      if (!M.hasTyped(element, 'defaultValue')) {
        M.setTyped(element, 'defaultValue', M.copyTyped(M.getTyped(typeRoot, 'defaultValue')));
      } else if (!typedCompareDeep(M.getTyped(element, 'defaultValue'), M.getTyped(typeRoot, 'defaultValue'))) {
        this.error(issues, path, I18nConstants.SNAPSHOT_TYPE_ROOT_DEFAULT_CONFLICT, profileUrl, path);
      }
    }
    this.mergeFixedOrPattern(element, typeRoot, profileUrl, path, issues);

    if (M.hasTyped(typeRoot, 'minValue')) {
      if (!M.hasTyped(element, 'minValue')) {
        M.setTyped(element, 'minValue', M.copyTyped(M.getTyped(typeRoot, 'minValue')));
      } else {
        const c = TypeProfileRootMerger.compareValues(M.getTyped(typeRoot, 'minValue'), M.getTyped(element, 'minValue'));
        if (c === null) {
          this.uncomparable(issues, path, profileUrl, 'minValue', M.getTyped(typeRoot, 'minValue'), M.getTyped(element, 'minValue'));
        } else if (c > 0) {
          M.setTyped(element, 'minValue', M.copyTyped(M.getTyped(typeRoot, 'minValue')));
        }
      }
    }
    if (M.hasTyped(typeRoot, 'maxValue')) {
      if (!M.hasTyped(element, 'maxValue')) {
        M.setTyped(element, 'maxValue', M.copyTyped(M.getTyped(typeRoot, 'maxValue')));
      } else {
        const c = TypeProfileRootMerger.compareValues(M.getTyped(typeRoot, 'maxValue'), M.getTyped(element, 'maxValue'));
        if (c === null) {
          this.uncomparable(issues, path, profileUrl, 'maxValue', M.getTyped(typeRoot, 'maxValue'), M.getTyped(element, 'maxValue'));
        } else if (c < 0) {
          M.setTyped(element, 'maxValue', M.copyTyped(M.getTyped(typeRoot, 'maxValue')));
        }
      }
    }
    if (M.has(typeRoot, 'maxLength') && (!M.has(element, 'maxLength') || typeRoot.maxLength < element.maxLength)) {
      element.maxLength = typeRoot.maxLength;
    }

    // constraints
    for (const inv of M.items(typeRoot, 'constraint')) {
      if (M.hasConstraintKey(coreRoot, inv.key)) {
        continue; // not something the type profile added
      }
      const existing = this.getConstraint(element, inv.key);
      if (existing === null) {
        const ninv = M.copy(inv);
        if (!M.has(ninv, 'source')) {
          ninv.source = profileUrl;
        }
        M.list(element, 'constraint').push(ninv);
      } else if (M.has(existing, 'expression') && M.has(inv, 'expression') && existing.expression.trim() !== inv.expression.trim()) {
        this.error(issues, path, I18nConstants.SNAPSHOT_TYPE_ROOT_CONSTRAINT_CONFLICT, profileUrl, path, inv.key, inv.expression, existing.expression);
      }
    }

    // flags
    if (M.has(typeRoot, 'mustHaveValue') && typeRoot.mustHaveValue === true) {
      element.mustHaveValue = true;
    }
    if (M.has(typeRoot, 'mustSupport') && typeRoot.mustSupport === true) {
      element.mustSupport = true;
    }

    // value alternatives
    if (M.has(typeRoot, 'valueAlternatives')) {
      if (!M.has(element, 'valueAlternatives')) {
        const list = M.primitives(element, 'valueAlternatives');
        for (const ct of M.primitives(typeRoot, 'valueAlternatives')) {
          list.push(ct);
        }
        M.setPrimitives(element, 'valueAlternatives', list);
      } else {
        const typeValues = M.primitiveValues(typeRoot, 'valueAlternatives');
        M.setPrimitives(element, 'valueAlternatives', M.primitives(element, 'valueAlternatives').filter(ct => typeValues.includes(ct.value)));
      }
    }

    // mappings
    for (const m of M.items(typeRoot, 'mapping')) {
      const map = this.mappingDelta(m, coreRoot);
      if (map !== null && !this.hasMapping(element, m.identity, map)) {
        const nm = M.copy(m);
        nm.map = map;
        M.list(element, 'mapping').push(nm);
      }
    }

    // binding
    if (M.has(typeRoot, 'binding') && !M.compareDeep(typeRoot.binding, coreRoot.binding, false)) {
      if (M.has(element, 'binding') && element.binding.strength === 'required' && !this.sameBinding(element.binding, typeRoot.binding)) {
        this.complete = false; // the element keeps its required binding, and the type profile's binding applies through the type profile
      } else if (M.has(element, 'binding') && this.sameBinding(element.binding, typeRoot.binding)) {
        // the same binding, but one may state the version and the other not: keep the element's value set
        const vs = element.binding.valueSet ?? null;
        this.mergeBinding(element, typeRoot.binding);
        if (vs === null) {
          delete element.binding.valueSet;
          delete element.binding._valueSet;
        } else {
          element.binding.valueSet = vs;
        }
      } else {
        this.mergeBinding(element, typeRoot.binding);
      }
    }
    return issues;
  }

  /** Java ElementDefinition.hasCode(Coding): the same system and code */
  hasCode(element, c) {
    for (const t of M.items(element, 'code')) {
      if (t.system === c.system && t.code === c.code) {
        return true;
      }
    }
    return false;
  }

  mergeFixedOrPattern(element, typeRoot, profileUrl, path, issues) {
    if (!M.hasTyped(typeRoot, 'fixed') && !M.hasTyped(typeRoot, 'pattern')) {
      return;
    }
    const typeValue = M.hasTyped(typeRoot, 'fixed') ? M.getTyped(typeRoot, 'fixed') : M.getTyped(typeRoot, 'pattern');
    const typeKind = M.hasTyped(typeRoot, 'fixed') ? 'fixed' : 'pattern';
    if (!M.hasTyped(element, 'fixed') && !M.hasTyped(element, 'pattern')) {
      if (M.hasTyped(typeRoot, 'fixed')) {
        M.setTyped(element, 'fixed', M.copyTyped(typeValue));
      } else {
        M.setTyped(element, 'pattern', M.copyTyped(typeValue));
      }
    } else {
      const elementValue = M.hasTyped(element, 'fixed') ? M.getTyped(element, 'fixed') : M.getTyped(element, 'pattern');
      const elementKind = M.hasTyped(element, 'fixed') ? 'fixed' : 'pattern';
      if (!typedCompareDeep(elementValue, typeValue)) {
        this.error(issues, path, I18nConstants.SNAPSHOT_TYPE_ROOT_FIXED_CONFLICT, profileUrl, path, typeKind, elementKind);
      } else if (M.hasTyped(typeRoot, 'fixed') && !M.hasTyped(element, 'fixed')) {
        // they agree, but fixed is the stronger statement
        M.setTyped(element, 'pattern', null);
        M.setTyped(element, 'fixed', M.copyTyped(typeValue));
      }
    }
  }

  /**
   * @return {boolean} false if the last merge left something out without it being an error (e.g. a required binding the element
   * already had), so the type profile's root is only partly represented in the element
   */
  isComplete() {
    return this.complete;
  }

  sameBinding(b1, b2) {
    return (b1.strength ?? null) === (b2.strength ?? null) && this.sameValueSet(b1.valueSet ?? null, b2.valueSet ?? null);
  }

  /**
   * The same value set: the same canonical, and the same version. If only one of them states a version, they're the
   * same if the other resolves to that version
   *
   * (Value sets are found through the worker context's valueSets option: with none, a versioned and
   * an unversioned reference are not the same.)
   */
  sameValueSet(vs1, vs2) {
    if (vs1 === vs2) {
      return true;
    }
    if (vs1 === null || vs2 === null) {
      return false;
    }
    const u1 = vs1.includes('|') ? vs1.substring(0, vs1.indexOf('|')) : vs1;
    const u2 = vs2.includes('|') ? vs2.substring(0, vs2.indexOf('|')) : vs2;
    if (u1 !== u2) {
      return false;
    }
    if (vs1.includes('|') && vs2.includes('|')) {
      return false; // same url, different versions
    }
    const version = vs1.includes('|') ? vs1.substring(vs1.indexOf('|') + 1) : vs2.substring(vs2.indexOf('|') + 1);
    const url = u1;
    const vs = this.context.fetchResource('ValueSet', url, null);
    return !!vs && version === vs.version;
  }

  mergeBinding(element, typeBinding) {
    // the same approach snapshot generation uses when a differential replaces a binding: start from what's
    // there (for the additional bindings), and replace strength, valueSet and description
    const nb = M.has(element, 'binding') ? M.copy(element.binding) : {};
    delete nb.extension;
    delete nb.description;
    delete nb._description;
    for (const ext of M.items(typeBinding, 'extension')) {
      M.list(nb, 'extension').push(M.copy(ext));
    }
    if (M.has(typeBinding, 'strength')) {
      nb.strength = typeBinding.strength;
    }
    if (M.has(typeBinding, 'description')) {
      nb.description = typeBinding.description;
    }
    if (M.has(typeBinding, 'valueSet')) {
      M.copyEl(typeBinding, 'valueSet', nb);
    }
    for (const ab of M.items(typeBinding, 'additional')) {
      const i = this.indexOfMatchingAdditional(nb, ab);
      if (i === -1) {
        M.list(nb, 'additional').push(M.copy(ab));
      } else {
        M.list(nb, 'additional')[i] = M.copy(ab);
      }
    }
    element.binding = nb;
  }

  indexOfMatchingAdditional(binding, ab) {
    const list = M.items(binding, 'additional');
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (M.has(ab, 'key') ? ab.key === t.key : M.compareDeep(t, ab, false)) {
        return i;
      }
    }
    return -1;
  }

  /**
   * @return {string|null} the part of the mapping that the type profile added over the core type root, or null if it added nothing.
   * Snapshot generation appends maps with the same identity with ',', so a type profile's "n/a,Act,foo" over a core
   * "n/a,Act" adds "foo"
   */
  mappingDelta(m, coreRoot) {
    for (const cm of M.items(coreRoot, 'mapping')) {
      if ((cm.identity ?? null) === (m.identity ?? null) && M.has(cm, 'map')) {
        if (cm.map === m.map) {
          return null;
        }
        if (M.has(m, 'map') && m.map.startsWith(cm.map + ',')) {
          return m.map.substring(cm.map.length + 1);
        }
      }
    }
    return m.map ?? null;
  }

  hasMapping(element, identity, map) {
    for (const m of M.items(element, 'mapping')) {
      if ((m.identity ?? null) === (identity ?? null) && (m.map ?? null) === (map ?? null)) {
        return true;
      }
    }
    return false;
  }

  getConstraint(element, key) {
    for (const inv of M.items(element, 'constraint')) {
      if ((inv.key ?? null) === (key ?? null)) {
        return inv;
      }
    }
    return null;
  }

  maxAsInt(max) {
    if (max === null || max === undefined || max === '*') {
      return Number.MAX_SAFE_INTEGER;
    }
    // Java Integer.parseInt: an optional sign, then digits
    const s = String(max);
    const digits = s.startsWith('-') || s.startsWith('+') ? s.substring(1) : s;
    if (digits === '' || [...digits].some(ch => ch < '0' || ch > '9')) {
      return Number.MAX_SAFE_INTEGER;
    }
    return Number(s);
  }

  /**
   * @param {{type: string, v: *}} v1 - a typed value
   * @param {{type: string, v: *}} v2 - a typed value
   * @return {number|null} negative, zero or positive as v1 is less than, equal to or greater than v2, or null if they can't be compared
   */
  static compareValues(v1, v2) {
    const n1 = TypeProfileRootMerger.asNumber(v1);
    const n2 = TypeProfileRootMerger.asNumber(v2);
    if (n1 !== null && n2 !== null) {
      return n1.compareTo(n2);
    }
    if (v1 && v2 && QUANTITY_TYPES.includes(v1.type) && QUANTITY_TYPES.includes(v2.type)) {
      const q1 = v1.v;
      const q2 = v2.v;
      const sameUnits = M.has(q1, 'code') || M.has(q2, 'code')
        ? (q1.system ?? null) === (q2.system ?? null) && (q1.code ?? null) === (q2.code ?? null)
        : (q1.unit ?? null) === (q2.unit ?? null);
      if (sameUnits && M.hasValue(q1, 'value') && M.hasValue(q2, 'value')) {
        const d1 = bigDecimalOf(M.el(q1, 'value').primitiveValue());
        const d2 = bigDecimalOf(M.el(q2, 'value').primitiveValue());
        return d1 === null || d2 === null ? null : d1.compareTo(d2);
      }
      return null;
    }
    if (v1 && v2 && DATE_TIME_TYPES.includes(v1.type) && v1.type === v2.type) {
      const d1 = parseDateTime(M.typedPrimitiveValue(v1));
      const d2 = parseDateTime(M.typedPrimitiveValue(v2));
      return d1 === null || d2 === null ? null : sign(d1 - d2);
    }
    if (v1 && v2 && v1.type === 'time' && v2.type === 'time') {
      const t1 = M.typedPrimitiveValue(v1);
      const t2 = M.typedPrimitiveValue(v2);
      return t1 === null || t2 === null ? null : (t1 < t2 ? -1 : (t1 > t2 ? 1 : 0));
    }
    return null;
  }

  static asNumber(v) {
    if (v && NUMBER_TYPES.includes(v.type)) {
      const s = M.typedPrimitiveValue(v);
      if (s !== null) {
        return bigDecimalOf(s);
      }
    }
    return null;
  }

  uncomparable(issues, path, profileUrl, name, typeValue, elementValue) {
    issues.push({
      source: 'ProfileValidator', type: 'business-rule', path, level: 'warning',
      message: this.context.formatMessage(I18nConstants.SNAPSHOT_TYPE_ROOT_VALUE_UNCOMPARABLE, profileUrl, path, name, this.describe(typeValue), this.describe(elementValue))
    });
  }

  describe(v) {
    if (QUANTITY_TYPES.includes(v.type)) {
      const q = v.v;
      const value = M.el(q, 'value').primitiveValue();
      return (value === null ? 'null' : value) + ' ' + (M.has(q, 'code') ? q.code : M.has(q, 'unit') ? q.unit : '');
    }
    return M.isPrimitiveTypeName(v.type) ? M.typedPrimitiveValue(v) : v.type;
  }

  error(issues, path, msgId, ...args) {
    issues.push({
      source: 'ProfileValidator', type: 'business-rule', path, level: 'error',
      message: this.context.formatMessage(msgId, ...args)
    });
  }
}

module.exports = { TypeProfileRootMerger, isDecimal, parseDateTime, bigDecimalOf, typedCompareDeep };
