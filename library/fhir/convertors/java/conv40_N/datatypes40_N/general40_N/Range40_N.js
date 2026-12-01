//
// Generated from conv40_N/datatypes40_N/general40_N/Range40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const SimpleQuantity40_N = require('./SimpleQuantity40_N');


function convertRange$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Range');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasLow()) {
    tgt.setLow(SimpleQuantity40_N.convertSimpleQuantity$1(src.getLow()));
  }
  if (src.hasHigh()) {
    tgt.setHigh(SimpleQuantity40_N.convertSimpleQuantity$1(src.getHigh()));
  }
  return tgt;
}

function convertRange$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Range');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasLow()) {
    tgt.setLow(SimpleQuantity40_N.convertSimpleQuantity$2(src.getLow()));
  }
  if (src.hasHigh()) {
    tgt.setHigh(SimpleQuantity40_N.convertSimpleQuantity$2(src.getHigh()));
  }
  return tgt;
}

function convertRange(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Range'))) {
    return convertRange$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Range'))) {
    return convertRange$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRange for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertRange,
  convertRange$1,
  convertRange$2
});
