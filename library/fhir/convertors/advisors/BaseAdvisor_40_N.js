//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.advisors.impl.BaseAdvisor_40_N (and BaseAdvisor, BaseAdvisorN): what
 * a caller can change about how R4 <-> R6 conversion goes. Subclass it and override the methods.
 *
 * Extensions are FHIR JSON objects; typed values are { type, v } (see conversion-support).
 *
 * @module library/fhir/convertors/advisors/BaseAdvisor_40_N
 */

class BaseAdvisor_40_N {
  /**
   * @param {boolean} [failFast] - throw on a resource or type the convertors don't handle (default true)
   * @param {boolean} [produceIllegalParameters]
   */
  constructor(failFast = true, produceIllegalParameters = false) {
    this.failFast = failFast;
    this.produceIllegalParametersFlag = produceIllegalParameters;
  }

  failFastOnNullOrUnknownEntry() {
    return this.failFast;
  }

  produceIllegalParameters() {
    return this.produceIllegalParametersFlag;
  }

  /** Whether to leave an extension out (by its url, or the type of its value) */
  ignoreExtension(ext) {
    return (ext.url !== undefined && ext.url !== null && this.ignoreExtensionUrl(ext.url)) || this.ignoreType(ext);
  }

  // eslint-disable-next-line no-unused-vars -- a hook for subclasses
  ignoreExtensionUrl(url) {
    return false;
  }

  // eslint-disable-next-line no-unused-vars -- a hook for subclasses
  ignoreType(ext) {
    return false;
  }

  /** Whether the advisor converts an extension itself (handleExtension) */
  // eslint-disable-next-line no-unused-vars -- a hook for subclasses
  useAdvisorForExtension(ext) {
    return false;
  }

  /**
   * Convert an extension: fill tgt (a new extension) from src
   * @param {Object} src
   * @param {Object} tgt
   * @param {string} toVersion - 'R6' or 'R4'
   */
  // eslint-disable-next-line no-unused-vars -- a hook for subclasses
  handleExtension(src, tgt, toVersion) {
  }
}

module.exports = { BaseAdvisor_40_N };
