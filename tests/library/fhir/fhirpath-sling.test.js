//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The fhir-test-cases FHIRPath suite (R6), through the test sling (tests/helpers/fhirpath-sling),
// against the default evaluator (tests/helpers/fhirpath-sling/evaluators.js). An evaluator that is
// held to its known failures (HELD_TO_KNOWN_FAILURES; the list is
// tests/data/fhirpath-sling/known-failures-<evaluator>.json) must pass every test that isn't on the
// list (or skip it, with a reason), and one that is on the list and now passes must come off it, so
// the list only gets shorter. Any other evaluator (fhirpath.js, the baseline, until the port of the
// Java engine runs expressions) isn't held to anything: a test fails only if the parse or the type
// check fails it, which is the port's work whatever evaluates. To see where things stand, and to
// make the list: node tests/helpers/fhirpath-sling/report.js --failures [--write-known]

const fs = require('fs');
const folders = require('../../../library/server/folder-setup');
const { FhirPathSling, loadContext, summarise, CORE_PACKAGE } = require('../../helpers/fhirpath-sling/sling');
const { EVALUATORS, DEFAULT_EVALUATOR, HELD_TO_KNOWN_FAILURES, knownFailuresFile } = require('../../helpers/fhirpath-sling/evaluators');

const tests = FhirPathSling.readSuite();
const knownFile = knownFailuresFile(DEFAULT_EVALUATOR);
const held = HELD_TO_KNOWN_FAILURES.has(DEFAULT_EVALUATOR);
const known = held && fs.existsSync(knownFile) ? JSON.parse(fs.readFileSync(knownFile, 'utf8')).failures : {};

let results = null;
let unavailable = null;

beforeAll(async () => {
  let context;
  try {
    context = await loadContext(folders.subDir('terminology-cache'));
  } catch (e) {
    unavailable = e.message;
    // eslint-disable-next-line no-console -- says why the tests pass without running
    console.log(`fhirpath sling: ${CORE_PACKAGE} is not available (${unavailable}) - skipped`);
    return;
  }
  const sling = new FhirPathSling({ ...context, evaluator: EVALUATORS[DEFAULT_EVALUATOR]() });
  results = new Map((await sling.run(tests)).map(r => [r.name, r]));
}, 600000);

test('the suite is there, and every test has a result', () => {
  expect(tests.length).toBeGreaterThan(1500);
  expect(tests.filter(t => t.hacker).length).toBeGreaterThan(10);
  expect(new Set(tests.map(t => t.name)).size).toBe(tests.length);
  if (results) {
    expect(results.size).toBe(tests.length);
    const s = summarise([...results.values()]);
    expect(s.pass).toBeGreaterThan(0);
  }
});

test('every known failure is a test in the suite', () => {
  const names = new Set(tests.map(t => t.name));
  expect(Object.keys(known).filter(n => !names.has(n))).toEqual([]);
});

test('every skipped test says why', () => {
  if (results) {
    expect([...results.values()].filter(r => r.status === 'skip' && !r.reason).map(r => r.name)).toEqual([]);
  }
});

// the stages the port does whatever the evaluator: parsing and type checking (and reading the input)
const PORT_STAGES = new Set(['parse', 'check', 'input']);

test.each(tests.map(t => [t.name, t]))('%s', (name) => {
  if (!results) {
    return;
  }
  const r = results.get(name);
  if (!held) {
    // only the parse and check: what the evaluator gets wrong is for report.js
    if (r.status === 'fail' && PORT_STAGES.has(r.stage)) {
      throw new Error(`[${r.stage}] ${r.reason}`);
    }
  } else if (known[name]) {
    if (r.status === 'pass') {
      throw new Error(`Now passes with ${DEFAULT_EVALUATOR}: take it off the known failures (${knownFile})`);
    }
  } else if (r.status === 'fail') {
    throw new Error(`[${r.stage}] ${r.reason}`);
  }
});
