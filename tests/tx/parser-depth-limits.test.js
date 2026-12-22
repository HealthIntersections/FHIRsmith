/**
 * Depth and size limits on the expression parsers (VCL, ECL, SNOMED CT compositional
 * grammar, UCUM).
 *
 * All four are recursive descent, and so is everything that walks what they produce.
 * In node a stack overflow is a catchable RangeError, so none of this could crash the
 * server, but it turned hostile input into a 500 or a misleading error, at a depth
 * that varies with JIT state. Each parser now bounds its input and fails with its own
 * parse error. The tests that matter use input deep enough to overflow, and assert
 * the error is ours and not a RangeError.
 *
 * Also here: the VCL filter list loop that never terminated on an unclosed "{" (a
 * 12-byte request cost ~1.7s of event loop and ~1.5GB of memory).
 */

const fs = require('fs');
const path = require('path');
const { parseVCL, validateVCLExpression, VCLParseException, MAX_VCL_DEPTH } = require('../../vcl/vcl-parser');
const { ECLLexer, ECLParser, ECLValidator, MAX_ECL_DEPTH, MAX_ECL_TERMS, MAX_ECL_LENGTH, MAX_ECL_VALUES } = require('../../tx/sct/ecl');
const { SnomedExpressionParser, MAX_EXPRESSION_DEPTH } = require('../../tx/sct/expressions');
const { MAX_TERMS, MAX_COMPONENTS, MAX_NESTING } = require('../../tx/library/ucum-parsers');
const { UcumService } = require('../../tx/library/ucum-service');

const HOSTILE = 50000;

/** Run fn, and return what it threw (failing the test if it did not throw). */
function thrown(fn) {
  try {
    fn();
  } catch (e) {
    return e;
  }
  throw new Error('expected an error');
}

describe('VCL parser limits', () => {
  // most of these have codes or filters with no system of their own: they're parsed with a default one
  const parse = (vcl) => parseVCL(vcl, null, 'http://example.org/fhir/CodeSystem/vcl');
  const nested = (n) => '(http://x)' + '('.repeat(n) + 'a' + ')'.repeat(n);

  test('an unterminated filter list is a parse error, promptly', () => {
    for (const vcl of ['(http://x){a', '(http://x){', '(http://x){a{b}', '(http://x)x.{a=b']) {
      const start = Date.now();
      const e = thrown(() => parse(vcl));
      expect(e).toBeInstanceOf(VCLParseException);
      expect(Date.now() - start).toBeLessThan(500);
      expect(validateVCLExpression(vcl)).toBe(false);
    }
  });

  test('a terminated filter list still parses', () => {
    expect(() => parse('(http://x){concept<<a}.b')).not.toThrow();
    expect(() => parse('(http://x){a,c}.b')).not.toThrow();
    // ({a} is neither: a list of codes has at least two, and a is not a filter)
    expect(() => parse('(http://x){a}.b')).toThrow(VCLParseException);
  });

  test('nesting up to the limit parses', () => {
    expect(() => parse(nested(MAX_VCL_DEPTH))).not.toThrow();
  });

  test('nesting past the limit is a parse error', () => {
    const e = thrown(() => parse(nested(MAX_VCL_DEPTH + 1)));
    expect(e).toBeInstanceOf(VCLParseException);
    expect(e.message).toMatch(/nests more than/);
  });

  test('hostile nesting is our error, not a RangeError', () => {
    const e = thrown(() => parse(nested(HOSTILE)));
    expect(e).toBeInstanceOf(VCLParseException);
    expect(e.message).toMatch(/nests more than/);
  });

  test('filter lists ({...}) nest too, and count towards the same limit', () => {
    const lists = (n) => 'p^' + '{q^'.repeat(n - 1) + '{x=y' + '}'.repeat(n);
    expect(() => parse(lists(MAX_VCL_DEPTH))).not.toThrow();
    expect(thrown(() => parse(lists(MAX_VCL_DEPTH + 1)))).toBeInstanceOf(VCLParseException);
    expect(thrown(() => parse(lists(HOSTILE)))).toBeInstanceOf(VCLParseException);
  });

  // each of these took quadratic time (or time in proportion to depth times size) at one point
  describe('large expressions take linear time', () => {
    const list = (n, f, sep) => Array.from({ length: n }, (_, i) => f(i)).join(sep);
    const codes = list(100000, i => 'c' + i, ';');
    const big = list(1000, i => 'p=c' + i, ';');

    test('a union of codes', () => {
      expect(parse(codes).compose.include[0].concept.length).toBe(100000);
    });

    test('an intersection of two lists of codes', () => {
      expect(parse(`(${codes}),(${codes})`).compose.include[0].concept.length).toBe(100000);
    });

    test('a union of codes in many systems', () => {
      expect(parse(list(100000, i => `(http://s${i})c${i}`, ';')).compose.include.length).toBe(100000);
    });

    test('nested unions and intersections of filters', () => {
      let s = big;
      for (let i = 0; i < 49; i++) {
        s = `((${s}),q${i}=x);(${big})`;
      }
      expect(parse(s).compose.include.length).toBeGreaterThan(0);
    });

    test('nested intersections in different systems', () => {
      let s = 'a';
      for (let i = 0; i < 99; i++) {
        s = `(http://s${i})a${i},(${s}),(${big})`;
      }
      expect(parse(s).compose.include.length).toBeGreaterThan(0);
    });

    // the same, with no default system: every code and filter has its own (system), and each implicit value set
    // inside another is checked for one
    const bigScoped = `(http://b)(${big})`;

    test('nested unions and intersections of filters, with no default system', () => {
      let s = bigScoped;
      for (let i = 0; i < 49; i++) {
        s = `((${s}),(http://q)q${i}=x);(${bigScoped})`;
      }
      expect(parseVCL(s).compose.include.length).toBeGreaterThan(0);
    });

    test('nested intersections in different systems, with no default system', () => {
      let s = '(http://x)a';
      for (let i = 0; i < 99; i++) {
        s = `(http://s${i})a${i},(${s}),(${bigScoped})`;
      }
      expect(parseVCL(s).compose.include.length).toBeGreaterThan(0);
    });
  });
});

describe('ECL parser limits', () => {
  const parse = (s) => new ECLParser(new ECLLexer(s).tokenize()).parse();
  const parens = (n) => '('.repeat(n) + '< 404684003' + ')'.repeat(n);
  const chain = (n, op) => Array(n).fill('< 404684003').join(` ${op} `);
  const refinements = (n) => '404684003 : ' + '363698007 = ( 404684003 : '.repeat(n) + '363698007 = 404684003' + ' )'.repeat(n);

  test('ordinary nesting parses', () => {
    expect(() => parse(parens(MAX_ECL_DEPTH - 1))).not.toThrow();
    expect(() => parse(refinements(10))).not.toThrow();
    expect(() => parse('404684003 : ' + '( '.repeat(50) + '363698007 = 404684003' + ' )'.repeat(50))).not.toThrow();
  });

  test('nesting past the limit is a parse error', () => {
    expect(thrown(() => parse(parens(MAX_ECL_DEPTH))).message).toMatch(/nests more than/);
  });

  // the most of a hostile shape that fits in MAX_ECL_LENGTH (longer is refused before it is parsed)
  const most = (make) => {
    const step = make(1).length - make(0).length;
    const ecl = make(Math.floor((MAX_ECL_LENGTH - make(0).length) / step));
    expect(ecl.length).toBeLessThanOrEqual(MAX_ECL_LENGTH);
    return ecl;
  };

  test('hostile nesting is our error, not a RangeError', () => {
    for (const make of [
      parens,
      refinements,
      (n) => '404684003 : ' + '( '.repeat(n) + '363698007 = 404684003' + ' )'.repeat(n),
      (n) => '404684003 : { ' + '( '.repeat(n) + '363698007 = 404684003' + ' )'.repeat(n) + ' }',
      (n) => '^ ( '.repeat(n) + '404684003' + ' )'.repeat(n)
    ]) {
      const ecl = most(make);
      const e = thrown(() => parse(ecl));
      expect(e).not.toBeInstanceOf(RangeError);
      expect(e.message).toMatch(/nests more than/);
    }
  });

  test('a compound chain up to the term limit parses', () => {
    // (MINUS doesn't chain without brackets: an exclusion has one expression on each side)
    for (const op of ['OR', 'AND']) {
      expect(() => parse(chain(MAX_ECL_TERMS, op))).not.toThrow();
    }
  });

  test('a compound chain past the term limit is a parse error', () => {
    expect(thrown(() => parse(chain(MAX_ECL_TERMS + 1, 'OR'))).message).toMatch(/more than \d+ terms/);
  });

  test('a hostile compound chain is our error - it parses iteratively but builds a left-deep tree', () => {
    const e = thrown(() => parse(most((n) => chain(n + 1, 'OR'))));
    expect(e).not.toBeInstanceOf(RangeError);
    expect(e.message).toMatch(/more than \d+ terms/);
  });

  test('a tree at the term limit is safe for a recursive walker', () => {
    const ast = parse(chain(MAX_ECL_TERMS, 'OR'));
    expect(() => JSON.stringify(ast)).not.toThrow();
  });

  test('an expression is at most 64KB long', () => {
    expect(MAX_ECL_LENGTH).toBe(65536);
    const pad = (n) => '< 404684003' + ' '.repeat(n - '< 404684003'.length);
    expect(() => parse(pad(MAX_ECL_LENGTH))).not.toThrow();
    expect(thrown(() => parse(pad(MAX_ECL_LENGTH + 1))).message).toMatch(/longer than 65536 characters/);
    // refused before it is read: a long expression that would also fail for other reasons
    expect(thrown(() => new ECLLexer('@'.repeat(MAX_ECL_LENGTH + 1))).message).toMatch(/longer than/);
    // and the validator reports it as a parse failure
    const r = new ECLValidator(null).validateSyntax(pad(MAX_ECL_LENGTH + 1));
    expect(r.success).toBe(false);
    expect(r.errors[0]).toMatch(/longer than/);
  });

  test('a string value set has at most MAX_ECL_VALUES values', () => {
    const values = (n) => Array.from({ length: n }, (_, i) => `"A${i}"`).join(' ');
    const member = (n) => `^ 447562003 {{ M mapTarget = (${values(n)}) }}`;
    const ast = parse(member(MAX_ECL_VALUES));
    expect(JSON.stringify(ast)).toContain(`"A${MAX_ECL_VALUES - 1}"`);
    expect(thrown(() => parse(member(MAX_ECL_VALUES + 1))).message).toMatch(new RegExp(`more than ${MAX_ECL_VALUES} values`));
    // and in a description term filter
    expect(thrown(() => parse(`< 404684003 {{ term = (${values(MAX_ECL_VALUES + 1)}) }}`)).message).toMatch(/values/);
  });

  test('#546: token, dialect and acceptability sets have at most MAX_ECL_VALUES values too', () => {
    const many = (n, v) => Array.from({ length: n }, (_, i) => v(i)).join(' ');
    const sets = {
      language: (n) => `< 404684003 {{ language = (${many(n, () => 'en')}) }}`,
      type: (n) => `< 404684003 {{ type = (${many(n, () => 'syn')}) }}`,
      id: (n) => `< 404684003 {{ id = (${many(n, (i) => String(1000000 + i))}) }}`,
      dialect: (n) => `< 404684003 {{ dialect = (${many(n, () => 'en-us')}) }}`,
      dialectId: (n) => `< 404684003 {{ dialectId = (${many(n, () => '900000000000509007')}) }}`,
      acceptability: (n) => `< 404684003 {{ dialect = en-us (${many(n, () => 'prefer')}) }}`,
    };
    for (const [name, ecl] of Object.entries(sets)) {
      let ok = null;
      try {
        parse(ecl(MAX_ECL_VALUES));
      } catch (e) {
        ok = e.message;
      }
      expect([name, ok]).toEqual([name, null]);
      expect([name, thrown(() => parse(ecl(MAX_ECL_VALUES + 1))).message]).toEqual([name, expect.stringMatching(new RegExp(`more than ${MAX_ECL_VALUES} values`))]);
    }
  });
});

describe('SNOMED CT expression parser limits', () => {
  const parse = (s) => new SnomedExpressionParser().parse(s);
  const nested = (n) => '404684003 : ' + '363698007 = ( 404684003 : '.repeat(n) + '363698007 = 404684003' + ' )'.repeat(n);

  test('nesting up to the limit parses', () => {
    expect(() => parse(nested(MAX_EXPRESSION_DEPTH))).not.toThrow();
  });

  test('nesting past the limit is a parse error', () => {
    expect(thrown(() => parse(nested(MAX_EXPRESSION_DEPTH + 1))).message).toMatch(/nests more than/);
  });

  test('hostile nesting is our error, not a RangeError', () => {
    const e = thrown(() => parse(nested(HOSTILE)));
    expect(e).not.toBeInstanceOf(RangeError);
    // (at this size the expression is past the length limit too, which is checked first)
    expect(e.message).toMatch(/nests more than|longer than 100000 characters/);
  });

  test('the parser is reusable after a depth error', () => {
    const parser = new SnomedExpressionParser();
    expect(() => parser.parse(nested(HOSTILE))).toThrow();
    expect(() => parser.parse(nested(5))).not.toThrow();
  });
});

describe('UCUM parser limits', () => {
  let ucum;

  beforeAll(() => {
    ucum = new UcumService();
    ucum.init(fs.readFileSync(path.join(__dirname, '../../tx/data/ucum-essence.xml'), 'utf8'));
  });

  const product = (n) => Array(n).fill('m').join('.');

  // the limits are UcumEssenceService.java's (ExpressionParser): see ucum-limits.test.js
  const LIMIT = /too complex|Too many components|nested too deeply|unexpected token/;

  test('ordinary units are untouched', () => {
    expect(ucum.validate('kg.m2/s2')).toBeNull();
    expect(ucum.validate('('.repeat(MAX_NESTING) + 'm' + ')'.repeat(MAX_NESTING))).toBeNull();
    expect(ucum.validate(product(MAX_COMPONENTS))).toBeNull();
  });

  test('a unit past the term limit is invalid', () => {
    expect(ucum.validate(Array(MAX_TERMS + 1).fill('{a}').join('.'))).toMatch(/too complex/);
  });

  test('hostile units are our error, not a RangeError', () => {
    for (const unit of [product(HOSTILE), '('.repeat(HOSTILE) + 'm' + ')'.repeat(HOSTILE), '/'.repeat(HOSTILE) + 'm',
      Array(HOSTILE).fill('{a}').join('.')]) {
      expect(ucum.validate(unit)).toMatch(LIMIT);
      const e = thrown(() => ucum.getCanonicalUnits(unit));
      expect(e).not.toBeInstanceOf(RangeError);
      expect(e.message).toMatch(LIMIT);
    }
  });
});
