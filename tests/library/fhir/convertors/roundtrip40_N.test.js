//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Round trip tests for R4 <-> R6 conversion (library/fhir/convertors/conv40_N): the port of
 * org.hl7.fhir.convertors' RoundTrip40_NTest, run against the same cases, which say what the Java
 * convertors produce - so these check the JS convertors produce the same.
 *
 * fhir-test-cases conversion/roundtrip40_N has, for each version:
 *   r4/resource/X.json   - an R4 example (the source)
 *   r4/converted/X.json  - what it converts to in R6
 *   r4/returned/X.json   - what that converts back to in R4
 * (and the same for r6). For each case, the conversion must be what converted/X.json says,
 * converting it back must be what returned/X.json says, and that must be the source.
 *
 * Only the resource types that have been ported are run (Resource40_N's RESOURCES). The folder's
 * manifest.json says what type each case is, so without a fhir-test-cases clone
 * ($FHIR_TEST_CASES, or ../test-cases beside FHIRsmith) just those cases are downloaded
 * (tests/helpers/fhir-test-cases.js). RoundTrip40_NTest in core checks the manifest is current.
 */

const fs = require('fs');
const path = require('path');
const fhirJson = require('../../../../library/fhir/fhir-json');
const { VersionConvertor_40_N } = require('../../../../library/fhir/convertors/conv40_N/VersionConvertor_40_N');
const { RESOURCES } = require('../../../../library/fhir/convertors/conv40_N/resources40_N/Resource40_N');
const { testCaseSelection } = require('../../../helpers/fhir-test-cases');
const { conversionModels, canonicalJson } = require('./convertor-test-support');

const VERSIONS = ['r4', 'r6'];
const KINDS = ['resource', 'converted', 'returned'];

// the cases (file names) of a version for the resource types that are ported
function ported(manifest, version) {
  return Object.keys(manifest[version] || {}).filter(n => RESOURCES[manifest[version][n]]).sort();
}

const selection = testCaseSelection('conversion/roundtrip40_N',
  m => VERSIONS.flatMap(v => ported(m, v).flatMap(n => KINDS.map(k => `${v}/${k}/${n}`))));
const r4Cases = ported(selection.manifest, 'r4');
const r6Cases = ported(selection.manifest, 'r6');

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

  test('there are cases for each ported resource type', () => {
    for (const type of Object.keys(RESOURCES)) {
      for (const v of VERSIONS) {
        expect(Object.values(selection.manifest[v]).includes(type)).toBe(true);
      }
    }
  });

  describe('R4 to R6 and back', () => {
    test.each(r4Cases)('%s', name => {
      const src = read('r4', 'resource', name);
      const converted = convertor.convertResourceToR6(src);
      const returned = convertor.convertResourceToR4(again(converted));
      expect(canonicalJson(converted)).toEqual(canonicalJson(read('r4', 'converted', name)));
      expect(canonicalJson(returned)).toEqual(canonicalJson(read('r4', 'returned', name)));
      expect(canonicalJson(returned)).toEqual(canonicalJson(src));
    });
  });

  describe('R6 to R4 and back', () => {
    test.each(r6Cases)('%s', name => {
      const src = read('r6', 'resource', name);
      const converted = convertor.convertResourceToR4(src);
      const returned = convertor.convertResourceToR6(again(converted));
      expect(canonicalJson(converted)).toEqual(canonicalJson(read('r6', 'converted', name)));
      expect(canonicalJson(returned)).toEqual(canonicalJson(read('r6', 'returned', name)));
      expect(canonicalJson(returned)).toEqual(canonicalJson(src));
    });
  });
});

