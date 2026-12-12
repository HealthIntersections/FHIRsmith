//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The evaluators the FHIRPath test sling (./sling.js) can run, by name, and where each one's known
 * failures are kept. fhirpath.js is the baseline; port is the port of the Java engine.
 */

const path = require('path');
const { FhirPathJsEvaluator } = require('./fhirpathjs-evaluator');
const { PortEvaluator } = require('./port-evaluator');

const EVALUATORS = {
  'fhirpath.js': () => new FhirPathJsEvaluator(),
  port: () => new PortEvaluator()
};

/** The evaluator the jest test runs: the port of the Java engine */
const DEFAULT_EVALUATOR = 'port';

/**
 * The evaluators the jest test holds to their known failures (a test not on the list must pass,
 * and one on it that passes must come off). fhirpath.js isn't: it's only the baseline, and new
 * tests it gets wrong would break the build. The port is: each step of the porting takes tests off
 * its list
 */
const HELD_TO_KNOWN_FAILURES = new Set(['port']);

/** Where an evaluator's known failures are kept */
function knownFailuresFile(name) {
  return path.resolve(__dirname, '..', '..', 'data', 'fhirpath-sling', `known-failures-${name}.json`);
}

module.exports = { EVALUATORS, DEFAULT_EVALUATOR, HELD_TO_KNOWN_FAILURES, knownFailuresFile };
