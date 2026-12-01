//
// Generated from conv40_N/datatypes40_N/general40_N/Availability40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Period40_N = require('./Period40_N');


function convertAvailableTime$1(src, startName, endName) {
  let tgt = $J.create('r6', 'Availability.availableTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let v of $J.iter(src.getChildByName("daysOfWeek").getValues())) {
    let e = v;
    let d = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.DaysOfWeek');
    $J.context('40_N').getVersionConvertor_40_N().copyElement(e, d);
    if (e.hasCode()) {
      d.setValue($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.DaysOfWeek', e.getCode()));
    }
    $J.m(tgt.getDaysOfWeekList(), "add", d);
  }
  for (let v of $J.iter(src.getChildByName("allDay").getValues())) {
    tgt.setAllDayElement($J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(v), 'r6', 'BooleanType'));
  }
  for (let v of $J.iter(src.getChildByName(startName).getValues())) {
    tgt.setAvailableStartTimeElement($J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(v), 'r6', 'TimeType'));
  }
  for (let v of $J.iter(src.getChildByName(endName).getValues())) {
    tgt.setAvailableEndTimeElement($J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(v), 'r6', 'TimeType'));
  }
  return tgt;
}

function convertAvailableTime$2(src, tgt, startName, endName) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let d of $J.iter(src.getDaysOfWeekList())) {
    let c = $J.prim('r4', 'code', d.getCode());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(d, c);
    tgt.setProperty("daysOfWeek", c);
  }
  if (src.hasAllDay()) {
    tgt.setProperty("allDay", $J.context('40_N').getVersionConvertor_40_N().convertType(src.getAllDayElement()));
  }
  if (src.hasAvailableStartTime()) {
    tgt.setProperty(startName, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getAvailableStartTimeElement()));
  }
  if (src.hasAvailableEndTime()) {
    tgt.setProperty(endName, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getAvailableEndTimeElement()));
  }
}

function convertAvailableTime(...a) {
  if (a.length === 4 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Availability.availableTime')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Element')) && (a[2] == null || typeof a[2] === 'string') && (a[3] == null || typeof a[3] === 'string')) {
    return convertAvailableTime$2(...a);
  }
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Element')) && (a[1] == null || typeof a[1] === 'string') && (a[2] == null || typeof a[2] === 'string')) {
    return convertAvailableTime$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAvailableTime for ' + $J.describeArgs(a));
}
function convertNotAvailable$1(src) {
  let tgt = $J.create('r6', 'Availability.notAvailableTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let v of $J.iter(src.getChildByName("description").getValues())) {
    tgt.setDescriptionElement($J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(v), 'r6', 'StringType'));
  }
  for (let v of $J.iter(src.getChildByName("during").getValues())) {
    tgt.setDuring(Period40_N.convertPeriod$1($J.cast(v, 'r4', 'Period')));
  }
  return tgt;
}

function convertNotAvailable$2(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasDescription()) {
    tgt.setProperty("description", $J.context('40_N').getVersionConvertor_40_N().convertType(src.getDescriptionElement()));
  }
  if (src.hasDuring()) {
    tgt.setProperty("during", Period40_N.convertPeriod$2(src.getDuring()));
  }
}

function convertNotAvailable(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Availability.notAvailableTime')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Element'))) {
    return convertNotAvailable$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Element'))) {
    return convertNotAvailable$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNotAvailable for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertAvailableTime,
  convertAvailableTime$1,
  convertAvailableTime$2,
  convertNotAvailable,
  convertNotAvailable$1,
  convertNotAvailable$2
});
