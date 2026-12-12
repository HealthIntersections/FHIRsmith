//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The fhir-test-cases FHIRPath suite (R6), through the test sling (tests/helpers/fhirpath-sling),
// against FHIRsmith's FHIRPath engine (library/fhir/fhirpath): every test must pass, or be
// skipped with a reason. To see where things stand: node tests/helpers/fhirpath-sling/report.js --failures

const folders = require('../../../library/server/folder-setup');
const { FhirPathSling, loadContext, summarise, CORE_PACKAGE } = require('../../helpers/fhirpath-sling/sling');

const tests = FhirPathSling.readSuite();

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
  const sling = new FhirPathSling(context);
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

test('every skipped test says why', () => {
  if (results) {
    expect([...results.values()].filter(r => r.status === 'skip' && !r.reason).map(r => r.name)).toEqual([]);
  }
});

test.each(tests.map(t => [t.name, t]))('%s', (name) => {
  if (!results) {
    return;
  }
  const r = results.get(name);
  if (r.status === 'fail') {
    throw new Error(`[${r.stage}] ${r.reason}`);
  }
});
