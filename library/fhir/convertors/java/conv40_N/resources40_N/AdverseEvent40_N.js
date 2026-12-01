//
// Generated from conv40_N/resources40_N/AdverseEvent40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const V5 = ["expectedInResearchStudy", "contributingFactor", "preventiveAction", "mitigatingAction", "note"];
const V5_LISTS = ["identifier", "resultingEffect", "outcome", "participant", "supportingInfo"];
const R4_ONLY = ["severity", "referenceDocument"];

function convertAdverseEvent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AdverseEvent');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("AdverseEvent", "5.0", V5, CrossVersionElements40_N.urls("AdverseEvent", "5.0", V5_LISTS, CrossVersionElements40_N.url("AdverseEvent", "6.0", "effect"), url("status"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "status");
  if (!tgt.hasStatus()) {
    tgt.setStatus("unknown");
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "AdverseEvent", tgt.getExtension(), R4_ONLY);
  if (src.hasIdentifier()) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "identifier");
  if (src.hasActuality()) {
    tgt.setActualityElement($J.enumeration('r6', 'org.hl7.fhir.model.core.AdverseEvent.AdverseEventActuality'));
    CrossVersionElements40_N.copyCodeToR6(src.getActualityElement(), tgt.getActualityElement(), src.fhirType(), "actuality");
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasEvent()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getEvent()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasDate()) {
    tgt.setEffect(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "effect");
  if (src.hasDetected()) {
    tgt.setDetectedElement(DateTime40_N.convertDateTime$1(src.getDetectedElement()));
  }
  if (src.hasRecordedDate()) {
    tgt.setRecordedDateElement(DateTime40_N.convertDateTime$1(src.getRecordedDateElement()));
  }
  for (let t of $J.iter(src.getResultingCondition())) {
    tgt.addResultingEffect(Reference40_N.convertReferenceToCodeableReference(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "resultingEffect");
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  if (src.hasSeriousness()) {
    tgt.setSeriousness(CodeableConcept40_N.convertCodeableConcept$1(src.getSeriousness()));
  }
  if (src.hasOutcome()) {
    tgt.addOutcome(CodeableConcept40_N.convertCodeableConcept$1(src.getOutcome()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "outcome");
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$1(src.getRecorder()));
  }
  for (let t of $J.iter(src.getContributor())) {
    tgt.addParticipant().setActor(Reference40_N.convertReference$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "participant");
  for (let t of $J.iter(src.getStudy())) {
    tgt.addStudy(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getSuspectEntity())) {
    tgt.addSuspectEntity(convertAdverseEventSuspectEntityComponent$1(t));
  }
  for (let t of $J.iter(src.getSubjectMedicalHistory())) {
    tgt.addSupportingInfo(Reference40_N.convertReferenceToCodeableReference(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "supportingInfo");
  return tgt;
}

function convertAdverseEvent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AdverseEvent');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("AdverseEvent", "4.0", R4_ONLY));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "AdverseEvent", R4_ONLY);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  if (src.hasStatus() && (((src.getStatus() !== "unknown") || src.getStatusElement().hasExtension()) || src.getStatusElement().hasId())) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "status");
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    if (!tgt.hasIdentifier()) {
      tgt.setIdentifier(Identifier40_N.convertIdentifier$2(t));
    } else {
      tgt.addExtension(url("identifier"), Identifier40_N.convertIdentifier$2(t));
    }
  }
  if (src.hasActuality()) {
    tgt.setActualityElement($J.enumeration('r4', 'org.hl7.fhir.r4.model.AdverseEvent.AdverseEventActuality'));
    CrossVersionElements40_N.copyCodeToR4(src.getActualityElement(), tgt.getActualityElement(), src.fhirType(), "actuality");
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasCode()) {
    tgt.setEvent(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if ($J.isInstance(src.getEffect(), 'r6', 'DateTimeType')) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2($J.cast(src.getEffect(), 'r6', 'DateTimeType')));
  } else if (src.hasEffect()) {
    tgt.addExtension(CrossVersionElements40_N.url("AdverseEvent", "6.0", "effect"), $J.context('40_N').getVersionConvertor_40_N().convertType(src.getEffect()));
  }
  if (src.hasDetected()) {
    tgt.setDetectedElement(DateTime40_N.convertDateTime$2(src.getDetectedElement()));
  }
  if (src.hasRecordedDate()) {
    tgt.setRecordedDateElement(DateTime40_N.convertDateTime$2(src.getRecordedDateElement()));
  }
  for (let t of $J.iter(src.getResultingEffectList())) {
    if (isReferenceOnly(t)) {
      tgt.addResultingCondition(Reference40_N.convertReference$2(t.getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(url("resultingEffect"), t));
    }
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  if (src.hasSeriousness()) {
    tgt.setSeriousness(CodeableConcept40_N.convertCodeableConcept$2(src.getSeriousness()));
  }
  for (let t of $J.iter(src.getOutcomeList())) {
    if (!tgt.hasOutcome()) {
      tgt.setOutcome(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(url("outcome"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$2(src.getRecorder()));
  }
  for (let t of $J.iter(src.getParticipantList())) {
    if ((((t.hasActor() && !t.hasFunction()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      tgt.addContributor(Reference40_N.convertReference$2(t.getActor()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(url("participant"), t));
    }
  }
  for (let t of $J.iter(src.getStudyList())) {
    tgt.addStudy(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getSuspectEntityList())) {
    tgt.addSuspectEntity(convertAdverseEventSuspectEntityComponent$2(t));
  }
  for (let t of $J.iter(src.getSupportingInfoList())) {
    if (isReferenceOnly(t)) {
      tgt.addSubjectMedicalHistory(Reference40_N.convertReference$2(t.getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(url("supportingInfo"), t));
    }
  }
  return tgt;
}

function convertAdverseEvent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AdverseEvent'))) {
    return convertAdverseEvent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AdverseEvent'))) {
    return convertAdverseEvent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAdverseEvent for ' + $J.describeArgs(a));
}
function url(name) {
  return CrossVersionElements40_N.url("AdverseEvent", "5.0", name);
}

function isReferenceOnly(t) {
  return ((t.hasReference() && !t.hasConcept()) && !t.hasId()) && !t.hasExtension();
}

function convertAdverseEventSuspectEntityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AdverseEvent.suspectEntity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("AdverseEvent.suspectEntity", "5.0", "instance"), CrossVersionElements40_N.url("AdverseEvent.suspectEntity", "6.0", "occurrence"));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "AdverseEvent.suspectEntity", "5.0", "instance");
  if (!tgt.hasInstance() && src.hasInstance()) {
    tgt.setInstance(Reference40_N.convertReferenceToCodeableReference(src.getInstance()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "AdverseEvent.suspectEntity", "6.0", "occurrence");
  if (src.hasCausality()) {
    tgt.setCausality(convertAdverseEventSuspectEntityCausalityComponent$1(src.getCausalityFirstRep()));
  }
  for (let i = 1; i < $J.m(src.getCausality(), "size"); i++) {
    tgt.addExtension(CrossVersionDatatype40_N.convertR4ElementToExtension(CrossVersionElements40_N.url("AdverseEvent.suspectEntity", "4.0", "causality"), $J.m(src.getCausality(), "get", i)));
  }
  return tgt;
}

function convertAdverseEventSuspectEntityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AdverseEvent.suspectEntity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("AdverseEvent.suspectEntity", "4.0", "causality"));
  if (src.hasInstance()) {
    if (src.getInstance().hasReference()) {
      tgt.setInstance(Reference40_N.convertReference$2(src.getInstance().getReference()));
    }
    if (!isReferenceOnly(src.getInstance())) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("AdverseEvent.suspectEntity", "5.0", "instance"), src.getInstance()));
    }
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "AdverseEvent.suspectEntity", tgt.getExtension(), "6.0", "occurrence");
  if (src.hasCausality()) {
    tgt.addCausality(convertAdverseEventSuspectEntityCausalityComponent$2(src.getCausality()));
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "AdverseEvent.suspectEntity", "causality");
  return tgt;
}

function convertAdverseEventSuspectEntityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AdverseEvent.suspectEntity'))) {
    return convertAdverseEventSuspectEntityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AdverseEvent.suspectEntity'))) {
    return convertAdverseEventSuspectEntityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAdverseEventSuspectEntityComponent for ' + $J.describeArgs(a));
}
function convertAdverseEventSuspectEntityCausalityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AdverseEvent.suspectEntity.causality');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.r4ElementsToExtensions(src, "AdverseEvent.suspectEntity.causality", tgt.getExtension(), "productRelatedness");
  if (src.hasAssessment()) {
    tgt.setEntityRelatedness(CodeableConcept40_N.convertCodeableConcept$1(src.getAssessment()));
  }
  if (src.hasMethod()) {
    tgt.setAssessmentMethod(CodeableConcept40_N.convertCodeableConcept$1(src.getMethod()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$1(src.getAuthor()));
  }
  return tgt;
}

function convertAdverseEventSuspectEntityCausalityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AdverseEvent.suspectEntity.causality');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("AdverseEvent.suspectEntity.causality", "4.0", "productRelatedness"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "AdverseEvent.suspectEntity.causality", "productRelatedness");
  if (src.hasEntityRelatedness()) {
    tgt.setAssessment(CodeableConcept40_N.convertCodeableConcept$2(src.getEntityRelatedness()));
  }
  if (src.hasAssessmentMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$2(src.getAssessmentMethod()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$2(src.getAuthor()));
  }
  return tgt;
}

function convertAdverseEventSuspectEntityCausalityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AdverseEvent.suspectEntity.causality'))) {
    return convertAdverseEventSuspectEntityCausalityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AdverseEvent.suspectEntity.causality'))) {
    return convertAdverseEventSuspectEntityCausalityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAdverseEventSuspectEntityCausalityComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  V5,
  V5_LISTS,
  R4_ONLY,
  convertAdverseEvent,
  convertAdverseEvent$1,
  convertAdverseEvent$2,
  url,
  isReferenceOnly,
  convertAdverseEventSuspectEntityComponent,
  convertAdverseEventSuspectEntityComponent$1,
  convertAdverseEventSuspectEntityComponent$2,
  convertAdverseEventSuspectEntityCausalityComponent,
  convertAdverseEventSuspectEntityCausalityComponent$1,
  convertAdverseEventSuspectEntityCausalityComponent$2
});
