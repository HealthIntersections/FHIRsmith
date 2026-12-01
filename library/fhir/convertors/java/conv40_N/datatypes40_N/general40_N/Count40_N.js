//
// Generated from conv40_N/datatypes40_N/general40_N/Count40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Quantity40_N = require('./Quantity40_N');


function convertCount$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Count');
  Quantity40_N.copyQuantity$1(src, tgt);
  return tgt;
}

function convertCount$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Count');
  Quantity40_N.copyQuantity$2(src, tgt);
  return tgt;
}

function convertCount(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Count'))) {
    return convertCount$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Count'))) {
    return convertCount$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCount for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCount,
  convertCount$1,
  convertCount$2
});
