//
// Generated from conv40_N/datatypes40_N/primitive40_N/String40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertString$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'string', src.getValueAsString()) : $J.prim('r6', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertString$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'string', src.getValueAsString()) : $J.prim('r4', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertString(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StringType'))) {
    return convertString$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StringType'))) {
    return convertString$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertString for ' + $J.describeArgs(a));
}
function convertStringToMarkdown(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'markdown', src.getValueAsString()) : $J.prim('r6', 'markdown');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertMarkdownToString(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'string', src.getValue()) : $J.prim('r4', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertStringToUri(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'uri', src.getValueAsString()) : $J.prim('r6', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertStringFromUri(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'string', src.getValue()) : $J.prim('r4', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

Object.assign(module.exports, {
  convertString,
  convertString$1,
  convertString$2,
  convertStringToMarkdown,
  convertMarkdownToString,
  convertStringToUri,
  convertStringFromUri
});
