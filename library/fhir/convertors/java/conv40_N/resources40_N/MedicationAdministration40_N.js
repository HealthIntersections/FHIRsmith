//
// Generated from conv40_N/resources40_N/MedicationAdministration40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertMedicationAdministration$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationAdministration');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "MedicationAdministration", tgt.getExtension(), "instantiates");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationAdministration", "5.0", ["basedOn", "recorded", "isSubPotent", "subPotentReason"], CrossVersionElements40_N.urls("MedicationAdministration", "6.0", [], CrossVersionElements40_N.url("MedicationAdministration", "5.0", "category"), CrossVersionElements40_N.url("MedicationAdministration", "6.0", "occurrence"), CrossVersionElements40_N.url("MedicationAdministration", "5.0", "device"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "basedOn", "recorded", "isSubPotent", "subPotentReason");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertMedicationAdministrationStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getStatusReason())) {
    tgt.addStatusReason(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasCategory()) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "category");
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertChoiceToCodeableReference(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasContext()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getContext()));
  }
  for (let t of $J.iter(src.getSupportingInformation())) {
    tgt.addSupportingInformation(Reference40_N.convertReference$1(t));
  }
  if (src.hasEffective()) {
    tgt.setOccurrence($J.context('40_N').getVersionConvertor_40_N().convertType(src.getEffective()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "occurrence");
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(convertMedicationAdministrationPerformerComponent$1(t));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$1(src.getRequest()));
  }
  for (let t of $J.iter(src.getDevice())) {
    tgt.addDevice(Reference40_N.convertReferenceToCodeableReference(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "device");
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  if (src.hasDosage()) {
    tgt.setDosage(convertMedicationAdministrationDosageComponent$1(src.getDosage()));
  }
  for (let t of $J.iter(src.getEventHistory())) {
    tgt.addEventHistory(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertMedicationAdministration$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationAdministration');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationAdministration", "4.0", ["instantiates"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "MedicationAdministration", "instantiates");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "basedOn", "recorded", "isSubPotent", "subPotentReason");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertMedicationAdministrationStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getStatusReasonList())) {
    tgt.addStatusReason(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    if (!tgt.hasCategory()) {
      tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationAdministration", "5.0", "category"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setContext(Reference40_N.convertReference$2(src.getEncounter()));
  }
  for (let t of $J.iter(src.getSupportingInformationList())) {
    tgt.addSupportingInformation(Reference40_N.convertReference$2(t));
  }
  if (src.hasOccurrenceDateTimeType() || src.hasOccurrencePeriod()) {
    tgt.setEffective($J.context('40_N').getVersionConvertor_40_N().convertType(src.getOccurrence()));
  } else if (src.hasOccurrence()) {
    tgt.addExtension(CrossVersionElements40_N.url("MedicationAdministration", "6.0", "occurrence"), $J.context('40_N').getVersionConvertor_40_N().convertType(src.getOccurrence()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(convertMedicationAdministrationPerformerComponent$2(t));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$2(src.getRequest()));
  }
  for (let t of $J.iter(src.getDeviceList())) {
    if (((t.hasReference() && !t.hasConcept()) && !t.hasId()) && !t.hasExtension()) {
      tgt.addDevice(Reference40_N.convertReference$2(t.getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("MedicationAdministration", "5.0", "device"), t));
    }
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  if (src.hasDosage()) {
    tgt.setDosage(convertMedicationAdministrationDosageComponent$2(src.getDosage()));
  }
  for (let t of $J.iter(src.getEventHistoryList())) {
    tgt.addEventHistory(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertMedicationAdministration(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationAdministration'))) {
    return convertMedicationAdministration$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationAdministration'))) {
    return convertMedicationAdministration$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationAdministration for ' + $J.describeArgs(a));
}
function convertMedicationAdministrationStatus$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MedicationAdministration.MedicationAdministrationStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      case null:
        tgt.setValue(null);
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
    }
  }
  return tgt;
}

function convertMedicationAdministrationStatus$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MedicationAdministration.MedicationAdministrationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      case null:
        tgt.setValue(null);
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
    }
  }
  return tgt;
}

function convertMedicationAdministrationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMedicationAdministrationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMedicationAdministrationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationAdministrationStatus for ' + $J.describeArgs(a));
}
function convertMedicationAdministrationPerformerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationAdministration.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("MedicationAdministration.performer", "5.0", "actor"));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "MedicationAdministration.performer", "5.0", "actor");
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$1(src.getFunction()));
  }
  if (src.hasActor() && !tgt.hasActor()) {
    tgt.setActor(Reference40_N.convertReferenceToCodeableReference(src.getActor()));
  }
  return tgt;
}

function convertMedicationAdministrationPerformerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationAdministration.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$2(src.getFunction()));
  }
  if (src.hasActor()) {
    if (src.getActor().hasReference()) {
      tgt.setActor(Reference40_N.convertReference$2(src.getActor().getReference()));
    }
    if ((src.getActor().hasConcept() || src.getActor().hasId()) || src.getActor().hasExtension()) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("MedicationAdministration.performer", "5.0", "actor"), src.getActor()));
    }
  }
  return tgt;
}

function convertMedicationAdministrationPerformerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationAdministration.performer'))) {
    return convertMedicationAdministrationPerformerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationAdministration.performer'))) {
    return convertMedicationAdministrationPerformerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationAdministrationPerformerComponent for ' + $J.describeArgs(a));
}
function convertMedicationAdministrationDosageComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationAdministration.dosage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$1(src.getTextElement()));
  }
  if (src.hasSite()) {
    tgt.setSite(CodeableConcept40_N.convertCodeableConcept$1(src.getSite()));
  }
  if (src.hasRoute()) {
    tgt.setRoute(CodeableConcept40_N.convertCodeableConcept$1(src.getRoute()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$1(src.getMethod()));
  }
  if (src.hasDose()) {
    tgt.setDose(SimpleQuantity40_N.convertSimpleQuantity$1(src.getDose()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "rate", tgt, tgt.getExtension());
  return tgt;
}

function convertMedicationAdministrationDosageComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationAdministration.dosage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  if (src.hasSite()) {
    tgt.setSite(CodeableConcept40_N.convertCodeableConcept$2(src.getSite()));
  }
  if (src.hasRoute()) {
    tgt.setRoute(CodeableConcept40_N.convertCodeableConcept$2(src.getRoute()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$2(src.getMethod()));
  }
  if (src.hasDose()) {
    tgt.setDose(SimpleQuantity40_N.convertSimpleQuantity$2(src.getDose()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "rate", tgt, tgt.getExtension());
  return tgt;
}

function convertMedicationAdministrationDosageComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationAdministration.dosage'))) {
    return convertMedicationAdministrationDosageComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationAdministration.dosage'))) {
    return convertMedicationAdministrationDosageComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationAdministrationDosageComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMedicationAdministration,
  convertMedicationAdministration$1,
  convertMedicationAdministration$2,
  convertMedicationAdministrationStatus,
  convertMedicationAdministrationStatus$1,
  convertMedicationAdministrationStatus$2,
  convertMedicationAdministrationPerformerComponent,
  convertMedicationAdministrationPerformerComponent$1,
  convertMedicationAdministrationPerformerComponent$2,
  convertMedicationAdministrationDosageComponent,
  convertMedicationAdministrationDosageComponent$1,
  convertMedicationAdministrationDosageComponent$2
});
