/**
 * Copy-on-write helpers for the conversions from R5 (xv-codesystem.js, xv-valueset.js).
 *
 * The resources being converted are the stored ones (or cached expansions), so a conversion
 * must not change them. It used to deep-copy the whole resource first - for a large code
 * system or expansion, tens of MB of copying and garbage on every R4 or R3 response. Instead
 * a conversion copies only what is on the way to something it changes: an object it changes
 * is copied (shallowly), and so is every object and array above it; everything else is shared
 * with the original. A part where nothing changes comes back as the same object, so an
 * unchanged concept tree costs a walk and no allocation.
 *
 * What a conversion returns shares objects with what it was given, so it must not be changed
 * either: it is for serialising.
 */

// R5 designation.additionalUse has no R4 or R3 element: it goes into the cross-version
// extension, as ValueSet.compose.property and filter.op already do
const CS_ADDITIONAL_USE_EXT = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-CodeSystem.concept.designation.additionalUse';
const VS_ADDITIONAL_USE_EXT = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.include.concept.designation.additionalUse';

/**
 * array.map(fn), but the same array when fn returns every item unchanged
 * @param {Array} array
 * @param {Function} fn - item => the item, or a converted copy
 * @returns {Array}
 */
function mapShared(array, fn) {
  let out = null;
  for (let i = 0; i < array.length; i++) {
    const item = array[i];
    const next = fn(item);
    if (out) {
      out.push(next);
    } else if (next !== item) {
      out = array.slice(0, i);
      out.push(next);
    }
  }
  return out || array;
}

/**
 * A designation without additionalUse (R4, R3): the same designation if it has none, else a
 * copy with each one in the cross-version extension
 * @param {object} designation
 * @param {string} url - the extension for where the designation is
 * @returns {object}
 */
function designationFromR5(designation, url) {
  if (!designation || !Array.isArray(designation.additionalUse)) {
    return designation;
  }
  const copy = { ...designation };
  if (designation.additionalUse.length > 0) {
    copy.extension = [...(designation.extension || []), ...designation.additionalUse.map(c => ({ url, valueCoding: c }))];
  }
  delete copy.additionalUse;
  return copy;
}

/**
 * The designations of a concept (or contains), as designationFromR5
 * @returns {Array|undefined} the same array if none changes
 */
function designationsFromR5(designations, url) {
  return Array.isArray(designations) ? mapShared(designations, d => designationFromR5(d, url)) : designations;
}

// a converted array for each original one and target, for arrays converted again and again
// (the concepts of a stored code system, the contains of a cached expansion): the same
// result each time, so serialising it can come from the XML cache
const converted = new WeakMap();

/**
 * convert(array), remembered for this array and key. Only for arrays that aren't changed
 * once served (see the note at the top).
 * @param {Array} array
 * @param {string} key - the target version, and anything else the result depends on
 * @param {Function} convert - array => the converted array (the same one if unchanged)
 */
function convertOnce(array, key, convert) {
  let byKey = converted.get(array);
  if (!byKey) {
    byKey = new Map();
    converted.set(array, byKey);
  }
  let result = byKey.get(key);
  if (result === undefined || result.length !== array.length) {
    result = convert(array);
    byKey.set(key, result);
  }
  return result;
}

/**
 * Elements that R4 doesn't have, moved into the cross-version extensions the Java convertors
 * use for them, so what goes out as R4 is R4. Each value (each item, for a repeating element)
 * becomes an extension; its id and extensions (the _name of a primitive) go with it.
 * @param {Object} out - a copy of the object being converted (changed: the elements are removed
 *   and the extensions added)
 * @param {Array<Array<string>>} specs - [element name, extension url, value type (e.g. 'String')]
 * @returns {Object} out
 */
function elementsToExtensions(out, specs) {
  const exts = [];
  for (const [name, url, type] of specs) {
    const v = out[name];
    const prim = out['_' + name];
    if (v === undefined && prim === undefined) {
      continue;
    }
    const values = Array.isArray(v) ? v : (Array.isArray(prim) ? prim.map(() => null) : [v]);
    values.forEach((value, i) => {
      const ext = { url };
      if (value !== null && value !== undefined) {
        ext['value' + type] = value;
      }
      const p = Array.isArray(prim) ? prim[i] : prim;
      if (p) {
        ext['_value' + type] = p;
      }
      exts.push(ext);
    });
    delete out[name];
    delete out['_' + name];
  }
  if (exts.length > 0) {
    out.extension = [...(out.extension || []), ...exts];
  }
  return out;
}

/**
 * Renames an element (and its _name), for elements R5 renamed: e.g. sourceScopeUri to sourceUri
 * @param {Object} out - a copy (changed)
 */
function renameElement(out, from, to) {
  if (out[from] !== undefined) {
    out[to] = out[from];
    delete out[from];
  }
  if (out['_' + from] !== undefined) {
    out['_' + to] = out['_' + from];
    delete out['_' + from];
  }
}

const VERSION_ALGORITHM_EXT = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-CanonicalResource.versionAlgorithm';

/**
 * The canonical resource metadata R5 added (versionAlgorithm, copyrightLabel, the review and
 * approval dates, topic, the contributors, relatedArtifact), for elementsToExtensions: R4
 * CodeSystem, ValueSet, ConceptMap, NamingSystem and TerminologyCapabilities have none of them
 * @param {string} type - the resource type, for the extension urls
 */
function canonicalMetadataSpecs(type) {
  const v5 = name => `http://hl7.org/fhir/5.0/StructureDefinition/extension-${type}.${name}`;
  return [
    ['versionAlgorithmString', VERSION_ALGORITHM_EXT, 'String'],
    ['versionAlgorithmCoding', VERSION_ALGORITHM_EXT, 'Coding'],
    ['copyrightLabel', v5('copyrightLabel'), 'String'],
    ['approvalDate', 'http://hl7.org/fhir/StructureDefinition/resource-approvalDate', 'Date'],
    ['lastReviewDate', 'http://hl7.org/fhir/StructureDefinition/resource-lastReviewDate', 'Date'],
    ['effectivePeriod', 'http://hl7.org/fhir/StructureDefinition/resource-effectivePeriod', 'Period'],
    ['topic', v5('topic'), 'CodeableConcept'],
    ['author', v5('author'), 'ContactDetail'],
    ['editor', v5('editor'), 'ContactDetail'],
    ['reviewer', v5('reviewer'), 'ContactDetail'],
    ['endorser', v5('endorser'), 'ContactDetail'],
    ['relatedArtifact', v5('relatedArtifact'), 'RelatedArtifact']
  ];
}

/**
 * Runs a conversion generator (the *ToR5G functions) to its end, without pausing: what the
 * synchronous conversions do. A generator yields (nothing) where a caller may let other work
 * run (convertResourceToR5Async)
 */
function drain(g) {
  let r = g.next();
  while (!r.done) {
    r = g.next();
  }
  return r.value;
}

module.exports = { drain, mapShared, designationFromR5, designationsFromR5, convertOnce, elementsToExtensions, renameElement,
  canonicalMetadataSpecs, CS_ADDITIONAL_USE_EXT, VS_ADDITIONAL_USE_EXT };
