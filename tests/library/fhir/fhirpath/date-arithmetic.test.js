//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// library/fhir/fhirpath/date-arithmetic.js: date/time arithmetic as https://hl7.org/fhirpath/#datetime-arithmetic
// has it. The cases are those of Java's FHIRPathDateArithmeticTests (org.hl7.fhir.utilities), so that the
// two give the same answers. A result of null is no result (empty)

const { add, Kind, DateArithmeticError } = require('../../../../library/fhir/fhirpath/date-arithmetic');
const { BigDecimal } = require('../../../../library/utils/big-decimal');

const D = Kind.DATE;
const DT = Kind.DATETIME;
const T = Kind.TIME;
const KINDS = { D, DT, T };
const ONE = BigDecimal.parse('1');

// kind, value, amount, unit, subtract, expected
const CASES = {
  // the examples in the specification
  specification: [
    [D, '1973-12-25', '7', 'days', false, '1974-01-01'],
    [D, '1973-12-25', '7.9', 'days', false, '1974-01-01'],
    [D, '1973-12-25', '1', 'week', false, '1974-01-01'],
    [D, '2019-03-01', '24', 'months', false, '2021-03-01'],
    [D, '2026-01-31', '1', 'month', false, '2026-02-28'],
    [DT, '2026-01-01T13:00:00', '30', 'minutes', false, '2026-01-01T13:30:00'],
    [DT, '1973-12-25T00:00:00.000+10:00', '42.53', 'seconds', false, '1973-12-25T00:00:42.530+10:00'],
    [D, '1973-12-25', '1', 'd', false, '1973-12-26'],
    [T, '23:30:00', '1', 'hour', false, '00:30:00'],
    [T, '01:00:00', '48', 'hour', false, '01:00:00'],
    [D, '2014', '24', 'months', false, '2016'],
    [D, '2014', '23', 'months', false, '2015'],
    [D, '2016', '365', 'days', false, '2017'],
    [D, '2014', '11', 'months', false, '2014'],
    [D, '2026-02', '5', 'weeks', false, '2026-03'],
    [D, '2026-02', '4', 'weeks', false, '2026-02'],
    [T, '00:30:00', '1', 'hour', true, '23:30:00'],
    [T, '01:00:00', '2', 'hours', true, '23:00:00'],
    [D, '2014', '24', 'months', true, '2012'],
    [D, '2019-03-01', '24', 'months', true, '2017-03-01'],
    [D, '2014', '1', 'month', true, '2014'],
    [D, '2026-02', '1', 'day', true, '2026-02']
  ],
  // the result has the time zone offset of the value, or none: whatever is added, and in whatever unit
  timeZones: [
    [DT, '2018-01-01T10:00:00', '1', 'hour', false, '2018-01-01T11:00:00'],
    [DT, '2018-01-01T10:00:00Z', '1', 'hour', false, '2018-01-01T11:00:00Z'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'hour', false, '2018-01-01T11:00:00+10:00'],
    [DT, '2018-01-01T10:00:00-05:00', '1', 'hour', false, '2018-01-01T11:00:00-05:00'],
    [DT, '2018-01-01T10:00:00+05:30', '1', 'hour', false, '2018-01-01T11:00:00+05:30'],
    [DT, '2018-01-01T10:00:00+14:00', '1', 'hour', false, '2018-01-01T11:00:00+14:00'],
    [DT, '2018-01-01T10:00:00-12:00', '1', 'hour', false, '2018-01-01T11:00:00-12:00'],
    [DT, '2018-01-01T10:00:00+00:00', '1', 'hour', false, '2018-01-01T11:00:00+00:00'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'hour', true, '2018-01-01T09:00:00+10:00'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'year', false, '2019-01-01T10:00:00+10:00'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'month', false, '2018-02-01T10:00:00+10:00'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'week', false, '2018-01-08T10:00:00+10:00'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'day', false, '2018-01-02T10:00:00+10:00'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'minute', false, '2018-01-01T10:01:00+10:00'],
    [DT, '2018-01-01T10:00:00+10:00', '1', 'second', false, '2018-01-01T10:00:01+10:00'],
    [DT, '2018-01-01T10:00:00.000+10:00', '1', 'millisecond', false, '2018-01-01T10:00:00.001+10:00'],
    // across midnight, the end of a month and the end of a year: the offset stays, the date moves
    [DT, '2018-12-31T23:30:00+10:00', '1', 'hour', false, '2019-01-01T00:30:00+10:00'],
    [DT, '2018-01-01T00:30:00-05:00', '1', 'hour', true, '2017-12-31T23:30:00-05:00'],
    [DT, '2018-02-28T23:00:00Z', '2', 'hours', false, '2018-03-01T01:00:00Z'],
    // a day on which clocks change somewhere: a day is a day, and an hour is an hour
    [DT, '2018-03-11T01:30:00-05:00', '1', 'hour', false, '2018-03-11T02:30:00-05:00'],
    [DT, '2018-03-10T12:00:00-05:00', '1', 'day', false, '2018-03-11T12:00:00-05:00'],
    [DT, '2018-10-07T01:30:00+10:00', '24', 'hours', false, '2018-10-08T01:30:00+10:00'],
    [DT, '2018-01-01T10:00+10:00', '90', 'minutes', false, '2018-01-01T11:30+10:00'],
    [DT, '2018-01-01T10:00Z', '1', 'day', false, '2018-01-02T10:00Z']
  ],
  // the result has the precision of the value
  precision: [
    // a quantity in the precision of the value, or less precise than it
    [D, '2014', '1', 'year', false, '2015'],
    [D, '2014-06', '1', 'year', false, '2015-06'],
    [D, '2014-06', '7', 'months', false, '2015-01'],
    [D, '2014-06-15', '1', 'year', false, '2015-06-15'],
    [D, '2014-06-15', '1', 'month', false, '2014-07-15'],
    [DT, '2014-06-15T10', '1', 'day', false, '2014-06-16T10'],
    [DT, '2014-06-15T10', '15', 'hours', false, '2014-06-16T01'],
    [DT, '2014-06-15T10:30', '1', 'hour', false, '2014-06-15T11:30'],
    [DT, '2014-06-15T10:30', '45', 'minutes', false, '2014-06-15T11:15'],
    [DT, '2014-06-15T10:30:15', '50', 'seconds', false, '2014-06-15T10:31:05'],
    [DT, '2014-06-15T10:30:15.250', '800', 'milliseconds', false, '2014-06-15T10:30:16.050'],
    [T, '10', '3', 'hours', false, '13'],
    [T, '10:00', '30', 'minutes', false, '10:30'],
    [T, '10:00', '1', 'hour', false, '11:00'],
    [T, '10:00:00', '30', 'minutes', false, '10:30:00'],
    [T, '10:00:00.000', '30', 'minutes', false, '10:30:00.000'],
    [T, 'T10:00', '30', 'minutes', false, '10:30'],
    // a quantity that is more precise than the value: converted to its precision, and the rest dropped
    [D, '2014', '12', 'months', false, '2015'],
    [D, '2014', '35', 'months', false, '2016'],
    [D, '2014', '364', 'days', false, '2014'],
    [D, '2014', '730', 'days', false, '2016'],
    [D, '2014', '52', 'weeks', false, '2014'],
    [D, '2014', '53', 'weeks', false, '2015'],
    [D, '2014', '23', 'months', true, '2013'],
    [D, '2014', '365', 'days', true, '2013'],
    [D, '2014-06', '29', 'days', false, '2014-06'],
    [D, '2014-06', '30', 'days', false, '2014-07'],
    [D, '2014-06', '61', 'days', false, '2014-08'],
    [D, '2014-06', '30', 'days', true, '2014-05'],
    [DT, '2014', '8760', 'hours', false, '2015'],
    [DT, '2014', '8759', 'hours', false, '2014'],
    [DT, '2014-06', '720', 'hours', false, '2014-07'],
    [DT, '2014-06-15', '23', 'hours', false, '2014-06-15'],
    [DT, '2014-06-15', '24', 'hours', false, '2014-06-16'],
    [DT, '2014-06-15', '1440', 'minutes', false, '2014-06-16'],
    [DT, '2014-06-15T10', '59', 'minutes', false, '2014-06-15T10'],
    [DT, '2014-06-15T10', '60', 'minutes', false, '2014-06-15T11'],
    [DT, '2014-06-15T10:30', '59', 'seconds', false, '2014-06-15T10:30'],
    [DT, '2014-06-15T10:30', '60', 'seconds', false, '2014-06-15T10:31'],
    [DT, '2014-06-15T10:30', '60000', 'milliseconds', false, '2014-06-15T10:31'],
    [T, '10', '59', 'minutes', false, '10'],
    [T, '10', '60', 'minutes', false, '11'],
    [T, '10:30', '59', 'seconds', false, '10:30'],
    [T, '10:30', '120', 'seconds', false, '10:32'],
    [T, '10:30', '60', 'seconds', true, '10:29']
  ],
  // the decimal part of the quantity counts for seconds only
  decimals: [
    [D, '2014-06-15', '1.9', 'years', false, '2015-06-15'],
    [D, '2014-06-15', '1.9', 'months', false, '2014-07-15'],
    [D, '2014-06-15', '1.9', 'weeks', false, '2014-06-28'],
    [D, '2014-06-15', '1.9', 'days', false, '2014-06-16'],
    [D, '2014-06-15', '1.9', 'days', true, '2014-06-14'],
    [DT, '2014-06-15T10:30:00', '1.9', 'hours', false, '2014-06-15T11:30:00'],
    [DT, '2014-06-15T10:30:00', '1.9', 'minutes', false, '2014-06-15T10:31:00'],
    // seconds: the decimals are milliseconds, and the result shows them
    [DT, '2014-06-15T10:30:00', '1.5', 'seconds', false, '2014-06-15T10:30:01.500'],
    [DT, '2014-06-15T10:30:00Z', '1.5', 'seconds', false, '2014-06-15T10:30:01.500Z'],
    [DT, '2014-06-15T10:30:00.0', '1.5', 'seconds', false, '2014-06-15T10:30:01.500'],
    [DT, '2014-06-15T10:30:00.000', '1', 'second', false, '2014-06-15T10:30:01.000'],
    [DT, '2014-06-15T10:30:00.5', '0.5', 'seconds', false, '2014-06-15T10:30:01.0'],
    [DT, '2014-06-15T10:30:00', '0.25', 'seconds', true, '2014-06-15T10:29:59.750'],
    [DT, '2014-06-15T10:30:00', '0.0004', 'seconds', false, '2014-06-15T10:30:00'],
    [DT, '2014-06-15T10:30:00', '500', 'milliseconds', false, '2014-06-15T10:30:00.500'],
    [DT, '2014-06-15T10:30:00', '1000', 'milliseconds', false, '2014-06-15T10:30:01'],
    [DT, '2014-06-15T10:30:00', '1.9', 'milliseconds', false, '2014-06-15T10:30:00.001'],
    [T, '10:30:00', '1.5', 'seconds', false, '10:30:01.500'],
    [T, '10:30:00.250', '250', 'ms', false, '10:30:00.500']
  ],
  // the calendar: the ends of months, leap years, and a Time that wraps around the day
  calendar: [
    [D, '2024-01-31', '1', 'month', false, '2024-02-29'],
    [D, '2023-01-31', '1', 'month', false, '2023-02-28'],
    [D, '2024-02-29', '1', 'year', false, '2025-02-28'],
    [D, '2024-02-29', '4', 'years', false, '2028-02-29'],
    [D, '2024-03-31', '1', 'month', true, '2024-02-29'],
    [D, '2023-12-31', '1', 'day', false, '2024-01-01'],
    [D, '2024-01-01', '1', 'day', true, '2023-12-31'],
    [D, '2024-02-28', '1', 'day', false, '2024-02-29'],
    [D, '2023-02-28', '1', 'day', false, '2023-03-01'],
    [D, '2014-06-15', '0', 'days', false, '2014-06-15'],
    [D, '2014-06-15', '-1', 'days', false, '2014-06-14'],
    [D, '2014-06-15', '-1', 'days', true, '2014-06-16'],
    [D, '2014-06-15', '1', 'wk', false, '2014-06-22'],
    [DT, '2014-06-15T10:30:00', '1', 'h', false, '2014-06-15T11:30:00'],
    [DT, '2014-06-15T10:30:00', '1', 'min', false, '2014-06-15T10:31:00'],
    [DT, '2014-06-15T10:30:00', '1', 's', false, '2014-06-15T10:30:01'],
    [DT, '2014-06-15T10:30:00.000', '1', 'ms', false, '2014-06-15T10:30:00.001'],
    [T, '23:59:59', '1', 'second', false, '00:00:00'],
    [T, '00:00:00', '1', 'second', true, '23:59:59'],
    [T, '12:00', '1440', 'minutes', false, '12:00'],
    [T, '12:00:00', '86400', 'seconds', false, '12:00:00'],
    [T, '23:59:59.999', '1', 'millisecond', false, '00:00:00.000'],
    [T, '10:30:00', '1', 'min', false, '10:31:00']
  ],
  // no result: outside the years 0001 to 9999, a quantity too big to work with, or a value that isn't one
  noResult: [
    [D, '9999-12-31', '1', 'day', false, null],
    [D, '9999', '1', 'year', false, null],
    [D, '0001-01-01', '1', 'day', true, null],
    [D, '0001', '1', 'year', true, null],
    [D, '2014-06-15', '1E16', 'days', false, null],
    [D, '2014-06-15', '1E400', 'days', false, null],
    [D, '2014-06-15', '1E-400', 'days', false, null],
    [DT, '2014-06-15T10:30:00', '1E-400', 'milliseconds', false, null],
    [D, '2014-06-15', '100000000', 'years', false, null],
    [DT, '2014-06-15T10:30:00', '1E16', 'seconds', false, null],
    [D, '2014-13-01', '1', 'day', false, null],
    [D, '2014-02-30', '1', 'day', false, null],
    [D, '20140615', '1', 'day', false, null],
    [D, 'not a date', '1', 'day', false, null],
    [D, '', '1', 'day', false, null],
    [D, null, '1', 'day', false, null],
    [D, '2014-06-15T10:30:00', '1', 'day', false, null],
    [DT, '2014-06-15T25:00:00', '1', 'day', false, null],
    [DT, '2014-06T10:00', '1', 'day', false, null],
    [T, '25:00', '1', 'hour', false, null],
    [T, '10:60', '1', 'hour', false, null],
    [T, '10:30:00Z', '1', 'hour', false, null],
    [T, '1030', '1', 'hour', false, null]
  ]
};

// a Date takes years, months, weeks and days; a Time takes hours, minutes, seconds and milliseconds
const NOT_ALLOWED = [
  ['D', '2014-06-15', 'hours'],
  ['D', '2014-06-15', 'hour'],
  ['D', '2014-06-15', 'h'],
  ['D', '2014-06-15', 'minutes'],
  ['D', '2014-06-15', 'min'],
  ['D', '2014-06-15', 'seconds'],
  ['D', '2014-06-15', 's'],
  ['D', '2014-06-15', 'milliseconds'],
  ['D', '2014-06-15', 'ms'],
  ['D', '2014', 'hours'],
  ['T', '10:30', 'years'],
  ['T', '10:30', 'year'],
  ['T', '10:30', 'months'],
  ['T', '10:30', 'weeks'],
  ['T', '10:30', 'wk'],
  ['T', '10:30', 'days'],
  ['T', '10:30', 'd']
];

for (const [group, cases] of Object.entries(CASES)) {
  describe(`date arithmetic: ${group}`, () => {
    test.each(cases)('%s %s %s %s (subtract: %s)', (kind, value, amount, unit, subtract, expected) => {
      expect(add(kind, value, BigDecimal.parse(amount), unit, subtract)).toBe(expected);
    });
  });
}

describe('date arithmetic: units', () => {
  test.each(NOT_ALLOWED)('%s %s + 1 %s: the type does not take the unit', (k, value, unit) => {
    const kind = KINDS[k];
    for (const subtract of [false, true]) {
      let error = null;
      try {
        add(kind, value, ONE, unit, subtract);
      } catch (e) {
        error = e;
      }
      expect(error).toBeInstanceOf(DateArithmeticError);
      expect(error.reason).toBe('not-allowed');
      expect(error.unit).toBe(unit);
      expect(error.kind).toBe(kind);
    }
  });

  test('the UCUM year and month are definite durations', () => {
    for (const kind of [D, DT, T]) {
      for (const unit of ['a', 'mo']) {
        let error = null;
        try {
          add(kind, '2014-06-15', ONE, unit, false);
        } catch (e) {
          error = e;
        }
        expect(error).toBeInstanceOf(DateArithmeticError);
        expect(error.reason).toBe('definite');
        expect(error.unit).toBe(unit);
      }
    }
  });

  test.each(['mg', '1', '', 'Years', 'DAYS', 'sec', 'y', 'month ', '{tablets}', 'kg/m2', 'constructor', null])('%s is not a unit of time', (unit) => {
    let error = null;
    try {
      add(DT, '2014-06-15T10:30:00', ONE, unit, false);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(DateArithmeticError);
    expect(error.reason).toBe('unknown');
  });

  test('a DateTime takes every unit, at every precision it can have', () => {
    const units = ['year', 'years', 'month', 'months', 'week', 'weeks', 'wk', 'day', 'days', 'd', 'hour', 'hours', 'h',
      'minute', 'minutes', 'min', 'second', 'seconds', 's', 'millisecond', 'milliseconds', 'ms'];
    const values = ['2014', '2014-06', '2014-06-15', '2014-06-15T10', '2014-06-15T10:30', '2014-06-15T10:30:15', '2014-06-15T10:30:15.250',
      '2014-06-15T10:30:15+10:00', '2014-06-15T10:30:15.250Z'];
    for (const value of values) {
      for (const unit of units) {
        expect([value, unit, add(DT, value, BigDecimal.parse('0'), unit, false)]).toEqual([value, unit, value]);
      }
    }
  });
});

describe('date arithmetic: other', () => {
  test('no amount: no result', () => {
    expect(add(D, '2014-06-15', null, 'days', false)).toBeNull();
  });

  test('a leap second is counted as the last second of its minute', () => {
    expect(add(DT, '2016-12-31T23:59:60Z', ONE, 'second', false)).toBe('2017-01-01T00:00:00Z');
    expect(add(T, '23:59:60', ONE, 'minute', false)).toBe('00:00:59');
  });

  test('the answer does not depend on the time zone of the system that works it out', () => {
    const was = process.env.TZ;
    try {
      for (const zone of ['UTC', 'Australia/Sydney', 'America/New_York', 'Asia/Kolkata', 'Pacific/Kiritimati', 'Etc/GMT+12', 'Europe/London']) {
        process.env.TZ = zone;
        expect(add(DT, '2018-01-01T10:00:00', ONE, 'hour', false)).toBe('2018-01-01T11:00:00');
        expect(add(DT, '2018-01-01T10:00:00+10:00', ONE, 'hour', false)).toBe('2018-01-01T11:00:00+10:00');
        expect(add(DT, '2018-03-11T01:30:00-05:00', BigDecimal.parse('2'), 'hours', false)).toBe('2018-03-11T03:30:00-05:00');
        expect(add(DT, '2018-03-25T01:30:00', ONE, 'hour', false)).toBe('2018-03-25T02:30:00');
        expect(add(DT, '2018-10-07T01:30:00', ONE, 'hour', false)).toBe('2018-10-07T02:30:00');
        expect(add(D, '2018-01-01', ONE, 'day', true)).toBe('2017-12-31');
        expect(add(T, '23:30', ONE, 'hour', false)).toBe('00:30');
      }
    } finally {
      if (was === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = was;
      }
    }
  });

  test('a Time moved by more than Java can hold a date for: no result, as in Java', () => {
    expect(add(T, '10:00', BigDecimal.parse('1E15'), 'hours', false)).toBeNull();
    expect(add(T, '10:00', BigDecimal.parse('1E12'), 'hours', false)).toBe('02:00');
  });
});
