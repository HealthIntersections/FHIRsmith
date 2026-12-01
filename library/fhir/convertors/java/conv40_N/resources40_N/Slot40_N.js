//
// Generated from conv40_N/resources40_N/Slot40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertSlot$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Slot');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Slot", "5.0", [], CrossVersionElements40_N.urls("Slot", "6.0", [], "http://hl7.org/fhir/5.0/StructureDefinition/extension-Slot.appointmentType")));
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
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
    tgt.addAppointmentType(CodeableConcept40_N.convertCodeableConcept$1(src.getAppointmentType()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Slot.appointmentType"))) {
    tgt.addAppointmentType(CodeableConcept40_N.convertCodeableConcept$1($J.cast(ext.getValue(), 'r4', 'CodeableConcept')));
  }
  if (src.hasSchedule()) {
    tgt.setSchedule(Reference40_N.convertReference$1(src.getSchedule()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertSlotStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStart()) {
    tgt.setStartElement(Instant40_N.convertInstant$1(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$1(src.getEndElement()));
  }
  if (src.hasOverbooked()) {
    tgt.setOverbookedElement(Boolean40_N.convertBoolean$1(src.getOverbookedElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$1(src.getCommentElement()));
  }
  return tgt;
}

function convertSlot$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Slot');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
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
  for (let t of $J.iter(src.getAppointmentTypeList())) {
    if (!tgt.hasAppointmentType()) {
      tgt.setAppointmentType(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension("http://hl7.org/fhir/5.0/StructureDefinition/extension-Slot.appointmentType", CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  if (src.hasSchedule()) {
    tgt.setSchedule(Reference40_N.convertReference$2(src.getSchedule()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertSlotStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStart()) {
    tgt.setStartElement(Instant40_N.convertInstant$2(src.getStartElement()));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$2(src.getEndElement()));
  }
  if (src.hasOverbooked()) {
    tgt.setOverbookedElement(Boolean40_N.convertBoolean$2(src.getOverbookedElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  return tgt;
}

function convertSlot(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Slot'))) {
    return convertSlot$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Slot'))) {
    return convertSlot$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSlot for ' + $J.describeArgs(a));
}
function convertSlotStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Slot.SlotStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "busy":
        tgt.setValue("busy");
        break;
      case "free":
        tgt.setValue("free");
        break;
      case "busy-unavailable":
        tgt.setValue("busy-unavailable");
        break;
      case "busy-tentative":
        tgt.setValue("busy-tentative");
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

function convertSlotStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Slot.SlotStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "busy":
        tgt.setValue("busy");
        break;
      case "free":
        tgt.setValue("free");
        break;
      case "busy-unavailable":
        tgt.setValue("busy-unavailable");
        break;
      case "busy-tentative":
        tgt.setValue("busy-tentative");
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

function convertSlotStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSlotStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSlotStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSlotStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertSlot,
  convertSlot$1,
  convertSlot$2,
  convertSlotStatus,
  convertSlotStatus$1,
  convertSlotStatus$2
});
