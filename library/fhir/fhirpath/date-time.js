//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Dates, date-times and times as the FHIRPath engine works with them: a port of the parts of the
 * Java model's BaseDateTimeType, DateTimeType, DateType and TimeType (org.hl7.fhir.model.core) and
 * of DateTimeUtil (org.hl7.fhir.utilities) that the Java FHIRPathEngine uses, core commit
 * 51c48e6c9c. The names and the results are Java's.
 *
 * A date or date-time is, as in Java, an instant (ms since 1970), a precision (YEAR to MILLI), the
 * fractional seconds as written, and its time zone: Z, a fixed offset (+10:00), or none. A value
 * with no time zone is read in the default time zone: the one set by setDefaultTimeZone, else the
 * process's local time zone if it's known, else UTC (Java uses the JVM's default time zone). A value made by arithmetic (add) on one with
 * no time zone takes the default time zone, and says so when it's written, as Java's does.
 *
 * primitiveValue() is the text the value was read from until something changes it (setPrecision,
 * setTimeZoneZulu, add...), and then it's written again (encode), as Java's PrimitiveType does.
 *
 * A time (TimeType) is its text, as in Java: hh:mm, hh:mm:ss or hh:mm:ss.fff; its seconds are a
 * Java float.
 *
 * Not as Java: Java's calendar is Julian before 15 October 1582; here it's Gregorian throughout.
 *
 * The boundaries at precisions 14 (a date-time) and 2, 4 and 6 (a time) end at their last digit, as
 * core's DateTimeUtil does since the fix made with this port (before it, they kept the separator
 * after it: 10:30:59.).
 *
 * @module library/fhir/fhirpath/date-time
 */

const { BigDecimal, RoundingMode, javaDoubleToString } = require('../../utils/big-decimal');

/** Java's TemporalPrecisionEnum: the order matters (ordinal) */
const TemporalPrecision = Object.freeze({
  YEAR: 0,
  MONTH: 1,
  DAY: 2,
  MINUTE: 3,
  SECOND: 4,
  MILLI: 5
});
const PRECISION_NAMES = ['YEAR', 'MONTH', 'DAY', 'MINUTE', 'SECOND', 'MILLI'];

/** Java's Calendar field constants, for add() */
const CalendarField = Object.freeze({
  YEAR: 'YEAR',
  MONTH: 'MONTH',
  DATE: 'DATE',
  HOUR: 'HOUR',
  MINUTE: 'MINUTE',
  SECOND: 'SECOND',
  MILLISECOND: 'MILLISECOND'
});

const MILLIS_PER_MINUTE = 60000;
const MILLIS_PER_HOUR = 3600000;
const MILLIS_PER_DAY = 86400000;

/** Java's DataFormatException */
class DataFormatException extends Error {
  constructor(message) {
    super(message);
    this.name = 'DataFormatException';
  }
}

// ---- time zones -------------------------------------------------------------------------------

/** A time zone at a fixed offset from UTC */
class FixedZone {
  constructor(offsetMs) {
    this.offsetMs = offsetMs;
  }

  offsetAt() {
    return this.offsetMs;
  }
}

/** A named (IANA) time zone, whose offset depends on the instant (daylight saving) */
class NamedZone {
  constructor(name) {
    this.name = name;
    // throws a RangeError for a name that isn't known
    this.format = new Intl.DateTimeFormat('en-US', {
      timeZone: name, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
    });
  }

  offsetAt(ms) {
    const p = {};
    for (const part of this.format.formatToParts(new Date(ms))) {
      p[part.type] = part.value;
    }
    const d = new Date(0);
    d.setUTCFullYear(Number(p.year), Number(p.month) - 1, Number(p.day));
    d.setUTCHours(Number(p.hour), Number(p.minute), Number(p.second), 0);
    return d.getTime() - (ms - (((ms % 1000) + 1000) % 1000));
  }
}

/**
 * The default time zone: the one set (setDefaultTimeZone), else the process's local time zone if
 * it's known, else UTC
 */
class DefaultZone {
  constructor() {
    this.zone = null;
  }

  offsetAt(ms) {
    if (this.zone) {
      return this.zone.offsetAt(ms);
    }
    const o = new Date(ms).getTimezoneOffset();
    return Number.isFinite(o) ? -o * MILLIS_PER_MINUTE : 0;
  }
}

const GMT = new FixedZone(0);
const DEFAULT_ZONE = new DefaultZone();

/**
 * Set the default time zone, which a value with no time zone is read in: an IANA name ('UTC',
 * 'Australia/Melbourne'), or null for the process's local time zone (UTC if it isn't known). For
 * the test sling, which needs results that don't depend on where they run (and in jest,
 * process.env.TZ doesn't reach the clock)
 * @param {string|null} name
 * @returns {string|null} the one it replaces
 */
function setDefaultTimeZone(name) {
  const was = DEFAULT_ZONE.zone ? DEFAULT_ZONE.zone.name : null;
  DEFAULT_ZONE.zone = name ? (name === 'UTC' ? Object.assign(new FixedZone(0), { name }) : new NamedZone(name)) : null;
  return was;
}

/** The fields of an instant in a time zone: { year, month (0-11), day, hour, minute, second, millis } */
function fieldsAt(ms, zone) {
  const d = new Date(ms + zone.offsetAt(ms));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    millis: d.getUTCMilliseconds()
  };
}

/** The instant of some fields in a time zone (fields out of range roll over, as Java's lenient calendar) */
function instantOf(f, zone) {
  const d = new Date(0);
  d.setUTCFullYear(f.year, f.month, f.day);
  d.setUTCHours(f.hour, f.minute, f.second, f.millis);
  const local = d.getTime();
  // the offset at the instant, which (for a zone with daylight saving) depends on the instant
  let t = local - zone.offsetAt(local);
  t = local - zone.offsetAt(t);
  return t;
}

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** The days in a month (0-11) of a year */
const daysInMonth = (year, month) => (month === 1 && isLeap(year) ? 29 : DAYS_IN_MONTH[month]);

const pad = (n, len) => String(n).padStart(len, '0');

// ---- BaseDateTimeType -------------------------------------------------------------------------

class BaseDateTimeType {
  constructor() {
    /** the instant (ms since 1970, UTC), or null for no value */
    this.time = null;
    this.precision = null;
    this.fractionalSeconds = '';
    /** a FixedZone or DEFAULT_ZONE, or null; Z is zulu */
    this.timeZone = null;
    this.zulu = false;
    /** the text: as it was read, or written again when the value changes */
    this.stringValue = null;
  }

  // ---- what kind --------------------------------------------------------------------------

  /** @abstract */
  getDefaultPrecisionForDatatype() {
    throw new Error('abstract');
  }

  /** @abstract */
  isPrecisionAllowed() {
    throw new Error('abstract');
  }

  /** @abstract */
  fhirType() {
    throw new Error('abstract');
  }

  /** @abstract a new, empty one of the same kind */
  newInstance() {
    throw new Error('abstract');
  }

  isDateTime() {
    return true;
  }

  isPrimitive() {
    return true;
  }

  hasValue() {
    return this.time != null;
  }

  // ---- reading ----------------------------------------------------------------------------

  /** As Java's setValueAsString: read the text (or none), and keep it as the text */
  setValueAsString(theString) {
    this.clearTimeZone();
    this.stringValue = theString;
    this.time = theString == null ? null : this.parse(theString);
  }

  validatePrecision() {
    if (!this.isPrecisionAllowed(this.getPrecision())) {
      throw new DataFormatException(`Invalid date/time string (datatype ${this.constructor.name} does not support ${PRECISION_NAMES[this.getPrecision()]} precision): ${this.primitiveValue()}`);
    }
  }

  clearTimeZone() {
    this.timeZone = null;
    this.zulu = false;
  }

  /** As Java's parse: the instant, setting the precision, fractional seconds and time zone */
  parse(theValue) {
    let value = theValue;
    let fractionalSecondsSet = false;
    if (value.length > 0 && (value.charAt(0) === ' ' || value.charAt(value.length - 1) === ' ')) {
      value = value.trim();
    }
    const length = value.length;
    if (length === 0) {
      return null;
    }
    if (length < 4) {
      this.throwBadDateFormat(value);
    }
    let zone = DEFAULT_ZONE;
    const f = { year: 0, month: 0, day: 1, hour: 0, minute: 0, second: 0, millis: 0 };
    f.year = this.parseIntIn(value, value.substring(0, 4), 0, 9999);
    let precision = TemporalPrecision.YEAR;
    if (length > 4) {
      this.validateCharAtIndexIs(value, 4, '-');
      this.validateLengthIsAtLeast(value, 7);
      f.month = this.parseIntIn(value, value.substring(5, 7), 1, 12) - 1;
      precision = TemporalPrecision.MONTH;
      if (length > 7) {
        this.validateCharAtIndexIs(value, 7, '-');
        this.validateLengthIsAtLeast(value, 10);
        f.day = this.parseIntIn(value, value.substring(8, 10), 1, daysInMonth(f.year, f.month));
        precision = TemporalPrecision.DAY;
        if (length > 10) {
          this.validateLengthIsAtLeast(value, 17);
          this.validateCharAtIndexIs(value, 10, 'T');
          const offsetIdx = this.getOffsetIndex(value);
          let time;
          if (offsetIdx === -1) {
            time = value.substring(11);
          } else {
            time = value.substring(11, offsetIdx);
            this.setTimeZoneFromText(value, value.substring(offsetIdx));
            zone = this.getTimeZone();
          }
          const timeLength = time.length;
          this.validateCharAtIndexIs(value, 13, ':');
          f.hour = this.parseIntIn(value, value.substring(11, 13), 0, 23);
          f.minute = this.parseIntIn(value, value.substring(14, 16), 0, 59);
          precision = TemporalPrecision.MINUTE;
          if (timeLength > 5) {
            this.validateLengthIsAtLeast(value, 19);
            this.validateCharAtIndexIs(value, 16, ':');
            f.second = this.parseIntIn(value, value.substring(17, 19), 0, 60); // (leap seconds)
            precision = TemporalPrecision.SECOND;
            if (timeLength > 8) {
              this.validateCharAtIndexIs(value, 19, '.');
              this.validateLengthIsAtLeast(value, 20);
              let endIndex = this.getOffsetIndex(value);
              if (endIndex === -1) {
                endIndex = value.length;
              }
              let millisString;
              let millis;
              if (endIndex > 23) {
                this.fractionalSeconds = value.substring(20, endIndex);
                fractionalSecondsSet = true;
                millisString = value.substring(20, 23);
                millis = this.parseIntIn(value, millisString, 0, 999);
              } else {
                millisString = value.substring(20, endIndex);
                millis = this.parseIntIn(value, millisString, 0, 999);
                this.fractionalSeconds = millisString;
                fractionalSecondsSet = true;
              }
              if (millisString.length === 1) {
                millis *= 100;
              } else if (millisString.length === 2) {
                millis *= 10;
              }
              f.millis = millis;
              precision = TemporalPrecision.MILLI;
            }
          }
        }
      }
    }
    if (!fractionalSecondsSet) {
      this.fractionalSeconds = '';
    }
    this.precision = precision;
    return instantOf(f, zone);
  }

  /** As Java's parseInt: digits, in range, or a bad date format */
  parseIntIn(theValue, theSubstring, lower, upper) {
    if (!/^[+-]?\d+$/.test(theSubstring)) {
      this.throwBadDateFormat(theValue);
    }
    const n = Number(theSubstring);
    if (n < lower || n > upper) {
      this.throwBadDateFormat(theValue);
    }
    return n;
  }

  getOffsetIndex(value) {
    const plusIndex = value.indexOf('+', 16);
    const minusIndex = value.indexOf('-', 16);
    const zIndex = value.indexOf('Z', 16);
    const retVal = Math.max(plusIndex, minusIndex, zIndex);
    if (retVal === -1) {
      return -1;
    }
    if (retVal - 2 !== plusIndex + minusIndex + zIndex) {
      this.throwBadDateFormat(value);
    }
    return retVal;
  }

  setTimeZoneFromText(theWholeValue, theValue) {
    if (!theValue || !theValue.trim()) {
      this.throwBadDateFormat(theWholeValue);
    } else if (theValue.charAt(0) === 'Z') {
      this.timeZone = null;
      this.zulu = true;
    } else if (theValue.length !== 6) {
      this.throwBadDateFormat(theWholeValue, 'Timezone offset must be in the form "Z", "-HH:mm", or "+HH:mm"');
    } else if (theValue.charAt(3) !== ':' || !(theValue.charAt(0) === '+' || theValue.charAt(0) === '-')) {
      this.throwBadDateFormat(theWholeValue, 'Timezone offset must be in the form "Z", "-HH:mm", or "+HH:mm"');
    } else {
      const h = this.parseIntIn(theWholeValue, theValue.substring(1, 3), 0, 23);
      const m = this.parseIntIn(theWholeValue, theValue.substring(4, 6), 0, 59);
      this.zulu = false;
      this.timeZone = new FixedZone((theValue.charAt(0) === '-' ? -1 : 1) * (h * MILLIS_PER_HOUR + m * MILLIS_PER_MINUTE));
    }
  }

  validateCharAtIndexIs(value, index, ch) {
    if (value.charAt(index) !== ch) {
      this.throwBadDateFormat(value, `Expected character '${ch}' at index ${index} but found ${value.charAt(index)}`);
    }
  }

  validateLengthIsAtLeast(value, length) {
    if (value.length < length) {
      this.throwBadDateFormat(value);
    }
  }

  throwBadDateFormat(value, message) {
    throw new DataFormatException(`Invalid date/time format: "${value}"` + (message ? ': ' + message : ''));
  }

  // ---- what it is -------------------------------------------------------------------------

  getPrecision() {
    return this.precision == null ? this.getDefaultPrecisionForDatatype() : this.precision;
  }

  /** The time zone: GMT for Z; null for none */
  getTimeZone() {
    return this.zulu ? GMT : this.timeZone;
  }

  hasTimezone() {
    return this.getTimeZone() != null;
  }

  isTimeZoneZulu() {
    return this.zulu;
  }

  hasTime() {
    const p = this.precision;
    return p === TemporalPrecision.MINUTE || p === TemporalPrecision.SECOND || p === TemporalPrecision.MILLI;
  }

  /** The zone the fields are read in: the value's own, else the default */
  calendarZone() {
    return this.getTimeZone() || DEFAULT_ZONE;
  }

  fields() {
    return this.time == null ? null : fieldsAt(this.time, this.calendarZone());
  }

  getYear() {
    return this.time == null ? null : this.fields().year;
  }

  /** 0-11, as Java's */
  getMonth() {
    return this.time == null ? null : this.fields().month;
  }

  getDay() {
    return this.time == null ? null : this.fields().day;
  }

  getHour() {
    return this.time == null ? null : this.fields().hour;
  }

  getMinute() {
    return this.time == null ? null : this.fields().minute;
  }

  getSecond() {
    return this.time == null ? null : this.fields().second;
  }

  getMillis() {
    return this.time == null ? null : this.fields().millis;
  }

  /** As Java's getSecondsMilli: seconds.millis, as a float */
  getSecondsMilli() {
    return Math.fround(Number(`${this.getSecond()}.${pad(this.getMillis(), 3)}`));
  }

  /** The text: as read, or as written after a change */
  primitiveValue() {
    return this.stringValue;
  }

  getValueAsString() {
    return this.stringValue;
  }

  /** As Java's fpValue: @ and the text */
  fpValue() {
    return '@' + this.primitiveValue();
  }

  toString() {
    return this.primitiveValue();
  }

  // ---- writing ----------------------------------------------------------------------------

  updateStringValue() {
    this.stringValue = this.time == null ? null : this.encode(this.time, this.getPrecision());
  }

  /** As Java's encode: the value at a precision, in its time zone (with the offset, if it has one) */
  encode(time, precision) {
    if (time == null) {
      return null;
    }
    const zone = this.zulu ? GMT : this.timeZone || DEFAULT_ZONE;
    const f = fieldsAt(time, zone);
    let b = pad(f.year, 4);
    if (precision > TemporalPrecision.YEAR) {
      b += '-' + pad(f.month + 1, 2);
      if (precision > TemporalPrecision.MONTH) {
        b += '-' + pad(f.day, 2);
        if (precision > TemporalPrecision.DAY) {
          b += 'T' + pad(f.hour, 2) + ':' + pad(f.minute, 2);
          if (precision > TemporalPrecision.MINUTE) {
            b += ':' + pad(f.second, 2);
            if (precision > TemporalPrecision.SECOND) {
              b += '.' + this.fractionalSeconds.padEnd(3, '0');
            }
          }
          if (this.zulu) {
            b += 'Z';
          } else if (this.timeZone != null) {
            let offset = this.timeZone.offsetAt(time);
            if (offset >= 0) {
              b += '+';
            } else {
              b += '-';
              offset = Math.abs(offset);
            }
            b += pad(Math.trunc(offset / MILLIS_PER_HOUR), 2) + ':' + pad(Math.trunc((offset % MILLIS_PER_HOUR) / MILLIS_PER_MINUTE), 2);
          }
        }
      }
    }
    return b;
  }

  // ---- changing it ------------------------------------------------------------------------

  setPrecision(precision) {
    if (precision == null) {
      throw new Error('Precision may not be null');
    }
    this.precision = precision;
    this.updateStringValue();
    return this;
  }

  setTimeZoneZulu(zulu) {
    this.zulu = zulu;
    this.timeZone = null;
    this.updateStringValue();
    return this;
  }

  /** A FixedZone or DEFAULT_ZONE */
  setTimeZone(zone) {
    this.timeZone = zone;
    this.zulu = false;
    this.updateStringValue();
    return this;
  }

  /**
   * As Java's setValue(Date, precision): a value with no time zone takes the default; the
   * fractional seconds become the milliseconds; the text is written again
   */
  setValue(time, precision = this.getPrecision()) {
    if (this.getTimeZone() == null) {
      this.setTimeZone(DEFAULT_ZONE);
    }
    this.precision = precision;
    this.fractionalSeconds = '';
    if (time != null) {
      let millis = time % 1000;
      if (millis < 0) {
        millis += 1000;
      }
      this.fractionalSeconds = pad(millis, 3);
    }
    this.time = time;
    this.updateStringValue();
    return this;
  }

  /**
   * As Java's add(field, value), done in the value's own time zone: years and months are
   * calendar arithmetic (the day of the month is kept, or the last day of a shorter month), days
   * keep the time of day, and hours and less add their length
   */
  add(field, value) {
    if (this.time == null) {
      throw new Error('Cannot add to a date/time with no value');
    }
    const zone = this.calendarZone();
    let time;
    switch (field) {
      case CalendarField.YEAR:
      case CalendarField.MONTH: {
        const f = fieldsAt(this.time, zone);
        let months = f.year * 12 + f.month + (field === CalendarField.YEAR ? value * 12 : value);
        const year = Math.floor(months / 12);
        months -= year * 12;
        f.year = year;
        f.month = months;
        f.day = Math.min(f.day, daysInMonth(year, months));
        time = instantOf(f, zone);
        break;
      }
      case CalendarField.DATE: {
        const f = fieldsAt(this.time, zone);
        f.day += value;
        time = instantOf(f, zone);
        break;
      }
      case CalendarField.HOUR:
        time = this.time + value * MILLIS_PER_HOUR;
        break;
      case CalendarField.MINUTE:
        time = this.time + value * MILLIS_PER_MINUTE;
        break;
      case CalendarField.SECOND:
        time = this.time + value * 1000;
        break;
      case CalendarField.MILLISECOND:
        time = this.time + value;
        break;
      default:
        throw new DataFormatException('Unknown field constant: ' + field);
    }
    this.setValue(time, this.getPrecision());
  }

  /** A copy: the same value, precision, time zone and text */
  copy() {
    const c = this.newInstance();
    c.time = this.time;
    c.precision = this.precision;
    c.fractionalSeconds = this.fractionalSeconds;
    c.timeZone = this.timeZone;
    c.zulu = this.zulu;
    c.stringValue = this.stringValue;
    return c;
  }

  // ---- comparing --------------------------------------------------------------------------

  /**
   * As Java's equalsUsingFhirPathRules: true, false, or null (can't tell: one has a time zone and
   * the other doesn't, and they could be the same time; or they're at different precisions)
   */
  equalsUsingFhirPathRules(other) {
    if (this.hasTimezone() !== other.hasTimezone()) {
      return couldBeTheSameTime(this, other) ? null : false;
    }
    const left = this.copy();
    const right = other.copy();
    if (left.hasTimezone() && left.getPrecision() > TemporalPrecision.DAY) {
      left.setTimeZoneZulu(true);
    }
    if (right.hasTimezone() && right.getPrecision() > TemporalPrecision.DAY) {
      right.setTimeZoneZulu(true);
    }
    const i = BaseDateTimeType.compareTimes(left, right, null);
    return i == null ? null : i === 0;
  }

  /** The end of the period the value is at its precision (the next day, for a date) */
  getHighEdge() {
    const result = this.copy();
    switch (this.getPrecision()) {
      case TemporalPrecision.DAY:
        result.add(CalendarField.DATE, 1);
        break;
      case TemporalPrecision.MINUTE:
        result.add(CalendarField.MINUTE, 1);
        break;
      case TemporalPrecision.MONTH:
        result.add(CalendarField.MONTH, 1);
        break;
      case TemporalPrecision.SECOND:
        result.add(CalendarField.SECOND, 1);
        break;
      case TemporalPrecision.YEAR:
        result.add(CalendarField.YEAR, 1);
        break;
      default:
        break;
    }
    return result;
  }

  /**
   * As Java's compareTimes: -1, 0 or 1 field by field (in each value's own time zone), or def when
   * one stops at a precision the other goes past
   */
  static compareTimes(left, right, def) {
    const l = left.fields();
    const r = right.fields();
    const lp = left.getPrecision();
    const rp = right.getPrecision();
    const P = TemporalPrecision;
    const steps = [['year', P.YEAR], ['month', P.MONTH], ['day', P.DAY]];
    for (const [k, p] of steps) {
      if (l[k] < r[k]) {
        return -1;
      } else if (l[k] > r[k]) {
        return 1;
      } else if (lp === p && rp === p) {
        return 0;
      } else if (lp === p || rp === p) {
        return def;
      }
    }
    if (l.hour < r.hour) {
      return -1;
    } else if (l.hour > r.hour) {
      return 1;
    }
    if (l.minute < r.minute) {
      return -1;
    } else if (l.minute > r.minute) {
      return 1;
    } else if (lp === P.MINUTE && rp === P.MINUTE) {
      return 0;
    } else if (lp === P.MINUTE || rp === P.MINUTE) {
      return def;
    }
    if (l.second < r.second) {
      return -1;
    } else if (l.second > r.second) {
      return 1;
    } else if (lp === P.SECOND && rp === P.SECOND) {
      return 0;
    }
    const ls = left.getSecondsMilli();
    const rs = right.getSecondsMilli();
    return ls < rs ? -1 : ls > rs ? 1 : 0;
  }
}

function couldBeTheSameTime(a, b) {
  let lowLeft = a.time;
  let highLeft = a.getHighEdge().time;
  if (!a.hasTimezone()) {
    lowLeft -= 14 * MILLIS_PER_HOUR;
    highLeft += 14 * MILLIS_PER_HOUR;
  }
  let lowRight = b.time;
  let highRight = b.getHighEdge().time;
  if (!b.hasTimezone()) {
    lowRight -= 14 * MILLIS_PER_HOUR;
    highRight += 14 * MILLIS_PER_HOUR;
  }
  return !(highRight < lowLeft || highLeft < lowRight);
}

// ---- DateTimeType, DateType -------------------------------------------------------------------

class DateTimeType extends BaseDateTimeType {
  /**
   * @param {string} [text] - read as Java's new DateTimeType(String) (a precision a date-time
   *   can't have, MINUTE, is an error)
   */
  constructor(text) {
    super();
    if (text !== undefined) {
      this.setValueAsString(text);
      this.validatePrecision();
    }
  }

  /** As Java's DateTimeType(Date, precision, TimeZone.getDefault()) */
  static fromInstant(time, precision, zone = DEFAULT_ZONE) {
    const r = new DateTimeType();
    r.setValue(time, precision);
    r.setTimeZone(zone);
    r.validatePrecision();
    return r;
  }

  /** As Java's DateTimeType.now(): seconds precision, in the default time zone */
  static now(clock = Date.now) {
    return DateTimeType.fromInstant(clock(), TemporalPrecision.SECOND, DEFAULT_ZONE);
  }

  getDefaultPrecisionForDatatype() {
    return TemporalPrecision.SECOND;
  }

  isPrecisionAllowed(p) {
    return p === TemporalPrecision.YEAR || p === TemporalPrecision.MONTH || p === TemporalPrecision.DAY ||
      p === TemporalPrecision.SECOND || p === TemporalPrecision.MILLI;
  }

  fhirType() {
    return 'dateTime';
  }

  newInstance() {
    return new DateTimeType();
  }
}

class DateType extends BaseDateTimeType {
  /** @param {string} [text] - read as Java's new DateType(String) (only YEAR, MONTH or DAY) */
  constructor(text) {
    super();
    if (text !== undefined) {
      this.setValueAsString(text);
      this.validatePrecision();
    }
  }

  /** As Java's DateType(Date, precision) (today(): DAY) */
  static fromInstant(time, precision = TemporalPrecision.DAY) {
    const r = new DateType();
    r.setValue(time, precision);
    r.validatePrecision();
    return r;
  }

  getDefaultPrecisionForDatatype() {
    return TemporalPrecision.DAY;
  }

  isPrecisionAllowed(p) {
    return p === TemporalPrecision.YEAR || p === TemporalPrecision.MONTH || p === TemporalPrecision.DAY;
  }

  fhirType() {
    return 'date';
  }

  newInstance() {
    return new DateType();
  }
}

// ---- TimeType ---------------------------------------------------------------------------------

/** As Java's Utilities.isInteger, for the parts of a time */
const isIntegerText = (s) => /^-?\d+$/.test(s) && s.replace('-', '').length <= 10;
/** As Java's Utilities.isDecimal(s, false, true): leading zeros allowed */
const isDecimalText = (s) => /^[+-]?\d+(\.\d+)?$/.test(s);

/** Java's String.format("%06.3f", a float): the float as a double, rounded half up */
function formatSeconds(seconds) {
  const s = BigDecimal.parse(javaDoubleToString(seconds)).setScale(3, RoundingMode.HALF_UP).toPlainString();
  return s.padStart(6, '0');
}

class TimeType {
  /** @param {string} [value] - the text (hh:mm, hh:mm:ss, hh:mm:ss.fff) */
  constructor(value) {
    this.value = value === undefined ? null : value;
  }

  fhirType() {
    return 'time';
  }

  isPrimitive() {
    return true;
  }

  hasValue() {
    return this.value != null;
  }

  primitiveValue() {
    return this.value;
  }

  getValue() {
    return this.value;
  }

  setValue(v) {
    this.value = v;
    return this;
  }

  fpValue() {
    return '@T' + this.primitiveValue();
  }

  toString() {
    return this.value;
  }

  copy() {
    return new TimeType(this.value);
  }

  getHour() {
    const v = this.value;
    if (v.length < 2 || !isIntegerText(v.substring(0, 2))) {
      return 0;
    }
    return Number(v.substring(0, 2));
  }

  getMinute() {
    const v = this.value;
    if (v.length < 5 || !isIntegerText(v.substring(3, 5))) {
      return 0;
    }
    return Number(v.substring(3, 5));
  }

  /** The seconds, as a Java float */
  getSecond() {
    const v = this.value;
    if (v.length < 8 || !isDecimalText(v.substring(6))) {
      return 0;
    }
    return Math.fround(Number(v.substring(6)));
  }

  getPrecision() {
    const n = this.value.length;
    if (n === 5) {
      return TemporalPrecision.MINUTE;
    }
    if (n === 8) {
      return TemporalPrecision.SECOND;
    }
    if (n > 9) {
      return TemporalPrecision.MILLI;
    }
    return null;
  }

  setPrecision(p) {
    if (p === TemporalPrecision.MINUTE) {
      this.value = this.value.substring(0, 5);
    }
    if (p === TemporalPrecision.SECOND) {
      this.value = this.value.substring(0, 8);
    }
    return this;
  }

  /** As Java's add: the time of day goes round past midnight; the seconds are a float */
  add(field, value) {
    let hours = this.getHour();
    let minutes = this.getMinute();
    let seconds = this.getSecond();
    let hasMillis = this.getPrecision() === TemporalPrecision.MILLI;
    switch (field) {
      case CalendarField.HOUR:
        hours += value;
        break;
      case CalendarField.MINUTE:
        minutes += value;
        break;
      case CalendarField.SECOND:
        seconds = Math.fround(seconds + value);
        break;
      case CalendarField.MILLISECOND:
        seconds = Math.fround(seconds + Math.fround(Math.fround(value) / 1000));
        hasMillis = true;
        break;
      default:
        throw new DataFormatException('Unknown field constant: ' + field);
    }
    if (seconds >= 60) {
      minutes += Math.trunc(Math.trunc(seconds) / 60);
      seconds = Math.fround(seconds % 60);
    } else if (seconds < 0) {
      minutes += Math.trunc(Math.trunc(seconds) / 60) - 1;
      seconds = Math.fround(60 + Math.fround(seconds % 60));
    }
    if (minutes >= 60) {
      hours += Math.trunc(minutes / 60);
      minutes %= 60;
    } else if (minutes < 0) {
      hours += Math.trunc(minutes / 60) - 1;
      minutes = 60 + (minutes % 60);
    }
    if (hours >= 24) {
      hours %= 24;
    } else if (hours < 0) {
      hours = 24 + (hours % 24);
    }
    if (hasMillis) {
      this.value = `${pad(hours, 2)}:${pad(minutes, 2)}:${formatSeconds(seconds)}`;
    } else {
      this.value = `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(Math.trunc(seconds), 2)}`;
    }
  }

  before(other) {
    return this.primitiveValue() < other.primitiveValue();
  }

  after(other) {
    return this.primitiveValue() > other.primitiveValue();
  }
}

// ---- DateTimeUtil -----------------------------------------------------------------------------

/** The value and its time zone: ['2020-01-01T10:00', '+10:00'] */
function splitTimezone(value) {
  if (value.includes('+')) {
    return [value.substring(0, value.indexOf('+')), value.substring(value.indexOf('+'))];
  }
  if (value.includes('-') && value.includes('T') && value.lastIndexOf('-') > value.indexOf('T')) {
    return [value.substring(0, value.lastIndexOf('-')), value.substring(value.lastIndexOf('-'))];
  }
  if (value.includes('Z')) {
    return [value.substring(0, value.indexOf('Z')), value.substring(value.indexOf('Z'))];
  }
  return [value, ''];
}

function dayCount(y, m) {
  switch (m) {
    case 2:
      return (y % 4 === 0) && (y % 400 === 0 || !(y % 100 === 0)) ? '29' : '28';
    case 4: case 6: case 9: case 11:
      return '30';
    case 1: case 3: case 5: case 7: case 8: case 10: case 12:
      return '31';
    default:
      return '30';
  }
}

function applyDatePrecision(v, precision) {
  switch (precision) {
    case 4:
      return v.substring(0, 4);
    case 6:
      return v.substring(0, 7);
    case 8:
      return v.substring(0, 10);
    case 10:
      return v.substring(0, 13);
    case 12:
      return v.substring(0, 16);
    case 14:
      return v.substring(0, 19);
    case 17:
      return v;
    default:
      throw new Error('Unsupported Date precision for boundary operation: ' + precision);
  }
}

function applyTimePrecision(v, precision) {
  switch (precision) {
    case 2:
      return v.substring(0, 2);
    case 4:
      return v.substring(0, 5);
    case 6:
      return v.substring(0, 8);
    case 9:
      return v;
    default:
      throw new Error('Unsupported Time precision for boundary operation: ' + precision);
  }
}

/**
 * The earliest date/time that a date or dateTime could mean, to the given precision (FHIRPath lowBoundary()).
 *
 * The precision is the number of digits, as FHIRPath precision() counts them, not the length of the string:
 * 4 = year, 6 = month, 8 = day, 10 = hour, 12 = minute, 14 = second, 17 = millisecond. Anything else is an error.
 * From the hour on, the answer has a timezone: the one the value has, or the one that makes it earliest
 */
function lowBoundaryForDate(value, precision) {
  const [v, tzIn] = splitTimezone(value);
  let b = v;
  if (b.length === 4) {
    b += '-01';
  }
  if (b.length === 7) {
    b += '-01';
  }
  if (b.length === 10) {
    b += 'T00';
  }
  if (b.length === 13) {
    b += ':00';
  }
  if (b.length === 16) {
    b += ':00';
  }
  if (b.length === 19) {
    b += '.000';
  }
  // (Kiribati's time zone: the earliest anywhere)
  const tz = precision <= 8 ? '' : tzIn || '+14:00';
  return applyDatePrecision(b, precision) + tz;
}

/** The latest date/time that a date or dateTime could mean, to the given precision (digits: see lowBoundaryForDate) */
function highBoundaryForDate(value, precision) {
  const [v, tzIn] = splitTimezone(value);
  let b = v;
  if (b.length === 4) {
    b += '-12';
  }
  if (b.length === 7) {
    b += '-' + dayCount(Number(b.substring(0, 4)), Number(b.substring(5, 7)));
  }
  if (b.length === 10) {
    b += 'T23';
  }
  if (b.length === 13) {
    b += ':59';
  }
  if (b.length === 16) {
    b += ':59';
  }
  if (b.length === 19) {
    b += '.999';
  }
  // (the latest anywhere)
  const tz = precision <= 8 ? '' : tzIn || '-12:00';
  return applyDatePrecision(b, precision) + tz;
}

function lowBoundaryForTime(value, precision) {
  const [v, tz] = splitTimezone(value);
  let b = v;
  if (b.length === 2) {
    b += ':00';
  }
  if (b.length === 5) {
    b += ':00';
  }
  if (b.length === 8) {
    b += '.000';
  }
  return applyTimePrecision(b, precision) + tz;
}

function highBoundaryForTime(value, precision) {
  const [v, tz] = splitTimezone(value);
  let b = v;
  if (b.length === 2) {
    b += ':59';
  }
  if (b.length === 5) {
    b += ':59';
  }
  if (b.length === 8) {
    b += '.999';
  }
  return applyTimePrecision(b, precision) + tz;
}

/** The number of digits in a date or date-time (2020-01: 6) */
function getDatePrecision(value) {
  return splitTimezone(value)[0].replace(/[-T:.]/g, '').length;
}

/** The number of digits in a time (10:00:00.000: 9) */
function getTimePrecision(value) {
  return splitTimezone(value)[0].replace(/[T:.]/g, '').length;
}

const DateTimeUtil = { lowBoundaryForDate, highBoundaryForDate, lowBoundaryForTime, highBoundaryForTime, getDatePrecision, getTimePrecision };

module.exports = {
  TemporalPrecision, PRECISION_NAMES, CalendarField, DataFormatException,
  BaseDateTimeType, DateTimeType, DateType, TimeType, DateTimeUtil,
  FixedZone, NamedZone, DEFAULT_ZONE, GMT, MILLIS_PER_DAY, setDefaultTimeZone
};
