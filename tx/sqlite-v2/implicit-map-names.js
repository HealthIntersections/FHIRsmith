'use strict';

/**
 * The urls, names and descriptions of the concept maps a sqlite-v2 file defines (meta implicitMaps,
 * and a SNOMED CT edition's maps from alternate identifiers). The tx server serves these maps
 * (implicit-resources.js, snomed.js) and the mappings module loads them (mappings/cs-v2.js): both
 * name them here, so a map is the same map in both. `name` is the code system's name, `version` its
 * version.
 */

/** implicitMaps.maps: {base}{key}, or {base}{used}{key} where implicitMaps.used is set (OMOP's to-) */
function mapsUsedUrl(spec, key) {
  return spec.base + (typeof spec.used === 'string' ? spec.used : '') + key;
}

function mapsName(name, key) {
  return `${name} ${key} Concept Map`;
}

function mapsDescription(name, version, system) {
  return `The mappings between ${name} ${version} and ${system}, as published by ${name}`;
}

/** implicitMaps.within: {base}{key} */
function withinUrl(spec, key) {
  return spec.base + key;
}

function withinName(name, key) {
  return `${name} ${key} Concept Map`;
}

function withinDescription(name, version, property) {
  return `The ${property} mappings of ${name} ${version}, between its own concepts`;
}

/** implicitMaps.through, from one system of maps to another: {base}{from key}-{through key}-{to key} */
function throughUrl(spec, fromKey, toKey) {
  return `${spec.base}${fromKey}-${spec.through.key}-${toKey}`;
}

function throughName(name, spec, fromKey, toKey) {
  return `${name} ${fromKey} ${spec.through.key} ${toKey} Concept Map`;
}

function throughDescription(name, version, spec, fromSystem, toSystem) {
  return `The mappings from ${fromSystem} to ${toSystem} that follow from the ${spec.through.property} mappings of ${name} ${version}`;
}

/** implicitMaps.associations: {system}?fhir_cm={relation}, named by the relation's concept (what) */
function associationUrl(system, relation) {
  return `${system}?fhir_cm=${relation}`;
}

function associationName(name, what) {
  return `${name} ${what} Concept Map`;
}

function associationDescription(what) {
  return `The concept map implicitly defined by ${what}`;
}

/** SNOMED CT: a module's alternate identifiers, {version uri}?fhir_cm={module} */
function identifierUrl(version, moduleId) {
  return `${version}?fhir_cm=${moduleId}`;
}

function identifierName(moduleName) {
  return `SNOMED CT ${moduleName} Concept Map`;
}

function identifierDescription(version, moduleId, moduleName, systems) {
  return `The concept map implied by the alternate identifiers (${systems.join(', ')}) of the module ${moduleId} |${moduleName}| in ${version}`;
}

module.exports = {
  mapsUsedUrl, mapsName, mapsDescription,
  withinUrl, withinName, withinDescription,
  throughUrl, throughName, throughDescription,
  associationUrl, associationName, associationDescription,
  identifierUrl, identifierName, identifierDescription
};
