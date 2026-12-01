//
// Generated from conv40_N/datatypes40_N/general40_N/Attachment40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Base64Binary40_N = require('../primitive40_N/Base64Binary40_N');
const Code40_N = require('../primitive40_N/Code40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../primitive40_N/DateTime40_N');
const String40_N = require('../primitive40_N/String40_N');
const UnsignedInt40_N = require('../primitive40_N/UnsignedInt40_N');
const Url40_N = require('../primitive40_N/Url40_N');


function convertAttachment$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Attachment');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CrossVersionElements40_N.urls("Attachment", "5.0", ["height", "width", "frames", "duration", "pages"], CrossVersionElements40_N.urls("Attachment", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "height", "width", "frames", "duration", "pages");
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$1(src.getContentTypeElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$1(src.getLanguageElement()));
  }
  if (src.hasData()) {
    tgt.setDataElement(Base64Binary40_N.convertBase64Binary$1(src.getDataElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl$1(src.getUrlElement()));
  }
  if (src.hasSize()) {
    tgt.setSizeElement(UnsignedInt40_N.convertUnsignedIntToInteger64(src.getSizeElement()));
  }
  if (src.hasHash()) {
    tgt.setHashElement(Base64Binary40_N.convertBase64Binary$1(src.getHashElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasCreation()) {
    tgt.setCreationElement(DateTime40_N.convertDateTime$1(src.getCreationElement()));
  }
  return tgt;
}

function convertAttachment$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Attachment');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "height", "width", "frames", "duration", "pages");
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$2(src.getContentTypeElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$2(src.getLanguageElement()));
  }
  if (src.hasData()) {
    tgt.setDataElement(Base64Binary40_N.convertBase64Binary$2(src.getDataElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl$2(src.getUrlElement()));
  }
  if (src.hasSize()) {
    tgt.setSizeElement(UnsignedInt40_N.convertInteger64ToUnsignedInt(src.getSizeElement()));
  }
  if (src.hasHash()) {
    tgt.setHashElement(Base64Binary40_N.convertBase64Binary$2(src.getHashElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasCreation()) {
    tgt.setCreationElement(DateTime40_N.convertDateTime$2(src.getCreationElement()));
  }
  return tgt;
}

function convertAttachment(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Attachment'))) {
    return convertAttachment$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Attachment'))) {
    return convertAttachment$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAttachment for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertAttachment,
  convertAttachment$1,
  convertAttachment$2
});
