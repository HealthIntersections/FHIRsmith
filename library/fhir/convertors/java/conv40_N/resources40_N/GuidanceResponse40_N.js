//
// Generated from conv40_N/resources40_N/GuidanceResponse40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DataRequirement40_N = require('../datatypes40_N/metadata40_N/DataRequirement40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');


function convertGuidanceResponse$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'GuidanceResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("GuidanceResponse", "5.0", [], CrossVersionElements40_N.urls("GuidanceResponse", "6.0", ["topic", "location", "inputParameters", "indicator"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "topic", "location", "inputParameters", "indicator");
  if (src.hasRequestIdentifier()) {
    tgt.setRequestIdentifier(Identifier40_N.convertIdentifier$1(src.getRequestIdentifier()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "module", tgt, tgt.getExtension());
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertGuidanceResponseStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasOccurrenceDateTime()) {
    tgt.setOccurrenceDateTimeElement(DateTime40_N.convertDateTime$1(src.getOccurrenceDateTimeElement()));
  }
  if (src.hasPerformer()) {
    tgt.setPerformer(Reference40_N.convertReference$1(src.getPerformer()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getEvaluationMessage())) {
    tgt.addEvaluationMessage(Reference40_N.convertReference$1(t));
  }
  if (src.hasOutputParameters()) {
    tgt.setOutputParameters(Reference40_N.convertReference$1(src.getOutputParameters()));
  }
  if (src.hasResult()) {
    tgt.addResult(Reference40_N.convertReference$1(src.getResult()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "result", tgt.getExtension());
  for (let t of $J.iter(src.getDataRequirement())) {
    tgt.addDataRequirement(DataRequirement40_N.convertDataRequirement$1(t));
  }
  return tgt;
}

function convertGuidanceResponse$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'GuidanceResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "topic", "location", "inputParameters", "indicator");
  if (src.hasRequestIdentifier()) {
    tgt.setRequestIdentifier(Identifier40_N.convertIdentifier$2(src.getRequestIdentifier()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "module", tgt, tgt.getExtension());
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertGuidanceResponseStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasOccurrenceDateTime()) {
    tgt.setOccurrenceDateTimeElement(DateTime40_N.convertDateTime$2(src.getOccurrenceDateTimeElement()));
  }
  if (src.hasPerformer()) {
    tgt.setPerformer(Reference40_N.convertReference$2(src.getPerformer()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getEvaluationMessageList())) {
    tgt.addEvaluationMessage(Reference40_N.convertReference$2(t));
  }
  if (src.hasOutputParameters()) {
    tgt.setOutputParameters(Reference40_N.convertReference$2(src.getOutputParameters()));
  }
  if (src.hasResult()) {
    tgt.setResult(Reference40_N.convertReference$2(src.getResultFirstRep()));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "result", tgt.getExtension());
  for (let t of $J.iter(src.getDataRequirementList())) {
    tgt.addDataRequirement(DataRequirement40_N.convertDataRequirement$2(t));
  }
  return tgt;
}

function convertGuidanceResponse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'GuidanceResponse'))) {
    return convertGuidanceResponse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'GuidanceResponse'))) {
    return convertGuidanceResponse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGuidanceResponse for ' + $J.describeArgs(a));
}
function convertGuidanceResponseStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.GuidanceResponse.GuidanceResponseStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "success":
        tgt.setValue("success");
        break;
      case "data-requested":
        tgt.setValue("data-requested");
        break;
      case "data-required":
        tgt.setValue("data-required");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "failure":
        tgt.setValue("failure");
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

function convertGuidanceResponseStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.GuidanceResponse.GuidanceResponseStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "success":
        tgt.setValue("success");
        break;
      case "data-requested":
        tgt.setValue("data-requested");
        break;
      case "data-required":
        tgt.setValue("data-required");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "failure":
        tgt.setValue("failure");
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

function convertGuidanceResponseStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertGuidanceResponseStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertGuidanceResponseStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGuidanceResponseStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertGuidanceResponse,
  convertGuidanceResponse$1,
  convertGuidanceResponse$2,
  convertGuidanceResponseStatus,
  convertGuidanceResponseStatus$1,
  convertGuidanceResponseStatus$2
});
