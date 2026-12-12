//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath operators other than the boolean ones (which are in fhirpath-execute.js): a port of
 * the Java FHIRPathEngine's op* methods and what they use (the R6 engine,
 * org.hl7.fhir.services.fhirpath.FHIRPathEngine, core commit 51c48e6c9c), as methods on the
 * engine's class. So far: equality (=, !=), equivalence (~, !~) and comparison (<, >, <=, >=).
 *
 * Each operator is op<Name>(left, right, expr, context), as fhirpath-execute.js's operate calls it.
 *
 * @module library/fhir/fhirpath/fhirpath-operators
 */

const { BigDecimal, RoundingMode } = require('../../utils/big-decimal');
const { DateTimeType, TimeType, TemporalPrecision } = require('./date-time');
const { Decimal, Pair } = require('../../../tx/library/ucum-types');
// (fhirpath-execute.js has finished loading by the time it installs this)
const { FHIR_TYPES_STRING } = require('./fhirpath-execute');

const UCUM = 'http://unitsofmeasure.org';

/**
 * A decimal with this many digits, or an exponent this large, is never written out in full or handed
 * to the UCUM library (as Java's MAX_DECIMAL_SIZE)
 */
const MAX_DECIMAL_SIZE = 1000;

const NUMBER_TYPES = ['integer', 'decimal', 'unsignedInt', 'positiveInt'];
const DATE_TYPES = ['date', 'dateTime', 'instant'];

const hasType = (item, ...types) => types.includes(item.fhirType());

/** As Java's Base.equals(String, String) */
const sameString = (l, r) => (l == null ? r == null : l === r);

/** As Java's Utilities.noString */
const noString = (s) => s == null || s === '';

/** As Java's Utilities.isDecimal(s, true): a decimal, an exponent allowed, no leading zeros */
function isDecimal(s) {
  if (noString(s) || !/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) {
    return false;
  }
  const digits = s.replace(/^[+-]/, '');
  return !(digits.startsWith('0') && digits !== '0' && !digits.startsWith('0.') && !/^0[eE]/.test(digits));
}

/** As Java's Utilities.equivalent: the same, ignoring case (both empty is the same) */
function equivalentString(l, r) {
  if (noString(l) && noString(r)) {
    return true;
  }
  if (noString(l) || noString(r)) {
    return false;
  }
  return l.toLowerCase() === r.toLowerCase();
}

/**
 * Value rounded (HALF_UP) to a smaller scale, without working out 10^n for a huge n (as Java's
 * Utilities.roundToScale)
 */
function roundToScale(value, scale) {
  const leadingDigit = value.precision() - value.scale() - 1;
  if (leadingDigit < -scale - 1) {
    return new BigDecimal(0n, scale);
  }
  return value.setScale(scale, RoundingMode.HALF_UP);
}

/** As Java's Utilities.equivalentNumber: equal at the precision of the less precise */
function equivalentNumber(l, r) {
  if (noString(l) && noString(r)) {
    return true;
  }
  if (noString(l) || noString(r)) {
    return false;
  }
  if (!isDecimal(l) || !isDecimal(r)) {
    return false;
  }
  let dl = BigDecimal.parse(l);
  let dr = BigDecimal.parse(r);
  if (dl.scale() < dr.scale()) {
    dr = roundToScale(dr, dl.scale());
  } else if (dl.scale() > dr.scale()) {
    dl = roundToScale(dl, dr.scale());
  }
  return dl.equals(dr);
}

function isNormalSizeBigDecimal(value) {
  return value == null || (value.precision() < MAX_DECIMAL_SIZE && Math.abs(value.scale()) < MAX_DECIMAL_SIZE);
}

function isNormalSizeDecimal(s) {
  if (s == null) {
    return true;
  }
  if (s.length > MAX_DECIMAL_SIZE + 20) {
    return false;
  }
  try {
    return isNormalSizeBigDecimal(BigDecimal.parse(s));
  } catch (e) {
    return true; // not a decimal: whatever handles it reports the problem
  }
}

/** Only zeros after the decimal point go: 1.50 is 1.5 and 1.0 is 1, but 100 is not 1 */
function removeTrailingZeros(s) {
  if (noString(s)) {
    return '';
  }
  if (!s.includes('.') || s.includes('e') || s.includes('E')) {
    return s;
  }
  let i = s.length - 1;
  while (i >= 0 && s.charAt(i) === '0') {
    i--;
  }
  if (i >= 0 && s.charAt(i) === '.') {
    i--;
  }
  return s.substring(0, i + 1);
}

/** Decimals compared as numbers (1.0 = 1, -0.0 = 0); a huge exponent is compared as text */
function decEqual(left, right) {
  if (left != null && right != null && isNormalSizeDecimal(left) && isNormalSizeDecimal(right)) {
    try {
      return BigDecimal.parse(left).compareTo(BigDecimal.parse(right)) === 0;
    } catch (e) {
      // not both numbers: compare as text
    }
  }
  return removeTrailingZeros(left) === removeTrailingZeros(right);
}

/** 1 year is 1 years */
function calendarUnit(unit) {
  if (['years', 'months', 'weeks', 'days', 'hours', 'minutes', 'seconds', 'milliseconds'].includes(unit)) {
    return unit.substring(0, unit.length - 1);
  }
  return unit;
}

/**
 * An item as a quantity { value: BigDecimal|null, unit, system, code } (Java's makeQuantity): a
 * System Quantity, or a Quantity element. Null for anything else
 */
function makeQuantity(item) {
  if (item == null) {
    return null;
  }
  if (item.isSystem()) {
    return item.type === 'System.Quantity' ? item.value : null;
  }
  if (item.fhirType() !== 'Quantity') {
    return null;
  }
  const child = (name) => {
    const c = item.getChildrenByName(name)[0];
    return c ? c.primitiveValue() : null;
  };
  const value = child('value');
  return { value: value == null ? null : BigDecimal.parse(value), unit: child('unit'), system: child('system'), code: child('code') };
}

const hasValue = (q) => q.value != null;
const hasCode = (q) => !noString(q.code);
const hasUnit = (q) => !noString(q.unit);
const hasSystem = (q) => !noString(q.system);

/** Whether two quantities are in the same unit: the codes if either has one, else the units */
function sameUnit(left, right) {
  if (hasCode(left) || hasCode(right)) {
    return hasCode(left) && hasCode(right) && left.code === right.code;
  }
  const lu = calendarUnit(left.unit);
  const ru = calendarUnit(right.unit);
  return lu == null ? ru == null : lu === ru;
}

/** For equivalence, the calendar durations year and month match the UCUM units 'a' and 'mo' */
function calendarDurationAsUcum(q) {
  if (hasCode(q) || !hasUnit(q) || (hasSystem(q) && q.system !== UCUM)) {
    return q;
  }
  if (['year', 'years'].includes(q.unit)) {
    return { value: q.value, unit: q.unit, system: UCUM, code: 'a' };
  }
  if (['month', 'months'].includes(q.unit)) {
    return { value: q.value, unit: q.unit, system: UCUM, code: 'mo' };
  }
  return q;
}

/** An item as a date-time (Java: a DateTimeType, or one made from its text) */
function asDateTime(item) {
  if (item.isSystem() && item.value instanceof DateTimeType) {
    return item.value;
  }
  return new DateTimeType(item.primitiveValue());
}

function asTime(item) {
  if (item.isSystem() && item.value instanceof TimeType) {
    return item.value;
  }
  return new TimeType(item.primitiveValue());
}

/** A copy of a date-time in UTC (compareTimes needs both values in UTC) */
function utcCopy(value) {
  const copy = value.copy();
  copy.setTimeZoneZulu(true);
  return copy;
}

/** As Java's isEmpty: no value, and no children with content */
function isEmpty(item) {
  if (item.isSystem()) {
    return false;
  }
  return !item.hasValue() && item.getChildren().every(c => !hasContentForEquality(c));
}

function hasContentForEquality(item) {
  return !isEmpty(item) || item.primitiveValue() != null;
}

/** As Java's elementmodel Element.childValuesForEquality: the children with content, by name */
function childValuesForEquality(item) {
  const res = new Map();
  if (item.isSystem()) {
    return res;
  }
  for (const c of item.getChildren()) {
    // a resource (contained, Bundle.entry.resource) goes by its own name
    const name = c.isResource() ? c.name : c.property.getName();
    if (hasContentForEquality(c)) {
      if (!res.has(name)) {
        res.set(name, []);
      }
      res.get(name).push(c);
    }
  }
  return res;
}

/** Primitives must be the same type, except an element id (id or string) */
function samePrimitiveType(l, r) {
  if (l.fhirType() === r.fhirType()) {
    return true;
  }
  const isId = (e) => !e.isSystem() && e.property != null && e.property.getName() === 'id' && !e.isResource();
  return isId(l) && ['id', 'string'].includes(l.fhirType()) && ['id', 'string'].includes(r.fhirType());
}

function samePrimitiveValue(l, r) {
  if (DATE_TYPES.includes(l.fhirType()) && l.primitiveValue() != null && r.primitiveValue() != null) {
    try {
      return asDateTime(l).equalsUsingFhirPathRules(asDateTime(r)) === true;
    } catch (e) {
      // not a valid date: compare the text
    }
  }
  return sameString(l.primitiveValue(), r.primitiveValue());
}

/** As Java's elementmodel Element.equalsDeep */
function equalsDeep(l, r) {
  if (r == null) {
    return false;
  }
  if (l.isPrimitive() || r.isPrimitive()) {
    if (!l.isPrimitive() || !r.isPrimitive() || !samePrimitiveType(l, r) || !samePrimitiveValue(l, r)) {
      return false;
    }
  }
  if ((l.isResource() || r.isResource()) && !(l.isResource() && r.isResource() && l.fhirType() === r.fhirType())) {
    return false;
  }
  const mine = childValuesForEquality(l);
  const theirs = childValuesForEquality(r);
  if (mine.size !== theirs.size || [...mine.keys()].some(k => !theirs.has(k))) {
    return false;
  }
  for (const [name, lv] of mine) {
    const rv = theirs.get(name);
    if (lv.length !== rv.length) {
      return false;
    }
    for (let i = 0; i < lv.length; i++) {
      if (!compareDeep(lv[i], rv[i], true)) {
        return false;
      }
    }
  }
  return true;
}

/** As Java's Base.compareDeep */
function compareDeep(e1, e2, allowNull) {
  if (allowNull) {
    const noLeft = e1 == null || isEmpty(e1);
    const noRight = e2 == null || isEmpty(e2);
    if (noLeft && noRight) {
      return true;
    }
  }
  if (e1 == null || e2 == null) {
    return false;
  }
  return equalsDeep(e1, e2);
}

const methods = {

  // ---- equality -------------------------------------------------------------------------------

  opEquals(left, right) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    if (left.length !== right.length) {
      return this.makeBoolean(false);
    }
    let nil = false;
    for (let i = 0; i < left.length; i++) {
      const eq = this.doEquals(left[i], right[i]);
      if (eq == null) {
        nil = true;
      } else if (eq === false) {
        return this.makeBoolean(false);
      }
    }
    return nil ? [] : this.makeBoolean(true);
  },

  opNotEquals(left, right) {
    if (!this.legacyMode && (left.length === 0 || right.length === 0)) {
      return [];
    }
    if (left.length !== right.length) {
      return this.makeBoolean(true);
    }
    let nil = false;
    for (let i = 0; i < left.length; i++) {
      const eq = this.doEquals(left[i], right[i]);
      if (eq == null) {
        nil = true;
      } else if (eq === true) {
        return this.makeBoolean(false);
      }
    }
    return nil ? [] : this.makeBoolean(true);
  },

  /** true, false or null (empty) */
  doEquals(left, right) {
    const lq = makeQuantity(left);
    const rq = makeQuantity(right);
    if (lq != null && rq != null) {
      return this.qtyEqual(lq, rq);
    } else if (hasPrimitiveValue(left) !== hasPrimitiveValue(right)) {
      // a primitive and a complex value are different types, so they are not equal
      return false;
    } else if (hasType(left, ...DATE_TYPES) && hasType(right, ...DATE_TYPES)) {
      return asDateTime(left).equalsUsingFhirPathRules(asDateTime(right));
    } else if (hasType(left, 'decimal') || hasType(right, 'decimal')) {
      return decEqual(left.primitiveValue(), right.primitiveValue());
    } else if (left.isPrimitive() && right.isPrimitive()) {
      return sameString(left.primitiveValue(), right.primitiveValue());
    }
    return compareDeep(left, right, false);
  },

  qtyEqual(left, right) {
    if (!hasValue(left) && !hasValue(right)) {
      return true;
    }
    if (!hasValue(left) || !hasValue(right)) {
      return null;
    }
    if (this.services.ucum) {
      const dl = this.qtyToCanonicalPair(left);
      const dr = this.qtyToCanonicalPair(right);
      if (dl != null && dr != null) {
        return dl.getCode() === dr.getCode() ? decEqual(String(dl.getValue().asDecimal()), String(dr.getValue().asDecimal())) : false;
      }
    }
    if (hasCode(left) || hasCode(right)) {
      if (!(hasCode(left) && hasCode(right)) || left.code !== right.code) {
        return null;
      }
    } else if (hasUnit(left) || hasUnit(right)) {
      if (!(hasUnit(left) && hasUnit(right)) || calendarUnit(left.unit) !== calendarUnit(right.unit)) {
        return null;
      }
    }
    return decEqual(left.value.toString(), right.value.toString());
  },

  /** A UCUM quantity in canonical units (a UCUM Pair), or null */
  qtyToCanonicalPair(q) {
    if (q.system !== UCUM || !isNormalSizeBigDecimal(q.value)) {
      return null;
    }
    try {
      return this.services.ucum.getCanonicalForm(new Pair(new Decimal(q.value.toPlainString()), q.code == null ? '1' : q.code));
    } catch (e) {
      return null;
    }
  },

  // ---- equivalence ----------------------------------------------------------------------------

  opEquivalent(left, right, expr, context) {
    return this.makeBoolean(this.allEquivalent(left, right, expr, context));
  },

  opNotEquivalent(left, right, expr, context) {
    return this.makeBoolean(!this.allEquivalent(left, right, expr, context));
  },

  /** Every item on the left is equivalent to one on the right (and there are as many) */
  allEquivalent(left, right, expr, context) {
    if (left.length !== right.length) {
      return false;
    }
    for (const l of left) {
      this.checkLimits(context, expr, null, right.length);
      if (!right.some(r => this.doEquivalent(l, r))) {
        return false;
      }
    }
    return true;
  },

  doEquivalent(left, right) {
    const lq = makeQuantity(left);
    const rq = makeQuantity(right);
    if (lq != null && rq != null) {
      return this.qtyEquivalent(lq, rq);
    }
    if (hasType(left, 'integer') && hasType(right, 'integer')) {
      return this.doEquals(left, right);
    }
    if (hasType(left, 'boolean') && hasType(right, 'boolean')) {
      return this.doEquals(left, right);
    }
    if (hasType(left, ...NUMBER_TYPES) && hasType(right, ...NUMBER_TYPES)) {
      return equivalentNumber(left.primitiveValue(), right.primitiveValue());
    }
    if (hasType(left, ...DATE_TYPES, 'time') && hasType(right, ...DATE_TYPES, 'time')) {
      return asDateTime(left).equalsUsingFhirPathRules(asDateTime(right)) === true;
    }
    if (hasType(left, ...FHIR_TYPES_STRING) && hasType(right, ...FHIR_TYPES_STRING)) {
      return equivalentString(this.convertToString(left), this.convertToString(right));
    }
    if (left.isPrimitive() && right.isPrimitive()) {
      return equivalentString(left.primitiveValue(), right.primitiveValue());
    }
    if (!left.isPrimitive() && !right.isPrimitive()) {
      // the same properties, and each value on one side equivalent to the one in the same place on the other
      const l = childValuesForEquivalence(left);
      const r = childValuesForEquivalence(right);
      if (l.size !== r.size || [...l.keys()].some(k => !r.has(k))) {
        return false;
      }
      for (const [name, lv] of l) {
        const rv = r.get(name);
        if (lv.length !== rv.length) {
          return false;
        }
        for (let i = 0; i < lv.length; i++) {
          if (!this.doEquivalent(lv[i], rv[i])) {
            return false;
          }
        }
      }
      return true;
    }
    return false;
  },

  qtyEquivalent(left, right) {
    if (!hasValue(left) && !hasValue(right)) {
      return true;
    }
    if (!hasValue(left) || !hasValue(right)) {
      return false;
    }
    left = calendarDurationAsUcum(left);
    right = calendarDurationAsUcum(right);
    if (this.services.ucum) {
      const dl = this.qtyToCanonicalPair(left);
      const dr = this.qtyToCanonicalPair(right);
      if (dl != null && dr != null) {
        return dl.getCode() === dr.getCode() && equivalentNumber(String(dl.getValue().asDecimal()), String(dr.getValue().asDecimal()));
      }
    }
    if (hasCode(left) || hasCode(right)) {
      if (!(hasCode(left) && hasCode(right)) || left.code !== right.code) {
        return false;
      }
    } else if (hasUnit(left) || hasUnit(right)) {
      if (!(hasUnit(left) && hasUnit(right)) || calendarUnit(left.unit) !== calendarUnit(right.unit)) {
        return false;
      }
    }
    return equivalentNumber(left.value.toString(), right.value.toString());
  },

  // ---- comparison -----------------------------------------------------------------------------

  opLessThan(left, right, expr) {
    return this.compareOp(left, right, expr, (c) => c < 0);
  },

  opGreater(left, right, expr) {
    return this.compareOp(left, right, expr, (c) => c > 0);
  },

  opLessOrEqual(left, right, expr) {
    return this.compareOp(left, right, expr, (c) => c <= 0);
  },

  opGreaterOrEqual(left, right, expr) {
    return this.compareOp(left, right, expr, (c) => c >= 0);
  },

  /** Java's opLessThan etc, which differ only in how they read the comparison */
  compareOp(left, right, expr, test) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    if (hasNoPrimitiveValue(left) || hasNoPrimitiveValue(right)) {
      return [];
    }
    const result = (c) => (c == null ? [] : this.makeBoolean(test(c)));
    if (left.length === 1 && right.length === 1 && left[0].isPrimitive() && right[0].isPrimitive()) {
      const l = left[0];
      const r = right[0];
      if (hasType(l, ...FHIR_TYPES_STRING) && hasType(r, ...FHIR_TYPES_STRING)) {
        const lv = l.primitiveValue();
        const rv = r.primitiveValue();
        return result(lv < rv ? -1 : lv > rv ? 1 : 0);
      } else if (hasType(l, ...NUMBER_TYPES) && hasType(r, ...NUMBER_TYPES)) {
        const lv = Number(l.primitiveValue());
        const rv = Number(r.primitiveValue());
        return result(lv < rv ? -1 : lv > rv ? 1 : 0);
      } else if (hasType(l, ...DATE_TYPES) && hasType(r, ...DATE_TYPES)) {
        return result(compareDateTimeElements(l, r));
      } else if (hasType(l, 'time') && hasType(r, 'time')) {
        return result(compareTimeElements(l, r));
      }
      throw this.makeException(expr, 'FHIRPATH_CANT_COMPARE', l.fhirType(), r.fhirType());
    } else if (left.length === 1 && right.length === 1 && left[0].fhirType() === 'Quantity' && right[0].fhirType() === 'Quantity') {
      return result(this.compareQuantities(left[0], right[0]));
    }
    return [];
  },

  /** -1, 0, 1, or null when the quantities can't be compared */
  compareQuantities(left, right) {
    const lq = makeQuantity(left);
    const rq = makeQuantity(right);
    if (lq == null || rq == null || !hasValue(lq) || !hasValue(rq)) {
      return null;
    }
    if (sameUnit(lq, rq)) {
      return lq.value.compareTo(rq.value);
    }
    if (this.services.ucum && isNormalSizeBigDecimal(lq.value) && isNormalSizeBigDecimal(rq.value)) {
      const dl = this.qtyToCanonicalPair(lq);
      const dr = this.qtyToCanonicalPair(rq);
      if (dl != null && dr != null && dl.getCode() === dr.getCode()) {
        return dl.getValue().comparesTo(dr.getValue());
      }
    }
    return null;
  }
};

/** As Java's isPrimitive() || hasPrimitiveValue(): a logical model type with a value counts */
function hasPrimitiveValue(item) {
  return item.isPrimitive() || (!item.isSystem() && item.hasValue());
}

/** A single primitive with no value (only extensions): it has no value in FHIRPath */
function hasNoPrimitiveValue(list) {
  return list.length === 1 && list[0].isPrimitive() && list[0].primitiveValue() == null;
}

/** The children by property name (Java's MergedList of Property), leaving out ones with no values */
function childValuesForEquivalence(item) {
  const res = new Map();
  for (const c of item.getChildren()) {
    const name = c.isResource() ? c.name : c.property.getName();
    if (!res.has(name)) {
      res.set(name, []);
    }
    res.get(name).push(c);
  }
  return res;
}

/** Date-times compared (-1, 0, 1), or null when one stops at a precision the other goes past */
function compareDateTimeElements(l, r) {
  let left = asDateTime(l);
  let right = asDateTime(r);
  if (left.getPrecision() > TemporalPrecision.DAY) {
    left = utcCopy(left);
  }
  if (right.getPrecision() > TemporalPrecision.DAY) {
    right = utcCopy(right);
  }
  return DateTimeType.compareTimes(left, right, null);
}

function compareTimeElements(l, r) {
  const left = asTime(l);
  const right = asTime(r);
  if (left.getHour() !== right.getHour()) {
    return left.getHour() < right.getHour() ? -1 : 1;
  }
  if (left.getMinute() < right.getMinute()) {
    return -1;
  } else if (left.getMinute() > right.getMinute()) {
    return 1;
  } else if (left.getPrecision() === TemporalPrecision.MINUTE && right.getPrecision() === TemporalPrecision.MINUTE) {
    return 0;
  } else if (left.getPrecision() === TemporalPrecision.MINUTE || right.getPrecision() === TemporalPrecision.MINUTE) {
    return null;
  }
  return left.getSecond() < right.getSecond() ? -1 : left.getSecond() > right.getSecond() ? 1 : 0;
}

function install(FHIRPathEngine) {
  Object.assign(FHIRPathEngine.prototype, methods);
}

module.exports = {
  install, makeQuantity, decEqual, equivalentNumber, equivalentString, isDecimal, compareDeep, calendarUnit,
  isNormalSizeDecimal, isNormalSizeBigDecimal, MAX_DECIMAL_SIZE, UCUM
};
