//
// Generated from conv40_N/datatypes40_N/metadata40_N/Expression40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Code40_N = require('../primitive40_N/Code40_N');
const Id40_N = require('../primitive40_N/Id40_N');
const String40_N = require('../primitive40_N/String40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');


function convertExpression$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Expression');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertIdToCode(src.getNameElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$1(src.getLanguageElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString$1(src.getExpressionElement()));
  }
  if (src.hasReference()) {
    tgt.setReferenceElement(Uri40_N.convertUri$1(src.getReferenceElement()));
  }
  return tgt;
}

function convertExpression$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Expression');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_EXPRESSION_LANGUAGE);
  if (src.hasValue()) {
    tgt.setExpression(src.getValue());
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_EXPRESSION_LANGUAGE)) {
    let code = $J.cast($J.Extensions.getExtension(src, VersionConvertorConstants.EXT_EXPRESSION_LANGUAGE).getValue(), 'r4', 'CodeType');
    tgt.setLanguageElement(Code40_N.convertCode$1(code));
  }
  return tgt;
}

function convertExpression$3(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Expression');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$5(src.getNameElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$2(src.getLanguageElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString$2(src.getExpressionElement()));
  }
  if (src.hasReference()) {
    tgt.setReferenceElement(Uri40_N.convertUri$2(src.getReferenceElement()));
  }
  return tgt;
}

function convertExpression(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Expression'))) {
    return convertExpression$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StringType'))) {
    return convertExpression$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Expression'))) {
    return convertExpression$3(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExpression for ' + $J.describeArgs(a));
}
function convertString(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.prim('r4', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasExpression()) {
    tgt.setValue(src.getExpression());
  }
  if (src.hasLanguage()) {
    tgt.addExtension($J.construct('r4', 'Extension', null, VersionConvertorConstants.EXT_EXPRESSION_LANGUAGE, Code40_N.convertCode$2(src.getLanguageElement())));
  }
  return tgt;
}

Object.assign(module.exports, {
  convertExpression,
  convertExpression$1,
  convertExpression$2,
  convertExpression$3,
  convertString
});
