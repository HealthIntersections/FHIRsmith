//
// Generated from conv40_N/resources40_N/Immunization40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');


function convertImmunization$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Immunization');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Immunization", tgt.getExtension(), "recorded", "education");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Immunization", "5.0", ["basedOn", "administeredProduct", "supportingInformation"], CrossVersionElements40_N.urls("Immunization", "6.0", [], CrossVersionElements40_N.url("Immunization", "5.0", "manufacturer"), CrossVersionElements40_N.url("Immunization", "5.0", "programEligibility"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "basedOn", "administeredProduct", "supportingInformation");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertImmunizationStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$1(src.getStatusReason()));
  }
  if (src.hasVaccineCode()) {
    tgt.setVaccineCode(CodeableConcept40_N.convertCodeableConcept$1(src.getVaccineCode()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$1(src.getPatient()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasPrimarySource()) {
    tgt.setPrimarySourceElement(Boolean40_N.convertBoolean$1(src.getPrimarySourceElement()));
  }
  if (src.hasReportOrigin()) {
    tgt.setInformationSource(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getReportOrigin()));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  if (src.hasManufacturer()) {
    tgt.setManufacturer(Reference40_N.convertReferenceToCodeableReference(src.getManufacturer()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "manufacturer");
  if (src.hasLotNumber()) {
    tgt.setLotNumberElement(String40_N.convertString$1(src.getLotNumberElement()));
  }
  if (src.hasExpirationDate()) {
    tgt.setExpirationDateElement(Date40_N.convertDate$1(src.getExpirationDateElement()));
  }
  if (src.hasSite()) {
    tgt.setSite(CodeableConcept40_N.convertCodeableConcept$1(src.getSite()));
  }
  if (src.hasRoute()) {
    tgt.setRoute(CodeableConcept40_N.convertCodeableConcept$1(src.getRoute()));
  }
  if (src.hasDoseQuantity()) {
    tgt.setDoseQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getDoseQuantity()));
  }
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(convertImmunizationPerformerComponent$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  if (src.hasIsSubpotent()) {
    tgt.setIsSubpotentElement(Boolean40_N.convertBoolean$1(src.getIsSubpotentElement()));
  }
  for (let t of $J.iter(src.getSubpotentReason())) {
    tgt.addSubpotentReason(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getProgramEligibility())) {
    tgt.addProgramEligibility().setProgramStatus(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "programEligibility");
  if (src.hasFundingSource()) {
    tgt.setFundingSource(CodeableConcept40_N.convertCodeableConcept$1(src.getFundingSource()));
  }
  for (let t of $J.iter(src.getReaction())) {
    tgt.addReaction(convertImmunizationReactionComponent$1(t));
  }
  for (let t of $J.iter(src.getProtocolApplied())) {
    tgt.addProtocolApplied(convertImmunizationProtocolAppliedComponent$1(t));
  }
  return tgt;
}

function convertImmunization$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Immunization');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Immunization", "4.0", ["recorded", "education"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Immunization", "recorded", "education");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "basedOn", "administeredProduct", "supportingInformation");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertImmunizationStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$2(src.getStatusReason()));
  }
  if (src.hasVaccineCode()) {
    tgt.setVaccineCode(CodeableConcept40_N.convertCodeableConcept$2(src.getVaccineCode()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getPatient()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasPrimarySource()) {
    tgt.setPrimarySourceElement(Boolean40_N.convertBoolean$2(src.getPrimarySourceElement()));
  }
  if (src.hasInformationSource()) {
    tgt.setReportOrigin(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getInformationSource()));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  if (src.hasManufacturer()) {
    if (src.getManufacturer().hasReference()) {
      tgt.setManufacturer(Reference40_N.convertReference$2(src.getManufacturer().getReference()));
    }
    if ((src.getManufacturer().hasConcept() || src.getManufacturer().hasId()) || src.getManufacturer().hasExtension()) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Immunization", "5.0", "manufacturer"), src.getManufacturer()));
    }
  }
  if (src.hasLotNumber()) {
    tgt.setLotNumberElement(String40_N.convertString$2(src.getLotNumberElement()));
  }
  if (src.hasExpirationDate()) {
    tgt.setExpirationDateElement(Date40_N.convertDate$2(src.getExpirationDateElement()));
  }
  if (src.hasSite()) {
    tgt.setSite(CodeableConcept40_N.convertCodeableConcept$2(src.getSite()));
  }
  if (src.hasRoute()) {
    tgt.setRoute(CodeableConcept40_N.convertCodeableConcept$2(src.getRoute()));
  }
  if (src.hasDoseQuantity()) {
    tgt.setDoseQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getDoseQuantity()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(convertImmunizationPerformerComponent$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  if (src.hasIsSubpotent()) {
    tgt.setIsSubpotentElement(Boolean40_N.convertBoolean$2(src.getIsSubpotentElement()));
  }
  for (let t of $J.iter(src.getSubpotentReasonList())) {
    tgt.addSubpotentReason(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getProgramEligibilityList())) {
    if ((((t.hasProgramStatus() && !t.hasProgram()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      tgt.addProgramEligibility(CodeableConcept40_N.convertCodeableConcept$2(t.getProgramStatus()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Immunization", "5.0", "programEligibility"), t));
    }
  }
  if (src.hasFundingSource()) {
    tgt.setFundingSource(CodeableConcept40_N.convertCodeableConcept$2(src.getFundingSource()));
  }
  for (let t of $J.iter(src.getReactionList())) {
    tgt.addReaction(convertImmunizationReactionComponent$2(t));
  }
  for (let t of $J.iter(src.getProtocolAppliedList())) {
    tgt.addProtocolApplied(convertImmunizationProtocolAppliedComponent$2(t));
  }
  return tgt;
}

function convertImmunization(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Immunization'))) {
    return convertImmunization$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Immunization'))) {
    return convertImmunization$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImmunization for ' + $J.describeArgs(a));
}
function convertImmunizationStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Immunization.ImmunizationStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertImmunizationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Immunization.ImmunizationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertImmunizationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertImmunizationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertImmunizationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImmunizationStatus for ' + $J.describeArgs(a));
}
function convertImmunizationPerformerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Immunization.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$1(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$1(src.getActor()));
  }
  return tgt;
}

function convertImmunizationPerformerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Immunization.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$2(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$2(src.getActor()));
  }
  return tgt;
}

function convertImmunizationPerformerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Immunization.performer'))) {
    return convertImmunizationPerformerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Immunization.performer'))) {
    return convertImmunizationPerformerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImmunizationPerformerComponent for ' + $J.describeArgs(a));
}
function convertImmunizationReactionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Immunization.reaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("Immunization.reaction", "5.0", "manifestation"));
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasDetail()) {
    tgt.setManifestation(Reference40_N.convertReferenceToCodeableReference(src.getDetail()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Immunization.reaction", "5.0", "manifestation");
  if (src.hasReported()) {
    tgt.setReportedElement(Boolean40_N.convertBoolean$1(src.getReportedElement()));
  }
  return tgt;
}

function convertImmunizationReactionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Immunization.reaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasManifestation()) {
    if (src.getManifestation().hasReference()) {
      tgt.setDetail(Reference40_N.convertReference$2(src.getManifestation().getReference()));
    }
    if ((src.getManifestation().hasConcept() || src.getManifestation().hasId()) || src.getManifestation().hasExtension()) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Immunization.reaction", "5.0", "manifestation"), src.getManifestation()));
    }
  }
  if (src.hasReported()) {
    tgt.setReportedElement(Boolean40_N.convertBoolean$2(src.getReportedElement()));
  }
  return tgt;
}

function convertImmunizationReactionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Immunization.reaction'))) {
    return convertImmunizationReactionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Immunization.reaction'))) {
    return convertImmunizationReactionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImmunizationReactionComponent for ' + $J.describeArgs(a));
}
function convertImmunizationProtocolAppliedComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Immunization.protocolApplied');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSeries()) {
    tgt.setSeriesElement(String40_N.convertString$1(src.getSeriesElement()));
  }
  if (src.hasAuthority()) {
    tgt.setAuthority(Reference40_N.convertReference$1(src.getAuthority()));
  }
  for (let t of $J.iter(src.getTargetDisease())) {
    tgt.addTargetDisease(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasDoseNumber()) {
    tgt.setDoseNumber(Utilities40_N.convertPositiveIntOrStringToCodeableConcept$2(src.getDoseNumber(), CrossVersionElements40_N.url("Immunization.protocolApplied", "6.0", "doseNumber")));
  }
  if (src.hasSeriesDoses()) {
    tgt.setSeriesDoses(Utilities40_N.convertPositiveIntOrStringToCodeableConcept$2(src.getSeriesDoses(), CrossVersionElements40_N.url("Immunization.protocolApplied", "6.0", "seriesDoses")));
  }
  return tgt;
}

function convertImmunizationProtocolAppliedComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Immunization.protocolApplied');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSeries()) {
    tgt.setSeriesElement(String40_N.convertString$2(src.getSeriesElement()));
  }
  if (src.hasAuthority()) {
    tgt.setAuthority(Reference40_N.convertReference$2(src.getAuthority()));
  }
  for (let t of $J.iter(src.getTargetDiseaseList())) {
    tgt.addTargetDisease(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasDoseNumber()) {
    tgt.setDoseNumber(Utilities40_N.convertCodeableConceptToPositiveIntOrString$2(src.getDoseNumber(), CrossVersionElements40_N.url("Immunization.protocolApplied", "6.0", "doseNumber")));
  }
  if (src.hasSeriesDoses()) {
    tgt.setSeriesDoses(Utilities40_N.convertCodeableConceptToPositiveIntOrString$2(src.getSeriesDoses(), CrossVersionElements40_N.url("Immunization.protocolApplied", "6.0", "seriesDoses")));
  }
  return tgt;
}

function convertImmunizationProtocolAppliedComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Immunization.protocolApplied'))) {
    return convertImmunizationProtocolAppliedComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Immunization.protocolApplied'))) {
    return convertImmunizationProtocolAppliedComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImmunizationProtocolAppliedComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertImmunization,
  convertImmunization$1,
  convertImmunization$2,
  convertImmunizationStatus,
  convertImmunizationStatus$1,
  convertImmunizationStatus$2,
  convertImmunizationPerformerComponent,
  convertImmunizationPerformerComponent$1,
  convertImmunizationPerformerComponent$2,
  convertImmunizationReactionComponent,
  convertImmunizationReactionComponent$1,
  convertImmunizationReactionComponent$2,
  convertImmunizationProtocolAppliedComponent,
  convertImmunizationProtocolAppliedComponent$1,
  convertImmunizationProtocolAppliedComponent$2
});
