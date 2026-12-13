//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A port of org.hl7.fhir.services.xver XVerExtensionManager and XVerExtensionManagerNew (core
 * 4f65eba80a): cross-version extensions (http://hl7.org/fhir/[ver]/StructureDefinition/extension-[path]),
 * from the hl7.fhir.uv.xver-* packages. See README.md for how the Java is carried across.
 *
 * Differences from the Java:
 *  - the packages are not loaded on demand (loading is asynchronous, and snapshot generation is
 *    not): if the xver package for the versions isn't in the context, status() is NotAllowed (where
 *    Java loads it when the context's manager can load packages)
 *  - the xver-paths-[ver].json binaries are only looked at if the worker context has
 *    hasBinaryKey(key) and getBinaryForKey(key) methods (the SnapshotWorkerContext doesn't): without
 *    them, isValidPath is false, so an unknown extension url is Unknown rather than NotAllowed
 *  - only the package based manager (XVerExtensionManagerNew) is ported; createExtensionManager
 *    always makes one (Java's factory makes the old one unless setNewLoader(true); the Java
 *    snapshot generation tests use the new one)
 *  - as the Java, an R6 context uses the r5 packages (hl7.fhir.uv.xver-[target].r5), since there are
 *    no r6 ones yet
 *
 * @module library/fhir/snapshot/xver-extension-manager
 */

const M = require('./model-utils');
const { VersionUtilities } = require('../version-utilities');
const { specUrl } = require('./worker-context');
const { isDecimal } = require('./type-profile-root-merger');

const XVerExtensionStatus = Object.freeze({
  BadVersion: 'BadVersion',
  Unknown: 'Unknown',
  Invalid: 'Invalid',
  NotAllowed: 'NotAllowed',
  Valid: 'Valid'
});

const NAMES_FOR_VERSIONS = {
  '1.0': 'R2',
  '1.4': 'R2B',
  '3.0': 'R3',
  '4.0': 'R4',
  '4.3': 'R4B',
  '5.0': 'R5',
  '6.0': 'R6'
};

/** Java VersionUtilities.getNameForVersion: the release name (R2, R3...), R? if it isn't one */
function getNameForVersion(v) {
  let mm = null;
  try {
    mm = VersionUtilities.getMajMin(VersionUtilities.removeLabels(VersionUtilities.fixForSpecialValue(v)));
  } catch {
    mm = null;
  }
  return (mm && NAMES_FOR_VERSIONS[mm]) || 'R?';
}

/** Java Utilities.pathURL */
function pathURL(...args) {
  let s = '';
  let d = false;
  for (const arg of args) {
    if (arg !== null && arg !== undefined) {
      if (!d) {
        d = !M.noString(arg);
      } else if (!s.endsWith('/') && !arg.startsWith('/') && !arg.startsWith('?') && !arg.startsWith('&')) {
        s += '/';
      }
      s += arg;
    }
  }
  return s;
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

class XVerExtensionManager {
  /**
   * @param {import('./worker-context').SnapshotWorkerContext} context
   */
  constructor(context) {
    this.context = context;
  }

  /** @abstract @returns {string} an XVerExtensionStatus */
  // eslint-disable-next-line no-unused-vars
  status(url) {
    throw new Error('Not implemented');
  }

  /** @abstract @returns {Object} the StructureDefinition */
  // eslint-disable-next-line no-unused-vars
  getDefinition(url) {
    throw new Error('Not implemented');
  }

  isR5(url) {
    const v = url.substring(20, 23);
    return v === '5.0';
  }

  getElementId(url) {
    return url.substring(54);
  }

  getVersion(url) {
    return url.substring(20, 23);
  }

  getReference(url) {
    const version = this.getVersion(url);
    const base = specUrl(version);
    if (base === null) {
      return null;
    } else {
      const path = url.substring(url.indexOf('-') + 1);
      if (!path.includes('.')) {
        return null;
      }
      const type = path.substring(0, path.indexOf('.'));
      if (M.existsInList(type, 'Annotation', 'Attachment', 'Identifier', 'CodeableConcept', 'Coding', 'Quantity', 'Duration', 'Range', 'Period', 'Ratio', 'RatioRange', 'SampledData', 'Signature', 'HumanName', 'Address', 'ContactPoint', 'Timing')) {
        return pathURL(base, 'datatypes-definitions.html#' + path + '|' + getNameForVersion(version) + ' ' + path);
      }
      if (M.existsInList(type, 'Element', 'BackboneElement', 'BackboneType', 'PrimitiveType', 'DataType', 'Base')) {
        return pathURL(base, 'types-definitions.html#' + path + '|' + getNameForVersion(version) + ' ' + path);
      }
      if (M.existsInList(type, 'UsageContext', 'RelatedArtifact', 'DataRequirement', 'ParameterDefinition', 'TriggerDefinition', 'Expression', 'ContactDetail', 'ExtendedContactDetail', 'VirtualServiceDetail', 'Availability', 'MonetaryComponent', 'Contributor')) {
        return pathURL(base, 'metadatatypes-definitions.html#' + path + '|' + getNameForVersion(version) + ' ' + path);
      }
      if (M.existsInList(type, 'Reference', 'CodeableReference')) {
        return pathURL(base, 'references-definitions.html#' + path + '|' + getNameForVersion(version) + ' ' + path);
      }
      if (M.existsInList(type, 'Meta')) {
        return pathURL(base, 'resource-definitions.html#' + path + '|' + getNameForVersion(version) + ' ' + path);
      }
      return pathURL(base, type.toLowerCase() + '-definitions.html#' + path + '|' + getNameForVersion(version) + ' ' + path);
    }
  }

  matchingUrl(url) {
    if (url === null || url === undefined || url.length < 56) {
      return false;
    }
    const pfx = url.substring(0, 20);
    const v = url.substring(20, 23);
    const sfx = url.substring(23, 54);
    return pfx === 'http://hl7.org/fhir/' &&
      this.isVersionPattern(v) && sfx === '/StructureDefinition/extension-';
  }

  isVersionPattern(v) {
    return v.length === 3 && isDigit(v[0]) && v[1] === '.' && isDigit(v[2]);
  }
}

XVerExtensionManager.XVerExtensionStatus = XVerExtensionStatus;
XVerExtensionManager.XVER_EXT_MARKER = 'XVER_EXT_MARKER';
XVerExtensionManager.XVER_VER_MARKER = 'XVER_VER_MARKER';

class XVerExtensionManagerNew extends XVerExtensionManager {
  constructor(context) {
    super(context);
    this.lists = new Map();
  }

  status(url) {
    if (url.length < 54) {
      return XVerExtensionStatus.Invalid;
    }
    const v = url.substring(20, 23);
    if (!isDecimal(v, false)) {
      return XVerExtensionStatus.Invalid;
    }
    const targetVersion = getNameForVersion(v).toLowerCase();
    if (targetVersion.includes('?')) {
      return XVerExtensionStatus.BadVersion;
    }
    let sourceVersion = getNameForVersion(this.context.getFHIRVersion()).toLowerCase();
    if (sourceVersion === 'r6') {
      // there are no hl7.fhir.uv.xver-*.r6 packages yet: use the r5 ones for now (not in the Java)
      sourceVersion = 'r5';
    }
    const pid = 'hl7.fhir.uv.xver-' + targetVersion + '.' + sourceVersion;
    if (!this.context.hasPackage(pid, XVerExtensionManagerNew.XVER_VERSION_RELEASE)) {
      // Java loads the package here if the context's manager can load packages. Loading is
      // asynchronous, and snapshot generation isn't, so the package has to be in the context
      // already: if it isn't, the extension isn't allowed
      return XVerExtensionStatus.NotAllowed;
    }
    const sd = this.context.fetchResource('StructureDefinition', url, null);
    if (!sd) {
      // well, it's not an approved extension, but why? We're going to look in the old
      // version stuff to see whether it's a valid element or not - it'll affect the return value.
      if (this.isValidPath(v, url)) {
        return XVerExtensionStatus.NotAllowed;
      } else {
        return XVerExtensionStatus.Unknown;
      }
    } else {
      return XVerExtensionStatus.Valid;
    }
  }

  /**
   * Only if the worker context can give the xver-paths binaries (hasBinaryKey / getBinaryForKey):
   * the SnapshotWorkerContext can't, and then this is false. As the Java, the paths are only
   * looked at when the list for the version is first loaded.
   */
  isValidPath(v, url) {
    if (typeof this.context.hasBinaryKey !== 'function' || typeof this.context.getBinaryForKey !== 'function') {
      return false;
    }
    if (!this.lists.has(v)) {
      if (this.context.hasBinaryKey('xver-paths-' + v + '.json')) {
        try {
          const bytes = this.context.getBinaryForKey('xver-paths-' + v + '.json');
          this.lists.set(v, JSON.parse(Buffer.isBuffer(bytes) ? bytes.toString('utf8') : String(bytes)));
        } catch (e1) {
          throw new M.FHIRException(e1.message, e1);
        }
        url = url.replaceAll('%5Bx%5D', '[x]');
        const e = url.substring(54);
        const root = this.lists.get(v);
        let path = jsonObject(root, e);
        if (path === null) {
          path = jsonObject(root, e + '[x]');
        }
        if (path !== null) {
          return true;
        }
      }
    }
    return false;
  }

  getDefinition(url) {
    return this.context.fetchResource('StructureDefinition', url, null);
  }
}

XVerExtensionManagerNew.XVER_VERSION_RELEASE = '0.1.0';

/** Java JsonObject.getJsonObject(name): the property if it's an object, else null */
function jsonObject(o, name) {
  const v = o && typeof o === 'object' && Object.hasOwn(o, name) ? o[name] : null;
  return v !== null && typeof v === 'object' && !Array.isArray(v) ? v : null;
}

/** Java XVerExtensionManagerFactory.createExtensionManager: the package based manager (see above) */
function createExtensionManager(context) {
  return new XVerExtensionManagerNew(context);
}

module.exports = {
  XVerExtensionManager,
  XVerExtensionManagerNew,
  XVerExtensionStatus,
  createExtensionManager,
  getNameForVersion
};
