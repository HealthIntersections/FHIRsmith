//
// Generated from conv40_N/resources40_N/Patient40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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

const CONTACT_R6_ELEMENTS = ["role", "additionalName", "additionalAddress"];

function convertPatient$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Patient');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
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
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender$1(src.getGenderElement()));
  }
  if (src.hasBirthDate()) {
    tgt.setBirthDateElement(Date40_N.convertDate$1(src.getBirthDateElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "deceased", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getAddress())) {
    tgt.addAddress(Address40_N.convertAddress$1(t));
  }
  if (src.hasMaritalStatus()) {
    tgt.setMaritalStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getMaritalStatus()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "multipleBirth", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getPhoto())) {
    tgt.addPhoto(Attachment40_N.convertAttachment$1(t));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(convertContactComponent$1(t));
  }
  for (let t of $J.iter(src.getCommunication())) {
    tgt.addCommunication(convertPatientCommunicationComponent$1(t));
  }
  for (let t of $J.iter(src.getGeneralPractitioner())) {
    tgt.addGeneralPractitioner(Reference40_N.convertReference$1(t));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$1(src.getManagingOrganization()));
  }
  for (let t of $J.iter(src.getLink())) {
    tgt.addLink(convertPatientLinkComponent$1(t));
  }
  return tgt;
}

function convertPatient$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Patient');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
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
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender$2(src.getGenderElement()));
  }
  if (src.hasBirthDate()) {
    tgt.setBirthDateElement(Date40_N.convertDate$2(src.getBirthDateElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "deceased", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getAddressList())) {
    tgt.addAddress(Address40_N.convertAddress$2(t));
  }
  if (src.hasMaritalStatus()) {
    tgt.setMaritalStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getMaritalStatus()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "multipleBirth", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getPhotoList())) {
    tgt.addPhoto(Attachment40_N.convertAttachment$2(t));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(convertContactComponent$2(t));
  }
  for (let t of $J.iter(src.getCommunicationList())) {
    tgt.addCommunication(convertPatientCommunicationComponent$2(t));
  }
  for (let t of $J.iter(src.getGeneralPractitionerList())) {
    tgt.addGeneralPractitioner(Reference40_N.convertReference$2(t));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$2(src.getManagingOrganization()));
  }
  for (let t of $J.iter(src.getLinkList())) {
    tgt.addLink(convertPatientLinkComponent$2(t));
  }
  return tgt;
}

function convertPatient(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Patient'))) {
    return convertPatient$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Patient'))) {
    return convertPatient$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPatient for ' + $J.describeArgs(a));
}
function convertContactComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Patient.contact');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Patient.contact", "6.0", CONTACT_R6_ELEMENTS));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", CONTACT_R6_ELEMENTS);
  for (let t of $J.iter(src.getRelationship())) {
    tgt.addRelationship(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasName()) {
    tgt.setName(HumanName40_N.convertHumanName$1(src.getName()));
  }
  for (let t of $J.iter(src.getTelecom())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
  }
  if (src.hasAddress()) {
    tgt.setAddress(Address40_N.convertAddress$1(src.getAddress()));
  }
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender$1(src.getGenderElement()));
  }
  if (src.hasOrganization()) {
    tgt.setOrganization(Reference40_N.convertReference$1(src.getOrganization()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertContactComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Patient.contact');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", CONTACT_R6_ELEMENTS);
  for (let t of $J.iter(src.getRelationshipList())) {
    tgt.addRelationship(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasName()) {
    tgt.setName(HumanName40_N.convertHumanName$2(src.getName()));
  }
  for (let t of $J.iter(src.getTelecomList())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$2(t));
  }
  if (src.hasAddress()) {
    tgt.setAddress(Address40_N.convertAddress$2(src.getAddress()));
  }
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender$2(src.getGenderElement()));
  }
  if (src.hasOrganization()) {
    tgt.setOrganization(Reference40_N.convertReference$2(src.getOrganization()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertContactComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Patient.contact'))) {
    return convertContactComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Patient.contact'))) {
    return convertContactComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertContactComponent for ' + $J.describeArgs(a));
}
function convertPatientCommunicationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Patient.communication');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLanguage()) {
    tgt.setLanguage(CodeableConcept40_N.convertCodeableConcept$1(src.getLanguage()));
  }
  if (src.hasPreferred()) {
    tgt.setPreferredElement(Boolean40_N.convertBoolean$1(src.getPreferredElement()));
  }
  return tgt;
}

function convertPatientCommunicationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Patient.communication');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLanguage()) {
    tgt.setLanguage(CodeableConcept40_N.convertCodeableConcept$2(src.getLanguage()));
  }
  if (src.hasPreferred()) {
    tgt.setPreferredElement(Boolean40_N.convertBoolean$2(src.getPreferredElement()));
  }
  return tgt;
}

function convertPatientCommunicationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Patient.communication'))) {
    return convertPatientCommunicationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Patient.communication'))) {
    return convertPatientCommunicationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPatientCommunicationComponent for ' + $J.describeArgs(a));
}
function convertPatientLinkComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Patient.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOther()) {
    tgt.setOther(Reference40_N.convertReference$1(src.getOther()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertLinkType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  return tgt;
}

function convertPatientLinkComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Patient.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOther()) {
    tgt.setOther(Reference40_N.convertReference$2(src.getOther()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertLinkType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  return tgt;
}

function convertPatientLinkComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Patient.link'))) {
    return convertPatientLinkComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Patient.link'))) {
    return convertPatientLinkComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPatientLinkComponent for ' + $J.describeArgs(a));
}
function convertLinkType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Patient.LinkType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "replaced-by":
        tgt.setValue("replaced-by");
        break;
      case "replaces":
        tgt.setValue("replaces");
        break;
      case "refer":
        tgt.setValue("refer");
        break;
      case "seealso":
        tgt.setValue("seealso");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertLinkType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Patient.LinkType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "replaced-by":
        tgt.setValue("replaced-by");
        break;
      case "replaces":
        tgt.setValue("replaces");
        break;
      case "refer":
        tgt.setValue("refer");
        break;
      case "seealso":
        tgt.setValue("seealso");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertLinkType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertLinkType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertLinkType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertLinkType for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  CONTACT_R6_ELEMENTS,
  convertPatient,
  convertPatient$1,
  convertPatient$2,
  convertContactComponent,
  convertContactComponent$1,
  convertContactComponent$2,
  convertPatientCommunicationComponent,
  convertPatientCommunicationComponent$1,
  convertPatientCommunicationComponent$2,
  convertPatientLinkComponent,
  convertPatientLinkComponent$1,
  convertPatientLinkComponent$2,
  convertLinkType,
  convertLinkType$1,
  convertLinkType$2
});
