/**
 * Regression test for ISS-22: ECL 2.2 lexer/parser rejects inverted cardinality, repeated
 * history supplements, empty pipe terms, and non-ASCII whitespace.
 */

const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');

function parseEcl(expr) {
  const tokens = new ECLLexer(expr).tokenize();
  return new ECLParser(tokens).parse();
}

describe('ISS-22: ECL 2.2 lexer/parser rejects 4 malformed constructs', () => {
  test.each([
    ['inverted cardinality [5..2]', '<< 38341003 : [5..2] 363698007 = << 123037004'],
    ['repeated {{ + HISTORY-* }}', '<< 763158003 {{ + HISTORY-MIN }} {{ + HISTORY-MAX }}'],
    ['history supplement followed by concept filter', '<< 763158003 {{ + HISTORY-MIN }} {{ C active=1 }}'],
    ['history supplement followed by description filter', '<< 763158003 {{ + HISTORY-MIN }} {{ D term="foo" }}'],
    ['history supplement followed by member filter', '^ 700043003 {{ + HISTORY-MIN }} {{ M active=1 }}'],
    ['history supplement with comma-chained filter', '<< 763158003 {{ + HISTORY-MIN, C active=1 }}'],
    ['empty pipe term ||', '<< 123037004 ||'],
    ['whitespace-only pipe term |   |', '<< 123037004 |   |'],
    ['non-ASCII whitespace NBSP \\u00A0', '<<\u00a073211009']
  ])('rejects %s', (_label, expr) => {
    expect(() => parseEcl(expr)).toThrow();
  });

  test.each([
    ['valid cardinality [1..2]', '<< 38341003 : [1..2] 363698007 = << 123037004'],
    ['valid open cardinality [2..*]', '<< 38341003 : [2..*] 363698007 = << 123037004'],
    ['single {{ + HISTORY-MIN }}', '<< 763158003 {{ + HISTORY-MIN }}'],
    ['concept filter then {{ + HISTORY-MIN }}', '<< 763158003 {{ C active=1 }} {{ + HISTORY-MIN }}'],
    ['member + concept filter then {{ + HISTORY-MIN }}', '^ 700043003 {{ M active=1 }} {{ C active=1 }} {{ + HISTORY-MIN }}'],
    ['non-empty pipe term', '<< 123037004 |Body structure|'],
    ['ASCII whitespace', '<< \t\n 73211009']
  ])('accepts %s', (_label, expr) => {
    expect(() => parseEcl(expr)).not.toThrow();
  });
});
