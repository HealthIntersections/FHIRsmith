//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The parts of the Java IWorkerContext the snapshot generator uses, over a
 * StructureDefinitionContext (library/fhir/structure-definition-context.js), with Java's method
 * names, so the ported code calls them as the Java does. Only StructureDefinitions are fetched
 * (the generator's one use of value sets is checked afterwards: see README.md).
 *
 * @module library/fhir/snapshot/worker-context
 */

const { englishMessage } = require('../../i18n/i18nsupport');
const { VersionUtilities } = require('../version-utilities');

const SPEC_URLS = {
  '0.0': 'http://hl7.org/fhir/DSTU1',
  '1.0': 'http://hl7.org/fhir/DSTU2',
  '1.4': 'http://hl7.org/fhir/2016May',
  '3.0': 'http://hl7.org/fhir/STU3',
  '4.0': 'http://hl7.org/fhir/R4',
  '4.3': 'http://hl7.org/fhir/R4B',
  '5.0': 'http://hl7.org/fhir/R5',
  '6.0': 'http://build.fhir.org'
};

/** Java VersionUtilities.getSpecUrl: the specification's url for a FHIR version (no trailing /) */
function specUrl(v) {
  const mm = VersionUtilities.getMajMin(v);
  return (mm && SPEC_URLS[mm]) || 'http://hl7.org/fhir';
}

/** Java's fetchResource looks up a url without its #fragment (an element in the resource) */
function withoutFragment(url) {
  const i = url.indexOf('#');
  return i > 0 ? url.substring(0, i) : url;
}

class SnapshotWorkerContext {
  /**
   * @param {import('../structure-definition-context').StructureDefinitionContext} structures
   * @param {Object} [options]
   * @param {string} [options.fhirVersion] - the FHIR version (default 6.0.0)
   * @param {{formatMessage: function(string, ...*): string, formatMessagePlural: function(number, string, ...*): string}} [options.messages]
   *   - the messages (default: English, from translations/Messages.properties)
   * @param {function(string, ?string): ?Object} [options.valueSets] - finds a ValueSet by url (and
   *   version, if given), synchronously; null if it isn't known. Snapshot generation uses it to see
   *   whether an unversioned reference is the same value set as a versioned one. With none, no value
   *   set is found, and they are taken to be different
   */
  constructor(structures, options = {}) {
    if (!structures) {
      throw new Error('A StructureDefinitionContext is required');
    }
    this.structures = structures;
    this.fhirVersion = options.fhirVersion || '6.0.0';
    this.messages = options.messages || null;
    this.valueSets = options.valueSets || null;
  }

  getFHIRVersion() {
    return this.fhirVersion;
  }

  /** Java SimpleWorkerContext.getSpecUrl: the specification's url for the version, with a / */
  getSpecUrl() {
    return specUrl(this.fhirVersion) + '/';
  }

  /**
   * Java fetchResource(StructureDefinition.class, url, rules, version, sourceOfReference): with a
   * snapshot (generated if need be). StructureDefinitions, and ValueSets if there's a source for them.
   */
  fetchResource(type, url, ...more) {
    const version = more[1] || null; // (more[0] is the version resolution rules: not used)
    if (type === 'ValueSet' && url && this.valueSets) {
      return this.valueSets(withoutFragment(url), version) || null;
    }
    if (type !== 'StructureDefinition' || !url) {
      return null;
    }
    return this.structures.fetchStructureDefinition(withoutFragment(url), version);
  }

  /** Java fetchResourceRaw: as it was seen, no snapshot generated */
  fetchResourceRaw(type, url, ...more) {
    const version = more[1] || null; // (more[0] is the version resolution rules: not used)
    if (type !== 'StructureDefinition' || !url) {
      return null;
    }
    return this.structures.fetchStructureDefinitionRaw(withoutFragment(url), version);
  }

  hasResource(type, url) {
    return type === 'StructureDefinition' && this.structures.hasStructureDefinition(url);
  }

  fetchResourcesByType(type) {
    return type === 'StructureDefinition' ? this.structures.allStructures() : [];
  }

  fetchTypeDefinition(typeName) {
    return typeName ? this.structures.fetchTypeDefinition(typeName) : null;
  }

  fetchTypeDefinitionRaw(typeName) {
    return typeName ? this.structures.fetchTypeDefinitionRaw(typeName) : null;
  }

  getResourceNames() {
    return this.structures.getResourceNames();
  }

  getResourceNamesAsSet() {
    return this.structures.getResourceNamesAsSet();
  }

  isPrimitiveType(name) {
    return this.structures.isPrimitiveType(name);
  }

  isDataType(name) {
    return this.structures.isDataType(name);
  }

  /** Java cacheResource: the StructureDefinition is seen by the context (no package) */
  cacheResource(sd) {
    this.structures.see(sd);
  }

  /** Whether a package (id, and version if given) has had StructureDefinitions seen */
  hasPackage(id, version = null) {
    return this.structures.entries.some(e => e.packageInfo && e.packageInfo.id === id && (!version || e.packageInfo.version === version));
  }

  formatMessage(id, ...args) {
    if (this.messages) {
      return this.messages.formatMessage(id, ...args);
    }
    return englishMessage(id, args.map(a => (a === null || a === undefined ? 'null' : String(a))));
  }

  formatMessagePlural(count, id, ...args) {
    if (this.messages && this.messages.formatMessagePlural) {
      return this.messages.formatMessagePlural(count, id, ...args);
    }
    const plural = englishMessage(id + (count === 1 ? '_one' : '_other'), [count, ...args].map(a => String(a)));
    return plural.startsWith(id) ? englishMessage(id, [count, ...args].map(a => String(a))) : plural;
  }
}

module.exports = { SnapshotWorkerContext, specUrl };
