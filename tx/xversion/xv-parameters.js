const {VersionUtilities} = require("../../library/fhir/version-utilities");
const { mapShared } = require("./xv-shared");

// Lazy cached reference to break circular dependency with xv-resource without
// invoking require() inside hot per-parameter conversion loops.
let _xvResource = null;
function xvResource() {
  if (!_xvResource) {
    _xvResource = require("./xv-resource");
  }
  return _xvResource;
}

/**
 * Converts input Parameters to R5 format (modifies input object for performance)
 * @param {Object} jsonObj - The input Parameters object
 * @param {string} version - Source FHIR version
 * @returns {Object} The same object, potentially modified to R5 format
 * @private
 */

function parametersToR5(jsonObj, sourceVersion) {
  if (VersionUtilities.isR5Ver(sourceVersion)) {
    return jsonObj; // No conversion needed
  }

  const params = jsonObj.parameter;
  if (!params || params.length === 0) {
    return jsonObj;
  }
  let convertResourceToR5 = null;
  for (let i = 0; i < params.length; i++) {
    const p = params[i];
    if (p && p.resource) {
      const r = p.resource;
      if (r.resourceType === 'Parameters') {
        parametersToR5(r, sourceVersion);
      } else {
        if (!convertResourceToR5) {
          convertResourceToR5 = xvResource().convertResourceToR5;
        }
        p.resource = convertResourceToR5(r, sourceVersion);
      }
    }
  }
  return jsonObj;
}

/** parametersToR5, as a generator (see convertResourceToR5G) @private */
function* parametersToR5G(jsonObj, sourceVersion) {
  if (VersionUtilities.isR5Ver(sourceVersion)) {
    return jsonObj; // No conversion needed
  }

  const params = jsonObj.parameter;
  if (!params || params.length === 0) {
    return jsonObj;
  }
  let convertResourceToR5G = null;
  for (let i = 0; i < params.length; i++) {
    const p = params[i];
    if (p && p.resource) {
      const r = p.resource;
      if (r.resourceType === 'Parameters') {
        const inner = r.parameter;
        if (!inner || inner.length === 0) {
          continue;
        }
        let hasNestedResource = false;
        for (let j = 0; j < inner.length; j++) {
          if (inner[j] && inner[j].resource) {
            hasNestedResource = true;
            break;
          }
        }
        if (!hasNestedResource) {
          continue;
        }
      }
      if (!convertResourceToR5G) {
        convertResourceToR5G = xvResource().convertResourceToR5G;
      }
      p.resource = yield* convertResourceToR5G(r, sourceVersion);
    }
  }
  return jsonObj;
}

/**
 * Converts R5 Parameters to target version format, copy on write (see xv-shared.js): a
 * parameter is copied only where it changes, and the resources in it are converted the same
 * way, so a large answer ($translate, a batch validation) isn't deep-copied on every R4 or R3
 * response
 * @param {Object} r5Obj - The R5 format Parameters object (not changed)
 * @param {string} targetVersion - Target FHIR version
 * @returns {Object} New object in target version format (sharing parts with r5Obj)
 * @private
 */
function parametersFromR5(r5Obj, targetVersion) {
  if (VersionUtilities.isR5Ver(targetVersion)) {
    if (!Array.isArray(r5Obj.parameter)) {
      return r5Obj;
    }
    const { convertResourceFromR5 } = xvResource();
    const parameter = mapShared(r5Obj.parameter, p => {
      let copy = p;
      if (p.resource) {
        const resource = convertResourceFromR5(p.resource, targetVersion);
        if (resource !== p.resource) {
          copy = { ...copy, resource };
        }
      }
      // Strip legacy R4 'equivalence' parts from $translate match entries on R5 responses
      if (p.name === 'match' && Array.isArray(p.part) && p.part.some(pp => pp.name === 'equivalence')) {
        copy = { ...copy, part: p.part.filter(pp => pp.name !== 'equivalence') };
      }
      return copy;
    });
    return parameter === r5Obj.parameter ? r5Obj : { ...r5Obj, parameter };
  }
  let convert;
  if (VersionUtilities.isR4Ver(targetVersion)) {
    convert = parameterR5ToR4;
  } else if (VersionUtilities.isR3Ver(targetVersion)) {
    convert = (p) => parameterR5ToR3(p, true);
  } else {
    throw new Error(`Unsupported target FHIR version: ${targetVersion}`);
  }
  if (!Array.isArray(r5Obj.parameter)) {
    return r5Obj;
  }
  const parameter = mapShared(r5Obj.parameter, convert);
  return parameter === r5Obj.parameter ? r5Obj : { ...r5Obj, parameter };
}

/** A parameter, for R4 (the same object if nothing changes) @private */
function parameterR5ToR4(p) {
  let copy = p;
  if (p.resource) {
    const r = p.resource;
    const resource = r.resourceType === 'Parameters'
      ? parametersFromR5(r, "R4")
      : xvResource().convertResourceFromR5(r, "R4");
    if (resource !== r) {
      copy = { ...copy, resource };
    }
  }
  if (p.name == 'match' && p.part) {
    copy = { ...copy, part: matchPartsFor4(p.part) };
  }
  return copy;
}

/**
 * A parameter (and its parts), for R3: valueCanonical becomes valueUri, at every level, and a
 * top level resource is converted (the same object if nothing changes) @private
 */
function parameterR5ToR3(p, topLevel) {
  let copy = p;
  if (topLevel && p.resource) {
    const resource = xvResource().convertResourceFromR5(p.resource, "R3");
    if (resource !== p.resource) {
      copy = { ...copy, resource };
    }
  }
  if (topLevel && p.name == 'match' && p.part) {
    // R3's $translate match has the same shape as R4's
    copy = { ...copy, part: matchPartsFor4(p.part) };
  }
  if (p.valueCanonical) {
    copy = { ...copy, valueUri: p.valueCanonical };
    delete copy.valueCanonical;
  }
  if (Array.isArray(copy.part)) {
    const part = mapShared(copy.part, pp => parameterR5ToR3(pp, false));
    if (part !== p.part) {
      copy = { ...copy, part };
    }
  }
  return copy;
}

// The parts of a $translate match, for R4: a new array (the parts themselves are not changed)
function matchPartsFor4(parts) {
  const out = [...parts];
  // R4 calls originMap 'source'. originMap is reported in every version; source is added
  // here for R4 only, and is prohibited everywhere else
  if (!out.find(pp => pp.name === 'source')) {
    let om = out.find(pp => pp.name === 'originMap');
    if (om && om.valueCanonical) {
      out.push({name: "source", valueCanonical: om.valueCanonical});
    }
  }
  if (!out.find(pp => pp.name === 'equivalence')) {
    let rel = out.find(pp => pp.name === 'relationship');
    if (rel && rel.valueCode) {
      let pp = {name: "equivalence"};
      switch (rel.valueCode) {
        case 'related-to':
          pp.valueCode = 'relatedto';
          break;
        case 'equivalent':
          pp.valueCode = 'equivalent';
          break;
        case 'source-is-narrower-than-target':
          pp.valueCode = 'wider';
          break;
        case 'source-is-broader-than-target':
          pp.valueCode = 'narrower';
          break;
        case 'not-related-to':
          pp.valueCode = 'unmatched';
          break;
      }
      out.push(pp);
    }
  }
  return out.filter(pp => pp.name !== 'relationship').map(pp => pp.name === 'product' ? productFor4(pp) : pp);
}

/**
 * A match.product, for R4 (and R3): R5's attribute and value[x] are R4's element and concept (a
 * Coding). As the Java convertors do, a value that isn't a Coding is the code; a value with no
 * code at all (a Quantity) has no concept. A new part (the part given is not changed).
 */
function productFor4(product) {
  const part = [];
  for (const pp of product.part || []) {
    if (pp.name === 'attribute') {
      part.push({ name: 'element', valueUri: pp.valueUri ?? pp.valueCanonical ?? pp.valueString });
    } else if (pp.name === 'value') {
      if (pp.valueCoding) {
        part.push({ name: 'concept', valueCoding: pp.valueCoding });
      } else {
        const v = pp.valueCode ?? pp.valueString ?? pp.valueBoolean ?? pp.valueInteger;
        if (v !== undefined) {
          part.push({ name: 'concept', valueCoding: { code: String(v) } });
        }
      }
    } else {
      part.push(pp);
    }
  }
  return { ...product, part };
}

module.exports = { parametersToR5, parametersToR5G, parametersFromR5 };