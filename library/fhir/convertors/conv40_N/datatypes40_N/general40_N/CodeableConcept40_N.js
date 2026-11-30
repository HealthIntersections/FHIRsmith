//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.CodeableConcept40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/CodeableConcept40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N } = require('../primitive40_N');
const Coding40_N = require('./Coding40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertCodeableConceptToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  for (const t of S.getList(src, 'coding')) {
    S.addComplex(tgt, 'coding', Coding40_N.convertCodingToR6(t));
  }
  Coding40_N.copyPrimitive(src, tgt, 'text', String40_N.convertStringToR6);
  return tgt;
}

function convertCodeableConceptToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  for (const t of S.getList(src, 'coding')) {
    S.addComplex(tgt, 'coding', Coding40_N.convertCodingToR4(t));
  }
  Coding40_N.copyPrimitive(src, tgt, 'text', String40_N.convertStringToR4);
  return tgt;
}

Object.assign(module.exports, { convertCodeableConceptToR6, convertCodeableConceptToR4 });
