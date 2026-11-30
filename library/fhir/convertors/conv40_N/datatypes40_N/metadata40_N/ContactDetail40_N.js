//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.metadata40_N.ContactDetail40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/metadata40_N/ContactDetail40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N } = require('../primitive40_N');
const { copyPrimitive } = require('../general40_N/Coding40_N');
const ContactPoint40_N = require('../general40_N/ContactPoint40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertContactDetailToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'name', String40_N.convertStringToR6);
  for (const t of S.getList(src, 'telecom')) {
    S.addComplex(tgt, 'telecom', ContactPoint40_N.convertContactPointToR6(t));
  }
  return tgt;
}

function convertContactDetailToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'name', String40_N.convertStringToR4);
  for (const t of S.getList(src, 'telecom')) {
    S.addComplex(tgt, 'telecom', ContactPoint40_N.convertContactPointToR4(t));
  }
  return tgt;
}

Object.assign(module.exports, { convertContactDetailToR6, convertContactDetailToR4 });
