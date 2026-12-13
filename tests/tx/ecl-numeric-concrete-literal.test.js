/**
 * Regression test for ECL concrete numeric literal parsing (`#...`).
 *
 * Non-keyword identifiers (such as `abc`) lex as ECLTokenType.SCTID, so
 * checking `this.match(SCTID, DECIMAL, INTEGER)` after `#` accepted non-numeric
 * concrete literals like `#abc` in attribute equality, relational comparisons,
 * and member filters instead of raising a parse error.
 */

const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');

function parseEcl(expr) {
  const tokens = new ECLLexer(expr).tokenize();
  return new ECLParser(tokens).parse();
}

describe('ECL parser rejects non-numeric concrete literals after #', () => {
  test.each([
    ['attribute equality = #abc', '< 763158003 : 1142135004 = #abc'],
    ['attribute inequality != #abc', '< 763158003 : 1142135004 != #abc'],
    ['attribute greater-than > #abc', '< 763158003 : 1142135004 > #abc'],
    ['attribute greater-or-equal >= #abc', '< 763158003 : 1142135004 >= #abc'],
    ['attribute less-than < #abc', '< 763158003 : 1142135004 < #abc'],
    ['attribute less-or-equal <= #abc', '< 763158003 : 1142135004 <= #abc'],
    ['attribute mixed alphanumeric = #abc123', '< 763158003 : 1142135004 = #abc123'],
    ['member filter = #abc', '^ 447562003 {{ M mapGroup = #abc }}']
  ])('rejects %s', (_label, expr) => {
    expect(() => parseEcl(expr)).toThrow();
  });

  test.each([
    ['attribute integer = #500', '< 763158003 : 1142135004 = #500'],
    ['attribute negative integer = #-5', '< 763158003 : 1142135004 = #-5'],
    ['attribute decimal = #500.5', '< 763158003 : 1142135004 = #500.5'],
    ['attribute relational >= #1.25', '< 763158003 : 1142135004 >= #1.25'],
    ['member filter integer = #1', '^ 447562003 {{ M mapGroup = #1 }}']
  ])('accepts %s', (_label, expr) => {
    expect(() => parseEcl(expr)).not.toThrow();
  });
});
