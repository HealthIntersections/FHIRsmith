//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.metadata40_N.UsageContext40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/metadata40_N/UsageContext40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const Coding40_N = require('../general40_N/Coding40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertUsageContextToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  if (!S.isEmpty(src.code)) {
    S.setComplex(tgt, 'code', Coding40_N.convertCodingToR6(src.code));
  }
  // the types R4 and R6 allow differ: a value of a type the other version doesn't allow is an extension
  CrossVersionElements40_N.choiceToR6(src, 'UsageContext', S.getList(src, 'extension'), 'UsageContext', 'value', tgt, 'UsageContext');
  return tgt;
}

function convertUsageContextToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  if (!S.isEmpty(src.code)) {
    S.setComplex(tgt, 'code', Coding40_N.convertCodingToR4(src.code));
  }
  CrossVersionElements40_N.choiceToR4(src, 'UsageContext', S.getList(src, 'extension'), 'UsageContext', 'value', tgt, 'UsageContext');
  return tgt;
}

Object.assign(module.exports, { convertUsageContextToR6, convertUsageContextToR4 });
