//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.metadata40_N.RelatedArtifact40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/metadata40_N/RelatedArtifact40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N, MarkDown40_N, Url40_N, Canonical40_N, convertEnum } = require('../primitive40_N');
const { copyPrimitive } = require('../general40_N/Coding40_N');
const Attachment40_N = require('../general40_N/Attachment40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const TYPES = ['documentation', 'justification', 'citation', 'predecessor', 'successor', 'derived-from', 'depends-on', 'composed-of'];

function convertRelatedArtifactToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt, CrossVersionElements40_N.urls('RelatedArtifact', '5.0', ['resourceReference']));
  CrossVersionElements40_N.extensionsToElements(S.getList(src, 'extension'), tgt, 'RelatedArtifact', '5.0', 'resourceReference');
  const type = S.getPrimitive(src, 'type');
  if (S.hasPrimitive(type)) {
    S.setPrimitive(tgt, 'type', CrossVersionElements40_N.toR6Code(type, convertRelatedArtifactTypeToR6(type), 'RelatedArtifact', 'type'));
  }
  copyPrimitive(src, tgt, 'label', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'citation', MarkDown40_N.convertMarkdownToR6);
  copyPrimitive(src, tgt, 'url', Url40_N.convertUrlToR6);
  if (!S.isEmpty(src.document)) {
    S.setComplex(tgt, 'document', Attachment40_N.convertAttachmentToR6(src.document));
  }
  copyPrimitive(src, tgt, 'resource', Canonical40_N.convertCanonicalToR6);
  return tgt;
}

function convertRelatedArtifactToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, 'RelatedArtifact', tgt, '5.0', 'resourceReference');
  const type = S.getPrimitive(src, 'type');
  if (S.hasPrimitive(type)) {
    S.setPrimitive(tgt, 'type', CrossVersionElements40_N.toR4Code(type, convertRelatedArtifactTypeToR4(type), 'RelatedArtifact', 'type'));
  }
  copyPrimitive(src, tgt, 'label', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'citation', MarkDown40_N.convertMarkdownToR4);
  copyPrimitive(src, tgt, 'url', Url40_N.convertUrlToR4);
  if (!S.isEmpty(src.document)) {
    S.setComplex(tgt, 'document', Attachment40_N.convertAttachmentToR4(src.document));
  }
  copyPrimitive(src, tgt, 'resource', Canonical40_N.convertCanonicalToR4);
  return tgt;
}

function convertRelatedArtifactTypeToR6(src) {
  return convertEnum(src, TYPES, true);
}

function convertRelatedArtifactTypeToR4(src) {
  return convertEnum(src, TYPES, false);
}

Object.assign(module.exports, { convertRelatedArtifactToR6, convertRelatedArtifactToR4, convertRelatedArtifactTypeToR6, convertRelatedArtifactTypeToR4 });
