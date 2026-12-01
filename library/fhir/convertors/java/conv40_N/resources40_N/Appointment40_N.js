//
// Generated from conv40_N/resources40_N/Appointment40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const PositiveInt40_N = require('../datatypes40_N/primitive40_N/PositiveInt40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const PARTICIPANT_REQUIRED_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Appointment.participant.required";

function isTextOnly(cr) {
  let c = cr.getConcept();
  return (((((!cr.hasReference() && !cr.hasId()) && !cr.hasExtension()) && c.hasText()) && !c.hasCoding()) && !c.hasId()) && !c.hasExtension();
}

function convertAppointment$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Appointment');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Appointment", "5.0", ["patientInstruction", "class", "replaces", "virtualService", "previousAppointment", "originatingAppointment", "account", "cancellationDate", "subject", "recurrenceId", "occurrenceChanged", "recurrenceTemplate", "priority"], CrossVersionElements40_N.urls("Appointment", "6.0", [], CrossVersionElements40_N.url("Appointment", "5.0", "note"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "class", "replaces", "virtualService", "previousAppointment", "originatingAppointment", "account", "cancellationDate", "subject", "recurrenceId", "occurrenceChanged", "recurrenceTemplate", "priority");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Appointment", tgt.getExtension(), "priority");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(convertAppointmentStatus$1(src.getStatusElement()));
  }
  if (src.hasCancelationReason()) {
    tgt.setCancellationReason(CodeableConcept40_N.convertCodeableConcept$1(src.getCancelationReason()));
  }
  for (let t of $J.iter(src.getServiceCategory())) {
    tgt.addServiceCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getServiceType())) {
    tgt.addServiceType(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  for (let t of $J.iter(src.getSpecialty())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasAppointmentType()) {
    tgt.setAppointmentType(CodeableConcept40_N.convertCodeableConcept$1(src.getAppointmentType()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getSupportingInformation())) {
    tgt.addSupportingInformation(Reference40_N.convertReference$1(t));
  }
  if (src.hasStart()) {
    tgt.setStartElement(Instant40_N.convertInstant$1(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$1(src.getEndElement()));
  }
  if (src.hasMinutesDuration()) {
    tgt.setMinutesDurationElement(PositiveInt40_N.convertPositiveInt$1(src.getMinutesDurationElement()));
  }
  for (let t of $J.iter(src.getSlot())) {
    tgt.addSlot(Reference40_N.convertReference$1(t));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasComment()) {
    tgt.getNoteFirstRep().setTextElement(MarkDown40_N.convertStringToMarkdown(src.getCommentElement()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "note");
  if (src.hasPatientInstruction()) {
    tgt.addPatientInstruction().getConcept().setTextElement(String40_N.convertString$1(src.getPatientInstructionElement()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "patientInstruction");
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getParticipant())) {
    tgt.addParticipant(convertAppointmentParticipantComponent$1(t));
  }
  for (let t of $J.iter(src.getRequestedPeriod())) {
    tgt.addRequestedPeriod(Period40_N.convertPeriod$1(t));
  }
  return tgt;
}

function convertAppointment$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Appointment');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Appointment", "4.0", ["priority"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Appointment", "priority");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "class", "replaces", "virtualService", "previousAppointment", "originatingAppointment", "account", "cancellationDate", "subject", "recurrenceId", "occurrenceChanged", "recurrenceTemplate", "priority");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(convertAppointmentStatus$2(src.getStatusElement()));
  }
  if (src.hasCancellationReason()) {
    tgt.setCancelationReason(CodeableConcept40_N.convertCodeableConcept$2(src.getCancellationReason()));
  }
  for (let t of $J.iter(src.getServiceCategoryList())) {
    tgt.addServiceCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getServiceTypeList())) {
    tgt.addServiceType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  for (let t of $J.iter(src.getSpecialtyList())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasAppointmentType()) {
    tgt.setAppointmentType(CodeableConcept40_N.convertCodeableConcept$2(src.getAppointmentType()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getSupportingInformationList())) {
    tgt.addSupportingInformation(Reference40_N.convertReference$2(t));
  }
  if (src.hasStart()) {
    tgt.setStartElement(Instant40_N.convertInstant$2(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$2(src.getEndElement()));
  }
  if (src.hasMinutesDuration()) {
    tgt.setMinutesDurationElement(PositiveInt40_N.convertPositiveInt$2(src.getMinutesDurationElement()));
  }
  for (let t of $J.iter(src.getSlotList())) {
    tgt.addSlot(Reference40_N.convertReference$2(t));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    if ((((($J.same(t, $J.m(src.getNoteList(), "get", 0))) && !t.hasAuthor()) && !t.hasTime()) && !t.hasId()) && !t.hasExtension()) {
      tgt.setCommentElement(String40_N.convertString$2(t.getTextElement()));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Appointment", "5.0", "note"), Annotation40_N.convertAnnotation$2(t));
    }
  }
  if (($J.m(src.getPatientInstructionList(), "size") === 1) && isTextOnly(src.getPatientInstructionFirstRep())) {
    tgt.setPatientInstructionElement(String40_N.convertString$2(src.getPatientInstructionFirstRep().getConcept().getTextElement()));
  } else {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "patientInstruction");
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getParticipantList())) {
    tgt.addParticipant(convertAppointmentParticipantComponent$2(t));
  }
  for (let t of $J.iter(src.getRequestedPeriodList())) {
    tgt.addRequestedPeriod(Period40_N.convertPeriod$2(t));
  }
  return tgt;
}

function convertAppointment(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Appointment'))) {
    return convertAppointment$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Appointment'))) {
    return convertAppointment$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAppointment for ' + $J.describeArgs(a));
}
function convertAppointmentPriorityToR5(priority) {
  return null;
}

function convertAppointmentPriorityFromR5(priority) {
  return 0;
}

function convertAppointmentStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Appointment.AppointmentStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposed":
        tgt.setValue("proposed");
        break;
      case "pending":
        tgt.setValue("pending");
        break;
      case "booked":
        tgt.setValue("booked");
        break;
      case "arrived":
        tgt.setValue("arrived");
        break;
      case "fulfilled":
        tgt.setValue("fulfilled");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "noshow":
        tgt.setValue("noshow");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "checked-in":
        tgt.setValue("checked-in");
        break;
      case "waitlist":
        tgt.setValue("waitlist");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAppointmentStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Appointment.AppointmentStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposed":
        tgt.setValue("proposed");
        break;
      case "pending":
        tgt.setValue("pending");
        break;
      case "booked":
        tgt.setValue("booked");
        break;
      case "arrived":
        tgt.setValue("arrived");
        break;
      case "fulfilled":
        tgt.setValue("fulfilled");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "noshow":
        tgt.setValue("noshow");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "checked-in":
        tgt.setValue("checked-in");
        break;
      case "waitlist":
        tgt.setValue("waitlist");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAppointmentStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAppointmentStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAppointmentStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAppointmentStatus for ' + $J.describeArgs(a));
}
function convertAppointmentParticipantComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Appointment.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$1(src.getActor()));
  }
  if (src.hasRequired()) {
    tgt.setRequiredElement(convertParticipantRequired$1(src.getRequiredElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(convertParticipationStatus$1(src.getStatusElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertAppointmentParticipantComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Appointment.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$2(src.getActor()));
  }
  if (src.hasRequired()) {
    tgt.setRequiredElement(convertParticipantRequired$2(src.getRequiredElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(convertParticipationStatus$2(src.getStatusElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertAppointmentParticipantComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Appointment.participant'))) {
    return convertAppointmentParticipantComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Appointment.participant'))) {
    return convertAppointmentParticipantComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAppointmentParticipantComponent for ' + $J.describeArgs(a));
}
function convertParticipantRequired$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.prim('r6', 'boolean');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "required":
        tgt.setValue(true);
        break;
      case "optional":
        tgt.setValue(false);
        break;
      case "information-only":
        tgt.setValue(false);
        tgt.addExtension(PARTICIPANT_REQUIRED_EXTENSION_URL, $J.prim('r6', 'code', "information-only"));
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertParticipantRequired$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Appointment.ParticipantRequired');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, PARTICIPANT_REQUIRED_EXTENSION_URL);
  if (src.hasExtension(PARTICIPANT_REQUIRED_EXTENSION_URL)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.r4.model.Appointment.ParticipantRequired', src.getExtensionByUrl(PARTICIPANT_REQUIRED_EXTENSION_URL).getValue().primitiveValue()));
  } else if (!src.hasValue()) {
    // (nothing - as in the Java)
  } else if (src.getValue()) {
    tgt.setValue("required");
  } else {
    tgt.setValue("optional");
  }
  return tgt;
}

function convertParticipantRequired(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BooleanType'))) {
    return convertParticipantRequired$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertParticipantRequired$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParticipantRequired for ' + $J.describeArgs(a));
}
function convertParticipationStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Appointment.ParticipationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "accepted":
        tgt.setValue("accepted");
        break;
      case "declined":
        tgt.setValue("declined");
        break;
      case "tentative":
        tgt.setValue("tentative");
        break;
      case "needs-action":
        tgt.setValue("needs-action");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertParticipationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Appointment.ParticipationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "accepted":
        tgt.setValue("accepted");
        break;
      case "declined":
        tgt.setValue("declined");
        break;
      case "tentative":
        tgt.setValue("tentative");
        break;
      case "needs-action":
        tgt.setValue("needs-action");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertParticipationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertParticipationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertParticipationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParticipationStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  PARTICIPANT_REQUIRED_EXTENSION_URL,
  isTextOnly,
  convertAppointment,
  convertAppointment$1,
  convertAppointment$2,
  convertAppointmentPriorityToR5,
  convertAppointmentPriorityFromR5,
  convertAppointmentStatus,
  convertAppointmentStatus$1,
  convertAppointmentStatus$2,
  convertAppointmentParticipantComponent,
  convertAppointmentParticipantComponent$1,
  convertAppointmentParticipantComponent$2,
  convertParticipantRequired,
  convertParticipantRequired$1,
  convertParticipantRequired$2,
  convertParticipationStatus,
  convertParticipationStatus$1,
  convertParticipationStatus$2
});
