//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.Period40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/Period40_N
 */

const ConversionContext40_N = require('../../ConversionContext40_N');
const { DateTime40_N } = require('../primitive40_N');
const { copyPrimitive } = require('./Coding40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertPeriodToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'start', DateTime40_N.convertDateTimeToR6);
  copyPrimitive(src, tgt, 'end', DateTime40_N.convertDateTimeToR6);
  return tgt;
}

function convertPeriodToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'start', DateTime40_N.convertDateTimeToR4);
  copyPrimitive(src, tgt, 'end', DateTime40_N.convertDateTimeToR4);
  return tgt;
}

Object.assign(module.exports, { convertPeriodToR6, convertPeriodToR4 });
