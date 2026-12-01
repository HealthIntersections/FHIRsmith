//
// Generated from conv40_N/resources40_N/AllergyIntolerance40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const TYPE_SYSTEM = "http://hl7.org/fhir/allergy-intolerance-type";
const CATEGORY_SYSTEM = "http://hl7.org/fhir/allergy-intolerance-category";
const TYPE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-AllergyIntolerance.type";
const CATEGORY_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-AllergyIntolerance.category";

function convertAllergyIntolerance$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AllergyIntolerance');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasClinicalStatus()) {
    tgt.setClinicalStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getClinicalStatus()));
  }
  if (src.hasVerificationStatus()) {
    tgt.setVerificationStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getVerificationStatus()));
  }
  if (src.hasType()) {
    let kept = CodeableConcept40_N.keptCodeableConcept(src.getTypeElement(), TYPE_EXTENSION_URL);
    tgt.setType((kept != null) ? kept : convertAllergyIntoleranceType$1(src.getTypeElement()));
  }
  for (let t of $J.iter(src.getCategory())) {
    let kept = CodeableConcept40_N.keptCodeableConcept(t, CATEGORY_EXTENSION_URL);
    tgt.addCategory((kept != null) ? kept : convertAllergyIntoleranceCategory$1(t));
  }
  if (src.hasCriticality()) {
    tgt.setCriticalityElement(CrossVersionElements40_N.toR6Code(src.getCriticalityElement(), convertAllergyIntoleranceCriticality$1(src.getCriticalityElement()), src.fhirType(), "criticality"));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$1(src.getPatient()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "onset", tgt, tgt.getExtension());
  if (src.hasRecordedDate()) {
    tgt.setRecordedDateElement(DateTime40_N.convertDateTime$1(src.getRecordedDateElement()));
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$1(src.getRecorder()));
  }
  if (src.hasAsserter()) {
    tgt.setAsserter(Reference40_N.convertReference$1(src.getAsserter()));
  }
  if (src.hasLastOccurrence()) {
    tgt.setLastOccurrenceElement(DateTime40_N.convertDateTime$1(src.getLastOccurrenceElement()));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getReaction())) {
    tgt.addReaction(convertAllergyIntoleranceReactionComponent$1(t));
  }
  return tgt;
}

function convertAllergyIntolerance$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AllergyIntolerance');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasClinicalStatus()) {
    tgt.setClinicalStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getClinicalStatus()));
  }
  if (src.hasVerificationStatus()) {
    tgt.setVerificationStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getVerificationStatus()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(convertAllergyIntoleranceType$2(src.getType()));
    CodeableConcept40_N.keepCodeableConcept(src.getType(), tgt.getTypeElement(), convertAllergyIntoleranceType$1(tgt.getTypeElement()), TYPE_EXTENSION_URL);
  }
  for (let t of $J.iter(src.getCategoryList())) {
    let c = convertAllergyIntoleranceCategory$2(t);
    CodeableConcept40_N.keepCodeableConcept(t, c, convertAllergyIntoleranceCategory$1(c), CATEGORY_EXTENSION_URL);
    $J.m(tgt.getCategory(), "add", c);
  }
  if (src.hasCriticality()) {
    tgt.setCriticalityElement(CrossVersionElements40_N.toR4Code(src.getCriticalityElement(), convertAllergyIntoleranceCriticality$2(src.getCriticalityElement()), src.fhirType(), "criticality"));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getPatient()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "onset", tgt, tgt.getExtension());
  if (src.hasRecordedDate()) {
    tgt.setRecordedDateElement(DateTime40_N.convertDateTime$2(src.getRecordedDateElement()));
  }
  if (src.hasRecorder()) {
    tgt.setRecorder(Reference40_N.convertReference$2(src.getRecorder()));
  }
  if (src.hasAsserter()) {
    tgt.setAsserter(Reference40_N.convertReference$2(src.getAsserter()));
  }
  if (src.hasLastOccurrence()) {
    tgt.setLastOccurrenceElement(DateTime40_N.convertDateTime$2(src.getLastOccurrenceElement()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getReactionList())) {
    tgt.addReaction(convertAllergyIntoleranceReactionComponent$2(t));
  }
  return tgt;
}

function convertAllergyIntolerance(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AllergyIntolerance'))) {
    return convertAllergyIntolerance$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AllergyIntolerance'))) {
    return convertAllergyIntolerance$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAllergyIntolerance for ' + $J.describeArgs(a));
}
function convertAllergyIntoleranceType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    // (nothing - as in the Java)
  } else {
    switch (src.getValue()) {
      case "allergy":
        tgt.addCoding(TYPE_SYSTEM, "allergy", "Allergy");
        break;
      case "intolerance":
        tgt.addCoding(TYPE_SYSTEM, "intolerance", "Intolerance");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertAllergyIntoleranceType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding(TYPE_SYSTEM, "allergy")) {
    tgt.setValue("allergy");
  } else if (src.hasCoding(TYPE_SYSTEM, "intolerance")) {
    tgt.setValue("intolerance");
  }
  return tgt;
}

function convertAllergyIntoleranceType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertAllergyIntoleranceType$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAllergyIntoleranceType$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAllergyIntoleranceType for ' + $J.describeArgs(a));
}
function convertAllergyIntoleranceCategory$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    switch (src.getValue()) {
      case "food":
        tgt.addCoding(CATEGORY_SYSTEM, "food", "Food");
        break;
      case "medication":
        tgt.addCoding(CATEGORY_SYSTEM, "medication", "Medication");
        break;
      case "environment":
        tgt.addCoding(CATEGORY_SYSTEM, "environment", "Environment");
        break;
      case "biologic":
        tgt.addCoding(CATEGORY_SYSTEM, "biologic", "Biologic");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertAllergyIntoleranceCategory$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceCategory');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding(CATEGORY_SYSTEM, "food")) {
    tgt.setValue("food");
  } else if (src.hasCoding(CATEGORY_SYSTEM, "medication")) {
    tgt.setValue("medication");
  } else if (src.hasCoding(CATEGORY_SYSTEM, "environment")) {
    tgt.setValue("environment");
  } else if (src.hasCoding(CATEGORY_SYSTEM, "biologic")) {
    tgt.setValue("biologic");
  }
  return tgt;
}

function convertAllergyIntoleranceCategory(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertAllergyIntoleranceCategory$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAllergyIntoleranceCategory$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAllergyIntoleranceCategory for ' + $J.describeArgs(a));
}
function convertAllergyIntoleranceCriticality$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.AllergyIntolerance.AllergyIntoleranceCriticality');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "low":
        tgt.setValue("low");
        break;
      case "high":
        tgt.setValue("high");
        break;
      case "unable-to-assess":
        tgt.setValue("unable-to-assess");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAllergyIntoleranceCriticality$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceCriticality');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "low":
        tgt.setValue("low");
        break;
      case "high":
        tgt.setValue("high");
        break;
      case "unable-to-assess":
        tgt.setValue("unable-to-assess");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAllergyIntoleranceCriticality(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAllergyIntoleranceCriticality$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAllergyIntoleranceCriticality$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAllergyIntoleranceCriticality for ' + $J.describeArgs(a));
}
function convertAllergyIntoleranceReactionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AllergyIntolerance.reaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSubstance()) {
    tgt.setSubstance(CodeableConcept40_N.convertCodeableConcept$1(src.getSubstance()));
  }
  for (let t of $J.iter(src.getManifestation())) {
    tgt.addManifestation(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasOnset()) {
    tgt.setOnsetElement(DateTime40_N.convertDateTime$1(src.getOnsetElement()));
  }
  if (src.hasSeverity()) {
    tgt.setSeverityElement(CrossVersionElements40_N.toR6Code(src.getSeverityElement(), convertAllergyIntoleranceSeverity$1(src.getSeverityElement()), src.fhirType(), "severity"));
  }
  if (src.hasExposureRoute()) {
    tgt.setExposureRoute(CodeableConcept40_N.convertCodeableConcept$1(src.getExposureRoute()));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertAllergyIntoleranceReactionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AllergyIntolerance.reaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSubstance()) {
    tgt.setSubstance(CodeableConcept40_N.convertCodeableConcept$2(src.getSubstance()));
  }
  for (let t of $J.iter(src.getManifestationList())) {
    tgt.addManifestation(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasOnset()) {
    tgt.setOnsetElement(DateTime40_N.convertDateTime$2(src.getOnsetElement()));
  }
  if (src.hasSeverity()) {
    tgt.setSeverityElement(CrossVersionElements40_N.toR4Code(src.getSeverityElement(), convertAllergyIntoleranceSeverity$2(src.getSeverityElement()), src.fhirType(), "severity"));
  }
  if (src.hasExposureRoute()) {
    tgt.setExposureRoute(CodeableConcept40_N.convertCodeableConcept$2(src.getExposureRoute()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertAllergyIntoleranceReactionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AllergyIntolerance.reaction'))) {
    return convertAllergyIntoleranceReactionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AllergyIntolerance.reaction'))) {
    return convertAllergyIntoleranceReactionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAllergyIntoleranceReactionComponent for ' + $J.describeArgs(a));
}
function convertAllergyIntoleranceSeverity$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.AllergyIntolerance.AllergyIntoleranceSeverity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "mild":
        tgt.setValue("mild");
        break;
      case "moderate":
        tgt.setValue("moderate");
        break;
      case "severe":
        tgt.setValue("severe");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAllergyIntoleranceSeverity$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceSeverity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "mild":
        tgt.setValue("mild");
        break;
      case "moderate":
        tgt.setValue("moderate");
        break;
      case "severe":
        tgt.setValue("severe");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAllergyIntoleranceSeverity(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAllergyIntoleranceSeverity$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAllergyIntoleranceSeverity$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAllergyIntoleranceSeverity for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  TYPE_SYSTEM,
  CATEGORY_SYSTEM,
  TYPE_EXTENSION_URL,
  CATEGORY_EXTENSION_URL,
  convertAllergyIntolerance,
  convertAllergyIntolerance$1,
  convertAllergyIntolerance$2,
  convertAllergyIntoleranceType,
  convertAllergyIntoleranceType$1,
  convertAllergyIntoleranceType$2,
  convertAllergyIntoleranceCategory,
  convertAllergyIntoleranceCategory$1,
  convertAllergyIntoleranceCategory$2,
  convertAllergyIntoleranceCriticality,
  convertAllergyIntoleranceCriticality$1,
  convertAllergyIntoleranceCriticality$2,
  convertAllergyIntoleranceReactionComponent,
  convertAllergyIntoleranceReactionComponent$1,
  convertAllergyIntoleranceReactionComponent$2,
  convertAllergyIntoleranceSeverity,
  convertAllergyIntoleranceSeverity$1,
  convertAllergyIntoleranceSeverity$2
});
