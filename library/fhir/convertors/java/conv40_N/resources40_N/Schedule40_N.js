//
// Generated from conv40_N/resources40_N/Schedule40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertSchedule$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Schedule');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Schedule", "5.0", ["name"], CrossVersionElements40_N.urls("Schedule", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "name");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getServiceCategory())) {
    tgt.addServiceCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getServiceType())) {
    tgt.addServiceType(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  for (let t of $J.iter(src.getSpecialty())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getActor())) {
    tgt.addActor(Reference40_N.convertReference$1(t));
  }
  if (src.hasPlanningHorizon()) {
    tgt.setPlanningHorizon(Period40_N.convertPeriod$1(src.getPlanningHorizon()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertStringToMarkdown(src.getCommentElement()));
  }
  return tgt;
}

function convertSchedule$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Schedule');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "name");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getServiceCategoryList())) {
    tgt.addServiceCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getServiceTypeList())) {
    tgt.addServiceType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  for (let t of $J.iter(src.getSpecialtyList())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getActorList())) {
    tgt.addActor(Reference40_N.convertReference$2(t));
  }
  if (src.hasPlanningHorizon()) {
    tgt.setPlanningHorizon(Period40_N.convertPeriod$2(src.getPlanningHorizon()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  return tgt;
}

function convertSchedule(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Schedule'))) {
    return convertSchedule$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Schedule'))) {
    return convertSchedule$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSchedule for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertSchedule,
  convertSchedule$1,
  convertSchedule$2
});
