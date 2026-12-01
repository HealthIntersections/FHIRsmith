//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.metadata40_N.ParameterDefinition40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/metadata40_N/ParameterDefinition40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { Code40_N, Integer40_N, String40_N, Canonical40_N, convertEnum } = require('../primitive40_N');
const { copyPrimitive } = require('../general40_N/Coding40_N');
const Utilities40_N = require('../Utilities40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const USES = ['in', 'out'];

function convertParameterDefinitionToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'name', Code40_N.convertCodeToR6);
  const use = S.getPrimitive(src, 'use');
  if (S.hasPrimitive(use)) {
    S.setPrimitive(tgt, 'use', CrossVersionElements40_N.toR6Code(use, convertEnum(use, USES, true), 'ParameterDefinition', 'use'));
  }
  copyPrimitive(src, tgt, 'min', Integer40_N.convertIntegerToR6);
  copyPrimitive(src, tgt, 'max', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'documentation', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'type', Utilities40_N.convertTypeToR6);
  copyPrimitive(src, tgt, 'profile', Canonical40_N.convertCanonicalToR6);
  return tgt;
}

function convertParameterDefinitionToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'name', Code40_N.convertCodeToR4);
  const use = S.getPrimitive(src, 'use');
  if (S.hasPrimitive(use)) {
    S.setPrimitive(tgt, 'use', CrossVersionElements40_N.toR4Code(use, convertEnum(use, USES, false), 'ParameterDefinition', 'use'));
  }
  copyPrimitive(src, tgt, 'min', Integer40_N.convertIntegerToR4);
  copyPrimitive(src, tgt, 'max', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'documentation', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'type', Utilities40_N.convertTypeToR4);
  copyPrimitive(src, tgt, 'profile', Canonical40_N.convertCanonicalToR4);
  return tgt;
}

Object.assign(module.exports, { convertParameterDefinitionToR6, convertParameterDefinitionToR4 });
