//
// Generated from conv40_N/resources40_N/Goal40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const LIFECYCLE_STATUS_REASON_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-Goal.lifecycleStatusReason";

function convertGoal$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Goal');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Goal", "5.0", ["continuous"], CrossVersionElements40_N.urls("Goal", "6.0", ["acceptance", "recorder", "lifecycleStatusReason"])));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Goal", tgt.getExtension(), "outcomeCode", "outcomeReference");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "continuous");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "acceptance", "recorder");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasLifecycleStatus()) {
    tgt.setLifecycleStatusElement(CrossVersionElements40_N.toR6Code(src.getLifecycleStatusElement(), convertGoalLifecycleStatus$1(src.getLifecycleStatusElement()), src.fhirType(), "lifecycleStatus"));
  }
  if (src.hasAchievementStatus()) {
    tgt.setAchievementStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getAchievementStatus()));
  }
  if (src.hasStatusReason()) {
    tgt.addLifecycleStatusReason(CodeableConcept40_N.convertStringToCodeableConcept(src.getStatusReasonElement(), LIFECYCLE_STATUS_REASON_URL));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "lifecycleStatusReason");
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$1(src.getPriority()));
  }
  if (src.hasDescription()) {
    tgt.setDescription(CodeableConcept40_N.convertCodeableConcept$1(src.getDescription()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "start", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getTarget())) {
    tgt.addTarget(convertGoalTargetComponent$1(t));
  }
  for (let t of $J.iter(src.getAddresses())) {
    tgt.addAddresses(Reference40_N.convertReference$1(t));
  }
  if (src.hasExpressedBy()) {
    tgt.setSource(Reference40_N.convertReference$1(src.getExpressedBy()));
  }
  if (src.hasStatusDate()) {
    tgt.setAchievementStatusDateElement(Date40_N.convertDate$1(src.getStatusDateElement()));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertGoal$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Goal');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Goal", "4.0", ["outcomeCode", "outcomeReference"], CrossVersionElements40_N.url("Goal", "6.0", "lifecycleStatusReason")));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Goal", "outcomeCode", "outcomeReference");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "continuous");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "acceptance", "recorder");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasLifecycleStatus()) {
    tgt.setLifecycleStatusElement(CrossVersionElements40_N.toR4Code(src.getLifecycleStatusElement(), convertGoalLifecycleStatus$2(src.getLifecycleStatusElement()), src.fhirType(), "lifecycleStatus"));
  }
  if (src.hasAchievementStatus()) {
    tgt.setAchievementStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getAchievementStatus()));
  }
  for (let t of $J.iter(src.getLifecycleStatusReasonList())) {
    if (!tgt.hasStatusReason()) {
      tgt.setStatusReasonElement(CodeableConcept40_N.convertCodeableConceptToString(t, LIFECYCLE_STATUS_REASON_URL));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Goal", "6.0", "lifecycleStatusReason"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$2(src.getPriority()));
  }
  if (src.hasDescription()) {
    tgt.setDescription(CodeableConcept40_N.convertCodeableConcept$2(src.getDescription()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "start", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getTargetList())) {
    tgt.addTarget(convertGoalTargetComponent$2(t));
  }
  for (let t of $J.iter(src.getAddressesList())) {
    tgt.addAddresses(Reference40_N.convertReference$2(t));
  }
  if (src.hasSource()) {
    tgt.setExpressedBy(Reference40_N.convertReference$2(src.getSource()));
  }
  if (src.hasAchievementStatusDate()) {
    tgt.setStatusDateElement(Date40_N.convertDate$2(src.getAchievementStatusDateElement()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertGoal(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Goal'))) {
    return convertGoal$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Goal'))) {
    return convertGoal$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGoal for ' + $J.describeArgs(a));
}
function convertGoalLifecycleStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Goal.GoalLifecycleStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposed":
        tgt.setValue("proposed");
        break;
      case "planned":
        tgt.setValue("planned");
        break;
      case "accepted":
        tgt.setValue("accepted");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "rejected":
        tgt.setValue("rejected");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertGoalLifecycleStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Goal.GoalLifecycleStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposed":
        tgt.setValue("proposed");
        break;
      case "planned":
        tgt.setValue("planned");
        break;
      case "accepted":
        tgt.setValue("accepted");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "rejected":
        tgt.setValue("rejected");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertGoalLifecycleStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertGoalLifecycleStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertGoalLifecycleStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGoalLifecycleStatus for ' + $J.describeArgs(a));
}
function convertGoalTargetComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Goal.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMeasure()) {
    tgt.setMeasure(CodeableConcept40_N.convertCodeableConcept$1(src.getMeasure()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "detail", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "due", tgt, tgt.getExtension());
  return tgt;
}

function convertGoalTargetComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Goal.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMeasure()) {
    tgt.setMeasure(CodeableConcept40_N.convertCodeableConcept$2(src.getMeasure()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "detail", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "due", tgt, tgt.getExtension());
  return tgt;
}

function convertGoalTargetComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Goal.target'))) {
    return convertGoalTargetComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Goal.target'))) {
    return convertGoalTargetComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGoalTargetComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  LIFECYCLE_STATUS_REASON_URL,
  convertGoal,
  convertGoal$1,
  convertGoal$2,
  convertGoalLifecycleStatus,
  convertGoalLifecycleStatus$1,
  convertGoalLifecycleStatus$2,
  convertGoalTargetComponent,
  convertGoalTargetComponent$1,
  convertGoalTargetComponent$2
});
