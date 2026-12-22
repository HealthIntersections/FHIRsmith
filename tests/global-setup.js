//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Runs once, in jest's own process, before any test file. It names the run: the test files run
 * in worker processes that come and go, each loading its modules afresh, so anything that should
 * happen once in a run (tests/helpers/fhir-test-cases.js checking its download against GitHub)
 * is recorded on disk against this name.
 */
module.exports = async function globalSetup() {
  process.env.FHIRSMITH_TEST_RUN = `${Date.now()}-${process.pid}`;
};
