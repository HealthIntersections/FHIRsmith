//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.Quantity40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/Quantity40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { Decimal40_N, String40_N, Uri40_N, Code40_N, convertEnum } = require('../primitive40_N');
const { copyPrimitive } = require('./Coding40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const COMPARATORS = ['<', '<=', '>=', '>'];

// type: the Quantity's fhirType() (Quantity, Age, Duration...): the path the cross-version extensions use
function convertQuantityToR6(src, type = 'Quantity') {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'value', Decimal40_N.convertDecimalToR6);
  const comparator = S.getPrimitive(src, 'comparator');
  if (S.hasPrimitive(comparator)) {
    S.setPrimitive(tgt, 'comparator', CrossVersionElements40_N.toR6Code(comparator, convertQuantityComparatorToR6(comparator), type, 'comparator'));
  }
  copyPrimitive(src, tgt, 'unit', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR6);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR6);
  return tgt;
}

function convertQuantityToR4(src, type = 'Quantity') {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'value', Decimal40_N.convertDecimalToR4);
  const comparator = S.getPrimitive(src, 'comparator');
  if (S.hasPrimitive(comparator)) {
    S.setPrimitive(tgt, 'comparator', CrossVersionElements40_N.toR4Code(comparator, convertQuantityComparatorToR4(comparator), type, 'comparator'));
  }
  copyPrimitive(src, tgt, 'unit', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR4);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR4);
  return tgt;
}

/**
 * Copy a Quantity's content into tgt (for Age, Count, Distance, Duration, and Dosage and
 * ProductShelfLife, which make a Quantity of another type). type: src's fhirType(), the path the
 * cross-version extensions use. The elements are copied, not just their values, so their ids and
 * extensions come too
 */
function copyQuantityToR6(src, tgt, type = 'Quantity') {
  if (!src || !tgt) {
    return;
  }
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'value', Decimal40_N.convertDecimalToR6);
  const comparator = S.getPrimitive(src, 'comparator');
  if (S.hasPrimitive(comparator)) {
    S.setPrimitive(tgt, 'comparator', CrossVersionElements40_N.toR6Code(comparator, convertQuantityComparatorToR6(comparator), type, 'comparator'));
  }
  copyPrimitive(src, tgt, 'unit', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR6);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR6);
}

function copyQuantityToR4(src, tgt, type = 'Quantity') {
  if (!src || !tgt) {
    return;
  }
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'value', Decimal40_N.convertDecimalToR4);
  const comparator = S.getPrimitive(src, 'comparator');
  if (S.hasPrimitive(comparator)) {
    S.setPrimitive(tgt, 'comparator', CrossVersionElements40_N.toR4Code(comparator, convertQuantityComparatorToR4(comparator), type, 'comparator'));
  }
  copyPrimitive(src, tgt, 'unit', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'system', Uri40_N.convertUriToR4);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR4);
}

function convertQuantityComparatorToR6(src) {
  return convertEnum(src, COMPARATORS, true);
}

function convertQuantityComparatorToR4(src) {
  return convertEnum(src, COMPARATORS, false);
}

Object.assign(module.exports, {
  convertQuantityToR6, convertQuantityToR4, copyQuantityToR6, copyQuantityToR4, convertQuantityComparatorToR6, convertQuantityComparatorToR4
});
