//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.ContactPoint40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/ContactPoint40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N, PositiveInt40_N, convertEnum } = require('../primitive40_N');
const { copyPrimitive } = require('./Coding40_N');
const Period40_N = require('./Period40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const SYSTEMS = ['phone', 'fax', 'email', 'pager', 'url', 'sms', 'other'];
const USES = ['home', 'work', 'temp', 'old', 'mobile'];

function convertContactPointToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  const system = S.getPrimitive(src, 'system');
  if (S.hasPrimitive(system)) {
    S.setPrimitive(tgt, 'system', CrossVersionElements40_N.toR6Code(system, convertContactPointSystemToR6(system), 'ContactPoint', 'system'));
  }
  copyPrimitive(src, tgt, 'value', String40_N.convertStringToR6);
  const use = S.getPrimitive(src, 'use');
  if (S.hasPrimitive(use)) {
    S.setPrimitive(tgt, 'use', CrossVersionElements40_N.toR6Code(use, convertContactPointUseToR6(use), 'ContactPoint', 'use'));
  }
  copyPrimitive(src, tgt, 'rank', PositiveInt40_N.convertPositiveIntToR6);
  if (!S.isEmpty(src.period)) {
    S.setComplex(tgt, 'period', Period40_N.convertPeriodToR6(src.period));
  }
  return tgt;
}

function convertContactPointToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  const system = S.getPrimitive(src, 'system');
  if (S.hasPrimitive(system)) {
    S.setPrimitive(tgt, 'system', CrossVersionElements40_N.toR4Code(system, convertContactPointSystemToR4(system), 'ContactPoint', 'system'));
  }
  copyPrimitive(src, tgt, 'value', String40_N.convertStringToR4);
  const use = S.getPrimitive(src, 'use');
  if (S.hasPrimitive(use)) {
    S.setPrimitive(tgt, 'use', CrossVersionElements40_N.toR4Code(use, convertContactPointUseToR4(use), 'ContactPoint', 'use'));
  }
  copyPrimitive(src, tgt, 'rank', PositiveInt40_N.convertPositiveIntToR4);
  if (!S.isEmpty(src.period)) {
    S.setComplex(tgt, 'period', Period40_N.convertPeriodToR4(src.period));
  }
  return tgt;
}

function convertContactPointSystemToR6(src) {
  return convertEnum(src, SYSTEMS, true);
}

function convertContactPointSystemToR4(src) {
  return convertEnum(src, SYSTEMS, false);
}

function convertContactPointUseToR6(src) {
  return convertEnum(src, USES, true);
}

function convertContactPointUseToR4(src) {
  return convertEnum(src, USES, false);
}

Object.assign(module.exports, {
  convertContactPointToR6, convertContactPointToR4, convertContactPointSystemToR6, convertContactPointSystemToR4, convertContactPointUseToR6, convertContactPointUseToR4
});
