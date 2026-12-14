//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A StructureDefinitionContext's definitions, stored: what the FHIRPath engine
 * (library/fhir/fhirpath) and the element model (library/fhir/element-model.js) work with, kept so
 * that it doesn't have to be derived from a package every time a process starts.
 *
 * Deriving it is: read the package's StructureDefinitions (hundreds of files), convert the R4 ones
 * to R6 (library/fhir/convertors), and apply the package hacks (./package-hacker.js). What comes
 * out only changes when the package, the convertor or the hacks do, so it is stored: one gzipped
 * JSON file per package, with the StructureDefinitions as the context holds them (R6, fixed), in
 * the order they were seen.
 *
 * What is stored is not the whole StructureDefinition: the documentation is left out (the
 * narrative, the differential (when there's a snapshot), the mappings, and the definitions, comments, requirements, aliases
 * and examples of the elements: see slim()). Types, cardinalities, bindings, constraints, fixed
 * and pattern values, slicing and extensions are all there. A context loaded from a stored model
 * says so (structures.stored); what needs the documentation (generating snapshots that are
 * published, rendering) loads the package instead (loadStructures with complete: true).
 *
 * The models for the R4 and R5 core packages are in ./structures, in the repository:
 * loadStructures (./fhir-model.js) uses them, so the FHIRPath engine needs neither the package nor
 * the convertor for those. They are made by tools/fhir-structures/build.js; don't edit them. A
 * test (tests/library/fhir/stored-structures.test.js) checks that they are what the packages give
 * now.
 *
 * @module library/fhir/stored-structures
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { StructureDefinitionContext } = require('./structure-definition-context');

// the shape of the stored models: a model with another format isn't loaded
const STORED_FORMAT = 1;
// where the models that come with the code are
const STORED_FOLDER = path.join(__dirname, 'structures');
// a stored model is never this big: a file that unzips to more isn't one
const MAX_STORED_BYTES = 256 * 1024 * 1024;

// the packages there are models for in the repository
const STORED_PACKAGES = ['hl7.fhir.r4.core#4.0.1', 'hl7.fhir.r5.core#5.0.0'];

// what is left out: of the StructureDefinition, of each element, and inside an element
const SD_DOCUMENTATION = new Set(['text', 'meta', 'differential', 'mapping', 'description', 'purpose', 'copyright', 'copyrightLabel',
  'contact', 'publisher', 'jurisdiction', 'useContext', 'keyword']);
const ELEMENT_DOCUMENTATION = new Set(['short', 'definition', 'comment', 'requirements', 'alias', 'example', 'mapping', 'meaningWhenMissing',
  'orderMeaning', 'isModifierReason']);
const CONSTRAINT_DOCUMENTATION = new Set(['requirements']);
const BINDING_DOCUMENTATION = new Set(['description']);

/** obj without the properties in drop (and without their _ partners) */
function without(obj, drop) {
  const res = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!drop.has(k.startsWith('_') ? k.substring(1) : k)) {
      res[k] = v;
    }
  }
  return res;
}

/**
 * A StructureDefinition without its documentation (a new object: the one given isn't changed).
 * @param {Object} sd
 * @returns {Object}
 */
function slim(sd) {
  const res = without(sd, SD_DOCUMENTATION);
  if (sd.snapshot && Array.isArray(sd.snapshot.element)) {
    res.snapshot = {
      ...sd.snapshot,
      element: sd.snapshot.element.map(ed => {
        const e = without(ed, ELEMENT_DOCUMENTATION);
        if (Array.isArray(ed.constraint)) {
          e.constraint = ed.constraint.map(c => without(c, CONSTRAINT_DOCUMENTATION));
        }
        if (ed.binding && typeof ed.binding === 'object') {
          e.binding = without(ed.binding, BINDING_DOCUMENTATION);
        }
        return e;
      })
    };
  } else if (sd.differential !== undefined) {
    // no snapshot: the differential is all there is to make one from
    res.differential = sd.differential;
  }
  return res;
}

const packageKey = (p) => `${p.id}#${p.version ?? ''}`;

/**
 * The StructureDefinitions of a context that came from one package, as a stored model.
 * @param {StructureDefinitionContext} structures
 * @param {{id: string, version: string}} pkg - the package
 * @returns {Buffer} the model (gzipped JSON)
 * @throws when the context has nothing from the package
 */
function storeStructures(structures, pkg) {
  const key = packageKey(pkg);
  const entries = structures.entries.filter(e => e.packageInfo && packageKey(e.packageInfo) === key);
  if (!entries.length) {
    throw new Error(`There are no StructureDefinitions from ${key} to store`);
  }
  const model = {
    format: STORED_FORMAT,
    package: entries[0].packageInfo,
    structures: entries.map(e => slim(e.sd)),
    // the last thing in the file: a model without it wasn't all written
    complete: true
  };
  // level 9, and no time in the header: the same definitions make the same file
  return zlib.gzipSync(JSON.stringify(model), { level: 9 });
}

/**
 * Store the StructureDefinitions of a context that came from one package in a file.
 * @param {StructureDefinitionContext} structures
 * @param {{id: string, version: string}} pkg
 * @param {string} file
 */
function saveStructures(structures, pkg, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, storeStructures(structures, pkg));
}

/**
 * A stored model, read.
 * @param {string|Buffer} source - the file, or its content
 * @returns {{format: number, package: Object, structures: Object[]}}
 * @throws when it isn't a stored model of this format, or isn't all there
 */
function readStored(source) {
  const name = typeof source === 'string' ? source : 'the stored structures';
  let model;
  try {
    const zipped = typeof source === 'string' ? fs.readFileSync(source) : source;
    model = JSON.parse(zlib.gunzipSync(zipped, { maxOutputLength: MAX_STORED_BYTES }).toString('utf8'));
  } catch (e) {
    throw new Error(`Unable to read ${name}: ${e.message}`);
  }
  if (!model || typeof model !== 'object' || model.format !== STORED_FORMAT) {
    throw new Error(`Unable to read ${name}: not stored structures in format ${STORED_FORMAT}`);
  }
  if (model.complete !== true || !Array.isArray(model.structures) || !model.package || typeof model.package.id !== 'string') {
    throw new Error(`Unable to read ${name}: it is not complete`);
  }
  return model;
}

/**
 * Load a stored model into a context: its StructureDefinitions are taken as they are (they were
 * converted and fixed before they were stored).
 * @param {string|Buffer} source - the file, or its content
 * @param {Object} [options]
 * @param {StructureDefinitionContext} [options.structures] - the context to load into (default: a new one)
 * @param {Function} [options.snapshotGenerator] - for a new context
 * @param {Object} [options.convertor] - for a new context (for what is seen later: the stored
 *   StructureDefinitions are R6 already)
 * @returns {StructureDefinitionContext}
 */
function loadStoredStructures(source, options = {}) {
  const model = readStored(source);
  const structures = options.structures || new StructureDefinitionContext({ snapshotGenerator: options.snapshotGenerator, convertor: options.convertor });
  for (const sd of model.structures) {
    structures.take(sd, model.package);
  }
  structures.stored.push({ id: model.package.id, version: model.package.version });
  return structures;
}

/** The name of the stored model for a package, in a folder */
function storedFileName(id, version) {
  return `${id}-${version}.structures.json.gz`;
}

/**
 * The stored model for a package that comes with the code.
 * @param {string} id - 'hl7.fhir.r4.core'
 * @param {string} version - '4.0.1'
 * @returns {string|null} the file, or null if there isn't one
 */
function storedStructuresFile(id, version) {
  if (!STORED_PACKAGES.includes(`${id}#${version}`)) {
    return null;
  }
  const file = path.join(STORED_FOLDER, storedFileName(id, version));
  return fs.existsSync(file) ? file : null;
}

/**
 * Derive the model for a package, from the package (fetched if need be): what
 * tools/fhir-structures/build.js stores.
 * @param {Object} options
 * @param {string} options.package - 'hl7.fhir.r4.core#4.0.1'
 * @param {Object} options.packageManager - library/fhir/package-manager.js
 * @param {string} options.cacheFolder - where the convertor's type models are kept
 * @returns {Promise<Buffer>} the model (gzipped JSON)
 */
async function deriveStoredStructures(options) {
  const { readStructureDefinitions } = require('./fhir-model');
  const { loadConversionModels } = require('./convertors/conversion-models');
  const { VersionConvertor_40_N } = require('./convertors/conv40_N/VersionConvertor_40_N');
  const models = await loadConversionModels({ packageManager: options.packageManager, cacheFolder: options.cacheFolder });
  const [id, version] = options.package.split('#');
  const name = await options.packageManager.fetch(id, version);
  const folder = path.isAbsolute(name) ? name : path.join(options.packageManager.cacheFolder, name);
  const structures = new StructureDefinitionContext({ convertor: new VersionConvertor_40_N(models) });
  structures.seeAll(readStructureDefinitions(folder), { id, version });
  return storeStructures(structures, { id, version });
}

module.exports = {
  STORED_FORMAT,
  STORED_FOLDER,
  STORED_PACKAGES,
  slim,
  storeStructures,
  saveStructures,
  readStored,
  loadStoredStructures,
  storedFileName,
  storedStructuresFile,
  deriveStoredStructures
};
