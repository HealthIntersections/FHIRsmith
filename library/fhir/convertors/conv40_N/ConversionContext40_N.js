//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.context.ConversionContext40_N: the version convertor doing the
 * current conversion, for the static convertor functions to reach (its advisor and its models).
 * Conversion is synchronous, so a stack is all it takes (a conversion can start another).
 *
 * @module library/fhir/convertors/conv40_N/ConversionContext40_N
 */

const { FHIRException } = require('../conversion-support');

const stack = [];

module.exports = {
  init(versionConvertor) {
    stack.push(versionConvertor);
  },

  close() {
    stack.pop();
  },

  /** @returns {import('./VersionConvertor_40_N').VersionConvertor_40_N} */
  getVersionConvertor_40_N() {
    if (stack.length === 0) {
      throw new FHIRException('There is no conversion in progress (ConversionContext40_N is not initialised)');
    }
    return stack[stack.length - 1];
  }
};
