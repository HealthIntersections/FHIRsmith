/**
 * ECL wild: terms
 *
 * A wild: term is matched by turning its '*'s into ".*". In a native RegExp a
 * pattern with many of them backtracks for a time that grows as the term
 * length to the power of the number of '*'s; the match runs synchronously, so
 * the whole server stalled. Now it is matched without a regex (see
 * wildTermMatcher in tx/sct/ecl.js), in linear time, and a run of '*'s is treated as one.
 */

describe('wildTermMatcher, in the ECL module', () => {
  const { wildTermMatcher } = require('../../tx/sct/ecl');

  test('the matcher the provider uses: anchored, case-insensitive, runs of * as one', async () => {
    expect(wildTermMatcher('*hema*oma')('Subdural HEMATOMA')).toBe(true);
    expect(wildTermMatcher('hema*')('subdural hematoma')).toBe(false);
    expect(wildTermMatcher('a***b')('aXb')).toBe(true);
    expect(wildTermMatcher('exact')('Exact')).toBe(true);
  });
});
