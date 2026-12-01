//
// Generated from conv40_N/resources40_N/OrganizationAffiliation40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ExtendedContactDetail40_N = require('../datatypes40_N/general40_N/ExtendedContactDetail40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const NETWORK_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-OrganizationAffiliation.network";
const CONTACT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-OrganizationAffiliation.contact";

function convertOrganizationAffiliation$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OrganizationAffiliation');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CONTACT_EXTENSION_URL);
  for (let t of $J.iter(src.getNetwork())) {
    tgt.addExtension(NETWORK_EXTENSION_URL, Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasOrganization()) {
    tgt.setOrganization(Reference40_N.convertReference$1(src.getOrganization()));
  }
  if (src.hasParticipatingOrganization()) {
    tgt.setParticipatingOrganization(Reference40_N.convertReference$1(src.getParticipatingOrganization()));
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
  for (let t of $J.iter(src.getEndpoint())) {
    tgt.addEndpoint(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertOrganizationAffiliation$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OrganizationAffiliation');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, NETWORK_EXTENSION_URL);
  for (let ext of $J.iter(src.getExtensionsByUrl(NETWORK_EXTENSION_URL))) {
    tgt.addNetwork(Reference40_N.convertReference$2($J.cast(ext.getValue(), 'r6', 'Reference')));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasOrganization()) {
    tgt.setOrganization(Reference40_N.convertReference$2(src.getOrganization()));
  }
  if (src.hasParticipatingOrganization()) {
    tgt.setParticipatingOrganization(Reference40_N.convertReference$2(src.getParticipatingOrganization()));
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
  for (let t of $J.iter(src.getEndpointList())) {
    tgt.addEndpoint(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertOrganizationAffiliation(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OrganizationAffiliation'))) {
    return convertOrganizationAffiliation$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OrganizationAffiliation'))) {
    return convertOrganizationAffiliation$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOrganizationAffiliation for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  NETWORK_EXTENSION_URL,
  CONTACT_EXTENSION_URL,
  convertOrganizationAffiliation,
  convertOrganizationAffiliation$1,
  convertOrganizationAffiliation$2
});
