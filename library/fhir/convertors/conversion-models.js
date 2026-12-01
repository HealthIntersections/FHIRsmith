//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The type models the convertors use: what types and elements each FHIR version has. The Java
 * convertors get this from their object models (getChildren(), getChildByName(), fhirType());
 * here they come from the core packages' StructureDefinitions (library/fhir/fhir-model.js).
 *
 * R5 is there because the cross-version extension urls depend on whether R5 has an element
 * (5.0 if it does, else 6.0). R6 is the version the Java model (org.hl7.fhir.model.core) is
 * generated from.
 *
 * @module library/fhir/convertors/conversion-models
 */

const { loadModel } = require('../fhir-model');

const CORE_PACKAGES = {
  r4: 'hl7.fhir.r4.core#4.0.1',
  r5: 'hl7.fhir.r5.core#5.0.0',
  r6: 'hl7.fhir.r6.core#6.0.0-snapshot1'
};

/**
 * Load the models (kept in the cache folder once derived)
 * @param {Object} options
 * @param {Object} options.packageManager - library/fhir/package-manager.js
 * @param {string} options.cacheFolder - where to keep the models
 * @returns {Promise<{r4: FhirModel, r5: FhirModel, r6: FhirModel}>}
 */
async function loadConversionModels(options) {
  const res = {};
  for (const [v, corePackage] of Object.entries(CORE_PACKAGES)) {
    res[v] = await loadModel({ corePackage, packageManager: options.packageManager, cacheFolder: options.cacheFolder });
  }
  return res;
}

/**
 * The model key for the element at path (a type name, then element names): the type, or the
 * backbone element's path, following contentReferences (ConceptMap.group.element.target.product
 * is ConceptMap.group.element.target.dependsOn). null if the model doesn't have the path
 * @param {FhirModel} model
 * @param {string} path
 */
function typeKey(model, path) {
  const parts = path.split('.');
  let key = parts[0];
  if (!model.has(key) && !model.info(key)) {
    return null;
  }
  for (let i = 1; i < parts.length; i++) {
    const el = model.element(key, parts[i]);
    if (!el) {
      return null;
    }
    const k = model.kindOf(el, el.types[0]);
    if (k.kind !== 'complex') {
      return null;
    }
    key = k.key;
  }
  return key;
}

module.exports = { loadConversionModels, typeKey, CORE_PACKAGES };
