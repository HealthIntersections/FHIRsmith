//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.VersionConvertor_40_N: converts resources and datatypes
 * between R4 (4.0.1) and R6, as FHIR JSON. A port of the Java convertors (and their tests): the
 * output is what Java's is.
 *
 * The output is always new objects: nothing in it is shared with the input, and the input isn't
 * changed. Decimals keep their precision (as library/fhir/fhir-json.js notes it).
 *
 * The Java functions are overloaded for the two directions; here, ToR6 and ToR4 say which way.
 *
 * @module library/fhir/convertors/conv40_N/VersionConvertor_40_N
 */

const ConversionContext40_N = require('./ConversionContext40_N');
const { BaseAdvisor_40_N } = require('../advisors/BaseAdvisor_40_N');
const { Element40_N } = require('./datatypes40_N/Element40_N');
const BackboneElement40_N = require('./datatypes40_N/BackboneElement40_N');
const { Resource40_N } = require('./resources40_N/Resource40_N');
const { Type40_N } = require('./datatypes40_N/Type40_N');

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
    this.elementConvertor = new Element40_N(advisor);
    this.resourceConvertor = new Resource40_N(advisor);
    this.typeConvertor = new Type40_N(advisor);
  }

  advisor() {
    return this.advisorObject;
  }

  within(f) {
    ConversionContext40_N.init(this);
    try {
      return f();
    } finally {
      ConversionContext40_N.close();
    }
  }

  /** An R4 resource (JSON) as R6 */
  convertResourceToR6(src) {
    return this.within(() => this.resourceConvertor.convertResourceToR6(src));
  }

  /** An R6 resource (JSON) as R4 */
  convertResourceToR4(src) {
    return this.within(() => this.resourceConvertor.convertResourceToR4(src));
  }

  /** An R4 value ({ type, v }) as R6 */
  convertTypeToR6(src) {
    return this.within(() => this.typeConvertor.convertTypeToR6(src));
  }

  /** An R6 value ({ type, v }) as R4 */
  convertTypeToR4(src) {
    return this.within(() => this.typeConvertor.convertTypeToR4(src));
  }

  copyResourceToR6(src, tgt) {
    this.resourceConvertor.copyResourceToR6(src, tgt);
  }

  copyResourceToR4(src, tgt) {
    this.resourceConvertor.copyResourceToR4(src, tgt);
  }

  copyDomainResourceToR6(src, tgt, ...extensionUrlsToIgnore) {
    this.resourceConvertor.copyDomainResourceToR6(src, tgt, extensionUrlsToIgnore.flat());
  }

  copyDomainResourceToR4(src, tgt, ...extensionUrlsToIgnore) {
    this.resourceConvertor.copyDomainResourceToR4(src, tgt, extensionUrlsToIgnore.flat());
  }

  copyElementToR6(src, tgt, ...extensionUrlsToIgnore) {
    this.elementConvertor.copyElementToR6(src, tgt, extensionUrlsToIgnore.flat());
  }

  copyElementToR4(src, tgt, ...extensionUrlsToIgnore) {
    this.elementConvertor.copyElementToR4(src, tgt, extensionUrlsToIgnore.flat());
  }

  copyBackboneElementToR6(src, tgt, ...extensionUrlsToIgnore) {
    BackboneElement40_N.copyBackboneElementToR6(src, tgt, extensionUrlsToIgnore.flat());
  }

  copyBackboneElementToR4(src, tgt, ...extensionUrlsToIgnore) {
    BackboneElement40_N.copyBackboneElementToR4(src, tgt, extensionUrlsToIgnore.flat());
  }
}

module.exports = { VersionConvertor_40_N };
