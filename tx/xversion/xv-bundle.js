const {VersionUtilities} = require("../../library/fhir/version-utilities");
const { drain, mapShared } = require("./xv-shared");

let _xvResource = null;
function xvResource() {
  if (!_xvResource) {
    _xvResource = require("./xv-resource");
  }
  return _xvResource;
}

/**
 * Converts input Bundle to R5 format (modifies input object for performance)
 * @param {Object} jsonObj - The input Bundle object
 * @param {string} version - Source FHIR version
 * @returns {Object} The same object, potentially modified to R5 format
 * @private
 */

function bundleToR5(jsonObj, sourceVersion) {
  return drain(bundleToR5G(jsonObj, sourceVersion));
}

/** bundleToR5, as a generator (see convertResourceToR5G) @private */
function* bundleToR5G(jsonObj, sourceVersion) {
  if (VersionUtilities.isR5Ver(sourceVersion)) {
    return jsonObj; // No conversion needed
  }

  const { convertResourceToR5G } = xvResource();
  for (let be of jsonObj.entry || []) {
    yield* convertResourceToR5G(be.resource, sourceVersion);
  }
  return jsonObj;
}

/**
 * Converts R5 Bundle to target version format (clones object first)
 * @param {Object} r5Obj - The R5 format Bundle object
 * @param {string} targetVersion - Target FHIR version
 * @returns {Object} New object in target version format
 * @private
 */
function bundleFromR5(r5Obj, targetVersion) {
  const {convertResourceFromR5} = xvResource();

  if (VersionUtilities.isR5Ver(targetVersion)) {
    if (!Array.isArray(r5Obj.entry)) {
      return r5Obj;
    }
    const entry = mapShared(r5Obj.entry, be => {
      if (!be || !be.resource) {
        return be;
      }
      const resource = convertResourceFromR5(be.resource, targetVersion);
      return resource === be.resource ? be : { ...be, resource };
    });
    return entry === r5Obj.entry ? r5Obj : { ...r5Obj, entry };
  }

  // Clone the object to avoid modifying the original
  const bundle = {
    resourceType: "Bundle"
  }
  bundle.id = r5Obj.id;
  bundle.meta = r5Obj.meta;
  bundle.implicitRules = r5Obj.implicitRules;
  bundle.language = r5Obj.language;
  bundle.identifier = r5Obj.identifier;
  bundle.type = r5Obj.type;
  if (VersionUtilities.isR4Ver(targetVersion)) {
    bundle.timestamp = r5Obj.timestamp;
  }
  bundle.total = r5Obj.total;
  bundle.link = r5Obj.link;
  for (let be5 of r5Obj.entry || []) {
    let be = {};
    if (!bundle.entry) {
      bundle.entry = [];
    }
    bundle.entry.push(be);
    be.link = be5.link;
    be.fullUrl = be5.fullUrl;
    be.search = be5.search;
    be.request = be5.request;
    be.response = be5.response;
    be.resource = convertResourceFromR5(be5.resource, targetVersion);
  }

  return bundle;
}

module.exports = { bundleToR5, bundleToR5G, bundleFromR5 };
