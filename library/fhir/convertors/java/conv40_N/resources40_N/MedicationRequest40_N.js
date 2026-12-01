//
// Generated from conv40_N/resources40_N/MedicationRequest40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const Duration40_N = require('../datatypes40_N/general40_N/Duration40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const UnsignedInt40_N = require('../datatypes40_N/primitive40_N/UnsignedInt40_N');


function convertMedicationRequest$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationRequest');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "MedicationRequest", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri", "detectedIssue");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationRequest", "5.0", ["statusChanged", "device"], CrossVersionElements40_N.urls("MedicationRequest", "6.0", ["effectiveTiming"], CrossVersionElements40_N.url("MedicationRequest", "5.0", "informationSource"), CrossVersionElements40_N.url("MedicationRequest", "6.0", "isRecordOfRequest"), CrossVersionElements40_N.url("MedicationRequest", "5.0", "performer"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "statusChanged", "device");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "effectiveTiming");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertMedicationRequestStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$1(src.getStatusReason()));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR6Code(src.getIntentElement(), convertMedicationRequestIntent$1(src.getIntentElement()), src.fhirType(), "intent"));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR6Code(src.getPriorityElement(), convertMedicationRequestPriority$1(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean$1(src.getDoNotPerformElement()));
  }
  if (src.hasReportedBooleanType()) {
    tgt.setIsRecordOfRequestElement(Boolean40_N.convertBoolean$1(src.getReportedBooleanType()));
  }
  if (src.hasReportedReference()) {
    tgt.addInformationSource(Reference40_N.convertReference$1(src.getReportedReference()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "informationSource");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "isRecordOfRequest");
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertChoiceToCodeableReference(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  for (let t of $J.iter(src.getSupportingInformation())) {
    tgt.addSupportingInformation(Reference40_N.convertReference$1(t));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$1(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$1(src.getRequester()));
  }
  if (src.hasPerformer()) {
    tgt.addPerformer(Reference40_N.convertReference$1(src.getPerformer()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "performer");
  if (src.hasPerformerType()) {
    tgt.setPerformerType(CodeableConcept40_N.convertCodeableConcept$1(src.getPerformerType()));
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$1(src.getRecorder()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$1(src.getGroupIdentifier()));
  }
  if (src.hasCourseOfTherapyType()) {
    tgt.setCourseOfTherapyType(CodeableConcept40_N.convertCodeableConcept$1(src.getCourseOfTherapyType()));
  }
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  DosageDetails40_N.convertDosages(src.getDosageInstruction(), src.getExtension(), tgt.getExtension(), "MedicationRequest.dosageInstruction", tgt.getDosageInstruction());
  if (src.hasDispenseRequest()) {
    tgt.setDispenseRequest(convertMedicationRequestDispenseRequestComponent$1(src.getDispenseRequest()));
  }
  if (src.hasSubstitution()) {
    tgt.setSubstitution(convertMedicationRequestSubstitutionComponent$1(src.getSubstitution()));
  }
  if (src.hasPriorPrescription()) {
    tgt.setPriorPrescription(Reference40_N.convertReference$1(src.getPriorPrescription()));
  }
  for (let t of $J.iter(src.getEventHistory())) {
    tgt.addEventHistory(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertMedicationRequest$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationRequest", "4.0", ["instantiatesCanonical", "instantiatesUri", "detectedIssue"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "MedicationRequest", "instantiatesCanonical", "instantiatesUri", "detectedIssue");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "statusChanged", "device");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "effectiveTiming");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertMedicationRequestStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$2(src.getStatusReason()));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR4Code(src.getIntentElement(), convertMedicationRequestIntent$2(src.getIntentElement()), src.fhirType(), "intent"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR4Code(src.getPriorityElement(), convertMedicationRequestPriority$2(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean$2(src.getDoNotPerformElement()));
  }
  for (let t of $J.iter(src.getInformationSourceList())) {
    if (!tgt.hasReported()) {
      tgt.setReported(Reference40_N.convertReference$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationRequest", "5.0", "informationSource"), Reference40_N.convertReference$2(t));
    }
  }
  if (src.hasIsRecordOfRequest()) {
    if (!tgt.hasReported()) {
      tgt.setReported(Boolean40_N.convertBoolean$2(src.getIsRecordOfRequestElement()));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationRequest", "6.0", "isRecordOfRequest"), Boolean40_N.convertBoolean$2(src.getIsRecordOfRequestElement()));
    }
  }
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  for (let t of $J.iter(src.getSupportingInformationList())) {
    tgt.addSupportingInformation(Reference40_N.convertReference$2(t));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$2(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$2(src.getRequester()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    if (!tgt.hasPerformer()) {
      tgt.setPerformer(Reference40_N.convertReference$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationRequest", "5.0", "performer"), Reference40_N.convertReference$2(t));
    }
  }
  if (src.hasPerformerType()) {
    tgt.setPerformerType(CodeableConcept40_N.convertCodeableConcept$2(src.getPerformerType()));
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$2(src.getRecorder()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$2(src.getGroupIdentifier()));
  }
  if (src.hasCourseOfTherapyType()) {
    tgt.setCourseOfTherapyType(CodeableConcept40_N.convertCodeableConcept$2(src.getCourseOfTherapyType()));
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  if (src.hasDosageInstruction()) {
    DosageDetails40_N.convertDosageDetails(src.getDosageInstruction(), "MedicationRequest.dosageInstruction", tgt.getDosageInstruction(), tgt.getExtension());
  }
  if (src.hasDispenseRequest()) {
    tgt.setDispenseRequest(convertMedicationRequestDispenseRequestComponent$2(src.getDispenseRequest()));
  }
  if (src.hasSubstitution()) {
    tgt.setSubstitution(convertMedicationRequestSubstitutionComponent$2(src.getSubstitution()));
  }
  if (src.hasPriorPrescription()) {
    tgt.setPriorPrescription(Reference40_N.convertReference$2(src.getPriorPrescription()));
  }
  for (let t of $J.iter(src.getEventHistoryList())) {
    tgt.addEventHistory(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertMedicationRequest(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationRequest'))) {
    return convertMedicationRequest$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationRequest'))) {
    return convertMedicationRequest$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationRequest for ' + $J.describeArgs(a));
}
function convertMedicationRequestStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MedicationRequest.MedicationrequestStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      case "draft":
        tgt.setValue("draft");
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

function convertMedicationRequestStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MedicationRequest.MedicationRequestStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      case "draft":
        tgt.setValue("draft");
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

function convertMedicationRequestStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMedicationRequestStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMedicationRequestStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationRequestStatus for ' + $J.describeArgs(a));
}
function convertMedicationRequestIntent$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MedicationRequest.MedicationRequestIntent');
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
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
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

function convertMedicationRequestIntent$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MedicationRequest.MedicationRequestIntent');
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
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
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

function convertMedicationRequestIntent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMedicationRequestIntent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMedicationRequestIntent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationRequestIntent for ' + $J.describeArgs(a));
}
function convertMedicationRequestPriority$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMedicationRequestPriority$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MedicationRequest.MedicationRequestPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMedicationRequestPriority(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMedicationRequestPriority$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMedicationRequestPriority$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationRequestPriority for ' + $J.describeArgs(a));
}
function convertMedicationRequestDispenseRequestComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationRequest.dispenseRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("MedicationRequest.dispenseRequest", "5.0", ["dispenserInstruction", "doseAdministrationAid"], CrossVersionElements40_N.urls("MedicationRequest.dispenseRequest", "6.0", ["destination"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "dispenserInstruction", "doseAdministrationAid");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "destination");
  if (src.hasInitialFill()) {
    tgt.setInitialFill(convertMedicationRequestDispenseRequestInitialFillComponent$1(src.getInitialFill()));
  }
  if (src.hasDispenseInterval()) {
    tgt.setDispenseInterval(Duration40_N.convertDuration$1(src.getDispenseInterval()));
  }
  if (src.hasValidityPeriod()) {
    tgt.setValidityPeriod(Period40_N.convertPeriod$1(src.getValidityPeriod()));
  }
  if (src.hasNumberOfRepeatsAllowed()) {
    tgt.setNumberOfRepeatsAllowedElement(UnsignedInt40_N.convertUnsignedInt$1(src.getNumberOfRepeatsAllowedElement()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasExpectedSupplyDuration()) {
    tgt.setExpectedSupplyDuration(Duration40_N.convertDuration$1(src.getExpectedSupplyDuration()));
  }
  if (src.hasPerformer()) {
    tgt.setDispenser(Reference40_N.convertReference$1(src.getPerformer()));
  }
  return tgt;
}

function convertMedicationRequestDispenseRequestComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationRequest.dispenseRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "dispenserInstruction", "doseAdministrationAid");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "destination");
  if (src.hasInitialFill()) {
    tgt.setInitialFill(convertMedicationRequestDispenseRequestInitialFillComponent$2(src.getInitialFill()));
  }
  if (src.hasDispenseInterval()) {
    tgt.setDispenseInterval(Duration40_N.convertDuration$2(src.getDispenseInterval()));
  }
  if (src.hasValidityPeriod()) {
    tgt.setValidityPeriod(Period40_N.convertPeriod$2(src.getValidityPeriod()));
  }
  if (src.hasNumberOfRepeatsAllowed()) {
    tgt.setNumberOfRepeatsAllowedElement(UnsignedInt40_N.convertUnsignedInt$2(src.getNumberOfRepeatsAllowedElement()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasExpectedSupplyDuration()) {
    tgt.setExpectedSupplyDuration(Duration40_N.convertDuration$2(src.getExpectedSupplyDuration()));
  }
  if (src.hasDispenser()) {
    tgt.setPerformer(Reference40_N.convertReference$2(src.getDispenser()));
  }
  return tgt;
}

function convertMedicationRequestDispenseRequestComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationRequest.dispenseRequest'))) {
    return convertMedicationRequestDispenseRequestComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationRequest.dispenseRequest'))) {
    return convertMedicationRequestDispenseRequestComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationRequestDispenseRequestComponent for ' + $J.describeArgs(a));
}
function convertMedicationRequestDispenseRequestInitialFillComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationRequest.dispenseRequest.initialFill');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasDuration()) {
    tgt.setDuration(Duration40_N.convertDuration$1(src.getDuration()));
  }
  return tgt;
}

function convertMedicationRequestDispenseRequestInitialFillComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationRequest.dispenseRequest.initialFill');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasDuration()) {
    tgt.setDuration(Duration40_N.convertDuration$2(src.getDuration()));
  }
  return tgt;
}

function convertMedicationRequestDispenseRequestInitialFillComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationRequest.dispenseRequest.initialFill'))) {
    return convertMedicationRequestDispenseRequestInitialFillComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationRequest.dispenseRequest.initialFill'))) {
    return convertMedicationRequestDispenseRequestInitialFillComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationRequestDispenseRequestInitialFillComponent for ' + $J.describeArgs(a));
}
function convertMedicationRequestSubstitutionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationRequest.substitution');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "allowed", tgt, tgt.getExtension());
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$1(src.getReason()));
  }
  return tgt;
}

function convertMedicationRequestSubstitutionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationRequest.substitution');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "allowed", tgt, tgt.getExtension());
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$2(src.getReason()));
  }
  return tgt;
}

function convertMedicationRequestSubstitutionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationRequest.substitution'))) {
    return convertMedicationRequestSubstitutionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationRequest.substitution'))) {
    return convertMedicationRequestSubstitutionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationRequestSubstitutionComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMedicationRequest,
  convertMedicationRequest$1,
  convertMedicationRequest$2,
  convertMedicationRequestStatus,
  convertMedicationRequestStatus$1,
  convertMedicationRequestStatus$2,
  convertMedicationRequestIntent,
  convertMedicationRequestIntent$1,
  convertMedicationRequestIntent$2,
  convertMedicationRequestPriority,
  convertMedicationRequestPriority$1,
  convertMedicationRequestPriority$2,
  convertMedicationRequestDispenseRequestComponent,
  convertMedicationRequestDispenseRequestComponent$1,
  convertMedicationRequestDispenseRequestComponent$2,
  convertMedicationRequestDispenseRequestInitialFillComponent,
  convertMedicationRequestDispenseRequestInitialFillComponent$1,
  convertMedicationRequestDispenseRequestInitialFillComponent$2,
  convertMedicationRequestSubstitutionComponent,
  convertMedicationRequestSubstitutionComponent$1,
  convertMedicationRequestSubstitutionComponent$2
});
