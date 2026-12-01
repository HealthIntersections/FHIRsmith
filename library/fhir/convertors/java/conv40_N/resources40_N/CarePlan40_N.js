//
// Generated from conv40_N/resources40_N/CarePlan40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertCarePlan$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CarePlan');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.url("CarePlan", "5.0", "addresses"));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "CarePlan", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getReplaces())) {
    tgt.addReplaces(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertCarePlanStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR6Code(src.getIntentElement(), convertCarePlanIntent$1(src.getIntentElement()), src.fhirType(), "intent"));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasAuthor()) {
    tgt.setCustodian(Reference40_N.convertReference$1(src.getAuthor()));
  }
  for (let t of $J.iter(src.getContributor())) {
    tgt.addContributor(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getCareTeam())) {
    tgt.addCareTeam(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getAddresses())) {
    tgt.addAddresses(Reference40_N.convertReferenceToCodeableReference(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "addresses");
  for (let t of $J.iter(src.getSupportingInfo())) {
    tgt.addSupportingInfo(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getGoal())) {
    tgt.addGoal(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getActivity())) {
    tgt.addActivity(convertCarePlanActivityComponent$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertCarePlan$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CarePlan');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("CarePlan", "4.0", ["instantiatesCanonical", "instantiatesUri"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "CarePlan", "instantiatesCanonical", "instantiatesUri");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getReplacesList())) {
    tgt.addReplaces(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertCarePlanStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR4Code(src.getIntentElement(), convertCarePlanIntent$2(src.getIntentElement()), src.fhirType(), "intent"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasCustodian()) {
    tgt.setAuthor(Reference40_N.convertReference$2(src.getCustodian()));
  }
  for (let t of $J.iter(src.getContributorList())) {
    tgt.addContributor(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getCareTeamList())) {
    tgt.addCareTeam(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getAddressesList())) {
    if (((t.hasReference() && !t.hasConcept()) && !t.hasId()) && !t.hasExtension()) {
      tgt.addAddresses(Reference40_N.convertReference$2(t.getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("CarePlan", "5.0", "addresses"), t));
    }
  }
  for (let t of $J.iter(src.getSupportingInfoList())) {
    tgt.addSupportingInfo(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getGoalList())) {
    tgt.addGoal(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getActivityList())) {
    tgt.addActivity(convertCarePlanActivityComponent$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertCarePlan(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CarePlan'))) {
    return convertCarePlan$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CarePlan'))) {
    return convertCarePlan$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCarePlan for ' + $J.describeArgs(a));
}
function convertCarePlanStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "revoked":
        tgt.setValue("revoked");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCarePlanStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CarePlan.CarePlanStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "revoked":
        tgt.setValue("revoked");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCarePlanStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCarePlanStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCarePlanStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCarePlanStatus for ' + $J.describeArgs(a));
}
function convertCarePlanIntent$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CarePlan.CarePlanIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCarePlanIntent$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CarePlan.CarePlanIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCarePlanIntent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCarePlanIntent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCarePlanIntent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCarePlanIntent for ' + $J.describeArgs(a));
}
function convertCarePlanActivityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CarePlan.activity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CodeableConcept40_N.convertReasonsToR6(src.getOutcomeCodeableConcept(), src.getOutcomeReference(), tgt.getPerformedActivityList());
  for (let t of $J.iter(src.getProgress())) {
    tgt.addProgress(Annotation40_N.convertAnnotation$1(t));
  }
  if (src.hasReference()) {
    tgt.setPlannedActivityReference(Reference40_N.convertReference$1(src.getReference()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "CarePlan.activity", tgt.getExtension(), "detail");
  return tgt;
}

function convertCarePlanActivityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CarePlan.activity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("CarePlan.activity", "4.0", "detail"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "CarePlan.activity", "detail");
  CodeableConcept40_N.convertReasonsToR4(src.getPerformedActivityList(), tgt.getOutcomeCodeableConcept(), tgt.getOutcomeReference());
  for (let t of $J.iter(src.getProgressList())) {
    tgt.addProgress(Annotation40_N.convertAnnotation$2(t));
  }
  if (src.hasPlannedActivityReference()) {
    tgt.setReference(Reference40_N.convertReference$2(src.getPlannedActivityReference()));
  }
  return tgt;
}

function convertCarePlanActivityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CarePlan.activity'))) {
    return convertCarePlanActivityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CarePlan.activity'))) {
    return convertCarePlanActivityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCarePlanActivityComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCarePlan,
  convertCarePlan$1,
  convertCarePlan$2,
  convertCarePlanStatus,
  convertCarePlanStatus$1,
  convertCarePlanStatus$2,
  convertCarePlanIntent,
  convertCarePlanIntent$1,
  convertCarePlanIntent$2,
  convertCarePlanActivityComponent,
  convertCarePlanActivityComponent$1,
  convertCarePlanActivityComponent$2
});
