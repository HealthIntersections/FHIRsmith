//
// Generated from conv40_N/resources40_N/EpisodeOfCare40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');


function convertEpisodeOfCare$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'EpisodeOfCare');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("EpisodeOfCare", "5.0", ["reason"], CrossVersionElements40_N.urls("EpisodeOfCare", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "reason");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertEpisodeOfCareStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getStatusHistory())) {
    tgt.addStatusHistory(convertEpisodeOfCareStatusHistoryComponent$1(t));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getDiagnosis())) {
    tgt.addDiagnosis(convertDiagnosisComponent$1(t));
  }
  if (src.hasPatient()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getPatient()));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$1(src.getManagingOrganization()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  for (let t of $J.iter(src.getReferralRequest())) {
    tgt.addReferralRequest(Reference40_N.convertReference$1(t));
  }
  if (src.hasCareManager()) {
    tgt.setCareManager(Reference40_N.convertReference$1(src.getCareManager()));
  }
  for (let t of $J.iter(src.getTeam())) {
    tgt.addCareTeam(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getAccount())) {
    tgt.addAccount(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertEpisodeOfCare$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'EpisodeOfCare');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "reason");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertEpisodeOfCareStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getStatusHistoryList())) {
    tgt.addStatusHistory(convertEpisodeOfCareStatusHistoryComponent$2(t));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getDiagnosisList())) {
    tgt.addDiagnosis(convertDiagnosisComponent$2(t));
  }
  if (src.hasSubject()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$2(src.getManagingOrganization()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  for (let t of $J.iter(src.getReferralRequestList())) {
    tgt.addReferralRequest(Reference40_N.convertReference$2(t));
  }
  if (src.hasCareManager()) {
    tgt.setCareManager(Reference40_N.convertReference$2(src.getCareManager()));
  }
  for (let t of $J.iter(src.getCareTeamList())) {
    tgt.addTeam(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getAccountList())) {
    tgt.addAccount(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertEpisodeOfCare(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'EpisodeOfCare'))) {
    return convertEpisodeOfCare$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'EpisodeOfCare'))) {
    return convertEpisodeOfCare$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEpisodeOfCare for ' + $J.describeArgs(a));
}
function convertEpisodeOfCareStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.EpisodeOfCare.EpisodeOfCareStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "planned":
        tgt.setValue("planned");
        break;
      case "waitlist":
        tgt.setValue("waitlist");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "onhold":
        tgt.setValue("onhold");
        break;
      case "finished":
        tgt.setValue("finished");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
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

function convertEpisodeOfCareStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.EpisodeOfCare.EpisodeOfCareStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "planned":
        tgt.setValue("planned");
        break;
      case "waitlist":
        tgt.setValue("waitlist");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "onhold":
        tgt.setValue("onhold");
        break;
      case "finished":
        tgt.setValue("finished");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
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

function convertEpisodeOfCareStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEpisodeOfCareStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEpisodeOfCareStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEpisodeOfCareStatus for ' + $J.describeArgs(a));
}
function convertEpisodeOfCareStatusHistoryComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'EpisodeOfCare.statusHistory');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertEpisodeOfCareStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertEpisodeOfCareStatusHistoryComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'EpisodeOfCare.statusHistory');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertEpisodeOfCareStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertEpisodeOfCareStatusHistoryComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'EpisodeOfCare.statusHistory'))) {
    return convertEpisodeOfCareStatusHistoryComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'EpisodeOfCare.statusHistory'))) {
    return convertEpisodeOfCareStatusHistoryComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEpisodeOfCareStatusHistoryComponent for ' + $J.describeArgs(a));
}
function convertDiagnosisComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'EpisodeOfCare.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("EpisodeOfCare.diagnosis", "5.0", ["condition", "use"]));
  if (src.hasCondition()) {
    tgt.addCondition(Reference40_N.convertReferenceToCodeableReference(src.getCondition()));
  }
  if (src.hasRole()) {
    tgt.addUse(CodeableConcept40_N.convertCodeableConcept$1(src.getRole()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "EpisodeOfCare.diagnosis", "5.0", "condition", "use");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "EpisodeOfCare.diagnosis", tgt.getExtension(), "rank");
  return tgt;
}

function convertDiagnosisComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'EpisodeOfCare.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("EpisodeOfCare.diagnosis", "4.0", "rank"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "EpisodeOfCare.diagnosis", "rank");
  for (let t of $J.iter(src.getConditionList())) {
    if ((((!tgt.hasCondition() && t.hasReference()) && !t.hasConcept()) && !t.hasId()) && !t.hasExtension()) {
      tgt.setCondition(Reference40_N.convertReference$2(t.getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("EpisodeOfCare.diagnosis", "5.0", "condition"), t));
    }
  }
  for (let t of $J.iter(src.getUseList())) {
    if (!tgt.hasRole()) {
      tgt.setRole(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("EpisodeOfCare.diagnosis", "5.0", "use"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  return tgt;
}

function convertDiagnosisComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'EpisodeOfCare.diagnosis'))) {
    return convertDiagnosisComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'EpisodeOfCare.diagnosis'))) {
    return convertDiagnosisComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosisComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertEpisodeOfCare,
  convertEpisodeOfCare$1,
  convertEpisodeOfCare$2,
  convertEpisodeOfCareStatus,
  convertEpisodeOfCareStatus$1,
  convertEpisodeOfCareStatus$2,
  convertEpisodeOfCareStatusHistoryComponent,
  convertEpisodeOfCareStatusHistoryComponent$1,
  convertEpisodeOfCareStatusHistoryComponent$2,
  convertDiagnosisComponent,
  convertDiagnosisComponent$1,
  convertDiagnosisComponent$2
});
