//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.special40_N.Meta40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/special40_N/Meta40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { Id40_N, Instant40_N, Uri40_N, Canonical40_N } = require('../primitive40_N');
const Coding40_N = require('../general40_N/Coding40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function convertMetaToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  Coding40_N.copyPrimitive(src, tgt, 'versionId', Id40_N.convertIdToR6);
  Coding40_N.copyPrimitive(src, tgt, 'lastUpdated', Instant40_N.convertInstantToR6);
  Coding40_N.copyPrimitive(src, tgt, 'source', Uri40_N.convertUriToR6);
  for (const t of S.getPrimitives(src, 'profile')) {
    S.addPrimitive(tgt, 'profile', Canonical40_N.convertCanonicalToR6(t));
  }
  for (const t of S.getList(src, 'security')) {
    S.addComplex(tgt, 'security', Coding40_N.convertCodingToR6(t));
  }
  for (const t of S.getList(src, 'tag')) {
    S.addComplex(tgt, 'tag', Coding40_N.convertCodingToR6(t));
  }
  return tgt;
}

function convertMetaToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  Coding40_N.copyPrimitive(src, tgt, 'versionId', Id40_N.convertIdToR4);
  Coding40_N.copyPrimitive(src, tgt, 'lastUpdated', Instant40_N.convertInstantToR4);
  Coding40_N.copyPrimitive(src, tgt, 'source', Uri40_N.convertUriToR4);
  for (const t of S.getPrimitives(src, 'profile')) {
    S.addPrimitive(tgt, 'profile', Canonical40_N.convertCanonicalToR4(t));
  }
  for (const t of S.getList(src, 'security')) {
    S.addComplex(tgt, 'security', Coding40_N.convertCodingToR4(t));
  }
  for (const t of S.getList(src, 'tag')) {
    S.addComplex(tgt, 'tag', Coding40_N.convertCodingToR4(t));
  }
  return tgt;
}

Object.assign(module.exports, { convertMetaToR6, convertMetaToR4 });
