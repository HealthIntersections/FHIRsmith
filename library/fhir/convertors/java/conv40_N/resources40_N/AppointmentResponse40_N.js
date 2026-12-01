//
// Generated from conv40_N/resources40_N/AppointmentResponse40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertAppointmentResponse$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AppointmentResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("AppointmentResponse", "5.0", ["occurrenceDate", "proposedNewTime", "recurrenceId", "recurring"], CrossVersionElements40_N.urls("AppointmentResponse", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "occurrenceDate", "proposedNewTime", "recurrenceId", "recurring");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasAppointment()) {
    tgt.setAppointment(Reference40_N.convertReference$1(src.getAppointment()));
  }
  if (src.hasStart()) {
    tgt.setStartElement(Instant40_N.convertInstant$1(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$1(src.getEndElement()));
  }
  for (let t of $J.iter(src.getParticipantType())) {
    tgt.addParticipantType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$1(src.getActor()));
  }
  if (src.hasParticipantStatus()) {
    tgt.setParticipantStatusElement(CrossVersionElements40_N.toR6Code(src.getParticipantStatusElement(), convertParticipantStatus$1(src.getParticipantStatusElement()), src.fhirType(), "participantStatus"));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertStringToMarkdown(src.getCommentElement()));
  }
  return tgt;
}

function convertAppointmentResponse$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AppointmentResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "occurrenceDate", "proposedNewTime", "recurrenceId", "recurring");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasAppointment()) {
    tgt.setAppointment(Reference40_N.convertReference$2(src.getAppointment()));
  }
  if (src.hasStart()) {
    tgt.setStartElement(Instant40_N.convertInstant$2(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$2(src.getEndElement()));
  }
  for (let t of $J.iter(src.getParticipantTypeList())) {
    tgt.addParticipantType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$2(src.getActor()));
  }
  if (src.hasParticipantStatus()) {
    tgt.setParticipantStatusElement(CrossVersionElements40_N.toR4Code(src.getParticipantStatusElement(), convertParticipantStatus$2(src.getParticipantStatusElement()), src.fhirType(), "participantStatus"));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  return tgt;
}

function convertAppointmentResponse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AppointmentResponse'))) {
    return convertAppointmentResponse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AppointmentResponse'))) {
    return convertAppointmentResponse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAppointmentResponse for ' + $J.describeArgs(a));
}
function convertParticipantStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.AppointmentResponse.AppointmentResponseStatus');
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

function convertParticipantStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.AppointmentResponse.ParticipantStatus');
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

function convertParticipantStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertParticipantStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertParticipantStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParticipantStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertAppointmentResponse,
  convertAppointmentResponse$1,
  convertAppointmentResponse$2,
  convertParticipantStatus,
  convertParticipantStatus$1,
  convertParticipantStatus$2
});
