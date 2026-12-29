//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The fhir-test-cases FHIRPath suite, R6 (r6/fhirpath/tests-fhir-r6.xml), read in full for the
 * sling (tests/helpers/fhirpath-sling/sling.js): each test's expression, what's expected of it
 * (the outputs, or that it fails to parse, check or run), and how it's to be run. And its
 * companion, tests-fhir-r6-warnings.xml: the type warnings each test should produce.
 *
 * As the Java FHIRPathTests (org.hl7.fhir.standalone) reads it: the tests in tests/group (and
 * modeTest), named as it names them ("name - G group[n]", n counting the group's elements, notes
 * included), and the hacker group (inside <hacker>) on its own.
 */

const fs = require('fs');
const { XMLParser } = require('fast-xml-parser');
const { testCaseFile } = require('../fhir-test-cases');

const VERSION = 'r6';

const PARSER = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  preserveOrder: true,
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  htmlEntities: true // (for character references: &#233;)
});

/** The element name of a node (preserveOrder form), or null for text */
const tagOf = (node) => Object.keys(node).find(k => k !== ':@') || null;
const isElement = (node) => {
  const t = tagOf(node);
  return t != null && t !== '#text' && t !== '#comment';
};
const attrsOf = (node) => node[':@'] || {};
const childrenOf = (node) => node[tagOf(node)] || [];
const elements = (node, name) => childrenOf(node).filter(n => tagOf(n) === name);

/** The text in an element (as Java's getTextContent) */
function textOf(node) {
  let s = '';
  for (const c of childrenOf(node)) {
    if (tagOf(c) === '#text') {
      s += c['#text'];
    } else if (isElement(c)) {
      s += textOf(c);
    }
  }
  return s;
}

function readGroup(g, hacker) {
  const ga = attrsOf(g);
  const tests = [];
  let ndx = 0;
  for (const c of childrenOf(g)) {
    if (!isElement(c)) {
      continue;
    }
    ndx++;
    const tag = tagOf(c);
    if (tag !== 'test' && tag !== 'modeTest') {
      continue;
    }
    const a = attrsOf(c);
    const e = elements(c, 'expression')[0];
    tests.push({
      name: `${a.name || '??'} - G ${ga.name}[${ndx}]`,
      testName: a.name || null,
      group: ga.name || null,
      testing: a.testing || null,
      description: a.description || null,
      expression: e ? textOf(e) : '',
      invalid: e ? attrsOf(e).invalid || null : null,
      mode: a.mode || ga.mode || null,
      inputfile: a.inputfile || null,
      context: a.context || null,
      contextType: a.contextType || null,
      skipStaticCheck: a.skipStaticCheck === 'true',
      predicate: a.predicate === 'true',
      // as Java: only ordered="false" says the order doesn't matter
      unordered: a.ordered === 'false',
      outputs: elements(c, 'output').map(o => ({ type: attrsOf(o).type || null, value: textOf(o) })),
      hacker
    });
  }
  return tests;
}

/**
 * The tests, in order: the hacker ones last, marked hacker
 * @returns {Object[]}
 */
function readSuite() {
  const doc = PARSER.parse(fs.readFileSync(testCaseFile(`${VERSION}/fhirpath/tests-fhir-${VERSION}.xml`), 'utf8'));
  const root = doc.find(n => tagOf(n) === 'tests');
  const tests = [];
  for (const g of elements(root, 'group')) {
    tests.push(...readGroup(g, false));
  }
  for (const h of elements(root, 'hacker')) {
    for (const g of elements(h, 'group')) {
      tests.push(...readGroup(g, true));
    }
  }
  return tests;
}

/**
 * The type warnings the tests should produce when they're checked (tests-fhir-r6-warnings.xml),
 * by test name. A test that isn't there should produce none
 * @returns {Map<string, string[]>}
 */
function readTypeWarnings() {
  const doc = PARSER.parse(fs.readFileSync(testCaseFile(`${VERSION}/fhirpath/tests-fhir-${VERSION}-warnings.xml`), 'utf8'));
  const root = doc.find(n => tagOf(n) === 'warnings');
  const map = new Map();
  for (const t of root ? elements(root, 'test') : []) {
    map.set(attrsOf(t).name, elements(t, 'warning').map(textOf));
  }
  return map;
}

/** The text of an input file */
function readInput(input) {
  return fs.readFileSync(testCaseFile(`${VERSION}/${input}`), 'utf8');
}

module.exports = { readSuite, readTypeWarnings, readInput, VERSION };
