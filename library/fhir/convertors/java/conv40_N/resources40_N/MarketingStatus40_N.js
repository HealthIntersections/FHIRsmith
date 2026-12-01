//
// Generated from conv40_N/resources40_N/MarketingStatus40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const BackboneElement40_N = require('../datatypes40_N/BackboneElement40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');


function convertMarketingStatus$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MarketingStatus');
  BackboneElement40_N.copyBackboneElement(src, tgt);
  if (src.hasCountry()) {
    tgt.setCountry(CodeableConcept40_N.convertCodeableConcept$1(src.getCountry()));
  }
  if (src.hasJurisdiction()) {
    tgt.setJurisdiction(CodeableConcept40_N.convertCodeableConcept$1(src.getJurisdiction()));
  }
  if (src.hasStatus()) {
    tgt.setStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getStatus()));
  }
  if (src.hasDateRange()) {
    tgt.setDateRange(Period40_N.convertPeriod$1(src.getDateRange()));
  }
  if (src.hasRestoreDate()) {
    tgt.setRestoreDateElement(DateTime40_N.convertDateTime$1(src.getRestoreDateElement()));
  }
  return tgt;
}

function convertMarketingStatus$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MarketingStatus');
  BackboneElement40_N.copyBackboneElement(src, tgt);
  if (src.hasCountry()) {
    tgt.setCountry(CodeableConcept40_N.convertCodeableConcept$2(src.getCountry()));
  }
  if (src.hasJurisdiction()) {
    tgt.setJurisdiction(CodeableConcept40_N.convertCodeableConcept$2(src.getJurisdiction()));
  }
  if (src.hasStatus()) {
    tgt.setStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getStatus()));
  }
  if (src.hasDateRange()) {
    tgt.setDateRange(Period40_N.convertPeriod$2(src.getDateRange()));
  }
  if (src.hasRestoreDate()) {
    tgt.setRestoreDateElement(DateTime40_N.convertDateTime$2(src.getRestoreDateElement()));
  }
  return tgt;
}

function convertMarketingStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MarketingStatus'))) {
    return convertMarketingStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MarketingStatus'))) {
    return convertMarketingStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMarketingStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMarketingStatus,
  convertMarketingStatus$1,
  convertMarketingStatus$2
});
