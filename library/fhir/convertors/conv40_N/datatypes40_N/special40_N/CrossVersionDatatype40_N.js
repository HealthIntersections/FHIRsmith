//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.special40_N.CrossVersionDatatype40_N: values
 * (of types, or backbone elements) the other version doesn't have, carried as complex
 * extensions - a sub-extension per element, using the model of the version that has them.
 *
 * Where Java takes an object and uses its class, these take the object and its key in the model
 * (see conversion-models typeKey); values are typed values (see conversion-support).
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/special40_N/CrossVersionDatatype40_N
 */

const S = require('../../../conversion-support');
const M = require('../../../model-access');
const ConversionContext40_N = require('../../ConversionContext40_N');
const Extension40_N = require('./Extension40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

/**
 * @returns true if R4 has a type by this name, so the value can be converted directly
 */
function isR4Type(value) {
  const t = value.type;
  if (!t || t.includes('.')) {
    return false; // backbone element
  }
  return !!VC().r4.info(t);
}

// the sub-extension that holds an element's modifier extensions
const MODIFIER = 'modifierExtension';

function convertToExtension(url, src) {
  const tgt = { url };
  populateExtension(src, tgt);
  return tgt;
}

/**
 * add the content of src (an R6 typed value) to tgt (an R4 extension) as sub-extensions
 */
function populateExtension(src, tgt) {
  const model = VC().r6;
  if (src.v.id && !tgt.id) {
    tgt.id = src.v.id;
  }
  for (const p of M.children(model, src.type, src.v)) {
    let name = p.name;
    if (name === 'id') {
      continue;
    }
    const choice = name.endsWith('[x]');
    if (choice) {
      name = name.substring(0, name.length - 3);
    }
    for (const v of p.values) {
      if (name === 'modifierExtension') {
        // kept apart (in a modifierExtension sub-extension), so it comes back as a modifier extension
        S.addExtension(tgt, { url: MODIFIER, extension: [Extension40_N.convertExtensionToR4(v.v)] });
      } else if (name === 'extension') {
        S.addExtension(tgt, Extension40_N.convertExtensionToR4(v.v));
      } else if (isR4Type(v)) {
        S.addExtension(tgt, S.newExtension(name, VC().convertTypeToR4(v)));
      } else if (S.isPrimitiveType(v.type)) {
        // a primitive type R4 doesn't have (integer64): carried as a string
        const str = { value: S.primitiveValue(v.v) };
        VC().copyElementToR4(v.v, str);
        S.addExtension(tgt, S.newExtension(choice ? name + S.capitalize(v.type) : name, { type: 'string', v: str }));
      } else {
        const sub = { url: choice ? name + S.capitalize(v.type) : name };
        populateExtension(v, sub);
        S.addExtension(tgt, sub);
      }
    }
  }
}

/**
 * @param {Object} src - the R4 extension
 * @param {string} type - the R6 type, which the caller knows from the element definition (or from the original-datatype extension)
 * @returns a typed value
 */
function convertFromExtension(src, type, ...urlsToIgnore) {
  if (!VC().r6.info(type) || VC().r6.isPrimitive(type)) {
    throw new S.FHIRException(`Unknown type ${type}`);
  }
  const tgt = {};
  populateDatatype(src, tgt, type, ...urlsToIgnore);
  return { type, v: tgt };
}

// the choice element of the type at key that url is [choice][Type] for, if there is one
function choiceElement(model, key, url) {
  const t = model.type(key);
  for (const el of t ? t.list : []) {
    if (el.choice && url.startsWith(el.name) && url.length > el.name.length && url.charAt(el.name.length) >= 'A' && url.charAt(el.name.length) <= 'Z') {
      return el;
    }
  }
  return null;
}

// the value as the type, if the type is a primitive R4 doesn't have (so the value is a string), with
// the string's id and extensions
function choiceValue(model, type, v) {
  type = S.uncapitalize(type);
  if (v.type === 'string' && type !== 'string' && model.isPrimitive(type)) {
    const s = S.primitiveValue(v.v);
    const json = model.primitives[type];
    const h = { ...v.v };
    delete h.text;
    if (s !== null) {
      h.value = json === 'number' ? Number(s) : json === 'boolean' ? s === 'true' : s;
    }
    return { type, v: h };
  }
  return v;
}

/**
 * fill tgt (an R6 element whose key in the model is key) from the sub-extensions of src (the reverse of populateExtension)
 */
function populateDatatype(src, tgt, key, ...urlsToIgnore) {
  const model = VC().r6;
  const ignore = urlsToIgnore.flat();
  if (src.id) {
    tgt.id = src.id;
  }
  for (const sub of S.getList(src, 'extension')) {
    const url = sub.url;
    if (!url || ignore.includes(url)) {
      continue;
    }
    if (S.isAbsoluteUrl(url)) {
      S.addExtension(tgt, Extension40_N.convertExtensionToR6(sub));
    } else if (url === MODIFIER) {
      for (const m of S.getList(sub, 'extension')) {
        addModifierExtension(model, key, tgt, Extension40_N.convertExtensionToR6(m));
      }
    } else if (S.extensionHasValue(sub)) {
      const v = VC().convertTypeToR6(S.extensionValue(sub));
      const el = M.childByName(model, key, url);
      const ce = el ? null : choiceElement(model, key, url);
      if (ce) {
        // [choice][Type], e.g. valueInteger64 - a primitive type R4 doesn't have is a string (see populateExtension)
        M.setProperty(model, key, tgt, M.propertyName(ce), choiceValue(model, url.substring(ce.name.length), v));
      } else {
        M.setProperty(model, key, tgt, el ? M.propertyName(el) : url, v);
      }
    } else {
      const made = M.addChild(model, key, tgt, url);
      populateDatatype(sub, made.obj, made.key);
      M.prune(made);
    }
  }
}

function addModifierExtension(model, key, tgt, ext) {
  if (!M.childByName(model, key, 'modifierExtension')) {
    throw new S.FHIRException(`A modifier extension on ${key}, which can't have one`);
  }
  S.addModifierExtension(tgt, ext);
}

// --- the other way: R4 elements that R6 doesn't have (e.g. PractitionerRole.availableTime) ---------------

/**
 * R4 to R6, for an R4 element that R6 doesn't have: the element becomes a complex extension, with a sub-extension
 * per child element (using the R4 model), recursively for backbone elements
 * @param {string} url
 * @param {Object} src - an R4 typed value
 */
function convertR4ElementToExtension(url, src) {
  const tgt = { url };
  populateR6Extension(src, tgt);
  return tgt;
}

function populateR6Extension(src, tgt) {
  const model = VC().r4;
  if (src.v.id) {
    tgt.id = src.v.id;
  }
  for (const p of M.children(model, src.type, src.v)) {
    let name = p.name;
    if (name === 'id') {
      continue;
    }
    const choice = name.endsWith('[x]');
    if (choice) {
      name = name.substring(0, name.length - 3);
    }
    for (const v of p.values) {
      if (name === 'modifierExtension') {
        // kept apart (see populateExtension)
        S.addExtension(tgt, { url: MODIFIER, extension: [Extension40_N.convertExtensionToR6(v.v)] });
      } else if (name === 'extension') {
        S.addExtension(tgt, Extension40_N.convertExtensionToR6(v.v));
      } else if (!v.type.includes('.')) {
        S.addExtension(tgt, S.newExtension(name, VC().convertTypeToR6(v)));
      } else {
        const sub = { url: choice ? name + S.capitalize(v.type) : name };
        populateR6Extension(v, sub);
        S.addExtension(tgt, sub);
      }
    }
  }
}

/**
 * R6 to R4: fill tgt (an R4 element whose key is key) from an extension made by convertR4ElementToExtension
 */
function populateR4Element(src, tgt, key) {
  const model = VC().r4;
  if (src.id) {
    tgt.id = src.id;
  }
  for (const sub of S.getList(src, 'extension')) {
    const url = sub.url;
    if (!url) {
      continue;
    }
    if (S.isAbsoluteUrl(url)) {
      S.addExtension(tgt, Extension40_N.convertExtensionToR4(sub));
    } else if (url === MODIFIER) {
      for (const m of S.getList(sub, 'extension')) {
        addModifierExtension(model, key, tgt, Extension40_N.convertExtensionToR4(m));
      }
    } else if (S.extensionHasValue(sub)) {
      const el = M.childByName(model, key, url);
      M.setProperty(model, key, tgt, el ? M.propertyName(el) : url, VC().convertTypeToR4(S.extensionValue(sub)));
    } else {
      const made = M.addChild(model, key, tgt, url);
      populateR4Element(sub, made.obj, made.key);
      M.prune(made);
    }
  }
}

Object.assign(module.exports, {
  isR4Type,
  convertToExtension,
  populateExtension,
  convertFromExtension,
  populateDatatype,
  convertR4ElementToExtension,
  populateR4Element
});
