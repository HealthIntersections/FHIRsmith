//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath operators other than the boolean ones (which are in fhirpath-execute.js): a port of
 * the Java FHIRPathEngine's op* methods and what they use (the R6 engine,
 * org.hl7.fhir.services.fhirpath.FHIRPathEngine, core commit 51c48e6c9c), as methods on the
 * engine's class. So far: arithmetic (+, -, *, /, div, mod, &), is and as, the collection operators (|, in, contains), equality (=, !=),
 * equivalence (~, !~) and comparison (<, >, <=, >=).
 *
 * Each operator is op<Name>(left, right, expr, context), as fhirpath-execute.js's operate calls it.
 *
 * @module library/fhir/fhirpath/fhirpath-operators
 */

const { BigDecimal, RoundingMode } = require('../../utils/big-decimal');
const { DateType, DateTimeType, TimeType, TemporalPrecision } = require('./date-time');
const dateArithmetic = require('./date-arithmetic');
const { Element } = require('../element-model');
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

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.substring(1) : s);

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;
const inIntRange = (v) => v >= INT_MIN && v <= INT_MAX;

const QUANTITY_TYPES = ['Quantity', 'Age', 'Duration', 'Distance', 'Count', 'SimpleQuantity', 'MoneyQuantity'];

const isQuantityValue = (b) => b.type === 'System.Quantity' || hasType(b, ...QUANTITY_TYPES);

/**
 * + or - with a Quantity on one side, and a Quantity or a plain number on the other. A number is a
 * Quantity with a unit of '1' (which is how a sign works on a Quantity too: -x is 0 - x)
 */
const isQuantityArithmetic = (l, r) => (isQuantityValue(l) || isQuantityValue(r))
  && (isQuantityValue(l) || hasType(l, 'integer', 'decimal')) && (isQuantityValue(r) || hasType(r, 'integer', 'decimal'));

/** a unit of '1', or none at all: in + and -, that many of the other side's unit */
const isPlastic = (q) => (!hasCode(q) && !hasUnit(q)) || (q.code === '1' && (!hasSystem(q) || q.system === UCUM));

/** The unit of a System.Quantity: the UCUM code ('mg', and 'd' for days), or the unit it has */
const systemUnit = (q) => (hasCode(q) && (!hasSystem(q) || q.system === UCUM) ? q.code : q.unit);

/** a new System.Quantity value: the value, in the unit of the template */
const systemQuantity = (value, unitOf) => ({ value, unit: systemUnit(unitOf), system: unitOf.system, code: unitOf.code });

const toQuantityElement = (q) => (q == null ? null : Element.system('Quantity', q));

/**
 * The calendar duration keyword the Quantity was written with, plural (3 days, 1 year: 'days',
 * 'years'), or null. When there's a code, the code decides (as Java's calendarKeyword)
 */
function calendarKeyword(q) {
  if (!hasUnit(q) || !['year', 'years', 'month', 'months', 'week', 'weeks', 'day', 'days', 'hour', 'hours', 'minute', 'minutes',
    'second', 'seconds', 'millisecond', 'milliseconds'].includes(q.unit)) {
    return null;
  }
  const keyword = q.unit.endsWith('s') ? q.unit : q.unit + 's';
  if (hasCode(q)) {
    if (hasSystem(q) && q.system !== UCUM) {
      return null;
    }
    const ucum = { weeks: 'wk', days: 'd', hours: 'h', minutes: 'min', seconds: 's', milliseconds: 'ms' }[keyword] || null;
    if (q.code !== ucum) {
      return null;
    }
  }
  return keyword;
}

/** "year" or "month" for a calendar year or month (which isn't a UCUM unit), or null */
function calendarYearOrMonth(q) {
  if (hasCode(q) || !hasUnit(q)) {
    return null;
  }
  if (['year', 'years'].includes(q.unit)) {
    return 'year';
  }
  return ['month', 'months'].includes(q.unit) ? 'month' : null;
}

/** a converted value without the trailing zeros the conversion adds (1 'wk' is 7 'd', not 7.0 'd') */
function tidyConversion(value) {
  const t = value.stripTrailingZeros();
  return t.scale() < 0 ? t.setScale(0) : t;
}

/** A UCUM pair as a System Quantity (Java's pairToQty) */
function pairToQty(p) {
  const code = noString(p.getCode()) ? '1' : p.getCode();
  return { value: BigDecimal.parse(p.getValue().toString()), unit: code, system: UCUM, code };
}

/** Java's Integer.parseInt: an int, or an error */
function parseInt32(s) {
  if (s == null || !/^[+-]?\d+$/.test(s) || !inIntRange(Number(s))) {
    throw new Error(`For input string: "${s}"`);
  }
  return Number(s);
}

/** As Java's Base.equals(String, String) */
const sameString = (l, r) => (l == null ? r == null : l === r);

/** As Java's Utilities.noString */
const noString = (s) => s == null || s === '';

/**
 * As Java's Utilities.isDecimal(value, allowExponent): digits with an optional sign, point and
 * exponent, and no leading zeros (Java's limits on how long it can be only change the status it
 * reports, not whether it's a decimal)
 */
function isDecimal(value, allowExponent = true) {
  if (value == null || value.trim() === '') {
    return false;
  }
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
 * The text with no white space at either end, and each run of white space inside it as one space
 * (FHIRPath string equivalence: "normalizing whitespace"; Java's Utilities.normaliseWhitespace)
 */
function normaliseWhitespace(s) {
  let b = '';
  let pending = false;
  for (const ch of s) {
    if (isJavaWhitespace(ch)) {
      pending = b.length > 0;
    } else {
      if (pending) {
        b += ' ';
        pending = false;
      }
      b += ch;
    }
  }
  return b;
}

/** As Java's Character.isWhitespace: the Unicode space separators other than the no-break ones, and the control characters that are white space */
function isJavaWhitespace(ch) {
  const c = ch.codePointAt(0);
  if ((c >= 0x09 && c <= 0x0D) || (c >= 0x1C && c <= 0x1F)) {
    return true;
  }
  if (c === 0x00A0 || c === 0x2007 || c === 0x202F) {
    return false;
  }
  return c === 0x20 || c === 0x1680 || (c >= 0x2000 && c <= 0x200A) || c === 0x2028 || c === 0x2029 || c === 0x205F || c === 0x3000;
}

/** As Java's Utilities.equivalent: the same, ignoring case and normalising white space (both empty is the same) */
function equivalentString(l, r) {
  if (noString(l) && noString(r)) {
    return true;
  }
  if (noString(l) || noString(r)) {
    return false;
  }
  return normaliseWhitespace(l).toLowerCase() === normaliseWhitespace(r).toLowerCase();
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

/**
 * The number written canonically (no exponent, no trailing zeros, no negative zero), or null if it
 * isn't a number of a normal size (Java's canonicalNumber)
 */
function canonicalNumber(v) {
  if (!isNormalSizeDecimal(v)) {
    return null;
  }
  try {
    const d = BigDecimal.parse(v);
    return d.signum() === 0 ? '0' : d.stripTrailingZeros().toPlainString();
  } catch (e) {
    return null;
  }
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

const CALENDAR_KEYWORDS = ['year', 'years', 'month', 'months', 'week', 'weeks', 'day', 'days', 'hour', 'hours', 'minute', 'minutes',
  'second', 'seconds', 'millisecond', 'milliseconds'];

/**
 * Whether the value converts to a FHIRPath Quantity: a number does, and a Quantity (FHIR or System)
 * does if its unit is a UCUM code, or it has no code and its unit is a calendar duration keyword. A
 * FHIR Quantity with a unit that is only text, with no unit at all, or with a code from another
 * system, does not. One with no unit and no code counts as '1'
 */
function isFHIRPathQuantity(b) {
  if (!isQuantityValue(b)) {
    return true;
  }
  const q = makeQuantity(b);
  if (q == null) {
    return false;
  }
  if (hasCode(q)) {
    return !hasSystem(q) || q.system === UCUM;
  }
  if (!hasUnit(q)) {
    return true; // no unit and no code: it counts as '1' (see isPlastic)
  }
  return hasUnit(q) && CALENDAR_KEYWORDS.includes(q.unit);
}

/**
 * The types that a primitive value can be equal to values of: its own, and those that convert
 * implicitly to it or that it converts implicitly to (https://hl7.org/fhirpath/#conversion): the
 * numbers (Integer converts to Decimal), the dates (Date converts to DateTime), Time, Boolean, and
 * String - all the FHIR types that are strings in FHIRPath, and anything else that has a value
 */
function equalityFamily(b) {
  if (hasType(b, 'boolean')) {
    return 'boolean';
  } else if (hasType(b, 'integer', 'positiveInt', 'unsignedInt', 'integer64', 'decimal')) {
    return 'number';
  } else if (hasType(b, 'date', 'dateTime', 'instant')) {
    return 'date';
  } else if (hasType(b, 'time')) {
    return 'time';
  }
  return 'string';
}

/**
 * The value as a Quantity, for = and ~ with the other value: a Quantity is one, and when the other
 * value is a Quantity, a number converts implicitly to a Quantity with the unit '1' (so 1 = 1 '1',
 * and 1 is not 1 'mg')
 */
function quantityForEquality(value, other) {
  const q = makeQuantity(value);
  if (q != null) {
    return q;
  }
  if (makeQuantity(other) != null && value.isPrimitive() && hasType(value, 'integer', 'positiveInt', 'unsignedInt', 'integer64', 'decimal')
    && value.primitiveValue() != null && isNormalSizeDecimal(value.primitiveValue())) {
    try {
      return { value: BigDecimal.parse(value.primitiveValue()), unit: '1', system: UCUM, code: '1' };
    } catch (e) {
      return null;
    }
  }
  return null;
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

/** As Java's elementmodel Element.equalsDeep (and Quantity's, for System quantities) */
function equalsDeep(l, r) {
  if (r == null) {
    return false;
  }
  if (l.type === 'System.Quantity' || r.type === 'System.Quantity') {
    const lq = makeQuantity(l);
    const rq = makeQuantity(r);
    return lq != null && rq != null && sameString(lq.unit, rq.unit) && sameString(lq.system, rq.system) && sameString(lq.code, rq.code)
      && (lq.value == null ? rq.value == null : rq.value != null && lq.value.equals(rq.value));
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

  // ---- arithmetic -----------------------------------------------------------------------------

  /** The size checks of + and -: one item each side, of types that can go together */
  checkAddOperands(context, left, right, expr, op, leftOk) {
    if (left.length > 1) {
      throw this.makeExceptionPlural(context.frame, left.length, expr, 'FHIRPATH_LEFT_VALUE', op, this.convertToString(left));
    }
    if (!left[0].isPrimitive() && !leftOk(left[0])) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_LEFT_VALUE_WRONG_TYPE', op, left[0].fhirType());
    }
    if (right.length > 1) {
      throw this.makeExceptionPlural(context.frame, right.length, expr, 'FHIRPATH_RIGHT_VALUE', op);
    }
    const l = left[0];
    if (!right[0].isPrimitive() && !((l.isPrimitive() && hasType(l, 'date', 'dateTime', 'instant', 'time', 'integer', 'decimal')
      || hasType(l, 'Quantity')) && hasType(right[0], 'Quantity'))) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_RIGHT_VALUE_WRONG_TYPE', op, right[0].fhirType());
    }
  },

  opPlus(context, left, right, expr) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    this.checkAddOperands(context, left, right, expr, '+', isQuantityValue);
    const l = left[0];
    const r = right[0];
    if (isQuantityArithmetic(l, r) && (!isFHIRPathQuantity(l) || !isFHIRPathQuantity(r))) {
      // a Quantity whose unit is not a UCUM unit (or a calendar duration) does not convert to a FHIRPath Quantity:
      // there is nothing to calculate with
      return [];
    }
    if (isQuantityArithmetic(l, r)) {
      const lq = this.asArithmeticQuantity(l);
      const rq = this.asArithmeticQuantity(r);
      return lq != null && rq != null ? listOf(toQuantityElement(this.addQuantities(lq, rq, false))) : [];
    } else if (hasType(l, ...FHIR_TYPES_STRING) && hasType(r, ...FHIR_TYPES_STRING)) {
      this.checkLength(context, expr, l.primitiveValue().length + r.primitiveValue().length);
      return [Element.system('String', l.primitiveValue() + r.primitiveValue())];
    }
    return this.addOther(context, l, r, expr, '+', false);
  },

  opMinus(context, left, right, expr) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    this.checkAddOperands(context, left, right, expr, '-', (b) => hasType(b, 'Quantity'));
    const l = left[0];
    const r = right[0];
    if (isQuantityArithmetic(l, r) && (!isFHIRPathQuantity(l) || !isFHIRPathQuantity(r))) {
      // a Quantity whose unit is not a UCUM unit (or a calendar duration) does not convert to a FHIRPath Quantity:
      // there is nothing to calculate with
      return [];
    }
    if (isQuantityArithmetic(l, r)) {
      const lq = this.asArithmeticQuantity(l);
      const rq = this.asArithmeticQuantity(r);
      return lq != null && rq != null ? listOf(toQuantityElement(this.addQuantities(lq, rq, true))) : [];
    }
    return this.addOther(context, l, r, expr, '-', true);
  },

  /** The rest of + and -: numbers, and dates and times moved by a quantity */
  addOther(context, l, r, expr, op, subtract) {
    if (hasType(l, 'integer') && hasType(r, 'integer')) {
      const a = parseInt32(l.primitiveValue());
      const b = parseInt32(r.primitiveValue());
      const v = subtract ? a - b : a + b;
      // (if it overflowed - FHIRPath integers are 32 bit - the result is empty)
      return inIntRange(v) ? [Element.system('Integer', v)] : [];
    } else if (hasType(l, 'decimal', 'integer') && hasType(r, 'decimal', 'integer')) {
      if (!isNormalSizeDecimal(l.primitiveValue()) || !isNormalSizeDecimal(r.primitiveValue())) {
        return [];
      }
      const a = BigDecimal.parse(l.primitiveValue());
      const b = BigDecimal.parse(r.primitiveValue());
      return [Element.system('Decimal', subtract ? a.subtract(b) : a.add(b))];
    } else if (hasType(l, 'date') && hasType(r, 'Quantity')) {
      const dl = l.isSystem() && l.value instanceof DateType ? l.value : new DateType(l.primitiveValue());
      return this.moveDate(context, dl, makeQuantity(r), subtract, expr, 'Date');
    } else if (hasType(l, 'dateTime', 'instant') && hasType(r, 'Quantity')) {
      return this.moveDate(context, asDateTime(l), makeQuantity(r), subtract, expr, 'DateTime');
    } else if (hasType(l, 'time') && hasType(r, 'Quantity')) {
      const rq = makeQuantity(r);
      if (!isNormalSizeBigDecimal(rq.value)) {
        return [];
      }
      const t = this.timeAdd(context, asTime(l), rq, subtract, expr);
      return t == null ? [] : [Element.system('Time', t)];
    }
    throw this.makeException(context.frame, expr, 'FHIRPATH_OP_INCOMPATIBLE', op, l.fhirType(), r.fhirType());
  },

  moveDate(context, d, q, negate, expr, type) {
    if (!isNormalSizeBigDecimal(q.value)) {
      return [];
    }
    const res = this.dateAdd(context, d, q, negate, expr);
    return res == null ? [] : [Element.system(type, res)];
  },

  /** a Quantity, or a number as a Quantity with a unit of '1' (null for a number too big to work with) */
  asArithmeticQuantity(b) {
    if (isQuantityValue(b)) {
      return makeQuantity(b);
    }
    if (!isNormalSizeDecimal(b.primitiveValue())) {
      return null;
    }
    return { value: BigDecimal.parse(b.primitiveValue()), unit: null, system: UCUM, code: '1' };
  },

  /** a UCUM unit with no dimension: '%', '10*3', an annotation ('{tablets}') */
  hasNoDimension(q) {
    if (!this.services.ucum || !hasCode(q) || q.system !== UCUM) {
      return false;
    }
    try {
      const units = this.services.ucum.getCanonicalUnits(q.code);
      return noString(units) || units === '1';
    } catch (e) {
      return false;
    }
  },

  /**
   * left + right, or left - right (subtract). FHIRPath 6.6: the dimensions have to be the same, not
   * the units, and the result is in the more granular unit of the two (3 'm' + 3 'cm' is 303 'cm').
   * Calendar years and months only go with each other. Null (empty) for quantities that can't be added
   */
  addQuantities(left, right, subtract) {
    if (!hasValue(left) || !hasValue(right) || !isNormalSizeBigDecimal(left.value) || !isNormalSizeBigDecimal(right.value)) {
      return null;
    }
    const rv = subtract ? right.value.negate() : right.value;
    if (isPlastic(left)) {
      left = { value: left.value, unit: null, system: UCUM, code: '1' };
    }
    if (isPlastic(right)) {
      right = { value: right.value, unit: null, system: UCUM, code: '1' };
    }
    if (isPlastic(left) !== isPlastic(right) && !this.hasNoDimension(isPlastic(left) ? right : left)) {
      return systemQuantity(left.value.add(rv), isPlastic(left) ? right : left);
    }
    if (sameUnit(left, right)) {
      // both written with the same calendar keyword (4 days + 1 day): the result keeps it
      const lk = calendarKeyword(left);
      const res = systemQuantity(left.value.add(rv), left);
      if (lk != null && lk === calendarKeyword(right)) {
        res.unit = lk;
      }
      return res;
    }
    const lc = calendarYearOrMonth(left);
    const rc = calendarYearOrMonth(right);
    if (lc != null || rc != null) {
      if (lc == null || rc == null) {
        return null;
      }
      // one is years, the other months: in months
      const twelve = BigDecimal.valueOfLong(12);
      return lc === 'month' ? systemQuantity(left.value.add(rv.multiply(twelve)), left) : systemQuantity(left.value.multiply(twelve).add(rv), right);
    }
    const ucum = this.services.ucum;
    if (!ucum || !hasCode(left) || !hasCode(right) || left.system !== UCUM || right.system !== UCUM) {
      return null;
    }
    try {
      const lu = ucum.getCanonicalForm(new Pair(new Decimal('1'), left.code));
      const ru = ucum.getCanonicalForm(new Pair(new Decimal('1'), right.code));
      if (lu == null || ru == null || lu.getCode() !== ru.getCode()) {
        return null; // different dimensions
      }
      const c = lu.getValue().comparesTo(ru.getValue());
      if (c === 0) {
        return systemQuantity(left.value.add(rv), isPlastic(left) ? right : left);
      }
      // the more granular unit is the one with the smaller canonical value (1 cm is less than 1 m)
      if (c < 0) {
        const r = tidyConversion(BigDecimal.parse(ucum.convert(new Decimal(rv.toPlainString()), right.code, left.code).asDecimal()));
        return systemQuantity(left.value.add(r), left);
      }
      const l = tidyConversion(BigDecimal.parse(ucum.convert(new Decimal(left.value.toPlainString()), left.code, right.code).asDecimal()));
      return systemQuantity(l.add(rv), right);
    } catch (e) {
      return null; // a unit that isn't valid
    }
  },

  /**
   * a date or date-time moved by a duration (null: empty). Worked out on the text of the value
   * (date-arithmetic.js), so that the result has the time zone offset and the precision of the value,
   * and never the time zone of this system
   */
  dateAdd(context, d, q, negate, holder) {
    const value = d.getValueAsString();
    if (value == null || q == null || q.value == null) {
      return null;
    }
    const date = d instanceof DateType;
    const res = this.dateArithmetic(context, date ? dateArithmetic.Kind.DATE : dateArithmetic.Kind.DATETIME, value, q, negate, holder);
    if (res == null) {
      return null; // no result
    }
    if (res.includes('T')) {
      const dt = this.processDateConstant(context, res, holder);
      return dt == null ? null : dt.value;
    }
    return date ? new DateType(res) : new DateTimeType(res);
  },

  /** a time moved by a duration (null: empty) */
  timeAdd(context, d, q, negate, holder) {
    let value = d.getValue();
    if (value == null || q == null || q.value == null) {
      return null;
    }
    if (d.getPrecision() === TemporalPrecision.MINUTE && value.length > 5) {
      value = value.substring(0, 5); // a time to the minute is kept with seconds of 00
    }
    const res = this.dateArithmetic(context, dateArithmetic.Kind.TIME, value, q, negate, holder);
    const t = res == null ? null : this.processDateConstant(context, 'T' + res, holder);
    return t == null ? null : t.value;
  },

  /** the value plus (or minus) the quantity, as date-arithmetic.js has it; null for no result */
  dateArithmetic(context, kind, value, q, negate, holder) {
    const unit = hasCode(q) ? q.code : q.unit;
    try {
      return dateArithmetic.add(kind, value, q.value, unit, negate);
    } catch (e) {
      if (!(e instanceof dateArithmetic.DateArithmeticError)) {
        throw e;
      }
      if (e.reason === 'definite') {
        throw this.makeException(context.frame, holder, 'FHIRPATH_ARITHMETIC_QTY', unit);
      } else if (e.reason === 'not-allowed') {
        const type = kind === dateArithmetic.Kind.DATE ? 'Date' : kind === dateArithmetic.Kind.TIME ? 'Time' : 'DateTime';
        throw this.makeException(context.frame, holder, 'FHIRPATH_ARITHMETIC_UNIT_TYPE', unit, type);
      }
      throw this.makeException(context.frame, holder, 'FHIRPATH_ARITHMETIC_UNIT', unit);
    }
  },

  /** The size checks of *, /, div and mod */
  checkMultiplyOperands(context, left, right, expr, op, quantities) {
    if (left.length > 1) {
      throw this.makeExceptionPlural(context.frame, left.length, expr, 'FHIRPATH_LEFT_VALUE', op, this.convertToString(left));
    }
    if (!left[0].isPrimitive() && !(quantities && makeQuantity(left[0]) != null)) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_LEFT_VALUE_WRONG_TYPE', op, left[0].fhirType());
    }
    if (right.length > 1) {
      throw this.makeExceptionPlural(context.frame, right.length, expr, 'FHIRPATH_RIGHT_VALUE', op);
    }
    if (!right[0].isPrimitive() && !(quantities && makeQuantity(right[0]) != null)) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_RIGHT_VALUE_WRONG_TYPE', op, right[0].fhirType());
    }
  },

  opTimes(context, left, right, expr) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    this.checkMultiplyOperands(context, left, right, expr, '*', true);
    const l = left[0];
    const r = right[0];
    if (isQuantityArithmetic(l, r) && (!isFHIRPathQuantity(l) || !isFHIRPathQuantity(r))) {
      // a Quantity whose unit is not a UCUM unit (or a calendar duration) does not convert to a FHIRPath Quantity:
      // there is nothing to calculate with
      return [];
    }
    if (hasType(l, 'integer') && hasType(r, 'integer')) {
      const v = parseInt32(l.primitiveValue()) * parseInt32(r.primitiveValue());
      return inIntRange(v) ? [Element.system('Integer', v)] : [];
    } else if (hasType(l, 'decimal', 'integer') && hasType(r, 'decimal', 'integer')) {
      if (!isNormalSizeDecimal(l.primitiveValue()) || !isNormalSizeDecimal(r.primitiveValue())) {
        return [];
      }
      return [Element.system('Decimal', BigDecimal.parse(l.primitiveValue()).multiply(BigDecimal.parse(r.primitiveValue())))];
    }
    const lq = isQuantityArithmetic(l, r) ? this.asArithmeticQuantity(l) : null;
    const rq = isQuantityArithmetic(l, r) ? this.asArithmeticQuantity(r) : null;
    if (lq != null && rq != null && this.services.ucum) {
      if (!isNormalSizeBigDecimal(lq.value) || !isNormalSizeBigDecimal(rq.value)) {
        return [];
      }
      if (isPlastic(lq) || isPlastic(rq)) {
        // n * q: scaled, in q's unit
        const lp = isPlastic(lq);
        return listOf(toQuantityElement(this.scaleQuantity(lp ? rq : lq, (lp ? lq : rq).value, false)));
      }
      const pl = this.qtyToPair(lq);
      const pr = this.qtyToPair(rq);
      if (pl == null || pr == null) {
        // a quantity whose unit is not a UCUM unit does not convert to a FHIRPath quantity: no result
        return [];
      }
      try {
        return [toQuantityElement(pairToQty(this.services.ucum.multiply(pl, pr)))];
      } catch (e) {
        throw this.makeException(context.frame, expr, 'FHIRPATH_OP_INCOMPATIBLE', '*', l.fhirType(), r.fhirType());
      }
    }
    throw this.makeException(context.frame, expr, 'FHIRPATH_OP_INCOMPATIBLE', '*', l.fhirType(), r.fhirType());
  },

  opDivideBy(context, left, right, expr) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    this.checkMultiplyOperands(context, left, right, expr, '/', true);
    const l = left[0];
    const r = right[0];
    if (isQuantityArithmetic(l, r) && (!isFHIRPathQuantity(l) || !isFHIRPathQuantity(r))) {
      // a Quantity whose unit is not a UCUM unit (or a calendar duration) does not convert to a FHIRPath Quantity:
      // there is nothing to calculate with
      return [];
    }
    if (hasType(l, ...NUMBER_TYPES) && hasType(r, ...NUMBER_TYPES)) {
      if (!isNormalSizeDecimal(l.primitiveValue()) || !isNormalSizeDecimal(r.primitiveValue())) {
        return [];
      }
      try {
        const d1 = new Decimal(l.primitiveValue());
        const d2 = new Decimal(r.primitiveValue());
        return d2.isZero() ? [] : [Element.system('Decimal', BigDecimal.parse(d1.divide(d2).asDecimal()))];
      } catch (e) {
        return [];
      }
    }
    const lq = isQuantityArithmetic(l, r) ? this.asArithmeticQuantity(l) : null;
    const rq = isQuantityArithmetic(l, r) ? this.asArithmeticQuantity(r) : null;
    if (lq != null && rq != null && this.services.ucum) {
      if (!isNormalSizeBigDecimal(lq.value) || !isNormalSizeBigDecimal(rq.value)) {
        return [];
      }
      if (isPlastic(rq)) {
        // q / n: scaled, in q's unit
        return listOf(toQuantityElement(this.scaleQuantity(lq, rq.value, true)));
      }
      const pl = this.qtyToPair(lq);
      const pr = this.qtyToPair(rq);
      if (pl == null || pr == null) {
        // a quantity whose unit is not a UCUM unit does not convert to a FHIRPath quantity: no result
        return [];
      }
      try {
        return [toQuantityElement(pairToQty(this.services.ucum.divideBy(pl, pr)))];
      } catch (e) {
        return [];
      }
    }
    throw this.makeException(context.frame, expr, 'FHIRPATH_OP_INCOMPATIBLE', '/', l.fhirType(), r.fhirType());
  },

  opDiv(context, left, right, expr) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    this.checkMultiplyOperands(context, left, right, expr, 'div', false);
    const l = left[0];
    const r = right[0];
    if (isQuantityArithmetic(l, r) && (!isFHIRPathQuantity(l) || !isFHIRPathQuantity(r))) {
      // a Quantity whose unit is not a UCUM unit (or a calendar duration) does not convert to a FHIRPath Quantity:
      // there is nothing to calculate with
      return [];
    }
    if (hasType(l, 'integer') && hasType(r, 'integer')) {
      const divisor = parseInt32(r.primitiveValue());
      const dividend = parseInt32(l.primitiveValue());
      // -2147483648 div -1 is the one quotient that doesn't fit
      return divisor !== 0 && !(dividend === INT_MIN && divisor === -1) ? [Element.system('Integer', Math.trunc(dividend / divisor))] : [];
    } else if (hasType(l, 'decimal', 'integer') && hasType(r, 'decimal', 'integer')) {
      if (!isNormalSizeDecimal(l.primitiveValue()) || !isNormalSizeDecimal(r.primitiveValue())) {
        return [];
      }
      try {
        const d1 = BigDecimal.parse(l.primitiveValue());
        const d2 = BigDecimal.parse(r.primitiveValue());
        // truncated division: the quotient is truncated toward zero (5.5 div 0.7 is 7)
        return d2.signum() === 0 ? [] : [Element.system('Integer', d1.divideToIntegralValue(d2).intValueExact())];
      } catch (e) {
        return []; // not a number, or a quotient too big for an Integer
      }
    }
    throw this.makeException(context.frame, expr, 'FHIRPATH_OP_INCOMPATIBLE', 'div', l.fhirType(), r.fhirType());
  },

  opMod(context, left, right, expr) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    this.checkMultiplyOperands(context, left, right, expr, 'mod', false);
    const l = left[0];
    const r = right[0];
    if (isQuantityArithmetic(l, r) && (!isFHIRPathQuantity(l) || !isFHIRPathQuantity(r))) {
      // a Quantity whose unit is not a UCUM unit (or a calendar duration) does not convert to a FHIRPath Quantity:
      // there is nothing to calculate with
      return [];
    }
    if (hasType(l, 'integer') && hasType(r, 'integer')) {
      const modulus = parseInt32(r.primitiveValue());
      return modulus === 0 ? [] : [Element.system('Integer', parseInt32(l.primitiveValue()) % modulus || 0)];
    } else if (hasType(l, 'decimal', 'integer') && hasType(r, 'decimal', 'integer')) {
      if (!isNormalSizeDecimal(l.primitiveValue()) || !isNormalSizeDecimal(r.primitiveValue())) {
        return [];
      }
      try {
        const d1 = BigDecimal.parse(l.primitiveValue());
        const d2 = BigDecimal.parse(r.primitiveValue());
        // the remainder of truncated division, so it has the sign of the dividend
        return d2.signum() === 0 ? [] : [Element.system('Decimal', d1.remainder(d2))];
      } catch (e) {
        return [];
      }
    }
    throw this.makeException(context.frame, expr, 'FHIRPATH_OP_INCOMPATIBLE', 'mod', l.fhirType(), r.fhirType());
  },

  opConcatenate(context, left, right, expr) {
    if (left.length > 1) {
      throw this.makeExceptionPlural(context.frame, left.length, expr, 'FHIRPATH_LEFT_VALUE', '&', this.convertToString(left));
    }
    if (left.length > 0 && !hasType(left[0], ...FHIR_TYPES_STRING)) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_LEFT_VALUE_WRONG_TYPE', '&', left[0].fhirType());
    }
    if (right.length > 1) {
      throw this.makeExceptionPlural(context.frame, right.length, expr, 'FHIRPATH_RIGHT_VALUE', '&');
    }
    if (right.length > 0 && !hasType(right[0], ...FHIR_TYPES_STRING)) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_RIGHT_VALUE_WRONG_TYPE', '&', right[0].fhirType());
    }
    const l = left.length === 0 ? '' : left[0].primitiveValue() || '';
    const r = right.length === 0 ? '' : right[0].primitiveValue() || '';
    this.checkLength(context, expr, l.length + r.length);
    return [Element.system('String', l + r)];
  },

  /** q * n or q / n: the value scaled, in q's own unit (2 * 3 'mg' is 6 'mg'). Null for a divisor of 0 */
  scaleQuantity(q, by, divide) {
    try {
      const v = new Decimal(q.value.toPlainString());
      const b = new Decimal(by.toPlainString());
      if (divide && b.isZero()) {
        return null;
      }
      const res = systemQuantity(BigDecimal.parse((divide ? v.divide(b) : v.multiply(b)).asDecimal()), q);
      const k = calendarKeyword(q);
      if (k != null) {
        res.unit = k; // in its own unit: 2 * 3 days is 6 days
      }
      return res;
    } catch (e) {
      return null;
    }
  },

  /** A UCUM quantity as a UCUM pair (null if it isn't UCUM) */
  qtyToPair(q) {
    if (q.system !== UCUM) {
      return null;
    }
    return new Pair(new Decimal(q.value.toPlainString()), q.code);
  },

  // ---- types ----------------------------------------------------------------------------------

  opIs(context, left, right) {
    if (left.length === 0 || right.length === 0) {
      return [];
    }
    if (left.length !== 1 || right.length !== 1) {
      return this.makeBoolean(false);
    }
    const rtn = this.resolveTypeName(context.frame, this.convertToString(right));
    const b = left[0];
    let is;
    if (rtn == null) {
      is = false;
    } else if (rtn.startsWith('System.')) {
      is = b.isSystem() && capitalize(b.fhirType()) === rtn.substring(7);
    } else {
      is = !b.isSystem() && this.isOfResolvedType(b, rtn, true);
    }
    return this.makeBoolean(is);
  },

  opAs(context, left, right, expr) {
    if (right.length !== 1) {
      return [];
    }
    const tn = this.convertToString(right);
    const rtn = this.resolveTypeName(context.frame, tn);
    if (rtn == null) {
      throw this.makeException(context.frame, null, 'FHIRPATH_INVALID_TYPE', tn);
    }
    if (!context.frame.settings.doNotEnforceAsSingletonRule && left.length > 1) {
      throw this.makeException(context.frame, null, 'FHIRPATH_AS_COLLECTION', left.length, String(expr));
    }
    return left.filter(b => this.isOfResolvedType(b, rtn, false));
  },

  /**
   * Whether an item is of a type resolveTypeName gave: a System type is a System value of that type;
   * a FHIR type is content of that type, or of a type derived from it (not going through primitive
   * types, unless throughPrimitives, as is does)
   */
  isOfResolvedType(b, rtn, throughPrimitives) {
    if (rtn.startsWith('System.')) {
      return b.isSystem() && b.fhirType().toLowerCase() === rtn.substring(7).toLowerCase();
    }
    let tnp;
    if (rtn.startsWith('FHIR.')) {
      tnp = rtn.substring(5);
    } else if (rtn.startsWith('CDA.')) {
      tnp = 'http://hl7.org/cda/stds/core/StructureDefinition/' + rtn.substring(4);
    } else {
      return false;
    }
    if (b.isSystem()) {
      return false; // a System value isn't of a FHIR type
    }
    return this.isTypeOrDerived(b.fhirType(), tnp, throughPrimitives);
  },

  /** Whether type is tnp, or derives from it (not going through primitive types unless throughPrimitives) */
  isTypeOrDerived(type, tnp, throughPrimitives) {
    if (type === tnp) {
      return true;
    }
    let sd = this.worker.fetchTypeDefinition(type);
    while (sd != null) {
      if (tnp === sd.type) {
        return true;
      }
      sd = (!throughPrimitives && sd.kind === 'primitive-type') || !sd.baseDefinition ? null : this.worker.findProfile(sd.baseDefinition);
    }
    return false;
  },

  // ---- collections ----------------------------------------------------------------------------

  opUnion(context, left, right, expr) {
    return this.union(context, expr, left, right);
  },

  /** The items of both, without duplicates (by FHIRPath equality): the first of a set of equal items */
  union(context, expr, left, right) {
    const all = left.concat(right);
    const keys = this.equalityKeys(all);
    if (keys != null) {
      const seen = new Set();
      const result = [];
      for (let i = 0; i < all.length; i++) {
        this.checkLimits(context, expr, result);
        if (!seen.has(keys[i])) {
          seen.add(keys[i]);
          result.push(all[i]);
        }
      }
      return result;
    }
    const result = [];
    for (const item of all) {
      this.checkLimits(context, expr, result, result.length);
      if (!result.some(t => this.doEquals(t, item) === true)) {
        result.push(item);
      }
    }
    return result;
  },

  opIn(context, left, right, expr) {
    if (left.length === 0) {
      return [];
    }
    if (right.length === 0) {
      return this.makeBoolean(false);
    }
    if (left.length > 1) {
      throw this.makeExceptionPlural(context.frame, left.length, expr, 'FHIRPATH_LEFT_VALUE', 'in', this.convertToString(left));
    }
    return this.makeBoolean(left.every(l => right.some(r => this.doEquals(l, r) === true)));
  },

  opContains(context, left, right, expr) {
    if (right.length === 0) {
      return [];
    }
    if (left.length === 0) {
      return this.makeBoolean(false);
    }
    for (const r of right) {
      this.checkLimits(context, expr, null, left.length);
      if (!left.some(l => this.doEquals(l, r) === true)) {
        return this.makeBoolean(false);
      }
    }
    return this.makeBoolean(true);
  },

  // ---- equality -------------------------------------------------------------------------------

  opEquals(context, left, right) {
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

  opNotEquals(context, left, right) {
    if (!context.frame.settings.legacyMode && (left.length === 0 || right.length === 0)) {
      return [];
    }
    if (left.length !== right.length) {
      return this.makeBoolean(true);
    }
    // A != B is (A = B).not(): the collections are not equal as soon as one pair of items is not equal
    let nil = false;
    for (let i = 0; i < left.length; i++) {
      const eq = this.doEquals(left[i], right[i]);
      if (eq == null) {
        nil = true;
      } else if (eq === false) {
        return this.makeBoolean(true);
      }
    }
    return nil ? [] : this.makeBoolean(false);
  },

  /** true, false or null (empty) */
  doEquals(left, right) {
    const lq = quantityForEquality(left, right);
    const rq = quantityForEquality(right, left);
    if (lq != null && rq != null) {
      return this.qtyEqual(lq, rq);
    } else if (hasPrimitiveValue(left) !== hasPrimitiveValue(right)) {
      // a primitive and a complex value are different types, so they are not equal
      return false;
    } else if (left.isPrimitive() && right.isPrimitive() && equalityFamily(left) !== equalityFamily(right)) {
      // values are only equal if they are of the same type, or one converts implicitly to the type of the other
      // (Integer to Decimal, Date to DateTime). A String converts to nothing implicitly: 1 = '1' is false
      return false;
    } else if (hasType(left, ...DATE_TYPES, 'time') && hasType(right, ...DATE_TYPES, 'time')
      && (left.primitiveValue() == null || right.primitiveValue() == null)) {
      // a date or time with no value (an extension in its place, say): nothing to compare, as for < and >
      return null;
    } else if (hasType(left, 'time') && hasType(right, 'time')) {
      // by hour, minute and second, as < and > compare them: 10:30:00 is 10:30:00.0. Different precisions
      // (10:30 and 10:30:00) can't be compared: empty
      const i = compareTimeElements(left, right);
      return i == null ? null : i === 0;
    } else if (hasType(left, ...DATE_TYPES) && hasType(right, ...DATE_TYPES)) {
      return asDateTime(left).equalsUsingFhirPathRules(asDateTime(right));
    } else if (hasType(left, 'decimal') || hasType(right, 'decimal')) {
      return decEqual(left.primitiveValue(), right.primitiveValue());
    } else if (left.isPrimitive() && right.isPrimitive()) {
      return sameString(left.primitiveValue(), right.primitiveValue());
    }
    return compareDeep(left, right, false);
  },

  /**
   * isDistinct() and distinct() compare every pair of items with doEquals(), which is slow for big
   * collections (Java's equalityKeys). When every item is a primitive with a value that isn't a date
   * or a quantity, doEquals() compares the primitive values as they are, or, if either is a decimal,
   * as numbers (decEqual()). Then two items are equal exactly when the keys returned here are equal
   * (and never empty): a decimal's key is its number written canonically (1e2, 100.0 and 100 are
   * all 100), and the collection has to go pair by pair if it has a decimal and any other item whose
   * text isn't already its canonical number (e.g. the string '1.0', which equals the decimal 1 but
   * not the string '1'), or a decimal too big to compare as a number.
   * (FHIRsmith uses it for union, intersect(), exclude(), subsetOf() and supersetOf() too: they
   * are pairwise doEquals() in Java)
   * @param {Element[]} focus
   * @returns {string[]|null} a key for each item, or null if the items have to be compared pair by pair
   */
  equalityKeys(focus) {
    const keys = new Array(focus.length);
    let hasDecimal = false;
    for (let i = 0; i < focus.length; i++) {
      const b = focus[i];
      // (a time is compared by its parts, like the dates: 10:30:00 equals 10:30:00.0)
      if (b == null || !b.isPrimitive() || makeQuantity(b) != null || hasType(b, ...DATE_TYPES, 'time')) {
        return null;
      }
      let v = b.primitiveValue();
      if (v == null) {
        return null;
      }
      if (hasType(b, 'decimal')) {
        hasDecimal = true;
        v = canonicalNumber(v);
        if (v == null) {
          return null;
        }
      }
      keys[i] = v;
    }
    if (hasDecimal) {
      for (let i = 0; i < focus.length; i++) {
        const v = keys[i];
        if (!hasType(focus[i], 'decimal')) {
          const n = canonicalNumber(v);
          if ((n != null && n !== v) || removeTrailingZeros(v) !== v) {
            return null;
          }
        }
      }
    }
    // values of types that don't convert to one another are not equal, whatever their text: 1 and '1' are two values
    for (let i = 0; i < focus.length; i++) {
      keys[i] = equalityFamily(focus[i]) + ':' + keys[i];
    }
    return keys;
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

  opEquivalent(context, left, right, expr) {
    return this.makeBoolean(this.allEquivalent(left, right, expr, context));
  },

  opNotEquivalent(context, left, right, expr) {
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
    const lq = quantityForEquality(left, right);
    const rq = quantityForEquality(right, left);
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
    if (hasType(left, 'time') && hasType(right, 'time')) {
      // times that differ in precision are not equivalent
      const i = left.primitiveValue() == null || right.primitiveValue() == null ? null : compareTimeElements(left, right);
      return i != null && i === 0;
    }
    if (hasType(left, ...DATE_TYPES, 'time') && hasType(right, ...DATE_TYPES, 'time')) {
      return asDateTime(left).equalsUsingFhirPathRules(asDateTime(right)) === true;
    }
    if (hasType(left, ...FHIR_TYPES_STRING) && hasType(right, ...FHIR_TYPES_STRING)) {
      return equivalentString(this.convertToString(left), this.convertToString(right));
    }
    if (left.isPrimitive() && right.isPrimitive()) {
      // (as for equality: values of types that don't convert to one another are not equivalent)
      return equalityFamily(left) === equalityFamily(right) && equivalentString(left.primitiveValue(), right.primitiveValue());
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

  opLessThan(context, left, right, expr) {
    return this.compareOp(context, left, right, expr, (c) => c < 0);
  },

  opGreater(context, left, right, expr) {
    return this.compareOp(context, left, right, expr, (c) => c > 0);
  },

  opLessOrEqual(context, left, right, expr) {
    return this.compareOp(context, left, right, expr, (c) => c <= 0);
  },

  opGreaterOrEqual(context, left, right, expr) {
    return this.compareOp(context, left, right, expr, (c) => c >= 0);
  },

  /** Java's opLessThan etc, which differ only in how they read the comparison */
  compareOp(context, left, right, expr, test) {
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
      throw this.makeException(context.frame, expr, 'FHIRPATH_CANT_COMPARE', l.fhirType(), r.fhirType());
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

const listOf = (item) => (item == null ? [] : [item]);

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
  install, capitalize, makeQuantity, decEqual, equivalentNumber, equivalentString, normaliseWhitespace, isDecimal, compareDeep, equalsDeep, calendarUnit,
  isNormalSizeDecimal, isNormalSizeBigDecimal, MAX_DECIMAL_SIZE, UCUM
};
