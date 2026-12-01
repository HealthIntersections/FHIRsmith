//
// Generated from conv40_N/resources40_N/RelatedPerson40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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


function convertRelatedPerson$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'RelatedPerson');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("RelatedPerson", "5.0", [], CrossVersionElements40_N.urls("RelatedPerson", "6.0", ["role"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "role");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$1(src.getPatient()));
  }
  for (let t of $J.iter(src.getRelationship())) {
    tgt.addRelationship(CodeableConcept40_N.convertCodeableConcept$1(t));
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
  for (let t of $J.iter(src.getAddress())) {
    tgt.addAddress(Address40_N.convertAddress$1(t));
  }
  for (let t of $J.iter(src.getPhoto())) {
    tgt.addPhoto(Attachment40_N.convertAttachment$1(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  for (let t of $J.iter(src.getCommunication())) {
    tgt.addCommunication(convertRelatedPersonCommunicationComponent$1(t));
  }
  return tgt;
}

function convertRelatedPerson$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'RelatedPerson');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "role");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getPatient()));
  }
  for (let t of $J.iter(src.getRelationshipList())) {
    tgt.addRelationship(CodeableConcept40_N.convertCodeableConcept$2(t));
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
  for (let t of $J.iter(src.getAddressList())) {
    tgt.addAddress(Address40_N.convertAddress$2(t));
  }
  for (let t of $J.iter(src.getPhotoList())) {
    tgt.addPhoto(Attachment40_N.convertAttachment$2(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  for (let t of $J.iter(src.getCommunicationList())) {
    tgt.addCommunication(convertRelatedPersonCommunicationComponent$2(t));
  }
  return tgt;
}

function convertRelatedPerson(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RelatedPerson'))) {
    return convertRelatedPerson$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RelatedPerson'))) {
    return convertRelatedPerson$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRelatedPerson for ' + $J.describeArgs(a));
}
function convertRelatedPersonCommunicationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'RelatedPerson.communication');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLanguage()) {
    tgt.setLanguage(CodeableConcept40_N.convertCodeableConcept$1(src.getLanguage()));
  }
  if (src.hasPreferred()) {
    tgt.setPreferredElement(Boolean40_N.convertBoolean$1(src.getPreferredElement()));
  }
  return tgt;
}

function convertRelatedPersonCommunicationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'RelatedPerson.communication');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLanguage()) {
    tgt.setLanguage(CodeableConcept40_N.convertCodeableConcept$2(src.getLanguage()));
  }
  if (src.hasPreferred()) {
    tgt.setPreferredElement(Boolean40_N.convertBoolean$2(src.getPreferredElement()));
  }
  return tgt;
}

function convertRelatedPersonCommunicationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RelatedPerson.communication'))) {
    return convertRelatedPersonCommunicationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RelatedPerson.communication'))) {
    return convertRelatedPersonCommunicationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRelatedPersonCommunicationComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertRelatedPerson,
  convertRelatedPerson$1,
  convertRelatedPerson$2,
  convertRelatedPersonCommunicationComponent,
  convertRelatedPersonCommunicationComponent$1,
  convertRelatedPersonCommunicationComponent$2
});
