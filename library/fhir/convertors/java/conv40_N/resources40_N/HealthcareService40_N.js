//
// Generated from conv40_N/resources40_N/HealthcareService40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Availability40_N = require('../datatypes40_N/general40_N/Availability40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const ExtendedContactDetail40_N = require('../datatypes40_N/general40_N/ExtendedContactDetail40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const AVAILABILITY_PERIOD_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-HealthcareService.availability.period";
const AVAILABILITY_EXCEPTIONS_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-HealthcareService.availabilityExceptions";
const CONTACT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-HealthcareService.contact";

function convertHealthcareService$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'HealthcareService');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("HealthcareService", "5.0", ["offeredIn"], CrossVersionElements40_N.urls("HealthcareService", "6.0", ["referralRequired"], CONTACT_EXTENSION_URL, AVAILABILITY_PERIOD_EXTENSION_URL)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "offeredIn");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "referralRequired");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  if (src.hasProvidedBy()) {
    tgt.setProvidedBy(Reference40_N.convertReference$1(src.getProvidedBy()));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getSpecialty())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getLocation())) {
    tgt.addLocation(Reference40_N.convertReference$1(t));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertStringToMarkdown(src.getCommentElement()));
  }
  if (src.hasExtraDetails()) {
    tgt.setExtraDetailsElement(MarkDown40_N.convertMarkdown$1(src.getExtraDetailsElement()));
  }
  if (src.hasPhoto()) {
    tgt.setPhoto(Attachment40_N.convertAttachment$1(src.getPhoto()));
  }
  ExtendedContactDetail40_N.convertContacts$2(src.getTelecom(), src.getExtension(), CONTACT_EXTENSION_URL, (...a) => tgt.addContact(...a));
  for (let t of $J.iter(src.getCoverageArea())) {
    tgt.addCoverageArea(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getServiceProvisionCode())) {
    tgt.addServiceProvisionCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getEligibility())) {
    tgt.addEligibility(convertHealthcareServiceEligibilityComponent$1(t));
  }
  for (let t of $J.iter(src.getProgram())) {
    tgt.addProgram(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getCharacteristic())) {
    tgt.addCharacteristic(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getCommunication())) {
    tgt.addCommunication(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getReferralMethod())) {
    tgt.addReferralMethod(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasAppointmentRequired()) {
    tgt.setAppointmentRequiredElement(Boolean40_N.convertBoolean$1(src.getAppointmentRequiredElement()));
  }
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

function convertHealthcareService$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'HealthcareService');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, AVAILABILITY_EXCEPTIONS_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "offeredIn");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "referralRequired");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  if (src.hasProvidedBy()) {
    tgt.setProvidedBy(Reference40_N.convertReference$2(src.getProvidedBy()));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getSpecialtyList())) {
    tgt.addSpecialty(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getLocationList())) {
    tgt.addLocation(Reference40_N.convertReference$2(t));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  if (src.hasExtraDetails()) {
    tgt.setExtraDetailsElement(MarkDown40_N.convertMarkdown$2(src.getExtraDetailsElement()));
  }
  if (src.hasPhoto()) {
    tgt.setPhoto(Attachment40_N.convertAttachment$2(src.getPhoto()));
  }
  ExtendedContactDetail40_N.convertContacts$1(src.getContactList(), tgt.getTelecom(), tgt.getExtension(), CONTACT_EXTENSION_URL);
  for (let t of $J.iter(src.getCoverageAreaList())) {
    tgt.addCoverageArea(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getServiceProvisionCodeList())) {
    tgt.addServiceProvisionCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getEligibilityList())) {
    tgt.addEligibility(convertHealthcareServiceEligibilityComponent$2(t));
  }
  for (let t of $J.iter(src.getProgramList())) {
    tgt.addProgram(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getCharacteristicList())) {
    tgt.addCharacteristic(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getCommunicationList())) {
    tgt.addCommunication(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getReferralMethodList())) {
    tgt.addReferralMethod(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasAppointmentRequired()) {
    tgt.setAppointmentRequiredElement(Boolean40_N.convertBoolean$2(src.getAppointmentRequiredElement()));
  }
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

function convertHealthcareService(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'HealthcareService'))) {
    return convertHealthcareService$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'HealthcareService'))) {
    return convertHealthcareService$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertHealthcareService for ' + $J.describeArgs(a));
}
function convertHealthcareServiceEligibilityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'HealthcareService.eligibility');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("HealthcareService.eligibility", "6.0", ["value", "period"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "HealthcareService.eligibility", "6.0", "value", "period");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(MarkDown40_N.convertMarkdown$1(src.getCommentElement()));
  }
  return tgt;
}

function convertHealthcareServiceEligibilityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'HealthcareService.eligibility');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "HealthcareService.eligibility", tgt.getExtension(), "6.0", "value", "period");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(MarkDown40_N.convertMarkdown$2(src.getCommentElement()));
  }
  return tgt;
}

function convertHealthcareServiceEligibilityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'HealthcareService.eligibility'))) {
    return convertHealthcareServiceEligibilityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'HealthcareService.eligibility'))) {
    return convertHealthcareServiceEligibilityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertHealthcareServiceEligibilityComponent for ' + $J.describeArgs(a));
}
function convertDaysOfWeek$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.DaysOfWeek');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "mon":
        tgt.setValue("mon");
        break;
      case "tue":
        tgt.setValue("tue");
        break;
      case "wed":
        tgt.setValue("wed");
        break;
      case "thu":
        tgt.setValue("thu");
        break;
      case "fri":
        tgt.setValue("fri");
        break;
      case "sat":
        tgt.setValue("sat");
        break;
      case "sun":
        tgt.setValue("sun");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDaysOfWeek$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.HealthcareService.DaysOfWeek');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "mon":
        tgt.setValue("mon");
        break;
      case "tue":
        tgt.setValue("tue");
        break;
      case "wed":
        tgt.setValue("wed");
        break;
      case "thu":
        tgt.setValue("thu");
        break;
      case "fri":
        tgt.setValue("fri");
        break;
      case "sat":
        tgt.setValue("sat");
        break;
      case "sun":
        tgt.setValue("sun");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDaysOfWeek(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDaysOfWeek$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDaysOfWeek$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDaysOfWeek for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  AVAILABILITY_PERIOD_EXTENSION_URL,
  AVAILABILITY_EXCEPTIONS_EXTENSION_URL,
  CONTACT_EXTENSION_URL,
  convertHealthcareService,
  convertHealthcareService$1,
  convertHealthcareService$2,
  convertHealthcareServiceEligibilityComponent,
  convertHealthcareServiceEligibilityComponent$1,
  convertHealthcareServiceEligibilityComponent$2,
  convertDaysOfWeek,
  convertDaysOfWeek$1,
  convertDaysOfWeek$2
});
