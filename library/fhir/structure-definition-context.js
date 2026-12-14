//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The StructureDefinitions a FHIRPath type checker (library/fhir/fhirpath) and a validator work with,
 * and what they need to know about them: a StructureDefinition by url (and version), the
 * definition of a type by name, the resource names, which types are primitive, data types or
 * abstract.
 *
 * This is the StructureDefinition part of the Java IWorkerContext, and nothing else: no other
 * resources, no terminology, no messages, no package loading. It is built by observing
 * StructureDefinitions (see()), each from a package or not; what loads them is the caller's.
 * The method names are Java's, so ported code can call them as it does there.
 *
 * Ported from org.hl7.fhir.core (core commit 43f1b8066d):
 *  - org.hl7.fhir.r5.context.TypeManager: the types by name (see, fetchTypeDefinition,
 *    getDefinitions, isPrimitive, isDataType)
 *  - org.hl7.fhir.r5.context.CanonicalResourceManager: which StructureDefinition a url, or a
 *    url and version, is (the version order, the major.minor fallbacks, wildcards, master
 *    packages, examples packages)
 *  - BaseWorkerContext.getResourceNames and fetchSpecializations, ContextUtilities.allStructures,
 *    findType and isAbstractType,
 *    ProfileUtilities.findProfile (without the profile version parameters and cross-version
 *    extensions)
 *
 * Not ported: what is only for CodeSystems and ValueSets (hl7.terminology replacing core
 * resources, pinned versions, supplements, content), proxies (the resources are kept loaded),
 * and enforcing unique ids.
 *
 * Versions: the StructureDefinitions are kept as R6 (the snapshot generator is a port of the R6 one).
 * With a convertor (options.convertor, library/fhir/convertors), an R4 StructureDefinition from a
 * package is converted to R6 when it is seen, as Java's R4 package loader does; R5 ones are taken as
 * R6 with no conversion. One seen with no package information is taken as it is (it is the caller's
 * object, as Java's cacheResource). With no convertor, R4 StructureDefinitions are kept as they are.
 *
 * Package hacks: a StructureDefinition seen from a package has the fixes for problems in published
 * packages applied (./package-hacker.js, Java's PackageHackerRN), after conversion (as Java's
 * PackageResourceLoader), to a copy: the one observed is never changed. One seen with no package
 * information is taken as it is, as in Java.
 *
 * Snapshots: a StructureDefinition without one gets one when it is first asked for, from the
 * snapshotGenerator option, as Java's context does. The one observed is not changed: the
 * generated one is kept instead. With no generator (there is no JS snapshot generator yet), or
 * when it fails, the StructureDefinition is given without a snapshot, and snapshotProblem() says
 * why.
 *
 * @module library/fhir/structure-definition-context
 */

const { VersionUtilities } = require('./version-utilities');
const { fixPackageResource } = require('./package-hacker');

const SD_PREFIX = 'http://hl7.org/fhir/StructureDefinition/';

// the primitive and data types TypeManager counts as such even when they haven't been seen
const PRIMITIVE_NAMES = new Set(['boolean', 'integer', 'integer64', 'string', 'decimal', 'uri', 'base64Binary', 'instant', 'date', 'dateTime',
  'time', 'code', 'oid', 'id', 'markdown', 'unsignedInt', 'positiveInt', 'uuid', 'xhtml', 'url', 'canonical']);
const DATATYPE_NAMES = new Set(['Address', 'Age', 'Annotation', 'Attachment', 'CodeableConcept', 'Coding', 'ContactPoint', 'Count', 'Distance',
  'Duration', 'HumanName', 'Identifier', 'Money', 'Period', 'Quantity', 'Range', 'Ratio', 'Reference', 'SampledData', 'Signature', 'Timing',
  'ContactDetail', 'Contributor', 'DataRequirement', 'Expression', 'ParameterDefinition', 'RelatedArtifact', 'TriggerDefinition', 'UsageContext']);

const naturalOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'variant' });

const isInteger = (s) => typeof s === 'string' && /^-?[0-9]+$/.test(s);
const isAbsoluteUrl = (s) => typeof s === 'string' && /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s);

/** Java's compareByResourceVersion: no version first, then semver, integers, or natural order */
function compareByResourceVersion(v1, v2) {
  if (v1 == null && v2 == null) {
    return 0;
  } else if (v1 == null) {
    return -1; // this order is deliberate
  } else if (v2 == null) {
    return 1;
  } else if (VersionUtilities.isSemVer(v1) && VersionUtilities.isSemVer(v2)) {
    return VersionUtilities.compareVersions(v1, v2);
  } else if (isInteger(v1) && isInteger(v2)) {
    return Math.sign(parseInt(v1, 10) - parseInt(v2, 10));
  } else {
    return Math.sign(naturalOrder.compare(v1, v2));
  }
}

function compareByDate(d1, d2) {
  if (d1 == null && d2 == null) {
    return 0;
  } else if (d1 == null) {
    return -1;
  } else if (d2 == null) {
    return 1;
  }
  const t1 = Date.parse(d1);
  const t2 = Date.parse(d2);
  return Number.isNaN(t1) || Number.isNaN(t2) ? Math.sign(naturalOrder.compare(String(d1), String(d2))) : Math.sign(t1 - t2);
}

/** Java's compareByPackageVersion */
function compareByPackageVersion(p1, p2) {
  if (p1 == null && p2 == null) {
    return 0;
  } else if (p1 == null) {
    return 1; // this order is deliberate
  } else if (p2 == null) {
    return -1;
  } else if (p1.id === p2.id) {
    const res = compareByResourceVersion(p1.version ?? null, p2.version ?? null);
    return res !== 0 ? res : compareByDate(p1.date, p2.date);
  } else {
    // from different packages - presumably some repackaging has gone on: the most recent by date wins
    return compareByDate(p1.date, p2.date);
  }
}

/** The order of the StructureDefinitions with the same url: the last is the one the url alone gets */
function compareEntries(e1, e2) {
  let res = compareByResourceVersion(e1.version, e2.version);
  if (res === 0) {
    res = compareByPackageVersion(e1.packageInfo, e2.packageInfo);
  }
  if (res === 0) {
    res = Math.sign(e1.order - e2.order);
  }
  return res;
}

/** whether a FHIR version is R4 (a version that isn't one, isn't) */
function isR4(v) {
  try {
    return typeof v === 'string' && VersionUtilities.isR4Ver(v);
  } catch (e) {
    return false;
  }
}

const last = (list) => (list.length ? list[list.length - 1] : null);

/**
 * What a StructureDefinition came from.
 * @typedef {Object} PackageInfo
 * @property {string} id - the package id
 * @property {string} [version] - the package version
 * @property {string} [date] - the package's date
 * @property {string} [fhirVersion] - the package's FHIR version (else the StructureDefinition's fhirVersion says)
 * @property {boolean} [examples] - an examples package: its StructureDefinitions don't define types,
 *   and don't replace one with the same url
 * @property {boolean} [master] - a master package (an incubator, overriding the base specification):
 *   its types are the ones a url with no version gets
 */

class StructureDefinitionContext {
  /**
   * @param {Object} [options]
   * @param {function(Object, StructureDefinitionContext): Object} [options.snapshotGenerator] - given a
   *   StructureDefinition without a snapshot, returns it with one (a new object), or throws
   * @param {{convertResourceToR6: function(Object): Object}} [options.convertor] - an R4 <-> R6
   *   VersionConvertor_40_N: R4 StructureDefinitions are converted to R6 when seen
   */
  constructor(options = {}) {
    this.snapshotGenerator = options.snapshotGenerator || null;
    this.convertor = options.convertor || null;
    // all the entries ({sd, url, version, derivation, packageInfo, order}), and by url, in order
    this.entries = [];
    this.byUrl = new Map();
    // the specialisations in master packages, by url
    this.masterDefinitions = new Map();
    // the types (StructureDefinitions that aren't constraints), by type name; the ones in the
    // FHIR namespace too
    this.typeDefinitions = new Map();
    this.fhirTypeDefinitions = new Map();
    this.primitiveNames = new Set();
    this.dataTypeNames = new Set();
    this.loadCount = 0;
    // how many StructureDefinitions have been taken: what is cached from the definitions (e.g.
    // element-model.js's root properties) is good until it changes
    this.changes = 0;
    this.resourceNames = null;
    // snapshots: the generated StructureDefinition, or why there isn't one, by observed one
    this.snapshots = new WeakMap();
    // the stored models this was loaded from (./stored-structures.js: [{id, version}]): their
    // StructureDefinitions have no documentation or differential
    this.stored = [];
  }

  /**
   * Observe a StructureDefinition (Java: CanonicalResourceManager.see and TypeManager.see), with
   * the package hacks applied if it's from a package.
   * The same url and version seen again from the same package (or again with no package)
   * replaces the one seen before.
   * @param {Object} sd - a StructureDefinition
   * @param {PackageInfo} [packageInfo]
   * @returns {boolean} whether it was taken (an examples package's StructureDefinition isn't, when
   *   its url is already known)
   */
  see(sd, packageInfo = null) {
    if (!sd || typeof sd !== 'object' || sd.resourceType !== 'StructureDefinition' || typeof sd.url !== 'string') {
      throw new Error('Not a StructureDefinition with a url');
    }
    if (this.convertor && packageInfo && isR4(packageInfo.fhirVersion || sd.fhirVersion)) {
      // as Java's R4 loader: converted to R6 (a new object), then hacked
      sd = this.convertor.convertResourceToR6(sd);
    }
    if (packageInfo) {
      // the package hacks (as Java's context applies to what it loads from a package): a fixed copy, if any apply
      sd = fixPackageResource(sd, packageInfo);
    }
    return this.take(sd, packageInfo);
  }

  /**
   * Take a StructureDefinition as it is: what see() does once it has converted and fixed it. For
   * StructureDefinitions that have already been through that (./stored-structures.js).
   * @param {Object} sd - a StructureDefinition (R6, package hacks applied)
   * @param {PackageInfo} [packageInfo]
   * @returns {boolean} as see()
   */
  take(sd, packageInfo = null) {
    const version = typeof sd.version === 'string' ? sd.version : null;
    const vid = packageInfo ? `${packageInfo.id}#${packageInfo.version ?? ''}` : null;
    const list = this.byUrl.get(sd.url) || [];
    const existing = list.find(e => e.version === version && (e.packageInfo ? `${e.packageInfo.id}#${e.packageInfo.version ?? ''}` : null) === vid);
    if (existing) {
      this.forgetType(existing);
      existing.sd = sd;
      existing.derivation = sd.derivation || null;
      this.seeType(existing);
      this.resourceNames = null;
      this.changes++;
      return true;
    }
    if (list.length && packageInfo?.examples) {
      return false;
    }
    const entry = { sd, url: sd.url, version, derivation: sd.derivation || null, packageInfo, order: ++this.loadCount };
    this.entries.push(entry);
    list.push(entry);
    list.sort(compareEntries);
    this.byUrl.set(sd.url, list);
    if (packageInfo?.master && sd.derivation === 'specialization') {
      this.masterDefinitions.set(sd.url, entry);
    }
    this.seeType(entry);
    this.resourceNames = null;
    this.changes++;
    return true;
  }

  /** Observe a list of StructureDefinitions, from one package (or none). @returns {number} how many were taken */
  seeAll(sds, packageInfo = null) {
    let n = 0;
    for (const sd of sds) {
      if (this.see(sd, packageInfo)) {
        n++;
      }
    }
    return n;
  }

  // TypeManager.see
  seeType(entry) {
    const sd = entry.sd;
    if (sd.derivation === 'constraint' || entry.packageInfo?.examples || typeof sd.type !== 'string') {
      return;
    }
    const add = (map, name) => {
      if (!map.has(name)) {
        map.set(name, new Set());
      }
      map.get(name).add(entry);
    };
    add(this.typeDefinitions, sd.type);
    if (sd.url.startsWith(SD_PREFIX)) {
      add(this.fhirTypeDefinitions, sd.type);
    }
    if (isAbsoluteUrl(sd.type)) {
      add(this.typeDefinitions, sd.type.substring(sd.type.lastIndexOf('/') + 1));
    }
    if (sd.kind === 'primitive-type') {
      this.primitiveNames.add(sd.type);
    } else if (sd.kind === 'complex-type') {
      this.dataTypeNames.add(sd.type);
    }
  }

  // the entry's StructureDefinition is about to be replaced: it no longer defines its types
  forgetType(entry) {
    for (const map of [this.typeDefinitions, this.fhirTypeDefinitions]) {
      for (const [name, set] of map) {
        set.delete(entry);
        if (set.size === 0) {
          map.delete(name);
        }
      }
    }
  }

  // ---- by url ---------------------------------------------------------------------------------

  /**
   * Which entry a url (and version) is: CanonicalResourceManager.resolve. With no version, the
   * master package's, or the latest; with one, that version (or the latest whose
   * major.minor.patch, or major.minor, is it), then for a semver without labels, the latest with
   * its major.minor, then for a version with wildcards, the latest it matches.
   */
  resolve(url, version) {
    const list = this.byUrl.get(url);
    if (!list) {
      return null;
    }
    if (version == null) {
      return this.masterDefinitions.get(url) || last(list);
    }
    const exact = last(list.filter(e => e.version === version)) ||
      last(list.filter(e => VersionUtilities.getMajMinPatch(e.version) === version)) ||
      last(list.filter(e => VersionUtilities.getMajMin(e.version) === version));
    if (exact) {
      return exact;
    }
    if (VersionUtilities.isSemVer(version) && !version.includes('+') && !version.includes('-')) {
      const mm = VersionUtilities.getMajMin(version);
      const byMm = mm ? last(list.filter(e => VersionUtilities.getMajMin(e.version) === mm)) : null;
      if (byMm) {
        return byMm;
      }
    }
    if (VersionUtilities.isSemVerWithWildcards(version)) {
      return last(list.filter(e => {
        try {
          return e.version != null && VersionUtilities.versionMatches(version, e.version);
        } catch (err) {
          return false; // a version that isn't semver doesn't match
        }
      }));
    }
    return null;
  }

  /**
   * A StructureDefinition by url (Java: fetchResource(StructureDefinition.class, url, version)).
   * The url may have its version after a '|'; a version given separately wins.
   * @returns {Object|null} with a snapshot, if it has (or can be given) one
   */
  fetchStructureDefinition(url, version = null) {
    if (typeof url !== 'string' || !url) {
      return null;
    }
    let u = url;
    let v = version;
    const bar = url.indexOf('|');
    if (bar >= 0) {
      u = url.substring(0, bar);
      if (v == null) {
        v = url.substring(bar + 1) || null;
      }
    }
    const entry = this.resolve(u, v);
    return entry ? this.withSnapshot(entry.sd) : null;
  }

  /**
   * A StructureDefinition by url, as it was seen: no snapshot is generated for it (Java:
   * fetchResourceRaw).
   * @param {string} url - may have |version
   * @param {string} [version]
   * @returns {Object|null}
   */
  fetchStructureDefinitionRaw(url, version = null) {
    if (typeof url !== 'string' || !url) {
      return null;
    }
    const bar = url.indexOf('|');
    const entry = bar >= 0 ? this.resolve(url.substring(0, bar), version ?? (url.substring(bar + 1) || null)) : this.resolve(url, version);
    return entry ? entry.sd : null;
  }

  /** Whether there is a StructureDefinition for the url (and version), as fetchStructureDefinition. */
  hasStructureDefinition(url, version = null) {
    if (typeof url !== 'string' || !url) {
      return false;
    }
    const bar = url.indexOf('|');
    return bar >= 0 ? this.resolve(url.substring(0, bar), version ?? (url.substring(bar + 1) || null)) != null : this.resolve(url, version) != null;
  }

  /**
   * The StructureDefinition a profile reference names (ProfileUtilities.findProfile): a
   * canonical, perhaps with a version after '|' and a fragment after '#' (which is dropped).
   * @param {string} ref
   * @returns {Object|null}
   */
  findProfile(ref) {
    if (typeof ref !== 'string' || !ref) {
      return null;
    }
    const hash = ref.indexOf('#');
    return this.fetchStructureDefinition(hash >= 0 ? ref.substring(0, hash) : ref);
  }

  /** ProfileUtilities.findProfileStr: the same as findProfile here. */
  findProfileStr(ref) {
    return this.findProfile(ref);
  }

  /** All the versions there are of a url, oldest first. */
  getVersionList(url) {
    return (this.byUrl.get(url) || []).map(e => e.sd);
  }

  // ---- by type --------------------------------------------------------------------------------

  /**
   * The definition of a type (Java: IWorkerContext.fetchTypeDefinition): an absolute url is a
   * StructureDefinition's url; a name is the type of a StructureDefinition that isn't a
   * constraint - the one with that type, or the one in the FHIR namespace when there are more,
   * or the master package's when that is one of those.
   * @param {string} typeName
   * @returns {Object|null} with a snapshot, if it has (or can be given) one
   * @throws when the name is ambiguous
   */
  fetchTypeDefinition(typeName) {
    if (isAbsoluteUrl(typeName)) {
      const sd = this.fetchStructureDefinition(typeName);
      if (sd) {
        return sd;
      }
    }
    const entry = this.typeEntry(typeName);
    return entry ? this.withSnapshot(entry.sd) : null;
  }

  /** The definition of a type, as fetchTypeDefinition, as it was seen (no snapshot is generated: Java fetchTypeDefinitionRaw) */
  fetchTypeDefinitionRaw(typeName) {
    if (isAbsoluteUrl(typeName)) {
      const sd = this.fetchStructureDefinitionRaw(typeName);
      if (sd) {
        return sd;
      }
    }
    const entry = this.typeEntry(typeName);
    return entry ? entry.sd : null;
  }

  // TypeManager.fetchTypeDefinition
  typeEntry(typeName) {
    let types = this.typeDefinitions.get(typeName);
    if (!types) {
      return null;
    } else if (types.size === 1) {
      return types.values().next().value;
    }
    types = this.fhirTypeDefinitions.get(typeName);
    if (!types) {
      return null;
    } else if (types.size === 1) {
      return types.values().next().value;
    }
    // more than one in the FHIR namespace: an incubator (a master package) overriding the base
    // specification - the master's, as the url alone gets, if they all agree on it
    const master = this.pickMasterDefinition(types);
    if (master) {
      return master;
    }
    throw new Error(`Ambiguous type ${typeName} (${[...types].map(e => e.version ? `${e.url}|${e.version}` : e.url).join(', ')})`);
  }

  // TypeManager.pickMasterDefinition
  pickMasterDefinition(types) {
    let master = null;
    for (const e of types) {
      const m = this.resolve(e.url, null);
      if (!m) {
        return null;
      } else if (!master) {
        master = m;
      } else if (master.url !== m.url || master.version !== m.version) {
        return null;
      }
    }
    if (master) {
      for (const e of types) {
        if (master.url === e.url && master.version === e.version) {
          return e;
        }
      }
    }
    return null;
  }

  /** All the definitions of a type name (TypeManager.getDefinitions; IWorkerContext.fetchTypeDefinitions). */
  fetchTypeDefinitions(typeName) {
    return [...(this.typeDefinitions.get(typeName) || [])].map(e => this.withSnapshot(e.sd));
  }

  /** TypeManager.isPrimitive (IWorkerContext.isPrimitiveType) */
  isPrimitiveType(type) {
    if (this.primitiveNames.has(type) || PRIMITIVE_NAMES.has(type)) {
      return true;
    }
    const e = this.resolve(type, null);
    return e != null && e.sd.kind === 'primitive-type';
  }

  /** TypeManager.isDataType (IWorkerContext.isDataType) */
  isDataType(type) {
    if (this.dataTypeNames.has(type) || DATATYPE_NAMES.has(type)) {
      return true;
    }
    const e = this.resolve(type, null);
    return e != null && e.sd.kind === 'complex-type';
  }

  /** ContextUtilities.isAbstractType: whether the type's definition says it is abstract. */
  isAbstractType(typeName) {
    const entry = this.typeEntry(typeName);
    return entry ? entry.sd.abstract === true : false;
  }

  /**
   * The resource names (BaseWorkerContext.getResourceNames): the names of the StructureDefinitions
   * that are resources and specialisations, sorted.
   * @returns {string[]}
   */
  getResourceNames() {
    if (!this.resourceNames) {
      const names = new Set();
      for (const e of this.entries) {
        if (e.sd.kind === 'resource' && e.sd.derivation === 'specialization' && typeof e.sd.name === 'string') {
          names.add(e.sd.name);
        }
      }
      this.resourceNames = [...names].sort();
    }
    return this.resourceNames;
  }

  /** The resource names as a set (IWorkerContext.getResourceNamesAsSet). */
  getResourceNamesAsSet() {
    return new Set(this.getResourceNames());
  }

  /**
   * Every StructureDefinition (ContextUtilities.allStructures), each with a snapshot where it
   * has, or can be given, one.
   * @returns {Object[]}
   */
  allStructures() {
    return this.entries.map(e => this.withSnapshot(e.sd));
  }

  /** The StructureDefinitions that are specialisations (IWorkerContext.fetchSpecializations). */
  fetchSpecializations() {
    return this.entries.filter(e => e.derivation === 'specialization').map(e => this.withSnapshot(e.sd));
  }

  /**
   * A type by name (ContextUtilities.findType): its definition, or else the one StructureDefinition
   * (profile or not) whose type it is, when there's only one.
   * @param {string} typeName
   * @returns {Object|null}
   */
  findType(typeName) {
    const t = this.fetchTypeDefinition(typeName);
    if (t != null) {
      return t;
    }
    const candidates = this.entries.filter(e => e.sd.type === typeName);
    return candidates.length === 1 ? this.withSnapshot(candidates[0].sd) : null;
  }

  /** How many StructureDefinitions have been seen (not counting the ones replaced). */
  size() {
    return this.entries.length;
  }

  // ---- snapshots ------------------------------------------------------------------------------

  /** The StructureDefinition with its snapshot: generated (once) if it has none and there's a generator. */
  withSnapshot(sd) {
    if (sd.snapshot) {
      return sd;
    }
    let s = this.snapshots.get(sd);
    if (!s) {
      if (!this.snapshotGenerator) {
        s = { problem: `There is no snapshot generator (${sd.url}${sd.version ? '|' + sd.version : ''} has no snapshot)` };
      } else {
        // marked first, so that a generator that asks for this one again doesn't go round
        this.snapshots.set(sd, { problem: `The snapshot of ${sd.url} is being generated` });
        try {
          const generated = this.snapshotGenerator(sd, this);
          s = generated && generated.snapshot ? { sd: generated } : { problem: `No snapshot was generated for ${sd.url}` };
        } catch (e) {
          s = { problem: `Unable to generate a snapshot for ${sd.url}: ${e.message}` };
        }
      }
      this.snapshots.set(sd, s);
    }
    return s.sd || sd;
  }

  /**
   * Why a StructureDefinition has no snapshot, or null when it has one (or hasn't been asked for).
   * @param {Object} sd - as fetchStructureDefinition (or the others) gave it
   * @returns {string|null}
   */
  snapshotProblem(sd) {
    if (!sd || sd.snapshot) {
      return null;
    }
    const s = this.snapshots.get(sd);
    return s && !s.sd ? s.problem : null;
  }
}

module.exports = { StructureDefinitionContext, compareByResourceVersion };
