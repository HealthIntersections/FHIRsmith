//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.SimpleQuantity40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/SimpleQuantity40_N
 */

const Quantity40_N = require('./Quantity40_N');

function convertSimpleQuantityToR6(src) {
  return Quantity40_N.convertQuantityToR6(src);
}

function convertSimpleQuantityToR4(src) {
  return Quantity40_N.convertQuantityToR4(src);
}

Object.assign(module.exports, { convertSimpleQuantityToR6, convertSimpleQuantityToR4 });
