//
// Generated from conv40_N/resources40_N/MedicationDispense40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const DosageDetails40_N = require('../datatypes40_N/special40_N/DosageDetails40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');


function convertMedicationDispense$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationDispense');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "MedicationDispense", tgt.getExtension(), "detectedIssue");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationDispense", "5.0", ["basedOn", "statusChanged", "recorded"], CrossVersionElements40_N.urls("MedicationDispense", "6.0", ["fillNumber", "doseAdministrationAid"], CrossVersionElements40_N.url("MedicationDispense", "5.0", "category"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "basedOn", "statusChanged", "recorded");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "fillNumber", "doseAdministrationAid");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertMedicationStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setNotPerformedReason(CodeableConcept40_N.convertChoiceToCodeableReference(src.getStatusReason()));
  }
  if (src.hasCategory()) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept(src.getCategory()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "category");
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertChoiceToCodeableReference(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference(src.getSubject()));
  }
  if (src.hasContext()) {
    tgt.setEncounter(Reference40_N.convertReference(src.getContext()));
  }
  for (let t of $J.iter(src.getSupportingInformation())) {
    tgt.addSupportingInformation(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(convertMedicationDispensePerformerComponent(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference(src.getLocation()));
  }
  for (let t of $J.iter(src.getAuthorizingPrescription())) {
    tgt.addAuthorizingPrescription(Reference40_N.convertReference(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getQuantity()));
  }
  if (src.hasDaysSupply()) {
    tgt.setDaysSupply(SimpleQuantity40_N.convertSimpleQuantity(src.getDaysSupply()));
  }
  if (src.hasWhenPrepared()) {
    tgt.setWhenPreparedElement(DateTime40_N.convertDateTime(src.getWhenPreparedElement()));
  }
  if (src.hasWhenHandedOver()) {
    tgt.setWhenHandedOverElement(DateTime40_N.convertDateTime(src.getWhenHandedOverElement()));
  }
  if (src.hasDestination()) {
    tgt.setDestination(Reference40_N.convertReference(src.getDestination()));
  }
  for (let t of $J.iter(src.getReceiver())) {
    tgt.addReceiver(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation(t));
  }
  DosageDetails40_N.convertDosages(src.getDosageInstruction(), src.getExtension(), tgt.getExtension(), "MedicationDispense.dosageInstruction", tgt.getDosageInstruction());
  if (src.hasSubstitution()) {
    tgt.setSubstitution(convertMedicationDispenseSubstitutionComponent(src.getSubstitution()));
  }
  for (let t of $J.iter(src.getEventHistory())) {
    tgt.addEventHistory(Reference40_N.convertReference(t));
  }
  return tgt;
}

function convertMedicationDispense$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationDispense');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationDispense", "4.0", ["detectedIssue"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "MedicationDispense", "detectedIssue");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "basedOn", "statusChanged", "recorded");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "fillNumber", "doseAdministrationAid");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasNotPerformedReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getNotPerformedReason()));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    if (!tgt.hasCategory()) {
      tgt.setCategory(CodeableConcept40_N.convertCodeableConcept(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationDispense", "5.0", "category"), CodeableConcept40_N.convertCodeableConcept(t));
    }
  }
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setContext(Reference40_N.convertReference(src.getEncounter()));
  }
  for (let t of $J.iter(src.getSupportingInformationList())) {
    tgt.addSupportingInformation(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(convertMedicationDispensePerformerComponent(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference(src.getLocation()));
  }
  for (let t of $J.iter(src.getAuthorizingPrescriptionList())) {
    tgt.addAuthorizingPrescription(Reference40_N.convertReference(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getQuantity()));
  }
  if (src.hasDaysSupply()) {
    tgt.setDaysSupply(SimpleQuantity40_N.convertSimpleQuantity(src.getDaysSupply()));
  }
  if (src.hasWhenPrepared()) {
    tgt.setWhenPreparedElement(DateTime40_N.convertDateTime(src.getWhenPreparedElement()));
  }
  if (src.hasWhenHandedOver()) {
    tgt.setWhenHandedOverElement(DateTime40_N.convertDateTime(src.getWhenHandedOverElement()));
  }
  if (src.hasDestination()) {
    tgt.setDestination(Reference40_N.convertReference(src.getDestination()));
  }
  for (let t of $J.iter(src.getReceiverList())) {
    tgt.addReceiver(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation(t));
  }
  if (src.hasDosageInstruction()) {
    DosageDetails40_N.convertDosageDetails(src.getDosageInstruction(), "MedicationDispense.dosageInstruction", tgt.getDosageInstruction(), tgt.getExtension());
  }
  if (src.hasSubstitution()) {
    tgt.setSubstitution(convertMedicationDispenseSubstitutionComponent(src.getSubstitution()));
  }
  for (let t of $J.iter(src.getEventHistoryList())) {
    tgt.addEventHistory(Reference40_N.convertReference(t));
  }
  return tgt;
}

function convertMedicationDispense(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationDispense'))) {
    return convertMedicationDispense$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationDispense'))) {
    return convertMedicationDispense$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationDispense for ' + $J.describeArgs(a));
}
function convertStatus(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MedicationDispense.MedicationDispenseStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "declined":
        tgt.setValue("declined");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case null:
        tgt.setValue(null);
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "preparation":
        tgt.setValue("preparation");
        break;
      case "unfulfilled":
        tgt.setValue("stopped");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
    }
  }
  return tgt;
}

function convertMedicationStatus(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MedicationDispense.MedicationDispenseStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "declined":
        tgt.setValue("declined");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case null:
        tgt.setValue(null);
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "preparation":
        tgt.setValue("preparation");
        break;
      case "stopped":
        tgt.setValue("unfulfilled");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
    }
  }
  return tgt;
}

function convertMedicationDispensePerformerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationDispense.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference(src.getActor()));
  }
  return tgt;
}

function convertMedicationDispensePerformerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationDispense.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference(src.getActor()));
  }
  return tgt;
}

function convertMedicationDispensePerformerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationDispense.performer'))) {
    return convertMedicationDispensePerformerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationDispense.performer'))) {
    return convertMedicationDispensePerformerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationDispensePerformerComponent for ' + $J.describeArgs(a));
}
function convertMedicationDispenseSubstitutionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationDispense.substitution');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasWasSubstituted()) {
    tgt.setWasSubstitutedElement(Boolean40_N.convertBoolean(src.getWasSubstitutedElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
  }
  for (let t of $J.iter(src.getReason())) {
    tgt.addReason(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getResponsibleParty())) {
    if (!tgt.hasResponsibleParty()) {
      tgt.setResponsibleParty(Reference40_N.convertReference(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationDispense.substitution", "4.0", "responsibleParty"), Reference40_N.convertReference(t));
    }
  }
  return tgt;
}

function convertMedicationDispenseSubstitutionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationDispense.substitution');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasWasSubstituted()) {
    tgt.setWasSubstitutedElement(Boolean40_N.convertBoolean(src.getWasSubstitutedElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
  }
  for (let t of $J.iter(src.getReasonList())) {
    tgt.addReason(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasResponsibleParty()) {
    tgt.addResponsibleParty(Reference40_N.convertReference(src.getResponsibleParty()));
  }
  let rp = CrossVersionElements40_N.url("MedicationDispense.substitution", "4.0", "responsibleParty");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(rp, "equals", e.getUrl()));
  for (let e of $J.iter(src.getExtensionsByUrl(rp))) {
    tgt.addResponsibleParty(Reference40_N.convertReference($J.cast(e.getValue(), 'r6', 'Reference')));
  }
  return tgt;
}

function convertMedicationDispenseSubstitutionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationDispense.substitution'))) {
    return convertMedicationDispenseSubstitutionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationDispense.substitution'))) {
    return convertMedicationDispenseSubstitutionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationDispenseSubstitutionComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMedicationDispense,
  convertStatus,
  convertMedicationStatus,
  convertMedicationDispensePerformerComponent,
  convertMedicationDispenseSubstitutionComponent
});
