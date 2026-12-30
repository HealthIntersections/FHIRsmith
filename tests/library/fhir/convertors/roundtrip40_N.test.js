//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Round trip tests for R4 <-> R6 conversion (library/fhir/convertors/conv40_N): the port of
 * org.hl7.fhir.convertors' RoundTrip40_NTest, run against the same cases, which say what the Java
 * convertors produce - so these check the transpiled convertors (library/fhir/convertors/java)
 * produce the same.
 *
 * fhir-test-cases conversion/roundtrip40_N has, for each version:
 *   r4/resource/X.json   - an R4 example (the source)
 *   r4/converted/X.json  - what it converts to in R6
 *   r4/returned/X.json   - what that converts back to in R4
 * (and the same for r6). For each case, the conversion must be what converted/X.json says,
 * converting it back must be what returned/X.json says, and that must be the source.
 *
 * A case named cleanup-[name].json has something in its source that the convertors are meant to
 * drop (an empty entry in a list of codes, say: "purpose" : [null, "benefits"]), so it can't come
 * back as it started: for those the last check isn't made, as in the Java test.
 *
 * Every case in the folder's manifest.json is run. The cases are found by
 * tests/helpers/fhir-test-cases.js (a fhir-test-cases clone, or an archive downloaded into test-cache). RoundTrip40_NTest in core checks the manifest is current.
 */

const fs = require('fs');
const path = require('path');
const fhirJson = require('../../../../library/fhir/fhir-json');
const { VersionConvertor_40_N } = require('../../../../library/fhir/convertors/conv40_N/VersionConvertor_40_N');
const { testCaseSelection } = require('../../../helpers/fhir-test-cases');
const { conversionModels, canonicalJson } = require('./convertor-test-support');

const VERSIONS = ['r4', 'r6'];
const KINDS = ['resource', 'converted', 'returned'];
// the prefix of the cases whose source is not expected to come back from the round trip unchanged
const CLEANUP_PREFIX = 'cleanup-';

// the cases (file names) of a version
function cases(manifest, version) {
  return Object.keys(manifest[version] || {}).sort();
}

const selection = testCaseSelection('conversion/roundtrip40_N',
  m => VERSIONS.flatMap(v => cases(m, v).flatMap(n => KINDS.map(k => `${v}/${k}/${n}`))));
const r4Cases = cases(selection.manifest, 'r4');
const r6Cases = cases(selection.manifest, 'r6');

function read(version, kind, name) {
  const file = path.join(selection.folder, version, kind, name);
  return fs.existsSync(file) ? fhirJson.parse(fs.readFileSync(file, 'utf8')) : null;
}

// as the Java test does, the conversion is serialised and read again before it's converted back
function again(resource) {
  return fhirJson.parse(fhirJson.stringify(resource));
}

describe('R4 <-> R6 round trips (fhir-test-cases conversion/roundtrip40_N)', () => {
  let convertor;

  beforeAll(async () => {
    convertor = new VersionConvertor_40_N(await conversionModels());
  }, 180000);

  test('there are cases for both versions', () => {
    expect(r4Cases.length).toBeGreaterThan(0);
    expect(r6Cases.length).toBeGreaterThan(0);
  });

  describe('R4 to R6 and back', () => {
    test.each(r4Cases)('%s', name => {
      const src = read('r4', 'resource', name);
      const converted = convertor.convertResourceToR6(src);
      const returned = convertor.convertResourceToR4(again(converted));
      expect(canonicalJson(converted)).toEqual(canonicalJson(read('r4', 'converted', name)));
      expect(canonicalJson(returned)).toEqual(canonicalJson(read('r4', 'returned', name)));
      if (!name.startsWith(CLEANUP_PREFIX)) {
        expect(canonicalJson(returned)).toEqual(canonicalJson(src));
      }
    });
  });

  describe('R6 to R4 and back', () => {
    test.each(r6Cases)('%s', name => {
      const src = read('r6', 'resource', name);
      const converted = convertor.convertResourceToR4(src);
      const returned = convertor.convertResourceToR6(again(converted));
      expect(canonicalJson(converted)).toEqual(canonicalJson(read('r6', 'converted', name)));
      expect(canonicalJson(returned)).toEqual(canonicalJson(read('r6', 'returned', name)));
      if (!name.startsWith(CLEANUP_PREFIX)) {
        expect(canonicalJson(returned)).toEqual(canonicalJson(src));
      }
    });
  });
});

