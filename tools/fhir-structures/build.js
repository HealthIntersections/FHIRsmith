#!/usr/bin/env node
//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Makes the stored StructureDefinition models that come with the code
 * (library/fhir/structures, see library/fhir/stored-structures.js) from the core packages.
 *
 *   node tools/fhir-structures/build.js
 *
 * Run it when a core package it stores, the R4 -> R6 convertor (library/fhir/convertors), the
 * package hacks (library/fhir/package-hacker.js) or what is stored (stored-structures.js) changes:
 * tests/library/fhir/stored-structures.test.js fails when the files aren't what this makes.
 * The packages are fetched into the terminology cache if they aren't there.
 */

const fs = require('fs');
const path = require('path');
const folders = require('../../library/server/folder-setup');
const { PackageManager } = require('../../library/fhir/package-manager');
const { STORED_PACKAGES, STORED_FOLDER, storedFileName, deriveStoredStructures } = require('../../library/fhir/stored-structures');

const PACKAGE_SERVERS = ['https://packages2.fhir.org/packages', 'https://packages.fhir.org'];

async function main() {
  const cache = folders.subDir('terminology-cache');
  const packageManager = new PackageManager(PACKAGE_SERVERS, cache);
  fs.mkdirSync(STORED_FOLDER, { recursive: true });
  for (const pkg of STORED_PACKAGES) {
    const [id, version] = pkg.split('#');
    const file = path.join(STORED_FOLDER, storedFileName(id, version));
    const model = await deriveStoredStructures({ package: pkg, packageManager, cacheFolder: path.join(cache, 'models') });
    const same = fs.existsSync(file) && fs.readFileSync(file).equals(model);
    if (!same) {
      fs.writeFileSync(file, model);
    }
    console.log(`${pkg}: ${path.relative(process.cwd(), file)} (${model.length} bytes${same ? ', unchanged' : ''})`);
  }
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
