//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.special40_N.Reference40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/special40_N/Reference40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N, Uri40_N } = require('../primitive40_N');
const { copyPrimitive } = require('../general40_N/Coding40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();
const Identifier40_N = () => require('../general40_N/Identifier40_N');

function convertReferenceToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'reference', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'type', Uri40_N.convertUriToR6);
  if (!S.isEmpty(src.identifier)) {
    S.setComplex(tgt, 'identifier', Identifier40_N().convertIdentifierToR6(src.identifier));
  }
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR6);
  return tgt;
}

function convertReferenceToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'reference', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'type', Uri40_N.convertUriToR4);
  if (!S.isEmpty(src.identifier)) {
    S.setComplex(tgt, 'identifier', Identifier40_N().convertIdentifierToR4(src.identifier));
  }
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR4);
  return tgt;
}

Object.assign(module.exports, { convertReferenceToR6, convertReferenceToR4 });
