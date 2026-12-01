//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.general40_N.Attachment40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/general40_N/Attachment40_N
 */

const ConversionContext40_N = require('../../ConversionContext40_N');
const { Code40_N, Base64Binary40_N, Url40_N, UnsignedInt40_N, String40_N, DateTime40_N } = require('../primitive40_N');
const { copyPrimitive } = require('./Coding40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const R5_ELEMENTS = ['height', 'width', 'frames', 'duration', 'pages'];

function convertAttachmentToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt, CrossVersionElements40_N.urls('Attachment', '5.0', R5_ELEMENTS, CrossVersionElements40_N.urls('Attachment', '6.0', [])));
  CrossVersionElements40_N.extensionsToElements(src.extension || [], tgt, 'Attachment', '5.0', R5_ELEMENTS);
  copyPrimitive(src, tgt, 'contentType', Code40_N.convertCodeToR6);
  copyPrimitive(src, tgt, 'language', Code40_N.convertCodeToR6);
  copyPrimitive(src, tgt, 'data', Base64Binary40_N.convertBase64BinaryToR6);
  copyPrimitive(src, tgt, 'url', Url40_N.convertUrlToR6);
  copyPrimitive(src, tgt, 'size', UnsignedInt40_N.convertUnsignedIntToInteger64ToR6);
  copyPrimitive(src, tgt, 'hash', Base64Binary40_N.convertBase64BinaryToR6);
  copyPrimitive(src, tgt, 'title', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'creation', DateTime40_N.convertDateTimeToR6);
  return tgt;
}

function convertAttachmentToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, 'Attachment', tgt, '5.0', R5_ELEMENTS);
  copyPrimitive(src, tgt, 'contentType', Code40_N.convertCodeToR4);
  copyPrimitive(src, tgt, 'language', Code40_N.convertCodeToR4);
  copyPrimitive(src, tgt, 'data', Base64Binary40_N.convertBase64BinaryToR4);
  copyPrimitive(src, tgt, 'url', Url40_N.convertUrlToR4);
  copyPrimitive(src, tgt, 'size', UnsignedInt40_N.convertInteger64ToUnsignedIntToR4);
  copyPrimitive(src, tgt, 'hash', Base64Binary40_N.convertBase64BinaryToR4);
  copyPrimitive(src, tgt, 'title', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'creation', DateTime40_N.convertDateTimeToR4);
  return tgt;
}

Object.assign(module.exports, { convertAttachmentToR6, convertAttachmentToR4 });
