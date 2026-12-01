//
// Generated from conv40_N/datatypes40_N/primitive40_N/Id40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertId$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'id', src.getValueAsString()) : $J.prim('r6', 'id');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertId$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'id', src.getValueAsString()) : $J.prim('r4', 'id');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertId$3(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'id', src.getValueAsString()) : $J.prim('r4', 'id');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertId$4(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'id', src.getValueAsString()) : $J.prim('r6', 'id');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertId$5(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'id', src.getValueAsString()) : $J.prim('r4', 'id');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertId(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'IdType'))) {
    return convertId$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'IdType'))) {
    return convertId$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StringType'))) {
    return convertId$3(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StringType'))) {
    return convertId$4(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeType'))) {
    return convertId$5(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertId for ' + $J.describeArgs(a));
}
function convertIdToString(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'string', src.getValueAsString()) : $J.prim('r6', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertIdToCode(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'code', src.getValueAsString()) : $J.prim('r6', 'code');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

Object.assign(module.exports, {
  convertId,
  convertId$1,
  convertId$2,
  convertId$3,
  convertId$4,
  convertId$5,
  convertIdToString,
  convertIdToCode
});
