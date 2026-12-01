//
// Generated from conv40_N/datatypes40_N/general40_N/Ratio40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Quantity40_N = require('./Quantity40_N');


function convertRatio$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Ratio');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasNumerator()) {
    tgt.setNumerator(Quantity40_N.convertQuantity$1(src.getNumerator()));
  }
  if (src.hasDenominator()) {
    tgt.setDenominator(Quantity40_N.convertQuantity$1(src.getDenominator()));
  }
  return tgt;
}

function convertRatio$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Ratio');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasNumerator()) {
    tgt.setNumerator(Quantity40_N.convertQuantity$2(src.getNumerator()));
  }
  if (src.hasDenominator()) {
    tgt.setDenominator(Quantity40_N.convertQuantity$2(src.getDenominator()));
  }
  return tgt;
}

function convertRatio(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Ratio'))) {
    return convertRatio$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Ratio'))) {
    return convertRatio$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRatio for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertRatio,
  convertRatio$1,
  convertRatio$2
});
