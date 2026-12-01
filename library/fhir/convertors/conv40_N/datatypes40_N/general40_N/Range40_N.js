//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.Range40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/Range40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const SimpleQuantity40_N = require('./SimpleQuantity40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertRangeToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  if (!S.isEmpty(src.low)) {
    S.setComplex(tgt, 'low', SimpleQuantity40_N.convertSimpleQuantityToR6(src.low));
  }
  if (!S.isEmpty(src.high)) {
    S.setComplex(tgt, 'high', SimpleQuantity40_N.convertSimpleQuantityToR6(src.high));
  }
  return tgt;
}

function convertRangeToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  if (!S.isEmpty(src.low)) {
    S.setComplex(tgt, 'low', SimpleQuantity40_N.convertSimpleQuantityToR4(src.low));
  }
  if (!S.isEmpty(src.high)) {
    S.setComplex(tgt, 'high', SimpleQuantity40_N.convertSimpleQuantityToR4(src.high));
  }
  return tgt;
}

Object.assign(module.exports, { convertRangeToR6, convertRangeToR4 });
