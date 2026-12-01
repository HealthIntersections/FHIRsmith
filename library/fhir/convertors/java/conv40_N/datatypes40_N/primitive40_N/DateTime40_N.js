//
// Generated from conv40_N/datatypes40_N/primitive40_N/DateTime40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertDateTime$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'dateTime', src.getValueAsString()) : $J.prim('r6', 'dateTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDateTime$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'dateTime', src.getValueAsString()) : $J.prim('r4', 'dateTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDateTime(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DateTimeType'))) {
    return convertDateTime$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DateTimeType'))) {
    return convertDateTime$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDateTime for ' + $J.describeArgs(a));
}
function convertDateTimeToDate(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'date', src.getValueAsString().substring(0, 10)) : $J.prim('r6', 'date');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDateToDateTime(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'dateTime', src.getValueAsString()) : $J.prim('r4', 'dateTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

Object.assign(module.exports, {
  convertDateTime,
  convertDateTime$1,
  convertDateTime$2,
  convertDateTimeToDate,
  convertDateToDateTime
});
