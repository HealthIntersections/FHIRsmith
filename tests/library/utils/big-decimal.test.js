//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// library/utils/big-decimal.js: java.math.BigDecimal's results (the expected values are Java's).

const { BigDecimal, RoundingMode, ArithmeticException, NumberFormatException, javaDoubleToString } = require('../../../library/utils/big-decimal');

const d = (s) => BigDecimal.parse(s);

describe('reading and writing', () => {
  test.each([
    // text, toString, toPlainString, scale, precision
    ['1.50', '1.50', '1.50', 2, 3],
    ['-0.0', '0.0', '0.0', 1, 1],
    ['0', '0', '0', 0, 1],
    ['1E+3', '1E+3', '1000', -3, 1],
    ['1e3', '1E+3', '1000', -3, 1],
    ['0.0000001', '1E-7', '0.0000001', 7, 1],
    ['0.000001', '0.000001', '0.000001', 6, 1],
    ['123.4E-10', '1.234E-8', '0.00000001234', 11, 4],
    ['-1.5E+10', '-1.5E+10', '-15000000000', -9, 2],
    ['.5', '0.5', '0.5', 1, 1],
    ['5.', '5', '5', 0, 1],
    ['+12', '12', '12', 0, 2],
    ['007', '7', '7', 0, 1],
    ['0E+2', '0E+2', '0', -2, 1],
    ['1.000000000000000000000000000001', '1.000000000000000000000000000001', '1.000000000000000000000000000001', 30, 31]
  ])('%s', (text, str, plainStr, scale, precision) => {
    const v = d(text);
    expect(v.toString()).toBe(str);
    expect(v.toPlainString()).toBe(plainStr);
    expect(v.scale()).toBe(scale);
    expect(v.precision()).toBe(precision);
  });

  test.each(['', 'abc', '1.2.3', 'e5', '+', '.', '1e', '1 ', null])('not a number: %p', (text) => {
    expect(() => BigDecimal.parse(text)).toThrow(NumberFormatException);
  });

  test('valueOf: a double, by Double.toString', () => {
    expect(BigDecimal.valueOf(2).toString()).toBe('2.0');
    expect(BigDecimal.valueOf(0.1).toString()).toBe('0.1');
    expect(BigDecimal.valueOf(1e10).toString()).toBe('1.0E+10');
    expect(BigDecimal.valueOf(Math.sqrt(2)).toString()).toBe('1.4142135623730951');
    expect(() => BigDecimal.valueOf(NaN)).toThrow(NumberFormatException);
    expect(BigDecimal.valueOfLong(12).toString()).toBe('12');
    expect(BigDecimal.valueOfLong(12n).scale()).toBe(0);
  });
});

describe('arithmetic', () => {
  test('add, subtract, multiply: the scale of the result', () => {
    expect(d('1.50').add(d('1')).toString()).toBe('2.50');
    expect(d('1.50').subtract(d('0.5')).toString()).toBe('1.00');
    expect(d('1.5').multiply(d('1.5')).toString()).toBe('2.25');
    expect(d('0.1').multiply(d('0.1')).toString()).toBe('0.01');
    expect(d('1E+2').add(d('1')).toString()).toBe('101');
    expect(d('2').negate().toString()).toBe('-2');
    expect(d('-2.0').abs().toString()).toBe('2.0');
  });

  test('compareTo is by value; equals is by value and scale', () => {
    expect(d('1.50').compareTo(d('1.5'))).toBe(0);
    expect(d('1.50').equals(d('1.5'))).toBe(false);
    expect(d('1.50').equals(d('1.50'))).toBe(true);
    expect(d('-1').compareTo(d('0.5'))).toBe(-1);
    expect(d('1E+2').compareTo(d('99.9'))).toBe(1);
    expect(d('2').min(d('1.5')).toString()).toBe('1.5');
    expect(d('2').max(d('1.5')).toString()).toBe('2');
    expect([d('-3').signum(), d('0.00').signum(), d('3').signum()]).toEqual([-1, 0, 1]);
  });

  test.each([
    ['2.345', 2, RoundingMode.HALF_UP, '2.35'],
    ['-2.345', 2, RoundingMode.HALF_UP, '-2.35'],
    ['2.344', 2, RoundingMode.HALF_UP, '2.34'],
    ['2.5', 0, RoundingMode.HALF_EVEN, '2'],
    ['3.5', 0, RoundingMode.HALF_EVEN, '4'],
    ['2.5', 0, RoundingMode.HALF_DOWN, '2'],
    ['2.6', 0, RoundingMode.HALF_DOWN, '3'],
    ['-1.1', 0, RoundingMode.FLOOR, '-2'],
    ['-1.1', 0, RoundingMode.CEILING, '-1'],
    ['1.1', 0, RoundingMode.UP, '2'],
    ['-1.9', 0, RoundingMode.DOWN, '-1'],
    ['1.1', 3, RoundingMode.UNNECESSARY, '1.100'],
    ['1.100', 1, RoundingMode.UNNECESSARY, '1.1'],
    ['1E+2', 0, RoundingMode.UNNECESSARY, '100']
  ])('setScale(%s, %i, %s) is %s', (v, scale, mode, expected) => {
    expect(d(v).setScale(scale, mode).toString()).toBe(expected);
  });

  test('setScale that would lose digits, without a rounding mode', () => {
    expect(() => d('1.1').setScale(0)).toThrow(ArithmeticException);
  });

  test('stripTrailingZeros', () => {
    expect(d('100').stripTrailingZeros().toString()).toBe('1E+2');
    expect(d('1.500').stripTrailingZeros().toString()).toBe('1.5');
    expect(d('0.000').stripTrailingZeros().toString()).toBe('0');
    expect(d('-12.0').stripTrailingZeros().toString()).toBe('-12');
  });

  test('divideToIntegralValue and remainder: truncated, the remainder with the sign of the dividend', () => {
    expect(d('5.5').divideToIntegralValue(d('0.7')).toString()).toBe('7');
    expect(d('5.50').divideToIntegralValue(d('0.7')).toString()).toBe('7.0');
    expect(d('-5.5').divideToIntegralValue(d('0.7')).toString()).toBe('-7');
    expect(d('5.5').remainder(d('0.7')).toString()).toBe('0.6');
    expect(d('5.50').remainder(d('0.7')).toString()).toBe('0.60');
    expect(d('-5.5').remainder(d('0.7')).toString()).toBe('-0.6');
    expect(d('1.0').remainder(d('1')).toString()).toBe('0.0');
    expect(d('7').remainder(d('-2')).toString()).toBe('1');
    expect(d('100').divideToIntegralValue(d('0.5')).compareTo(d('200'))).toBe(0);
    expect(() => d('1').divideToIntegralValue(d('0.0'))).toThrow(ArithmeticException);
  });
});

describe('conversions', () => {
  test('intValueExact: a whole number that fits Java\'s int', () => {
    expect(d('7').intValueExact()).toBe(7);
    expect(d('7.00').intValueExact()).toBe(7);
    expect(d('-2147483648').intValueExact()).toBe(-2147483648);
    expect(() => d('7.5').intValueExact()).toThrow('Rounding necessary');
    expect(() => d('2147483648').intValueExact()).toThrow('Overflow');
  });

  test('longValue, intValue (truncated, wrapped), doubleValue', () => {
    expect(d('-7.9').longValue()).toBe(-7n);
    expect(d('9223372036854775808').longValue()).toBe(-9223372036854775808n);
    expect(d('2147483648').intValue()).toBe(-2147483648);
    expect(d('1.5E+3').doubleValue()).toBe(1500);
    expect(d('1E+2').toBigInt()).toBe(100n);
  });
});

describe('Java\'s Double.toString', () => {
  test.each([
    [2, '2.0'],
    [0.001, '0.001'],
    [0.0001, '1.0E-4'],
    [1e7, '1.0E7'],
    [1234567, '1234567.0'],
    [123.456, '123.456'],
    [-0.5, '-0.5'],
    [0, '0.0'],
    [-0, '-0.0'],
    [1e21, '1.0E21'],
    [1.5e-5, '1.5E-5'],
    [1.23456789e10, '1.23456789E10'],
    [Math.sqrt(2), '1.4142135623730951'],
    [NaN, 'NaN'],
    [Infinity, 'Infinity'],
    [-Infinity, '-Infinity']
  ])('%p is %s', (v, expected) => {
    expect(javaDoubleToString(v)).toBe(expected);
  });
});
