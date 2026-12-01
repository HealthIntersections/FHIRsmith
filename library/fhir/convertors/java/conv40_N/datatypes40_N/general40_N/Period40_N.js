//
// Generated from conv40_N/datatypes40_N/general40_N/Period40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const DateTime40_N = require('../primitive40_N/DateTime40_N');


function convertPeriod$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Period');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasStart()) {
    tgt.setStartElement(DateTime40_N.convertDateTime$1(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(DateTime40_N.convertDateTime$1(src.getEndElement()));
  }
  return tgt;
}

function convertPeriod$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Period');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasStart()) {
    tgt.setStartElement(DateTime40_N.convertDateTime$2(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(DateTime40_N.convertDateTime$2(src.getEndElement()));
  }
  return tgt;
}

function convertPeriod(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Period'))) {
    return convertPeriod$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Period'))) {
    return convertPeriod$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPeriod for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertPeriod,
  convertPeriod$1,
  convertPeriod$2
});
