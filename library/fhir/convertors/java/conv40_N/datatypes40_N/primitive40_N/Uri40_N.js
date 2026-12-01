//
// Generated from conv40_N/datatypes40_N/primitive40_N/Uri40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertUri$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'uri', src.getValueAsString()) : $J.prim('r6', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUri$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'uri', src.getValueAsString()) : $J.prim('r4', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUri(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'UriType'))) {
    return convertUri$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UriType'))) {
    return convertUri$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUri for ' + $J.describeArgs(a));
}
function convertUriFromCode(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'uri', src.getValueAsString()) : $J.prim('r6', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUriToCode(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'code', src.getValueAsString()) : $J.prim('r4', 'code');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

Object.assign(module.exports, {
  convertUri,
  convertUri$1,
  convertUri$2,
  convertUriFromCode,
  convertUriToCode
});
