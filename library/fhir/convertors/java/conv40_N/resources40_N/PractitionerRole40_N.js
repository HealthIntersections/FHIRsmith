//
// Generated from conv40_N/resources40_N/PractitionerRole40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Availability40_N = require('../datatypes40_N/general40_N/Availability40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const ExtendedContactDetail40_N = require('../datatypes40_N/general40_N/ExtendedContactDetail40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const CONTACT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-PractitionerRole.contact";
const AVAILABILITY_PERIOD_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-PractitionerRole.availability.period";
const AVAILABILITY_EXCEPTIONS_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-PractitionerRole.availabilityExceptions";

function convertPractitionerRole$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PractitionerRole');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("PractitionerRole", "5.0", ["characteristic", "communication"], CrossVersionElements40_N.urls("PractitionerRole", "6.0", ["display"], CONTACT_EXTENSION_URL, AVAILABILITY_PERIOD_EXTENSION_URL)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "characteristic", "communication");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "display");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasPractitioner()) {
    tgt.setPractitioner(Reference40_N.convertReference$1(src.getPractitioner()));
  }
  if (src.hasOrganization()) {
    tgt.setOrganization(Reference40_N.convertReference$1(src.getOrganization()));
  }
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getSpecialty())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getLocation())) {
    tgt.addLocation(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getHealthcareService())) {
    tgt.addHealthcareService(Reference40_N.convertReference$1(t));
  }
  ExtendedContactDetail40_N.convertContacts$2(src.getTelecom(), src.getExtension(), CONTACT_EXTENSION_URL, (...a) => tgt.addContact(...a));
  for (let t of $J.iter(src.getAvailableTime())) {
    tgt.getAvailability().addAvailableTime(Availability40_N.convertAvailableTime$1(t, "availableStartTime", "availableEndTime"));
  }
  for (let t of $J.iter(src.getNotAvailable())) {
    tgt.getAvailability().addNotAvailableTime(Availability40_N.convertNotAvailable$1(t));
  }
  if (src.hasExtension(AVAILABILITY_PERIOD_EXTENSION_URL)) {
    tgt.getAvailability().setPeriod(Period40_N.convertPeriod$1($J.cast(src.getExtensionByUrl(AVAILABILITY_PERIOD_EXTENSION_URL).getValue(), 'r4', 'Period')));
  }
  if (src.hasAvailabilityExceptions()) {
    tgt.addExtension(AVAILABILITY_EXCEPTIONS_EXTENSION_URL, String40_N.convertString$1(src.getAvailabilityExceptionsElement()));
  }
  for (let t of $J.iter(src.getEndpoint())) {
    tgt.addEndpoint(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertPractitionerRole$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PractitionerRole');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, AVAILABILITY_EXCEPTIONS_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "characteristic", "communication");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "display");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasPractitioner()) {
    tgt.setPractitioner(Reference40_N.convertReference$2(src.getPractitioner()));
  }
  if (src.hasOrganization()) {
    tgt.setOrganization(Reference40_N.convertReference$2(src.getOrganization()));
  }
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getSpecialtyList())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getLocationList())) {
    tgt.addLocation(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getHealthcareServiceList())) {
    tgt.addHealthcareService(Reference40_N.convertReference$2(t));
  }
  ExtendedContactDetail40_N.convertContacts$1(src.getContactList(), tgt.getTelecom(), tgt.getExtension(), CONTACT_EXTENSION_URL);
  if (src.hasAvailability()) {
    for (let t of $J.iter(src.getAvailability().getAvailableTimeList())) {
      Availability40_N.convertAvailableTime$2(t, tgt.addAvailableTime(), "availableStartTime", "availableEndTime");
    }
    for (let t of $J.iter(src.getAvailability().getNotAvailableTimeList())) {
      Availability40_N.convertNotAvailable$2(t, tgt.addNotAvailable());
    }
    if (src.getAvailability().hasPeriod()) {
      tgt.addExtension(AVAILABILITY_PERIOD_EXTENSION_URL, Period40_N.convertPeriod$2(src.getAvailability().getPeriod()));
    }
  }
  if (src.hasExtension(AVAILABILITY_EXCEPTIONS_EXTENSION_URL)) {
    tgt.setAvailabilityExceptionsElement(String40_N.convertString$2($J.cast(src.getExtensionByUrl(AVAILABILITY_EXCEPTIONS_EXTENSION_URL).getValue(), 'r6', 'StringType')));
  }
  for (let t of $J.iter(src.getEndpointList())) {
    tgt.addEndpoint(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertPractitionerRole(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PractitionerRole'))) {
    return convertPractitionerRole$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PractitionerRole'))) {
    return convertPractitionerRole$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPractitionerRole for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  CONTACT_EXTENSION_URL,
  AVAILABILITY_PERIOD_EXTENSION_URL,
  AVAILABILITY_EXCEPTIONS_EXTENSION_URL,
  convertPractitionerRole,
  convertPractitionerRole$1,
  convertPractitionerRole$2
});
