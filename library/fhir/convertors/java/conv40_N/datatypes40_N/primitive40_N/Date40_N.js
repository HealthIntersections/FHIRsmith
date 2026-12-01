//
// Generated from conv40_N/datatypes40_N/primitive40_N/Date40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');


function convertDate$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'date', src.getValueAsString()) : $J.prim('r6', 'date');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDate$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'date', src.getValueAsString()) : $J.prim('r4', 'date');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDate(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DateType'))) {
    return convertDate$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DateType'))) {
    return convertDate$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDate for ' + $J.describeArgs(a));
}
function convertDatetoDateTime$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'dateTime', src.getValueAsString()) : $J.prim('r6', 'dateTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDatetoDateTime$2(src, path, version, name) {
  let tgt = convertDatetoDateTime$1(src);
  let url = CrossVersionElements40_N.url(path, version, name);
  if (tgt.hasExtension(url)) {
    tgt.setValueAsString(tgt.getExtensionByUrl(url).getValue().primitiveValue());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url, "equals", e.getUrl()));
  }
  return tgt;
}

function convertDatetoDateTime(...a) {
  if (a.length === 4 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DateType')) && (a[1] == null || typeof a[1] === 'string') && (a[2] == null || typeof a[2] === 'string') && (a[3] == null || typeof a[3] === 'string')) {
    return convertDatetoDateTime$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DateType'))) {
    return convertDatetoDateTime$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDatetoDateTime for ' + $J.describeArgs(a));
}
function convertDateTimeToDate$1(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'date', src.getValueAsString()) : $J.prim('r4', 'date');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDateTimeToDate$2(src, path, version, name) {
  if (!src.hasValue() || ($J.m(src.getValueAsString(), "length") <= 10)) {
    return convertDateTimeToDate$1(src);
  }
  let tgt = $J.prim('r4', 'date', src.getValueAsString().substring(0, 10));
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  tgt.addExtension(CrossVersionElements40_N.url(path, version, name), $J.prim('r4', 'dateTime', src.getValueAsString()));
  return tgt;
}

function convertDateTimeToDate(...a) {
  if (a.length === 4 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DateTimeType')) && (a[1] == null || typeof a[1] === 'string') && (a[2] == null || typeof a[2] === 'string') && (a[3] == null || typeof a[3] === 'string')) {
    return convertDateTimeToDate$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DateTimeType'))) {
    return convertDateTimeToDate$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDateTimeToDate for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertDate,
  convertDate$1,
  convertDate$2,
  convertDatetoDateTime,
  convertDatetoDateTime$1,
  convertDatetoDateTime$2,
  convertDateTimeToDate,
  convertDateTimeToDate$1,
  convertDateTimeToDate$2
});
