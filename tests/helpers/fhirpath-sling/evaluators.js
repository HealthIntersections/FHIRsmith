//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The evaluators the FHIRPath test sling (./sling.js) can run, by name, and where each one's known
 * failures are kept. The port of the Java engine joins fhirpath.js here when it can run expressions.
 */

const path = require('path');
const { FhirPathJsEvaluator } = require('./fhirpathjs-evaluator');

const EVALUATORS = {
  'fhirpath.js': () => new FhirPathJsEvaluator()
};

/** The evaluator the jest test runs */
const DEFAULT_EVALUATOR = 'fhirpath.js';

/**
 * The evaluators the jest test holds to their known failures (a test not on the list must pass,
 * and one on it that passes must come off). fhirpath.js isn't: it's only the baseline, and new
 * tests it gets wrong would break the build. The port will be, once it runs expressions
 */
const HELD_TO_KNOWN_FAILURES = new Set();

/** Where an evaluator's known failures are kept */
function knownFailuresFile(name) {
  return path.resolve(__dirname, '..', '..', 'data', 'fhirpath-sling', `known-failures-${name}.json`);
}

module.exports = { EVALUATORS, DEFAULT_EVALUATOR, HELD_TO_KNOWN_FAILURES, knownFailuresFile };
