//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Adding a time-valued quantity to a FHIRPath Date, DateTime or Time, and subtracting one from it
 * (https://hl7.org/fhirpath/#datetime-arithmetic): a port of Java's
 * org.hl7.fhir.utilities.fhirpath.FHIRPathDateArithmetic.
 *
 * The arithmetic is done on the text of the value, and never through the time zone of this system:
 * the result has the time zone offset that the value has (or none, if it has none), and the same
 * precision. So the answer is the same wherever it is calculated.
 *
 *  - a Date takes years, months, weeks and days; a Time takes hours, minutes, seconds and
 *    milliseconds; a DateTime takes all of them. Any other unit for the type is an error
 *  - years and months are calendar durations only: the UCUM units 'a' and 'mo' are an error
 *  - the decimal part of the quantity counts for seconds only (and gives milliseconds); for any
 *    other unit it is ignored
 *  - a quantity that is more precise than the value is converted to the precision of the value
 *    first, and what is left over is dropped: 2014 + 23 months is 2015, and 2026-02 + 4 weeks is
 *    2026-02 (a year is 12 months or 365 days, a month is 30 days)
 *  - a day of the month that the resulting month does not have is its last day
 *  - a Time wraps around the day
 *  - a result outside the years 0001 to 9999, or a quantity too big to work with, is no result
 *
 * @module library/fhir/fhirpath/date-arithmetic
 */

const { BigDecimal } = require('../../utils/big-decimal');

const Kind = Object.freeze({ DATE: 'DATE', DATETIME: 'DATETIME', TIME: 'TIME' });

/**
 * A quantity that can't be added to the value. reason is:
 *  - 'definite': the UCUM year ('a') or month ('mo'), a definite duration (Java's DefiniteDurationException)
 *  - 'unknown': a unit that isn't a unit of time (UnknownUnitException)
 *  - 'not-allowed': a unit of time that the type doesn't take - hours for a Date, days for a Time
 *    (UnitNotAllowedException)
 */
class DateArithmeticError extends Error {
  constructor(reason, unit, kind = null) {
    super(reason === 'definite' ? `The definite duration '${unit}' can't be used in date arithmetic`
      : reason === 'unknown' ? `The unit '${unit}' is not a unit of time` : `The unit '${unit}' can't be used with a ${kind}`);
    this.name = 'DateArithmeticError';
    this.reason = reason;
    this.unit = unit;
    this.kind = kind;
  }
}

// the precisions of a value, and the units of a quantity, from the least precise
const YEAR = 0;
const MONTH = 1;
const DAY = 2;
const HOUR = 3;
const MINUTE = 4;
const SECOND = 5;

// more than any date or time can be moved by, in any unit (9999 years is about 3.2E14 milliseconds)
const MAX = BigDecimal.parse('1E15');

// an amount with more digits than this has no use for a date or time (see add)
const MAX_DIGITS = 50;

// the years Java's LocalDateTime can hold: past them there is no result, for a Time too
const MAX_JAVA_YEAR = 999999999n;

const NANOS_PER_SECOND = 1000000000n;
const NANOS_PER_DAY = 86400n * NANOS_PER_SECOND;

const UNIT_LEVELS = {
  year: YEAR, years: YEAR,
  month: MONTH, months: MONTH,
  week: DAY, weeks: DAY, wk: DAY,
  day: DAY, days: DAY, d: DAY,
  hour: HOUR, hours: HOUR, h: HOUR,
  minute: MINUTE, minutes: MINUTE, min: MINUTE,
  second: SECOND, seconds: SECOND, s: SECOND,
  millisecond: SECOND, milliseconds: SECOND, ms: SECOND
};

const isWeek = (unit) => unit === 'week' || unit === 'weeks' || unit === 'wk';
const isMillisecond = (unit) => unit === 'millisecond' || unit === 'milliseconds' || unit === 'ms';

function unitLevel(unit) {
  if (unit == null) {
    throw new DateArithmeticError('unknown', unit);
  }
  if (unit === 'a' || unit === 'mo') {
    throw new DateArithmeticError('definite', unit);
  }
  if (!Object.prototype.hasOwnProperty.call(UNIT_LEVELS, unit)) {
    throw new DateArithmeticError('unknown', unit);
  }
  return UNIT_LEVELS[unit];
}

const isLeapYear = (year) => (year % 4n === 0n && year % 100n !== 0n) || year % 400n === 0n;

function daysInMonth(year, month) {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** The day number of a date in the proleptic Gregorian calendar (1970-01-01 is 0); year is a BigInt */
function daysFromCivil(year, month, day) {
  const y = month <= 2 ? year - 1n : year;
  const era = (y >= 0n ? y : y - 399n) / 400n;
  const yoe = y - era * 400n;
  const doy = BigInt(Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1);
  const doe = yoe * 365n + yoe / 4n - yoe / 100n + doy;
  return era * 146097n + doe - 719468n;
}

/** The date of a day number: { year (a BigInt), month, day } */
function civilFromDays(days) {
  const z = days + 719468n;
  const era = (z >= 0n ? z : z - 146096n) / 146097n;
  const doe = z - era * 146097n;
  const yoe = (doe - doe / 1460n + doe / 36524n - doe / 146096n) / 365n;
  const doy = Number(doe - (365n * yoe + yoe / 4n - yoe / 100n));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400n + (month <= 2 ? 1n : 0n);
  return { year, month, day };
}

/** the value of the ASCII digits in s from start to end, or -1 if any of them is not an ASCII digit */
function number(s, start, end) {
  let res = 0;
  for (let i = start; i < end; i++) {
    const ch = s.charCodeAt(i);
    if (!(ch >= 48 && ch <= 57)) {
      return -1;
    }
    res = res * 10 + (ch - 48);
  }
  return res;
}

const pad = (value, length) => String(value).padStart(length, '0');

/**
 * A value, taken apart: the date and time it is (year a BigInt; nano the nanoseconds of the second),
 * how precise it is, and how it was written. Null if it isn't a value of its kind
 */
function parse(kind, value) {
  const p = { year: 2000n, month: 1, day: 1, hour: 0, minute: 0, second: 0, nano: 0, precision: YEAR, fractionDigits: 0, offset: '' };
  let date = null;
  let time = null;
  if (kind === Kind.TIME) {
    time = value.startsWith('T') ? value.substring(1) : value;
  } else {
    const t = value.indexOf('T');
    date = t < 0 ? value : value.substring(0, t);
    time = t < 0 ? null : value.substring(t + 1);
  }
  if (date != null) {
    // yyyy, yyyy-MM or yyyy-MM-dd
    if (date.length !== 4 && date.length !== 7 && date.length !== 10) {
      return null;
    }
    const year = number(date, 0, 4);
    p.precision = YEAR;
    if (date.length >= 7) {
      if (date.charAt(4) !== '-') {
        return null;
      }
      p.month = number(date, 5, 7);
      p.precision = MONTH;
    }
    if (date.length === 10) {
      if (date.charAt(7) !== '-') {
        return null;
      }
      p.day = number(date, 8, 10);
      p.precision = DAY;
    }
    if (year < 1 || p.month < 1 || p.month > 12 || p.day < 1 || p.day > daysInMonth(BigInt(year), p.month)) {
      return null;
    }
    p.year = BigInt(year);
  }
  if (time != null) {
    if (kind === Kind.DATE || (date != null && p.precision !== DAY)) {
      return null;
    }
    // the time zone offset, if there is one
    let z = time.indexOf('Z');
    if (z < 0) {
      z = time.indexOf('+');
    }
    if (z < 0) {
      z = time.indexOf('-');
    }
    if (z >= 0) {
      if (kind === Kind.TIME) {
        return null;
      }
      p.offset = time.substring(z);
      time = time.substring(0, z);
    }
    // hh, hh:mm, hh:mm:ss or hh:mm:ss.fff
    if (time.length < 2) {
      return null;
    }
    p.hour = number(time, 0, 2);
    p.precision = HOUR;
    if (time.length > 2) {
      if (time.length < 5 || time.charAt(2) !== ':') {
        return null;
      }
      p.minute = number(time, 3, 5);
      p.precision = MINUTE;
    }
    if (time.length > 5) {
      if (time.length < 8 || time.charAt(5) !== ':') {
        return null;
      }
      p.second = number(time, 6, 8);
      p.precision = SECOND;
    }
    if (time.length > 8) {
      if (time.charAt(8) !== '.' || time.length === 9 || time.length > 18) {
        return null;
      }
      p.fractionDigits = time.length - 9;
      let f = number(time, 9, time.length);
      if (f < 0) {
        return null;
      }
      for (let i = p.fractionDigits; i < 9; i++) {
        f = f * 10;
      }
      p.nano = f;
    }
    if (p.second === 60) {
      p.second = 59; // a leap second: counted as the last second of the minute
    }
    if (p.hour < 0 || p.hour > 23 || p.minute < 0 || p.minute > 59 || p.second < 0 || p.second > 59) {
      return null;
    }
  } else if (kind === Kind.TIME) {
    return null;
  }
  return p;
}

/** The result, written as the value was: t is { year, month, day, hour, minute, second, nano } */
function write(kind, p, t) {
  let b = '';
  if (kind !== Kind.TIME) {
    b += pad(t.year, 4);
    if (p.precision >= MONTH) {
      b += '-' + pad(t.month, 2);
    }
    if (p.precision >= DAY) {
      b += '-' + pad(t.day, 2);
    }
    if (p.precision >= HOUR) {
      b += 'T';
    }
  }
  if (p.precision >= HOUR) {
    b += pad(t.hour, 2);
  }
  if (p.precision >= MINUTE) {
    b += ':' + pad(t.minute, 2);
  }
  if (p.precision >= SECOND) {
    b += ':' + pad(t.second, 2);
    // as many decimals as the value had, and at least milliseconds if the result has any
    const digits = t.nano !== 0 ? Math.max(p.fractionDigits, 3) : p.fractionDigits;
    if (digits > 0) {
      b += '.' + pad(t.nano, 9).substring(0, Math.min(digits, 9));
    }
  }
  return b + p.offset;
}

/** The value moved by whole units of a level (and, for seconds, by nanoseconds too), or null if there is no such date */
function move(p, level, whole, nanos) {
  const t = { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute, second: p.second, nano: p.nano };
  if (level === YEAR || level === MONTH) {
    const months = t.year * 12n + BigInt(t.month - 1) + (level === YEAR ? whole * 12n : whole);
    // (floor division: the months before year 0 count back from it)
    let year = months / 12n;
    let month = months % 12n;
    if (month < 0n) {
      month += 12n;
      year -= 1n;
    }
    t.year = year;
    t.month = Number(month) + 1;
    // a day that the month does not have is its last day
    t.day = Math.min(t.day, daysInMonth(t.year, t.month));
    return t;
  }
  const perUnit = level === DAY ? NANOS_PER_DAY : level === HOUR ? 3600n * NANOS_PER_SECOND : level === MINUTE ? 60n * NANOS_PER_SECOND : NANOS_PER_SECOND;
  const ofDay = BigInt(t.hour * 3600 + t.minute * 60 + t.second) * NANOS_PER_SECOND + BigInt(t.nano);
  const total = daysFromCivil(t.year, t.month, t.day) * NANOS_PER_DAY + ofDay + whole * perUnit + nanos;
  let days = total / NANOS_PER_DAY;
  let rest = total % NANOS_PER_DAY;
  if (rest < 0n) {
    rest += NANOS_PER_DAY;
    days -= 1n;
  }
  Object.assign(t, civilFromDays(days));
  const seconds = Number(rest / NANOS_PER_SECOND);
  t.nano = Number(rest % NANOS_PER_SECOND);
  t.hour = Math.floor(seconds / 3600);
  t.minute = Math.floor((seconds % 3600) / 60);
  t.second = seconds % 60;
  return t;
}

/**
 * @param {string} kind - what the value is (Kind)
 * @param {string} value - the value, as it is written: 2014, 2014-03-01, 2014-03-01T10:30:00.000+10:00,
 *   10:30 (a Time may have T in front)
 * @param {BigDecimal} amount - the value of the quantity
 * @param {string} unit - the unit of the quantity: a calendar duration (year, years, ...) or a UCUM
 *   code (wk, d, h, min, s, ms)
 * @param {boolean} subtract - whether to subtract the quantity
 * @returns {string|null} the result, written as the value is - with the same precision, and the same
 *   time zone offset if it has one - or null if there is no result
 * @throws {DateArithmeticError} for a unit that can't be added to the value
 */
function add(kind, value, amount, unit, subtract) {
  const unitLevelOf = unitLevel(unit);
  if ((kind === Kind.DATE && unitLevelOf > DAY) || (kind === Kind.TIME && unitLevelOf < HOUR)) {
    throw new DateArithmeticError('not-allowed', unit, kind);
  }
  if (value == null || amount == null || amount.abs().compareTo(MAX) > 0) {
    return null;
  }
  if (amount.scale() > MAX_DIGITS || amount.precision() > MAX_DIGITS) {
    // an amount with more digits than any date or time has use for (1E-400, say): working with it as it is
    // would write all those digits out, so there's no result for it, as for one that is too big
    return null;
  }
  const v = parse(kind, value);
  if (v == null) {
    return null;
  }
  // the quantity as a fraction, num / den (exact: Java works to 40 digits, which comes to the same)
  let num = amount.unscaledValue();
  let den = 1n;
  if (amount.scale() > 0) {
    den = 10n ** BigInt(amount.scale());
  } else if (amount.scale() < 0) {
    num *= 10n ** BigInt(-amount.scale());
  }
  if (subtract) {
    num = -num;
  }
  if (isWeek(unit)) {
    num *= 7n;
  } else if (isMillisecond(unit)) {
    num = num / den; // whole milliseconds
    den = 1000n;
  }
  // a quantity that is more precise than the value: in the precision of the value
  let level = unitLevelOf;
  while (level > v.precision) {
    if (level === SECOND || level === MINUTE) {
      den *= 60n;
      level--;
    } else if (level === HOUR) {
      den *= 24n;
      level--;
    } else if (level === DAY && v.precision === YEAR) {
      den *= 365n;
      level = YEAR;
    } else if (level === DAY) {
      den *= 30n;
      level--;
    } else {
      den *= 12n;
      level--;
    }
  }
  const whole = num / den; // (BigInt division: toward zero)
  // the decimal part counts for seconds, to the millisecond
  const nanos = level === SECOND ? (((num - whole * den) * 1000n) / den) * 1000000n : 0n;
  const t = move(v, level, whole, nanos);
  if (t.year > MAX_JAVA_YEAR || t.year < -MAX_JAVA_YEAR) {
    return null;
  }
  if (kind !== Kind.TIME && (t.year < 1n || t.year > 9999n)) {
    return null;
  }
  return write(kind, v, t);
}

module.exports = { add, Kind, DateArithmeticError };
