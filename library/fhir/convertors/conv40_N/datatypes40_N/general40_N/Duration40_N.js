//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.Duration40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/Duration40_N
 */

const Quantity40_N = require('./Quantity40_N');

function convertDurationToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  Quantity40_N.copyQuantityToR6(src, tgt, 'Duration');
  return tgt;
}

function convertDurationToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  Quantity40_N.copyQuantityToR4(src, tgt, 'Duration');
  return tgt;
}

Object.assign(module.exports, { convertDurationToR6, convertDurationToR4 });
