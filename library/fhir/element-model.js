//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Typed nodes over a FHIR resource's JSON: what the FHIRPath engine evaluates over, and (in time)
 * what the validator works on. The equivalent of the Java element model
 * (org.hl7.fhir.services.elementmodel: Element and Property, core commit 51c48e6c9c), without the
 * parsers: the JSON is the content, and the nodes are made from it as they're asked for.
 *
 * An Element is one of:
 *  - a node in a resource: its JSON (an object for a complex type or a resource; for a primitive,
 *    the value and the object of its "_name" companion, either of which can be missing), its
 *    parent, the Property it was found by (the StructureDefinition and ElementDefinition), and its
 *    type: the concrete one, where the definition allows more than one (value[x], or a Resource,
 *    whose type is its resourceType)
 *  - a System value (System.Boolean, System.Decimal...): a value the engine makes, with no
 *    definition and no parent
 *
 * Each element knows its name (as FHIRPath names it: "value"; and as JSON did: "valueString") and
 * its index in its parent's list (-1 if the element doesn't repeat), so its path can be worked out
 * (Patient.name[0].given[1]).
 *
 * The children are made the first time they're asked for, and kept: the same JSON always gives the
 * same Element, so things can be noted on it (as the Java validator does with user data).
 *
 * Properties the definitions don't have are left out of the children, and listed
 * (getUnknownProperties): the validator reports them, the FHIRPath engine ignores them. JSON of the
 * wrong shape for its definition (an object where a primitive belongs, a primitive where an object
 * does, a list in a list, a "_name" companion that isn't an object) is left out of the element, and
 * said in its problem: the element is there, with no value, or no children.
 *
 * @module library/fhir/element-model
 */

const { writtenAs } = require('./fhir-json');
const { BigDecimal } = require('../utils/big-decimal');
const { DateType, DateTimeType, TimeType } = require('./fhirpath/date-time');

const FHIR_TYPE_EXT = 'http://hl7.org/fhir/StructureDefinition/structuredefinition-fhir-type';
const DEFAULT_TYPE_EXT = 'http://hl7.org/fhir/StructureDefinition/elementdefinition-defaulttype';
const SD_PREFIX = 'http://hl7.org/fhir/StructureDefinition/';
const FHIRPATH_SYSTEM = 'http://hl7.org/fhirpath/System.';

/** the System types, and the FHIR primitive type Java's engine uses for each (fhirType()) */
const SYSTEM_TYPES = {
  Boolean: 'boolean', String: 'string', Integer: 'integer', Long: 'integer64', Decimal: 'decimal',
  Date: 'date', DateTime: 'dateTime', Time: 'time', Quantity: 'Quantity', ClassInfo: 'ClassInfo',
  TerminologyServices: 'TerminologyServices'
};

// what each System type's value is
const SYSTEM_VALUE_CHECKS = {
  Boolean: (v) => typeof v === 'boolean',
  String: (v) => typeof v === 'string',
  Integer: (v) => Number.isInteger(v) && v >= -2147483648 && v <= 2147483647,
  Long: (v) => typeof v === 'bigint',
  Decimal: (v) => v instanceof BigDecimal,
  Date: (v) => v instanceof DateType,
  DateTime: (v) => v instanceof DateTimeType,
  Time: (v) => v instanceof TimeType,
  Quantity: (v) => v != null && typeof v === 'object' && (v.value == null || v.value instanceof BigDecimal),
  // what type() gives (Java's ClassTypeInfo): { namespace, name }
  ClassInfo: (v) => v != null && typeof v === 'object' && typeof v.namespace === 'string' && typeof v.name === 'string',
  // what %terminologies is (Java's TerminologiesObject): the focus of the terminology functions
  TerminologyServices: (v) => v != null && typeof v === 'object'
};

const lowFirst = (s) => s.charAt(0).toLowerCase() + s.substring(1);
const upFirst = (s) => s.charAt(0).toUpperCase() + s.substring(1);
const tail = (p) => p.substring(p.lastIndexOf('.') + 1);

/** A type's code as it's used: the structuredefinition-fhir-type extension's, if it has one (Java's getWorkingCode) */
function workingCode(tr) {
  for (const ext of tr.extension || []) {
    if (ext.url === FHIR_TYPE_EXT) {
      return ext.valueUrl || ext.valueUri || ext.valueString || tr.code;
    }
  }
  return tr.code;
}

function extensionString(ed, url) {
  const ext = (ed.extension || []).find(e => e.url === url);
  return ext ? ext.valueString || ext.valueCode || ext.valueUri || ext.valueUrl || null : null;
}

const snapshotElements = (sd) => (sd && sd.snapshot && Array.isArray(sd.snapshot.element) ? sd.snapshot.element : []);

// the child definitions of each ElementDefinition, by StructureDefinition (ProfileUtilities.getChildMap)
const CHILD_MAPS = new WeakMap();

/**
 * The definitions of an element's children in a StructureDefinition's snapshot (as
 * ProfileUtilities.getChildMap): the elements one level below it, not slices. For an element with
 * a contentReference, those of the element it refers to.
 * @param {Set} [followed] - for the function's own use
 */
function getChildMap(structures, sd, ed, followed = new Set()) {
  if (ed.contentReference) {
    const target = resolveContentReference(structures, sd, ed);
    // followed: the elements whose contentReference has been followed to get here. One that refers to itself, or
    // to one that leads back to it, has no children, and asking again would never end
    if (target.ed === ed || followed.has(ed) || followed.has(target.ed)) {
      throw new Error(`The contentReference '${ed.contentReference}' on element '${ed.id || ed.path}' leads back to the element itself`);
    }
    followed.add(ed);
    return getChildMap(structures, target.sd, target.ed, followed);
  }
  if (typeof ed.path !== 'string') {
    return []; // an element with no path is broken, and has no children
  }
  let bySd = CHILD_MAPS.get(sd);
  if (!bySd) {
    bySd = new Map();
    CHILD_MAPS.set(sd, bySd);
  }
  let list = bySd.get(ed.path);
  if (!list) {
    const prefix = ed.path + '.';
    list = snapshotElements(sd).filter(e => typeof e.path === 'string' && e.path.startsWith(prefix) && !e.path.substring(prefix.length).includes('.') && !e.sliceName);
    bySd.set(ed.path, list);
  }
  return list;
}

// the root Property of each resource type, by context and StructureDefinition: made once, so
// what it works out and keeps (its childCache: the children's properties, their JSON names and
// types, all the way down) is shared by every resource of the type. Made again when the context
// has taken another StructureDefinition
const ROOT_PROPERTIES = new WeakMap();

function rootProperty(structures, sd) {
  const changes = structures.changes ?? 0;
  let cache = ROOT_PROPERTIES.get(structures);
  if (!cache || cache.changes !== changes) {
    cache = { changes, bySd: new WeakMap() };
    ROOT_PROPERTIES.set(structures, cache);
  }
  let property = cache.bySd.get(sd);
  if (!property) {
    property = new Property(structures, snapshotElements(sd)[0], sd);
    cache.bySd.set(sd, property);
  }
  return property;
}

// for a list of child properties (Property.getChildProperties), each JSON name the children can
// have: its property and JSON name, and where they come in the definitions (the order the
// children are made in)
const JSON_NAME_INDEX = new WeakMap();

function jsonNameIndex(props) {
  let index = JSON_NAME_INDEX.get(props);
  if (!index) {
    index = new Map();
    for (let p = 0; p < props.length; p++) {
      const names = props[p].jsonNames();
      for (let j = 0; j < names.length; j++) {
        if (!index.has(names[j].name)) {
          index.set(names[j].name, { prop: props[p], jn: names[j], p, j });
        }
      }
    }
    JSON_NAME_INDEX.set(props, index);
  }
  return index;
}

/** The element a contentReference ("#Questionnaire.item", or url#id) refers to: { sd, ed } */
function resolveContentReference(structures, sd, ed) {
  let ref = ed.contentReference;
  let target = sd;
  if (!ref.startsWith('#')) {
    if (!ref.includes('#')) {
      throw new Error(`Illegal content reference '${ref}'`);
    }
    const url = ref.substring(0, ref.indexOf('#'));
    ref = ref.substring(ref.indexOf('#') + 1);
    if (url !== sd.url) {
      target = structures.findProfileStr ? structures.findProfileStr(url) : structures.fetchStructureDefinition(url);
      if (!target) {
        throw new Error(`Unknown Type in content reference '${ed.contentReference}'`);
      }
    }
  } else {
    ref = ref.substring(1);
  }
  const found = snapshotElements(target).find(e => e.id === ref) || snapshotElements(target).find(e => e.path === ref);
  if (!found) {
    throw new Error(`Unable to resolve ${ed.contentReference} at ${ed.path} on ${target.url}`);
  }
  return { sd: target, ed: found };
}

/**
 * An element's definition: the ElementDefinition, and the StructureDefinition it is in (Java's
 * Property)
 */
class Property {
  /**
   * @param {Object} structures - the StructureDefinition context (library/fhir/structure-definition-context.js)
   * @param {Object} definition - the ElementDefinition
   * @param {Object} structure - the StructureDefinition it's in
   */
  constructor(structures, definition, structure) {
    this.structures = structures;
    this.definition = definition;
    this.structure = structure;
    this.childCache = new Map();
  }

  /** The element's name (the last part of its path, without [x]) */
  getName() {
    const n = tail(this.definition.path);
    return n.endsWith('[x]') ? n.substring(0, n.length - 3) : n;
  }

  /** The type codes the definition allows (working codes), following a content reference */
  typeCodes() {
    const ed = this.definition.contentReference ? resolveContentReference(this.structures, this.structure, this.definition).ed : this.definition;
    return (ed.type || []).map(workingCode);
  }

  /** Whether it can have more than one type (Java's isChoice) */
  isChoice() {
    return new Set((this.definition.type || []).map(t => t.code)).size > 1;
  }

  /** Whether it repeats, in JSON (as the base definition says: profiles don't make arrays) */
  isList() {
    const max = this.definition.base && this.definition.base.max ? this.definition.base.max : this.definition.max;
    return max === '*' || (max != null && Number(max) > 1);
  }

  /**
   * The JSON names the element can have, each with the type it says the element is: { name, type }
   * (a choice element has one for each type: valueString, valueQuantity...; type is null when it
   * is the definition's single type)
   */
  jsonNames() {
    if (this.jsonNameList) {
      return this.jsonNameList;
    }
    const name = this.getName();
    if (this.isChoice()) {
      const seen = new Set();
      this.jsonNameList = [];
      for (const t of this.typeCodes()) {
        if (!seen.has(t)) {
          seen.add(t);
          this.jsonNameList.push({ name: name + upFirst(t), type: t });
        }
      }
    } else {
      this.jsonNameList = [{ name, type: null }];
    }
    return this.jsonNameList;
  }

  /**
   * The element's type, for the JSON name it was found by (Java's getType(elementName)): the
   * resource's name for the root, the type the name says for a choice element, the content
   * reference's type, or the definition's type
   */
  getType(jsonName) {
    const ed = this.definition;
    if (!ed.path.includes('.')) {
      return ed.path;
    }
    const codes = this.typeCodes();
    if (codes.length === 0) {
      return null;
    }
    if (new Set(codes).size > 1) {
      const t = tail(ed.path);
      if (t.endsWith('[x]') && jsonName && jsonName.startsWith(t.substring(0, t.length - 3))) {
        const n = jsonName.substring(t.length - 3);
        return this.structures.isPrimitiveType(lowFirst(n)) ? lowFirst(n) : n;
      }
      const dt = extensionString(ed, DEFAULT_TYPE_EXT);
      if (dt) {
        return dt;
      }
      throw new Error(`The type of ${jsonName} at ${ed.path} isn't one of ${codes.join(', ')}`);
    }
    return codes[0];
  }

  /**
   * The properties of the children of an element of this type (Java's getChildProperties): the
   * definition's own children (a backbone element), or else those of the type's definition (the
   * profile the type names, where there's one, as Java)
   * @param {string} type - the element's (concrete) type
   * @returns {Property[]}
   */
  getChildProperties(type) {
    const cached = this.childCache.get(type);
    if (cached) {
      return cached;
    }
    let sd = this.structure;
    let children = getChildMap(this.structures, sd, this.definition);
    // (as Java's isElementWithOnlyExtension: a typed element whose children here are only extensions)
    const onlyExtensions = (this.definition.type || []).length > 0 && children.every(c => c.path.includes('extension'));
    if (children.length === 0 || onlyExtensions) {
      if (type !== 'xhtml') {
        sd = this.typeDefinition(type);
        if (!sd) {
          throw new Error(`Unable to find the definition of type '${type}' for ${this.definition.path}`);
        }
        children = getChildMap(this.structures, sd, snapshotElements(sd)[0]);
      }
    }
    const res = children.map(ed => new Property(this.structures, ed, sd));
    this.childCache.set(type, res);
    return res;
  }

  /** The definition of a type, as it's used here: the profile the definition names for it, if just one */
  typeDefinition(type) {
    for (const tr of this.definition.type || []) {
      if (workingCode(tr) === type && tr.profile && tr.profile.length === 1) {
        const sd = this.structures.fetchStructureDefinition(tr.profile[0]);
        if (sd) {
          return this.structures.withSnapshot(sd);
        }
      }
    }
    return this.structures.fetchTypeDefinition(type);
  }

  toString() {
    return this.definition.path;
  }
}

class Element {
  constructor() {
    /** the name, as FHIRPath has it ("value") */
    this.name = null;
    /** the name the JSON had ("valueString") */
    this.jsonName = null;
    /** the index in the parent's list, or -1 */
    this.index = -1;
    /** @type {Element|null} */
    this.parent = null;
    /** @type {Property|null} null for a System value */
    this.property = null;
    /** the concrete type (a FHIR type name; for a System value, "System.Boolean" and so on) */
    this.type = null;
    /** a complex type or resource: its JSON object */
    this.json = null;
    /** a primitive, or a System value: its value (undefined if it has none) */
    this.value = undefined;
    /** how a JSON number was written (1.0), where JSON.parse would lose it */
    this.valueText = undefined;
    /** a primitive: the object of its "_name" companion (id, extension), or null */
    this.extras = null;
    /** what's wrong with the element's JSON (its shape isn't what its definition says), or null */
    this.problem = null;
    this.children = null;
    this.unknown = null;
  }

  // ---- making them ------------------------------------------------------------------------

  /**
   * The root element of a resource
   * @param {Object} json - the resource
   * @param {Object} structures - the StructureDefinition context
   * @returns {Element}
   */
  static fromResource(json, structures) {
    if (!json || typeof json !== 'object' || typeof json.resourceType !== 'string') {
      throw new Error('Not a resource: it has no resourceType');
    }
    const sd = structures.fetchTypeDefinition(json.resourceType);
    if (!sd) {
      throw new Error(`Unknown resource type ${json.resourceType}`);
    }
    const e = new Element();
    e.name = json.resourceType;
    e.jsonName = json.resourceType;
    e.property = rootProperty(structures, sd);
    e.type = json.resourceType;
    e.json = json;
    return e;
  }

  /**
   * A System value: what the FHIRPath engine makes (Java's BooleanType, IntegerType, DecimalType...
   * with noExtensions()). The value, by type:
   *  - Boolean: a boolean; String: a string; Integer: a number (Java's int); Long: a BigInt
   *  - Decimal: a BigDecimal (library/utils/big-decimal.js)
   *  - Date: a DateType; DateTime: a DateTimeType; Time: a TimeType (library/fhir/fhirpath/date-time.js)
   *  - Quantity: { value: BigDecimal, unit, system, code } (any of them can be null)
   * @param {string} type - Boolean, String, Integer, Long, Decimal, Date, DateTime, Time, Quantity, ClassInfo ({ namespace, name }: what type() gives), TerminologyServices (what %terminologies is)
   * @param {*} value
   * @param {string} [text] - the text it was made from, kept as its primitive value (as Java's
   *   DecimalType(String) keeps it: 1e3 isn't written as 1E+3)
   * @returns {Element}
   */
  static system(type, value, text = undefined) {
    if (!SYSTEM_TYPES[type]) {
      throw new Error(`Unknown System type ${type}`);
    }
    if (!SYSTEM_VALUE_CHECKS[type](value)) {
      throw new Error(`Not a System.${type} value: ${value}`);
    }
    const e = new Element();
    e.type = 'System.' + type;
    e.value = value;
    e.valueText = text;
    return e;
  }

  // ---- what it is -------------------------------------------------------------------------

  isSystem() {
    return this.property == null;
  }

  /** The type, as Java's fhirType(): a System value as the FHIR primitive the engine uses for it */
  fhirType() {
    return this.isSystem() ? SYSTEM_TYPES[this.type.substring(7)] : this.type;
  }

  /** The System type's name (Boolean...), for a System value; else null */
  systemType() {
    return this.isSystem() ? this.type.substring(7) : null;
  }

  isPrimitive() {
    if (this.isSystem()) {
      return !['System.Quantity', 'System.ClassInfo', 'System.TerminologyServices'].includes(this.type);
    }
    return this.structures().isPrimitiveType(this.type);
  }

  isResource() {
    if (this.isSystem()) {
      return false;
    }
    const sd = this.structures().fetchTypeDefinition(this.type);
    return sd != null && sd.kind === 'resource';
  }

  hasValue() {
    return this.value !== undefined && this.value !== null;
  }

  /**
   * The value, as text (Java's primitiveValue): a number as it was written; a System value as
   * Java writes it (a decimal by BigDecimal.toString(), a date or time as it was read or last
   * written); null for a Quantity
   */
  primitiveValue() {
    if (!this.hasValue()) {
      return null;
    }
    if (this.valueText !== undefined) {
      return this.valueText;
    }
    if (this.isSystem()) {
      switch (this.type) {
        case 'System.Quantity':
        case 'System.ClassInfo':
        case 'System.TerminologyServices':
          return null;
        case 'System.Date':
        case 'System.DateTime':
        case 'System.Time':
        case 'System.Decimal':
          return this.value.primitiveValue ? this.value.primitiveValue() : this.value.toString();
        default:
          return String(this.value);
      }
    }
    return String(this.value);
  }

  /** The value as FHIRPath writes it: @ before a date or date-time, @T before a time */
  fpValue() {
    const v = this.primitiveValue();
    if (v == null) {
      return null;
    }
    const t = this.fhirType();
    if (t === 'date' || t === 'dateTime' || t === 'instant') {
      return '@' + v;
    }
    return t === 'time' ? '@T' + v : v;
  }

  structures() {
    return this.property.structures;
  }

  getDefinition() {
    return this.property ? this.property.definition : null;
  }

  getStructure() {
    return this.property ? this.property.structure : null;
  }

  /** The element's path (Patient.name[0].given[1]) */
  getPath() {
    if (this.parent == null) {
      return this.name || this.type;
    }
    return this.parent.getPath() + '.' + this.name + (this.index >= 0 ? `[${this.index}]` : '');
  }

  /** The resource this element is in (itself, for a resource): the nearest one up */
  getResource() {
    let e = this;
    while (e != null && !e.isResource()) {
      e = e.parent;
    }
    return e;
  }

  /** The outermost element */
  getRoot() {
    let e = this;
    while (e.parent != null) {
      e = e.parent;
    }
    return e;
  }

  // ---- children ---------------------------------------------------------------------------

  /**
   * The children, in the definition's order (each list in its order): made the first time,
   * then kept. A primitive's are its id and extensions; a System value has none
   * @returns {Element[]}
   */
  getChildren() {
    if (this.children == null) {
      this.makeChildren();
    }
    return this.children;
  }

  /**
   * The children with a name. With allowPolymorphicNames, a choice element's JSON name
   * (valueString) finds it too
   * @returns {Element[]}
   */
  getChildrenByName(name, allowPolymorphicNames = false) {
    return this.getChildren().filter(c => c.name === name || (allowPolymorphicNames && c.jsonName === name));
  }

  /** The names of properties in the JSON that the definitions don't have */
  getUnknownProperties() {
    if (this.children == null) {
      this.makeChildren();
    }
    return this.unknown;
  }

  makeChildren() {
    this.children = [];
    this.unknown = [];
    if (this.isSystem()) {
      return;
    }
    const src = this.isPrimitive() ? this.extras : this.json;
    if (src == null || typeof src !== 'object') {
      return;
    }
    // from the JSON's own keys (name and _name), looked up in the properties' JSON names (a
    // choice element has dozens: valueString, valueQuantity...), then made in the definitions' order
    const index = jsonNameIndex(this.property.getChildProperties(this.type));
    const primitive = this.isPrimitive();
    const found = [];
    const seen = new Set();
    for (const k of Object.keys(src)) {
      if (k === 'resourceType' || k === 'fhir_comments') {
        continue;
      }
      const name = k.startsWith('_') ? k.substring(1) : k;
      const hit = index.get(name);
      if (!hit || (primitive && hit.prop.getName() === 'value')) {
        // (a primitive's value is the element's)
        this.unknown.push(k);
      } else if (!seen.has(name)) {
        seen.add(name);
        found.push(hit);
      }
    }
    found.sort((a, b) => a.p - b.p || a.j - b.j);
    for (const { prop, jn } of found) {
      const type = jn.type || prop.getType(jn.name);
      this.addChildren(prop, jn.name, type, src[jn.name], src['_' + jn.name], src);
    }
  }

  addChildren(prop, jsonName, type, value, extras, holder) {
    const structures = this.structures();
    const primitive = structures.isPrimitiveType(type);
    const present = (v) => v !== undefined && v !== null;
    if (Array.isArray(value) || Array.isArray(extras)) {
      // (one a list and the other not: the one that isn't is taken as a list of one)
      const values = Array.isArray(value) ? value : present(value) ? [value] : [];
      const others = Array.isArray(extras) ? extras : present(extras) ? [extras] : [];
      const first = this.children.length;
      for (let i = 0; i < Math.max(values.length, others.length); i++) {
        const v = values[i];
        const x = others[i];
        if (!present(v) && !present(x)) {
          continue;
        }
        this.children.push(this.makeChild(prop, jsonName, type, primitive, v, x, i, values));
      }
      const added = this.children[first];
      if (added && !added.problem) {
        if (!prop.isList()) {
          added.problem = `${jsonName} should not be a list`;
        } else if ((present(value) && !Array.isArray(value)) || (present(extras) && !Array.isArray(extras))) {
          added.problem = `${jsonName} and _${jsonName} should both be lists`;
        }
      }
    } else {
      const e = this.makeChild(prop, jsonName, type, primitive, value, extras, -1, holder);
      if (prop.isList() && !e.problem) {
        e.problem = `${jsonName} should be a list`;
      }
      this.children.push(e);
    }
  }

  makeChild(prop, jsonName, type, primitive, value, extras, index, holder) {
    const e = new Element();
    e.name = prop.getName();
    e.jsonName = jsonName;
    e.index = prop.isList() ? (index >= 0 ? index : 0) : index;
    e.parent = this;
    e.property = prop;
    if (primitive) {
      e.type = type;
      if (value !== null && typeof value === 'object') {
        e.problem = `The value of ${jsonName} should be a ${type}, not ${Array.isArray(value) ? 'a list' : 'an object'}`;
      } else {
        e.value = value === null ? undefined : value;
        if (typeof value === 'number') {
          e.valueText = writtenAs(holder, index >= 0 ? index : jsonName);
        }
      }
      if (extras !== undefined && extras !== null && (typeof extras !== 'object' || Array.isArray(extras))) {
        e.problem = e.problem || `The _${jsonName} of ${jsonName} should be an object`;
      } else {
        e.extras = extras || null;
      }
    } else if (value !== undefined && value !== null && (typeof value !== 'object' || Array.isArray(value))) {
      e.type = type;
      e.problem = `The value of ${jsonName} should be an object (a ${type}), not ${Array.isArray(value) ? 'a list' : 'a ' + typeof value}`;
    } else {
      // a resource in a resource (contained, Bundle.entry.resource...) is the type it says it is:
      // its children come from that type's definition (the property's own type is Resource)
      const rt = value && typeof value === 'object' && typeof value.resourceType === 'string' ? value.resourceType : null;
      const sd = rt ? this.structures().fetchTypeDefinition(rt) : null;
      e.type = sd && sd.kind === 'resource' ? rt : type;
      e.json = value;
    }
    return e;
  }

  toString() {
    return this.isSystem() ? `${this.type}: ${this.value}` : `${this.getPath()} (${this.type})`;
  }
}

module.exports = { Element, Property, getChildMap, workingCode, SYSTEM_TYPES, SD_PREFIX, FHIRPATH_SYSTEM };
