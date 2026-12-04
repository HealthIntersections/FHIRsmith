// What tx/cs/cs-rxnorm.js, the RxNorm provider before sqlite-v2, answered on the sqlite-v2 tests'
// fixtures, recorded from it before it was removed (tests/data/rxnorm-v1-answers.json). sqlite-v2
// is held to these answers, as it was held to the provider itself.
//
// A test asks for the answer to what it would have asked the provider, by the same key it was
// recorded under; one that was never recorded is an error, not a pass.

const ANSWERS = require('../data/rxnorm-v1-answers.json');

/**
 * @param {string} suite - the test's name in the recording ('rxnorm-filters', 'cs-ids', 'format-cases', 'filter-text')
 * @param {string} key - what was asked
 * @returns the recorded answer (a fresh copy)
 */
function rxnormV1(suite, key) {
  const answers = ANSWERS[suite];
  if (!answers || !Object.prototype.hasOwnProperty.call(answers, key)) {
    throw new Error(`cs-rxnorm.js's answer to ${key} was not recorded for ${suite} (tests/data/rxnorm-v1-answers.json)`);
  }
  return JSON.parse(JSON.stringify(answers[key]));
}

module.exports = { rxnormV1 };
