//
// Generated from conv40_N/datatypes40_N/general40_N/Distance40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Quantity40_N = require('./Quantity40_N');


function convertDistance$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Distance');
  Quantity40_N.copyQuantity$1(src, tgt);
  return tgt;
}

function convertDistance$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Distance');
  Quantity40_N.copyQuantity$2(src, tgt);
  return tgt;
}

function convertDistance(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Distance'))) {
    return convertDistance$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Distance'))) {
    return convertDistance$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDistance for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertDistance,
  convertDistance$1,
  convertDistance$2
});
