//
// Generated from conv40_N/resources40_N/RiskAssessment40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Decimal40_N = require('../datatypes40_N/primitive40_N/Decimal40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertRiskAssessment$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'RiskAssessment');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasBasedOn()) {
    tgt.setBasedOn(Reference40_N.convertReference$1(src.getBasedOn()));
  }
  if (src.hasParent()) {
    tgt.setParent(Reference40_N.convertReference$1(src.getParent()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertRiskAssessmentStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$1(src.getMethod()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasCondition()) {
    tgt.setCondition(Reference40_N.convertReference$1(src.getCondition()));
  }
  if (src.hasPerformer()) {
    tgt.setPerformer(Reference40_N.convertReference$1(src.getPerformer()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getBasis())) {
    tgt.addBasis(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getPrediction())) {
    tgt.addPrediction(convertRiskAssessmentPredictionComponent$1(t));
  }
  if (src.hasMitigation()) {
    tgt.setMitigationElement(String40_N.convertString$1(src.getMitigationElement()));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertRiskAssessment$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'RiskAssessment');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasBasedOn()) {
    tgt.setBasedOn(Reference40_N.convertReference$2(src.getBasedOn()));
  }
  if (src.hasParent()) {
    tgt.setParent(Reference40_N.convertReference$2(src.getParent()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertRiskAssessmentStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$2(src.getMethod()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasCondition()) {
    tgt.setCondition(Reference40_N.convertReference$2(src.getCondition()));
  }
  if (src.hasPerformer()) {
    tgt.setPerformer(Reference40_N.convertReference$2(src.getPerformer()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getBasisList())) {
    tgt.addBasis(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getPredictionList())) {
    tgt.addPrediction(convertRiskAssessmentPredictionComponent$2(t));
  }
  if (src.hasMitigation()) {
    tgt.setMitigationElement(String40_N.convertString$2(src.getMitigationElement()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertRiskAssessment(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RiskAssessment'))) {
    return convertRiskAssessment$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RiskAssessment'))) {
    return convertRiskAssessment$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRiskAssessment for ' + $J.describeArgs(a));
}
function convertRiskAssessmentStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ObservationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "registered":
        tgt.setValue("registered");
        break;
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "amended":
        tgt.setValue("amended");
        break;
      case "corrected":
        tgt.setValue("corrected");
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

function convertRiskAssessmentStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.RiskAssessment.RiskAssessmentStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "registered":
        tgt.setValue("registered");
        break;
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "amended":
        tgt.setValue("amended");
        break;
      case "corrected":
        tgt.setValue("corrected");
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

function convertRiskAssessmentStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRiskAssessmentStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRiskAssessmentStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRiskAssessmentStatus for ' + $J.describeArgs(a));
}
function convertRiskAssessmentPredictionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'RiskAssessment.prediction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_RISK_PREDICTION_PROBABILITY);
  if (src.hasOutcome()) {
    tgt.setOutcome(CodeableConcept40_N.convertCodeableConcept$1(src.getOutcome()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "probability", tgt, tgt.getExtension());
  if (src.hasExtension(VersionConvertorConstants.EXT_RISK_PREDICTION_PROBABILITY)) {
    tgt.setProbability($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_RISK_PREDICTION_PROBABILITY).getValue()));
  }
  if (src.hasQualitativeRisk()) {
    tgt.setQualitativeRisk(CodeableConcept40_N.convertCodeableConcept$1(src.getQualitativeRisk()));
  }
  if (src.hasRelativeRisk()) {
    tgt.setRelativeRiskElement(Decimal40_N.convertDecimal$1(src.getRelativeRiskElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "when", tgt, tgt.getExtension());
  if (src.hasRationale()) {
    tgt.setRationaleElement(String40_N.convertString$1(src.getRationaleElement()));
  }
  return tgt;
}

function convertRiskAssessmentPredictionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'RiskAssessment.prediction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOutcome()) {
    tgt.setOutcome(CodeableConcept40_N.convertCodeableConcept$2(src.getOutcome()));
  }
  if (src.hasProbability()) {
    if ($J.isInstance(src.getProbability(), 'r6', 'Quantity')) {
      tgt.addExtension(VersionConvertorConstants.EXT_RISK_PREDICTION_PROBABILITY, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getProbability()));
    } else {
      tgt.setProbability($J.context('40_N').getVersionConvertor_40_N().convertType(src.getProbability()));
    }
  }
  if (src.hasQualitativeRisk()) {
    tgt.setQualitativeRisk(CodeableConcept40_N.convertCodeableConcept$2(src.getQualitativeRisk()));
  }
  if (src.hasRelativeRisk()) {
    tgt.setRelativeRiskElement(Decimal40_N.convertDecimal$2(src.getRelativeRiskElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "when", tgt, tgt.getExtension());
  if (src.hasRationale()) {
    tgt.setRationaleElement(String40_N.convertString$2(src.getRationaleElement()));
  }
  return tgt;
}

function convertRiskAssessmentPredictionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RiskAssessment.prediction'))) {
    return convertRiskAssessmentPredictionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RiskAssessment.prediction'))) {
    return convertRiskAssessmentPredictionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRiskAssessmentPredictionComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertRiskAssessment,
  convertRiskAssessment$1,
  convertRiskAssessment$2,
  convertRiskAssessmentStatus,
  convertRiskAssessmentStatus$1,
  convertRiskAssessmentStatus$2,
  convertRiskAssessmentPredictionComponent,
  convertRiskAssessmentPredictionComponent$1,
  convertRiskAssessmentPredictionComponent$2
});
