//
// Generated from conv40_N/datatypes40_N/primitive40_N/Instant40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertInstant$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'instant', src.getValueAsString()) : $J.prim('r6', 'instant');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInstant$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'instant', src.getValueAsString()) : $J.prim('r4', 'instant');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInstant(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'InstantType'))) {
    return convertInstant$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'InstantType'))) {
    return convertInstant$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInstant for ' + $J.describeArgs(a));
}
function convertInstantToDateTime(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'dateTime', src.getValueAsString()) : $J.prim('r6', 'dateTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInstantFromDateTime(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'instant', src.getValueAsString()) : $J.prim('r4', 'instant');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

Object.assign(module.exports, {
  convertInstant,
  convertInstant$1,
  convertInstant$2,
  convertInstantToDateTime,
  convertInstantFromDateTime
});
