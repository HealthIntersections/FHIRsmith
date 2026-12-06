/**
 * Regression test for ISS-08: preserve non-BMP UTF-16 surrogate pairs in VCL and SNOMED SCG errors.
 */

const { parseVCL } = require('../../vcl/vcl-parser');
const { SnomedExpressionParser } = require('../../tx/sct/expressions');

describe('ISS-08: non-BMP UTF-16 surrogate pair safety in VCL and SNOMED SCG parsers', () => {
  test('VCL lexer error preserves full astral character without lone surrogate escapes', () => {
    let msg = '';
    try {
      parseVCL('😀');
    } catch (e) {
      msg = e.message;
    }
    expect(msg).toContain('😀');
    expect(JSON.stringify({ msg })).not.toMatch(/\\ud[89a-f][0-9a-f]{2}/i);
  });

  test('SNOMED SCG parser error preserves full astral character and safe snippet without lone surrogates', () => {
    const parser = new SnomedExpressionParser();
    let msg = '';
    try {
      parser.parse('🩺-test-🧬');
    } catch (e) {
      msg = e.message;
    }
    expect(msg).toContain('🩺');
    expect(JSON.stringify({ msg })).not.toMatch(/\\ud[89a-f][0-9a-f]{2}/i);

    const longStr = 'a'.repeat(199) + '🩺';
    let longMsg = '';
    try {
      parser.parse(longStr);
    } catch (e) {
      longMsg = e.message;
    }
    expect(JSON.stringify({ longMsg })).not.toMatch(/\\ud[89a-f][0-9a-f]{2}/i);
  });
});
