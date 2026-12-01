//
// Generated from conv40_N/datatypes40_N/primitive40_N/PositiveInt40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertPositiveInt$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'positiveInt', src.getValueAsString()) : $J.prim('r6', 'positiveInt');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertPositiveInt$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'positiveInt', src.getValueAsString()) : $J.prim('r4', 'positiveInt');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertPositiveInt(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PositiveIntType'))) {
    return convertPositiveInt$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PositiveIntType'))) {
    return convertPositiveInt$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPositiveInt for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertPositiveInt,
  convertPositiveInt$1,
  convertPositiveInt$2
});
