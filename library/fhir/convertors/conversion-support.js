//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * FHIR JSON helpers for the version convertors' runtime (library/fhir/convertors/java/runtime.js,
 * which the transpiled Java convertors run on) and their tests.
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
 * Emptiness. The Java hasX() is true if the element has any content: isEmpty checks all the way
 * down.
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
  // (delete only what's there: deleting slows the object down)
  if (h && h.value !== undefined && h.value !== null) {
    obj[name] = h.value;
    if (h.text !== undefined) {
      remember(obj, name, h.text);
    }
  } else if (name in obj) {
    delete obj[name];
  }
  const e = h ? elementPart(h) : null;
  if (e) {
    obj['_' + name] = e;
  } else if (('_' + name) in obj) {
    delete obj['_' + name];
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

// ---- typed values ----

/** Whether a FHIR type name is a primitive type (they start with a lower case letter) */
function isPrimitiveType(type) {
  return !!type && type.charAt(0) >= 'a' && type.charAt(0) <= 'z';
}

function uncapitalize(s) {
  return s.charAt(0).toLowerCase() + s.substring(1);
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
  getPrimitive,
  getPrimitives,
  setPrimitive,
  addPrimitive,
  primitiveValue,
  getList,
  isPrimitiveType,
  hasTyped,
  extensionValue,
  canonicalPair,
  isAbsoluteUrl
};
