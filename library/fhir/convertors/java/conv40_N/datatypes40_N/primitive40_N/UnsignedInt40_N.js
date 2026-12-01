//
// Generated from conv40_N/datatypes40_N/primitive40_N/UnsignedInt40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertUnsignedIntToInteger64(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'integer64', src.getValueAsString()) : $J.prim('r6', 'integer64');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInteger64ToUnsignedInt(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'unsignedInt', src.getValueAsString()) : $J.prim('r4', 'unsignedInt');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUnsignedInt$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'unsignedInt', src.getValueAsString()) : $J.prim('r6', 'unsignedInt');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUnsignedInt$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'unsignedInt', src.getValueAsString()) : $J.prim('r4', 'unsignedInt');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUnsignedInt(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'UnsignedIntType'))) {
    return convertUnsignedInt$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UnsignedIntType'))) {
    return convertUnsignedInt$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUnsignedInt for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertUnsignedIntToInteger64,
  convertInteger64ToUnsignedInt,
  convertUnsignedInt,
  convertUnsignedInt$1,
  convertUnsignedInt$2
});
