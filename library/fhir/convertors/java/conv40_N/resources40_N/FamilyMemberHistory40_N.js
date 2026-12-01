//
// Generated from conv40_N/resources40_N/FamilyMemberHistory40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertFamilyMemberHistory$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'FamilyMemberHistory');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("FamilyMemberHistory", "5.0", ["procedure"], CrossVersionElements40_N.urls("FamilyMemberHistory", "6.0", ["recorder", "asserter"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "procedure");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "FamilyMemberHistory", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri", "estimatedAge");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "recorder", "asserter");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertFamilyHistoryStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasDataAbsentReason()) {
    tgt.setDataAbsentReason(CodeableConcept40_N.convertCodeableConcept$1(src.getDataAbsentReason()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$1(src.getPatient()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$1(src.getRelationship()));
  }
  if (src.hasSex()) {
    tgt.setSex(CodeableConcept40_N.convertCodeableConcept$1(src.getSex()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "born", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "age", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "deceased", tgt, tgt.getExtension());
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getCondition())) {
    tgt.addCondition(convertFamilyMemberHistoryConditionComponent$1(t));
  }
  return tgt;
}

function convertFamilyMemberHistory$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'FamilyMemberHistory');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("FamilyMemberHistory", "4.0", ["instantiatesCanonical", "instantiatesUri", "estimatedAge"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "FamilyMemberHistory", "instantiatesCanonical", "instantiatesUri", "estimatedAge");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "procedure");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "recorder", "asserter");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertFamilyHistoryStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasDataAbsentReason()) {
    tgt.setDataAbsentReason(CodeableConcept40_N.convertCodeableConcept$2(src.getDataAbsentReason()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getPatient()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$2(src.getRelationship()));
  }
  if (src.hasSex()) {
    tgt.setSex(CodeableConcept40_N.convertCodeableConcept$2(src.getSex()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "born", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "age", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "deceased", tgt, tgt.getExtension());
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getConditionList())) {
    tgt.addCondition(convertFamilyMemberHistoryConditionComponent$2(t));
  }
  return tgt;
}

function convertFamilyMemberHistory(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'FamilyMemberHistory'))) {
    return convertFamilyMemberHistory$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'FamilyMemberHistory'))) {
    return convertFamilyMemberHistory$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFamilyMemberHistory for ' + $J.describeArgs(a));
}
function convertFamilyHistoryStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.FamilyMemberHistory.FamilyHistoryStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "partial":
        tgt.setValue("partial");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "health-unknown":
        tgt.setValue("health-unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFamilyHistoryStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.FamilyMemberHistory.FamilyHistoryStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "partial":
        tgt.setValue("partial");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "health-unknown":
        tgt.setValue("health-unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFamilyHistoryStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertFamilyHistoryStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertFamilyHistoryStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFamilyHistoryStatus for ' + $J.describeArgs(a));
}
function convertFamilyMemberHistoryConditionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'FamilyMemberHistory.condition');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcome(CodeableConcept40_N.convertCodeableConcept$1(src.getOutcome()));
  }
  if (src.hasContributedToDeath()) {
    tgt.setContributedToDeathElement(Boolean40_N.convertBoolean$1(src.getContributedToDeathElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "onset", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertFamilyMemberHistoryConditionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'FamilyMemberHistory.condition');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcome(CodeableConcept40_N.convertCodeableConcept$2(src.getOutcome()));
  }
  if (src.hasContributedToDeath()) {
    tgt.setContributedToDeathElement(Boolean40_N.convertBoolean$2(src.getContributedToDeathElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "onset", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertFamilyMemberHistoryConditionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'FamilyMemberHistory.condition'))) {
    return convertFamilyMemberHistoryConditionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'FamilyMemberHistory.condition'))) {
    return convertFamilyMemberHistoryConditionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFamilyMemberHistoryConditionComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertFamilyMemberHistory,
  convertFamilyMemberHistory$1,
  convertFamilyMemberHistory$2,
  convertFamilyHistoryStatus,
  convertFamilyHistoryStatus$1,
  convertFamilyHistoryStatus$2,
  convertFamilyMemberHistoryConditionComponent,
  convertFamilyMemberHistoryConditionComponent$1,
  convertFamilyMemberHistoryConditionComponent$2
});
