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

/**
 * For R6 CodeableConcepts that are strings in R4: the text (with the text's id and extensions, which
 * convertStringToCodeableConceptToR6 puts back), or the first code if there's no text. If the concept
 * has more than that (codings, its own id or extensions), the whole concept goes on the string in the
 * extension url, where convertStringToCodeableConceptToR6 picks it up again
 */
function convertCodeableConceptToStringToR4(src, url) {
  if (!src) {
    return null;
  }
  const text = S.getPrimitive(src, 'text');
  const codings = S.getList(src, 'coding');
  const tgt = S.hasPrimitive(text) ? String40_N.convertStringToR4(text) : (codings.length > 0 && codings[0].code !== undefined ? { value: codings[0].code } : {});
  if (codings.length > 0 || src.id || S.getList(src, 'extension').length > 0) {
    S.addExtension(tgt, S.newExtension(url, { type: 'CodeableConcept', v: convertCodeableConceptToR4(src) }));
  }
  return tgt;
}

/** The reverse of convertCodeableConceptToStringToR4 (src: a holder) */
function convertStringToCodeableConceptToR6(src, url) {
  if (!src) {
    return null;
  }
  if (S.hasExtension(src, url)) {
    const v = S.extensionValue(S.getExtensionByUrl(src, url));
    if (v && v.type === 'CodeableConcept') {
      return convertCodeableConceptToR6(v.v);
    }
  }
  const tgt = {};
  S.setPrimitive(tgt, 'text', String40_N.convertStringToR6(src));
  return tgt;
}

Object.assign(module.exports, { convertCodeableConceptToR6, convertCodeableConceptToR4, convertCodeableConceptToStringToR4, convertStringToCodeableConceptToR6 });
