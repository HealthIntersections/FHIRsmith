//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.special40_N.Narrative40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/special40_N/Narrative40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { convertEnum } = require('../primitive40_N');
const CrossVersionElements40_N = require('./CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const STATUSES = ['generated', 'extensions', 'additional', 'empty'];

function convertNarrativeToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  const status = S.getPrimitive(src, 'status');
  if (S.hasPrimitive(status)) {
    S.setPrimitive(tgt, 'status', CrossVersionElements40_N.toR6Code(status, convertNarrativeStatusToR6(status), 'Narrative', 'status'));
  }
  // xhtml40_N.convertXhtml: the div as it is (a string)
  if (src.div !== undefined && src.div !== null && src.div !== '') {
    tgt.div = src.div;
  }
  return tgt;
}

function convertNarrativeToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  const status = S.getPrimitive(src, 'status');
  if (S.hasPrimitive(status)) {
    S.setPrimitive(tgt, 'status', CrossVersionElements40_N.toR4Code(status, convertNarrativeStatusToR4(status), 'Narrative', 'status'));
  }
  if (src.div !== undefined && src.div !== null && src.div !== '') {
    tgt.div = src.div;
  }
  return tgt;
}

function convertNarrativeStatusToR6(src) {
  return convertEnum(src, STATUSES, true);
}

function convertNarrativeStatusToR4(src) {
  return convertEnum(src, STATUSES, false);
}

Object.assign(module.exports, { convertNarrativeToR6, convertNarrativeToR4, convertNarrativeStatusToR6, convertNarrativeStatusToR4 });
