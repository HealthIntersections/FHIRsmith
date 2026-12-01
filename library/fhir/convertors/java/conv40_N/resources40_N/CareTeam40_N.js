//
// Generated from conv40_N/resources40_N/CareTeam40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertCareTeam$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CareTeam');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "CareTeam", tgt.getExtension(), "encounter");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertCareTeamStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  for (let t of $J.iter(src.getParticipant())) {
    tgt.addParticipant(convertCareTeamParticipantComponent$1(t));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getManagingOrganization())) {
    tgt.addManagingOrganization(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getTelecom())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertCareTeam$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CareTeam');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("CareTeam", "4.0", ["encounter"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "CareTeam", "encounter");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertCareTeamStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  for (let t of $J.iter(src.getParticipantList())) {
    tgt.addParticipant(convertCareTeamParticipantComponent$2(t));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getManagingOrganizationList())) {
    tgt.addManagingOrganization(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getTelecomList())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertCareTeam(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CareTeam'))) {
    return convertCareTeam$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CareTeam'))) {
    return convertCareTeam$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCareTeam for ' + $J.describeArgs(a));
}
function convertCareTeamStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CareTeam.CareTeamStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposed":
        tgt.setValue("proposed");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "suspended":
        tgt.setValue("suspended");
        break;
      case "inactive":
        tgt.setValue("inactive");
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

function convertCareTeamStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CareTeam.CareTeamStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposed":
        tgt.setValue("proposed");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "suspended":
        tgt.setValue("suspended");
        break;
      case "inactive":
        tgt.setValue("inactive");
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

function convertCareTeamStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCareTeamStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCareTeamStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCareTeamStatus for ' + $J.describeArgs(a));
}
function convertCareTeamParticipantComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CareTeam.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("CareTeam.participant", "5.0", [], CrossVersionElements40_N.urls("CareTeam.participant", "6.0", ["supportingInfo", "effective"], CrossVersionElements40_N.url("CareTeam.participant", "4.0", "role"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "supportingInfo");
  for (let t of $J.iter(src.getRole())) {
    if (!tgt.hasRole()) {
      tgt.setRole(CodeableConcept40_N.convertCodeableConcept$1(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("CareTeam.participant", "4.0", "role"), CodeableConcept40_N.convertCodeableConcept$1(t));
    }
  }
  if (src.hasMember()) {
    tgt.setMember(Reference40_N.convertReference$1(src.getMember()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$1(src.getOnBehalfOf()));
  }
  if (src.hasPeriod()) {
    tgt.setEffective(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "effective");
  return tgt;
}

function convertCareTeamParticipantComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CareTeam.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("CareTeam.participant", "4.0", "role"));
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "supportingInfo");
  if (src.hasRole()) {
    tgt.addRole(CodeableConcept40_N.convertCodeableConcept$2(src.getRole()));
  }
  for (let ext of $J.iter(src.getExtension())) {
    if ($J.m(CrossVersionElements40_N.url("CareTeam.participant", "4.0", "role"), "equals", ext.getUrl())) {
      tgt.addRole(CodeableConcept40_N.convertCodeableConcept$2($J.cast(ext.getValue(), 'r6', 'CodeableConcept')));
    }
  }
  if (src.hasMember()) {
    tgt.setMember(Reference40_N.convertReference$2(src.getMember()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$2(src.getOnBehalfOf()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getEffectivePeriod()));
  } else if (src.hasEffective()) {
    tgt.addExtension(CrossVersionElements40_N.url("CareTeam.participant", "6.0", "effective"), $J.context('40_N').getVersionConvertor_40_N().convertType(src.getEffective()));
  }
  return tgt;
}

function convertCareTeamParticipantComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CareTeam.participant'))) {
    return convertCareTeamParticipantComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CareTeam.participant'))) {
    return convertCareTeamParticipantComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCareTeamParticipantComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCareTeam,
  convertCareTeam$1,
  convertCareTeam$2,
  convertCareTeamStatus,
  convertCareTeamStatus$1,
  convertCareTeamStatus$2,
  convertCareTeamParticipantComponent,
  convertCareTeamParticipantComponent$1,
  convertCareTeamParticipantComponent$2
});
