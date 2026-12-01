//
// Generated from conv40_N/resources40_N/DiagnosticReport40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertDiagnosticReport$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DiagnosticReport');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DiagnosticReport", "5.0", ["note", "supportingInfo", "composition", "study"], CrossVersionElements40_N.urls("DiagnosticReport", "6.0", ["statusReason", "relatesTo", "procedure", "recommendation", "communication", "comparison"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "note", "supportingInfo", "composition", "study");
  for (let t of $J.iter(src.getImagingStudy())) {
    tgt.addStudy(Reference40_N.convertReference$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason", "relatesTo", "procedure", "recommendation", "communication", "comparison");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertDiagnosticReportStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "effective", tgt, tgt.getExtension());
  if (src.hasIssued()) {
    tgt.setIssuedElement(Instant40_N.convertInstantToDateTime(src.getIssuedElement()));
  }
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getResultsInterpreter())) {
    tgt.addResultsInterpreter(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getSpecimen())) {
    tgt.addSpecimen(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getResult())) {
    tgt.addResult(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getMedia())) {
    tgt.addMedia(convertDiagnosticReportMediaComponent$1(t));
  }
  if (src.hasConclusion()) {
    tgt.setConclusionElement(String40_N.convertStringToMarkdown(src.getConclusionElement()));
  }
  for (let t of $J.iter(src.getConclusionCode())) {
    tgt.addConclusionCode(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  for (let t of $J.iter(src.getPresentedForm())) {
    tgt.addPresentedForm(Attachment40_N.convertAttachment$1(t));
  }
  return tgt;
}

function convertDiagnosticReport$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DiagnosticReport');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "note", "supportingInfo", "composition");
  for (let t of $J.iter(src.getStudyList())) {
    if ($J.m("GenomicStudy", "equals", t.getType()) || (t.hasReference() && (t.getReference().startsWith("GenomicStudy/") || $J.m(t.getReference(), "contains", "/GenomicStudy/")))) {
      tgt.addExtension(CrossVersionElements40_N.url("DiagnosticReport", "5.0", "study"), Reference40_N.convertReference$2(t));
    } else {
      tgt.addImagingStudy(Reference40_N.convertReference$2(t));
    }
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason", "relatesTo", "procedure", "recommendation", "communication", "comparison");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertDiagnosticReportStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "effective", tgt, tgt.getExtension());
  if (src.hasIssued()) {
    tgt.setIssuedElement(Instant40_N.convertInstantFromDateTime(src.getIssuedElement()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getResultsInterpreterList())) {
    tgt.addResultsInterpreter(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getSpecimenList())) {
    tgt.addSpecimen(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getResultList())) {
    tgt.addResult(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getMediaList())) {
    tgt.addMedia(convertDiagnosticReportMediaComponent$2(t));
  }
  if (src.hasConclusion()) {
    tgt.setConclusionElement(String40_N.convertString$2(src.getConclusionElement()));
  }
  for (let t of $J.iter(src.getConclusionCodeList())) {
    tgt.addConclusionCode(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  for (let t of $J.iter(src.getPresentedFormList())) {
    tgt.addPresentedForm(Attachment40_N.convertAttachment$2(t));
  }
  return tgt;
}

function convertDiagnosticReport(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DiagnosticReport'))) {
    return convertDiagnosticReport$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DiagnosticReport'))) {
    return convertDiagnosticReport$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosticReport for ' + $J.describeArgs(a));
}
function convertDiagnosticReportStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.DiagnosticReport.DiagnosticReportStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "registered":
        tgt.setValue("registered");
        break;
      case "partial":
        tgt.setValue("partial");
        break;
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "amended":
        tgt.setValue("amended");
        break;
      case "corrected":
        tgt.setValue("corrected");
        break;
      case "appended":
        tgt.setValue("appended");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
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

function convertDiagnosticReportStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DiagnosticReport.DiagnosticReportStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "registered":
        tgt.setValue("registered");
        break;
      case "partial":
        tgt.setValue("partial");
        break;
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "amended":
        tgt.setValue("amended");
        break;
      case "corrected":
        tgt.setValue("corrected");
        break;
      case "appended":
        tgt.setValue("appended");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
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

function convertDiagnosticReportStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDiagnosticReportStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDiagnosticReportStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosticReportStatus for ' + $J.describeArgs(a));
}
function convertDiagnosticReportMediaComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DiagnosticReport.media');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$1(src.getCommentElement()));
  }
  if (src.hasLink()) {
    tgt.setLink(Reference40_N.convertReference$1(src.getLink()));
  }
  return tgt;
}

function convertDiagnosticReportMediaComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DiagnosticReport.media');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  if (src.hasLink()) {
    tgt.setLink(Reference40_N.convertReference$2(src.getLink()));
  }
  return tgt;
}

function convertDiagnosticReportMediaComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DiagnosticReport.media'))) {
    return convertDiagnosticReportMediaComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DiagnosticReport.media'))) {
    return convertDiagnosticReportMediaComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosticReportMediaComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertDiagnosticReport,
  convertDiagnosticReport$1,
  convertDiagnosticReport$2,
  convertDiagnosticReportStatus,
  convertDiagnosticReportStatus$1,
  convertDiagnosticReportStatus$2,
  convertDiagnosticReportMediaComponent,
  convertDiagnosticReportMediaComponent$1,
  convertDiagnosticReportMediaComponent$2
});
