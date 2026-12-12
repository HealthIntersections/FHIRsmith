//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The StructureDefinitions tests run the FHIRPath engine and the element model with: a core
 * package (and, for R6, the extensions package, as the Java tests' shared context has), fetched
 * into the terminology cache if need be, and loaded once per test file.
 *
 * @module tests/helpers/fhir-structures
 */

const folders = require('../../library/server/folder-setup');
const { PackageManager } = require('../../library/fhir/package-manager');
const { loadStructures } = require('../../library/fhir/fhir-model');

const PACKAGE_SERVERS = ['https://packages2.fhir.org/packages', 'https://packages.fhir.org'];

const PACKAGES = {
  r4: ['hl7.fhir.r4.core#4.0.1'],
  r6: ['hl7.fhir.r6.core#6.0.0-snapshot1', 'hl7.fhir.uv.extensions#5.2.0']
};

/**
 * @param {string} [version='r6'] - r4 or r6
 * @returns {Promise<import('../../library/fhir/structure-definition-context').StructureDefinitionContext>}
 */
function testStructures(version = 'r6') {
  const packageManager = new PackageManager(PACKAGE_SERVERS, folders.subDir('terminology-cache'));
  return loadStructures({ packages: PACKAGES[version], packageManager });
}

module.exports = { testStructures, PACKAGES };
