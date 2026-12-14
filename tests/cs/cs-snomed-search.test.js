// SNOMED CT search filter tokenising (tx/sct/text-index.js)

const { filterTokens, tokenize } = require('../../tx/sct/text-index');

describe('SNOMED text search', () => {

  describe('filter tokenising', () => {
    test('splits on non-alphanumerics and lower-cases', () => {
      expect(tokenize('Fracture of shaft-of tibia (disorder)')).toEqual(
          ['fracture', 'of', 'shaft', 'of', 'tibia', 'disorder']);
    });

    test('drops stop words', () => {
      expect(filterTokens('fracture of the T6 a')).toEqual(['fracture', 't6']);
    });

    test('keeps single letters and digits (they match whole words)', () => {
      expect(filterTokens('hepatitis b')).toEqual(['hepatitis', 'b']);
    });

    test('keeps stop words when the filter is nothing else', () => {
      expect(filterTokens('of the')).toEqual(['of', 'the']);
    });

    test('drops duplicate tokens', () => {
      expect(filterTokens('right right lymph node')).toEqual(['right', 'lymph', 'node']);
    });

    test('a stop word alone is kept', () => {
      expect(filterTokens('a')).toEqual(['a']);
    });
  });
});
