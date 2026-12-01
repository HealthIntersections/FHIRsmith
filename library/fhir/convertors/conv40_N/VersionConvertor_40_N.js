//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Converts resources and datatypes between R4 (4.0.1) and R6, as FHIR JSON: the API over the
 * transpiled Java convertors (org.hl7.fhir.convertors.conv40_N, in ../java - see its README), so
 * the output is what Java's is.
 *
 * The output is always new objects: nothing in it is shared with the input, and the input isn't
 * changed. Decimals keep their precision (as library/fhir/fhir-json.js notes it).
 *
 * @module library/fhir/convertors/conv40_N/VersionConvertor_40_N
 */

const { BaseAdvisor_40_N } = require('../advisors/BaseAdvisor_40_N');
const entry = require('../java/entry40_N');

class VersionConvertor_40_N {
  /**
   * @param {{r4: FhirModel, r5: FhirModel, r6: FhirModel}} models - see conversion-models
   * @param {BaseAdvisor_40_N} [advisor]
   */
  constructor(models, advisor = new BaseAdvisor_40_N()) {
    if (!models || !models.r4 || !models.r5 || !models.r6) {
      throw new Error('The R4, R5 and R6 models are needed (see library/fhir/convertors/conversion-models)');
    }
    this.r4 = models.r4;
    this.r5 = models.r5;
    this.r6 = models.r6;
    this.advisorObject = advisor;
  }

  advisor() {
    return this.advisorObject;
  }

  /** An R4 resource (JSON) as R6 */
  convertResourceToR6(src) {
    return entry.convertResource(this, src, 'r4');
  }

  /** An R6 resource (JSON) as R4 */
  convertResourceToR4(src) {
    return entry.convertResource(this, src, 'r6');
  }

  /** An R4 value ({ type, v } - see conversion-support) as R6 */
  convertTypeToR6(src) {
    return entry.convertType(this, src, 'r4');
  }

  /** An R6 value ({ type, v }) as R4 */
  convertTypeToR4(src) {
    return entry.convertType(this, src, 'r6');
  }

  /**
   * Run f with this convertor as the one converting, for calling the transpiled convertor
   * functions directly (the tests do): f gets the runtime (../java/runtime)
   * @param {function(Object): *} f
   */
  within(f) {
    return entry.within(this, f);
  }
}

module.exports = { VersionConvertor_40_N };
