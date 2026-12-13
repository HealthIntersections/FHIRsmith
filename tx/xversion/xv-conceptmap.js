const {VersionUtilities} = require("../../library/fhir/version-utilities");
const { mapShared, convertOnce, elementsToExtensions, renameElement, canonicalMetadataSpecs } = require("./xv-shared");

// R4/R3 have no ConceptMap.group.unmapped.valueSet or .relationship. The Java version
// convertors carry them across as these cross-version extensions, so read them back.
const EXT_UNMAPPED_VALUESET = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.unmapped.valueSet';
const EXT_UNMAPPED_RELATIONSHIP = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.unmapped.relationship';
const EXT_UNMAPPED_COMMENT = 'http://hl7.org/fhir/6.0/StructureDefinition/extension-ConceptMap.group.unmapped.comment';

// R4's way of saying "no map" is a target with no code and equivalence 'unmatched'; it becomes
// element.noMap (see conceptMapToR5). The target's comment becomes element.comment (R6, which
// $translate reads), and its products and dependsOn - which R5 has no place for on a noMap -
// travel on the element as these extensions (the Java convertors' urls), and are put back for R4
const EXT_R4_TARGET_PRODUCT = 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.product';
const EXT_R4_TARGET_DEPENDSON = 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.dependsOn';

// R5 (and R6) elements R4 doesn't have, as the Java convertors carry them
const V5 = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.';
const EXT_ELEMENT_COMMENT = 'http://hl7.org/fhir/6.0/StructureDefinition/extension-ConceptMap.group.element.comment';

/** An R4 dependsOn or product as the complex extension that carries it @private */
function r4OtherElementToExtension(url, d) {
  const ext = { url, extension: [] };
  for (const [name, type] of [['property', 'Uri'], ['system', 'Canonical'], ['value', 'String'], ['display', 'String']]) {
    if (d[name] !== undefined) {
      ext.extension.push({ url: name, ['value' + type]: d[name] });
    }
  }
  return ext;
}

/** The inverse of r4OtherElementToExtension @private */
function r4OtherElementFromExtension(ext, isR3 = false) {
  const d = {};
  for (const e of ext.extension || []) {
    const v = e.valueUri ?? e.valueCanonical ?? e.valueString;
    if (['property', 'system', 'value', 'display'].includes(e.url) && v !== undefined) {
      d[isR3 && e.url === 'value' ? 'code' : e.url] = v;
    }
  }
  return d;
}

/**
 * R4 spells group.unmapped differently: the target map is 'url' rather than 'otherMap',
 * and the 'provided' mode is called 'use-source-code' in R5.
 */
function unmappedToR5(unmapped) {
  if (!unmapped) {
    return;
  }
  if (unmapped.mode === 'provided') {
    unmapped.mode = 'use-source-code';
  }
  if (unmapped.url !== undefined && unmapped.otherMap === undefined) {
    renameElement(unmapped, 'url', 'otherMap');
  }
  for (const ext of unmapped.extension || []) {
    if (ext.url === EXT_UNMAPPED_VALUESET && unmapped.valueSet === undefined) {
      unmapped.valueSet = ext.valueCanonical || ext.valueUri;
    }
    if (ext.url === EXT_UNMAPPED_RELATIONSHIP && unmapped.relationship === undefined) {
      unmapped.relationship = ext.valueCode || ext.valueString;
    }
  }
  if (unmapped.extension) {
    unmapped.extension = unmapped.extension.filter(e => e.url !== EXT_UNMAPPED_VALUESET && e.url !== EXT_UNMAPPED_RELATIONSHIP);
    if (unmapped.extension.length === 0) {
      delete unmapped.extension;
    }
  }
}

/** The inverse of unmappedToR5. */
function unmappedFromR5(unmapped) {
  if (!unmapped || !(unmapped.mode === 'use-source-code' || unmapped.otherMap !== undefined ||
      unmapped.valueSet !== undefined || unmapped.relationship !== undefined || unmapped.comment !== undefined ||
      unmapped._otherMap !== undefined || unmapped._valueSet !== undefined || unmapped._relationship !== undefined || unmapped._comment !== undefined)) {
    return unmapped;
  }
  // a copy: the stored map is not changed (copy on write, see conceptMapFromR5)
  const copy = { ...unmapped };
  if (copy.mode === 'use-source-code') {
    copy.mode = 'provided';
  }
  renameElement(copy, 'otherMap', 'url');
  // valueSet and relationship are R5, comment R6
  elementsToExtensions(copy, [['valueSet', EXT_UNMAPPED_VALUESET, 'Canonical'], ['relationship', EXT_UNMAPPED_RELATIONSHIP, 'Code'],
    ['comment', EXT_UNMAPPED_COMMENT, 'String']]);
  return copy;
}

/**
 * Converts input ConceptMap to R5 format (modifies input object for performance)
 * @param {Object} jsonObj - The input ConceptMap object
 * @param {string} version - Source FHIR version
 * @returns {Object} The same object, potentially modified to R5 format
 * @private
 */

function conceptMapToR5(jsonObj, sourceVersion) {
  if (VersionUtilities.isR5Ver(sourceVersion)) {
    return jsonObj; // No conversion needed
  }

  if (VersionUtilities.isR3Ver(sourceVersion) || VersionUtilities.isR4Ver(sourceVersion)) {
    // Convert identifier from single object to array
    if (jsonObj.identifier && !Array.isArray(jsonObj.identifier)) {
      jsonObj.identifier = [jsonObj.identifier];
    }

    // Convert source/target to sourceScope/targetScope
    if (jsonObj.source !== undefined) {
      // Combine source + sourceVersion if both exist
      if (jsonObj.sourceVersion) {
        jsonObj.sourceScope = `${jsonObj.source}|${jsonObj.sourceVersion}`;
        delete jsonObj.sourceVersion;
      } else {
        jsonObj.sourceScope = jsonObj.source;
      }
      delete jsonObj.source;
    }

    if (jsonObj.target !== undefined) {
      // Combine target + targetVersion if both exist
      if (jsonObj.targetVersion) {
        jsonObj.targetScope = `${jsonObj.target}|${jsonObj.targetVersion}`;
        delete jsonObj.targetVersion;
      } else {
        jsonObj.targetScope = jsonObj.target;
      }
      delete jsonObj.target;
    }

    // Convert equivalence to relationship in group.element.target
    if (jsonObj.group && Array.isArray(jsonObj.group)) {
      jsonObj.group.forEach(group => {
        unmappedToR5(group.unmapped);
        if (group.element && Array.isArray(group.element)) {
          group.element.forEach(element => {
            // R4 has no element.noMap. A target with equivalence = 'unmatched' and no
            // code is R4's way of saying the same thing: there is positively no map
            // for this concept. Lift it to noMap and drop the placeholder target, so
            // everything downstream sees one R5 shape. This mirrors what the Java
            // convertors do (ConceptMap40_50.convertSourceElementComponent), including
            // their reservation of 'unmatched' for noMap - a real 'not-related-to'
            // target converts to 'disjoint' and carries a code, so it is untouched here.
            if (element.target && Array.isArray(element.target)) {
              // STU3 spells target.dependsOn[].value and target.product[].value as 'code'
              if (VersionUtilities.isR3Ver(sourceVersion)) {
                element.target.forEach(t => {
                  for (const list of [t.dependsOn, t.product]) {
                    if (Array.isArray(list)) {
                      list.forEach(d => {
                        if (d && (d.code !== undefined || d._code !== undefined) && d.value === undefined) {
                          renameElement(d, 'code', 'value');
                        }
                      });
                    }
                  }
                });
              }
              const noMapTargets = element.target.filter(t => t.equivalence === 'unmatched' && !t.code);
              if (noMapTargets.length > 0) {
                element.noMap = true;
                const comment = noMapTargets.find(t => t.comment);
                if (comment && !element.comment) {
                  element.comment = comment.comment;
                }
                // R5 has no place for these on a noMap: they travel as extensions (A3: they were lost)
                const carried = noMapTargets.flatMap(t => [
                  ...(t.dependsOn || []).map(d => r4OtherElementToExtension(EXT_R4_TARGET_DEPENDSON, d)),
                  ...(t.product || []).map(d => r4OtherElementToExtension(EXT_R4_TARGET_PRODUCT, d))]);
                if (carried.length > 0) {
                  element.extension = [...(element.extension || []), ...carried];
                }
                element.target = element.target.filter(t => !(t.equivalence === 'unmatched' && !t.code));
                if (element.target.length === 0) {
                  delete element.target;
                }
              }
            }
            if (element.target && Array.isArray(element.target)) {
              element.target.forEach(target => {
                if (target.equivalence && !target.relationship) {
                  // Convert equivalence to relationship and keep both
                  target.relationship = convertEquivalenceToRelationship(target.equivalence);
                  // Keep equivalence for backward compatibility
                }
              });
            }
          });
        }
      });
    }

    return jsonObj;
  }
  throw new Error(`Unsupported FHIR version: ${sourceVersion}`);
}

/**
 * Converts R5 ConceptMap to target version format, copy on write (see xv-shared.js): the top
 * level is copied; in the groups, only what changes is, so a large map whose targets need no
 * change shares them all, and the converted groups are kept for the next time (convertOnce)
 * @param {Object} r5Obj - The R5 format ConceptMap object (not changed)
 * @param {string} targetVersion - Target FHIR version
 * @returns {Object} New object in target version format (sharing parts with r5Obj)
 * @private
 */
function conceptMapFromR5(r5Obj, targetVersion) {
  if (VersionUtilities.isR5Ver(targetVersion)) {
    if (!Array.isArray(r5Obj.group)) {
      return r5Obj;
    }
    const group = convertOnce(r5Obj.group, 'cm-r5', groups => mapShared(groups, groupCleanForR5));
    return group === r5Obj.group ? r5Obj : { ...r5Obj, group };
  }
  // R3 is converted as R4 is
  if (!VersionUtilities.isR4Ver(targetVersion) && !VersionUtilities.isR3Ver(targetVersion)) {
    throw new Error(`Unsupported target FHIR version: ${targetVersion}`);
  }

  const out = { ...r5Obj };
  // Remove R5-specific elements
  delete out.property;
  delete out.additionalAttribute;
  // the rest of the R5 metadata R4 doesn't have go into their cross-version extensions
  elementsToExtensions(out, canonicalMetadataSpecs('ConceptMap'));

  // R4 has one identifier: the others go into the cross-version extension
  if (Array.isArray(r5Obj.identifier)) {
    if (r5Obj.identifier.length === 0) {
      delete out.identifier;
    } else {
      out.identifier = r5Obj.identifier[0];
      if (r5Obj.identifier.length > 1) {
        out.extension = [...(out.extension || []), ...r5Obj.identifier.slice(1).map(id => ({ url: V5 + 'identifier', valueIdentifier: id }))];
      }
    }
  }
  // R5 renamed source[x] and target[x] to sourceScope[x] and targetScope[x]
  renameElement(out, 'sourceScopeUri', 'sourceUri');
  renameElement(out, 'sourceScopeCanonical', 'sourceCanonical');
  renameElement(out, 'targetScopeUri', 'targetUri');
  renameElement(out, 'targetScopeCanonical', 'targetCanonical');

  // Convert sourceScope/targetScope back to source/target + version
  if (r5Obj.sourceScope) {
    const parts = r5Obj.sourceScope.split('|');
    out.source = parts[0];
    if (parts.length > 1) {
      out.sourceVersion = parts[1];
    }
    delete out.sourceScope;
  }
  if (r5Obj.targetScope) {
    const parts = r5Obj.targetScope.split('|');
    out.target = parts[0];
    if (parts.length > 1) {
      out.targetVersion = parts[1];
    }
    delete out.targetScope;
  }

  // Convert relationship back to equivalence in group.element.target
  if (Array.isArray(r5Obj.group)) {
    // an R5 dependsOn/product names its attribute by code: R4's property is the attribute's uri
    const attributes = new Map((r5Obj.additionalAttribute || []).filter(a => a.code && a.uri).map(a => [a.code, a.uri]));
    const isR3 = VersionUtilities.isR3Ver(targetVersion);
    out.group = convertOnce(r5Obj.group, isR3 ? 'cm-r3' : 'cm-r4', groups => mapShared(groups, g => groupFromR5(g, attributes, isR3)));
  }
  return out;
}

/** Strip internal R4 target.equivalence kept alongside relationship, for R5 responses @private */
function groupCleanForR5(group) {
  if (!Array.isArray(group.element)) {
    return group;
  }
  const element = mapShared(group.element, elementCleanForR5);
  return element === group.element ? group : { ...group, element };
}

function elementCleanForR5(element) {
  if (!Array.isArray(element.target)) {
    return element;
  }
  const target = mapShared(element.target, targetCleanForR5);
  return target === element.target ? element : { ...element, target };
}

function targetCleanForR5(target) {
  if (target.equivalence === undefined && target._equivalence === undefined) {
    return target;
  }
  const copy = { ...target };
  delete copy.equivalence;
  delete copy._equivalence;
  return copy;
}

/** A group (the same object if nothing in it changes) @private */
function groupFromR5(group, attributes, isR3 = false) {
  const unmapped = unmappedFromR5(group.unmapped);
  const element = Array.isArray(group.element) ? mapShared(group.element, e => elementFromR5(e, attributes, isR3)) : group.element;
  if (unmapped === group.unmapped && element === group.element) {
    return group;
  }
  const copy = { ...group };
  if (unmapped !== group.unmapped) {
    copy.unmapped = unmapped;
  }
  if (element !== group.element) {
    copy.element = element;
  }
  return copy;
}

/** An element (the same object if none of its targets changes) @private */
function elementFromR5(element, attributes, isR3 = false) {
  if (element.noMap === true) {
    // The inverse of conceptMapToR5: R3/R4 have no element.noMap or element.comment, and say
    // "no map" with a target-less target whose equivalence is 'unmatched'.
    const copy = { ...element };
    delete copy.noMap;
    delete copy._noMap;
    delete copy.comment;
    delete copy._comment;
    const unmatched = { equivalence: 'unmatched' };
    if (element.comment !== undefined) {
      unmatched.comment = element.comment;
    }
    // the R4 target's dependsOn and products, carried on the element
    if (Array.isArray(element.extension)) {
      const dependsOn = element.extension.filter(e => e.url === EXT_R4_TARGET_DEPENDSON).map(e => r4OtherElementFromExtension(e, isR3));
      const product = element.extension.filter(e => e.url === EXT_R4_TARGET_PRODUCT).map(e => r4OtherElementFromExtension(e, isR3));
      if (dependsOn.length > 0) {
        unmatched.dependsOn = dependsOn;
      }
      if (product.length > 0) {
        unmatched.product = product;
      }
      const rest = element.extension.filter(e => e.url !== EXT_R4_TARGET_DEPENDSON && e.url !== EXT_R4_TARGET_PRODUCT);
      if (rest.length > 0) {
        copy.extension = rest;
      } else {
        delete copy.extension;
      }
    }
    elementsToExtensions(copy, [['valueSet', V5 + 'group.element.valueSet', 'Canonical']]);
    const target = Array.isArray(element.target) ? mapShared(element.target, t => targetFromR5(t, attributes, isR3)) : [];
    copy.target = [...target, unmatched];
    return copy;
  }
  const target = Array.isArray(element.target) ? mapShared(element.target, t => targetFromR5(t, attributes, isR3)) : element.target;
  // R5's element.valueSet and R6's element.comment have no R4 element; noMap false says nothing
  const r5Only = element.valueSet !== undefined || element._valueSet !== undefined || element.comment !== undefined ||
    element._comment !== undefined || element.noMap !== undefined || element._noMap !== undefined;
  if (target === element.target && !r5Only) {
    return element;
  }
  const copy = { ...element };
  if (target !== element.target) {
    copy.target = target;
  }
  delete copy.noMap;
  delete copy._noMap;
  elementsToExtensions(copy, [['valueSet', V5 + 'group.element.valueSet', 'Canonical'], ['comment', EXT_ELEMENT_COMMENT, 'String']]);
  return copy;
}

/** A target: relationship becomes equivalence (the same object if it has no relationship) @private */
function targetFromR5(target, attributes, isR3 = false) {
  const dependsOn = Array.isArray(target.dependsOn) ? mapShared(target.dependsOn, d => otherElementFromR5(d, 'dependsOn', attributes, isR3)) : target.dependsOn;
  const product = Array.isArray(target.product) ? mapShared(target.product, d => otherElementFromR5(d, 'product', attributes, isR3)) : target.product;
  if (target.relationship === undefined && target._relationship === undefined && dependsOn === target.dependsOn &&
      product === target.product && target.valueSet === undefined && target._valueSet === undefined && target.property === undefined) {
    return target;
  }
  const copy = { ...target };
  // If we have both equivalence and relationship, prefer equivalence for R4
  if (target.relationship && !target.equivalence) {
    copy.equivalence = convertRelationshipToEquivalence(target.relationship);
  }
  // Remove R5-only relationship field
  delete copy.relationship;
  delete copy._relationship;
  if (dependsOn !== target.dependsOn) {
    copy.dependsOn = dependsOn;
  }
  if (product !== target.product) {
    copy.product = product;
  }
  elementsToExtensions(copy, [['valueSet', V5 + 'group.element.target.valueSet', 'Canonical']]);
  if (Array.isArray(target.property)) {
    copy.extension = [...(copy.extension || []), ...target.property.map(p => {
      const ext = { url: V5 + 'group.element.target.property', extension: [{ url: 'code', valueCode: p.code }] };
      const vn = Object.keys(p).find(k => k.startsWith('value'));
      if (vn) {
        ext.extension.push({ url: 'value', [vn]: p[vn] });
      }
      return ext;
    })];
    delete copy.property;
  }
  return copy;
}

/**
 * An R5 dependsOn or product (attribute, value[x], valueSet) as R4 has it (property, system,
 * value, display); the same object if it's already R4's (the internal form keeps R4's)
 * @param {Object} d
 * @param {string} kind - dependsOn or product
 * @param {Map<string, string>} attributes - additionalAttribute code -> uri
 * @private
 */
function otherElementFromR5(d, kind, attributes, isR3 = false) {
  const r5 = Object.keys(d).some(k => k === 'attribute' || k === '_attribute' || k === 'valueSet' || k === '_valueSet' ||
    (k.replace(/^_/, '').startsWith('value') && k.replace(/^_/, '') !== 'value'));
  const needsR3Code = isR3 && (d.value !== undefined || d._value !== undefined);
  if (!r5 && !needsR3Code) {
    return d;
  }
  const out = { ...d };
  if (r5) {
    if (out.attribute !== undefined) {
      out.property = attributes.get(out.attribute) || out.attribute;
      delete out.attribute;
    }
    renameElement(out, '_attribute', '_property');
    if (out.valueCoding) {
      if (out.valueCoding.system !== undefined) {
        out.system = out.valueCoding.system;
      }
      if (out.valueCoding.code !== undefined) {
        out.value = out.valueCoding.code;
      }
      if (out.valueCoding.display !== undefined) {
        out.display = out.valueCoding.display;
      }
      delete out.valueCoding;
      delete out._valueCoding;
    }
    renameElement(out, 'valueCode', 'value');
    renameElement(out, 'valueString', 'value');
    // any other value type, and valueSet, R4/R3 can't say: the cross-version extensions
    const others = Object.keys(out).filter(k => /^value[A-Z]/.test(k) && k !== 'valueSet').map(k => [k, V5 + `group.element.target.${kind}.value`, k.slice(5)]);
    elementsToExtensions(out, [...others, ['valueSet', V5 + `group.element.target.${kind}.valueSet`, 'Canonical']]);
  }
  if (isR3) {
    renameElement(out, 'value', 'code');
  }
  return out;
}

/**
 * Converts R3/R4 equivalence to R5 relationship
 * @param {string} equivalence - R3/R4 equivalence value
 * @returns {string} R5 relationship value
 * @private
 */
// The two vocabularies name the relationship from opposite ends. R3/R4 equivalence
// describes the TARGET ('wider' = the target is wider than the source); R5 relationship
// describes the SOURCE ('source-is-narrower-than-target'). So wider <-> narrower-than-
// target, and narrower <-> broader-than-target. These tables follow the Java convertors
// (ConceptMap30_50 / ConceptMap40_50), which are the reference.
function convertEquivalenceToRelationship(equivalence) {
  const equivalenceToRelationship = {
    'relatedto': 'related-to',
    'equivalent': 'equivalent',
    'equal': 'equivalent',
    'wider': 'source-is-narrower-than-target',
    'subsumes': 'source-is-narrower-than-target',
    'narrower': 'source-is-broader-than-target',
    'specializes': 'source-is-broader-than-target',
    'inexact': 'related-to',
    // Java gives no relationship for 'unmatched' (a target-less 'unmatched' is lifted to
    // element.noMap before this is reached); R5 requires one, so not-related-to it is
    'unmatched': 'not-related-to',
    'disjoint': 'not-related-to'
  };
  return equivalenceToRelationship[equivalence] || 'related-to';
}

/**
 * Converts R5 relationship back to R3/R4 equivalence
 * @param {string} relationship - R5 relationship value
 * @returns {string} R3/R4 equivalence value
 * @private
 */
function convertRelationshipToEquivalence(relationship) {
  const relationshipToEquivalence = {
    'related-to': 'relatedto',
    'equivalent': 'equivalent',
    'source-is-narrower-than-target': 'wider',
    'source-is-broader-than-target': 'narrower',
    // 'unmatched' is reserved for "no map" (see conceptMapToR5); a real not-related-to
    // target is disjoint, as in the Java convertors
    'not-related-to': 'disjoint'
  };
  return relationshipToEquivalence[relationship] || 'relatedto';
}



module.exports = { conceptMapToR5, conceptMapFromR5 };




