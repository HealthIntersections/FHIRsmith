//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The types a FHIRPath expression (or part of one) can have, for the type checking in
 * library/fhir/fhirpath/fhirpath-checker.js: a port of the Java TypeDetails
 * (org.hl7.fhir.r5.fhirpath.TypeDetails, core commit 43f1b8066d).
 *
 * A type is a url: a FHIR type is http://hl7.org/fhir/StructureDefinition/{name}, a FHIRPath
 * System type is http://hl7.org/fhirpath/System.{name}, and an element of a type that isn't a
 * type of its own (a backbone element) is {type url}#{path}. The `context` the Java methods take
 * as an IWorkerContext is a StructureDefinitionContext (library/fhir/structure-definition-context.js).
 *
 * Java's getTypes() is a HashSet, and the order it gives the types in shows: in the order the
 * types of a name are worked out, and in the text of some messages. So getTypes() gives a Set in
 * the order the Java HashSet would iterate (javaHashSetOrder), and toString() writes it as Java does.
 *
 * Kept as Java has it, though it looks wrong: hasBinding(b) is always false; matches() compares the
 * types by identity.
 *
 * @module library/fhir/fhirpath/type-details
 */

const { CollectionStatus } = require('./expression-node');

const FHIR_NS = 'http://hl7.org/fhir/StructureDefinition/';
const FP_NS = 'http://hl7.org/fhirpath/';
const FP_String = 'http://hl7.org/fhirpath/System.String';
const FP_Boolean = 'http://hl7.org/fhirpath/System.Boolean';
const FP_Integer = 'http://hl7.org/fhirpath/System.Integer';
const FP_Decimal = 'http://hl7.org/fhirpath/System.Decimal';
const FP_Quantity = 'http://hl7.org/fhirpath/System.Quantity';
const FP_DateTime = 'http://hl7.org/fhirpath/System.DateTime';
const FP_Time = 'http://hl7.org/fhirpath/System.Time';
const FP_SimpleTypeInfo = 'http://hl7.org/fhirpath/System.SimpleTypeInfo';
const FP_ClassInfo = 'http://hl7.org/fhirpath/System.ClassInfo';
const FP_NUMBERS = new Set([FP_Integer, FP_Decimal]);

/** Java's Utilities.isAbsoluteUrl */
function isAbsoluteUrl(ref) {
  if (typeof ref !== 'string' || !ref.includes(':')) {
    return false;
  }
  const scheme = ref.substring(0, ref.indexOf(':'));
  const details = ref.substring(ref.indexOf(':') + 1);
  const isToken = /^[A-Za-z][A-Za-z0-9_[\]]*$/.test(scheme);
  return (['http', 'https', 'urn', 'file:'].includes(scheme) || (isToken && scheme === scheme.toLowerCase()) ||
    ['urn:iso:', 'urn:iso-iec:', 'urn:iso-cie:', 'urn:iso-astm:', 'urn:iso-ieee:', 'urn:iec:'].some(p => ref.startsWith(p))) &&
    details.length > 0 && !details.includes(' '); // rfc5141
}
const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.substring(1) : s);

// ---- Java's HashSet order ------------------------------------------------------------------

/** Java's String.hashCode */
function javaStringHash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return h;
}

/**
 * The order a java.util.HashSet<String> (or a HashMap's keys) iterates in, when the strings
 * were added one by one in the order given: by bucket (the spread hash masked by the table
 * size, which starts at 16 and doubles when more than 3/4 full), then in the order added.
 * (Not exact for a bucket big enough to become a tree, which strings that are type names
 * don't make.)
 * @param {Iterable<string>} items
 * @returns {string[]} the distinct items, in that order
 */
function javaHashSetOrder(items) {
  const list = [...new Set(items)];
  let cap = 16;
  while (list.length > cap * 0.75) {
    cap *= 2;
  }
  const bucket = (s) => {
    const h = javaStringHash(s);
    return (h ^ (h >>> 16)) & (cap - 1);
  };
  return list.map((s, i) => [bucket(s), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(e => e[2]);
}

/** A collection as Java's toString() writes it: [a, b] */
function javaListString(items) {
  return '[' + [...items].join(', ') + ']';
}

/** Java's String.compareTo, for sorting: by UTF-16 code unit */
function javaCompare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

// ---- ProfiledType ---------------------------------------------------------------------------

class ProfiledType {
  /** @param {string} n - a type name or url */
  constructor(n) {
    this.uri = ProfiledType.ns(n);
    this.profiles = null; // or, not and
    this.bindings = null;
  }

  toString() {
    return this.uri;
  }

  getUri() {
    return this.uri;
  }

  hasProfiles() {
    return this.profiles != null && this.profiles.length > 0;
  }

  getProfiles() {
    return this.profiles;
  }

  hasBindings() {
    return this.bindings != null && this.bindings.length > 0;
  }

  getBindings() {
    return this.bindings;
  }

  /** A type name as a url: a FHIR type's, if it isn't one already */
  static ns(n) {
    return isAbsoluteUrl(n) ? n : FHIR_NS + n;
  }

  addProfile(profile) {
    if (this.profiles == null) {
      this.profiles = [];
    }
    this.profiles.push(profile);
  }

  /** (as Java: the binding replaces any there were) */
  addBinding(binding) {
    this.bindings = [binding];
  }

  hasBinding(b) { // eslint-disable-line no-unused-vars
    return false; // todo: do we need to do this?
  }

  /** @param {string[]} list - canonicals */
  addProfiles(list) {
    if (this.profiles == null) {
      this.profiles = [];
    }
    for (const u of list) {
      this.profiles.push(u);
    }
  }

  isSystemType() {
    return this.uri.startsWith(FP_NS);
  }

  describeMin() {
    if (this.uri.startsWith(FP_NS)) {
      return this.uri.substring(FP_NS.length);
    }
    if (this.uri.startsWith(FHIR_NS)) {
      return 'FHIR.' + this.uri.substring(FHIR_NS.length);
    }
    return this.uri;
  }
}

// ---- TypeDetails ----------------------------------------------------------------------------

class TypeDetails {
  /**
   * @param {string|null} [collectionStatus] - a CollectionStatus, or null for not known yet
   * @param {...(string|ProfiledType|Iterable<string>)} names - type names or urls, a ProfiledType,
   *   or a set of names (as Java's constructors: names are added as they are, a set's are merged)
   */
  constructor(collectionStatus = null, ...names) {
    this.types = [];
    this.collectionStatus = collectionStatus;
    this.targets = null; // or, not and, canonical urls
    this.choice = false;
    for (const n of names) {
      if (n instanceof ProfiledType) {
        this.types.push(n);
      } else if (typeof n === 'string') {
        this.types.push(new ProfiledType(n));
      } else if (n != null) {
        for (const s of n) {
          this.addType(new ProfiledType(s));
        }
      }
    }
  }

  /**
   * Add a type (Java's addType overloads):
   *  - addType(name): returns its url
   *  - addType(name, profile): with a profile; returns its url
   *  - addType(profiledType): merged into the same type if there is one
   *  - addType(collectionStatus, profiledType): and the collection status becomes the wider
   */
  addType(a, b) {
    if (a instanceof ProfiledType) {
      this.addProfiledType(a);
      return a.uri;
    }
    if (b instanceof ProfiledType) {
      this.addProfiledType(b);
      if (this.collectionStatus == null) {
        this.collectionStatus = a;
      } else {
        switch (a) {
          case CollectionStatus.ORDERED:
            if (this.collectionStatus === CollectionStatus.SINGLETON) {
              this.collectionStatus = a;
            }
            break;
          case CollectionStatus.SINGLETON:
            break;
          case CollectionStatus.UNORDERED:
            this.collectionStatus = a;
            break;
          default:
            break;
        }
      }
      return b.uri;
    }
    const pt = new ProfiledType(a);
    if (b !== undefined && b !== null) {
      pt.addProfile(b);
    }
    this.addProfiledType(pt);
    return pt.uri;
  }

  addProfiledType(pt) {
    for (const et of this.types) {
      if (et.uri === pt.uri) {
        if (et === pt) {
          return; // the same object: nothing to add (and its lists can't be added to themselves)
        }
        if (pt.profiles != null) {
          for (const p of pt.profiles) {
            if (et.profiles == null) {
              et.profiles = [];
            }
            if (!et.profiles.includes(p)) {
              et.profiles.push(p);
            }
          }
        }
        if (pt.bindings != null) {
          for (const b of pt.bindings) {
            if (et.bindings == null) {
              et.bindings = [];
            }
            if (!et.hasBinding(b)) {
              et.bindings.push(b);
            }
          }
        }
        return;
      }
    }
    this.types.push(pt);
  }

  /** @param {Iterable<string>} names */
  addTypes(names) {
    if (names instanceof TypeDetails) {
      this.addTypesFrom(names);
      return;
    }
    for (const n of names) {
      this.addProfiledType(new ProfiledType(n));
    }
  }

  /**
   * Whether any of the types is one of these (Java's hasType overloads):
   *  - hasType(context, ...names): a name is also matched by a type it specialises, and
   *    FHIRPath's own primitive types match their System types
   *  - hasType(name)
   *  - hasType(names): a Set or array of names
   */
  hasType(a, ...rest) {
    if (a && typeof a === 'object' && typeof a.fetchTypeDefinition === 'function') {
      return this.hasTypeInContext(a, rest);
    }
    if (a instanceof Set || Array.isArray(a)) {
      return this.hasTypeSet(a);
    }
    return this.hasTypeName(a);
  }

  // Java: hasType(IWorkerContext context, String... tn)
  hasTypeInContext(context, tn) {
    for (const n of tn) {
      let t = ProfiledType.ns(n);
      if (this.typesContains(t)) {
        return true;
      }
      if (['boolean', 'string', 'integer', 'decimal', 'Quantity', 'dateTime', 'time', 'ClassInfo', 'SimpleTypeInfo'].includes(n)) {
        t = FP_NS + 'System.' + capitalize(n);
        if (this.typesContains(t)) {
          return true;
        }
      }
      t = ProfiledType.ns(n);
      const sd = context.fetchTypeDefinition(t);
      if (sd != null && sd.kind !== 'logical' && ['boolean', 'string', 'integer', 'decimal', 'Quantity', 'dateTime', 'time'].includes(sd.type)) {
        t = FP_NS + 'System.' + capitalize(sd.type);
        if (this.typesContains(t)) {
          return true;
        }
      }
    }
    for (const n of tn) {
      let tail = null;
      if (n.includes('#')) {
        tail = n.substring(n.indexOf('#') + 1);
        tail = tail.substring(tail.indexOf('.'));
      }
      const list = [];
      if (!isAbsoluteUrl(n)) {
        list.push(...context.fetchTypeDefinitions(n));
      } else {
        const sd = context.fetchStructureDefinition(ProfiledType.ns(n));
        if (sd != null) {
          list.push(sd);
        }
      }
      for (let sd of list) {
        while (sd != null) {
          if (tail == null && this.typesContains(sd.url)) {
            return true;
          }
          if (tail == null && this.getSystemType(sd.url) != null && this.typesContains(this.getSystemType(sd.url))) {
            return true;
          }
          if (tail != null && this.typesContains(sd.url + '#' + sd.type + tail)) {
            return true;
          }
          if (sd.url === 'http://hl7.org/fhir/StructureDefinition/string' && this.typesContains(FP_String)) {
            return true; // this is work around for R3
          }
          if (sd.baseDefinition) {
            if (sd.type === 'uri') {
              sd = context.fetchStructureDefinition('http://hl7.org/fhir/StructureDefinition/string');
            } else {
              sd = context.fetchStructureDefinition(sd.baseDefinition);
            }
          } else {
            sd = null;
          }
        }
      }
    }
    return false;
  }

  getSystemType(url) {
    if (url.startsWith(FHIR_NS)) {
      const code = url.substring(40);
      if (['string', 'boolean', 'integer', 'decimal', 'dateTime', 'time', 'Quantity'].includes(code)) {
        return FP_NS + 'System.' + capitalize(code);
      }
    }
    return null;
  }

  typesContains(t) {
    for (const pt of this.types) {
      if (pt.uri === t) {
        return true;
      }
    }
    return false;
  }

  // Java: hasType(String n)
  hasTypeName(n) {
    let t = ProfiledType.ns(n);
    if (this.typesContains(t)) {
      return true;
    }
    if (['boolean', 'string', 'integer', 'decimal', 'Quantity', 'date', 'dateTime', 'time', 'ClassInfo', 'SimpleTypeInfo'].includes(n)) {
      t = FP_NS + 'System.' + capitalize(n);
      if (this.typesContains(t)) {
        return true;
      }
    }
    return false;
  }

  // Java: hasType(Set<String> tn)
  hasTypeSet(tn) {
    for (const n of tn) {
      let t = ProfiledType.ns(n);
      if (this.typesContains(t)) {
        return true;
      }
      if (['boolean', 'string', 'integer', 'decimal', 'Quantity', 'dateTime', 'time', 'ClassInfo', 'SimpleTypeInfo'].includes(n)) {
        t = FP_NS + 'System.' + capitalize(n);
        if (this.typesContains(t)) {
          return true;
        }
      }
    }
    return false;
  }

  /** Add the other's types, and widen the collection status: Java's update */
  update(source) {
    for (const pt of source.types) {
      this.addProfiledType(pt);
    }
    if (this.collectionStatus == null || this.collectionStatus === CollectionStatus.SINGLETON) {
      this.collectionStatus = source.collectionStatus;
    } else if (source.collectionStatus === CollectionStatus.UNORDERED) {
      this.collectionStatus = source.collectionStatus;
    } else {
      this.collectionStatus = CollectionStatus.ORDERED;
    }
    if (source.targets != null) {
      if (this.targets == null) {
        this.targets = new Set();
      }
      for (const t of source.targets) {
        this.targets.add(t);
      }
    }
    if (source.isChoice()) {
      this.choice = true;
    }
  }

  union(right) {
    const result = new TypeDetails(null);
    if (right.collectionStatus === CollectionStatus.UNORDERED || this.collectionStatus === CollectionStatus.UNORDERED) {
      result.collectionStatus = CollectionStatus.UNORDERED;
    } else {
      result.collectionStatus = CollectionStatus.ORDERED;
    }
    for (const pt of this.types) {
      result.addProfiledType(pt);
    }
    for (const pt of right.types) {
      result.addProfiledType(pt);
    }
    if (this.targets != null || right.targets != null) {
      result.targets = new Set([...(this.targets || []), ...(right.targets || [])]);
    }
    return result;
  }

  intersect(right) {
    const result = new TypeDetails(null);
    if (right.collectionStatus === CollectionStatus.UNORDERED || this.collectionStatus === CollectionStatus.UNORDERED) {
      result.collectionStatus = CollectionStatus.UNORDERED;
    } else {
      result.collectionStatus = CollectionStatus.ORDERED;
    }
    for (const pt of this.types) {
      let found = false;
      for (const r of right.types) {
        found = found || pt.uri === r.uri;
      }
      if (found) {
        result.addProfiledType(pt);
      }
    }
    for (const pt of right.types) {
      result.addProfiledType(pt);
    }
    if (this.targets != null && right.targets != null) {
      result.targets = new Set();
      for (const s of this.targets) {
        if (right.targets.has(s)) {
          result.targets.add(s);
        }
      }
    }
    return result;
  }

  hasNoTypes() {
    return this.types.length === 0;
  }

  /** The type urls, as a Set in the order Java's HashSet gives them */
  getTypes() {
    return new Set(javaHashSetOrder(this.types.map(pt => pt.uri)));
  }

  toSingleton() {
    const result = new TypeDetails(CollectionStatus.SINGLETON);
    result.types.push(...this.types);
    return result;
  }

  toOrdered() {
    const result = new TypeDetails(CollectionStatus.ORDERED);
    result.types.push(...this.types);
    return result;
  }

  toUnordered() {
    const result = new TypeDetails(CollectionStatus.UNORDERED);
    result.types.push(...this.types);
    return result;
  }

  getCollectionStatus() {
    return this.collectionStatus;
  }

  /** The type urls, sorted: [a, b] */
  describe() {
    return javaListString([...this.getTypes()].sort(javaCompare));
  }

  /** The types, sorted by url, as System.X, FHIR.X or the url, comma separated */
  describeMin() {
    return [...this.types].sort((a, b) => javaCompare(a.uri, b.uri)).map(pt => pt.describeMin()).join(',');
  }

  /** The first type's url, or null */
  getType() {
    return this.types.length ? this.types[0].uri : null;
  }

  toString() {
    return (this.collectionStatus == null ? CollectionStatus.SINGLETON : this.collectionStatus) + javaListString(this.getTypes());
  }

  /** The one type's code (a FHIR type's name, or the url): throws if there isn't just one */
  getTypeCode() {
    if (this.types.length !== 1) {
      throw new Error('Multiple types? (' + javaListString(this.types.map(pt => pt.uri)) + ')');
    }
    const pt = this.types[0];
    return pt.uri.startsWith(FHIR_NS) ? pt.uri.substring(40) : pt.uri;
  }

  getProfiledTypes() {
    return this.types;
  }

  hasBinding() {
    for (const pt of this.types) {
      if (pt.hasBindings()) {
        return true;
      }
    }
    return false;
  }

  getBinding() {
    for (const pt of this.types) {
      for (const b of pt.getBindings() || []) {
        return b;
      }
    }
    return null;
  }

  addTarget(url) {
    if (this.targets == null) {
      this.targets = new Set();
    }
    this.targets.add(url);
  }

  getTargets() {
    return this.targets;
  }

  typesHaveTargets() {
    for (const pt of this.types) {
      if (['Reference', 'CodeableReference', 'canonical', FHIR_NS + 'Reference', FHIR_NS + 'CodeableReference', FHIR_NS + 'canonical'].includes(pt.getUri())) {
        return true;
      }
    }
    return false;
  }

  addTargets(src) {
    if (src != null) {
      for (const s of src) {
        this.addTarget(s);
      }
    }
  }

  /** A copy: the same ProfiledTypes (as Java) */
  copy() {
    const td = new TypeDetails();
    td.types.push(...this.types);
    td.collectionStatus = this.collectionStatus;
    if (this.targets != null) {
      td.targets = new Set(this.targets);
    }
    return td;
  }

  matches(other) {
    const result = this.collectionStatus === other.collectionStatus && this.types.length === other.types.length &&
      this.types.every((pt, i) => pt === other.types[i]);
    if (this.targets == null) {
      return result && other.targets == null;
    }
    return result && other.targets != null && this.targets.size === other.targets.size && [...this.targets].every(t => other.targets.has(t));
  }

  /** Java's addTypes(TypeDetails other) */
  addTypesFrom(other) {
    if (other.collectionStatus !== CollectionStatus.SINGLETON) {
      if (other.collectionStatus === CollectionStatus.UNORDERED || this.collectionStatus === CollectionStatus.UNORDERED) {
        this.collectionStatus = CollectionStatus.UNORDERED;
      } else {
        this.collectionStatus = CollectionStatus.ORDERED;
      }
    }
    for (const pt of other.types) {
      this.addProfiledType(pt);
    }
    if (other.targets != null) {
      if (this.targets == null) {
        this.targets = new Set();
      }
      for (const t of other.targets) {
        this.targets.add(t);
      }
    }
  }

  contains(other) {
    if (other.collectionStatus !== this.collectionStatus) {
      return false;
    }
    for (const pt of other.types) {
      if (!this.hasTypeName(pt.uri)) {
        return false;
      }
    }
    return true;
  }

  static empty() {
    return new TypeDetails(CollectionStatus.SINGLETON);
  }

  isList() {
    return this.collectionStatus != null && this.collectionStatus !== CollectionStatus.SINGLETON;
  }

  // for SQL-on-FHIR: warnings when .ofType() is not paired with a choice element
  setChoice(b) { // eslint-disable-line no-unused-vars
    this.choice = true; // (as Java)
  }

  isChoice() {
    return this.choice;
  }

  isEmpty() {
    return this.types.length === 0;
  }

  /** The profiles of a type, or [] */
  getProfiles(t) {
    const u = ProfiledType.ns(t);
    for (const pt of this.types) {
      if (u === pt.uri) {
        return pt.getProfiles();
      }
    }
    return [];
  }
}

module.exports = {
  TypeDetails,
  ProfiledType,
  FHIR_NS,
  FP_NS,
  FP_String,
  FP_Boolean,
  FP_Integer,
  FP_Decimal,
  FP_Quantity,
  FP_DateTime,
  FP_Time,
  FP_SimpleTypeInfo,
  FP_ClassInfo,
  FP_NUMBERS,
  javaHashSetOrder,
  javaStringHash,
  javaListString,
  javaCompare,
  isAbsoluteUrl
};
