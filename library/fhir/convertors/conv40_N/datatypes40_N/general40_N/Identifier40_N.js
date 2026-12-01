//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.Identifier40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/Identifier40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { Uri40_N, String40_N, convertEnum } = require('../primitive40_N');
const { copyPrimitive } = require('./Coding40_N');
const CodeableConcept40_N = require('./CodeableConcept40_N');
const Period40_N = require('./Period40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Reference40_N = require('../special40_N/Reference40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const USES = ['usual', 'official', 'temp', 'secondary', 'old'];

function convertIdentifierToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  const use = S.getPrimitive(src, 'use');
  if (S.hasPrimitive(use)) {
    S.setPrimitive(tgt, 'use', CrossVersionElements40_N.toR6Code(use, convertIdentifierUseToR6(use), 'Identifier', 'use'));
  }
  if (!S.isEmpty(src.type)) {
    S.setComplex(tgt, 'type', CodeableConcept40_N.convertCodeableConceptToR6(src.type));
  }
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR6);
  copyPrimitive(src, tgt, 'value', String40_N.convertStringToR6);
  if (!S.isEmpty(src.period)) {
    S.setComplex(tgt, 'period', Period40_N.convertPeriodToR6(src.period));
  }
  if (!S.isEmpty(src.assigner)) {
    S.setComplex(tgt, 'assigner', Reference40_N.convertReferenceToR6(src.assigner));
  }
  return tgt;
}

function convertIdentifierToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  const use = S.getPrimitive(src, 'use');
  if (S.hasPrimitive(use)) {
    S.setPrimitive(tgt, 'use', CrossVersionElements40_N.toR4Code(use, convertIdentifierUseToR4(use), 'Identifier', 'use'));
  }
  if (!S.isEmpty(src.type)) {
    S.setComplex(tgt, 'type', CodeableConcept40_N.convertCodeableConceptToR4(src.type));
  }
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR4);
  copyPrimitive(src, tgt, 'value', String40_N.convertStringToR4);
  if (!S.isEmpty(src.period)) {
    S.setComplex(tgt, 'period', Period40_N.convertPeriodToR4(src.period));
  }
  if (!S.isEmpty(src.assigner)) {
    S.setComplex(tgt, 'assigner', Reference40_N.convertReferenceToR4(src.assigner));
  }
  return tgt;
}

function convertIdentifierUseToR6(src) {
  return convertEnum(src, USES, true);
}

function convertIdentifierUseToR4(src) {
  return convertEnum(src, USES, false);
}

Object.assign(module.exports, { convertIdentifierToR6, convertIdentifierToR4, convertIdentifierUseToR6, convertIdentifierUseToR4 });
