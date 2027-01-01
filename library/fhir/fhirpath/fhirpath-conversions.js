//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath conversion, maths, boundary and date functions: a port of the Java FHIRPathEngine's
 * (the R6 engine, org.hl7.fhir.services.fhirpath.FHIRPathEngine, core commit 51c48e6c9c), as methods
 * on the engine's class, with the parts of Java's Utilities they use (decimal boundaries, dates).
 *
 * Java's conversions test the class of the item (item instanceof StringType). Java's FHIRPath tests
 * run on the generated classes, where a resource's code is a CodeType, which is a StringType, so
 * here those tests are by type (javaInstanceOf), not by whether it's a System value.
 *
 * @module library/fhir/fhirpath/fhirpath-conversions
 */

const { Element } = require('../element-model');
const { BigDecimal, RoundingMode } = require('../../utils/big-decimal');
const { DateType, DateTimeType, TimeType, DateTimeUtil, TemporalPrecision } = require('./date-time');
const { FHIR_TYPES_STRING } = require('./fhirpath-execute');
const { makeQuantity, isNormalSizeDecimal, MAX_DECIMAL_SIZE, UCUM } = require('./fhirpath-operators');
const { isInteger, parseJavaInt } = require('./fhirpath-strings');

/** The FHIR types that are instances of each of Java's generated classes */
const JAVA_CLASSES = {
  StringType: ['string', 'code', 'markdown'],
  IntegerType: ['integer', 'positiveInt', 'unsignedInt'],
  DecimalType: ['decimal'],
  BooleanType: ['boolean'],
  DateTimeType: ['dateTime'],
  DateType: ['date'],
  TimeType: ['time']
};

/** As Java's item instanceof cls, for the generated classes */
const javaInstanceOf = (item, cls) => JAVA_CLASSES[cls].includes(item.fhirType());

const NUMBER_TYPES = ['integer', 'decimal', 'unsignedInt', 'positiveInt'];
const INTEGER_TYPES = ['integer', 'unsignedInt', 'positiveInt'];

/** The integer that the text is, or null if it isn't one that fits an Integer (Java's asInt) */
function asInt(s) {
  try {
    return s == null ? null : parseJavaInt(s);
  } catch (e) {
    return null;
  }
}

/** Whether the text is an integer as FHIRPath writes one: an optional sign, and digits (0-9 only) */
function isIntegerText(s) {
  return isNumberText(s, false);
}

/** Whether the text is a decimal as FHIRPath writes one: an optional sign, digits, and optionally . and digits. No exponent */
function isDecimalText(s) {
  return isNumberText(s, true);
}

function isNumberText(s, fraction) {
  if (s == null) {
    return false;
  }
  const digit = (i) => s.charAt(i) >= '0' && s.charAt(i) <= '9';
  let i = s.startsWith('+') || s.startsWith('-') ? 1 : 0;
  let digits = 0;
  while (i < s.length && digit(i)) {
    i++;
    digits++;
  }
  if (digits === 0) {
    return false;
  }
  if (fraction && i < s.length && s.charAt(i) === '.') {
    i++;
    digits = 0;
    while (i < s.length && digit(i)) {
      i++;
      digits++;
    }
    if (digits === 0) {
      return false;
    }
  }
  return i === s.length;
}

/** What toBoolean() makes of a string (the table in the specification), or null */
function stringToBoolean(s) {
  if (s == null) {
    return null;
  }
  const v = s.toLowerCase();
  if (['true', 't', 'yes', 'y', '1', '1.0'].includes(v)) {
    return true;
  } else if (['false', 'f', 'no', 'n', '0', '0.0'].includes(v)) {
    return false;
  }
  return null;
}

/**
 * The item as the System value of its type (Java's asSystemPrimitive, which makes one of the classes
 * that the conversion functions test for), so that a value in a resource is converted as a literal of
 * its type is: a uri is a String, an instant is a DateTime. Anything else - a value that isn't one of
 * its type, a decimal too big to work with - is returned as it is
 */
function asSystemPrimitive(item) {
  if (item == null || item.isSystem() || !item.isPrimitive() || item.primitiveValue() == null) {
    return item;
  }
  const v = item.primitiveValue();
  const t = item.fhirType();
  try {
    if (t === 'boolean') {
      return v === 'true' || v === 'false' ? Element.system('Boolean', v === 'true') : item;
    } else if (INTEGER_TYPES.includes(t)) {
      return Element.system('Integer', parseJavaInt(v));
    } else if (t === 'decimal') {
      return isNormalSizeDecimal(v) ? Element.system('Decimal', BigDecimal.parse(v), v) : item;
    } else if (t === 'date') {
      return Element.system('Date', new DateType(v));
    } else if (t === 'dateTime' || t === 'instant') {
      return Element.system('DateTime', new DateTimeType(v));
    } else if (t === 'time') {
      return Element.system('Time', new TimeType(v));
    } else if (FHIR_TYPES_STRING.includes(t)) {
      return Element.system('String', v);
    }
  } catch (e) {
    // not a value of its type: left as it is
  }
  return item;
}

/** The focus of a conversion function, with a single item as asSystemPrimitive() has it */
function asSystemPrimitives(focus) {
  if (focus.length !== 1) {
    return focus;
  }
  const item = asSystemPrimitive(focus[0]);
  return item === focus[0] ? focus : [item];
}

/** As RegexConstants.DATE_TIME_REGEX (a whole string) */
const DATE_TIME_REGEX = new RegExp('^([0-9]([0-9]([0-9][1-9]|[1-9]0)|[1-9]00)|[1-9]000)(-(0[1-9]|1[0-2])(-(0[1-9]|[1-2][0-9]|3[0-1])'
  + '(T([01][0-9]|2[0-3])(:[0-5][0-9](:([0-5][0-9]|60))?)?(\\.[0-9]+)?'
  + '(Z|(\\+|-)((0[0-9]|1[0-3]):[0-5][0-9]|14:00))?)?)?)?$');

const TIME_REGEX = /^(T)?([01][0-9]|2[0-3])(:[0-5][0-9](:([0-5][0-9]|60))?)?(\.[0-9]+)?(Z|(\+|-)((0[0-9]|1[0-3]):[0-5][0-9]|14:00))?$/;

// ---- Java's FHIRPathDates -----------------------------------------------------------------------

const isLeapYear = (year) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

function daysInMonth(year, month) {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** ASCII digits from start to end as a number, or -1 */
function digits(s, start, end) {
  const t = s.substring(start, end);
  return /^[0-9]+$/.test(t) ? Number(t) : -1;
}

/** Whether s is a real date: YYYY, YYYY-MM or YYYY-MM-DD */
function isDate(s) {
  if (s == null || ![4, 7, 10].includes(s.length)) {
    return false;
  }
  const year = digits(s, 0, 4);
  if (year < 1) {
    return false;
  }
  if (s.length === 4) {
    return true;
  }
  if (s.charAt(4) !== '-') {
    return false;
  }
  const month = digits(s, 5, 7);
  if (month < 1 || month > 12) {
    return false;
  }
  if (s.length === 7) {
    return true;
  }
  if (s.charAt(7) !== '-') {
    return false;
  }
  const day = digits(s, 8, 10);
  return day >= 1 && day <= daysInMonth(year, month);
}

/** The date part of a date-time, if it's a real date */
function datePart(dateTime) {
  if (dateTime == null) {
    return null;
  }
  const t = dateTime.indexOf('T');
  const s = t < 0 ? dateTime : dateTime.substring(0, t);
  return isDate(s) ? s : null;
}

// ---- Java's Utilities: decimal boundaries -----------------------------------------------------

function getDecimalPrecision(value) {
  if (value.includes('e')) {
    value = value.substring(0, value.indexOf('e'));
  }
  return value.includes('.') ? value.split('.')[1].length : 0;
}

function plusOne(ds) {
  const s = ds.split('');
  for (let i = s.length - 1; i >= 0; i--) {
    if (s[i] === '9') {
      s[i] = '0';
    } else {
      s[i] = String.fromCharCode(s[i].charCodeAt(0) + 1);
      return s.join('');
    }
  }
  return '1' + s.join('');
}

function minusOne(value) {
  const s = value.split('');
  for (let i = s.length - 1; i >= 0; i--) {
    if (s[i] === '0') {
      s[i] = '9';
    } else if (s[i] !== '.') {
      s[i] = String.fromCharCode(s[i].charCodeAt(0) - 1);
      break;
    }
  }
  return s.join('');
}

function applyPrecision(v, p, down) {
  let nv = v;
  let dp = -1;
  if (nv.includes('.')) {
    dp = nv.indexOf('.');
    nv = nv.substring(0, dp) + nv.substring(dp + 1);
  }
  let s;
  const d = p - getDecimalPrecision(v);
  if (d === 0) {
    s = nv;
  } else if (d > 0) {
    s = nv + '0'.repeat(d);
  } else {
    let ld = v.length + d;
    if (dp > -1) {
      ld--;
    }
    if (nv.charAt(ld) >= '5' && !down) {
      s = plusOne(nv.substring(0, ld));
      if (s.length > ld && dp > -1) {
        dp++; // the carry added a leading digit (9.96 to 10.0)
      }
    } else {
      s = nv.substring(0, ld);
    }
  }
  if (s.endsWith('.')) {
    s = s.substring(0, s.length - 1);
  }
  return dp === -1 || dp >= s.length ? s : s.substring(0, dp) + '.' + s.substring(dp);
}

function stripLeadingZeros(value) {
  let i = 0;
  while (i < value.length - 1 && value.charAt(i) === '0' && value.charAt(i + 1) !== '.') {
    i++;
  }
  return value.substring(i);
}

function moveDecimalPoint(value, places) {
  if (places === 0) {
    return value;
  }
  const dp = value.indexOf('.');
  let ds = value.substring(0, dp) + value.substring(dp + 1);
  let ndp = dp + places;
  if (ndp < 1) {
    ds = '0'.repeat(1 - ndp) + ds;
    ndp = 1;
  }
  if (ndp >= ds.length) {
    ds = ds + '0'.repeat(ndp + 1 - ds.length);
  }
  return ds.substring(0, ndp) + '.' + ds.substring(ndp);
}

function boundaryForPositiveDecimal(value, exponent, precision, high) {
  const v = value.includes('.') ? value : value + '.';
  const boundary = (high ? v : minusOne(v)) + '50000000000000000000000000000';
  return applyPrecision(stripLeadingZeros(moveDecimalPoint(boundary, exponent)), precision, !high);
}

const isZero = (value) => value.replace(/[.\-0]/g, '').length === 0;

function boundaryForDecimal(value, precision, high) {
  if (value == null || value === '') {
    throw new Error(`Unable to calculate ${high ? 'high' : 'low'}Boundary for a null decimal string`);
  }
  let exponent = 0;
  const e = Math.max(value.indexOf('e'), value.indexOf('E'));
  if (e > -1) {
    exponent = parseJavaInt(value.substring(e + 1));
    value = value.substring(0, e);
  }
  if (isZero(value)) {
    return high ? applyPrecision('0.50000000000000000000000000000', precision, false) : applyPrecision('-0.5000000000000000000000000', precision, true);
  } else if (value.startsWith('-')) {
    // the high boundary of a negative number is the negative of the low boundary of its magnitude
    return '-' + boundaryForPositiveDecimal(value.substring(1), exponent, precision, !high);
  }
  return boundaryForPositiveDecimal(value, exponent, precision, high);
}

/** A decimal from text, keeping the text (as Java's DecimalType(String)) */
const decimalOf = (s) => Element.system('Decimal', BigDecimal.parse(s), s);

/** A decimal from a double (Java's DecimalType(double): BigDecimal.valueOf), or null for NaN and infinity */
function decimalOfDouble(d) {
  try {
    return Element.system('Decimal', BigDecimal.valueOf(d));
  } catch (e) {
    return null;
  }
}

/** Java's (int) cast of a double */
function javaIntCast(d) {
  if (Number.isNaN(d)) {
    return 0;
  }
  return Math.max(-2147483648, Math.min(2147483647, Math.trunc(d))) || 0;
}

/** Java's Double.parseDouble (which takes a trailing d or f, and leading and trailing spaces) */
function parseDouble(s) {
  const t = s == null ? '' : s.trim().replace(/[dDfF]$/, '');
  if (!/^[+-]?(NaN|Infinity|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)$/.test(t)) {
    throw new Error(`For input string: "${s}"`);
  }
  return Number(t);
}

/** As Java's parseQuantityString: '5 mg' ... '5 \'mg\'', '3 days', a plain number */
function parseQuantityString(s) {
  if (s == null) {
    return null;
  }
  s = s.trim();
  const ucum = (v, code, unit) => ({ value: BigDecimal.parse(v), unit, system: UCUM, code });
  if (s.includes(' ')) {
    const v = s.substring(0, s.indexOf(' ')).trim();
    s = s.substring(s.indexOf(' ')).trim();
    if (!isDecimalText(v) || !isNormalSizeDecimal(v)) {
      return null;
    }
    if (s.length >= 2 && s.startsWith('\'') && s.endsWith('\'')) {
      const u = s.substring(1, s.length - 1);
      return ucum(v, u, u);
    }
    if (s === 'year' || s === 'years') {
      // the UCUM year: it keeps the unit it parsed to, so that it prints as 1 'a'
      return ucum(v, 'a', 'a');
    } else if (s === 'month' || s === 'months') {
      return ucum(v, 'mo', 'mo');
    }
    const code = { week: 'wk', weeks: 'wk', day: 'd', days: 'd', hour: 'h', hours: 'h', minute: 'min', minutes: 'min',
      second: 's', seconds: 's', millisecond: 'ms', milliseconds: 'ms' }[s];
    return code ? ucum(v, code, s) : null;
  }
  if (isDecimalText(s) && isNormalSizeDecimal(s)) {
    return ucum(s, '1', '1');
  }
  return null;
}

/** The item as a FHIRPath date string, or null (Java's asFHIRPathDate) */
function asFHIRPathDate(item) {
  const t = item.fhirType();
  if (t === 'date') {
    return isDate(item.primitiveValue()) ? item.primitiveValue() : null;
  } else if (t === 'dateTime' || t === 'instant') {
    return datePart(item.primitiveValue());
  } else if (FHIR_TYPES_STRING.includes(t)) {
    return isDate(item.primitiveValue()) ? item.primitiveValue() : null;
  }
  return null;
}

const SORTABLE_TYPES = ['integer', 'unsignedInt', 'positiveInt', 'decimal', 'boolean', 'date', 'dateTime', 'time', 'instant', 'string',
  'code', 'url', 'uri', 'uuid', 'oid', 'canonical', 'integer64'];
const SORT_INTEGERS = ['integer', 'unsignedInt', 'positiveInt', 'integer64'];
const SORT_STRINGS = ['string', 'code', 'url', 'uri', 'uuid', 'oid', 'canonical'];

function isComparableTypes(t1, t2) {
  if (!SORTABLE_TYPES.includes(t1) || !SORTABLE_TYPES.includes(t2)) {
    return false;
  }
  const both = (list) => list.includes(t1) && list.includes(t2);
  return both(SORT_INTEGERS) || both(['boolean']) || both(['decimal']) || both(['time']) || both(['date', 'dateTime', 'instant']) || both(SORT_STRINGS);
}

const javaCompare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const methods = {

  // ---- conversions ----------------------------------------------------------------------------

  funcToBoolean(context, focus) {
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return [];
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'BooleanType')) {
      return [item];
    } else if (javaInstanceOf(item, 'IntegerType')) {
      const i = parseJavaInt(item.primitiveValue());
      return i === 0 ? this.makeBoolean(false) : i === 1 ? this.makeBoolean(true) : [];
    } else if (javaInstanceOf(item, 'DecimalType')) {
      const d = BigDecimal.parse(item.primitiveValue());
      return d.compareTo(BigDecimal.ZERO) === 0 ? this.makeBoolean(false) : d.compareTo(BigDecimal.ONE) === 0 ? this.makeBoolean(true) : [];
    } else if (javaInstanceOf(item, 'StringType')) {
      const bv = stringToBoolean(item.primitiveValue());
      return bv == null ? [] : this.makeBoolean(bv);
    }
    return [];
  },

  funcConvertsToBoolean(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'IntegerType')) {
      const v = parseJavaInt(item.primitiveValue());
      return this.makeBoolean(v >= 0 && v <= 1);
    } else if (javaInstanceOf(item, 'DecimalType')) {
      const d = BigDecimal.parse(item.primitiveValue());
      return this.makeBoolean(d.compareTo(BigDecimal.ZERO) === 0 || d.compareTo(BigDecimal.ONE) === 0);
    } else if (javaInstanceOf(item, 'BooleanType')) {
      return this.makeBoolean(true);
    } else if (javaInstanceOf(item, 'StringType')) {
      const s = this.convertItemToString(item);
      return this.makeBoolean(stringToBoolean(s) != null);
    }
    return this.makeBoolean(false);
  },

  funcToInteger(context, focus) {
    const s = this.convertToString(focus);
    if (isIntegerText(s)) {
      // through int, so that the value is normalised: '-0' is 0, '007' is 7 (too big for an Integer: no result)
      const i = asInt(s);
      return i == null ? [] : [Element.system('Integer', i || 0)];
    } else if (s === 'true') {
      return [Element.system('Integer', 1)];
    } else if (s === 'false') {
      return [Element.system('Integer', 0)];
    }
    return [];
  },

  funcConvertsToInteger(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'IntegerType') || javaInstanceOf(item, 'BooleanType')) {
      return this.makeBoolean(true);
    } else if (javaInstanceOf(item, 'StringType')) {
      const s = this.convertItemToString(item);
      return this.makeBoolean(isIntegerText(s) && asInt(s) != null);
    }
    return this.makeBoolean(false);
  },

  funcToDecimal(context, focus) {
    const s = this.convertToString(focus);
    const result = [];
    if (focus.length === 1 && NUMBER_TYPES.includes(focus[0].fhirType()) && focus[0].primitiveValue() != null && isNormalSizeDecimal(s)) {
      // already a number, however it is written (1e3 is a decimal, though it's not text that converts to one)
      return [decimalOf(focus[0].primitiveValue())];
    }
    if (isDecimalText(s) && isNormalSizeDecimal(s)) {
      result.push(decimalOf(s));
    }
    if (s === 'true') {
      result.push(Element.system('Decimal', BigDecimal.valueOfLong(1)));
    }
    if (s === 'false') {
      result.push(Element.system('Decimal', BigDecimal.valueOfLong(0)));
    }
    return result;
  },

  funcConvertsToDecimal(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'IntegerType') || javaInstanceOf(item, 'BooleanType') || javaInstanceOf(item, 'DecimalType')) {
      return this.makeBoolean(true);
    } else if (javaInstanceOf(item, 'StringType')) {
      const s = this.convertItemToString(item);
      return this.makeBoolean(isDecimalText(s) && isNormalSizeDecimal(s));
    }
    return this.makeBoolean(false);
  },

  funcToString(context, focus, exp) {
    const result = [];
    for (const item of focus) {
      // only primitives and Quantity can be converted to a string; anything else is {}
      if (item.isPrimitive() || item.fhirType() === 'Quantity') {
        const value = this.convertItemToString(item);
        if (value != null) {
          result.push(Element.system('String', value));
        }
      }
    }
    if (result.length > 1) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_NO_COLLECTION', 'toString', result.length);
    }
    return result;
  },

  funcConvertsToString(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    return this.makeBoolean(!javaInstanceOf(focus[0], 'DateTimeType') && !javaInstanceOf(focus[0], 'TimeType'));
  },

  funcToQuantity(context, focus) {
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return [];
    }
    const item = focus[0];
    const qty = makeQuantity(item);
    if (qty != null) {
      return [Element.system('Quantity', qty)];
    } else if (javaInstanceOf(item, 'StringType')) {
      const q = parseQuantityString(item.primitiveValue());
      return q == null ? [] : [Element.system('Quantity', q)];
    } else if (javaInstanceOf(item, 'IntegerType') || javaInstanceOf(item, 'DecimalType')) {
      return [Element.system('Quantity', { value: BigDecimal.parse(item.primitiveValue()), unit: '1', system: UCUM, code: '1' })];
    }
    return [];
  },

  funcConvertsToQuantity(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'IntegerType') || javaInstanceOf(item, 'DecimalType') || makeQuantity(item) != null || javaInstanceOf(item, 'BooleanType')) {
      return this.makeBoolean(true);
    } else if (javaInstanceOf(item, 'StringType')) {
      return this.makeBoolean(parseQuantityString(item.primitiveValue()) != null);
    }
    return this.makeBoolean(false);
  },

  funcToDateTime(context, focus, exp) {
    focus = asSystemPrimitives(focus);
    if (focus.length > 1) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_NO_COLLECTION', 'toDateTime', focus.length);
    }
    if (focus.length === 0) {
      return [];
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'DateTimeType')) {
      return [item];
    } else if (javaInstanceOf(item, 'DateType')) {
      return [Element.system('DateTime', new DateTimeType(item.primitiveValue()))];
    } else if (javaInstanceOf(item, 'StringType')) {
      const s = this.convertItemToString(item);
      if (s != null && DATE_TIME_REGEX.test(s)) {
        try {
          return [Element.system('DateTime', new DateTimeType(s))];
        } catch (e) {
          // matched the syntax, but not a real date (2024-02-30): empty
        }
      }
    }
    return [];
  },

  funcConvertsToDateTime(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'DateTimeType') || javaInstanceOf(item, 'DateType')) {
      return this.makeBoolean(true);
    } else if (javaInstanceOf(item, 'StringType')) {
      const s = this.convertItemToString(item);
      return this.makeBoolean(s != null && DATE_TIME_REGEX.test(s));
    }
    return this.makeBoolean(false);
  },

  funcToDate(context, focus, exp) {
    if (focus.length > 1) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_NO_COLLECTION', 'toDate', focus.length);
    }
    if (focus.length === 1) {
      const s = asFHIRPathDate(focus[0]);
      if (s != null) {
        return [Element.system('Date', new DateType(s))];
      }
    }
    return [];
  },

  funcConvertsToDate(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    return this.makeBoolean(focus.length === 1 && asFHIRPathDate(focus[0]) != null);
  },

  /** Not implemented in Java either: an error */
  funcToTime(context, focus, exp) {
    throw this.makeException(context.frame, exp, 'FHIRPATH_NOT_IMPLEMENTED', 'toTime');
  },

  funcConvertsToTime(context, focus) {
    if (focus.length === 0) {
      return []; // nothing to convert: empty
    }
    focus = asSystemPrimitives(focus);
    if (focus.length !== 1) {
      return this.makeBoolean(false);
    }
    const item = focus[0];
    if (javaInstanceOf(item, 'TimeType')) {
      return this.makeBoolean(true);
    } else if (javaInstanceOf(item, 'StringType')) {
      const s = this.convertItemToString(item);
      return this.makeBoolean(s != null && TIME_REGEX.test(s));
    }
    return this.makeBoolean(false);
  },

  // ---- maths ----------------------------------------------------------------------------------

  /** The single number the maths functions work on, or null (empty); an error for more than one */
  mathFocus(context, focus, exp, name) {
    if (focus.length === 0) {
      return null;
    }
    if (focus.length !== 1) {
      throw this.makeExceptionPlural(context.frame, focus.length, exp, 'FHIRPATH_FOCUS', name, focus.length);
    }
    return focus[0];
  },

  /** The error for a focus the function can't work on (a string, say: the type check can't always tell) */
  wrongFocusType(context, exp, name, base, expected = 'integer or decimal') {
    return this.makeException(context.frame, exp, 'FHIRPATH_WRONG_PARAM_TYPE', name, '(focus)', base.fhirType(), expected);
  },

  /** A function of a double, giving a decimal (sqrt, exp, ln) */
  doubleFunction(context, focus, exp, name, fn) {
    const base = this.mathFocus(context, focus, exp, name);
    if (base == null) {
      return [];
    }
    if (!NUMBER_TYPES.includes(base.fhirType())) {
      throw this.wrongFocusType(context, exp, name, base);
    }
    const r = decimalOfDouble(fn(parseDouble(base.primitiveValue())));
    return r == null ? [] : [r];
  },

  funcSqrt(context, focus, exp) {
    return this.doubleFunction(context, focus, exp, 'sqrt', Math.sqrt);
  },

  funcExp(context, focus, exp) {
    return this.doubleFunction(context, focus, exp, 'exp', Math.exp);
  },

  funcLn(context, focus, exp) {
    return this.doubleFunction(context, focus, exp, 'ln', Math.log);
  },

  funcAbs(context, focus, exp) {
    const base = this.mathFocus(context, focus, exp, 'abs');
    if (base == null) {
      return [];
    }
    if (NUMBER_TYPES.includes(base.fhirType())) {
      const whole = INTEGER_TYPES.includes(base.fhirType()) ? asInt(base.primitiveValue()) : null;
      if (whole != null && whole !== -2147483648) {
        // the absolute value of an Integer is an Integer
        return [Element.system('Integer', Math.abs(whole))];
      }
      const r = decimalOfDouble(Math.abs(parseDouble(base.primitiveValue())));
      return r == null ? [] : [r];
    } else if (base.fhirType() === 'Quantity') {
      const q = makeQuantity(base);
      return [Element.system('Quantity', { ...q, value: q.value == null ? null : q.value.abs() })];
    }
    throw this.wrongFocusType(context, exp, 'abs', base);
  },

  /** ceiling, floor: an integer */
  intFunction(context, focus, exp, name, fn) {
    const base = this.mathFocus(context, focus, exp, name);
    if (base == null) {
      return [];
    }
    if (!NUMBER_TYPES.includes(base.fhirType())) {
      throw this.wrongFocusType(context, exp, name, base);
    }
    return [Element.system('Integer', javaIntCast(fn(parseDouble(base.primitiveValue()))))];
  },

  funcCeiling(context, focus, exp) {
    return this.intFunction(context, focus, exp, 'ceiling', Math.ceil);
  },

  funcFloor(context, focus, exp) {
    return this.intFunction(context, focus, exp, 'floor', Math.floor);
  },

  /** log and power: a double parameter too (whole: what to do instead when both are Integers) */
  async doubleFunction2(context, focus, exp, name, fn, whole = null) {
    const base = this.mathFocus(context, focus, exp, name);
    if (base == null) {
      return [];
    }
    if (!NUMBER_TYPES.includes(base.fhirType())) {
      throw this.wrongFocusType(context, exp, name, base);
    }
    const n1 = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    if (n1.length === 0) {
      return [];
    }
    if (n1.length !== 1) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_WRONG_PARAM_TYPE', name, '0', 'Multiple Values', 'integer or decimal');
    }
    if (whole != null) {
      const res = whole(base, n1[0]);
      if (res != null) {
        return res;
      }
    }
    const r = decimalOfDouble(fn(parseDouble(base.primitiveValue()), parseDouble(n1[0].primitiveValue())));
    return r == null ? [] : [r];
  },

  funcLog(context, focus, exp) {
    return this.doubleFunction2(context, focus, exp, 'log', (d, e) => Math.log(d) / Math.log(e));
  },

  funcPower(context, focus, exp) {
    return this.doubleFunction2(context, focus, exp, 'power', (d, e) => Math.pow(d, e), (base, n) => {
      const whole = INTEGER_TYPES.includes(base.fhirType()) ? asInt(base.primitiveValue()) : null;
      const wholeExp = INTEGER_TYPES.includes(n.fhirType()) ? asInt(n.primitiveValue()) : null;
      if (whole == null || wholeExp == null || wholeExp < 0) {
        return null;
      }
      // an Integer to the power of an Integer is an Integer (if it is too big for one: no result)
      if (whole === 0 || whole === 1 || whole === -1) {
        // these never get too big, whatever the exponent: the sign of -1 goes by whether the exponent is odd
        const r = whole === 0 ? (wholeExp === 0 ? 1 : 0) : (whole === 1 || wholeExp % 2 === 0) ? 1 : -1;
        return [Element.system('Integer', r)];
      }
      // (anything else to a power over 64 is too big, so the exponent needn't be any bigger than that)
      const v = BigInt(whole) ** BigInt(Math.min(wholeExp, 64));
      return v >= -2147483648n && v <= 2147483647n ? [Element.system('Integer', Number(v))] : [];
    });
  },

  funcTruncate(context, focus, exp) {
    const base = this.mathFocus(context, focus, exp, 'truncate');
    if (base == null) {
      return [];
    }
    if (!NUMBER_TYPES.includes(base.fhirType())) {
      throw this.wrongFocusType(context, exp, 'truncate', base);
    }
    let s = base.primitiveValue();
    if (s.includes('.')) {
      s = s.substring(0, s.indexOf('.'));
    }
    // through int, so that the value is normalised: '-0' is 0 (too big for an Integer: no result)
    const i = asInt(s);
    return i == null ? [] : [Element.system('Integer', i || 0)];
  },

  async funcRound(context, focus, exp) {
    const base = this.mathFocus(context, focus, exp, 'round');
    if (base == null) {
      return [];
    }
    if (!NUMBER_TYPES.includes(base.fhirType())) {
      throw this.wrongFocusType(context, exp, 'round', base);
    }
    let i = 0;
    if (exp.parameters.length === 1) {
      const n1 = await this.execute(context, this.thisList(context), exp.parameters[0], true);
      if (n1.length !== 1) {
        throw this.makeException(context.frame, exp, 'FHIRPATH_WRONG_PARAM_TYPE', 'round', '0', 'Multiple Values', 'integer');
      }
      const p = n1[0].primitiveValue();
      i = isInteger(p) || /^\+\d+$/.test(p || '') ? Number(p) : -1;
    }
    const d = BigDecimal.parse(base.primitiveValue());
    // the precision is how many digits there will be: a huge one is as bad as a huge decimal
    if (i >= 0 && i < MAX_DECIMAL_SIZE && d.precision() < MAX_DECIMAL_SIZE && Math.abs(d.scale()) < MAX_DECIMAL_SIZE) {
      return [Element.system('Decimal', d.setScale(i, RoundingMode.HALF_UP))];
    }
    return [];
  },

  // ---- boundaries and precision ---------------------------------------------------------------

  async boundary(context, focus, exp, high) {
    const name = high ? 'highBoundary' : 'lowBoundary';
    if (focus.length === 0) {
      return [];
    }
    if (focus.length > 1) {
      throw this.makeExceptionPlural(context.frame, focus.length, exp, 'FHIRPATH_FOCUS', name, focus.length);
    }
    let precision = null;
    if (exp.parameters.length > 0) {
      const n1 = await this.execute(context, this.thisList(context), exp.parameters[0], true);
      if (n1.length !== 1) {
        throw this.makeException(context.frame, exp, 'FHIRPATH_WRONG_PARAM_TYPE', 'lowBoundary', '0', 'Multiple Values', 'integer');
      }
      precision = parseJavaInt(n1[0].primitiveValue());
    }
    const base = focus[0];
    const t = base.fhirType();
    const okPrecision = precision == null || (precision >= 0 && precision < 17);
    const dec = (v) => boundaryForDecimal(v, precision == null ? 8 : precision, high);
    if (t === 'decimal') {
      return okPrecision && isNormalSizeDecimal(base.primitiveValue()) ? [decimalOf(dec(base.primitiveValue()))] : [];
    } else if (t === 'integer') {
      return okPrecision ? [decimalOf(dec(base.primitiveValue()))] : [];
    } else if (t === 'date' || t === 'dateTime') {
      const f = high ? DateTimeUtil.highBoundaryForDate : DateTimeUtil.lowBoundaryForDate;
      // A boundary to the hour or the minute can't be made into a dateTime directly (FHIR has no dateTime that stops
      // at the hour or the minute), so anything with a time is made the way a constant in an expression is
      const value = f(base.primitiveValue(), precision == null ? (t === 'date' ? 8 : 17) : precision);
      return [value.includes('T') ? this.processDateConstant(context, value, exp) : Element.system('DateTime', new DateTimeType(value))];
    } else if (t === 'time') {
      const f = high ? DateTimeUtil.highBoundaryForTime : DateTimeUtil.lowBoundaryForTime;
      return [Element.system('Time', new TimeType(f(base.primitiveValue(), precision == null ? 9 : precision)))];
    } else if (t === 'Quantity') {
      const q = makeQuantity(base);
      const value = q.value == null ? null : q.value.toString();
      if (okPrecision && isNormalSizeDecimal(value)) {
        return [Element.system('Quantity', { ...q, value: BigDecimal.parse(dec(value)) })];
      }
      return [];
    }
    throw this.wrongFocusType(context, exp, name, base, 'decimal or date');
  },

  funcLowBoundary(context, focus, exp) {
    return this.boundary(context, focus, exp, false);
  },

  funcHighBoundary(context, focus, exp) {
    return this.boundary(context, focus, exp, true);
  },

  funcPrecision(context, focus, exp) {
    if (focus.length === 0) {
      return [];
    }
    if (focus.length !== 1) {
      throw this.makeExceptionPlural(context.frame, focus.length, exp, 'FHIRPATH_FOCUS', 'highBoundary', focus.length);
    }
    const base = focus[0];
    const t = base.fhirType();
    if (t === 'decimal') {
      return [Element.system('Integer', getDecimalPrecision(base.primitiveValue()))];
    } else if (t === 'date' || t === 'dateTime') {
      return [Element.system('Integer', DateTimeUtil.getDatePrecision(base.primitiveValue()))];
    } else if (t === 'time') {
      return [Element.system('Integer', DateTimeUtil.getTimePrecision(base.primitiveValue()))];
    }
    throw this.wrongFocusType(context, exp, 'precision', base, 'decimal or date');
  },

  // ---- dates ----------------------------------------------------------------------------------

  /** The time now, from the host's clock if it has one */
  clockNow() {
    return typeof this.services.clock === 'function' ? this.services.clock() : Date.now();
  },

  funcNow() {
    return [Element.system('DateTime', DateTimeType.now(() => this.clockNow()))];
  },

  funcToday() {
    return [Element.system('Date', DateType.fromInstant(this.clockNow(), TemporalPrecision.DAY))];
  },

  // ---- quantities -----------------------------------------------------------------------------

  async funcComparable(context, focus, exp) {
    if (focus.length !== 1 || focus[0].fhirType() !== 'Quantity') {
      return this.makeBoolean(false);
    }
    const nl = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    if (nl.length !== 1 || nl[0].fhirType() !== 'Quantity') {
      return this.makeBoolean(false);
    }
    const q1 = makeQuantity(focus[0]);
    const q2 = makeQuantity(nl[0]);
    const s1 = q1.system || null;
    const s2 = q2.system || null;
    const u1 = q1.code || null;
    const u2 = q2.code || null;
    if (s1 == null || s2 == null || s1 !== s2 || u1 == null || u2 == null) {
      return this.makeBoolean(false);
    }
    if (u1 === u2) {
      return this.makeBoolean(true);
    }
    if (s1 === UCUM && this.services.ucum) {
      try {
        return this.makeBoolean(this.services.ucum.isComparable(u1, u2));
      } catch (e) {
        return this.makeBoolean(false);
      }
    }
    return this.makeBoolean(false);
  },

  // ---- other ----------------------------------------------------------------------------------

  async funcExtension(context, focus, exp) {
    const nl = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    const url = nl[0].primitiveValue();
    const result = [];
    for (const item of focus) {
      const ext = [];
      this.getChildrenByName(context.frame, item, 'extension', ext);
      this.getChildrenByName(context.frame, item, 'modifierExtension', ext);
      for (const ex of ext) {
        const vl = [];
        this.getChildrenByName(context.frame, ex, 'url', vl);
        if (this.convertToString(vl) === url) {
          result.push(ex);
        }
      }
    }
    return result;
  },

  async funcSort(context, focus, exp) {
    // evaluate the sort keys first (they're async), then sort on them
    const keys = [];
    for (const item of focus) {
      this.checkLimits(context, exp, null);
      const k = [];
      for (const p of exp.parameters) {
        let pf = p;
        let reversed = false;
        if (pf.kind === 'Unary') {
          reversed = true;
          pf = pf.opNext;
        }
        const r = await this.execute(this.changeThis(context, item), [item], pf, true);
        if (r.length > 1) {
          throw this.makeException(context.frame, null, 'FHIRPATH_MUTIPLE_VALUES_IN_SORT', String(pf));
        }
        k.push({ value: r.length === 0 ? null : r[0], reversed, sorter: String(pf) });
      }
      keys.push({ item, k });
    }
    const compare = (a, b) => {
      if (exp.parameters.length === 0) {
        return this.compareNatural(context, a.item, b.item, null);
      }
      for (let i = 0; i < a.k.length; i++) {
        const res = this.compareNatural(context, a.k[i].value, b.k[i].value, a.k[i].sorter);
        if (res !== 0) {
          return a.k[i].reversed ? -res : res;
        }
      }
      return 0;
    };
    // (a stable sort, as Java's Collections.sort)
    return keys.sort(compare).map(k => k.item);
  },

  compareNatural(context, o1, o2, sorter) {
    if (o1 == null && o2 == null) {
      return 0;
    }
    if (o1 == null) {
      return 1;
    }
    if (o2 == null) {
      return -1;
    }
    if (!isComparableTypes(o1.fhirType(), o2.fhirType())) {
      throw this.makeException(context.frame, null, sorter == null ? 'FHIRPATH_MUTIPLE_SORT_TYPE_PROBLEM_NATURAL' : 'FHIRPATH_MUTIPLE_SORT_TYPE_PROBLEM',
        o1.fhirType(), o2.fhirType(), sorter);
    }
    const s1 = o1.primitiveValue();
    const s2 = o2.primitiveValue();
    const t = o1.fhirType();
    if (SORT_INTEGERS.includes(t)) {
      return javaCompare(parseJavaInt(s1), parseJavaInt(s2));
    } else if (t === 'decimal') {
      return javaCompare(parseDouble(s1), parseDouble(s2));
    } else if (t === 'boolean') {
      return javaCompare(s2, s1); // order is deliberately reverse
    }
    return javaCompare(s1, s2);
  },

  /** A debugging aid: logs the focus (to the host's logger), and returns it */
  async funcDebug(context, focus, exp) {
    let name = '<anonymous>';
    if (exp.parameters.length === 1) {
      const n1 = await this.execute(context, this.thisList(context), exp.parameters[0], true);
      if (n1.length > 0) {
        name = this.convertToString(n1);
      }
    }
    const log = this.service('logger', 'log');
    if (log) {
      log(`Debug Point '${name}'`, focus);
    }
    return focus;
  }
};

function install(FHIRPathEngine) {
  Object.assign(FHIRPathEngine.prototype, methods);
}

module.exports = {
  install, isDate, datePart, parseQuantityString, boundaryForDecimal, getDecimalPrecision, javaInstanceOf, parseDouble
};
