//
// Generated from conv40_N/resources40_N/Location40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Address40_N = require('../datatypes40_N/general40_N/Address40_N');
const Availability40_N = require('../datatypes40_N/general40_N/Availability40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Decimal40_N = require('../datatypes40_N/primitive40_N/Decimal40_N');
const ExtendedContactDetail40_N = require('../datatypes40_N/general40_N/ExtendedContactDetail40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const AVAILABILITY_EXCEPTIONS_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Location.availabilityExceptions";
const HOURS_PERIOD_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Location.hoursOfOperation.period";
const HOURS_NOT_AVAILABLE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Location.hoursOfOperation.notAvailableTime";
const CONTACT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Location.contact";

function convertLocation$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Location');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Location", "5.0", ["characteristic", "virtualService"], CrossVersionElements40_N.urls("Location", "6.0", ["code"], CONTACT_EXTENSION_URL, AVAILABILITY_EXCEPTIONS_EXTENSION_URL, HOURS_PERIOD_EXTENSION_URL, HOURS_NOT_AVAILABLE_EXTENSION_URL)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "characteristic", "virtualService");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "code");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertLocationStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasOperationalStatus()) {
    tgt.setOperationalStatus(Coding40_N.convertCoding$1(src.getOperationalStatus()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  for (let t of $J.iter(src.getAlias())) {
    $J.m(tgt.getAliasList(), "add", String40_N.convertString$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertLocationMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  ExtendedContactDetail40_N.convertContacts$2(src.getTelecom(), src.getExtension(), CONTACT_EXTENSION_URL, (...a) => tgt.addContact(...a));
  if (src.hasAddress()) {
    tgt.setAddress(Address40_N.convertAddress$1(src.getAddress()));
  }
  if (src.hasPhysicalType()) {
    tgt.setForm(CodeableConcept40_N.convertCodeableConcept$1(src.getPhysicalType()));
  }
  if (src.hasPosition()) {
    tgt.setPosition(convertLocationPositionComponent$1(src.getPosition()));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$1(src.getManagingOrganization()));
  }
  if (src.hasPartOf()) {
    tgt.setPartOf(Reference40_N.convertReference$1(src.getPartOf()));
  }
  for (let t of $J.iter(src.getHoursOfOperation())) {
    tgt.getHoursOfOperation().addAvailableTime(Availability40_N.convertAvailableTime$1(t, "openingTime", "closingTime"));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(HOURS_NOT_AVAILABLE_EXTENSION_URL))) {
    CrossVersionDatatype40_N.populateDatatype(ext, tgt.getHoursOfOperation().addNotAvailableTime());
  }
  if (src.hasExtension(HOURS_PERIOD_EXTENSION_URL)) {
    tgt.getHoursOfOperation().setPeriod(Period40_N.convertPeriod$1($J.cast(src.getExtensionByUrl(HOURS_PERIOD_EXTENSION_URL).getValue(), 'r4', 'Period')));
  }
  if (src.hasAvailabilityExceptions()) {
    tgt.addExtension(AVAILABILITY_EXCEPTIONS_EXTENSION_URL, String40_N.convertString$1(src.getAvailabilityExceptionsElement()));
  }
  for (let t of $J.iter(src.getEndpoint())) {
    tgt.addEndpoint(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertLocation$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Location');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, AVAILABILITY_EXCEPTIONS_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "characteristic", "virtualService");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "code");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertLocationStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasOperationalStatus()) {
    tgt.setOperationalStatus(Coding40_N.convertCoding$2(src.getOperationalStatus()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  for (let t of $J.iter(src.getAliasList())) {
    $J.m(tgt.getAlias(), "add", String40_N.convertString$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertLocationMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  ExtendedContactDetail40_N.convertContacts$1(src.getContactList(), tgt.getTelecom(), tgt.getExtension(), CONTACT_EXTENSION_URL);
  if (src.hasAddress()) {
    tgt.setAddress(Address40_N.convertAddress$2(src.getAddress()));
  }
  if (src.hasForm()) {
    tgt.setPhysicalType(CodeableConcept40_N.convertCodeableConcept$2(src.getForm()));
  }
  if (src.hasPosition()) {
    tgt.setPosition(convertLocationPositionComponent$2(src.getPosition()));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$2(src.getManagingOrganization()));
  }
  if (src.hasPartOf()) {
    tgt.setPartOf(Reference40_N.convertReference$2(src.getPartOf()));
  }
  if (src.hasHoursOfOperation()) {
    for (let t of $J.iter(src.getHoursOfOperation().getAvailableTimeList())) {
      Availability40_N.convertAvailableTime$2(t, tgt.addHoursOfOperation(), "openingTime", "closingTime");
    }
    for (let t of $J.iter(src.getHoursOfOperation().getNotAvailableTimeList())) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(HOURS_NOT_AVAILABLE_EXTENSION_URL, t));
    }
    if (src.getHoursOfOperation().hasPeriod()) {
      tgt.addExtension(HOURS_PERIOD_EXTENSION_URL, Period40_N.convertPeriod$2(src.getHoursOfOperation().getPeriod()));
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

function convertLocation(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Location'))) {
    return convertLocation$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Location'))) {
    return convertLocation$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertLocation for ' + $J.describeArgs(a));
}
function convertLocationStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Location.LocationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "suspended":
        tgt.setValue("suspended");
        break;
      case "inactive":
        tgt.setValue("inactive");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertLocationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Location.LocationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "suspended":
        tgt.setValue("suspended");
        break;
      case "inactive":
        tgt.setValue("inactive");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertLocationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertLocationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertLocationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertLocationStatus for ' + $J.describeArgs(a));
}
function convertLocationMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Location.LocationMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "kind":
        tgt.setValue("kind");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertLocationMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Location.LocationMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "kind":
        tgt.setValue("kind");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertLocationMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertLocationMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertLocationMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertLocationMode for ' + $J.describeArgs(a));
}
function convertLocationPositionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Location.position');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLongitude()) {
    tgt.setLongitudeElement(Decimal40_N.convertDecimal$1(src.getLongitudeElement()));
  }
  if (src.hasLatitude()) {
    tgt.setLatitudeElement(Decimal40_N.convertDecimal$1(src.getLatitudeElement()));
  }
  if (src.hasAltitude()) {
    tgt.setAltitudeElement(Decimal40_N.convertDecimal$1(src.getAltitudeElement()));
  }
  return tgt;
}

function convertLocationPositionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Location.position');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLongitude()) {
    tgt.setLongitudeElement(Decimal40_N.convertDecimal$2(src.getLongitudeElement()));
  }
  if (src.hasLatitude()) {
    tgt.setLatitudeElement(Decimal40_N.convertDecimal$2(src.getLatitudeElement()));
  }
  if (src.hasAltitude()) {
    tgt.setAltitudeElement(Decimal40_N.convertDecimal$2(src.getAltitudeElement()));
  }
  return tgt;
}

function convertLocationPositionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Location.position'))) {
    return convertLocationPositionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Location.position'))) {
    return convertLocationPositionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertLocationPositionComponent for ' + $J.describeArgs(a));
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
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Location.DaysOfWeek');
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
  AVAILABILITY_EXCEPTIONS_EXTENSION_URL,
  HOURS_PERIOD_EXTENSION_URL,
  HOURS_NOT_AVAILABLE_EXTENSION_URL,
  CONTACT_EXTENSION_URL,
  convertLocation,
  convertLocation$1,
  convertLocation$2,
  convertLocationStatus,
  convertLocationStatus$1,
  convertLocationStatus$2,
  convertLocationMode,
  convertLocationMode$1,
  convertLocationMode$2,
  convertLocationPositionComponent,
  convertLocationPositionComponent$1,
  convertLocationPositionComponent$2,
  convertDaysOfWeek,
  convertDaysOfWeek$1,
  convertDaysOfWeek$2
});
