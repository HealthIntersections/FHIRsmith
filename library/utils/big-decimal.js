//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Decimal numbers as Java's java.math.BigDecimal has them: an unscaled integer (a BigInt) and a
 * scale, so that the value is unscaled x 10^-scale. 1.50 is (150, 2), and isn't the same as 1.5
 * (15, 1), though they compare equal. The scale is what FHIR and FHIRPath care about: it's how
 * many decimal places a value was written with, and what arithmetic gives (1.50 + 1 is 2.50).
 *
 * Only what the FHIRPath engine (and the Java utilities it uses) needs is here, with Java's names
 * and Java's results: parsing and writing (toString(), with Java's E notation, and
 * toPlainString()), add, subtract, multiply, compareTo, setScale with a rounding mode,
 * stripTrailingZeros, divideToIntegralValue and remainder, and the conversions. Division with a
 * result that doesn't end is not here: the engine does it with the UCUM Decimal, as Java does.
 *
 * javaDoubleToString is Java's Double.toString, which BigDecimal.valueOf(double) uses (and so does
 * Java's DecimalType(double)): 2.0, 1.0E10, 1.0E-5.
 *
 * @module library/utils/big-decimal
 */

const RoundingMode = Object.freeze({
  UP: 'UP',
  DOWN: 'DOWN',
  CEILING: 'CEILING',
  FLOOR: 'FLOOR',
  HALF_UP: 'HALF_UP',
  HALF_DOWN: 'HALF_DOWN',
  HALF_EVEN: 'HALF_EVEN',
  UNNECESSARY: 'UNNECESSARY'
});

/** Java's ArithmeticException */
class ArithmeticException extends Error {
  constructor(message) {
    super(message);
    this.name = 'ArithmeticException';
  }
}

/** Java's NumberFormatException */
class NumberFormatException extends Error {
  constructor(message) {
    super(message);
    this.name = 'NumberFormatException';
  }
}

const NUMBER = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;

const abs = (n) => (n < 0n ? -n : n);
const pow10 = (n) => 10n ** BigInt(n);
const digitCount = (n) => (n === 0n ? 1 : abs(n).toString().length);

const INT_MIN = -2147483648n;
const INT_MAX = 2147483647n;

class BigDecimal {
  /**
   * @param {bigint} unscaled
   * @param {number} scale
   */
  constructor(unscaled, scale = 0) {
    if (typeof unscaled !== 'bigint') {
      throw new TypeError('BigDecimal: the unscaled value must be a BigInt');
    }
    if (!Number.isInteger(scale)) {
      throw new TypeError('BigDecimal: the scale must be an integer');
    }
    this.unscaled = unscaled;
    this.scaleValue = scale;
  }

  /**
   * As Java's new BigDecimal(String): digits, with a decimal point and an exponent if wanted
   * ("1.50", "-0.0", "1E+3", ".5")
   * @param {string} s
   * @returns {BigDecimal}
   * @throws {NumberFormatException}
   */
  static parse(s) {
    const m = typeof s === 'string' ? NUMBER.exec(s) : null;
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) {
      throw new NumberFormatException(`Character array is not a valid decimal number: ${s}`);
    }
    const intPart = m[2];
    const frac = m[3] || '';
    const exp = m[4] !== undefined ? Number(m[4]) : 0;
    if (!Number.isSafeInteger(exp)) {
      throw new NumberFormatException(`Exponent overflow: ${s}`);
    }
    let unscaled = BigInt((intPart + frac) || '0');
    if (m[1] === '-') {
      unscaled = -unscaled;
    }
    const scale = frac.length - exp;
    if (scale > INT_MAX_N || scale < INT_MIN_N) {
      throw new NumberFormatException(`Scale out of range: ${s}`);
    }
    return new BigDecimal(unscaled, scale);
  }

  /** As Java's BigDecimal.valueOf(long) (a number or BigInt that is a whole number) */
  static valueOfLong(n) {
    return new BigDecimal(BigInt(n), 0);
  }

  /** As Java's BigDecimal.valueOf(double): by Double.toString (2.0 has a scale of 1) */
  static valueOf(d) {
    if (!Number.isFinite(d)) {
      throw new NumberFormatException(`Infinite or NaN: ${d}`);
    }
    return BigDecimal.parse(javaDoubleToString(d));
  }

  /** Whether a value is a BigDecimal */
  static isBigDecimal(v) {
    return v instanceof BigDecimal;
  }

  // ---- what it is ---------------------------------------------------------------------------

  scale() {
    return this.scaleValue;
  }

  unscaledValue() {
    return this.unscaled;
  }

  /** The number of digits in the unscaled value (1 for zero) */
  precision() {
    return digitCount(this.unscaled);
  }

  signum() {
    return this.unscaled === 0n ? 0 : this.unscaled < 0n ? -1 : 1;
  }

  // ---- arithmetic ---------------------------------------------------------------------------

  /** The two unscaled values at the larger scale */
  static align(a, b) {
    if (a.scaleValue === b.scaleValue) {
      return [a.unscaled, b.unscaled, a.scaleValue];
    }
    if (a.scaleValue > b.scaleValue) {
      return [a.unscaled, b.unscaled * pow10(a.scaleValue - b.scaleValue), a.scaleValue];
    }
    return [a.unscaled * pow10(b.scaleValue - a.scaleValue), b.unscaled, b.scaleValue];
  }

  /** this + other, at the larger scale */
  add(other) {
    const [a, b, scale] = BigDecimal.align(this, other);
    return new BigDecimal(a + b, scale);
  }

  /** this - other, at the larger scale */
  subtract(other) {
    const [a, b, scale] = BigDecimal.align(this, other);
    return new BigDecimal(a - b, scale);
  }

  /** this x other, at the sum of the scales */
  multiply(other) {
    return new BigDecimal(this.unscaled * other.unscaled, this.scaleValue + other.scaleValue);
  }

  negate() {
    return new BigDecimal(-this.unscaled, this.scaleValue);
  }

  abs() {
    return this.unscaled < 0n ? this.negate() : this;
  }

  /** -1, 0 or 1, by value (1.50 and 1.5 are the same) */
  compareTo(other) {
    const ls = this.signum();
    const rs = other.signum();
    if (ls !== rs) {
      return ls < rs ? -1 : 1;
    }
    if (ls === 0) {
      return 0;
    }
    // by the power of 10 of the leading digit first, so that 1E+999999999 is never written out in full
    const le = this.precision() - this.scaleValue;
    const re = other.precision() - other.scaleValue;
    if (le !== re) {
      return (le < re ? -1 : 1) * ls;
    }
    const [a, b] = BigDecimal.align(this, other);
    return a < b ? -1 : a > b ? 1 : 0;
  }

  /** As Java's equals: the same value and the same scale (1.50 isn't 1.5) */
  equals(other) {
    return other instanceof BigDecimal && this.unscaled === other.unscaled && this.scaleValue === other.scaleValue;
  }

  min(other) {
    return this.compareTo(other) <= 0 ? this : other;
  }

  max(other) {
    return this.compareTo(other) >= 0 ? this : other;
  }

  /**
   * The same value at another scale: more decimal places are zeros; fewer are rounded by the mode
   * (UNNECESSARY, the default, throws if that would lose anything)
   * @param {number} newScale
   * @param {string} [mode] - a RoundingMode
   * @returns {BigDecimal}
   */
  setScale(newScale, mode = RoundingMode.UNNECESSARY) {
    if (newScale === this.scaleValue) {
      return this;
    }
    if (newScale > this.scaleValue) {
      return new BigDecimal(this.unscaled * pow10(newScale - this.scaleValue), newScale);
    }
    return new BigDecimal(divideRounded(this.unscaled, pow10(this.scaleValue - newScale), mode), newScale);
  }

  /** The same value with the trailing zeros taken off the unscaled value (the scale can become negative: 100 is 1E+2) */
  stripTrailingZeros() {
    if (this.unscaled === 0n) {
      return new BigDecimal(0n, 0);
    }
    let u = this.unscaled;
    let scale = this.scaleValue;
    while (u % 10n === 0n) {
      u /= 10n;
      scale--;
    }
    return new BigDecimal(u, scale);
  }

  /**
   * The integer part of this / divisor (truncated towards zero), at the preferred scale
   * this.scale - divisor.scale where that can be had exactly
   * @throws {ArithmeticException} dividing by zero
   */
  divideToIntegralValue(divisor) {
    if (divisor.unscaled === 0n) {
      throw new ArithmeticException('Division by zero');
    }
    // this / divisor = (a x 10^-sa) / (b x 10^-sb) = (a / b) x 10^(sb - sa)
    let num = this.unscaled;
    let den = divisor.unscaled;
    const shift = divisor.scaleValue - this.scaleValue;
    if (shift > 0) {
      num *= pow10(shift);
    } else if (shift < 0) {
      den *= pow10(-shift);
    }
    const q = num / den; // BigInt division truncates towards zero
    const preferred = this.scaleValue - divisor.scaleValue;
    if (preferred >= 0) {
      return new BigDecimal(q * pow10(preferred), preferred);
    }
    // a negative preferred scale: as many trailing zeros as can go, down to it
    let r = new BigDecimal(q, 0);
    while (r.scaleValue > preferred && r.unscaled !== 0n && r.unscaled % 10n === 0n) {
      r = new BigDecimal(r.unscaled / 10n, r.scaleValue - 1);
    }
    return r;
  }

  /** this - this.divideToIntegralValue(divisor) x divisor: it has the sign of this */
  remainder(divisor) {
    return this.subtract(this.divideToIntegralValue(divisor).multiply(divisor));
  }

  // ---- conversions --------------------------------------------------------------------------

  /** The integer part, as a BigInt (truncated towards zero) */
  toBigInt() {
    return this.scaleValue <= 0 ? this.unscaled * pow10(-this.scaleValue) : this.unscaled / pow10(this.scaleValue);
  }

  /**
   * As Java's intValueExact: the value as a number, if it is a whole number that fits Java's int
   * @throws {ArithmeticException}
   */
  intValueExact() {
    const n = this.toBigInt();
    if (this.compareTo(new BigDecimal(n, 0)) !== 0) {
      throw new ArithmeticException('Rounding necessary');
    }
    if (n < INT_MIN || n > INT_MAX) {
      throw new ArithmeticException('Overflow');
    }
    return Number(n);
  }

  /** As Java's longValue: the integer part, wrapped to 64 bits, as a BigInt */
  longValue() {
    return BigInt.asIntN(64, this.toBigInt());
  }

  /** As Java's intValue: the integer part, wrapped to 32 bits */
  intValue() {
    return Number(BigInt.asIntN(32, this.toBigInt()));
  }

  /** The nearest double */
  doubleValue() {
    return Number(this.toString());
  }

  /**
   * As Java's toString: plain (1.50, 0.000001, 100) unless the scale is negative or the number is
   * smaller than 10^-6, which are written with an exponent (1E+2, 1.5E-7)
   */
  toString() {
    const coeff = abs(this.unscaled).toString();
    const sign = this.unscaled < 0n ? '-' : '';
    const adjusted = -this.scaleValue + (coeff.length - 1);
    if (this.scaleValue >= 0 && adjusted >= -6) {
      return sign + plain(coeff, this.scaleValue);
    }
    const mantissa = coeff.length > 1 ? coeff[0] + '.' + coeff.substring(1) : coeff;
    return sign + mantissa + 'E' + (adjusted >= 0 ? '+' : '') + adjusted;
  }

  /** As Java's toPlainString: never an exponent (1E+2 is 100, 1.5E-7 is 0.00000015) */
  toPlainString() {
    const coeff = abs(this.unscaled).toString();
    const sign = this.unscaled < 0n ? '-' : '';
    if (this.scaleValue <= 0) {
      return sign + coeff + (this.unscaled === 0n ? '' : '0'.repeat(-this.scaleValue));
    }
    return sign + plain(coeff, this.scaleValue);
  }

  toJSON() {
    return this.toString();
  }
}

const INT_MAX_N = 2147483647;
const INT_MIN_N = -2147483648;

BigDecimal.ZERO = new BigDecimal(0n, 0);
BigDecimal.ONE = new BigDecimal(1n, 0);
BigDecimal.TEN = new BigDecimal(10n, 0);

/** digits with a decimal point scale places from the right (padding with zeros) */
function plain(coeff, scale) {
  if (scale === 0) {
    return coeff;
  }
  const padded = coeff.length <= scale ? '0'.repeat(scale - coeff.length + 1) + coeff : coeff;
  return padded.substring(0, padded.length - scale) + '.' + padded.substring(padded.length - scale);
}

/** n / d (d > 0), rounded by the mode */
function divideRounded(n, d, mode) {
  const q = n / d;
  const r = n % d;
  if (r === 0n) {
    return q;
  }
  const negative = n < 0n;
  const away = negative ? q - 1n : q + 1n; // the next one away from zero
  const twice = abs(r) * 2n;
  switch (mode) {
    case RoundingMode.UNNECESSARY:
      throw new ArithmeticException('Rounding necessary');
    case RoundingMode.DOWN:
      return q;
    case RoundingMode.UP:
      return away;
    case RoundingMode.CEILING:
      return negative ? q : away;
    case RoundingMode.FLOOR:
      return negative ? away : q;
    case RoundingMode.HALF_UP:
      return twice >= d ? away : q;
    case RoundingMode.HALF_DOWN:
      return twice > d ? away : q;
    case RoundingMode.HALF_EVEN:
      if (twice === d) {
        return q % 2n === 0n ? q : away;
      }
      return twice > d ? away : q;
    default:
      throw new Error(`Unknown rounding mode ${mode}`);
  }
}

/**
 * Java's Double.toString: the shortest digits that identify the double (as JavaScript's), written
 * plainly with at least one decimal place for 10^-3 <= |d| < 10^7 (2.0, 0.001), and otherwise as
 * d.dddEn (1.0E10, 1.234E-5)
 * @param {number} d
 * @returns {string}
 */
function javaDoubleToString(d) {
  if (Number.isNaN(d)) {
    return 'NaN';
  }
  if (d === Infinity) {
    return 'Infinity';
  }
  if (d === -Infinity) {
    return '-Infinity';
  }
  if (d === 0) {
    return Object.is(d, -0) ? '-0.0' : '0.0';
  }
  const sign = d < 0 ? '-' : '';
  const a = Math.abs(d);
  const [mant, expText] = a.toExponential().split('e');
  const digits = mant.replace('.', '');
  const exp = Number(expText);
  if (a >= 1e-3 && a < 1e7) {
    if (exp >= 0) {
      const intPart = digits.length > exp + 1 ? digits.substring(0, exp + 1) : digits + '0'.repeat(exp + 1 - digits.length);
      const fracPart = digits.length > exp + 1 ? digits.substring(exp + 1) : '0';
      return sign + intPart + '.' + fracPart;
    }
    return sign + '0.' + '0'.repeat(-exp - 1) + digits;
  }
  return sign + digits[0] + '.' + (digits.length > 1 ? digits.substring(1) : '0') + 'E' + exp;
}

module.exports = { BigDecimal, RoundingMode, ArithmeticException, NumberFormatException, javaDoubleToString };
