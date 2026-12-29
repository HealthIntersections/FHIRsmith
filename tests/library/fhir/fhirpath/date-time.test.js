//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// library/fhir/fhirpath/date-time.js: the Java model's dates, date-times and times, as the
// FHIRPath engine uses them (the expected values are Java's). The default time zone is UTC here
// (as the FHIRPath test sling has it), except where a test says otherwise.

const {
  TemporalPrecision: P, CalendarField: F, DataFormatException, BaseDateTimeType, DateTimeType, DateType, TimeType, DateTimeUtil,
  setDefaultTimeZone
} = require('../../../../library/fhir/fhirpath/date-time');

let savedZone;
beforeAll(() => {
  savedZone = setDefaultTimeZone('UTC');
});
afterAll(() => {
  setDefaultTimeZone(savedZone);
});

/** run with another default time zone */
function inZone(tz, fn) {
  const was = setDefaultTimeZone(tz);
  try {
    return fn();
  } finally {
    setDefaultTimeZone(was);
  }
}

describe('reading', () => {
  test('a date-time keeps its text, and knows its precision, fractional seconds and time zone', () => {
    const dt = new DateTimeType('2015-02-04T14:34:28.123456+10:00');
    expect(dt.primitiveValue()).toBe('2015-02-04T14:34:28.123456+10:00');
    expect(dt.fpValue()).toBe('@2015-02-04T14:34:28.123456+10:00');
    expect(dt.getPrecision()).toBe(P.MILLI);
    expect(dt.fractionalSeconds).toBe('123456');
    expect(dt.hasTimezone()).toBe(true);
    expect([dt.getYear(), dt.getMonth(), dt.getDay(), dt.getHour(), dt.getMinute(), dt.getSecond(), dt.getMillis()]).toEqual([2015, 1, 4, 14, 34, 28, 123]);
    expect(dt.time).toBe(Date.UTC(2015, 1, 4, 4, 34, 28, 123));
    expect(dt.fhirType()).toBe('dateTime');
  });

  test('precisions', () => {
    expect(new DateTimeType('2015').getPrecision()).toBe(P.YEAR);
    expect(new DateTimeType('2015-02').getPrecision()).toBe(P.MONTH);
    expect(new DateTimeType('2015-02-04').getPrecision()).toBe(P.DAY);
    expect(new DateTimeType('2015-02-04T14:34:28Z').getPrecision()).toBe(P.SECOND);
    expect(new DateTimeType('2015-02-04T14:34:28.1Z').getMillis()).toBe(100);
    expect(new DateTimeType('2015-02-04T14:34:28.12Z').getMillis()).toBe(120);
    expect(new DateType('2015-02').getPrecision()).toBe(P.MONTH);
    expect(new DateType('2015-02-04').fhirType()).toBe('date');
  });

  test('a named default time zone (daylight saving), and an unknown one', () => {
    expect(() => setDefaultTimeZone('Nowhere/Special')).toThrow(RangeError);
    const was = setDefaultTimeZone(null);
    try {
      // the process's own: whatever it is, a value is read in it and written back the same
      const dt = new DateTimeType('2015-02-04T10:00:00');
      dt.add(F.HOUR, 0);
      expect(dt.primitiveValue().substring(0, 19)).toBe('2015-02-04T10:00:00');
    } finally {
      setDefaultTimeZone(was);
    }
  });

  test('a value without a time zone is read in the default time zone', () => {
    expect(new DateTimeType('2015-02-04T10:00:00').time).toBe(Date.UTC(2015, 1, 4, 10));
    expect(new DateTimeType('2015-02-04T10:00:00').hasTimezone()).toBe(false);
    inZone('Australia/Melbourne', () => {
      // (daylight saving in February: +11:00)
      expect(new DateTimeType('2015-02-04T10:00:00').time).toBe(Date.UTC(2015, 1, 3, 23));
    });
  });

  test('a precision the type can\'t have: a date-time to the minute, a date with a time', () => {
    expect(() => new DateTimeType('2015-02-04T14:34')).toThrow(DataFormatException);
    expect(() => new DateType('2015-02-04T10:00:00')).toThrow('does not support SECOND precision');
  });

  test('a date-time to the minute, as a literal is made: read to the second, then set to the minute', () => {
    const dt = new DateTimeType('2015-02-04T14:34:00').setPrecision(P.MINUTE);
    expect(dt.primitiveValue()).toBe('2015-02-04T14:34');
    expect(new DateTimeType('2015-02-04T10:00:00Z').setPrecision(P.MINUTE).primitiveValue()).toBe('2015-02-04T10:00Z');
  });

  test.each(['2015-13', '2015-02-30', '201', '2015-02-04T25:00:00', '2015-02-04T10:00:00+1000', '2015/02/04', '2015-02-04T10:00:00+10:00Z', 'abcd'])('not a date: %s', (s) => {
    expect(() => new DateTimeType(s)).toThrow(DataFormatException);
  });

  test('years before 100', () => {
    const d = new DateType('0001-01-01');
    expect(d.getYear()).toBe(1);
    d.add(F.YEAR, 1);
    expect(d.primitiveValue()).toBe('0002-01-01');
  });
});

describe('changing a value writes it again', () => {
  test('to Z', () => {
    expect(new DateTimeType('2015-02-04T14:34:28+10:00').setTimeZoneZulu(true).primitiveValue()).toBe('2015-02-04T04:34:28Z');
  });

  test('adding: in the value\'s own time zone, and the milliseconds become the fractional seconds', () => {
    const add = (s, f, n) => {
      const dt = new DateTimeType(s);
      dt.add(f, n);
      return dt.primitiveValue();
    };
    expect(add('1973-12-25T00:00:00.000+10:00', F.SECOND, 1)).toBe('1973-12-25T00:00:01.000+10:00');
    expect(add('1973-12-25T00:00:00.000+10:00', F.DATE, 7)).toBe('1974-01-01T00:00:00.000+10:00');
    expect(add('1973-12-25T00:00:00.000+10:00', F.MILLISECOND, 10)).toBe('1973-12-25T00:00:00.010+10:00');
    expect(add('1973-12-25T00:00:00.000+10:00', F.MINUTE, 1)).toBe('1973-12-25T00:01:00.000+10:00');
    expect(add('1973-12-25T00:00:00.000+10:00', F.HOUR, 1)).toBe('1973-12-25T01:00:00.000+10:00');
    expect(add('2015-02-04T10:00:00Z', F.HOUR, 1)).toBe('2015-02-04T11:00:00Z');
  });

  test('adding to a value with no time zone gives it the default one', () => {
    const dt = new DateTimeType('2015-02-04T10:00:00');
    dt.add(F.HOUR, 1);
    expect(dt.primitiveValue()).toBe('2015-02-04T11:00:00+00:00');
    inZone('Australia/Melbourne', () => {
      const m = new DateTimeType('2015-02-04T10:00:00');
      m.add(F.HOUR, 1);
      expect(m.primitiveValue()).toBe('2015-02-04T11:00:00+11:00');
    });
  });

  test('dates: days, months and years; a day past the end of a shorter month is its last', () => {
    const add = (s, f, n) => {
      const d = new DateType(s);
      d.add(f, n);
      return d.primitiveValue();
    };
    expect(add('1973-12-25', F.DATE, 7)).toBe('1974-01-01');
    expect(add('1973-12-25', F.MONTH, 1)).toBe('1974-01-25');
    expect(add('1973-12-25', F.YEAR, 1)).toBe('1974-12-25');
    expect(add('2020-01-31', F.MONTH, 1)).toBe('2020-02-29');
    expect(add('2019-01-31', F.MONTH, 1)).toBe('2019-02-28');
    expect(add('2020-02-29', F.YEAR, 1)).toBe('2021-02-28');
    expect(add('2020-03-31', F.MONTH, -1)).toBe('2020-02-29');
    expect(add('2020', F.YEAR, 1)).toBe('2021');
    expect(add('2020-12', F.MONTH, 1)).toBe('2021-01');
  });

  test('adding days keeps the time of day across daylight saving', () => {
    inZone('Australia/Melbourne', () => {
      // daylight saving ended 5 April 2015
      const dt = new DateTimeType('2015-04-04T10:00:00');
      dt.add(F.DATE, 1);
      expect(dt.primitiveValue()).toBe('2015-04-05T10:00:00+10:00');
    });
  });

  test('a copy is its own', () => {
    const a = new DateTimeType('2015-02-04T10:00:00Z');
    const b = a.copy();
    b.add(F.HOUR, 1);
    expect(a.primitiveValue()).toBe('2015-02-04T10:00:00Z');
    expect(b.primitiveValue()).toBe('2015-02-04T11:00:00Z');
    expect(b).toBeInstanceOf(DateTimeType);
  });

  test('now and today', () => {
    const clock = () => Date.UTC(2020, 0, 1, 10, 30, 15, 500);
    expect(DateTimeType.now(clock).primitiveValue()).toBe('2020-01-01T10:30:15+00:00');
    expect(DateType.fromInstant(clock()).primitiveValue()).toBe('2020-01-01');
  });
});

describe('comparing', () => {
  const eq = (a, b) => new DateTimeType(a).equalsUsingFhirPathRules(new DateTimeType(b));

  test('equality by FHIRPath\'s rules: true, false, or null (can\'t tell)', () => {
    expect(eq('2015-02-04T14:34:28+10:00', '2015-02-04T04:34:28Z')).toBe(true);
    expect(eq('2015-02-04T14:34:28+10:00', '2015-02-04T04:34:29Z')).toBe(false);
    expect(eq('2015', '2015')).toBe(true);
    expect(eq('2015-02-04', '2015-02-04T10:00:00')).toBeNull();
    expect(eq('2015-02-04T10:00:00Z', '2015-02-04T10:00:00')).toBeNull();
    expect(eq('2015-02-04T10:00:00Z', '2016-02-04T10:00:00')).toBe(false);
    expect(eq('2015-02-04T10:00:00.5Z', '2015-02-04T10:00:00.500Z')).toBe(true);
  });

  test('compareTimes: field by field, def where one stops short of the other', () => {
    const c = (a, b, def = null) => BaseDateTimeType.compareTimes(new DateTimeType(a), new DateTimeType(b), def);
    expect(c('2015-02-04', '2015-02-05')).toBe(-1);
    expect(c('2016', '2015-12-31')).toBe(1);
    expect(c('2015-02', '2015-02-04')).toBeNull();
    expect(c('2015-02', '2015-02-04', 9)).toBe(9);
    expect(c('2015-02-04T10:00:28.5Z', '2015-02-04T10:00:28.25Z')).toBe(1);
    expect(c('2015-02-04T10:00:28Z', '2015-02-04T10:00:28Z')).toBe(0);
  });
});

describe('times', () => {
  test('the parts, and the precision', () => {
    const t = new TimeType('14:34:28.123');
    expect([t.getHour(), t.getMinute(), t.getSecond()]).toEqual([14, 34, Math.fround(28.123)]);
    expect(t.getPrecision()).toBe(P.MILLI);
    expect(new TimeType('14:34').getPrecision()).toBe(P.MINUTE);
    expect(new TimeType('14:34:28').getPrecision()).toBe(P.SECOND);
    expect(t.fpValue()).toBe('@T14:34:28.123');
    expect(new TimeType('14:34:28.123').setPrecision(P.MINUTE).primitiveValue()).toBe('14:34');
    expect(new TimeType('14:34:28.123').setPrecision(P.SECOND).primitiveValue()).toBe('14:34:28');
  });

  test('adding: round past midnight; a time to the minute comes back to the second', () => {
    const add = (s, f, n) => {
      const t = new TimeType(s);
      t.add(f, n);
      return t.primitiveValue();
    };
    expect(add('23:30', F.MINUTE, 45)).toBe('00:15:00');
    expect(add('10:00:00', F.MILLISECOND, 10)).toBe('10:00:00.010');
    expect(add('10:00:00.500', F.SECOND, 1)).toBe('10:00:01.500');
    expect(add('00:00:30', F.SECOND, -45)).toBe('23:59:45');
    expect(add('22:00:00', F.HOUR, 3)).toBe('01:00:00');
    expect(add('01:00:00', F.HOUR, -3)).toBe('22:00:00');
  });

  test('before and after are by the text', () => {
    expect(new TimeType('10:00').before(new TimeType('10:00:01'))).toBe(true);
    expect(new TimeType('11:00').after(new TimeType('10:59:59.999'))).toBe(true);
  });
});

describe('DateTimeUtil: boundaries and precision', () => {
  test.each([
    ['low', '2014', 17, '2014-01-01T00:00:00.000+14:00'],
    ['high', '2014-02', 17, '2014-02-28T23:59:59.999-12:00'],
    ['high', '2016-02', 8, '2016-02-29'],
    ['high', '1900-02', 8, '1900-02-28'],
    // 10 is the hour and 12 the minute (digits, not the length of the string), with a timezone
    ['high', '2016-02', 10, '2016-02-29T23-12:00'],
    ['low', '2014-03', 10, '2014-03-01T00+14:00'],
    ['low', '2014-03-15T10:30:20+02:00', 12, '2014-03-15T10:30+02:00'],
    ['high', '2014', 12, '2014-12-31T23:59-12:00'],
    ['low', '2014-01-01T08:05+08:00', 17, '2014-01-01T08:05:00.000+08:00'],
    ['low', '2014-06-15', 6, '2014-06'],
    ['high', '2014', 4, '2014']
  ])('%s boundary of %s at %i is %s', (which, value, precision, expected) => {
    const fn = which === 'low' ? DateTimeUtil.lowBoundaryForDate : DateTimeUtil.highBoundaryForDate;
    expect(fn(value, precision)).toBe(expected);
  });

  test('times', () => {
    expect(DateTimeUtil.lowBoundaryForTime('10:30', 9)).toBe('10:30:00.000');
    expect(DateTimeUtil.highBoundaryForTime('10:30:00', 9)).toBe('10:30:00.999');
    // ending at the last digit (core's DateTimeUtil kept the separator after it: 10:30:59.)
    expect(DateTimeUtil.highBoundaryForTime('10:30', 6)).toBe('10:30:59');
    expect(DateTimeUtil.lowBoundaryForTime('10', 4)).toBe('10:00');
    expect(DateTimeUtil.lowBoundaryForTime('10', 2)).toBe('10');
    expect(DateTimeUtil.lowBoundaryForDate('2014-01-01T08:05:00Z', 14)).toBe('2014-01-01T08:05:00Z');
    expect(DateTimeUtil.highBoundaryForDate('2014-01-01T08:05-05:00', 14)).toBe('2014-01-01T08:05:59-05:00');
  });

  test('a precision the boundary doesn\'t support', () => {
    expect(() => DateTimeUtil.lowBoundaryForDate('2014', 5)).toThrow('Unsupported Date precision');
    expect(() => DateTimeUtil.lowBoundaryForDate('2014-03', 7)).toThrow('Unsupported Date precision');
    expect(() => DateTimeUtil.lowBoundaryForTime('10:00', 3)).toThrow('Unsupported Time precision');
  });

  test('precision: the digits', () => {
    expect(DateTimeUtil.getDatePrecision('2014-01-05T10:30:00.000')).toBe(17);
    expect(DateTimeUtil.getDatePrecision('2014-01')).toBe(6);
    expect(DateTimeUtil.getDatePrecision('2014-01-05T10:30+10:00')).toBe(12);
    expect(DateTimeUtil.getTimePrecision('10:30')).toBe(4);
    expect(DateTimeUtil.getTimePrecision('10:30:00.000')).toBe(9);
  });
});
