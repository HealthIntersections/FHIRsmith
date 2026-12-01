//
// Generated from conv40_N/datatypes40_N/primitive40_N/Time40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertTime$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'time', src.getValue()) : $J.prim('r6', 'time');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertTime$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'time', src.getValueAsString()) : $J.prim('r4', 'time');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertTime(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TimeType'))) {
    return convertTime$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TimeType'))) {
    return convertTime$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTime for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertTime,
  convertTime$1,
  convertTime$2
});
