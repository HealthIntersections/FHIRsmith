//
// Generated from conv40_N/resources40_N/Binary40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Base64Binary40_N = require('../datatypes40_N/primitive40_N/Base64Binary40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');


function convertBinary$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Binary');
  $J.context('40_N').getVersionConvertor_40_N().copyResource(src, tgt);
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$1(src.getContentTypeElement()));
  }
  if (src.hasSecurityContext()) {
    tgt.setSecurityContext(Reference40_N.convertReference$1(src.getSecurityContext()));
  }
  if (src.hasData()) {
    tgt.setDataElement(Base64Binary40_N.convertBase64Binary$1(src.getDataElement()));
  }
  return tgt;
}

function convertBinary$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Binary');
  $J.context('40_N').getVersionConvertor_40_N().copyResource(src, tgt);
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$2(src.getContentTypeElement()));
  }
  if (src.hasSecurityContext()) {
    tgt.setSecurityContext(Reference40_N.convertReference$2(src.getSecurityContext()));
  }
  if (src.hasData()) {
    tgt.setDataElement(Base64Binary40_N.convertBase64Binary$2(src.getDataElement()));
  }
  return tgt;
}

function convertBinary(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Binary'))) {
    return convertBinary$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Binary'))) {
    return convertBinary$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBinary for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertBinary,
  convertBinary$1,
  convertBinary$2
});
