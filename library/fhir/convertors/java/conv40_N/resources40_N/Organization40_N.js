//
// Generated from conv40_N/resources40_N/Organization40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Address40_N = require('../datatypes40_N/general40_N/Address40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const HumanName40_N = require('../datatypes40_N/general40_N/HumanName40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const CONTACT_PATH = "Organization.contact";
const CONTACT_R5_ELEMENTS = ["name", "organization", "period"];

function convertOrganization$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Organization');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Organization", "5.0", ["description", "qualification"], CrossVersionElements40_N.urls("Organization", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "description", "qualification");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  for (let t of $J.iter(src.getAlias())) {
    $J.m(tgt.getAliasList(), "add", String40_N.convertString$1(t));
  }
  if ($J.m(src.getAddress(), "size") === 1) {
    let c = tgt.addContact();
    for (let t of $J.iter(src.getTelecom())) {
      c.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
    }
    c.setAddress(Address40_N.convertAddress$1(src.getAddressFirstRep()));
  } else {
    if (src.hasTelecom()) {
      let c = tgt.addContact();
      for (let t of $J.iter(src.getTelecom())) {
        c.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
      }
    }
    for (let t of $J.iter(src.getAddress())) {
      tgt.addContact().setAddress(Address40_N.convertAddress$1(t));
    }
  }
  if (src.hasPartOf()) {
    tgt.setPartOf(Reference40_N.convertReference$1(src.getPartOf()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(convertOrganizationContactComponent$1(t));
  }
  for (let t of $J.iter(src.getEndpoint())) {
    tgt.addEndpoint(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertOrganization$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Organization');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "description", "qualification");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  for (let t of $J.iter(src.getAliasList())) {
    $J.m(tgt.getAlias(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getContactList())) {
    if (isOrganizationsOwnContact(t)) {
      for (let cp of $J.iter(t.getTelecomList())) {
        tgt.addTelecom(ContactPoint40_N.convertContactPoint$2(cp));
      }
      if (t.hasAddress()) {
        tgt.addAddress(Address40_N.convertAddress$2(t.getAddress()));
      }
    }
  }
  if (src.hasPartOf()) {
    tgt.setPartOf(Reference40_N.convertReference$2(src.getPartOf()));
  }
  for (let t of $J.iter(src.getContactList())) {
    if (!isOrganizationsOwnContact(t)) {
      tgt.addContact(convertOrganizationContactComponent$2(t));
    }
  }
  for (let t of $J.iter(src.getEndpointList())) {
    tgt.addEndpoint(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertOrganization(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Organization'))) {
    return convertOrganization$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Organization'))) {
    return convertOrganization$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOrganization for ' + $J.describeArgs(a));
}
function isOrganizationsOwnContact(c) {
  return ((((((c.hasTelecom() || c.hasAddress()) && !c.hasPurpose()) && !c.hasName()) && !c.hasOrganization()) && !c.hasPeriod()) && !c.hasId()) && !c.hasExtension();
}

function convertOrganizationContactComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExtendedContactDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CrossVersionElements40_N.urls(CONTACT_PATH, "5.0", CONTACT_R5_ELEMENTS));
  if (src.hasPurpose()) {
    tgt.setPurpose(CodeableConcept40_N.convertCodeableConcept$1(src.getPurpose()));
  }
  if (src.hasName()) {
    tgt.addName(HumanName40_N.convertHumanName$1(src.getName()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, CONTACT_PATH, "5.0", CONTACT_R5_ELEMENTS);
  for (let t of $J.iter(src.getTelecom())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
  }
  if (src.hasAddress()) {
    tgt.setAddress(Address40_N.convertAddress$1(src.getAddress()));
  }
  return tgt;
}

function convertOrganizationContactComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Organization.contact');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPurpose()) {
    tgt.setPurpose(CodeableConcept40_N.convertCodeableConcept$2(src.getPurpose()));
  }
  for (let t of $J.iter(src.getNameList())) {
    if (!tgt.hasName()) {
      tgt.setName(HumanName40_N.convertHumanName$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url(CONTACT_PATH, "5.0", "name"), HumanName40_N.convertHumanName$2(t));
    }
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, CONTACT_PATH, tgt.getExtension(), "5.0", "organization", "period");
  for (let t of $J.iter(src.getTelecomList())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$2(t));
  }
  if (src.hasAddress()) {
    tgt.setAddress(Address40_N.convertAddress$2(src.getAddress()));
  }
  return tgt;
}

function convertOrganizationContactComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Organization.contact'))) {
    return convertOrganizationContactComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExtendedContactDetail'))) {
    return convertOrganizationContactComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOrganizationContactComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  CONTACT_PATH,
  CONTACT_R5_ELEMENTS,
  convertOrganization,
  convertOrganization$1,
  convertOrganization$2,
  isOrganizationsOwnContact,
  convertOrganizationContactComponent,
  convertOrganizationContactComponent$1,
  convertOrganizationContactComponent$2
});
