//
// Generated from conv40_N/resources40_N/Encounter40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Duration40_N = require('../datatypes40_N/general40_N/Duration40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const REASON_URL = CrossVersionElements40_N.url("Encounter", "5.0", "reason");
const REASON_USE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Encounter.reason.use";
const CLASS_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Encounter.class";

function convertReasons$1(src, tgt) {
  reasonValues(src, tgt);
  let check = $J.create('r6', 'Encounter');
  convertReasons$2(tgt, check);
  let same = $J.same($J.m(check.getReasonList(), "size"), $J.m(src.getReasonList(), "size"));
  for (let i = 0; same && (i < $J.m(src.getReasonList(), "size")); i++) {
    same = $J.m(src.getReasonList(), "get", i).equalsDeep($J.m(check.getReasonList(), "get", i));
  }
  if (!same) {
    for (let r of $J.iter(src.getReasonList())) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(REASON_URL, r));
    }
  }
}

function convertReasons$2(src, tgt) {
  if (src.hasExtension(REASON_URL)) {
    CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "reason");
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(REASON_URL, "equals", e.getUrl()));
    return;
  }
  let values = new $J.JList();
  $J.m(values, "addAll", src.getReasonCode());
  $J.m(values, "addAll", src.getReasonReference());
  let groups = new Map();
  for (let e of $J.iter(values)) {
    let uses = new $J.JList();
    let key = new $J.StringBuilder();
    for (let ext of $J.iter(e.getExtensionsByUrl(REASON_USE_EXTENSION_URL))) {
      let u = $J.cast(ext.getValue(), 'r4', 'CodeableConcept');
      $J.m(uses, "add", u);
      for (let c of $J.iter(u.getCoding())) {
        key.append(c.getSystem()).append("#").append(c.getVersion()).append("#").append(c.getCode()).append("#").append(c.getDisplay()).append(";");
      }
      key.append(u.getText()).append("|");
    }
    let r = $J.m(groups, "get", $J.m(key, "toString"));
    if (r == null) {
      r = tgt.addReason();
      for (let u of $J.iter(uses)) {
        r.addUse(CodeableConcept40_N.convertCodeableConcept$1(u));
      }
      $J.m(groups, "put", $J.m(key, "toString"), r);
    }
    let v;
    if ($J.isInstance(e, 'r4', 'CodeableConcept')) {
      v = CodeableConcept40_N.convertCodeableConceptToCodeableReference($J.cast(e, 'r4', 'CodeableConcept'));
      if (v.hasConcept()) {
        v.getConcept().removeExtension(REASON_USE_EXTENSION_URL);
      }
    } else {
      v = Reference40_N.convertReferenceToCodeableReference($J.cast(e, 'r4', 'Reference'));
      v.getReference().removeExtension(REASON_USE_EXTENSION_URL);
    }
    r.addValue(v);
  }
}

function convertReasons(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Encounter')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Encounter'))) {
    return convertReasons$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Encounter')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Encounter'))) {
    return convertReasons$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertReasons for ' + $J.describeArgs(a));
}
function reasonValues(src, tgt) {
  for (let r of $J.iter(src.getReasonList())) {
    for (let v of $J.iter(r.getValueList())) {
      let e;
      if (v.hasConcept()) {
        e = CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(v);
        tgt.addReasonCode($J.cast(e, 'r4', 'CodeableConcept'));
      } else {
        e = Reference40_N.convertReference$2(v.getReference());
        tgt.addReasonReference($J.cast(e, 'r4', 'Reference'));
      }
      for (let u of $J.iter(r.getUseList())) {
        e.addExtension(REASON_USE_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept$2(u));
      }
    }
  }
}

function convertEncounter$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Encounter');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Encounter", "5.0", ["subjectStatus", "careTeam", "virtualService", "plannedStartDate", "plannedEndDate", "class", "serviceType"], CrossVersionElements40_N.urls("Encounter", "6.0", ["businessStatus"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "subjectStatus", "careTeam", "virtualService", "plannedStartDate", "plannedEndDate");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Encounter", tgt.getExtension(), "statusHistory", "classHistory");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "businessStatus");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertEncounterStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  CrossVersionElements40_N.keepR4Code(src.getStatusElement(), tgt.getStatusElement(), convertEncounterStatus$2(tgt.getStatusElement()), CrossVersionElements40_N.url("Encounter", "4.0", "status"));
  if (src.hasClass_()) {
    tgt.addClass_(CodeableConcept40_N.convertCodingToCodeableConcept(src.getClass_(), CLASS_EXTENSION_URL));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "class");
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasServiceType()) {
    tgt.addServiceType(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getServiceType()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "serviceType");
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$1(src.getPriority()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  for (let t of $J.iter(src.getEpisodeOfCare())) {
    tgt.addEpisodeOfCare(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getParticipant())) {
    tgt.addParticipant(convertEncounterParticipantComponent$1(t));
  }
  for (let t of $J.iter(src.getAppointment())) {
    tgt.addAppointment(Reference40_N.convertReference$1(t));
  }
  if (src.hasPeriod()) {
    tgt.setActualPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasLength()) {
    tgt.setLength(Duration40_N.convertDuration$1(src.getLength()));
  }
  convertReasons$2(src, tgt);
  for (let t of $J.iter(src.getDiagnosis())) {
    tgt.addDiagnosis(convertDiagnosisComponent$1(t));
  }
  for (let t of $J.iter(src.getAccount())) {
    tgt.addAccount(Reference40_N.convertReference$1(t));
  }
  if (src.hasHospitalization()) {
    tgt.setAdmission(convertEncounterHospitalizationComponent$1(src.getHospitalization(), tgt));
  }
  for (let t of $J.iter(src.getLocation())) {
    tgt.addLocation(convertEncounterLocationComponent$1(t));
  }
  if (src.hasServiceProvider()) {
    tgt.setServiceProvider(Reference40_N.convertReference$1(src.getServiceProvider()));
  }
  if (src.hasPartOf()) {
    tgt.setPartOf(Reference40_N.convertReference$1(src.getPartOf()));
  }
  return tgt;
}

function convertEncounter$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Encounter');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Encounter", "4.0", ["statusHistory", "classHistory"]));
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "subjectStatus", "careTeam", "virtualService", "plannedStartDate", "plannedEndDate");
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Encounter", "statusHistory", "classHistory");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "businessStatus");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertEncounterStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  CrossVersionElements40_N.restoreR4Code(tgt.getStatusElement(), CrossVersionElements40_N.url("Encounter", "4.0", "status"));
  for (let t of $J.iter(src.getClass_List())) {
    if (!tgt.hasClass_()) {
      tgt.setClass_(CodeableConcept40_N.convertCodeableConceptToCoding(t, CLASS_EXTENSION_URL));
    } else {
      tgt.addExtension(CLASS_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getServiceTypeList())) {
    if (!tgt.hasServiceType()) {
      tgt.setServiceType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Encounter", "5.0", "serviceType"), t));
    }
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$2(src.getPriority()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  for (let t of $J.iter(src.getEpisodeOfCareList())) {
    tgt.addEpisodeOfCare(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getParticipantList())) {
    tgt.addParticipant(convertEncounterParticipantComponent$2(t));
  }
  for (let t of $J.iter(src.getAppointmentList())) {
    tgt.addAppointment(Reference40_N.convertReference$2(t));
  }
  if (src.hasActualPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getActualPeriod()));
  }
  if (src.hasLength()) {
    tgt.setLength(Duration40_N.convertDuration$2(src.getLength()));
  }
  convertReasons$1(src, tgt);
  for (let t of $J.iter(src.getDiagnosisList())) {
    tgt.addDiagnosis(convertDiagnosisComponent$2(t));
  }
  for (let t of $J.iter(src.getAccountList())) {
    tgt.addAccount(Reference40_N.convertReference$2(t));
  }
  if (((src.hasAdmission() || src.hasDietPreference()) || src.hasSpecialArrangement()) || src.hasSpecialCourtesy()) {
    tgt.setHospitalization(convertEncounterHospitalizationComponent$2(src.getAdmission(), src));
  }
  for (let t of $J.iter(src.getLocationList())) {
    tgt.addLocation(convertEncounterLocationComponent$2(t));
  }
  if (src.hasServiceProvider()) {
    tgt.setServiceProvider(Reference40_N.convertReference$2(src.getServiceProvider()));
  }
  if (src.hasPartOf()) {
    tgt.setPartOf(Reference40_N.convertReference$2(src.getPartOf()));
  }
  return tgt;
}

function convertEncounter(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Encounter'))) {
    return convertEncounter$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Encounter'))) {
    return convertEncounter$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEncounter for ' + $J.describeArgs(a));
}
function convertEncounterStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Encounter.EncounterStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "planned":
        tgt.setValue("planned");
        break;
      case "arrived":
        tgt.setValue("in-progress");
        break;
      case "triaged":
        tgt.setValue("in-progress");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "onleave":
        tgt.setValue("in-progress");
        break;
      case "finished":
        tgt.setValue("completed");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEncounterStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Encounter.EncounterStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "planned":
        tgt.setValue("planned");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "completed":
        tgt.setValue("finished");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEncounterStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEncounterStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEncounterStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEncounterStatus for ' + $J.describeArgs(a));
}
function convertEncounterParticipantComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Encounter.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasIndividual()) {
    tgt.setActor(Reference40_N.convertReference$1(src.getIndividual()));
  }
  return tgt;
}

function convertEncounterParticipantComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Encounter.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasActor()) {
    tgt.setIndividual(Reference40_N.convertReference$2(src.getActor()));
  }
  return tgt;
}

function convertEncounterParticipantComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Encounter.participant'))) {
    return convertEncounterParticipantComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Encounter.participant'))) {
    return convertEncounterParticipantComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEncounterParticipantComponent for ' + $J.describeArgs(a));
}
function convertDiagnosisComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Encounter.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Encounter.diagnosis", "5.0", ["condition", "use"]));
  if (src.hasCondition()) {
    tgt.addCondition(Reference40_N.convertReferenceToCodeableReference(src.getCondition()));
  }
  if (src.hasUse()) {
    tgt.addUse(CodeableConcept40_N.convertCodeableConcept$1(src.getUse()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Encounter.diagnosis", "5.0", "condition", "use");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Encounter.diagnosis", tgt.getExtension(), "rank");
  return tgt;
}

function convertDiagnosisComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Encounter.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("Encounter.diagnosis", "4.0", "rank"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Encounter.diagnosis", "rank");
  for (let t of $J.iter(src.getConditionList())) {
    if ((((!tgt.hasCondition() && t.hasReference()) && !t.hasConcept()) && !t.hasId()) && !t.hasExtension()) {
      tgt.setCondition(Reference40_N.convertReference$2(t.getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Encounter.diagnosis", "5.0", "condition"), t));
    }
  }
  for (let t of $J.iter(src.getUseList())) {
    if (!tgt.hasUse()) {
      tgt.setUse(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Encounter.diagnosis", "5.0", "use"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  return tgt;
}

function convertDiagnosisComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Encounter.diagnosis'))) {
    return convertDiagnosisComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Encounter.diagnosis'))) {
    return convertDiagnosisComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosisComponent for ' + $J.describeArgs(a));
}
function convertEncounterHospitalizationComponent$1(src, tgte) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Encounter.admission');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPreAdmissionIdentifier()) {
    tgt.setPreAdmissionIdentifier(Identifier40_N.convertIdentifier$1(src.getPreAdmissionIdentifier()));
  }
  if (src.hasOrigin()) {
    tgt.setOrigin(Reference40_N.convertReference$1(src.getOrigin()));
  }
  if (src.hasAdmitSource()) {
    tgt.setAdmitSource(CodeableConcept40_N.convertCodeableConcept$1(src.getAdmitSource()));
  }
  if (src.hasReAdmission()) {
    tgt.setReAdmission(CodeableConcept40_N.convertCodeableConcept$1(src.getReAdmission()));
  }
  for (let t of $J.iter(src.getDietPreference())) {
    tgte.addDietPreference(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getSpecialCourtesy())) {
    tgte.addSpecialCourtesy(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getSpecialArrangement())) {
    tgte.addSpecialArrangement(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasDestination()) {
    tgt.setDestination(Reference40_N.convertReference$1(src.getDestination()));
  }
  if (src.hasDischargeDisposition()) {
    tgt.setDischargeDisposition(CodeableConcept40_N.convertCodeableConcept$1(src.getDischargeDisposition()));
  }
  return tgt;
}

function convertEncounterHospitalizationComponent$2(src, srce) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Encounter.hospitalization');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPreAdmissionIdentifier()) {
    tgt.setPreAdmissionIdentifier(Identifier40_N.convertIdentifier$2(src.getPreAdmissionIdentifier()));
  }
  if (src.hasOrigin()) {
    tgt.setOrigin(Reference40_N.convertReference$2(src.getOrigin()));
  }
  if (src.hasAdmitSource()) {
    tgt.setAdmitSource(CodeableConcept40_N.convertCodeableConcept$2(src.getAdmitSource()));
  }
  if (src.hasReAdmission()) {
    tgt.setReAdmission(CodeableConcept40_N.convertCodeableConcept$2(src.getReAdmission()));
  }
  for (let t of $J.iter(srce.getDietPreferenceList())) {
    tgt.addDietPreference(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(srce.getSpecialCourtesyList())) {
    tgt.addSpecialCourtesy(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(srce.getSpecialArrangementList())) {
    tgt.addSpecialArrangement(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasDestination()) {
    tgt.setDestination(Reference40_N.convertReference$2(src.getDestination()));
  }
  if (src.hasDischargeDisposition()) {
    tgt.setDischargeDisposition(CodeableConcept40_N.convertCodeableConcept$2(src.getDischargeDisposition()));
  }
  return tgt;
}

function convertEncounterHospitalizationComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Encounter.hospitalization')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Encounter'))) {
    return convertEncounterHospitalizationComponent$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Encounter.admission')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Encounter'))) {
    return convertEncounterHospitalizationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEncounterHospitalizationComponent for ' + $J.describeArgs(a));
}
function convertEncounterLocationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Encounter.location');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertEncounterLocationStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasPhysicalType()) {
    tgt.setForm(CodeableConcept40_N.convertCodeableConcept$1(src.getPhysicalType()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertEncounterLocationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Encounter.location');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertEncounterLocationStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasForm()) {
    tgt.setPhysicalType(CodeableConcept40_N.convertCodeableConcept$2(src.getForm()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertEncounterLocationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Encounter.location'))) {
    return convertEncounterLocationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Encounter.location'))) {
    return convertEncounterLocationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEncounterLocationComponent for ' + $J.describeArgs(a));
}
function convertEncounterLocationStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Encounter.EncounterLocationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "planned":
        tgt.setValue("planned");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "reserved":
        tgt.setValue("reserved");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEncounterLocationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Encounter.EncounterLocationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "planned":
        tgt.setValue("planned");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "reserved":
        tgt.setValue("reserved");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEncounterLocationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEncounterLocationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEncounterLocationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEncounterLocationStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  REASON_URL,
  REASON_USE_EXTENSION_URL,
  CLASS_EXTENSION_URL,
  convertReasons,
  convertReasons$1,
  convertReasons$2,
  reasonValues,
  convertEncounter,
  convertEncounter$1,
  convertEncounter$2,
  convertEncounterStatus,
  convertEncounterStatus$1,
  convertEncounterStatus$2,
  convertEncounterParticipantComponent,
  convertEncounterParticipantComponent$1,
  convertEncounterParticipantComponent$2,
  convertDiagnosisComponent,
  convertDiagnosisComponent$1,
  convertDiagnosisComponent$2,
  convertEncounterHospitalizationComponent,
  convertEncounterHospitalizationComponent$1,
  convertEncounterHospitalizationComponent$2,
  convertEncounterLocationComponent,
  convertEncounterLocationComponent$1,
  convertEncounterLocationComponent$2,
  convertEncounterLocationStatus,
  convertEncounterLocationStatus$1,
  convertEncounterLocationStatus$2
});
