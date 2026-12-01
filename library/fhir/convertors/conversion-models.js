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
  addAdditionalResources(res.r6, require('./r6-additional-resources.json'));
  return res;
}

/**
 * The R6 resources the core package doesn't have, because they're defined by incubator IGs
 * (GraphDefinition, StructureMap, TestPlan, TestReport, TestScript): as the Java model
 * (org.hl7.fhir.model.api, fml, testing) has them. r6-additional-resources.json is made from the
 * Java model's sources by tools/java-convertors/additional-resources.py
 * @param {FhirModel} model - the R6 model (changed)
 * @param {Object} additional - { types, info, resources, definitions }: the types as the model's raw form has them, and the resourceDefinition of each resource
 */
function addAdditionalResources(model, additional) {
  if (!model || model.has(additional.resources[0])) {
    return;
  }
  const raw = model.raw;
  const resourceBase = raw.types.DomainResource || [];
  const backboneBase = raw.types.BackboneElement || [];
  for (const [key, entries] of Object.entries(additional.types)) {
    const base = key.includes('.') ? backboneBase : resourceBase;
    raw.types[key] = [...base, ...entries];
  }
  for (const [type, info] of Object.entries(additional.info)) {
    raw.info[type] = info;
    model.infos[type] = info;
  }
  for (const r of additional.resources) {
    model.resources.add(r);
  }
  // the definition each resource names in resourceDefinition (as the Java composer writes it)
  model.resourceDefinitions = Object.assign(model.resourceDefinitions || {}, additional.definitions || {});
  model.compiled.clear();
  model.descendantCache.clear();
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

module.exports = { loadConversionModels, addAdditionalResources, typeKey, CORE_PACKAGES };
