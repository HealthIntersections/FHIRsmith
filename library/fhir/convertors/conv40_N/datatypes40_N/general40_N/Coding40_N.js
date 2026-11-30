//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.Coding40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/Coding40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { Uri40_N, String40_N, Code40_N, Boolean40_N } = require('../primitive40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertCodingToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR6);
  copyPrimitive(src, tgt, 'version', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR6);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'userSelected', Boolean40_N.convertBooleanToR6);
  return tgt;
}

function convertCodingToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR4);
  copyPrimitive(src, tgt, 'version', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR4);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'userSelected', Boolean40_N.convertBooleanToR4);
  return tgt;
}

// if (src.hasX()) tgt.setXElement(convert(src.getXElement()))
function copyPrimitive(src, tgt, name, convert, tgtName = name) {
  const h = S.getPrimitive(src, name);
  if (S.hasPrimitive(h)) {
    S.setPrimitive(tgt, tgtName, convert(h));
  }
}

Object.assign(module.exports, { convertCodingToR6, convertCodingToR4, copyPrimitive });
