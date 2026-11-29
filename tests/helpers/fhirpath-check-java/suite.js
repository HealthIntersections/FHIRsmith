//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The fhir-test-cases FHIRPath suite (r5/fhirpath/tests-fhir-r5.xml), read for the type check tests
 * (tests/library/fhir/fhirpath-check.test.js) and the Java fixture they compare with (FPCheck.java).
 */

const fs = require('fs');
const { XMLParser } = require('fast-xml-parser');
const { testCaseFile } = require('../fhir-test-cases');

/** The tests, in order: {name, expression, invalid, mode, inputfile, context, contextType, skipStaticCheck} */
function readSuite() {
  const xml = fs.readFileSync(testCaseFile('r5/fhirpath/tests-fhir-r5.xml'), 'utf8');
  const doc = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', textNodeName: '#text', isArray: (n) => ['group', 'test'].includes(n) })
    .parse(xml);
  const tests = [];
  for (const g of doc.tests.group) {
    (g.test || []).forEach((t, i) => {
      const e = t.expression;
      tests.push({
        name: `${t.name || '??'} - G ${g.name}[${i + 1}]`,
        expression: typeof e === 'object' ? String(e['#text'] ?? '') : String(e),
        invalid: typeof e === 'object' ? e.invalid || null : null,
        mode: t.mode || g.mode || null,
        inputfile: t.inputfile || null,
        context: t.context || null,
        contextType: t.contextType || null,
        skipStaticCheck: t.skipStaticCheck === 'true'
      });
    });
  }
  return tests;
}

// the CDA tests need the CDA packages (Java's FHIRPathTests loads hl7.cda.uv.core and hl7.cda.us.ccda)
const SKIPPED_MODES = new Set(['cda']);

/** The tests that are type checked: not skipStaticCheck, and not CDA */
function checkedCases(suite) {
  return suite.filter(t => !t.skipStaticCheck && !SKIPPED_MODES.has(t.mode));
}

/** What identifies a test's check in the fixture */
function caseKey(t) {
  return [t.expression, t.context || '', t.contextType || '', t.inputfile || '', t.mode || ''].join('\t');
}

const inputTypes = new Map();

/** The resource type of an input file (the check only needs that) */
function inputType(input) {
  if (!inputTypes.has(input)) {
    const text = fs.readFileSync(testCaseFile('r5/' + input), 'utf8');
    const rt = input.endsWith('.json') ? JSON.parse(text).resourceType
      : /<([A-Za-z]+)[\s>]/.exec(text.replace(/<\?xml[^>]*\?>/, '').replace(/<!--[\s\S]*?-->/g, ''))[1];
    inputTypes.set(input, rt);
  }
  return inputTypes.get(input);
}

module.exports = { readSuite, checkedCases, caseKey, inputType };
