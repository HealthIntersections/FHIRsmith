//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The runtime the transpiled Java convertors (library/fhir/convertors/java, made by
 * tools/java-convertors/transpile.py from org.hl7.fhir.convertors) run on: the parts of the Java
 * object models and the Java library they use, over FHIR JSON.
 *
 * Model objects. A JObject is a view of a JSON object (a resource, a datatype or a backbone
 * element) as the Java model class for it: it knows its version (r4, r5, r6) and its key in that
 * version's type model (library/fhir/fhir-model.js: the type, or the backbone element's path, as
 * Java's fhirType() is), and has the methods the Java class has, made from the model:
 * hasX(), getX(), getXElement(), setX(), setXElement(), addX(), getXList(), getXFirstRep(), the
 * typed getters for choice elements (getValueStringType(), getValueCodeableConcept()), and the
 * Base methods the convertors use (fhirType(), isEmpty(), copy(), equalsDeep(), the extension
 * methods, getChildByName(), setProperty() and so on).
 *
 * Primitives. A JPrim is a Java PrimitiveType: a holder ({ value, id, extension, text } - see
 * conversion-support) and, if it's an element of an object, where it is, so that a change to it
 * is a change to the object (as it is in Java, where the element is the object).
 *
 * Auto-creation. Java's getX() makes a value that's not there (and attaches it to the object).
 * Here, it makes a value that attaches itself when something is put in it: reading a source
 * never changes it. Whatever is left empty is taken out when the conversion is done (prune), as
 * the Java JSON composer leaves out empty elements.
 *
 * Lists. A model list (getX() of a repeating element) is a LiveList: a view of the JSON array
 * that changes it. Java collections made in the code are JLists (arrays with the Java List
 * methods), Sets and Maps. The Java methods whose meaning depends on what they're called on
 * (equals, contains, isEmpty, size, get, add...) are called through m().
 *
 * Enumerations are codes: an enum constant is its code (the transpiler looks them up), and
 * getValue() of an Enumeration is its code. NULL (no code) is null.
 *
 * @module library/fhir/convertors/java/runtime
 */

const S = require('../conversion-support');
const fhirJson = require('../../fhir-json');

// ======================================================================================
// models and the conversion context

let MODELS = null;

/**
 * The type models the objects are views over (see conversion-models)
 * @param {{r4: FhirModel, r5: FhirModel, r6: FhirModel}} models
 */
function setModels(models) {
  MODELS = models;
}

function model(ver) {
  const m = MODELS && MODELS[ver];
  if (!m) {
    throw new Error(`There is no ${ver} model (java/runtime setModels)`);
  }
  return m;
}

/** org.hl7.fhir.convertors.context.ConversionContext*: a stack, as conversion is synchronous */
class ConversionContext {
  constructor(name) {
    this.name = name;
    this.stack = [];
  }

  init(vc) {
    this.stack.push(vc);
  }

  close() {
    this.stack.pop();
  }

  current() {
    if (this.stack.length === 0) {
      throw new S.FHIRException(`There is no conversion in progress (ConversionContext${this.name} is not initialised)`);
    }
    return this.stack[this.stack.length - 1];
  }
}

const CONTEXTS = {};

/** ConversionContext40_N.INSTANCE etc */
function context(name) {
  let c = CONTEXTS[name];
  if (!c) {
    c = CONTEXTS[name] = new ConversionContext(name);
    c['getVersionConvertor_' + name] = () => c.current();
  }
  return c;
}

// ======================================================================================
// Java exceptions

class JavaException extends Error {
  constructor(message, cause) {
    super(message === undefined || message === null ? '' : String(message));
    this.name = this.constructor.name;
    if (cause) {
      this.cause = cause;
    }
  }

  getMessage() {
    return this.message;
  }
}

class IllegalArgumentException extends JavaException {}
class IllegalStateException extends JavaException {}
class ClassCastException extends JavaException {}
class UnsupportedOperationException extends JavaException {}
class NumberFormatException extends IllegalArgumentException {}
class IndexOutOfBoundsException extends JavaException {}

S.FHIRException.prototype.getMessage = function () {
  return this.message;
};

const EXCEPTIONS = {
  FHIRException: S.FHIRException,
  FHIRFormatError: S.FHIRException,
  DefinitionException: S.FHIRException,
  IllegalArgumentException,
  IllegalStateException,
  ClassCastException,
  UnsupportedOperationException,
  NumberFormatException,
  IndexOutOfBoundsException,
  Error,
  RuntimeException: Error,
  Exception: Error,
  Throwable: Error
};

/** new SomeException(message): a Java exception class by its simple name */
function exception(name) {
  return EXCEPTIONS[name] || Error;
}

/** Whether a thrown value is one of the Java exception types (by simple name) a catch clause names */
function isException(e, names) {
  for (const n of names) {
    if (['Exception', 'Throwable', 'RuntimeException', 'Error'].includes(n)) {
      return true;
    }
    if (n === 'NullPointerException' && e instanceof TypeError) {
      return true;
    }
    if (n === 'IllegalArgumentException' && e instanceof RangeError) {
      return true;
    }
    const c = EXCEPTIONS[n];
    if (c && c !== Error && e instanceof c) {
      return true;
    }
  }
  return false;
}

// ======================================================================================
// names

function cap(s) {
  return s.charAt(0).toUpperCase() + s.substring(1);
}

// what Java calls the element in method names (getClass_ for class)
function javaName(name) {
  return name === 'class' ? 'Class_' : cap(name);
}

// the Java classes of the primitive types (and the ones they extend)
const PRIMITIVE_CLASSES = {
  string: ['StringType'],
  code: ['CodeType', 'StringType'],
  markdown: ['MarkdownType', 'StringType'],
  id: ['IdType', 'UriType'],
  uri: ['UriType'],
  url: ['UrlType', 'UriType'],
  canonical: ['CanonicalType', 'UriType'],
  oid: ['OidType', 'UriType'],
  uuid: ['UuidType', 'UriType'],
  integer: ['IntegerType'],
  positiveInt: ['PositiveIntType', 'IntegerType'],
  unsignedInt: ['UnsignedIntType', 'IntegerType'],
  integer64: ['Integer64Type'],
  decimal: ['DecimalType'],
  boolean: ['BooleanType'],
  date: ['DateType', 'BaseDateTimeType'],
  dateTime: ['DateTimeType', 'BaseDateTimeType'],
  instant: ['InstantType', 'BaseDateTimeType'],
  time: ['TimeType'],
  base64Binary: ['Base64BinaryType'],
  xhtml: ['XhtmlNode']
};

/** The FHIR type of a Java primitive class (StringType: string) */
const PRIMITIVE_TYPES = {};
for (const [t, cs] of Object.entries(PRIMITIVE_CLASSES)) {
  PRIMITIVE_TYPES[cs[0]] = t;
}

// the suffix of a choice element's typed methods for a type (getValueStringType, getValueQuantity)
function typeSuffix(ver, type) {
  if (PRIMITIVE_CLASSES[type]) {
    return PRIMITIVE_CLASSES[type][0];
  }
  return cap(type);
}

// the types that Quantity's Java class is the superclass of
const QUANTITY_KINDS = ['Age', 'Count', 'Distance', 'Duration', 'SimpleQuantity', 'MoneyQuantity'];

// ======================================================================================
// holders (see conversion-support): reading and writing primitives in JSON, by index too

function primitiveJson(ver, type) {
  if (type === 'xhtml') {
    return 'xhtml';
  }
  const p = model(ver).primitives[type];
  return p || 'string';
}

function copyHolder(h) {
  const r = {};
  if (h) {
    if (h.value !== undefined && h.value !== null) {
      r.value = h.value;
      if (h.text !== undefined) {
        r.text = h.text;
      }
    }
    if (h.id !== undefined && h.id !== null) {
      r.id = h.id;
    }
    if (Array.isArray(h.extension) && h.extension.length > 0) {
      r.extension = [...h.extension];
    }
  }
  return r;
}

function readHolder(obj, json, index) {
  if (index === null || index === undefined) {
    const h = {};
    const v = obj[json];
    if (v !== undefined && v !== null) {
      h.value = v;
      if (typeof v === 'number') {
        const t = fhirJson.writtenAs(obj, json);
        if (t !== undefined) {
          h.text = t;
        }
      }
    }
    const e = obj['_' + json];
    if (e && typeof e === 'object') {
      if (e.id !== undefined && e.id !== null) {
        h.id = e.id;
      }
      if (Array.isArray(e.extension) && e.extension.length > 0) {
        h.extension = [...e.extension];
      }
    }
    return h;
  }
  const vs = Array.isArray(obj[json]) ? obj[json] : [];
  const es = Array.isArray(obj['_' + json]) ? obj['_' + json] : [];
  const v = vs[index];
  const e = es[index];
  const h = {};
  if (v !== undefined && v !== null) {
    h.value = v;
    if (typeof v === 'number') {
      const t = fhirJson.writtenAs(vs, index);
      if (t !== undefined) {
        h.text = t;
      }
    }
  }
  if (e && typeof e === 'object') {
    if (e.id !== undefined && e.id !== null) {
      h.id = e.id;
    }
    if (Array.isArray(e.extension) && e.extension.length > 0) {
      h.extension = [...e.extension];
    }
  }
  return h;
}

function elementPart(h) {
  const e = {};
  if (h.id !== undefined && h.id !== null && h.id !== '') {
    e.id = h.id;
  }
  if (Array.isArray(h.extension) && h.extension.length > 0) {
    e.extension = [...h.extension];
  }
  return Object.keys(e).length > 0 ? e : null;
}

function writeHolder(obj, json, index, h) {
  if (index === null || index === undefined) {
    S.setPrimitive(obj, json, copyHolder(h));
    return;
  }
  let vs = obj[json];
  if (!Array.isArray(vs)) {
    vs = obj[json] = [];
  }
  let es = obj['_' + json];
  const e = elementPart(h);
  if (e && !Array.isArray(es)) {
    es = obj['_' + json] = [];
  }
  while (vs.length <= index) {
    vs.push(null);
  }
  if (Array.isArray(es)) {
    while (es.length <= index) {
      es.push(null);
    }
  }
  if (h.value !== undefined && h.value !== null) {
    vs[index] = h.value;
    if (h.text !== undefined) {
      fhirJson.remember(vs, index, h.text);
    }
  } else {
    vs[index] = null;
  }
  if (Array.isArray(es)) {
    es[index] = e;
  }
}

// the number of items in a repeating primitive element (the longer of the two arrays)
function primitiveCount(obj, json) {
  return Math.max(Array.isArray(obj[json]) ? obj[json].length : 0, Array.isArray(obj['_' + json]) ? obj['_' + json].length : 0);
}

function holderHasContent(h) {
  return !!h && ((h.value !== undefined && h.value !== null && h.value !== '') || (h.id !== undefined && h.id !== null && h.id !== '') ||
    (Array.isArray(h.extension) && h.extension.length > 0));
}

// a value for a primitive of a type, from a string (or a JS value)
function primitiveValueFor(ver, type, v) {
  if (v === undefined || v === null) {
    return { value: undefined };
  }
  const kind = primitiveJson(ver, type);
  if (kind === 'number') {
    if (typeof v === 'number') {
      return { value: v };
    }
    const s = String(v).trim();
    const n = Number(s);
    if (s === '' || Number.isNaN(n)) {
      throw new NumberFormatException(`For input string: "${v}"`);
    }
    return String(n) === s ? { value: n } : { value: n, text: s };
  }
  if (kind === 'boolean') {
    if (typeof v === 'boolean') {
      return { value: v };
    }
    const s = String(v);
    if (s === 'true' || s === 'false') {
      return { value: s === 'true' };
    }
    throw new IllegalArgumentException(`Invalid boolean string: '${v}'`);
  }
  return { value: typeof v === 'string' ? v : String(v) };
}

// ======================================================================================
// enumerations

const ENUMS = {};
let enumsLoaded = false;

function enums() {
  if (!enumsLoaded) {
    enumsLoaded = true;
    try {
      Object.assign(ENUMS, require('./enums'));
    } catch (e) {
      // none made yet
    }
  }
  return ENUMS;
}

/** The enumerations the transpiled code uses: { fully qualified enum name: { CONSTANT: code } } */
function registerEnums(table) {
  Object.assign(ENUMS, table);
}

const ENUM_CODES = new Map();

// the codes of an enumeration, as a Set (null if it's not known)
function enumCodes(name) {
  let c = ENUM_CODES.get(name);
  if (c === undefined) {
    const e = enums()[name];
    c = e ? new Set(Object.values(e)) : null;
    ENUM_CODES.set(name, c);
  }
  return c;
}

/** XEnumFactory.fromCode / X.fromCode: the code, if the enumeration has it (else Java throws) */
function enumFromCode(name, code) {
  if (code === null || code === undefined || code === '') {
    return null;
  }
  const e = enumCodes(name);
  if (e && !e.has(code)) {
    throw new S.FHIRException(`Unknown ${name.substring(name.lastIndexOf('.') + 1)} code '${code}'`);
  }
  return code;
}

// ======================================================================================
// primitives

class JPrim {
  /**
   * @param {string} ver
   * @param {string} type - the FHIR type
   * @param {Object} h - the holder
   * @param {Object} [binding] - { owner, json, index }: where it is
   * @param {string} [enumName] - the enumeration, for an Enumeration
   */
  constructor(ver, type, h, binding, enumName) {
    this.__ver = ver;
    this.__type = type;
    this.h = h || {};
    this.__b = binding || null;
    this.__enum = enumName || null;
  }

  // a change: written where it is
  _sync() {
    if (this.__b) {
      this.__b.owner._writePrim(this.__b.json, this.__b.index, this.h);
    }
  }

  _bind(owner, json, index) {
    this.__b = { owner, json, index: index === undefined ? null : index };
  }

  fhirType() {
    return this.__type;
  }

  isPrimitive() {
    return true;
  }

  isResource() {
    return false;
  }

  hasValue() {
    return this.h.value !== undefined && this.h.value !== null && (this.__type === 'boolean' || this.h.value !== '');
  }

  hasPrimitiveValue() {
    return this.hasValue();
  }

  getValue() {
    return this.h.value === undefined ? null : this.h.value;
  }

  setValue(v) {
    if (v instanceof JPrim) {
      v = v.getValue();
    }
    if (v === null || v === undefined) {
      delete this.h.value;
      delete this.h.text;
    } else {
      if (this.__enum && typeof v === 'string') {
        enumFromCode(this.__enum, v);
      }
      const pv = primitiveValueFor(this.__ver, this.__type, v);
      this.h.value = pv.value;
      if (pv.text !== undefined) {
        this.h.text = pv.text;
      } else {
        delete this.h.text;
      }
    }
    this._sync();
    return this;
  }

  getValueAsString() {
    return S.primitiveValue(this.h);
  }

  asStringValue() {
    return S.primitiveValue(this.h);
  }

  primitiveValue() {
    return S.primitiveValue(this.h);
  }

  toString() {
    const v = S.primitiveValue(this.h);
    return v === null ? 'null' : v;
  }

  setValueAsString(s) {
    if (this.__enum && s !== null && s !== undefined) {
      const e = enumCodes(this.__enum);
      if (e && !e.has(s)) {
        throw new IllegalArgumentException(`Unknown ${this.__enum.substring(this.__enum.lastIndexOf('.') + 1)} code '${s}'`);
      }
    }
    return this.setValue(s);
  }

  getCode() {
    return this.getValue();
  }

  /** Enumeration.getEnumFactory(): reads and writes the codes of this enumeration */
  getEnumFactory() {
    const name = this.__enum;
    return {
      fromCode: code => enumFromCode(name, code),
      toCode: code => code
    };
  }

  hasCode() {
    return this.hasValue();
  }

  toCode() {
    return this.getValue();
  }

  booleanValue() {
    return this.h.value === true;
  }

  isEmpty() {
    return !holderHasContent(this.h);
  }

  hasId() {
    return this.h.id !== undefined && this.h.id !== null && this.h.id !== '';
  }

  getId() {
    return this.hasId() ? this.h.id : null;
  }

  setId(id) {
    if (id === null || id === undefined || id === '') {
      delete this.h.id;
    } else {
      this.h.id = String(id);
    }
    this._sync();
    return this;
  }

  getIdElement() {
    return new JPrim(this.__ver, 'string', this.hasId() ? { value: this.h.id } : {});
  }

  copy() {
    return new JPrim(this.__ver, this.__type, deepCopyHolder(this.h), null, this.__enum);
  }

  equalsDeep(other) {
    // (not the holder's text: how a number was written isn't part of its value)
    return other instanceof JPrim && canonical({ ...this.h, text: undefined }) === canonical({ ...other.h, text: undefined });
  }

  equalsShallow(other) {
    return other instanceof JPrim && this.getValue() === other.getValue();
  }

  equals(other) {
    return other instanceof JPrim && this.getValue() === other.getValue() && this.__type === other.__type;
  }

  // ---- extensions (on the holder) ----

  _extensions() {
    return Array.isArray(this.h.extension) ? this.h.extension : [];
  }

  _extensionStore() {
    const self = this;
    return {
      ver: this.__ver,
      read: () => self._extensions(),
      write: list => {
        if (list.length) {
          self.h.extension = list;
        } else {
          delete self.h.extension;
        }
        self._sync();
      }
    };
  }

  getExtension() {
    return new LiveList(this._extensionStore(), 'complex', 'Extension');
  }

  getExtensionList() {
    return this.getExtension();
  }

  hasExtension(...urls) {
    return extHas(this._extensions(), urls);
  }

  getExtensionByUrl(url) {
    return extByUrl(this.__ver, this._extensions(), url, this._extensionStore());
  }

  getExtensionsByUrl(...urls) {
    return extsByUrl(this.__ver, this._extensions(), urls);
  }

  getExtensionString(url) {
    return extString(this._extensions(), url);
  }

  addExtension(...args) {
    return extAdd(this, this.__ver, this._extensionStore(), args);
  }

  removeExtension(url) {
    const list = this._extensions().filter(e => e.url !== url);
    this._extensionStore().write(list);
  }

  getChildByName(name) {
    if (name === 'value') {
      return new JProperty(this.__ver, 'value', this.__type, false, this.hasValue() ? [this] : [], null);
    }
    if (name === 'id') {
      return new JProperty(this.__ver, 'id', 'string', false, this.hasId() ? [this.getIdElement()] : [], null);
    }
    if (name === 'extension') {
      return new JProperty(this.__ver, 'extension', 'Extension', true, this.getExtension().toArray(), null);
    }
    return null;
  }
}

function deepCopyHolder(h) {
  const r = copyHolder(h);
  if (r.extension) {
    r.extension = fhirJson.clone(r.extension);
  }
  return r;
}

function canonical(v) {
  return JSON.stringify(sortKeys(v));
}

function sortKeys(v) {
  if (Array.isArray(v)) {
    return v.map(sortKeys);
  }
  if (v && typeof v === 'object') {
    const r = {};
    for (const k of Object.keys(v).sort()) {
      if (v[k] !== undefined) {
        r[k] = sortKeys(v[k]);
      }
    }
    return r;
  }
  return v;
}

// ======================================================================================
// extensions (shared by objects and primitives)

function extHas(list, urls) {
  urls = varargs(urls);
  if (urls.length === 0) {
    return list.some(e => !S.isEmpty(e));
  }
  return list.some(e => urls.includes(e.url));
}

function extByUrl(ver, list, url, store) {
  const found = [];
  list.forEach((e, i) => {
    if (e.url === url) {
      found.push(i);
    }
  });
  if (found.length === 0) {
    return null;
  }
  if (found.length > 1) {
    throw new IllegalArgumentException(`Url ${url} must have only one match`);
  }
  return wrapListItem(ver, 'Extension', store, found[0]);
}

function extsByUrl(ver, list, urls) {
  urls = varargs(urls);
  const res = new JList();
  for (const e of list) {
    if (urls.includes(e.url)) {
      res.push(obj(ver, 'Extension', e, null));
    }
  }
  return res;
}

function extString(list, url) {
  const found = list.filter(e => e.url === url);
  if (found.length === 0) {
    return null;
  }
  if (found.length > 1) {
    throw new S.FHIRException(`Multiple matching extensions found for extension '${url}'`);
  }
  const tv = S.extensionValue(found[0]);
  if (!tv || !S.hasTyped(tv)) {
    return null;
  }
  if (!S.isPrimitiveType(tv.type)) {
    throw new S.FHIRException(`Extension '${url}' could not be converted to a string`);
  }
  return S.primitiveValue(tv.v);
}

// addExtension(): a new extension; addExtension(ext): add it; addExtension(url, value): a new one with the value
function extAdd(self, ver, store, args) {
  if (args.length === 0) {
    const ext = obj(ver, 'Extension', {}, null);
    const list = [...store.read(), ext.__raw];
    store.write(list);
    ext.__b = { store, index: list.length - 1 };
    return ext;
  }
  if (args.length === 1) {
    const ext = args[0];
    if (ext === null || ext === undefined) {
      return self;
    }
    const list = [...store.read(), raw(ext)];
    store.write(list);
    ext.__b = { store, index: list.length - 1 };
    ext.__attached = true;
    return self;
  }
  const ext = obj(ver, 'Extension', { url: args[0] }, null);
  if (args[1] !== null && args[1] !== undefined) {
    ext.setValue(args[1]);
  }
  store.write([...store.read(), ext.__raw]);
  return self;
}

// ======================================================================================
// lists

/** A Java List made in the code (an array, with the List methods) */
class JList extends Array {
  static from(it) {
    const l = new JList();
    for (const x of iter(it)) {
      l.push(x);
    }
    return l;
  }

  static of(...items) {
    const l = new JList();
    l.push(...items);
    return l;
  }
}

/**
 * A model list: getX() of a repeating element, a view of the JSON. store: { ver, read(): the
 * items (JSON objects, or holders for primitives), write(items) }
 */
class LiveList {
  constructor(store, kind, type, enumName) {
    this.store = store;
    this.kind = kind; // complex | prim | resource
    this.type = type; // the item type (or key)
    this.enumName = enumName || null;
  }

  _items() {
    return this.store.read();
  }

  size() {
    return this._items().length;
  }

  get length() {
    return this.size();
  }

  isEmpty() {
    return this.size() === 0;
  }

  get(i) {
    const items = this._items();
    if (i < 0 || i >= items.length) {
      throw new IndexOutOfBoundsException(`Index ${i} out of bounds for length ${items.length}`);
    }
    return this._wrap(i);
  }

  _wrap(i) {
    if (this.kind === 'prim') {
      const self = this;
      const p = new JPrim(this.store.ver, this.type, copyHolder(this._items()[i]), null, this.enumName);
      p.__b = {
        owner: {
          _writePrim(json, index, h) {
            const items = [...self._items()];
            items[index] = copyHolder(h);
            self.store.write(items);
          }
        },
        json: null,
        index: i
      };
      return p;
    }
    return wrapListItem(this.store.ver, this.kind === 'resource' ? null : this.type, this.store, i);
  }

  toArray() {
    const res = new JList();
    for (let i = 0; i < this.size(); i++) {
      res.push(this._wrap(i));
    }
    return res;
  }

  [Symbol.iterator]() {
    return this.toArray()[Symbol.iterator]();
  }

  _item(x) {
    if (this.kind === 'prim') {
      if (x instanceof JPrim) {
        return copyHolder(x.h);
      }
      return primitiveValueFor(this.store.ver, this.type, x);
    }
    return raw(x);
  }

  add(a, b) {
    if (b !== undefined) {
      const items = [...this._items()];
      items.splice(a, 0, this._item(b));
      this.store.write(items);
      return;
    }
    const items = [...this._items(), this._item(a)];
    this.store.write(items);
    if (this.kind === 'prim' && a instanceof JPrim) {
      a.__b = this._wrap(items.length - 1).__b;
    } else if (a instanceof JObjectBase) {
      a.__b = { store: this.store, index: items.length - 1 };
      a.__attached = true;
    }
    return true;
  }

  addAll(c) {
    for (const x of iter(c)) {
      this.add(x);
    }
    return true;
  }

  set(i, x) {
    const items = [...this._items()];
    const old = this._wrap(i);
    items[i] = this._item(x);
    this.store.write(items);
    return old;
  }

  remove(x) {
    const items = [...this._items()];
    if (typeof x === 'number') {
      const old = this._wrap(x);
      items.splice(x, 1);
      this.store.write(items);
      return old;
    }
    const r = raw(x);
    const i = items.findIndex(it => it === r || (this.kind === 'prim' && x instanceof JPrim && canonical(it) === canonical(x.h)));
    if (i < 0) {
      return false;
    }
    items.splice(i, 1);
    this.store.write(items);
    return true;
  }

  removeIf(pred) {
    const all = this.toArray();
    const items = this._items();
    const keep = [];
    let removed = false;
    all.forEach((w, i) => {
      if (pred(w)) {
        removed = true;
      } else {
        keep.push(items[i]);
      }
    });
    if (removed) {
      this.store.write(keep);
    }
    return removed;
  }

  clear() {
    this.store.write([]);
  }

  contains(x) {
    return this.toArray().some(w => equals(w, x));
  }

  indexOf(x) {
    return this.toArray().findIndex(w => equals(w, x));
  }

  stream() {
    return new JStream(this.toArray());
  }

  equals(o) {
    return listEquals(this, o);
  }

  forEach(f) {
    this.toArray().forEach(x => f(x));
  }

  iterator() {
    return javaIterator(this.toArray());
  }

  subList(a, b) {
    return JList.from(this.toArray().slice(a, b));
  }

  getFirst() {
    return this.get(0);
  }

  getLast() {
    return this.get(this.size() - 1);
  }
}

function javaIterator(arr) {
  let i = 0;
  return {
    hasNext: () => i < arr.length,
    next: () => arr[i++]
  };
}

/** for (x : c): what to iterate over */
function iter(c) {
  if (c === null || c === undefined) {
    throw new TypeError('Cannot iterate over null');
  }
  if (c instanceof LiveList) {
    return c.toArray();
  }
  if (c instanceof Map) {
    return [...c.entries()].map(([k, v]) => mapEntry(k, v));
  }
  return c;
}

function mapEntry(k, v) {
  return { getKey: () => k, getValue: () => v };
}

/** Java varargs: a single array argument is the arguments */
function varargs(args) {
  if (args.length === 1 && (Array.isArray(args[0]) || args[0] instanceof LiveList)) {
    return [...iter(args[0])];
  }
  return args.filter(a => a !== undefined);
}

// ======================================================================================
// streams

class JStream {
  constructor(items) {
    this.items = items;
  }

  map(f) {
    return new JStream(this.items.map(x => f(x)));
  }

  filter(f) {
    return new JStream(this.items.filter(x => f(x)));
  }

  flatMap(f) {
    return new JStream(this.items.flatMap(x => [...iter(f(x).items || f(x))]));
  }

  collect(c) {
    return c(this.items);
  }

  toList() {
    return JList.from(this.items);
  }

  anyMatch(f) {
    return this.items.some(x => f(x));
  }

  allMatch(f) {
    return this.items.every(x => f(x));
  }

  noneMatch(f) {
    return !this.items.some(x => f(x));
  }

  findFirst() {
    return new Optional(this.items.length ? this.items[0] : null);
  }

  findAny() {
    return this.findFirst();
  }

  forEach(f) {
    this.items.forEach(x => f(x));
  }

  count() {
    return this.items.length;
  }

  distinct() {
    const res = [];
    for (const x of this.items) {
      if (!res.some(y => equals(x, y))) {
        res.push(x);
      }
    }
    return new JStream(res);
  }

  sorted(cmp) {
    const res = [...this.items];
    res.sort(cmp ? (a, b) => (typeof cmp === 'function' ? cmp(a, b) : cmp.compare(a, b)) : (a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return new JStream(res);
  }

  limit(n) {
    return new JStream(this.items.slice(0, n));
  }

  skip(n) {
    return new JStream(this.items.slice(n));
  }

  toArray() {
    return [...this.items];
  }
}

class Optional {
  constructor(v) {
    this.v = v === undefined ? null : v;
  }

  isPresent() {
    return this.v !== null;
  }

  isEmpty() {
    return this.v === null;
  }

  get() {
    if (this.v === null) {
      throw new JavaException('No value present');
    }
    return this.v;
  }

  orElse(o) {
    return this.v === null ? o : this.v;
  }

  ifPresent(f) {
    if (this.v !== null) {
      f(this.v);
    }
  }

  map(f) {
    return new Optional(this.v === null ? null : f(this.v));
  }
}

const Collectors = {
  toList: () => items => JList.from(items),
  toSet: () => items => new JSet(items),
  joining: (sep = '') => items => items.map(x => (x === null ? 'null' : String(x))).join(sep)
};

// ======================================================================================
// model objects

/** The JSON (or holder) a value is a view of */
function raw(x) {
  if (x instanceof JObjectBase) {
    return x.__raw;
  }
  if (x instanceof JPrim) {
    return x.h;
  }
  return x;
}

// a list item as a view (wrapping a raw object in a list store, attached)
function wrapListItem(ver, key, store, i, cls) {
  const r = store.read()[i];
  const k = key || (r && r.resourceType) || 'Resource';
  const o = obj(ver, k, r, null, cls);
  o.__b = { store, index: i };
  o.__attached = true;
  return o;
}

class JObjectBase {
  /**
   * @param {string} ver
   * @param {string} key - the type, or backbone path (the model key)
   * @param {Object} r - the JSON object
   * @param {Object} [binding] - for a value made by getX(): where it goes when something is put in it
   * @param {string} [cls] - the Java class, if it isn't the type (SimpleQuantity)
   */
  constructor(ver, key, r, binding, cls) {
    this.__ver = ver;
    this.__key = key;
    this.__raw = r;
    this.__b = binding || null;
    this.__attached = !binding;
    this.__cls = cls || null;
  }

  // put a value made by getX() where it goes (and its parent, if it's not there either)
  _attach() {
    if (this.__attached) {
      return;
    }
    const b = this.__b;
    b.owner._attach();
    const pr = b.owner.__raw;
    if (b.list) {
      (pr[b.json] || (pr[b.json] = [])).push(this.__raw);
      this.__b = { store: b.owner._store(b.json), index: pr[b.json].length - 1 };
    } else if (pr[b.json] && typeof pr[b.json] === 'object' && pr[b.json] !== this.__raw) {
      // another view of the same element got there first: they are the same element
      Object.assign(pr[b.json], this.__raw);
      this.__raw = pr[b.json];
    } else {
      pr[b.json] = this.__raw;
    }
    this.__attached = true;
  }

  _store(json) {
    const self = this;
    return {
      ver: this.__ver,
      read: () => (Array.isArray(self.__raw[json]) ? self.__raw[json].filter(x => x !== null && x !== undefined) : (self.__raw[json] ? [self.__raw[json]] : [])),
      write: list => {
        self._attach();
        if (list.length) {
          self.__raw[json] = list;
        } else {
          delete self.__raw[json];
        }
      }
    };
  }

  _primStore(json) {
    const self = this;
    return {
      ver: this.__ver,
      read: () => {
        const res = [];
        const n = primitiveCount(self.__raw, json);
        for (let i = 0; i < n; i++) {
          res.push(readHolder(self.__raw, json, i));
        }
        return res;
      },
      write: list => {
        self._attach();
        delete self.__raw[json];
        delete self.__raw['_' + json];
        list.forEach((h, i) => writeHolder(self.__raw, json, i, h));
      }
    };
  }

  _writePrim(json, index, h) {
    this._attach();
    writeHolder(this.__raw, json, index, h);
  }

  _model() {
    return model(this.__ver);
  }

  fhirType() {
    return this.__key;
  }

  getResourceType() {
    return this.__key;
  }

  isPrimitive() {
    return false;
  }

  hasPrimitiveValue() {
    return false;
  }

  primitiveValue() {
    return null;
  }

  isResource() {
    // (a backbone element can have an element called resourceType)
    return !this.__key.includes('.') && (this._model().isResource(this.__key) || this.__key === 'Resource' || this.__key === 'DomainResource');
  }

  isEmpty() {
    return S.isEmpty(this.__raw);
  }

  copy() {
    const c = fhirJson.clone(this.__raw);
    return obj(this.__ver, this.__key, c, null, this.__cls);
  }

  equalsDeep(other) {
    return other instanceof JObjectBase && canonical(this.__raw) === canonical(other.__raw);
  }

  equalsShallow(other) {
    return this.equalsDeep(other);
  }

  equals(other) {
    return other instanceof JObjectBase && other.__raw === this.__raw;
  }

  toString() {
    return this.__key;
  }

  // ---- ids ----

  getIdBase() {
    return this.getId();
  }

  getIdPart() {
    return this.getId();
  }

  // ---- reflection ----

  getChildByName(name) {
    const el = this._model().element(this.__key, name.endsWith('[x]') ? name.substring(0, name.length - 3) : name);
    if (!el) {
      return null;
    }
    return this._property(el);
  }

  getNamedProperty(name) {
    return this.getChildByName(name);
  }

  _property(el) {
    // (the values and the type code are only worked out if they're asked for: the convertors look
    // through all the children of an element, and most of them aren't there)
    const values = () => (this._absent(el) ? [] : this._values(el));
    return new JProperty(this.__ver, el.choice ? el.name + '[x]' : el.name, () => typeCodeOf(el), el.array, values, el);
  }

  // whether the JSON certainly has nothing for an element (no name, _name, or nameType for a choice)
  _absent(el) {
    const r = this.__raw;
    for (const f of el.forms) {
      if (r[f.json] !== undefined || r[f.ext] !== undefined) {
        return false;
      }
    }
    if (el.choice) {
      // (a type the model doesn't list - see choiceAccessor)
      for (const k in r) {
        if (k.startsWith(el.name) || k.startsWith('_' + el.name)) {
          return false;
        }
      }
    }
    return true;
  }

  // the values of an element, as views
  _values(el) {
    const res = [];
    const m = this._model();
    if (el.choice && !el.array) {
      // through the accessor, which also finds a type the model doesn't list (R4 valueAge for a Quantity)
      const acc = accessor(this.__ver, this.__key, el);
      if (acc.has(this)) {
        res.push(acc.get(this));
      }
      return res;
    }
    for (const f of el.forms) {
      const t = f.type;
      const k = el.ref ? { kind: 'complex', key: el.ref } : t ? m.kindOf(el, t) : { kind: 'complex', key: 'Element' };
      if (k.kind === 'primitive' || k.kind === 'xhtml') {
        if (el.array) {
          const n = primitiveCount(this.__raw, f.json);
          for (let i = 0; i < n; i++) {
            const h = readHolder(this.__raw, f.json, i);
            if (holderHasContent(h)) {
              res.push(new JPrim(this.__ver, t, h, { owner: this, json: f.json, index: i }, enumFor(this.__ver, el)));
            }
          }
        } else {
          const h = readHolder(this.__raw, f.json, null);
          if (holderHasContent(h) || (k.kind === 'xhtml' && this.__raw[f.json])) {
            res.push(new JPrim(this.__ver, t, h, { owner: this, json: f.json, index: null }, enumFor(this.__ver, el)));
          }
        }
      } else {
        const store = this._store(f.json);
        const items = store.read();
        items.forEach((r, i) => {
          if (r !== null && r !== undefined) {
            const key = k.kind === 'resource' ? (r.resourceType || t) : k.key;
            const o = obj(this.__ver, key, r, null, clsFor(el, t));
            o.__b = { store, index: i };
            o.__attached = true;
            res.push(o);
          }
        });
      }
    }
    return res;
  }

  children() {
    const t = this._model().type(this.__key);
    const res = new JList();
    for (const el of t ? t.list : []) {
      res.push(this._property(el));
    }
    return res;
  }

  getChildren() {
    return this.children();
  }

  listChildren() {
    return this.children();
  }

  /** Java Base.getProperty(hash, name, checkValid): the values (Base[]) */
  getProperty(hash, name) {
    const p = this.getChildByName(name);
    return p ? p.getValues().slice() : [];
  }

  // valueRelativeTime -> { el: value[x], type: 'RelativeTime' }, or null
  _choiceByTypedName(n) {
    const t = this._model().type(this.__key);
    for (const el of t ? t.list : []) {
      if (el.choice && n.length > el.name.length && n.startsWith(el.name) && /[A-Z]/.test(n.charAt(el.name.length))) {
        const rest = n.substring(el.name.length).toLowerCase();
        const type = el.types.find(x => x.toLowerCase() === rest);
        if (type) {
          return { el, type };
        }
      }
    }
    return null;
  }

  /** Java setProperty(name, value) */
  setProperty(name, value) {
    let n = name.endsWith('[x]') ? name.substring(0, name.length - 3) : name;
    if (!this._model().element(this.__key, n)) {
      const c = this._choiceByTypedName(n);
      if (c) {
        n = c.el.name;
      }
    }
    const el = this._model().element(this.__key, n);
    if (!el) {
      throw new S.FHIRException(`Attempt to set unknown property ${name} on ${this.__key}`);
    }
    if (value === null || value === undefined) {
      return value;
    }
    const acc = accessor(this.__ver, this.__key, el);
    if (el.choice) {
      acc.set(this, value);
    } else if (acc.kind === 'primitive') {
      if (el.array) {
        acc.add(this, value);
      } else {
        acc.setElement(this, value instanceof JPrim ? value : prim(this.__ver, acc.type, value));
      }
    } else if (el.array) {
      acc.add(this, value);
    } else {
      acc.set(this, value);
    }
    return value;
  }

  /** Java makeProperty(hash, name) / addChild(name): a new value of an element (added if it repeats) */
  makeProperty(hash, name) {
    return this.addChild(name === undefined ? hash : name);
  }

  addChild(name) {
    const n = name.endsWith('[x]') ? name.substring(0, name.length - 3) : name;
    const el = this._model().element(this.__key, n);
    if (!el) {
      // a typed choice name (valueRelativeTime): Java addChild makes a value of that type
      const c = this._choiceByTypedName(n);
      if (c) {
        const v = createType(this.__ver, c.type);
        this.setProperty(c.el.name, v);
        return v;
      }
      throw new S.FHIRException(`Attempt to add unknown property ${name} to ${this.__key}`);
    }
    const acc = accessor(this.__ver, this.__key, el);
    if (el.choice) {
      throw new S.FHIRException(`Cannot call addChild on a choice element (${this.__key}.${name})`);
    }
    if (acc.kind === 'primitive') {
      if (el.array) {
        return acc.addElement(this);
      }
      return acc.getElement(this);
    }
    if (el.array) {
      return acc.add(this);
    }
    return acc.get(this);
  }

  // ---- extensions ----

  _hasModifiers() {
    return !!this._model().element(this.__key, 'modifierExtension');
  }

  _allExtensions(modifiers) {
    const l = S.getList(this.__raw, 'extension');
    return modifiers && this._hasModifiers() ? [...l, ...S.getList(this.__raw, 'modifierExtension')] : l;
  }

  getExtension() {
    return new LiveList(this._store('extension'), 'complex', 'Extension');
  }

  getExtensionList() {
    return this.getExtension();
  }

  getModifierExtension() {
    return new LiveList(this._store('modifierExtension'), 'complex', 'Extension');
  }

  getModifierExtensionList() {
    return this.getModifierExtension();
  }

  hasExtension(...urls) {
    return extHas(this._allExtensions(varargs(urls).length > 0), urls);
  }

  hasModifierExtension(...urls) {
    return extHas(S.getList(this.__raw, 'modifierExtension'), urls);
  }

  getExtensionByUrl(url) {
    if (this._hasModifiers()) {
      const all = this._allExtensions(true).filter(e => e.url === url);
      if (all.length > 1) {
        throw new IllegalArgumentException(`Url ${url} must have only one match`);
      }
      if (all.length === 1 && !S.getList(this.__raw, 'extension').includes(all[0])) {
        return extByUrl(this.__ver, S.getList(this.__raw, 'modifierExtension'), url, this._store('modifierExtension'));
      }
    }
    return extByUrl(this.__ver, S.getList(this.__raw, 'extension'), url, this._store('extension'));
  }

  getExtensionsByUrl(...urls) {
    return extsByUrl(this.__ver, this._allExtensions(true), urls);
  }

  getModifierExtensionsByUrl(...urls) {
    return extsByUrl(this.__ver, S.getList(this.__raw, 'modifierExtension'), urls);
  }

  getExtensionString(url) {
    return extString(this._allExtensions(true), url);
  }

  hasPrimitiveExtension(url) {
    return this._allExtensions(true).some(e => {
      if (e.url !== url) {
        return false;
      }
      const tv = S.extensionValue(e);
      return !!tv && S.hasTyped(tv) && S.isPrimitiveType(tv.type);
    });
  }

  addExtension(...args) {
    return extAdd(this, this.__ver, this._store('extension'), args);
  }

  addModifierExtension(...args) {
    return extAdd(this, this.__ver, this._store('modifierExtension'), args);
  }

  removeExtension(url) {
    const store = this._store('extension');
    store.write(store.read().filter(e => e.url !== url));
  }

  // ---- Extension ----

  getValueAsPrimitive() {
    const v = this.getValue();
    return v instanceof JPrim ? v : null;
  }
}

// a Property's type code, as Java has it: Reference(Patient|Group)|string
function typeCodeOf(el) {
  return el.types.map(t => {
    const targets = el.targets && el.targets[t];
    return targets ? `${t}(${targets.map(u => u.substring(u.lastIndexOf('/') + 1)).join('|')})` : t;
  }).join('|');
}

/** Java Property */
class JProperty {
  /**
   * @param {string} ver
   * @param {string} name
   * @param {string|function(): string} typeCode - (a function: worked out when it's asked for)
   * @param {boolean} list
   * @param {Array|function(): Array} values - (a function: read when they're asked for)
   * @param {Object} el - the model element
   */
  constructor(ver, name, typeCode, list, values, el) {
    this.ver = ver;
    this.name = name;
    this._typeCode = typeCode;
    this.list = list;
    this._values = values;
    this.el = el;
  }

  get values() {
    if (typeof this._values === 'function') {
      this._values = this._values();
    }
    return this._values;
  }

  get typeCode() {
    if (typeof this._typeCode === 'function') {
      this._typeCode = this._typeCode();
    }
    return this._typeCode;
  }

  getName() {
    return this.name;
  }

  getTypeCode() {
    return this.typeCode;
  }

  getValues() {
    return JList.from(this.values);
  }

  hasValues() {
    return this.values.length > 0;
  }

  isList() {
    return this.list;
  }

  getMaxCardinality() {
    return this.list ? 2147483647 : 1;
  }

  getMinCardinality() {
    return this.el ? this.el.min : 0;
  }

  getDefinition() {
    return '';
  }
}

// the Java class of a value of an element, if it isn't the type (a SimpleQuantity element's value)
function clsFor(el, type) {
  const p = el && el.profiles && el.profiles[type];
  if (p) {
    for (const u of p) {
      if (u.endsWith('/SimpleQuantity')) {
        return 'SimpleQuantity';
      }
      if (u.endsWith('/MoneyQuantity')) {
        return 'MoneyQuantity';
      }
    }
  }
  return null;
}

// the enumeration a code element's values are, if Java makes it an Enumeration (a required binding)
let ELEMENT_ENUM_MAP = null;

// the Java enumeration of an element (made from the Java model classes); 'enum' for a code with a required binding
// that the Java model has no enumeration for here
function enumFor(ver, el) {
  if (!ELEMENT_ENUM_MAP) {
    try {
      ELEMENT_ENUM_MAP = require('./element-enums');
    } catch (e) {
      ELEMENT_ENUM_MAP = {};
    }
  }
  if (el && el.path) {
    const i = el.path.lastIndexOf('.');
    const byKey = ELEMENT_ENUM_MAP[ver] && ELEMENT_ENUM_MAP[ver][el.path.substring(0, i)];
    if (byKey && byKey[el.name]) {
      return byKey[el.name];
    }
  }
  if (el && el.types.length === 1 && el.types[0] === 'code' && el.binding && el.binding.strength === 'required') {
    return 'enum';
  }
  return null;
}

// ======================================================================================
// the element methods (made from the model, per type)

const ACCESSORS = new Map();

/** How to read and write an element of a type: what its Java methods do */
function accessor(ver, key, el) {
  const id = ver + '|' + key + '|' + el.name;
  let a = ACCESSORS.get(id);
  if (!a) {
    a = makeAccessor(ver, key, el);
    ACCESSORS.set(id, a);
  }
  return a;
}

function makeAccessor(ver, key, el) {
  const m = model(ver);
  const json = el.forms[0].json;
  if (el.choice) {
    return choiceAccessor(ver, key, el);
  }
  const type = el.types[0];
  const k = el.ref ? { kind: 'complex', key: el.ref } : type ? m.kindOf(el, type) : { kind: 'complex', key: 'Element' };
  const enumName = enumFor(ver, el);
  if (k.kind === 'primitive' || k.kind === 'xhtml') {
    return primitiveAccessor(ver, el, json, type, enumName);
  }
  const itemKey = k.kind === 'resource' ? null : k.key;
  const cls = clsFor(el, type);
  return complexAccessor(ver, el, json, itemKey, k.kind, cls);
}

function defaultValue(ver, type) {
  const kind = primitiveJson(ver, type);
  if (kind === 'boolean') {
    return false;
  }
  if (kind === 'number' && type !== 'decimal') {
    return 0;
  }
  return null;
}

// the Java enumeration an element was given (setXElement(new Enumeration<>(new XEnumFactory()))), so that
// getXElement() is that enumeration again (and setValueAsString() refuses a code it doesn't have)
const ELEMENT_ENUMS = new WeakMap();

function elementEnum(o, json, dflt) {
  const m = ELEMENT_ENUMS.get(o.__raw);
  return (m && m[json]) || dflt;
}

function primitiveAccessor(ver, el, json, type, enumName) {
  const a = { kind: 'primitive', el, json, type };
  a.has = (o, v) => {
    if (el.array) {
      const n = primitiveCount(o.__raw, json);
      for (let i = 0; i < n; i++) {
        const h = readHolder(o.__raw, json, i);
        if (v !== undefined ? h.value === (v instanceof JPrim ? v.getValue() : v) : holderHasContent(h)) {
          return true;
        }
      }
      return false;
    }
    if (type === 'xhtml') {
      return !!o.__raw[json];
    }
    return holderHasContent(readHolder(o.__raw, json, null));
  };
  a.getElement = o => {
    if (el.array) {
      // the model's convenience for a repeating element that usually has one value (StructureMap...source.element)
      const n = primitiveCount(o.__raw, json);
      if (n === 0) {
        return null;
      }
      if (n > 1) {
        throw new S.FHIRException(`Cannot call get${cap(el.name)}Element() when multiple elements exist`);
      }
      return new JPrim(ver, type, readHolder(o.__raw, json, 0), { owner: o, json, index: 0 }, enumName);
    }
    return new JPrim(ver, type, readHolder(o.__raw, json, null), { owner: o, json, index: null }, elementEnum(o, json, enumName));
  };
  a.getValue = o => {
    if (el.array) {
      return a.list(o);
    }
    const h = readHolder(o.__raw, json, null);
    return h.value === undefined || h.value === null ? defaultValue(ver, type) : h.value;
  };
  a.setValue = (o, v) => {
    if (el.array) {
      return a.setList(o, v);
    }
    if (v instanceof JPrim) {
      return a.setElement(o, v);
    }
    if (v === null || v === undefined || (v === '' && primitiveJson(ver, type) === 'string')) {
      o._attach();
      delete o.__raw[json];
      delete o.__raw['_' + json];
      return o;
    }
    const h = readHolder(o.__raw, json, null);
    const pv = primitiveValueFor(ver, type, v);
    h.value = pv.value;
    if (pv.text !== undefined) {
      h.text = pv.text;
    } else {
      delete h.text;
    }
    o._writePrim(json, null, h);
    return o;
  };
  a.setElement = (o, p) => {
    if (p === null || p === undefined) {
      o._attach();
      delete o.__raw[json];
      delete o.__raw['_' + json];
      return o;
    }
    o._writePrim(json, null, p.h);
    p._bind(o, json, null);
    if (p.__enum && p.__enum !== 'enum') {
      let m = ELEMENT_ENUMS.get(o.__raw);
      if (!m) {
        m = {};
        ELEMENT_ENUMS.set(o.__raw, m);
      }
      m[json] = p.__enum;
    }
    return o;
  };
  a.list = o => new LiveList(o._primStore(json), 'prim', type, enumName);
  a.setList = (o, list) => {
    const store = o._primStore(json);
    store.write(list ? [...iter(list)].map(x => (x instanceof JPrim ? copyHolder(x.h) : primitiveValueFor(ver, type, x))) : []);
    return o;
  };
  a.add = (o, v) => {
    const store = o._primStore(json);
    const items = store.read();
    if (v instanceof JPrim) {
      items.push(copyHolder(v.h));
      store.write(items);
      v._bind(o, json, items.length - 1);
      return o;
    }
    items.push(primitiveValueFor(ver, type, v));
    store.write(items);
    return o;
  };
  a.addElement = o => {
    // its place is kept (an empty item: prune takes it out if nothing is put in it)
    const index = primitiveCount(o.__raw, json);
    o._writePrim(json, index, {});
    return new JPrim(ver, type, {}, { owner: o, json, index }, enumName);
  };
  return a;
}

function complexAccessor(ver, el, json, itemKey, kind, cls) {
  const a = { kind, el, json, key: itemKey };
  const keyOf = r => itemKey || (r && r.resourceType) || 'Resource';
  a.has = o => {
    const v = o.__raw[json];
    if (Array.isArray(v)) {
      return v.some(x => !S.isEmpty(x));
    }
    return !S.isEmpty(v);
  };
  a.get = o => {
    if (el.array) {
      return a.list(o);
    }
    const v = o.__raw[json];
    if (v && typeof v === 'object') {
      const w = obj(ver, keyOf(v), v, null, cls);
      w.__b = { owner: o, json, list: false };
      w.__attached = true;
      return w;
    }
    if (kind === 'resource') {
      return null;
    }
    return obj(ver, itemKey, {}, { owner: o, json, list: false }, cls);
  };
  a.set = (o, v) => {
    if (el.array) {
      return a.setList(o, v);
    }
    o._attach();
    if (v === null || v === undefined) {
      delete o.__raw[json];
      return o;
    }
    o.__raw[json] = raw(v);
    if (v instanceof JObjectBase) {
      v.__b = { owner: o, json, list: false };
      v.__attached = true;
    }
    return o;
  };
  a.list = o => new LiveList(o._store(json), kind === 'resource' ? 'resource' : 'complex', itemKey);
  a.setList = (o, list) => {
    o._store(json).write(list ? [...iter(list)].map(raw) : []);
    return o;
  };
  a.add = (o, v) => {
    if (v === undefined) {
      // addX(): a new one, in the list now, as in Java (so getXList().size() counts it); prune takes it out if
      // nothing is put in it
      const store = o._store(json);
      const items = [...store.read(), {}];
      store.write(items);
      return wrapListItem(ver, itemKey, store, items.length - 1, cls);
    }
    if (v === null) {
      return o;
    }
    const store = o._store(json);
    const items = [...store.read(), raw(v)];
    store.write(items);
    if (v instanceof JObjectBase) {
      v.__b = { store, index: items.length - 1 };
      v.__attached = true;
    }
    return o;
  };
  a.firstRep = o => {
    const items = o._store(json).read();
    if (items.length === 0) {
      // (Java adds one; here it's there when something is put in it, so reading a source doesn't change it)
      return obj(ver, itemKey, {}, { owner: o, json, list: true }, cls);
    }
    return wrapListItem(ver, itemKey, o._store(json), 0);
  };
  return a;
}

function choiceAccessor(ver, key, el) {
  const m = model(ver);
  const a = { kind: 'choice', el };
  const present = o => {
    for (const f of el.forms) {
      if (f.type && m.isPrimitive(f.type)) {
        const h = readHolder(o.__raw, f.json, null);
        if (holderHasContent(h)) {
          return f;
        }
      } else if (o.__raw[f.json] !== undefined && o.__raw[f.json] !== null) {
        return f;
      }
    }
    // a type the model doesn't list (an extension value of any type, or R4 Extension.value as used in R6)
    for (const k of Object.keys(o.__raw)) {
      const mm = new RegExp('^_?' + el.name + '([A-Z].*)$').exec(k);
      if (mm && !m.element(o.__key, k.replace(/^_/, ''))) {
        // (not another element of the type: ConceptMap...dependsOn.valueSet isn't value[x])
        const t = m.info(mm[1]) ? mm[1] : mm[1].charAt(0).toLowerCase() + mm[1].substring(1);
        return { json: el.name + mm[1], type: t };
      }
    }
    return null;
  };
  const wrapForm = (o, f) => {
    if (!f) {
      return null;
    }
    if (f.type && m.isPrimitive(f.type)) {
      return new JPrim(ver, f.type, readHolder(o.__raw, f.json, null), { owner: o, json: f.json, index: null });
    }
    const r = o.__raw[f.json];
    const w = obj(ver, f.type, r, null, clsFor(el, f.type));
    w.__b = { owner: o, json: f.json, list: false };
    return w;
  };
  a.has = o => {
    const f = present(o);
    return !!f && !S.isEmpty(f.type && m.isPrimitive(f.type) ? readHolder(o.__raw, f.json, null) : o.__raw[f.json]);
  };
  a.get = o => wrapForm(o, present(o));
  a.clear = o => {
    o._attach();
    for (const k of Object.keys(o.__raw)) {
      if (new RegExp('^_?' + el.name + '[A-Z]').test(k) && !m.element(o.__key, k.replace(/^_/, ''))) {
        delete o.__raw[k];
      }
    }
  };
  a.set = (o, v) => {
    a.clear(o);
    if (v === null || v === undefined) {
      return o;
    }
    const type = v.fhirType();
    const json = el.name + cap(type);
    if (v instanceof JPrim) {
      writeHolder(o.__raw, json, null, v.h);
      v._bind(o, json, null);
    } else {
      o.__raw[json] = raw(v);
      v.__b = { owner: o, json, list: false };
      v.__attached = true;
    }
    return o;
  };
  // the typed methods: hasValueStringType(), getValueQuantity()...
  a.hasTyped = (o, cls) => {
    const v = a.get(o);
    return !!v && isInstance(v, ver, cls) && !v.isEmpty();
  };
  a.getTyped = (o, cls, type) => {
    const v = a.get(o);
    if (v === null) {
      // Java makes one (put in place when something is put in it)
      const json = el.name + cap(type);
      if (m.isPrimitive(type)) {
        return new JPrim(ver, type, {}, { owner: o, json, index: null });
      }
      return obj(ver, type, {}, { owner: o, json, list: false }, QUANTITY_KINDS.includes(cls) ? cls : null);
    }
    if (!isInstance(v, ver, cls)) {
      throw new S.FHIRException(`Type mismatch: the type ${cls} was expected, but ${javaClassOf(v)} was encountered`);
    }
    return v;
  };
  return a;
}

function javaClassOf(v) {
  if (v instanceof JPrim) {
    return PRIMITIVE_CLASSES[v.__type] ? PRIMITIVE_CLASSES[v.__type][0] : cap(v.__type);
  }
  return v.__cls || v.__key;
}

// the methods of the Java class for a type (made once, from the model)
const CLASSES = {};

function classFor(ver, key) {
  const byKey = CLASSES[ver] || (CLASSES[ver] = new Map());
  let c = byKey.get(key);
  if (c) {
    return c;
  }
  c = class extends JObjectBase {};
  const m = model(ver);
  const t = m.type(key);
  const proto = c.prototype;
  const define = (name, f) => {
    if (!Object.prototype.hasOwnProperty.call(proto, name)) {
      const base = JObjectBase.prototype[name];
      if (typeof base === 'function') {
        // an element accessor with the name of a reflection method (CodeSystem.property gives setProperty(v),
        // as well as Base.setProperty(name, value)): Java overloads them, so pick by the number of arguments
        const acc = f;
        const n = acc.length;
        f = function () {
          return arguments.length === n ? acc.apply(this, arguments) : base.apply(this, arguments);
        };
      }
      Object.defineProperty(proto, name, { value: f, writable: true, configurable: true });
    }
  };
  const BASE = new Set(['extension', 'modifierExtension']);
  for (const el of t ? t.list : []) {
    if (BASE.has(el.name)) {
      continue;
    }
    const J = javaName(el.name);
    const acc = accessor(ver, key, el);
    if (el.choice) {
      define('has' + J, function (...args) {
        return acc.has(this, ...args);
      });
      define('get' + J, function () {
        return acc.get(this);
      });
      define('set' + J, function (v) {
        acc.set(this, v);
        return this;
      });
      for (const type of el.types) {
        const suffix = typeSuffix(ver, type);
        define('has' + J + suffix, function () {
          return acc.hasTyped(this, suffix);
        });
        define('get' + J + suffix, function () {
          return acc.getTyped(this, suffix, type);
        });
      }
      // Quantity choices: the Java class of a profile of it
      if (el.types.includes('Quantity')) {
        define('has' + J + 'SimpleQuantity', function () {
          return acc.hasTyped(this, 'Quantity');
        });
      }
      continue;
    }
    if (acc.kind === 'primitive') {
      define('has' + J, function (v) {
        return acc.has(this, v);
      });
      define('has' + J + 'Element', function () {
        return acc.has(this);
      });
      define('get' + J, function () {
        return acc.getValue(this);
      });
      define('get' + J + 'Element', function () {
        return acc.getElement(this);
      });
      define('set' + J, function (v) {
        return acc.setValue(this, v);
      });
      define('set' + J + 'Element', function (p) {
        return acc.setElement(this, p);
      });
      // (Reference.getReferenceElement_() and the like: the element, where Java's ...Element() is something else)
      define('get' + J + 'Element_', function () {
        return acc.getElement(this);
      });
      define('has' + J + 'Element_', function () {
        return acc.has(this);
      });
      define('set' + J + 'Element_', function (p) {
        return acc.setElement(this, p);
      });
      if (el.array) {
        define('get' + J + 'List', function () {
          return acc.list(this);
        });
        define('add' + J, function (v) {
          if (v === undefined) {
            return acc.addElement(this);
          }
          return acc.add(this, v);
        });
        define('add' + J + 'Element', function () {
          return acc.addElement(this);
        });
        define('set' + J + 'List', function (l) {
          return acc.setList(this, l);
        });
      }
      continue;
    }
    define('has' + J, function () {
      return acc.has(this);
    });
    define('get' + J, function () {
      return acc.get(this);
    });
    define('set' + J, function (v) {
      return acc.set(this, v);
    });
    if (el.array) {
      define('get' + J + 'List', function () {
        return acc.list(this);
      });
      define('set' + J + 'List', function (l) {
        return acc.setList(this, l);
      });
      define('add' + J, function (v) {
        return acc.add(this, v);
      });
      define('get' + J + 'FirstRep', function () {
        return acc.firstRep(this);
      });
    }
  }
  const extras = EXTRAS[key];
  if (extras) {
    for (const [name, f] of Object.entries(extras)) {
      const generated = Object.prototype.hasOwnProperty.call(proto, name) ? proto[name] : null;
      Object.defineProperty(proto, name, {
        value: function (...args) {
          return f.call(this, generated, ...args);
        },
        writable: true,
        configurable: true
      });
    }
  }
  byKey.set(key, c);
  return c;
}

/**
 * The methods the Java model classes have beyond their elements' (convenience methods), by type:
 * each is called with the method made from the model (if there is one) as its first argument
 */
const EXTRAS = {
  CodeableConcept: {
    addCoding(generated, ...args) {
      if (args.length === 3) {
        // addCoding(system, code, display)
        generated.call(this, construct(this.__ver, 'Coding', null, ...args));
        return this;
      }
      return generated.call(this, ...args);
    },
    getCode(generated, system) {
      for (const c of this.getCoding()) {
        if (c.getSystem() === system) {
          return c.getCode();
        }
      }
      return null;
    },
    hasCoding(generated, system, code) {
      if (system === undefined) {
        return generated.call(this);
      }
      for (const c of this.getCoding()) {
        if (c.getSystem() === system && (code === undefined || c.getCode() === code)) {
          return true;
        }
      }
      return false;
    }
  },
  Coding: {
    is(generated, system, code) {
      return this.getSystem() === system && this.getCode() === code;
    }
  },
  ConceptMap: {
    getAttributeUri(generated, code) {
      if (code === null || code === undefined) {
        return null;
      }
      for (const aa of this.getAdditionalAttributeList()) {
        if (code === aa.getCode()) {
          return aa.hasUri() ? aa.getUri() : code;
        }
      }
      return code;
    },
    registerAttribute(generated, uri) {
      if (uri === null || uri === undefined) {
        return null;
      }
      let t = (uri.includes('/') ? uri.substring(uri.lastIndexOf('/') + 1) : uri).split('-').join('');
      if (noString(t)) {
        t = 'code';
      }
      let code = t;
      let i = 0;
      const exists = c => this.getPropertyList().toArray().some(p => p.getCode() === c) || this.getAdditionalAttributeList().toArray().some(p => p.getCode() === c);
      while (exists(code)) {
        i++;
        code = t + i;
      }
      for (const aa of this.getAdditionalAttributeList()) {
        if (uri === aa.getUri()) {
          if (!aa.hasCode()) {
            aa.setCode(code);
          }
          return aa.getCode();
        }
      }
      this.addAdditionalAttribute().setUri(uri).setCode(code);
      return code;
    },
    forceGroup(generated, su, tu) {
      for (const g of this.getGroupList()) {
        if (su === g.getSource() && tu === g.getTarget()) {
          return g;
        }
      }
      return this.addGroup().setSource(su).setTarget(tu);
    }
  }
};

/** A view of a JSON object as the Java class for its type (or backbone path) */
function obj(ver, key, r, binding, cls) {
  const C = classFor(ver, key);
  return new C(ver, key, r, binding, cls);
}

/** A view of a JSON object (a resource if key is null), or null */
function wrap(ver, key, r) {
  if (r === null || r === undefined) {
    return null;
  }
  return obj(ver, key || r.resourceType, r, null);
}

// ======================================================================================
// instanceof, casts, versions


/**
 * Java instanceof: whether a value is an instance of a class of a version's model. cls is a
 * FHIR type, a backbone path, or a Java class name (StringType, PrimitiveType, Enumeration...)
 */
function isInstance(v, ver, cls) {
  if (v === null || v === undefined) {
    return false;
  }
  if (v instanceof JObjectBase) {
    // (for a model object, the answer depends only on its version, type and class: worked out once)
    if (ver && v.__ver !== ver) {
      return false;
    }
    // (kept on the view's class - one per version and type - unless the value has a class of its own)
    if (v.__cls) {
      return isInstanceOf(v, ver, cls);
    }
    const C = v.constructor;
    let known = C.__instanceOf;
    if (!known) {
      known = C.__instanceOf = new Map();
    }
    let res = known.get(cls);
    if (res === undefined) {
      res = isInstanceOf(v, ver, cls);
      known.set(cls, res);
    }
    return res;
  }
  return isInstanceOf(v, ver, cls);
}

function isInstanceOf(v, ver, cls) {
  if (cls.startsWith('java:')) {
    // a class of the Java library
    const jc = cls.substring(5);
    if (jc === 'String' || jc === 'CharSequence') {
      return typeof v === 'string';
    }
    if (['Integer', 'Long', 'Double', 'BigDecimal', 'Number', 'Short'].includes(jc)) {
      return typeof v === 'number';
    }
    if (jc === 'Boolean') {
      return typeof v === 'boolean';
    }
    if (['List', 'ArrayList', 'Collection', 'Iterable'].includes(jc)) {
      return Array.isArray(v) || v instanceof LiveList;
    }
    if (jc === 'Map') {
      return v instanceof Map || v instanceof IdentityMap;
    }
    if (jc === 'Set') {
      return v instanceof Set;
    }
    return false;
  }
  if (cls === 'Property') {
    return v instanceof JProperty;
  }
  if (!(v instanceof JPrim) && !(v instanceof JObjectBase)) {
    return false;
  }
  if (ver && v.__ver !== ver) {
    return false;
  }
  if (cls === 'Base' || cls === 'IBase' || cls === 'Object') {
    return true;
  }
  if (cls === 'Element') {
    return v instanceof JPrim || !v.isResource();
  }
  if (cls === 'DataType' || cls === 'Type' || cls === 'IBaseDatatype') {
    // the datatypes: not resources, or backbone elements
    return v instanceof JPrim || (!v.isResource() && !v.__key.includes('.'));
  }
  if (v instanceof JPrim) {
    if (cls === 'PrimitiveType' || cls === 'IPrimitiveType') {
      return true;
    }
    if (cls === 'Enumeration') {
      return !!v.__enum;
    }
    const classes = PRIMITIVE_CLASSES[v.__type] || [];
    return classes.includes(cls) || v.__type === cls;
  }
  if (cls === 'PrimitiveType' || cls === 'Enumeration') {
    return false;
  }
  if (v.__cls === cls || v.__key === cls) {
    return true;
  }
  if (cls === 'Quantity' && (QUANTITY_KINDS.includes(v.__key) || QUANTITY_KINDS.includes(v.__cls))) {
    return true;
  }
  if (cls === 'Resource' || cls === 'DomainResource' || cls === 'CanonicalResource' || cls === 'MetadataResource') {
    if (!v.isResource()) {
      return false;
    }
    return cls === 'Resource' || model(v.__ver).isA(v.__key, cls);
  }
  if (cls === 'BackboneElement') {
    // (R4's datatypes based on BackboneElement - Timing, Dosage... - are BackboneTypes in Java)
    return v.__key.includes('.') || v.__key === 'BackboneElement';
  }
  if (cls === 'BackboneType') {
    return !v.__key.includes('.') && (model(v.__ver).isA(v.__key, cls) || model(v.__ver).isA(v.__key, 'BackboneElement'));
  }
  return !v.__key.includes('.') && model(v.__ver).isA(v.__key, cls);
}

/** A Java cast to a model class: the value, if it is one (else ClassCastException) */
function cast(v, ver, cls) {
  if (v === null || v === undefined) {
    return null;
  }
  if (!isInstance(v, ver, cls)) {
    throw new ClassCastException(`${javaClassOf(v)} cannot be cast to ${cls}`);
  }
  return v;
}

/** The version a model value belongs to (null if it isn't one) */
function verOf(v) {
  return v instanceof JPrim || v instanceof JObjectBase ? v.__ver : null;
}

// ======================================================================================
// making things (new X())

/** new X() for a model class: a complex type, backbone element or resource (by key) */
function create(ver, key, cls) {
  const m = model(ver);
  const r = m.isResource(key) ? { resourceType: key } : {};
  return obj(ver, key, r, null, cls || null);
}

/** new XType(value) for a primitive type */
function prim(ver, type, value, enumName) {
  const p = new JPrim(ver, type, {}, null, enumName || null);
  if (value !== undefined && value !== null) {
    if (value instanceof JPrim) {
      p.h = copyHolder(value.h);
    } else {
      const pv = primitiveValueFor(ver, type, value);
      p.h.value = pv.value;
      if (pv.text !== undefined) {
        p.h.text = pv.text;
      }
    }
  }
  return p;
}

/** new Enumeration<>(new XEnumFactory()[, code]) */
function enumeration(ver, enumName, code) {
  const p = new JPrim(ver, 'code', {}, null, enumName);
  if (code !== undefined && code !== null) {
    p.h.value = code;
  }
  return p;
}

/** new X() of a class of the model's packages that isn't a model type (Factory) */
function support(ver, name) {
  if (name === 'Factory') {
    return { create: t => createType(ver, t) };
  }
  throw new UnsupportedOperationException(`new ${name}() is not supported`);
}

/** ResourceFactory.createType(name) */
function createType(ver, name) {
  const m = model(ver);
  if (m.isPrimitive(name)) {
    return prim(ver, name);
  }
  const i = m.info(name);
  if (!i || i.kind === 'resource' || i.abstract) {
    throw new S.FHIRException(`Unknown type name ${name}`);
  }
  return create(ver, name);
}

/** ResourceFactory.createResource(name) */
function createResource(ver, name) {
  const m = model(ver);
  if (!m.isResource(name)) {
    throw new S.FHIRException(`Unknown Resource Name '${name}'`);
  }
  return create(ver, name);
}

// ======================================================================================
// the Java methods that depend on what they're called on (strings, lists, sets, maps, model values)

function equals(a, b) {
  if (a === b) {
    return true;
  }
  if (a === null || a === undefined || b === null || b === undefined) {
    return false;
  }
  if (a instanceof JPrim || a instanceof JObjectBase) {
    return a.equals(b);
  }
  return false;
}

/** Java's == : the same object (for model values, the same JSON) */
function same(a, b) {
  if (a === b) {
    return true;
  }
  if (a instanceof JObjectBase && b instanceof JObjectBase) {
    return a.__raw === b.__raw;
  }
  if (a instanceof JPrim && b instanceof JPrim) {
    // the same element of the same object
    const x = a.__b;
    const y = b.__b;
    return !!x && !!y && x.json === y.json && x.index === y.index && (x.owner === y.owner || (x.owner.__raw !== undefined && x.owner.__raw === y.owner.__raw));
  }
  return false;
}

function javaToString(x) {
  if (x === null || x === undefined) {
    return 'null';
  }
  if (typeof x === 'string') {
    return x;
  }
  if (x instanceof JPrim) {
    return x.toString();
  }
  if (Array.isArray(x)) {
    return '[' + x.map(javaToString).join(', ') + ']';
  }
  return String(x);
}

// Java's String.replace (literal, all of them) and the regex ones
const STRING_METHODS = {
  equals: (s, o) => s === o,
  equalsIgnoreCase: (s, o) => typeof o === 'string' && s.toLowerCase() === o.toLowerCase(),
  isEmpty: s => s.length === 0,
  isBlank: s => s.trim().length === 0,
  length: s => s.length,
  contains: (s, o) => s.includes(javaToString(o)),
  replace: (s, a, b) => s.split(javaToString(a)).join(javaToString(b)),
  replaceAll: (s, re, b) => s.replace(new RegExp(re, 'g'), b.replace(/\$(\d)/g, '$$$1')),
  replaceFirst: (s, re, b) => s.replace(new RegExp(re), b),
  matches: (s, re) => new RegExp('^(?:' + re + ')$').test(s),
  split: (s, re) => {
    const parts = s.split(new RegExp(re));
    while (parts.length > 1 && parts[parts.length - 1] === '') {
      parts.pop();
    }
    return parts;
  },
  compareTo: (s, o) => (s < o ? -1 : s > o ? 1 : 0),
  hashCode: s => {
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
    }
    return h;
  },
  toString: s => s,
  intern: s => s,
  strip: s => s.trim(),
  get: (s, i) => s.charAt(i),
  concat: (s, o) => s + o,
  chars: s => new JStream([...s].map(c => c.charCodeAt(0))),
  toCharArray: s => [...s],
  name: s => s,
  toCode: s => s,
  getCode: s => s
};

const LIST_METHODS = {
  size: l => l.length,
  isEmpty: l => l.length === 0,
  get: (l, i) => {
    if (i < 0 || i >= l.length) {
      throw new IndexOutOfBoundsException(`Index ${i} out of bounds for length ${l.length}`);
    }
    return l[i];
  },
  add: (l, a, b) => {
    if (b !== undefined) {
      l.splice(a, 0, b);
      return undefined;
    }
    l.push(a);
    return true;
  },
  addAll: (l, c) => {
    for (const x of iter(c)) {
      l.push(x);
    }
    return true;
  },
  contains: (l, x) => l.some(y => y === x || equals(y, x)),
  containsAll: (l, c) => [...iter(c)].every(x => l.some(y => y === x || equals(y, x))),
  indexOf: (l, x) => l.findIndex(y => y === x || equals(y, x)),
  remove: (l, x) => {
    if (typeof x === 'number') {
      return l.splice(x, 1)[0];
    }
    const i = l.findIndex(y => y === x || equals(y, x));
    if (i >= 0) {
      l.splice(i, 1);
      return true;
    }
    return false;
  },
  removeIf: (l, f) => {
    let removed = false;
    for (let i = l.length - 1; i >= 0; i--) {
      if (f(l[i])) {
        l.splice(i, 1);
        removed = true;
      }
    }
    return removed;
  },
  clear: l => {
    l.length = 0;
  },
  set: (l, i, x) => {
    const old = l[i];
    l[i] = x;
    return old;
  },
  stream: l => new JStream([...l]),
  iterator: l => javaIterator([...l]),
  subList: (l, a, b) => JList.from(l.slice(a, b)),
  toArray: l => [...l],
  equals: (l, o) => listEquals(l, o),
  getFirst: l => l[0],
  getLast: l => l[l.length - 1],
  forEach: (l, f) => l.forEach(x => f(x)),
  sort: (l, cmp) => {
    l.sort(cmp ? (a, b) => (typeof cmp === 'function' ? cmp(a, b) : cmp.compare(a, b)) : undefined);
  },
  hashCode: () => 0,
  toString: l => javaToString(l)
};

// Java List.equals: the same items (equals), in the same order
function listEquals(a, b) {
  if (!(Array.isArray(b) || b instanceof LiveList)) {
    return false;
  }
  const x = [...iter(a)];
  const y = [...iter(b)];
  return x.length === y.length && x.every((v, i) => v === y[i] || equals(v, y[i]));
}

/**
 * A Java HashSet: members are equal as they are in Java. A model object is the same object if it's the same
 * element (views made at different times are different JS objects); a primitive by its value
 */
class JSet extends Set {
  constructor(items) {
    super();
    this._keys = new Map();
    for (const x of items || []) {
      this.add(x);
    }
  }

  static _key(x) {
    if (x instanceof JObjectBase) {
      return x.__raw;
    }
    if (x instanceof JPrim) {
      return 'P\u0000' + x.__type + '\u0000' + x.primitiveValue();
    }
    return x;
  }

  add(x) {
    const k = JSet._key(x);
    if (!this._keys.has(k)) {
      this._keys.set(k, x);
      super.add(x);
    }
    return this;
  }

  has(x) {
    return this._keys.has(JSet._key(x));
  }

  delete(x) {
    const k = JSet._key(x);
    if (!this._keys.has(k)) {
      return false;
    }
    super.delete(this._keys.get(k));
    this._keys.delete(k);
    return true;
  }

  clear() {
    this._keys.clear();
    super.clear();
  }
}

const SET_METHODS = {
  size: s => s.size,
  isEmpty: s => s.size === 0,
  add: (s, x) => {
    if (s.has(x)) {
      return false;
    }
    s.add(x);
    return true;
  },
  addAll: (s, c) => {
    for (const x of iter(c)) {
      s.add(x);
    }
    return true;
  },
  contains: (s, x) => s.has(x),
  remove: (s, x) => s.delete(x),
  clear: s => s.clear(),
  stream: s => new JStream([...s]),
  iterator: s => javaIterator([...s]),
  toArray: s => [...s],
  forEach: (s, f) => s.forEach(x => f(x))
};

const MAP_METHODS = {
  size: mp => mp.size,
  isEmpty: mp => mp.size === 0,
  get: (mp, k) => (mp.has(k) ? mp.get(k) : null),
  getOrDefault: (mp, k, d) => (mp.has(k) ? mp.get(k) : d),
  put: (mp, k, v) => {
    const old = mp.has(k) ? mp.get(k) : null;
    mp.set(k, v);
    return old;
  },
  putIfAbsent: (mp, k, v) => {
    if (mp.has(k)) {
      return mp.get(k);
    }
    mp.set(k, v);
    return null;
  },
  computeIfAbsent: (mp, k, f) => {
    if (!mp.has(k)) {
      mp.set(k, f(k));
    }
    return mp.get(k);
  },
  containsKey: (mp, k) => mp.has(k),
  containsValue: (mp, v) => [...mp.values()].some(x => x === v || equals(x, v)),
  remove: (mp, k) => {
    const old = mp.has(k) ? mp.get(k) : null;
    mp.delete(k);
    return old;
  },
  keySet: mp => new Set(mp.keys()),
  values: mp => JList.from(mp.values()),
  entrySet: mp => [...mp.entries()].map(([k, v]) => mapEntry(k, v)),
  clear: mp => mp.clear(),
  forEach: (mp, f) => mp.forEach((v, k) => f(k, v))
};

/**
 * A call of a Java method whose meaning depends on what it's called on: a string, a list, a set,
 * a map, or a model value (which has the method itself)
 */
function m(target, name, ...args) {
  if (target === null || target === undefined) {
    throw new TypeError(`Cannot call ${name}() on null`);
  }
  let f;
  if (typeof target === 'string') {
    f = STRING_METHODS[name];
  } else if (Array.isArray(target)) {
    f = LIST_METHODS[name];
  } else if (target instanceof Set) {
    f = SET_METHODS[name];
  } else if (target instanceof Map) {
    f = MAP_METHODS[name];
  } else if (typeof target === 'function') {
    // a lambda as a Java functional interface (Supplier, Function, Predicate, Consumer, Comparator...)
    if (['get', 'apply', 'accept', 'test', 'compare', 'run', 'call', 'applyAsInt'].includes(name)) {
      return target(...args);
    }
  } else if (typeof target === 'number' || typeof target === 'boolean') {
    if (name === 'equals') {
      return target === args[0];
    }
    if (name === 'toString') {
      return String(target);
    }
    if (name === 'intValue' || name === 'longValue' || name === 'doubleValue' || name === 'booleanValue') {
      return target;
    }
    if (name === 'compareTo') {
      return target < args[0] ? -1 : target > args[0] ? 1 : 0;
    }
  }
  if (f) {
    return f(target, ...args);
  }
  if (typeof target[name] !== 'function') {
    throw new TypeError(`${describe(target)} has no method ${name}()`);
  }
  return target[name](...args);
}

/** What the arguments of a call are (for a message) */
function describeArgs(args) {
  return '(' + args.map(a => (a === null || a === undefined ? 'null' : describe(a))).join(', ') + ')';
}

function describe(x) {
  if (x instanceof JObjectBase) {
    return `${x.__ver} ${x.__key}`;
  }
  if (x instanceof JPrim) {
    return `${x.__ver} ${x.__type}`;
  }
  return typeof x;
}

/** new StringBuilder() */
class StringBuilder {
  constructor(s) {
    this.s = typeof s === 'string' ? s : '';
  }

  append(x) {
    this.s += javaToString(x);
    return this;
  }

  length() {
    return this.s.length;
  }

  toString() {
    return this.s;
  }

  insert(i, x) {
    this.s = this.s.substring(0, i) + javaToString(x) + this.s.substring(i);
    return this;
  }

  setLength(n) {
    this.s = this.s.substring(0, n);
  }

  charAt(i) {
    return this.s.charAt(i);
  }
}

// ======================================================================================
// the Java library: static methods the convertors use

function noString(s) {
  return s === null || s === undefined || String(s).trim() === '';
}

const Utilities = {
  existsInList(s, ...list) {
    list = varargs(list);
    return s !== null && s !== undefined && list.includes(s);
  },
  noString,
  isInteger(s) {
    return typeof s === 'string' && /^-?\d+$/.test(s) && Math.abs(Number(s)) <= 2147483647;
  },
  isDecimal(s, allowExponent) {
    if (typeof s !== 'string' || s === '') {
      return false;
    }
    return allowExponent ? /^-?(\d+)(\.\d+)?([eE][+-]?\d+)?$/.test(s) : /^-?(\d+)(\.\d+)?$/.test(s);
  },
  simpleSplit(s, sep) {
    return s === null || s === undefined ? [] : String(s).split(sep);
  },
  pathURL(...parts) {
    return parts.map((p, i) => (i === 0 ? p.replace(/\/+$/, '') : p.replace(/^\/+|\/+$/g, ''))).join('/');
  },
  isAbsoluteUrl(s) {
    return S.isAbsoluteUrl(s);
  },
  startsWithInList(s, ...list) {
    return s !== null && s !== undefined && varargs(list).some(x => s.startsWith(x));
  },
  capitalize(s) {
    return s ? cap(s) : s;
  },
  uncapitalize(s) {
    return s ? s.charAt(0).toLowerCase() + s.substring(1) : s;
  },
  tail(s) {
    return s && s.includes('/') ? s.substring(s.lastIndexOf('/') + 1) : s;
  },
  isToken(s) {
    return typeof s === 'string' && /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s);
  },
  stringJoin(sep, ...list) {
    return varargs(list).join(sep);
  },
  isOid(s) {
    return typeof s === 'string' && /^urn:oid:[0-2](\.(0|[1-9][0-9]*))+$/.test(s);
  }
};

const Character = {
  isDigit: c => typeof c === 'string' && /^[0-9]$/.test(c),
  isLetter: c => typeof c === 'string' && /^[A-Za-z]$/.test(c),
  isLetterOrDigit: c => typeof c === 'string' && /^[A-Za-z0-9]$/.test(c),
  isUpperCase: c => typeof c === 'string' && c !== c.toLowerCase(),
  isLowerCase: c => typeof c === 'string' && c !== c.toUpperCase(),
  isWhitespace: c => typeof c === 'string' && /^\s$/.test(c),
  toUpperCase: c => c.toUpperCase(),
  toLowerCase: c => c.toLowerCase()
};

const Integer = {
  parseInt(s) {
    if (typeof s !== 'string' || !/^[+-]?\d+$/.test(s.trim())) {
      throw new NumberFormatException(`For input string: "${s}"`);
    }
    return parseInt(s, 10);
  },
  valueOf(s) {
    return typeof s === 'number' ? s : Integer.parseInt(s);
  },
  toString: n => String(n),
  MAX_VALUE: 2147483647,
  MIN_VALUE: -2147483648
};

const JString = {
  valueOf: x => javaToString(x),
  join: (sep, ...items) => varargs(items).map(javaToString).join(sep),
  format: (fmt, ...args) => {
    let i = 0;
    return fmt.replace(/%[sd]/g, () => javaToString(args[i++]));
  }
};

const Objects = {
  equals: (a, b) => a === b || equals(a, b),
  isNull: a => a === null || a === undefined,
  nonNull: a => a !== null && a !== undefined,
  requireNonNull: a => a
};

const Arrays = {
  asList: (...items) => JList.from(varargs(items)),
  stream: a => new JStream([...a])
};

const Collections = {
  emptyList: () => new JList(),
  singletonList: x => JList.of(x),
  addAll: (c, ...items) => {
    for (const x of varargs(items)) {
      m(c, 'add', x);
    }
    return true;
  },
  unmodifiableList: l => l,
  sort: (l, cmp) => LIST_METHODS.sort(l, cmp)
};

const ListStatic = {
  of: (...items) => JList.from(items)
};

const SetStatic = {
  of: (...items) => new JSet(items)
};

const MapStatic = {
  of: (...kv) => {
    const mp = new Map();
    for (let i = 0; i + 1 < kv.length; i += 2) {
      mp.set(kv[i], kv[i + 1]);
    }
    return mp;
  }
};

/** org.hl7.fhir.utilities.CanonicalPair */
class CanonicalPair {
  constructor(s) {
    const p = S.canonicalPair(s);
    this.url = p.url;
    this.version = p.version;
  }

  getUrl() {
    return this.url;
  }

  getVersion() {
    return this.version;
  }

  hasVersion() {
    return !noString(this.version);
  }

  hasNonWildcardVersion() {
    return this.hasVersion() && this.version !== '*';
  }
}

/** The extension utilities (ToolingExtensions, ExtensionUtilities): on a model value */
const Extensions = {
  readStringExtension(e, url) {
    const ext = e.getExtensionByUrl(url);
    if (!ext || !ext.hasValue()) {
      return null;
    }
    const v = ext.getValue();
    return v instanceof JPrim ? v.primitiveValue() : null;
  },
  readBooleanExtension(e, url) {
    const ext = e.getExtensionByUrl(url);
    return !!ext && ext.hasValue() && ext.getValue() instanceof JPrim && ext.getValue().getValue() === true;
  },
  hasExtension(e, url) {
    return !!e && e.hasExtension(url);
  },
  getExtension(e, url) {
    return e.getExtensionByUrl(url);
  },
  getExtensions(e, url) {
    return e.getExtensionsByUrl(url);
  },
  removeExtension(e, url) {
    e.removeExtension(url);
  },
  setStringExtension(e, url, value) {
    const ext = e.getExtensionByUrl(url);
    if (ext) {
      ext.setValue(prim(e.__ver, 'string', value));
    } else {
      e.addExtension(url, prim(e.__ver, 'string', value));
    }
  },
  addStringExtension(e, url, value) {
    e.addExtension(url, prim(e.__ver, 'string', value));
  },
  readStringExtension_: null
};

// ======================================================================================
// the JSON: in and out

/**
 * Take out what's empty (as the Java JSON composer leaves it out): empty objects and arrays, and
 * the items of primitive arrays that have neither a value nor an id or extension
 */
/**
 * Take out what's empty, as the Java JSON composers leave it out
 * @param {*} v - JSON
 * @param {string} [ver] - the version: the R4 composer writes a primitive array whose values are all null
 *   (\"event\": [null], with the extensions in _event); the R6 one leaves it out
 */
function prune(v, ver) {
  if (Array.isArray(v)) {
    for (let i = v.length - 1; i >= 0; i--) {
      if (v[i] && typeof v[i] === 'object') {
        prune(v[i], ver);
        if (Object.keys(v[i]).length === 0 && !Array.isArray(v[i])) {
          v.splice(i, 1);
        }
      } else if (v[i] === null || v[i] === undefined) {
        v.splice(i, 1);
      }
    }
    return v;
  }
  if (!v || typeof v !== 'object') {
    return v;
  }
  for (const k of Object.keys(v)) {
    if (k.startsWith('_')) {
      continue;
    }
    const x = v[k];
    const e = v['_' + k];
    if (Array.isArray(x) && (Array.isArray(e) || x.some(i => i === null || typeof i !== 'object'))) {
      // a primitive array (and its id and extension array)
      const vs = x;
      const es = Array.isArray(e) ? e : [];
      const keptV = [];
      const keptE = [];
      for (let i = 0; i < Math.max(vs.length, es.length); i++) {
        const val = vs[i];
        let ext = es[i];
        if (ext && typeof ext === 'object') {
          prune(ext, ver);
          if (Object.keys(ext).length === 0) {
            ext = null;
          }
        } else {
          ext = null;
        }
        if ((val === null || val === undefined) && !ext) {
          continue;
        }
        keptV.push(val === undefined ? null : val);
        keptE.push(ext);
        const t = typeof val === 'number' ? fhirJson.writtenAs(vs, i) : undefined;
        if (t !== undefined) {
          fhirJson.remember(keptV, keptV.length - 1, t);
        }
      }
      if (keptV.some(x2 => x2 !== null) || (ver !== 'r6' && keptE.some(x2 => x2 !== null))) {
        v[k] = keptV;
      } else {
        delete v[k];
      }
      if (keptE.some(x2 => x2 !== null)) {
        v['_' + k] = keptE;
      } else {
        delete v['_' + k];
      }
      continue;
    }
    if (x === null || x === undefined) {
      delete v[k];
      continue;
    }
    if (typeof x === 'object') {
      prune(x, ver);
      if (Array.isArray(x) ? x.length === 0 : Object.keys(x).length === 0) {
        delete v[k];
      }
    }
  }
  for (const k of Object.keys(v)) {
    if (k.startsWith('_')) {
      const x = v[k];
      if (Array.isArray(x)) {
        // an id and extension array with no values (handled above if there were)
        if (!(k.substring(1) in v)) {
          const kept = x.map(i => (i && typeof i === 'object' ? prune(i, ver) : null)).map(i => (i && Object.keys(i).length ? i : null));
          if (kept.some(i => i !== null)) {
            v[k] = kept;
          } else {
            delete v[k];
          }
        }
      } else if (x && typeof x === 'object') {
        prune(x, ver);
        if (Object.keys(x).length === 0) {
          delete v[k];
        }
      } else if (x === null || x === undefined) {
        delete v[k];
      }
    }
  }
  return v;
}

// ======================================================================================
// the rest of the Java library the convertors use

/** java.util.IdentityHashMap: keyed by the object (the JSON a model value is a view of) */
class IdentityMap {
  constructor() {
    this.map = new Map();
  }

  _k(k) {
    return raw(k);
  }

  get(k) {
    const e = this.map.get(this._k(k));
    return e ? e[1] : null;
  }

  getOrDefault(k, d) {
    const e = this.map.get(this._k(k));
    return e ? e[1] : d;
  }

  put(k, v) {
    const old = this.get(k);
    this.map.set(this._k(k), [k, v]);
    return old;
  }

  putIfAbsent(k, v) {
    if (this.containsKey(k)) {
      return this.get(k);
    }
    this.put(k, v);
    return null;
  }

  computeIfAbsent(k, f) {
    if (!this.containsKey(k)) {
      this.put(k, f(k));
    }
    return this.get(k);
  }

  containsKey(k) {
    return this.map.has(this._k(k));
  }

  remove(k) {
    const old = this.get(k);
    this.map.delete(this._k(k));
    return old;
  }

  size() {
    return this.map.size;
  }

  isEmpty() {
    return this.map.size === 0;
  }

  keySet() {
    return new Set([...this.map.values()].map(e => e[0]));
  }

  values() {
    return JList.from([...this.map.values()].map(e => e[1]));
  }

  entrySet() {
    return [...this.map.values()].map(([k, v]) => mapEntry(k, v));
  }

  clear() {
    this.map.clear();
  }
}

/** java.lang.ThreadLocal (one thread) */
const ThreadLocal = {
  withInitial(f) {
    let v = f();
    return {
      get: () => v,
      set: x => {
        v = x;
      },
      remove: () => {
        v = f();
      }
    };
  }
};

/** ca.uhn.fhir.model.api.TemporalPrecisionEnum: the precisions, in order */
const TemporalPrecisionEnum = { YEAR: 0, MONTH: 1, DAY: 2, MINUTE: 3, SECOND: 4, MILLI: 5 };

// the precision of a date, dateTime or instant (as a JPrim's value has it)
function precisionOf(s) {
  if (typeof s !== 'string') {
    return null;
  }
  if (/^\d{4}$/.test(s)) {
    return TemporalPrecisionEnum.YEAR;
  }
  if (/^\d{4}-\d{2}$/.test(s)) {
    return TemporalPrecisionEnum.MONTH;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return TemporalPrecisionEnum.DAY;
  }
  if (/T\d{2}:\d{2}(Z|[+-]|$)/.test(s)) {
    return TemporalPrecisionEnum.MINUTE;
  }
  if (/T\d{2}:\d{2}:\d{2}\.\d+/.test(s)) {
    return TemporalPrecisionEnum.MILLI;
  }
  return TemporalPrecisionEnum.SECOND;
}

JPrim.prototype.getPrecision = function () {
  return precisionOf(this.getValue());
};

/** VersionConvertorFactory_40_N etc: a conversion with the convertor doing the current one */
function factory(name) {
  return {
    convertResource: r => context(name).current().convertResource(r),
    convertType: t => context(name).current().convertType(t)
  };
}

/** The Java model's convenience constructors: new Coding(system, code, display) and so on */
function construct(ver, key, cls, ...args) {
  const o = create(ver, key, cls);
  switch (key) {
    case 'Coding':
      if (args[0] !== null && args[0] !== undefined) {
        o.setSystem(args[0]);
      }
      if (args[1] !== null && args[1] !== undefined) {
        o.setCode(args[1]);
      }
      if (args[2] !== null && args[2] !== undefined) {
        o.setDisplay(args[2]);
      }
      return o;
    case 'Extension':
      if (args[0] instanceof JPrim) {
        o.setUrlElement(args[0]);
      } else if (args[0] !== null && args[0] !== undefined) {
        o.setUrl(args[0]);
      }
      if (args.length > 1 && args[1] !== null && args[1] !== undefined) {
        o.setValue(args[1]);
      }
      return o;
    case 'Reference':
      if (typeof args[0] === 'string') {
        o.setReference(args[0]);
      } else if (args[0] instanceof JObjectBase && args[0].isResource()) {
        o.setReference(args[0].fhirType() + '/' + args[0].getId());
      }
      return o;
    case 'CodeableConcept':
      if (args[0]) {
        o.addCoding(args[0]);
      }
      return o;
    case 'CodeableReference':
      if (args[0] && isInstance(args[0], ver, 'CodeableConcept')) {
        o.setConcept(args[0]);
      } else if (args[0]) {
        o.setReference(args[0]);
      }
      return o;
    case 'Identifier':
      if (args.length > 1) {
        o.setSystem(args[0]);
        o.setValue(args[1]);
      }
      return o;
    default:
      throw new UnsupportedOperationException(`No constructor of ${key} with arguments`);
  }
}

/** org.hl7.fhir.r5.model.ResourceFactory.createResourceOrType(name) */
function createResourceOrType(ver, name) {
  const m = model(ver);
  if (m.isResource(name)) {
    return create(ver, name);
  }
  return createType(ver, name);
}

/** XType.valueOf(constant) of an enum: the code */
function enumValueOf(table, name) {
  if (!(name in table)) {
    throw new IllegalArgumentException(`No enum constant ${name}`);
  }
  return table[name];
}

/** a Java method the transpiler couldn't place */
function missing(name) {
  return () => {
    throw new UnsupportedOperationException(`${name} is not supported`);
  };
}

const JBoolean = {
  valueOf: x => (typeof x === 'boolean' ? x : String(x) === 'true'),
  parseBoolean: x => String(x).toLowerCase() === 'true',
  toString: x => String(x),
  TRUE: true,
  FALSE: false
};

Integer.compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

Objects.toString = (x, d) => (x === null || x === undefined ? (d === undefined ? 'null' : d) : javaToString(x));

const Validate = {
  isTrue(b, msg) {
    if (!b) {
      throw new IllegalArgumentException(msg || 'The validated expression is false');
    }
  }
};

/** org.hl7.fhir.model.utilities.FHIRPathConstant */
const FHIRPathConstant = {
  isFHIRPathConstant(s) {
    return typeof s === 'string' && s.length > 0 && (s.charAt(0) === "'" || s.charAt(0) === '"' || s.charAt(0) === '`' || /^[-+]?\d/.test(s) || s === 'true' || s === 'false' || s.startsWith('%') || s.startsWith('@'));
  },
  isFHIRPathFixedName(s) {
    return typeof s === 'string' && s.length > 0 && s.charAt(0) === '`';
  },
  isFHIRPathStringConstant(s) {
    return typeof s === 'string' && s.length > 0 && (s.charAt(0) === "'" || s.charAt(0) === '"' || s.charAt(0) === '`');
  }
};

const OptionalStatic = {
  of: v => new Optional(v),
  ofNullable: v => new Optional(v),
  empty: () => new Optional(null)
};

const StringUtils = {
  isBlank: s => noString(s),
  isNotBlank: s => !noString(s),
  isEmpty: s => s === null || s === undefined || s === '',
  isNotEmpty: s => !(s === null || s === undefined || s === '')
};

// the extension definitions the convertors use (ToolingExtensions, ExtensionDefinitions)
Object.assign(Extensions, {
  EXT_BINDING_ADDITIONAL: 'http://hl7.org/fhir/tools/StructureDefinition/additional-binding',
  EXT_CM_NOMAP_COMMENT: 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.comment',
  EXT_ORIGINAL_VARIABLE_TYPE: 'http://hl7.org/fhir/5.0/StructureDefinition/extension-StructureMap.group.rule.dependent.parameter',
  EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL: 'http://hl7.org/fhir/4.0/StructureDefinition/extension-questionnaire.item.type',
  EXT_XPATH_CONSTRAINT: 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ElementDefinition.constraint.xpath',
  setCodeExtensionMod(e, url, value) {
    if (noString(value)) {
      return;
    }
    const ext = e.getExtensionByUrl(url);
    if (ext) {
      ext.setValue(prim(e.__ver, 'code', value));
    } else {
      e.getModifierExtension().add(construct(e.__ver, 'Extension', null, url, prim(e.__ver, 'code', value)));
    }
  }
});

LiveList.prototype.sort = function (cmp) {
  const all = this.toArray();
  const items = this._items();
  const order = all.map((w, i) => [w, items[i]]);
  order.sort((a, b) => (typeof cmp === 'function' ? cmp(a[0], b[0]) : cmp.compare(a[0], b[0])));
  this.store.write(order.map(o => o[1]));
};

// ======================================================================================

module.exports = {
  setModels,
  same,
  support,
  describeArgs,
  IdentityMap,
  JSet,
  ThreadLocal,
  TemporalPrecisionEnum,
  factory,
  construct,
  createResourceOrType,
  enumValueOf,
  missing,
  JBoolean,
  Validate,
  FHIRPathConstant,
  OptionalStatic,
  StringUtils,
  model,
  context,
  JavaException,
  IllegalArgumentException,
  IllegalStateException,
  ClassCastException,
  UnsupportedOperationException,
  NumberFormatException,
  IndexOutOfBoundsException,
  FHIRException: S.FHIRException,
  exception,
  isException,
  registerEnums,
  enumFromCode,
  ENUMS,
  JPrim,
  JObjectBase,
  JList,
  LiveList,
  JStream,
  Optional,
  Collectors,
  StringBuilder,
  CanonicalPair,
  JProperty,
  obj,
  wrap,
  raw,
  isInstance,
  cast,
  verOf,
  create,
  prim,
  enumeration,
  createType,
  createResource,
  equals,
  javaToString,
  m,
  iter,
  varargs,
  Utilities,
  Character,
  Integer,
  JString,
  Objects,
  Arrays,
  Collections,
  ListStatic,
  SetStatic,
  MapStatic,
  Extensions,
  prune,
  PRIMITIVE_TYPES,
  PRIMITIVE_CLASSES,
  classFor
};
