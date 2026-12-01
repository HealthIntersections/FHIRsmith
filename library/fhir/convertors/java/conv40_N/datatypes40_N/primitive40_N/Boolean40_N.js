//
// Generated from conv40_N/datatypes40_N/primitive40_N/Boolean40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertBoolean$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'boolean', src.getValue()) : $J.prim('r6', 'boolean');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertBoolean$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'boolean', src.getValue()) : $J.prim('r4', 'boolean');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertBoolean(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'BooleanType'))) {
    return convertBoolean$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BooleanType'))) {
    return convertBoolean$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBoolean for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertBoolean,
  convertBoolean$1,
  convertBoolean$2
});
