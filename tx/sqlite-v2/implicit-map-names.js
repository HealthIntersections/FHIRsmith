'use strict';

/**
 * The urls, names and descriptions of the concept maps a sqlite-v2 file defines (meta implicitMaps,
 * and a SNOMED CT edition's maps from alternate identifiers). The tx server serves these maps
 * (implicit-resources.js, snomed.js) and the mappings module loads them (mappings/cs-v2.js): both
 * name them here, so a map is the same map in both. `name` is the code system's name, `version` its
 * version.
 *
 * A map's `name` is its computer-friendly name, made of the file's own keys (OMOP's are vocabulary
 * concept ids: `OMOP_Concepts 44819098 maps-to 44819097 Concept Map`); its `title` is what people
 * read (`ICD-10-CM to SNOMED CT (through OMOP "Maps to")`), with the systems named by SYSTEM_LABELS.
 */

/**
 * What people call the code systems the files map between (and the files' own): a system that
 * isn't here is shown by its URL (and a file's own system by its name)
 */
const SYSTEM_LABELS = Object.freeze({
  'http://snomed.info/sct': 'SNOMED CT',
  'http://loinc.org': 'LOINC',
  'http://www.nlm.nih.gov/research/umls/rxnorm': 'RxNorm',
  'https://fhir-terminology.ohdsi.org': 'OMOP',
  'http://hl7.org/fhir/sid/icd-9-cm': 'ICD-9-CM',
  'http://hl7.org/fhir/sid/icd-9-proc': 'ICD-9-CM Procedures',
  'http://hl7.org/fhir/sid/icd-10-cm': 'ICD-10-CM',
  'http://www.ama-assn.org/go/cpt': 'CPT',
  'http://terminology.hl7.org/CodeSystem/HCPCS-all-codes': 'HCPCS',
  'http://www.cms.gov/Medicare/Coding/HCPCSReleaseCodeSets': 'HCPCS',
  'http://hl7.org/fhir/sid/ndc': 'NDC',
  'http://unitsofmeasure.org': 'UCUM',
  'http://www.whocc.no/atc': 'ATC',
  'http://nucc.org/provider-taxonomy': 'NUCC Provider Taxonomy',
  'http://pubchem.ncbi.nlm.nih.gov': 'PubChem',
  'http://www.genenames.org': 'HGNC',
  'https://www.ebi.ac.uk/chebi': 'ChEBI',
  'https://www.ncbi.nlm.nih.gov/clinvar': 'ClinVar',
  'https://www.ncbi.nlm.nih.gov/gene': 'NCBI Gene',
  'https://www.ncbi.nlm.nih.gov/taxonomy': 'NCBI Taxonomy',
  'urn:iso:std:iso:11073:10101': 'ISO/IEEE 11073 (MDC)',
  'urn:oid:2.16.840.1.113883.6.238': 'CDC Race and Ethnicity'
});

/** a system as a title names it: its label, else `fallback` (the file's own system: its name), else its URL */
function systemLabel(system, fallback = null) {
  return Object.hasOwn(SYSTEM_LABELS, system) ? SYSTEM_LABELS[system] : (fallback || system);
}

/** a within / through key as a title says it: maps-to -> Maps to (OMOP's name for the relationship) */
function relationLabel(key) {
  const text = String(key).split('-').join(' ');
  return text.charAt(0).toUpperCase() + text.substring(1);
}

/** implicitMaps.maps: {base}{key}, or {base}{used}{key} where implicitMaps.used is set (OMOP's to-) */
function mapsUsedUrl(spec, key) {
  return spec.base + (typeof spec.used === 'string' ? spec.used : '') + key;
}

function mapsName(name, key) {
  return `${name} ${key} Concept Map`;
}

/** `system`: the file's own; `other`: the system it maps to */
function mapsTitle(name, system, other) {
  return `${systemLabel(system, name)} to ${systemLabel(other)}`;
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

function withinTitle(name, system, key) {
  const me = systemLabel(system, name);
  return `${me} "${relationLabel(key)}" (${me} to ${me})`;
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

function throughTitle(name, system, spec, fromSystem, toSystem) {
  return `${systemLabel(fromSystem)} to ${systemLabel(toSystem)} (through ${systemLabel(system, name)} "${relationLabel(spec.through.key)}")`;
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

function associationTitle(name, system, what) {
  return `${systemLabel(system, name)}: ${what}`;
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

/** `systems`: the systems the module's alternate identifiers are codes of */
function identifierTitle(moduleName, systems) {
  return `SNOMED CT ${moduleName} to ${systems.map(s => systemLabel(s)).join(', ')}`;
}

function identifierDescription(version, moduleId, moduleName, systems) {
  return `The concept map implied by the alternate identifiers (${systems.join(', ')}) of the module ${moduleId} |${moduleName}| in ${version}`;
}

module.exports = {
  SYSTEM_LABELS, systemLabel,
  mapsUsedUrl, mapsName, mapsTitle, mapsDescription,
  withinUrl, withinName, withinTitle, withinDescription,
  throughUrl, throughName, throughTitle, throughDescription,
  associationUrl, associationName, associationTitle, associationDescription,
  identifierUrl, identifierName, identifierTitle, identifierDescription
};
