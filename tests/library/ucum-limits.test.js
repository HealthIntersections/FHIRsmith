/**
 * Limits on the complexity of UCUM units and values, as UcumEssenceService.java has them (a port of
 * its UcumComplexityLimitTests): a short hostile unit - km2000, a chain of Ym24 - used to take
 * minutes of CPU to canonicalise, and $validate-code against a value set with a canonical filter
 * does that to the code it is given. And the grammar mistakes the parser used to accept (A15).
 */

const fs = require('fs');
const path = require('path');
const { UcumService } = require('../../tx/library/ucum-service');
const { Decimal, Pair } = require('../../tx/library/ucum-types');

// (UcumComplexityLimitTests.java also limits the size of decimal values and the time a regex search
// may take; FHIRsmith doesn't give either a request's input - values are JavaScript numbers, and
// nothing searches - so those are not ported)

const repeat = (unit, count, sep) => Array(count).fill(unit).join(sep);

// (Jest can't stop a synchronous loop: a regression shows as a test that takes too long)
function quick(fn, ms = 5000) {
  const t = Date.now();
  const r = fn();
  expect(Date.now() - t).toBeLessThan(ms);
  return r;
}

describe('UCUM complexity limits', () => {
  let ucum;

  beforeAll(() => {
    ucum = new UcumService();
    ucum.init(fs.readFileSync(path.join(__dirname, '../../tx/data/ucum-essence.xml'), 'utf8'));
  });

  function assertRejected(unit) {
    quick(() => {
      expect(() => ucum.getCanonicalUnits(unit)).toThrow();
      expect(ucum.validate(unit)).not.toBeNull();
    });
  }

  test('large exponents', () => {
    assertRejected('km2000000000');
    assertRejected('km100000');
    assertRejected('km400');
    assertRejected('km31');
    assertRejected('km-31');
    assertRejected('km99999999999'); // doesn't fit in an int
    assertRejected('m99999999999999999999');
  });

  test('too many components', () => {
    assertRejected(repeat('Ym', 21, '.'));
    assertRejected(repeat('2', 21, '.'));
  });

  test('total exponent too large', () => {
    assertRejected(repeat('Ym24', 10, '.'));
    assertRejected('Ym30.Ym30.Ym');
    assertRejected(repeat('Ym3', 21, '/'));
  });

  test('nesting too deep', () => {
    assertRejected('(((((((((((m)))))))))))');
  });

  test('realistic units still work', () => {
    quick(() => {
      expect(ucum.validate('10*23')).toBeNull();
      expect(ucum.validate('10*-24')).toBeNull();
      expect(ucum.validate('10*12/L')).toBeNull();
      expect(ucum.getCanonicalUnits('km30')).toBe('m30');
      expect(ucum.getCanonicalUnits('km-30')).toBe('m-30');
      expect(ucum.getCanonicalUnits(repeat('Ym', 20, '.'))).toBe('m20');
      expect(ucum.getCanonicalUnits('Ym30.Ym30')).toBe('m60');
      expect(ucum.getCanonicalUnits('((((((((((m))))))))))')).toBe('m');
    });
  });

  test('too many terms', () => {
    assertRejected(repeat('{a}', 100000, ''));
    assertRejected('m' + repeat('{a}', 100000, ''));
    assertRejected('m' + repeat('/', 100000, '') + 'm');
    assertRejected(repeat('{a}', 51, '.'));
  });

  test('long tokens are cheap', () => {
    quick(() => {
      for (let i = 0; i < 10; i++) {
        expect(ucum.validate(repeat('a', 200000, ''))).not.toBeNull();
        expect(ucum.validate('[' + repeat('a', 200000, '') + ']')).not.toBeNull();
        expect(ucum.validate(repeat('1', 200000, ''))).not.toBeNull();
        expect(ucum.validate('+' + repeat('1', 200000, ''))).not.toBeNull();
      }
      expect(ucum.validate('{' + repeat('a', 1000000, '') + '}')).toBeNull();
    });
  });

  test('validate edge cases', () => {
    expect(ucum.validate(null)).not.toBeNull();
    expect(ucum.validate('{abc')).toContain('unterminated annotation');
    expect(ucum.validate('{aé}')).toContain('non-ascii');
    expect(ucum.validate('{a b}')).toContain("can't contain a space");
    expect(ucum.validate('{a\tb}')).toContain('control characters');
    expect(ucum.validate('{a\u007fb}')).toContain('non-ascii');
    expect(ucum.validate('{a}')).toBeNull();
    expect(ucum.validate('m{a}')).toBeNull();
  });

  test('error messages are short', () => {
    const big = repeat('a', 200000, '');
    for (const u of [big, 'm.' + big, '{' + big]) {
      expect(ucum.validate(u).length).toBeLessThan(500);
    }
  });
});

describe('UCUM grammar (A15)', () => {
  let ucum;

  beforeAll(() => {
    ucum = new UcumService();
    ucum.init(fs.readFileSync(path.join(__dirname, '../../tx/data/ucum-essence.xml'), 'utf8'));
  });

  test('no unit is unity in arithmetic, but not a valid unit', () => {
    expect(ucum.validate('')).not.toBeNull();
    // (as in Java: the canonical form of unity is no units at all - as for '1' and '%')
    expect(ucum.getCanonicalUnits('')).toBe(ucum.getCanonicalUnits('1'));
    expect(ucum.isComparable('', '1')).toBe(true);
    expect(ucum.convert(new Decimal('2'), '', '%').comparesTo(new Decimal('200'))).toBe(0);
    expect(ucum.multiply(new Pair(new Decimal('2'), ''), new Pair(new Decimal('3'), 'm')).getCode()).toBe('m');
    expect(ucum.divideBy(new Pair(new Decimal('2'), ''), new Pair(new Decimal('4'), 's')).getCode()).toBe('s-1');
  });
});
