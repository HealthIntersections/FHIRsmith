//
// Generated from conv40_N/resources40_N/Condition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertCondition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Condition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasClinicalStatus()) {
    tgt.setClinicalStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getClinicalStatus()));
  }
  if (src.hasVerificationStatus()) {
    tgt.setVerificationStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getVerificationStatus()));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasSeverity()) {
    tgt.setSeverity(CodeableConcept40_N.convertCodeableConcept$1(src.getSeverity()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  for (let t of $J.iter(src.getBodySite())) {
    tgt.addBodyStructure(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "onset", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "abatement", tgt, tgt.getExtension());
  if (src.hasRecordedDate()) {
    tgt.setRecordedDateElement(DateTime40_N.convertDateTime$1(src.getRecordedDateElement()));
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$1(src.getRecorder()));
  }
  if (src.hasAsserter()) {
    tgt.setAsserter(Reference40_N.convertReference$1(src.getAsserter()));
  }
  for (let t of $J.iter(src.getStage())) {
    tgt.addStage(convertConditionStageComponent$1(t));
  }
  for (let i = 0; i < $J.m(src.getEvidence(), "size"); i++) {
    let list = convertConditionEvidenceComponent$1($J.m(src.getEvidence(), "get", i));
    if ($J.m(list, "size") > 1) {
      for (let cr of $J.iter(list)) {
        cr.addExtension(VersionConvertorConstants.EXT_GROUP_INDEX, $J.prim('r6', 'integer', i));
      }
    }
    $J.m(tgt.getEvidenceList(), "addAll", list);
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertCondition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Condition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasClinicalStatus()) {
    tgt.setClinicalStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getClinicalStatus()));
  }
  if (src.hasVerificationStatus()) {
    tgt.setVerificationStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getVerificationStatus()));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasSeverity()) {
    tgt.setSeverity(CodeableConcept40_N.convertCodeableConcept$2(src.getSeverity()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  for (let t of $J.iter(src.getBodyStructureList())) {
    tgt.addBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "onset", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "abatement", tgt, tgt.getExtension());
  if (src.hasRecordedDate()) {
    tgt.setRecordedDateElement(DateTime40_N.convertDateTime$2(src.getRecordedDateElement()));
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$2(src.getRecorder()));
  }
  if (src.hasAsserter()) {
    tgt.setAsserter(Reference40_N.convertReference$2(src.getAsserter()));
  }
  for (let t of $J.iter(src.getStageList())) {
    tgt.addStage(convertConditionStageComponent$2(t));
  }
  let groups = new Map();
  for (let t of $J.iter(src.getEvidenceList())) {
    let gx = t.getExtensionByUrl(VersionConvertorConstants.EXT_GROUP_INDEX);
    let g = ((gx != null) && gx.hasValue()) ? gx.getValue().primitiveValue() : null;
    let e = convertConditionEvidenceComponent$2(t);
    $J.m(e.getExtension(), "removeIf", (x) => $J.m(VersionConvertorConstants.EXT_GROUP_INDEX, "equals", x.getUrl()));
    if ((g != null) && $J.m(groups, "containsKey", g)) {
      $J.m($J.m(groups, "get", g).getCode(), "addAll", e.getCode());
      $J.m($J.m(groups, "get", g).getDetail(), "addAll", e.getDetail());
    } else {
      tgt.addEvidence(e);
      if (g != null) {
        $J.m(groups, "put", g, e);
      }
    }
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertCondition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Condition'))) {
    return convertCondition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Condition'))) {
    return convertCondition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCondition for ' + $J.describeArgs(a));
}
function convertConditionStageComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Condition.stage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSummary()) {
    tgt.setSummary(CodeableConcept40_N.convertCodeableConcept$1(src.getSummary()));
  }
  for (let t of $J.iter(src.getAssessment())) {
    tgt.addAssessment(Reference40_N.convertReference$1(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  return tgt;
}

function convertConditionStageComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Condition.stage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSummary()) {
    tgt.setSummary(CodeableConcept40_N.convertCodeableConcept$2(src.getSummary()));
  }
  for (let t of $J.iter(src.getAssessmentList())) {
    tgt.addAssessment(Reference40_N.convertReference$2(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  return tgt;
}

function convertConditionStageComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Condition.stage'))) {
    return convertConditionStageComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Condition.stage'))) {
    return convertConditionStageComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConditionStageComponent for ' + $J.describeArgs(a));
}
function convertConditionEvidenceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let list = new $J.JList();
  if (($J.m(src.getCode(), "size") === 1) && ($J.m(src.getDetail(), "size") === 1)) {
    let tgt = $J.create('r6', 'CodeableReference');
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
    tgt.setConcept(CodeableConcept40_N.convertCodeableConcept$1(src.getCodeFirstRep()));
    tgt.setReference(Reference40_N.convertReference$1(src.getDetailFirstRep()));
    $J.m(list, "add", tgt);
    return list;
  }
  for (let t of $J.iter(src.getCode())) {
    let tgt = $J.create('r6', 'CodeableReference');
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
    tgt.setConcept(CodeableConcept40_N.convertCodeableConcept$1(t));
    $J.m(list, "add", tgt);
  }
  for (let t of $J.iter(src.getDetail())) {
    let tgt = $J.create('r6', 'CodeableReference');
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
    tgt.setReference(Reference40_N.convertReference$1(t));
    $J.m(list, "add", tgt);
  }
  return list;
}

function convertConditionEvidenceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Condition.evidence');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasConcept()) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2(src.getConcept()));
  }
  if (src.hasReference()) {
    tgt.addDetail(Reference40_N.convertReference$2(src.getReference()));
  }
  return tgt;
}

function convertConditionEvidenceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Condition.evidence'))) {
    return convertConditionEvidenceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableReference'))) {
    return convertConditionEvidenceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConditionEvidenceComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCondition,
  convertCondition$1,
  convertCondition$2,
  convertConditionStageComponent,
  convertConditionStageComponent$1,
  convertConditionStageComponent$2,
  convertConditionEvidenceComponent,
  convertConditionEvidenceComponent$1,
  convertConditionEvidenceComponent$2
});
