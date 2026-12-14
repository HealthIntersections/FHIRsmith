/**
 * ECL lexer tests (tx/sct/ecl.js). The ECL evaluation tests that ran over the classic SNOMED CT
 * provider went with it.
 */

const { ECLTokenType, ECLLexer } = require('../../tx/sct/ecl');

describe('ECL Lexer Tests', () => {

  test('should tokenize simple concept reference', async () => {
    const lexer = new ECLLexer('404684003 |Clinical finding|');
    const tokens = lexer.tokenize();

    expect(tokens).toHaveLength(3); // SCTID, TERM, PIPE, EOF
    expect(tokens[0]).toMatchObject({
      type: ECLTokenType.SCTID,
      value: '404684003'
    });
    expect(tokens[1]).toMatchObject({
      type: ECLTokenType.TERM,
      value: 'Clinical finding'
    });
  });

  test('should tokenize constraint operators', async () => {
    const operators = [
      { input: '<', expected: ECLTokenType.DESCENDANT_OF },
      { input: '<!', expected: ECLTokenType.CHILD_OF },
      { input: '<<', expected: ECLTokenType.DESCENDANT_OR_SELF_OF },
      { input: '<<!', expected: ECLTokenType.CHILD_OR_SELF_OF },
      { input: '>', expected: ECLTokenType.ANCESTOR_OF },
      { input: '>>', expected: ECLTokenType.ANCESTOR_OR_SELF_OF },
      { input: '>!', expected: ECLTokenType.PARENT_OF },
      { input: '>>!', expected: ECLTokenType.PARENT_OR_SELF_OF }
    ];

    operators.forEach(({ input, expected }) => {
      const lexer = new ECLLexer(input);
      const tokens = lexer.tokenize();
      expect(tokens[0].type).toBe(expected);
      expect(tokens[0].value).toBe(input);
    });
  });

  test('should tokenize boolean operators and keywords', async () => {
    const lexer = new ECLLexer('AND OR MINUS R');
    const tokens = lexer.tokenize();

    expect(tokens[0].type).toBe(ECLTokenType.AND);
    expect(tokens[1].type).toBe(ECLTokenType.OR);
    expect(tokens[2].type).toBe(ECLTokenType.MINUS);
    expect(tokens[3].type).toBe(ECLTokenType.REVERSE);
  });

  test('should tokenize special characters and punctuation', async () => {
    const lexer = new ECLLexer('(){}[],:=!=<><=>=^*.');
    const tokens = lexer.tokenize();

    const expectedTypes = [
      ECLTokenType.LPAREN,
      ECLTokenType.RPAREN,
      ECLTokenType.LBRACE,
      ECLTokenType.RBRACE,
      ECLTokenType.LBRACKET,
      ECLTokenType.RBRACKET,
      ECLTokenType.COMMA,
      ECLTokenType.COLON,
      ECLTokenType.EQUALS,
      ECLTokenType.NOT_EQUALS,
      ECLTokenType.DESCENDANT_OF,
      ECLTokenType.ANCESTOR_OF,
      ECLTokenType.LTE,
      ECLTokenType.GTE,
      ECLTokenType.MEMBER_OF,
      ECLTokenType.WILDCARD,
      ECLTokenType.DOT,
      ECLTokenType.EOF
    ];

    tokens.forEach((token, index) => {
      if (index < expectedTypes.length - 1) { // Exclude EOF from detailed check
        expect(token.type).toBe(expectedTypes[index]);
      }
    });

    expect(tokens[tokens.length - 1].type).toBe(ECLTokenType.EOF);
  });

  test('should handle numeric literals correctly', async () => {
    // a number with a decimal point is only lexed as one after # (a dotted attribute is A.B)
    const lexer = new ECLLexer('123 -456 #78.9 -12.34');
    const tokens = lexer.tokenize().filter(t => t.type !== ECLTokenType.HASH);

    // With Option 1: all positive digit sequences are treated as SCTIDs
    expect(tokens[0]).toMatchObject({
      type: ECLTokenType.SCTID,
      value: '123'
    });
    // Negative numbers still use the number parsing logic
    expect(tokens[1]).toMatchObject({
      type: ECLTokenType.INTEGER,
      value: '-456'
    });
    // Decimal sequences after #
    expect(tokens[2]).toMatchObject({
      type: ECLTokenType.DECIMAL,
      value: '78.9'
    });
    // Negative decimal
    expect(tokens[3]).toMatchObject({
      type: ECLTokenType.DECIMAL,
      value: '-12.34'
    });
  });

  test('should handle string literals with escaping', async () => {
    const lexer = new ECLLexer('"simple string" "string with \\"quotes\\"" \'single quotes\'');
    const tokens = lexer.tokenize();

    expect(tokens[0]).toMatchObject({
      type: ECLTokenType.STRING,
      value: 'simple string'
    });
    expect(tokens[1]).toMatchObject({
      type: ECLTokenType.STRING,
      value: 'string with "quotes"'
    });
    expect(tokens[2]).toMatchObject({
      type: ECLTokenType.STRING,
      value: 'single quotes'
    });
  });

  test('should handle whitespace correctly', async () => {
    const lexer = new ECLLexer('  \t\n<< \r\n 404684003  \t');
    const tokens = lexer.tokenize();

    expect(tokens).toHaveLength(3); // <<, SCTID, EOF (whitespace ignored)
    expect(tokens[0].type).toBe(ECLTokenType.DESCENDANT_OR_SELF_OF);
    expect(tokens[1].type).toBe(ECLTokenType.SCTID);
  });

  test('should throw error on invalid characters', async () => {
    const lexer = new ECLLexer('404684003 @ invalid');
    expect(() => lexer.tokenize()).toThrow('Unexpected character');
  });

  test('should throw error on unterminated string', async () => {
    const lexer = new ECLLexer('"unterminated string');
    expect(() => lexer.tokenize()).toThrow('Unterminated string');
  });

  test('should throw error on unterminated term', async () => {
    const lexer = new ECLLexer('|unterminated term');
    expect(() => lexer.tokenize()).toThrow('Unterminated term');
  });
});

