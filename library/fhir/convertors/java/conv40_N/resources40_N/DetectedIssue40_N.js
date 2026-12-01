//
// Generated from conv40_N/resources40_N/DetectedIssue40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');

const SEVERITY_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-DetectedIssue.severity";

function convertDetectedIssue$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DetectedIssue');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DetectedIssue", "5.0", ["category", "encounter"], CrossVersionElements40_N.urls("DetectedIssue", "6.0", ["qualityOfEvidence", "expectedOnsetType", "medicationClass", "managementCode"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "category", "encounter");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "qualityOfEvidence", "expectedOnsetType", "medicationClass", "managementCode");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertDetectedIssueStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  CrossVersionElements40_N.keepR4Code(src.getStatusElement(), tgt.getStatusElement(), convertDetectedIssueStatus$2(tgt.getStatusElement()), CrossVersionElements40_N.url("DetectedIssue", "4.0", "status"));
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSeverity()) {
    let kept = CodeableConcept40_N.keptCodeableConcept(src.getSeverityElement(), SEVERITY_EXTENSION_URL);
    tgt.setSeverity((kept != null) ? kept : convertDetectedIssueSeverity$1(src.getSeverityElement()));
  }
  if (src.hasPatient()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getPatient()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "identified", tgt, tgt.getExtension());
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$1(src.getAuthor()));
  }
  for (let t of $J.iter(src.getImplicated())) {
    tgt.addImplicated(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getEvidence())) {
    tgt.addEvidence(convertDetectedIssueEvidenceComponent$1(t));
  }
  if (src.hasDetail()) {
    tgt.setDetailElement(String40_N.convertStringToMarkdown(src.getDetailElement()));
  }
  if (src.hasReference()) {
    tgt.setReferenceElement(Uri40_N.convertUri$1(src.getReferenceElement()));
  }
  for (let t of $J.iter(src.getMitigation())) {
    tgt.addMitigation(convertDetectedIssueMitigationComponent$1(t));
  }
  return tgt;
}

function convertDetectedIssue$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DetectedIssue');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "category", "encounter");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "qualityOfEvidence", "expectedOnsetType", "medicationClass", "managementCode");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertDetectedIssueStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  CrossVersionElements40_N.restoreR4Code(tgt.getStatusElement(), CrossVersionElements40_N.url("DetectedIssue", "4.0", "status"));
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasSeverity()) {
    tgt.setSeverityElement(convertDetectedIssueSeverity$2(src.getSeverity()));
    CodeableConcept40_N.keepCodeableConcept(src.getSeverity(), tgt.getSeverityElement(), convertDetectedIssueSeverity$1(tgt.getSeverityElement()), SEVERITY_EXTENSION_URL);
  }
  if (src.hasSubject()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getSubject()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "identified", tgt, tgt.getExtension());
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$2(src.getAuthor()));
  }
  for (let t of $J.iter(src.getImplicatedList())) {
    tgt.addImplicated(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getEvidenceList())) {
    tgt.addEvidence(convertDetectedIssueEvidenceComponent$2(t));
  }
  if (src.hasDetail()) {
    tgt.setDetailElement(String40_N.convertString$2(src.getDetailElement()));
  }
  if (src.hasReference()) {
    tgt.setReferenceElement(Uri40_N.convertUri$2(src.getReferenceElement()));
  }
  for (let t of $J.iter(src.getMitigationList())) {
    tgt.addMitigation(convertDetectedIssueMitigationComponent$2(t));
  }
  return tgt;
}

function convertDetectedIssue(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DetectedIssue'))) {
    return convertDetectedIssue$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DetectedIssue'))) {
    return convertDetectedIssue$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetectedIssue for ' + $J.describeArgs(a));
}
function convertDetectedIssueStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.DetectedIssue.DetectedIssueStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "registered":
        tgt.setValue("preliminary");
        break;
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "amended":
        tgt.setValue("final");
        break;
      case "corrected":
        tgt.setValue("mitigated");
        break;
      case "cancelled":
        tgt.setValue("mitigated");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue(null);
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDetectedIssueStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DetectedIssue.DetectedIssueStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "mitigated":
        tgt.setValue("corrected");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDetectedIssueStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDetectedIssueStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDetectedIssueStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetectedIssueStatus for ' + $J.describeArgs(a));
}
function convertDetectedIssueSeverity$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    switch (src.getValue()) {
      case "high":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/detectedissue-severity", "high", "High");
        break;
      case "moderate":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/detectedissue-severity", "moderate", "Moderate");
        break;
      case "low":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/detectedissue-severity", "low", "Low");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertDetectedIssueSeverity$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DetectedIssue.DetectedIssueSeverity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding("http://terminology.hl7.org/CodeSystem/detectedissue-severity", "high")) {
    tgt.setValue("high");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/detectedissue-severity", "moderate")) {
    tgt.setValue("moderate");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/detectedissue-severity", "low")) {
    tgt.setValue("low");
  }
  return tgt;
}

function convertDetectedIssueSeverity(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertDetectedIssueSeverity$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDetectedIssueSeverity$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetectedIssueSeverity for ' + $J.describeArgs(a));
}
function convertDetectedIssueEvidenceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DetectedIssue.evidence');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertDetectedIssueEvidenceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DetectedIssue.evidence');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getDetailList())) {
    tgt.addDetail(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertDetectedIssueEvidenceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DetectedIssue.evidence'))) {
    return convertDetectedIssueEvidenceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DetectedIssue.evidence'))) {
    return convertDetectedIssueEvidenceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetectedIssueEvidenceComponent for ' + $J.describeArgs(a));
}
function convertDetectedIssueMitigationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DetectedIssue.mitigation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("DetectedIssue.mitigation", "5.0", ["note"], CrossVersionElements40_N.urls("DetectedIssue.mitigation", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "note");
  if (src.hasAction()) {
    tgt.setAction(CodeableConcept40_N.convertCodeableConcept$1(src.getAction()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$1(src.getAuthor()));
  }
  return tgt;
}

function convertDetectedIssueMitigationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DetectedIssue.mitigation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "note");
  if (src.hasAction()) {
    tgt.setAction(CodeableConcept40_N.convertCodeableConcept$2(src.getAction()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$2(src.getAuthor()));
  }
  return tgt;
}

function convertDetectedIssueMitigationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DetectedIssue.mitigation'))) {
    return convertDetectedIssueMitigationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DetectedIssue.mitigation'))) {
    return convertDetectedIssueMitigationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetectedIssueMitigationComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  SEVERITY_EXTENSION_URL,
  convertDetectedIssue,
  convertDetectedIssue$1,
  convertDetectedIssue$2,
  convertDetectedIssueStatus,
  convertDetectedIssueStatus$1,
  convertDetectedIssueStatus$2,
  convertDetectedIssueSeverity,
  convertDetectedIssueSeverity$1,
  convertDetectedIssueSeverity$2,
  convertDetectedIssueEvidenceComponent,
  convertDetectedIssueEvidenceComponent$1,
  convertDetectedIssueEvidenceComponent$2,
  convertDetectedIssueMitigationComponent,
  convertDetectedIssueMitigationComponent$1,
  convertDetectedIssueMitigationComponent$2
});
