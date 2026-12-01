//
// Generated from conv40_N/resources40_N/Practitioner40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Address40_N = require('../datatypes40_N/general40_N/Address40_N');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const Enumerations40_N = require('./Enumerations40_N');
const HumanName40_N = require('../datatypes40_N/general40_N/HumanName40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const COMMUNICATION_PREFERRED_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Practitioner.communication.preferred";

function convertPractitioner$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Practitioner');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Practitioner", "5.0", ["deceased"]));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "deceased");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getName())) {
    tgt.addName(HumanName40_N.convertHumanName$1(t));
  }
  for (let t of $J.iter(src.getTelecom())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
  }
  for (let t of $J.iter(src.getAddress())) {
    tgt.addAddress(Address40_N.convertAddress$1(t));
  }
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender$1(src.getGenderElement()));
  }
  if (src.hasBirthDate()) {
    tgt.setBirthDateElement(Date40_N.convertDate$1(src.getBirthDateElement()));
  }
  for (let t of $J.iter(src.getPhoto())) {
    tgt.addPhoto(Attachment40_N.convertAttachment$1(t));
  }
  for (let t of $J.iter(src.getQualification())) {
    tgt.addQualification(convertPractitionerQualificationComponent$1(t));
  }
  for (let t of $J.iter(src.getCommunication())) {
    let c = tgt.addCommunication().setLanguage(CodeableConcept40_N.convertCodeableConcept$1(t));
    if (t.hasExtension(COMMUNICATION_PREFERRED_EXTENSION_URL)) {
      c.getLanguage().removeExtension(COMMUNICATION_PREFERRED_EXTENSION_URL);
      c.setPreferredElement(Boolean40_N.convertBoolean$1($J.cast(t.getExtensionByUrl(COMMUNICATION_PREFERRED_EXTENSION_URL).getValue(), 'r4', 'BooleanType')));
    }
  }
  return tgt;
}

function convertPractitioner$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Practitioner');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "deceased");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getNameList())) {
    tgt.addName(HumanName40_N.convertHumanName$2(t));
  }
  for (let t of $J.iter(src.getTelecomList())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$2(t));
  }
  for (let t of $J.iter(src.getAddressList())) {
    tgt.addAddress(Address40_N.convertAddress$2(t));
  }
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender$2(src.getGenderElement()));
  }
  if (src.hasBirthDate()) {
    tgt.setBirthDateElement(Date40_N.convertDate$2(src.getBirthDateElement()));
  }
  for (let t of $J.iter(src.getPhotoList())) {
    tgt.addPhoto(Attachment40_N.convertAttachment$2(t));
  }
  for (let t of $J.iter(src.getQualificationList())) {
    tgt.addQualification(convertPractitionerQualificationComponent$2(t));
  }
  for (let t of $J.iter(src.getCommunicationList())) {
    let cc = t.hasLanguage() ? CodeableConcept40_N.convertCodeableConcept$2(t.getLanguage()) : $J.create('r4', 'CodeableConcept');
    if (t.hasPreferred()) {
      cc.addExtension(COMMUNICATION_PREFERRED_EXTENSION_URL, Boolean40_N.convertBoolean$2(t.getPreferredElement()));
    }
    if (!$J.m(cc, "isEmpty")) {
      tgt.addCommunication(cc);
    }
  }
  return tgt;
}

function convertPractitioner(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Practitioner'))) {
    return convertPractitioner$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Practitioner'))) {
    return convertPractitioner$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPractitioner for ' + $J.describeArgs(a));
}
function convertPractitionerQualificationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Practitioner.qualification');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Practitioner.qualification", "6.0", ["status"]));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "status");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasIssuer()) {
    tgt.setIssuer(Reference40_N.convertReference$1(src.getIssuer()));
  }
  return tgt;
}

function convertPractitionerQualificationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Practitioner.qualification');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "status");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasIssuer()) {
    tgt.setIssuer(Reference40_N.convertReference$2(src.getIssuer()));
  }
  return tgt;
}

function convertPractitionerQualificationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Practitioner.qualification'))) {
    return convertPractitionerQualificationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Practitioner.qualification'))) {
    return convertPractitionerQualificationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPractitionerQualificationComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  COMMUNICATION_PREFERRED_EXTENSION_URL,
  convertPractitioner,
  convertPractitioner$1,
  convertPractitioner$2,
  convertPractitionerQualificationComponent,
  convertPractitionerQualificationComponent$1,
  convertPractitionerQualificationComponent$2
});
