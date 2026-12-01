//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.special40_N.CrossVersionElements40_N: elements
 * one version has and the other doesn't, carried in cross-version extensions
 * (http://hl7.org/fhir/[version]/StructureDefinition/extension-[path].[name]).
 *
 * Where Java takes an object and uses its fhirType(), these take the object and its path (the
 * type, or the backbone element's path: what the extension urls use). The Java ...ForPath
 * variants are the same functions. Extensions are added to (or removed from) the extensions of
 * the element passed for them.
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/special40_N/CrossVersionElements40_N
 */

const S = require('../../../conversion-support');
const C = require('../../../VersionConvertorConstants');
const M = require('../../../model-access');
const { typeKey } = require('../../../conversion-models');
const ConversionContext40_N = require('../../ConversionContext40_N');
const CrossVersionDatatype40_N = require('./CrossVersionDatatype40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

/**
 * The metadata elements that R5 added to the canonical resources that didn't have them in R4
 */
const R5_METADATA = ['approvalDate', 'lastReviewDate', 'effectivePeriod', 'topic', 'author', 'editor', 'reviewer', 'endorser', 'relatedArtifact', 'copyrightLabel'];

/**
 * R4 core extensions that are exactly the R6 element (same meaning, same type)
 */
const R4_CORE_EXTENSIONS = {
  approvalDate: 'http://hl7.org/fhir/StructureDefinition/resource-approvalDate',
  lastReviewDate: 'http://hl7.org/fhir/StructureDefinition/resource-lastReviewDate',
  effectivePeriod: 'http://hl7.org/fhir/StructureDefinition/resource-effectivePeriod'
};

function url(type, version, name) {
  // the R4 core extensions are for resource level elements (from R5)
  const core = version === '5.0' && !type.includes('.') ? R4_CORE_EXTENSIONS[name] : undefined;
  return core || 'http://hl7.org/fhir/' + version + '/StructureDefinition/extension-' + type + '.' + name;
}

/**
 * @returns the extension urls for the named elements - for the ignore list when copying the R4 extensions
 */
function urls(type, version, names, ...others) {
  return [...names.map(n => url(type, version, n)), ...others.flat()];
}

function r6Key(path) {
  const k = typeKey(VC().r6, path);
  if (!k) {
    throw new S.FHIRException(`Unknown R6 path ${path}`);
  }
  return k;
}

function r4Key(path) {
  return typeKey(VC().r4, path);
}

/**
 * R6 to R4: add the values of the named elements of src (an R6 element at path) to the extensions of tgt
 */
function elementsToExtensions(src, path, tgt, version, ...names) {
  const key = r6Key(path);
  for (const name of names.flat()) {
    const el = M.childByName(VC().r6, key, name);
    if (!el) {
      throw new S.FHIRException(`Unknown element ${path}.${name}`);
    }
    const u = url(path, version, name);
    for (const v of M.valuesOf(VC().r6, key, src, el)) {
      addR4Extension(tgt, u, v);
    }
  }
}

function addR4Extension(tgt, u, v) {
  if (!M.hasContent(v)) {
    // nothing to carry: an extension for it would have no value, and be invalid
    return;
  }
  if (CrossVersionDatatype40_N.isR4Type(v)) {
    S.addExtension(tgt, S.newExtension(u, VC().convertTypeToR4(v)));
  } else if (S.isPrimitiveType(v.type)) {
    // a primitive type R4 doesn't have (integer64): a string, marked with the R6 type
    const str = { value: S.primitiveValue(v.v) };
    VC().copyElementToR4(v.v, str);
    S.addExtension(str, S.newExtension(C.EXT_ORIGINAL_DATATYPE, S.typed('code', v.type)));
    S.addExtension(tgt, S.newExtension(u, { type: 'string', v: str }));
  } else {
    const ext = CrossVersionDatatype40_N.convertToExtension(u, v);
    // a data type R4 doesn't have (e.g. CodeableReference): the element might be a choice, so the type is recorded
    if (!v.type.includes('.')) {
      S.addExtension(ext, S.newExtension(C.EXT_ORIGINAL_DATATYPE, S.typed('code', v.type)));
    }
    S.addExtension(tgt, ext);
  }
}

/**
 * R6 to R4 for an element R6 allows more of than R4 does: the caller puts the first value in the R4 element, and this
 * puts the rest in cross-version extensions (5.0 if R5 has the element, else 6.0)
 */
function extraValuesToR4(src, path, name, tgt) {
  valuesToR4(src, path, name, 1, tgt);
}

function valuesToR4(src, path, name, from, tgt) {
  const key = r6Key(path);
  const el = M.childByName(VC().r6, key, name);
  const values = el ? M.valuesOf(VC().r6, key, src, el) : [];
  if (values.length <= from) {
    return;
  }
  const u = url(path, inR5(path, name) ? '5.0' : '6.0', name);
  for (const v of values.slice(from)) {
    addR4Extension(tgt, u, v);
  }
}

/**
 * R4 to R6: the reverse of extraValuesToR4 (call after the R4 element's value has been added)
 */
function extraValuesToR6(srcExtensions, tgt, path, name) {
  const version = inR5(path, name) ? '5.0' : '6.0';
  extensionsToElements(srcExtensions, tgt, path, version, name);
  S.removeExtensions(tgt, url(path, version, name));
}

/**
 * R4 to R6: set the named elements of tgt (an R6 element at path) from the extensions (the R4
 * source's extensions). The caller should also leave these extensions out when it copies the rest (see urls)
 */
function extensionsToElements(extensions, tgt, path, version, ...names) {
  const model = VC().r6;
  const key = r6Key(path);
  for (const name of names.flat()) {
    const el = M.childByName(model, key, name);
    if (!el) {
      throw new S.FHIRException(`Unknown element ${path}.${name}`);
    }
    const u = url(path, version, name);
    for (const ext of extensions) {
      if (ext.url === u) {
        const value = S.extensionValue(ext);
        const has = S.hasTyped(value);
        const type = has ? (S.isPrimitiveType(value.type) ? S.getExtensionString(value.v, C.EXT_ORIGINAL_DATATYPE) : S.getExtensionString(value.v, C.EXT_ORIGINAL_DATATYPE, false))
          : S.getExtensionString(ext, C.EXT_ORIGINAL_DATATYPE, false);
        if (has && type) {
          // a primitive type R4 doesn't have (see addR4Extension): the string's id and extensions are the value's
          const v = primitiveFromString(model, type, S.primitiveValue(value.v));
          VC().copyElementToR6(value.v, v, C.EXT_ORIGINAL_DATATYPE);
          M.setProperty(model, key, tgt, M.propertyName(el), { type, v });
        } else if (has) {
          M.setProperty(model, key, tgt, M.propertyName(el), VC().convertTypeToR6(value));
        } else if (type) {
          // a data type R4 doesn't have (see addR4Extension)
          const v = { type, v: {} };
          CrossVersionDatatype40_N.populateDatatype(ext, v.v, type, C.EXT_ORIGINAL_DATATYPE);
          M.setProperty(model, key, tgt, M.propertyName(el), v);
        } else {
          const made = M.addChild(model, key, tgt, name);
          CrossVersionDatatype40_N.populateDatatype(ext, made.obj, made.key);
          M.prune(made);
        }
      }
    }
  }
}

// a holder for a primitive of type, from a string
function primitiveFromString(model, type, s) {
  if (s === null || s === undefined) {
    return {};
  }
  const json = model.primitives[type];
  return { value: json === 'number' ? Number(s) : json === 'boolean' ? s === 'true' : s };
}

/**
 * R6 to R4: every element of src (an R6 element at path) that R4 doesn't have (the R4 element at
 * the same path has no element of that name) goes in a cross-version extension on tgt: 5.0 if R5
 * has the element, otherwise 6.0. handled: the R6-only elements the caller deals with itself. An
 * extension that's already there isn't added again
 */
function newElementsToR4(src, path, tgt, tgtPath, ...handled) {
  if (path === 'Extension') {
    return;
  }
  handled = handled.flat();
  const model = VC().r6;
  const key = r6Key(path);
  const tkey = r4Key(tgtPath || path);
  for (const p of M.children(model, key, src)) {
    const name = p.el.name;
    if (p.values.length === 0 || handled.includes(name) || isBaseElement(name) || isHandled(path, name) || (tkey && r4Child(tkey, name))) {
      continue;
    }
    if (name === 'versionAlgorithm') {
      // all the canonical resources use the same extension for this
      if (!S.getList(tgt, 'extension').some(e => e.url === C.EXT_VERSION_ALGORITHM)) {
        S.addExtension(tgt, S.newExtension(C.EXT_VERSION_ALGORITHM, VC().convertTypeToR4(p.values[0])));
      }
      continue;
    }
    const version = inR5(path, name) ? '5.0' : '6.0';
    const u = url(path, version, name);
    if (!S.getList(tgt, 'extension').some(e => e.url === u)) {
      elementsToExtensions(src, path, tgt, version, name);
    }
  }
}

/**
 * R4 to R6: the reverse of newElementsToR4. Call after the extensions have been copied: the
 * extensions for tgt's own elements (not its descendants) that tgt doesn't already have a value
 * for become elements, and are removed from tgt's extensions
 */
function newElementsToR6(srcExtensions, tgt, path) {
  const model = VC().r6;
  const key = r6Key(path);
  const va = M.childByName(model, key, 'versionAlgorithm');
  if (va) {
    for (const ext of srcExtensions) {
      if (ext.url === C.EXT_VERSION_ALGORITHM && S.extensionHasValue(ext) && M.valuesOf(model, key, tgt, va).length === 0) {
        M.setProperty(model, key, tgt, 'versionAlgorithm[x]', VC().convertTypeToR6(S.extensionValue(ext)));
      }
    }
    S.removeExtensions(tgt, C.EXT_VERSION_ALGORITHM);
  }
  for (const version of ['5.0', '6.0']) {
    const prefix = 'http://hl7.org/fhir/' + version + '/StructureDefinition/extension-' + path + '.';
    const names = [];
    for (const ext of srcExtensions) {
      if (ext.url && ext.url.startsWith(prefix) && !ext.url.substring(prefix.length).includes('.') && !names.includes(ext.url.substring(prefix.length))) {
        names.push(ext.url.substring(prefix.length));
      }
    }
    // and the R4 core extensions that url() uses instead
    if (version === '5.0' && !path.includes('.')) {
      for (const [n, u] of Object.entries(R4_CORE_EXTENSIONS)) {
        if (srcExtensions.some(x => x.url === u) && !names.includes(n)) {
          names.push(n);
        }
      }
    }
    for (const name of names) {
      const el = M.childByName(model, key, name);
      if (!el || isHandled(path, name)) {
        continue;
      }
      // if something else already set the element, the extension is just a copy of it
      if (M.valuesOf(model, key, tgt, el).length === 0) {
        extensionsToElements(srcExtensions, tgt, path, version, name);
      }
      S.removeExtensions(tgt, url(path, version, name));
    }
  }
}

/**
 * R6-only elements (by path) that the resource convertors map to something in R4 themselves (a renamed element, or
 * an extension with another url), so newElementsToR4/R6 leave them alone
 */
const HANDLED = new Map();
function handledElements(path, ...names) {
  HANDLED.set(path, new Set(names));
}
handledElements('ActivityDefinition', 'dosageInstruction');
handledElements('ConceptMap', 'sourceScope', 'targetScope', 'additionalAttribute');
handledElements('ConceptMap.group.unmapped', 'otherMap');
handledElements('DeviceDefinition', 'classification', 'conformsTo', 'deviceVersion', 'contact');
handledElements('DeviceDefinition.property', 'value');
handledElements('DeviceDefinition.conformsTo', 'specification');
handledElements('ExampleScenario.actor', 'key', 'title');
handledElements('ExampleScenario.instance', 'key', 'title', 'structureType');
handledElements('ExampleScenario.instance.version', 'key');
handledElements('ExampleScenario.instance.containedInstance', 'instanceReference', 'versionReference');
handledElements('ExampleScenario.process.step', 'number');
handledElements('ExampleScenario.process.step.operation', 'title');
handledElements('ImplementationGuide.definition.page', 'source');
handledElements('ImplementationGuide.definition.resource', 'isExample', 'profile');
handledElements('ImplementationGuide.manifest.resource', 'isExample', 'profile');
handledElements('Measure', 'term');
handledElements('PlanDefinition.action.relatedAction', 'targetId');
handledElements('Questionnaire.item', 'answerConstraint');
handledElements('TestScript', 'testSystem');

function isHandled(path, name) {
  return HANDLED.has(path) && HANDLED.get(path).has(name);
}

// the elements every resource or element has, which the copy methods look after
function isBaseElement(name) {
  return ['id', 'meta', 'implicitRules', 'language', 'text', 'contained', 'extension', 'modifierExtension'].includes(name);
}

const R5_ELEMENTS = new Map();

// whether R5 has the element path.name (path is a resource or type name, then backbone element names)
function inR5(path, name) {
  const k = path + '.' + name;
  let r = R5_ELEMENTS.get(k);
  if (r === undefined) {
    const key = typeKey(VC().r5, path);
    r = !!key && !!M.childByName(VC().r5, key, name);
    R5_ELEMENTS.set(k, r);
  }
  return r;
}

/**
 * The other direction: R4 elements that R6 doesn't have, carried in R6 as 4.0 cross-version extensions
 * (http://hl7.org/fhir/4.0/StructureDefinition/extension-[path].[element]). R4 to R6: add the extensions for
 * the named elements of src (an R4 element whose path is path) to tgt's extensions
 */
function r4ElementsToExtensions(src, path, tgt, ...names) {
  const model = VC().r4;
  const key = r4Key(path);
  for (const name of names.flat()) {
    const el = key ? r4Child(key, name) : null;
    if (!el) {
      throw new S.FHIRException(`Unknown element ${path}.${name}`);
    }
    const u = url(path, '4.0', name);
    for (const v of M.valuesOf(model, key, src, el)) {
      if (!M.hasContent(v)) {
        // nothing to carry (see addR4Extension)
        continue;
      }
      if (S.isPrimitiveType(v.type) || (!v.type.includes('.') && hasR6Type(v.type))) {
        S.addExtension(tgt, S.newExtension(u, VC().convertTypeToR6(v)));
      } else {
        const ext = CrossVersionDatatype40_N.convertR4ElementToExtension(u, v);
        // a data type R6 doesn't have (e.g. Contributor): the element might be a choice, so the type is recorded
        if (!v.type.includes('.')) {
          S.addExtension(ext, S.newExtension(C.EXT_ORIGINAL_DATATYPE, S.typed('code', v.type)));
        }
        S.addExtension(tgt, ext);
      }
    }
  }
}

/**
 * R6 to R4: set the named elements of tgt (an R4 element whose path is path) from the 4.0 extensions. The caller
 * should also leave these extensions out when it copies the rest (see urls)
 */
function extensionsToR4Elements(extensions, tgt, path, ...names) {
  const model = VC().r4;
  const key = r4Key(path);
  for (const name of names.flat()) {
    const u = url(path, '4.0', name);
    for (const ext of extensions) {
      if (ext.url === u) {
        const el = r4Child(key, name);
        const pname = el ? M.propertyName(el) : name;
        const type = S.getExtensionString(ext, C.EXT_ORIGINAL_DATATYPE, false);
        const value = S.extensionValue(ext);
        if (S.hasTyped(value)) {
          setR4Property(model, key, tgt, pname, VC().convertTypeToR4(value));
        } else if (type) {
          // a data type R6 doesn't have (see r4ElementsToExtensions)
          const copy = {};
          if (ext.id) {
            copy.id = ext.id;
          }
          for (const sub of S.getList(ext, 'extension')) {
            if (sub.url !== C.EXT_ORIGINAL_DATATYPE) {
              S.addExtension(copy, sub);
            }
          }
          const v = {};
          CrossVersionDatatype40_N.populateR4Element(copy, v, type);
          setR4Property(model, key, tgt, pname, { type, v });
        } else {
          const made = M.addChild(model, key, tgt, name);
          CrossVersionDatatype40_N.populateR4Element(ext, made.obj, made.key);
          M.prune(made);
        }
      }
    }
  }
}

// tgt.setProperty on an R4 element: Extension.value is set as the extension's value
function setR4Property(model, key, tgt, name, tv) {
  if (key === 'Extension' && (name === 'value' || name === 'value[x]')) {
    S.setExtensionValue(tgt, tv);
  } else {
    M.setProperty(model, key, tgt, name, tv);
  }
}

/**
 * R4 to R6: copy the named elements, which have the same name and type in R4 and R6
 */
function copySameElementsToR6(src, srcPath, tgt, tgtPath, ...names) {
  const key = r4Key(srcPath);
  const tkey = r6Key(tgtPath);
  for (const name of names.flat()) {
    const el = key ? r4Child(key, name) : null;
    if (!el) {
      throw new S.FHIRException(`Unknown element ${srcPath}.${name}`);
    }
    for (const v of M.valuesOf(VC().r4, key, src, el)) {
      M.setProperty(VC().r6, tkey, tgt, M.propertyName(el), VC().convertTypeToR6(v));
    }
  }
}

/**
 * R6 to R4: the reverse of copySameElementsToR6
 */
function copySameElementsToR4(src, srcPath, tgt, tgtPath, ...names) {
  const key = r6Key(srcPath);
  const tkey = r4Key(tgtPath);
  for (const name of names.flat()) {
    const el = M.childByName(VC().r6, key, name);
    if (!el) {
      throw new S.FHIRException(`Unknown element ${srcPath}.${name}`);
    }
    for (const v of M.valuesOf(VC().r6, key, src, el)) {
      M.setProperty(VC().r4, tkey, tgt, name, VC().convertTypeToR4(v));
    }
  }
}

/**
 * R4 to R6 for a choice element whose types changed: the value, if R6 allows its type, and otherwise a 4.0
 * extension. A 5.0 extension (an R6 type R4 doesn't allow, from choiceToR4) is the R6 value
 * @param {Object} src - the R4 element (at srcPath in the R4 model)
 * @param {string} srcPath
 * @param {Object[]} srcExtensions - its extensions
 * @param {string} path - the path for the extension urls
 * @param {string} name - the choice element's name
 * @param {Object} tgt - the R6 element (at tgtPath in the R6 model)
 * @param {string} tgtPath
 */
function choiceToR6(src, srcPath, srcExtensions, path, name, tgt, tgtPath) {
  const url5 = url(path, '5.0', name);
  S.removeExtensions(tgt, url5);
  const key = r4Key(srcPath);
  const tkey = r6Key(tgtPath);
  const el = key ? r4Child(key, name) : null;
  const values = el ? M.valuesOf(VC().r4, key, src, el) : [];
  if (values.length > 0) {
    const v = values[0];
    if (allows(M.childByName(VC().r6, tkey, name), v.type) && hasR6Type(v.type)) {
      setChoiceR6(tkey, tgt, name, VC().convertTypeToR6(v));
    } else {
      r4ElementsToExtensions(src, path, tgt, name);
    }
  }
  extensionsToElements(srcExtensions, tgt, path, '5.0', name);
}

/**
 * R6 to R4: the reverse of choiceToR6
 */
function choiceToR4(src, srcPath, srcExtensions, path, name, tgt, tgtPath) {
  const url4 = url(path, '4.0', name);
  S.removeExtensions(tgt, url4);
  const key = r6Key(srcPath);
  const el = M.childByName(VC().r6, key, name);
  const values = el ? M.valuesOf(VC().r6, key, src, el) : [];
  if (values.length > 0) {
    const v = values[0];
    const tkey = r4Key(tgtPath);
    const tp = tkey ? r4Child(tkey, name) : null;
    if (tp && allows(tp, v.type) && CrossVersionDatatype40_N.isR4Type(v)) {
      setR4Property(VC().r4, tkey, tgt, name + '[x]', VC().convertTypeToR4(v));
    } else {
      elementsToExtensions(src, path, tgt, '5.0', name);
    }
  }
  extensionsToR4Elements(srcExtensions, tgt, path, name);
}

// set a choice of an R6 element: Extension.value is the extension's value
function setChoiceR6(tkey, tgt, name, tv) {
  if (tkey === 'Extension' && name === 'value') {
    S.setExtensionValue(tgt, tv);
  } else {
    M.setProperty(VC().r6, tkey, tgt, name + '[x]', tv);
  }
}

/**
 * R6 to R4 for a code: tgt is the R4 code (holder) the enumeration convertor made. If it has no
 * R4 code (the R6 code isn't in the R4 value set), the R6 code goes in a 6.0 extension on the R4
 * element. If the R6 element carries a 4.0 extension (an R4 code R6 doesn't have, from
 * toR6Code), that's the R4 code
 */
function toR4Code(src, tgt, path, name) {
  if (!tgt) {
    return null;
  }
  const url4 = url(path, '4.0', name);
  const url6 = url(path, '6.0', name);
  if (S.hasExtension(tgt, url4)) {
    tgt.value = S.getExtensionString(tgt, url4);
    S.removeExtensions(tgt, url4);
  } else if (src && S.hasValue(src) && !S.hasValue(tgt) && !S.hasExtension(tgt, url6)) {
    delete tgt.value;
    S.addExtension(tgt, S.newExtension(url6, S.typed('code', src.value)));
  }
  return tgt;
}

/**
 * R4 to R6: the reverse of toR4Code
 */
function toR6Code(src, tgt, path, name) {
  if (!tgt) {
    return null;
  }
  const url4 = url(path, '4.0', name);
  const url6 = url(path, '6.0', name);
  if (S.hasExtension(tgt, url6)) {
    tgt.value = S.getExtensionString(tgt, url6);
    S.removeExtensions(tgt, url6);
  } else if (src && S.hasValue(src) && !S.hasValue(tgt) && !S.hasExtension(tgt, url4)) {
    delete tgt.value;
    S.addExtension(tgt, S.newExtension(url4, S.typed('code', src.value)));
  }
  return tgt;
}

/**
 * R4 to R6 for a code that R6 maps several R4 codes onto: if the R6 code doesn't make the same R4 code again
 * (regenerated), the R4 code is kept as a 4.0 extension on the R6 code
 */
function keepR4Code(src, tgt, regenerated, u) {
  if (src && S.hasValue(src) && tgt && (!regenerated || String(src.value) !== String(regenerated.value))) {
    S.addExtension(tgt, S.newExtension(u, S.typed('code', src.value)));
  }
}

/**
 * R6 to R4: the code kept by keepR4Code (the extension was copied onto the R4 code with the rest)
 */
function restoreR4Code(tgt, u) {
  if (tgt && S.hasExtension(tgt, u)) {
    tgt.value = S.getExtensionString(tgt, u);
    S.removeExtensions(tgt, u);
  }
}

function allows(el, type) {
  if (!el) {
    return false;
  }
  for (const t of M.typeCodes(el)) {
    if (t === type || t === '*' || (t === 'Quantity' && isQuantity(type)) || (isQuantityProfile(t) && isQuantityProfile(type))) {
      return true;
    }
  }
  return false;
}

// Quantity and its profiles are the same type
function isQuantityProfile(type) {
  return ['Quantity', 'SimpleQuantity', 'MoneyQuantity'].includes(type);
}

// the profiles and specializations of Quantity are allowed wherever Quantity is
function isQuantity(type) {
  return ['SimpleQuantity', 'MoneyQuantity', 'Age', 'Count', 'Distance', 'Duration'].includes(type);
}

// R4 datatypes that R6 doesn't have (they go into complex extensions)
function hasR6Type(type) {
  return !['ProdCharacteristic', 'SubstanceAmount', 'MarketingStatus', 'Population', 'Contributor'].includes(type);
}

// the R4 element for name, allowing for choice elements (name[x])
function r4Child(key, name) {
  return M.childByName(VC().r4, key, name);
}

Object.assign(module.exports, {
  R5_METADATA,
  R4_CORE_EXTENSIONS,
  url,
  urls,
  elementsToExtensions,
  elementsToExtensionsForPath: elementsToExtensions,
  extraValuesToR4,
  valuesToR4,
  extraValuesToR6,
  extensionsToElements,
  extensionsToElementsForPath: extensionsToElements,
  newElementsToR4,
  newElementsToR6,
  inR5,
  r4ElementsToExtensions,
  extensionsToR4Elements,
  copySameElementsToR6,
  copySameElementsToR4,
  choiceToR6,
  choiceToR4,
  toR4Code,
  toR6Code,
  keepR4Code,
  restoreR4Code,
  hasR6Type
});
