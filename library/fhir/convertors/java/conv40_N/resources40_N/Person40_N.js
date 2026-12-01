//
// Generated from conv40_N/resources40_N/Person40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Address40_N = require('../datatypes40_N/general40_N/Address40_N');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const Enumerations40_N = require('./Enumerations40_N');
const HumanName40_N = require('../datatypes40_N/general40_N/HumanName40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');


function convertPerson$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Person');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Person", "5.0", ["communication", "deceased", "maritalStatus"], CrossVersionElements40_N.urls("Person", "6.0", [], "http://hl7.org/fhir/5.0/StructureDefinition/extension-Person.photo")));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "communication", "deceased", "maritalStatus");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  for (let t of $J.iter(src.getName())) {
    tgt.addName(HumanName40_N.convertHumanName(t));
  }
  for (let t of $J.iter(src.getTelecom())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint(t));
  }
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender(src.getGenderElement()));
  }
  if (src.hasBirthDate()) {
    tgt.setBirthDateElement(Date40_N.convertDate(src.getBirthDateElement()));
  }
  for (let t of $J.iter(src.getAddress())) {
    tgt.addAddress(Address40_N.convertAddress(t));
  }
  if (src.hasPhoto()) {
    tgt.addPhoto(Attachment40_N.convertAttachment(src.getPhoto()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Person.photo"))) {
    tgt.addPhoto(Attachment40_N.convertAttachment($J.cast(ext.getValue(), 'r4', 'Attachment')));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference(src.getManagingOrganization()));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getLink())) {
    tgt.addLink(convertPersonLinkComponent(t));
  }
  return tgt;
}

function convertPerson$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Person');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "communication", "deceased", "maritalStatus");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  for (let t of $J.iter(src.getNameList())) {
    tgt.addName(HumanName40_N.convertHumanName(t));
  }
  for (let t of $J.iter(src.getTelecomList())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint(t));
  }
  if (src.hasGender()) {
    tgt.setGenderElement(Enumerations40_N.convertAdministrativeGender(src.getGenderElement()));
  }
  if (src.hasBirthDate()) {
    tgt.setBirthDateElement(Date40_N.convertDate(src.getBirthDateElement()));
  }
  for (let t of $J.iter(src.getAddressList())) {
    tgt.addAddress(Address40_N.convertAddress(t));
  }
  for (let t of $J.iter(src.getPhotoList())) {
    if (!tgt.hasPhoto()) {
      tgt.setPhoto(Attachment40_N.convertAttachment(t));
    } else {
      tgt.addExtension("http://hl7.org/fhir/5.0/StructureDefinition/extension-Person.photo", Attachment40_N.convertAttachment(t));
    }
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference(src.getManagingOrganization()));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getLinkList())) {
    tgt.addLink(convertPersonLinkComponent(t));
  }
  return tgt;
}

function convertPerson(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Person'))) {
    return convertPerson$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Person'))) {
    return convertPerson$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPerson for ' + $J.describeArgs(a));
}
function convertPersonLinkComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Person.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTarget()) {
    tgt.setTarget(Reference40_N.convertReference(src.getTarget()));
  }
  if (src.hasAssurance()) {
    tgt.setAssuranceElement(CrossVersionElements40_N.toR6Code(src.getAssuranceElement(), convertIdentityAssuranceLevel(src.getAssuranceElement()), src.fhirType(), "assurance"));
  }
  return tgt;
}

function convertPersonLinkComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Person.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTarget()) {
    tgt.setTarget(Reference40_N.convertReference(src.getTarget()));
  }
  if (src.hasAssurance()) {
    tgt.setAssuranceElement(CrossVersionElements40_N.toR4Code(src.getAssuranceElement(), convertIdentityAssuranceLevel(src.getAssuranceElement()), src.fhirType(), "assurance"));
  }
  return tgt;
}

function convertPersonLinkComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Person.link'))) {
    return convertPersonLinkComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Person.link'))) {
    return convertPersonLinkComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPersonLinkComponent for ' + $J.describeArgs(a));
}
function convertIdentityAssuranceLevel$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Person.IdentityAssuranceLevel');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "level1":
        tgt.setValue("level1");
        break;
      case "level2":
        tgt.setValue("level2");
        break;
      case "level3":
        tgt.setValue("level3");
        break;
      case "level4":
        tgt.setValue("level4");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIdentityAssuranceLevel$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Person.IdentityAssuranceLevel');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "level1":
        tgt.setValue("level1");
        break;
      case "level2":
        tgt.setValue("level2");
        break;
      case "level3":
        tgt.setValue("level3");
        break;
      case "level4":
        tgt.setValue("level4");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIdentityAssuranceLevel(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertIdentityAssuranceLevel$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertIdentityAssuranceLevel$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertIdentityAssuranceLevel for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertPerson,
  convertPersonLinkComponent,
  convertIdentityAssuranceLevel
});
