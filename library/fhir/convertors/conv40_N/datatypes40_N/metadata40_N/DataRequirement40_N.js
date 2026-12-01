//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.metadata40_N.DataRequirement40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/metadata40_N/DataRequirement40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { Canonical40_N, String40_N, PositiveInt40_N, convertEnum } = require('../primitive40_N');
const Coding40_N = require('../general40_N/Coding40_N');
const Utilities40_N = require('../Utilities40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();
const { copyPrimitive } = Coding40_N;

const DIRECTIONS = ['ascending', 'descending'];

function convertDataRequirementToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt, CrossVersionElements40_N.urls('DataRequirement', '5.0', ['valueFilter'], CrossVersionElements40_N.urls('DataRequirement', '6.0', [])));
  const srcExtensions = S.getList(src, 'extension');
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, 'DataRequirement', '5.0', 'valueFilter');
  copyPrimitive(src, tgt, 'type', Utilities40_N.convertTypeToR6);
  for (const t of S.getPrimitives(src, 'profile')) {
    S.addPrimitive(tgt, 'profile', Canonical40_N.convertCanonicalToR6(t));
  }
  // the types R4 and R6 allow differ: a value of a type the other version doesn't allow is an extension
  CrossVersionElements40_N.choiceToR6(src, 'DataRequirement', srcExtensions, 'DataRequirement', 'subject', tgt, 'DataRequirement');
  for (const t of S.getPrimitives(src, 'mustSupport')) {
    S.addPrimitive(tgt, 'mustSupport', String40_N.convertStringToR6(t));
  }
  for (const t of S.getList(src, 'codeFilter')) {
    S.addComplex(tgt, 'codeFilter', convertDataRequirementCodeFilterComponentToR6(t));
  }
  for (const t of S.getList(src, 'dateFilter')) {
    S.addComplex(tgt, 'dateFilter', convertDataRequirementDateFilterComponentToR6(t));
  }
  copyPrimitive(src, tgt, 'limit', PositiveInt40_N.convertPositiveIntToR6);
  for (const t of S.getList(src, 'sort')) {
    S.addComplex(tgt, 'sort', convertDataRequirementSortComponentToR6(t));
  }
  return tgt;
}

function convertDataRequirementToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, 'DataRequirement', tgt, '5.0', 'valueFilter');
  copyPrimitive(src, tgt, 'type', Utilities40_N.convertTypeToR4);
  for (const t of S.getPrimitives(src, 'profile')) {
    S.addPrimitive(tgt, 'profile', Canonical40_N.convertCanonicalToR4(t));
  }
  CrossVersionElements40_N.choiceToR4(src, 'DataRequirement', S.getList(src, 'extension'), 'DataRequirement', 'subject', tgt, 'DataRequirement');
  for (const t of S.getPrimitives(src, 'mustSupport')) {
    S.addPrimitive(tgt, 'mustSupport', String40_N.convertStringToR4(t));
  }
  for (const t of S.getList(src, 'codeFilter')) {
    S.addComplex(tgt, 'codeFilter', convertDataRequirementCodeFilterComponentToR4(t));
  }
  for (const t of S.getList(src, 'dateFilter')) {
    S.addComplex(tgt, 'dateFilter', convertDataRequirementDateFilterComponentToR4(t));
  }
  copyPrimitive(src, tgt, 'limit', PositiveInt40_N.convertPositiveIntToR4);
  for (const t of S.getList(src, 'sort')) {
    S.addComplex(tgt, 'sort', convertDataRequirementSortComponentToR4(t));
  }
  return tgt;
}

function convertDataRequirementCodeFilterComponentToR6(src) {
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'path', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'searchParam', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'valueSet', Canonical40_N.convertCanonicalToR6);
  for (const t of S.getList(src, 'code')) {
    S.addComplex(tgt, 'code', Coding40_N.convertCodingToR6(t));
  }
  return tgt;
}

function convertDataRequirementCodeFilterComponentToR4(src) {
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'path', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'searchParam', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'valueSet', Canonical40_N.convertCanonicalToR4);
  for (const t of S.getList(src, 'code')) {
    S.addComplex(tgt, 'code', Coding40_N.convertCodingToR4(t));
  }
  return tgt;
}

function convertDataRequirementDateFilterComponentToR6(src) {
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'path', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'searchParam', String40_N.convertStringToR6);
  // the types R4 and R6 allow differ: a value of a type the other version doesn't allow is an extension
  CrossVersionElements40_N.choiceToR6(src, 'DataRequirement.dateFilter', S.getList(src, 'extension'), 'DataRequirement.dateFilter', 'value', tgt, 'DataRequirement.dateFilter');
  return tgt;
}

function convertDataRequirementDateFilterComponentToR4(src) {
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'path', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'searchParam', String40_N.convertStringToR4);
  CrossVersionElements40_N.choiceToR4(src, 'DataRequirement.dateFilter', S.getList(src, 'extension'), 'DataRequirement.dateFilter', 'value', tgt, 'DataRequirement.dateFilter');
  return tgt;
}

function convertDataRequirementSortComponentToR6(src) {
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'path', String40_N.convertStringToR6);
  const direction = S.getPrimitive(src, 'direction');
  if (S.hasPrimitive(direction)) {
    S.setPrimitive(tgt, 'direction', CrossVersionElements40_N.toR6Code(direction, convertEnum(direction, DIRECTIONS, true), 'DataRequirement.sort', 'direction'));
  }
  return tgt;
}

function convertDataRequirementSortComponentToR4(src) {
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'path', String40_N.convertStringToR4);
  const direction = S.getPrimitive(src, 'direction');
  if (S.hasPrimitive(direction)) {
    S.setPrimitive(tgt, 'direction', CrossVersionElements40_N.toR4Code(direction, convertEnum(direction, DIRECTIONS, false), 'DataRequirement.sort', 'direction'));
  }
  return tgt;
}

Object.assign(module.exports, { convertDataRequirementToR6, convertDataRequirementToR4 });
