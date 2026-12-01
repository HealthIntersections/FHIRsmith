//
// Generated from conv40_N/resources40_N/Procedure40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertProcedure$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Procedure');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Procedure", "5.0", ["focus", "recorded", "supportingInfo"], CrossVersionElements40_N.urls("Procedure", "6.0", [], VersionConvertorConstants.EXT_PROCEDURE_OUTCOME, CrossVersionElements40_N.url("Procedure", "5.0", "category"), CrossVersionElements40_N.url("Procedure", "5.0", "reported"))));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Procedure", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "focus", "recorded", "supportingInfo");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertProcedureStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$1(src.getStatusReason()));
  }
  if (src.hasCategory()) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "category");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasPerformed()) {
    tgt.setOccurrence($J.context('40_N').getVersionConvertor_40_N().convertType(src.getPerformed()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "occurrence");
  let occurrenceUrl = CrossVersionElements40_N.url("Procedure", "5.0", "occurrence");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(occurrenceUrl, "equals", e.getUrl()));
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$1(src.getRecorder()));
  }
  if (src.hasAsserter()) {
    tgt.setReported(Reference40_N.convertReference$1(src.getAsserter()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "reported");
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(convertProcedurePerformerComponent$1(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getBodySite())) {
    tgt.addBodyStructure(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  if (src.hasOutcome()) {
    tgt.addOutcome(CodeableConcept40_N.convertChoiceToCodeableReference(src.getOutcome()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_PROCEDURE_OUTCOME))) {
    tgt.addOutcome(CodeableConcept40_N.convertChoiceToCodeableReference(ext.getValue()));
  }
  for (let t of $J.iter(src.getReport())) {
    tgt.addReport(Reference40_N.convertReference$1(t));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getComplication(), src.getComplicationDetail(), tgt.getComplicationList());
  for (let t of $J.iter(src.getFollowUp())) {
    tgt.addFollowUp(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getFocalDevice())) {
    tgt.addFocalDevice(convertProcedureFocalDeviceComponent$1(t));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getUsedCode(), src.getUsedReference(), tgt.getUsedList());
  return tgt;
}

function convertProcedure$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Procedure');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Procedure", "4.0", ["instantiatesCanonical", "instantiatesUri"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Procedure", "instantiatesCanonical", "instantiatesUri");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "focus", "recorded", "supportingInfo");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertProcedureStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$2(src.getStatusReason()));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    if (!tgt.hasCategory()) {
      tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Procedure", "5.0", "category"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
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
  if (src.hasOccurrence()) {
    if ($J.isInstance(src.getOccurrence(), 'r6', 'Timing')) {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "occurrence");
    } else {
      tgt.setPerformed($J.context('40_N').getVersionConvertor_40_N().convertType(src.getOccurrence()));
    }
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$2(src.getRecorder()));
  }
  if (src.hasReportedReference()) {
    tgt.setAsserter(Reference40_N.convertReference$2(src.getReportedReference()));
  } else if (src.hasReported()) {
    tgt.addExtension(CrossVersionElements40_N.url("Procedure", "5.0", "reported"), $J.context('40_N').getVersionConvertor_40_N().convertType(src.getReported()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(convertProcedurePerformerComponent$2(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getBodyStructureList())) {
    tgt.addBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  for (let t of $J.iter(src.getOutcomeList())) {
    let outcome = CodeableConcept40_N.convertCodeableReferenceToChoice(t);
    if (outcome != null) {
      if ((!tgt.hasOutcome() && !tgt.hasExtension(VersionConvertorConstants.EXT_PROCEDURE_OUTCOME)) && ($J.isInstance(outcome, 'r4', 'CodeableConcept'))) {
        tgt.setOutcome($J.cast(outcome, 'r4', 'CodeableConcept'));
      } else {
        tgt.addExtension(VersionConvertorConstants.EXT_PROCEDURE_OUTCOME, outcome);
      }
    }
  }
  for (let t of $J.iter(src.getReportList())) {
    tgt.addReport(Reference40_N.convertReference$2(t));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getComplicationList(), tgt.getComplication(), tgt.getComplicationDetail());
  for (let t of $J.iter(src.getFollowUpList())) {
    tgt.addFollowUp(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getFocalDeviceList())) {
    tgt.addFocalDevice(convertProcedureFocalDeviceComponent$2(t));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getUsedList(), tgt.getUsedCode(), tgt.getUsedReference());
  return tgt;
}

function convertProcedure(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Procedure'))) {
    return convertProcedure$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Procedure'))) {
    return convertProcedure$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProcedure for ' + $J.describeArgs(a));
}
function convertProcedureStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.EventStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preparation":
        tgt.setValue("preparation");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "stopped":
        tgt.setValue("stopped");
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

function convertProcedureStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Procedure.ProcedureStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preparation":
        tgt.setValue("preparation");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "stopped":
        tgt.setValue("stopped");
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

function convertProcedureStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertProcedureStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertProcedureStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProcedureStatus for ' + $J.describeArgs(a));
}
function convertProcedurePerformerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Procedure.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("Procedure.performer", "5.0", "period"));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Procedure.performer", "5.0", "period");
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$1(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$1(src.getActor()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$1(src.getOnBehalfOf()));
  }
  return tgt;
}

function convertProcedurePerformerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Procedure.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Procedure.performer", tgt.getExtension(), "5.0", "period");
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$2(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$2(src.getActor()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$2(src.getOnBehalfOf()));
  }
  return tgt;
}

function convertProcedurePerformerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Procedure.performer'))) {
    return convertProcedurePerformerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Procedure.performer'))) {
    return convertProcedurePerformerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProcedurePerformerComponent for ' + $J.describeArgs(a));
}
function convertProcedureFocalDeviceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Procedure.focalDevice');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAction()) {
    tgt.setAction(CodeableConcept40_N.convertCodeableConcept$1(src.getAction()));
  }
  if (src.hasManipulated()) {
    tgt.setManipulated(Reference40_N.convertReference$1(src.getManipulated()));
  }
  return tgt;
}

function convertProcedureFocalDeviceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Procedure.focalDevice');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAction()) {
    tgt.setAction(CodeableConcept40_N.convertCodeableConcept$2(src.getAction()));
  }
  if (src.hasManipulated()) {
    tgt.setManipulated(Reference40_N.convertReference$2(src.getManipulated()));
  }
  return tgt;
}

function convertProcedureFocalDeviceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Procedure.focalDevice'))) {
    return convertProcedureFocalDeviceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Procedure.focalDevice'))) {
    return convertProcedureFocalDeviceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProcedureFocalDeviceComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertProcedure,
  convertProcedure$1,
  convertProcedure$2,
  convertProcedureStatus,
  convertProcedureStatus$1,
  convertProcedureStatus$2,
  convertProcedurePerformerComponent,
  convertProcedurePerformerComponent$1,
  convertProcedurePerformerComponent$2,
  convertProcedureFocalDeviceComponent,
  convertProcedureFocalDeviceComponent$1,
  convertProcedureFocalDeviceComponent$2
});
