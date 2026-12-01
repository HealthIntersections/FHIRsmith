//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.metadata40_N.Expression40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/metadata40_N/Expression40_N
 */

const S = require('../../../conversion-support');
const C = require('../../../VersionConvertorConstants');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N, Id40_N, Code40_N, Uri40_N } = require('../primitive40_N');
const { copyPrimitive } = require('../general40_N/Coding40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertExpressionToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'description', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'name', Id40_N.convertIdToCodeToR6);
  copyPrimitive(src, tgt, 'language', Code40_N.convertCodeToR6);
  copyPrimitive(src, tgt, 'expression', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'reference', Uri40_N.convertUriToR6);
  return tgt;
}

/** An R4 string (holder) that is an expression in R6 */
function convertExpressionFromStringToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt, C.EXT_EXPRESSION_LANGUAGE);
  if (S.hasValue(src)) {
    tgt.expression = src.value;
  }
  if (S.hasExtension(src, C.EXT_EXPRESSION_LANGUAGE)) {
    const v = S.extensionValue(S.getExtensionByUrl(src, C.EXT_EXPRESSION_LANGUAGE));
    S.setPrimitive(tgt, 'language', Code40_N.convertCodeToR6(v ? v.v : null));
  }
  return tgt;
}

function convertExpressionToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'description', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'name', Id40_N.convertIdToR4);
  copyPrimitive(src, tgt, 'language', Code40_N.convertCodeToR4);
  copyPrimitive(src, tgt, 'expression', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'reference', Uri40_N.convertUriToR4);
  return tgt;
}

/** An R6 Expression that is a string in R4 (the holder made) */
function convertStringToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  if (S.hasValue(S.getPrimitive(src, 'expression'))) {
    tgt.value = src.expression;
  }
  const language = S.getPrimitive(src, 'language');
  if (S.hasPrimitive(language)) {
    S.addExtension(tgt, S.newExtension(C.EXT_EXPRESSION_LANGUAGE, { type: 'code', v: Code40_N.convertCodeToR4(language) }));
  }
  return tgt;
}

Object.assign(module.exports, { convertExpressionToR6, convertExpressionFromStringToR6, convertExpressionToR4, convertStringToR4 });
