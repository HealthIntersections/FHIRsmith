//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * What the version convertors (library/fhir/convertors, ported from org.hl7.fhir.convertors)
 * need to work on FHIR JSON as the Java convertors work on the object models.
 *
 * The convertors always build new objects: nothing in the output is shared with the input.
 *
 * Primitives. In JSON a primitive is split in two: its value (name) and its id and extensions
 * (_name), and in arrays, the two are parallel arrays padded with nulls. The convertors handle a
 * primitive as one object, a "holder": { value, id, extension, text } (each only if there is
 * one), which is what the Java PrimitiveType is. text is how a number was written, when
 * library/fhir/fhir-json.js noted it (1.0, 2.50): it goes with the value, so a decimal keeps its
 * precision through the conversion. getPrimitive / getPrimitives read holders from an object,
 * setPrimitive / addPrimitive write them.
 *
 * Typed values. Where the Java convertors use Base.fhirType() (a choice element's value, an
 * extension's value, the generic cross-version code), the convertors use { type, v }: v is a
 * holder for a primitive type and the JSON object for anything else, and type is the FHIR type
 * (a primitive type starts with a lower case letter), or the path of a backbone element
 * (ConceptMap.group), as fhirType() is.
 *
 * Emptiness. The Java hasX() is true if the element has any content. The objects the convertors
 * make never have empty children (setComplex and addComplex leave them out, as the Java JSON
 * composer does), so they are empty if they have no properties. Source objects are checked
 * all the way down (isEmpty).
 *
 * @module library/fhir/convertors/conversion-support
 */

const { writtenAs, remember } = require('../fhir-json');

/** What the Java convertors throw as FHIRException */
class FHIRException extends Error {
  constructor(message) {
    super(message);
    this.name = 'FHIRException';
  }
}

// ---- emptiness ----

/** Whether a source value has no content (Java isEmpty()), all the way down */
function isEmpty(v) {
  if (v === undefined || v === null) {
    return true;
  }
  if (Array.isArray(v)) {
    return v.every(isEmpty);
  }
  if (typeof v === 'object') {
    for (const k of Object.keys(v)) {
      if (k !== 'resourceType' && !isEmpty(v[k])) {
        return false;
      }
    }
    return true;
  }
  return v === '';
}

/** Java hasX() for a holder: a value, an id or an extension */
function hasPrimitive(h) {
  return !!h && ((h.value !== undefined && h.value !== null) || !!h.id || (Array.isArray(h.extension) && h.extension.length > 0));
}

/** Java hasValue() for a holder */
function hasValue(h) {
  return !!h && h.value !== undefined && h.value !== null && h.value !== '';
}

// ---- primitives ----

function holder(value, ext, text) {
  const h = {};
  if (value !== undefined && value !== null) {
    h.value = value;
    if (text !== undefined) {
      h.text = text;
    }
  }
  if (ext && typeof ext === 'object') {
    if (ext.id !== undefined && ext.id !== null) {
      h.id = ext.id;
    }
    if (Array.isArray(ext.extension) && ext.extension.length > 0) {
      h.extension = ext.extension;
    }
  }
  return h;
}

/** A new holder for a value (with no id or extensions) */
function newPrimitive(value) {
  return holder(value, null);
}

/** The holder for a primitive element, or null if it's not there */
function getPrimitive(obj, name) {
  if (!obj) {
    return null;
  }
  const v = obj[name];
  const e = obj['_' + name];
  if ((v === undefined || v === null) && !e) {
    return null;
  }
  return holder(v, e, typeof v === 'number' ? writtenAs(obj, name) : undefined);
}

/** The holders for a repeating primitive element (an empty list if there are none) */
function getPrimitives(obj, name) {
  if (!obj) {
    return [];
  }
  const vs = Array.isArray(obj[name]) ? obj[name] : (obj[name] === undefined || obj[name] === null ? [] : [obj[name]]);
  const es = Array.isArray(obj['_' + name]) ? obj['_' + name] : (obj['_' + name] ? [obj['_' + name]] : []);
  const res = [];
  for (let i = 0; i < Math.max(vs.length, es.length); i++) {
    const v = vs[i];
    const e = es[i];
    if ((v === undefined || v === null) && !e) {
      continue;
    }
    res.push(holder(v, e, typeof v === 'number' ? writtenAs(vs, i) : undefined));
  }
  return res;
}

// the _name part of a holder, or null
function elementPart(h) {
  const e = {};
  if (h.id !== undefined && h.id !== null) {
    e.id = h.id;
  }
  if (Array.isArray(h.extension) && h.extension.length > 0) {
    e.extension = h.extension;
  }
  return Object.keys(e).length > 0 ? e : null;
}

/** Set a (single) primitive element from a holder (as Java setXElement; nothing if the holder is empty) */
function setPrimitive(obj, name, h) {
  delete obj[name];
  delete obj['_' + name];
  if (!h) {
    return;
  }
  if (h.value !== undefined && h.value !== null) {
    obj[name] = h.value;
    if (h.text !== undefined) {
      remember(obj, name, h.text);
    }
  }
  const e = elementPart(h);
  if (e) {
    obj['_' + name] = e;
  }
}

/** Add a holder to a repeating primitive element (as Java addX; nothing if the holder is empty) */
function addPrimitive(obj, name, h) {
  if (!hasPrimitive(h)) {
    return;
  }
  const vs = obj[name];
  const es = obj['_' + name];
  const len = Math.max(vs ? vs.length : 0, es ? es.length : 0);
  if (h.value !== undefined && h.value !== null) {
    const list = vs || (obj[name] = new Array(len).fill(null));
    list.push(h.value);
    if (h.text !== undefined) {
      remember(list, list.length - 1, h.text);
    }
  } else if (vs) {
    vs.push(null);
  }
  const e = elementPart(h);
  if (e) {
    (es || (obj['_' + name] = new Array(len).fill(null))).push(e);
  } else if (es) {
    es.push(null);
  }
}

/** Java primitiveValue(): the value as a string (a number as it was written), or null */
function primitiveValue(h) {
  if (!h || h.value === undefined || h.value === null) {
    return null;
  }
  if (typeof h.value === 'number' && h.text !== undefined) {
    return h.text;
  }
  return String(h.value);
}

// ---- complex elements ----

/** The values of a repeating complex element (an empty list if there are none) */
function getList(obj, name) {
  if (!obj) {
    return [];
  }
  const v = obj[name];
  if (v === undefined || v === null) {
    return [];
  }
  return (Array.isArray(v) ? v : [v]).filter(x => x !== null && x !== undefined);
}

/** Set a complex element (as Java setX; nothing if the value is empty) */
function setComplex(obj, name, v) {
  if (v === undefined || v === null || (typeof v === 'object' && Object.keys(v).length === 0)) {
    delete obj[name];
    return;
  }
  obj[name] = v;
}

/** Add to a repeating complex element (as Java addX; nothing if the value is empty) */
function addComplex(obj, name, v) {
  if (v === undefined || v === null || (typeof v === 'object' && Object.keys(v).length === 0)) {
    return;
  }
  (obj[name] || (obj[name] = [])).push(v);
}

// ---- typed values ----

/** Whether a FHIR type name is a primitive type (they start with a lower case letter) */
function isPrimitiveType(type) {
  return !!type && type.charAt(0) >= 'a' && type.charAt(0) <= 'z';
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.substring(1);
}

function uncapitalize(s) {
  return s.charAt(0).toLowerCase() + s.substring(1);
}

/** The typed value of a choice element (name[x]) that can be any of the types, or null */
function getChoice(obj, name, types) {
  if (!obj) {
    return null;
  }
  for (const t of types) {
    const json = name + capitalize(t);
    if (isPrimitiveType(t)) {
      const h = getPrimitive(obj, json);
      if (h) {
        return { type: t, v: h };
      }
    } else if (obj[json] !== undefined && obj[json] !== null) {
      return { type: t, v: obj[json] };
    }
  }
  return null;
}

/** Set a choice element (name[x]) to a typed value, removing any other value it had */
function setChoice(obj, name, tv, types) {
  for (const t of types || []) {
    delete obj[name + capitalize(t)];
    delete obj['_' + name + capitalize(t)];
  }
  if (!tv) {
    return;
  }
  const json = name + capitalize(tv.type);
  if (isPrimitiveType(tv.type)) {
    setPrimitive(obj, json, tv.v);
  } else {
    setComplex(obj, json, tv.v);
  }
}

/** Whether a typed value has content */
function hasTyped(tv) {
  if (!tv) {
    return false;
  }
  return isPrimitiveType(tv.type) ? hasPrimitive(tv.v) : !isEmpty(tv.v);
}

// ---- extensions ----

/** The value of an extension, as a typed value (from its valueX property), or null */
function extensionValue(ext) {
  if (!ext) {
    return null;
  }
  for (const k of Object.keys(ext)) {
    const m = /^_?value([A-Z].*)$/.exec(k);
    if (m) {
      const v = ext['value' + m[1]];
      if (k.startsWith('_') || v === null || typeof v !== 'object') {
        return { type: uncapitalize(m[1]), v: getPrimitive(ext, 'value' + m[1]) };
      }
      return { type: m[1], v };
    }
  }
  return null;
}

/** Whether an extension has a value (Java Extension.hasValue()) */
function extensionHasValue(ext) {
  return hasTyped(extensionValue(ext));
}

/** Set an extension's value (replacing any it had) */
function setExtensionValue(ext, tv) {
  for (const k of Object.keys(ext)) {
    if (/^_?value[A-Z]/.test(k)) {
      delete ext[k];
    }
  }
  if (tv) {
    const json = 'value' + capitalize(tv.type);
    if (isPrimitiveType(tv.type)) {
      setPrimitive(ext, json, tv.v);
    } else {
      setComplex(ext, json, tv.v);
    }
  }
}

/** A new extension: new Extension(url, value) */
function newExtension(url, tv) {
  const ext = { url };
  if (tv) {
    setExtensionValue(ext, tv);
  }
  return ext;
}

/** A primitive's value as a typed value, for new Extension(url, new CodeType(code)) etc */
function typed(type, value) {
  return { type, v: newPrimitive(value) };
}

/**
 * The extensions of an element (or holder) with a url. As the Java BackboneElement and
 * DomainResource do, the modifier extensions count too (modifiers: false for only the extensions)
 */
function getExtensionsByUrl(e, url, modifiers = true) {
  if (!e) {
    return [];
  }
  const res = getList(e, 'extension').filter(x => x.url === url);
  if (modifiers) {
    res.push(...getList(e, 'modifierExtension').filter(x => x.url === url));
  }
  return res;
}

/** Java hasExtension(url) */
function hasExtension(e, url, modifiers = true) {
  return getExtensionsByUrl(e, url, modifiers).length > 0;
}

/** Java getExtensionByUrl(url): the extension with the url (which must be the only one), or null */
function getExtensionByUrl(e, url, modifiers = true) {
  const list = getExtensionsByUrl(e, url, modifiers);
  if (list.length > 1) {
    throw new FHIRException(`Multiple matching extensions found for extension '${url}'`);
  }
  return list.length ? list[0] : null;
}

/** Java getExtensionString(url): the value of the extension with the url as a string, or null */
function getExtensionString(e, url, modifiers = true) {
  const ext = getExtensionByUrl(e, url, modifiers);
  if (!ext) {
    return null;
  }
  const tv = extensionValue(ext);
  if (!tv) {
    return null;
  }
  if (!isPrimitiveType(tv.type)) {
    throw new FHIRException(`Extension '${url}' could not be converted to a string`);
  }
  return primitiveValue(tv.v);
}

/** Add an extension to an element's extensions */
function addExtension(e, ext) {
  if (ext) {
    (e.extension || (e.extension = [])).push(ext);
  }
}

/** Add an extension to an element's modifier extensions */
function addModifierExtension(e, ext) {
  if (ext) {
    (e.modifierExtension || (e.modifierExtension = [])).push(ext);
  }
}

/** Remove the extensions (and modifier extensions) with a url: Java getExtension().removeIf(...) */
function removeExtensions(e, url, modifiers = false) {
  if (!e) {
    return;
  }
  for (const name of modifiers ? ['extension', 'modifierExtension'] : ['extension']) {
    if (Array.isArray(e[name])) {
      e[name] = e[name].filter(x => x.url !== url);
      if (e[name].length === 0) {
        delete e[name];
      }
    }
  }
}

// ---- other things the Java convertors use ----

/** org.hl7.fhir.utilities.CanonicalPair: a canonical url split into url and version */
function canonicalPair(canonical) {
  if (canonical === null || canonical === undefined) {
    return { url: null, version: null };
  }
  const i = canonical.indexOf('|');
  return i < 0 ? { url: canonical, version: null } : { url: canonical.substring(0, i), version: canonical.substring(i + 1) };
}

/** Utilities.isAbsoluteUrl */
function isAbsoluteUrl(ref) {
  if (!ref || !ref.includes(':')) {
    return false;
  }
  const scheme = ref.substring(0, ref.indexOf(':'));
  const details = ref.substring(ref.indexOf(':') + 1);
  const token = /^[a-zA-Z][a-zA-Z0-9_[\]]*$/.test(scheme);
  return (['http', 'https', 'urn', 'file:'].includes(scheme) || (token && scheme === scheme.toLowerCase()) ||
    ['urn:iso:', 'urn:iso-iec:', 'urn:iso-cie:', 'urn:iso-astm:', 'urn:iso-ieee:', 'urn:iec:'].some(p => ref.startsWith(p))) &&
    details.length > 0 && !details.includes(' ');
}

module.exports = {
  FHIRException,
  isEmpty,
  hasPrimitive,
  hasValue,
  newPrimitive,
  getPrimitive,
  getPrimitives,
  setPrimitive,
  addPrimitive,
  primitiveValue,
  getList,
  setComplex,
  addComplex,
  isPrimitiveType,
  capitalize,
  uncapitalize,
  getChoice,
  setChoice,
  hasTyped,
  typed,
  extensionValue,
  extensionHasValue,
  setExtensionValue,
  newExtension,
  getExtensionsByUrl,
  hasExtension,
  getExtensionByUrl,
  getExtensionString,
  addExtension,
  addModifierExtension,
  removeExtensions,
  canonicalPair,
  isAbsoluteUrl
};
