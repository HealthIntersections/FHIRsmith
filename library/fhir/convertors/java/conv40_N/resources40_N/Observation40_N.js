//
// Generated from conv40_N/resources40_N/Observation40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Range40_N = require('../datatypes40_N/general40_N/Range40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertObservation$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Observation');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Observation", "5.0", ["triggeredBy", "bodyStructure"], CrossVersionElements40_N.urls("Observation", "6.0", ["statusReason", "organizer", "context", "supportingDevice"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "triggeredBy", "bodyStructure");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason", "organizer", "context", "supportingDevice");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertObservationStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  for (let t of $J.iter(src.getFocus())) {
    tgt.addFocus(Reference40_N.convertReference$1(t));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "effective", tgt, tgt.getExtension());
  if (src.hasIssued()) {
    tgt.setIssuedElement(Instant40_N.convertInstant$1(src.getIssuedElement()));
  }
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(Reference40_N.convertReference$1(t));
  }
  {
    CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  }
  if (src.hasDataAbsentReason()) {
    tgt.setDataAbsentReason(CodeableConcept40_N.convertCodeableConcept$1(src.getDataAbsentReason()));
  }
  for (let t of $J.iter(src.getInterpretation())) {
    tgt.addInterpretation(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  if (src.hasBodySite()) {
    tgt.setBodySite(CodeableConcept40_N.convertCodeableConcept$1(src.getBodySite()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$1(src.getMethod()));
  }
  if (src.hasSpecimen()) {
    tgt.setSpecimen(Reference40_N.convertReference$1(src.getSpecimen()));
  }
  if (src.hasDevice()) {
    tgt.setDevice(Reference40_N.convertReference$1(src.getDevice()));
  }
  for (let t of $J.iter(src.getReferenceRange())) {
    tgt.addReferenceRange(convertObservationReferenceRangeComponent$1(t));
  }
  for (let t of $J.iter(src.getHasMember())) {
    tgt.addHasMember(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getDerivedFrom())) {
    tgt.addDerivedFrom(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getComponent())) {
    tgt.addComponent(convertObservationComponentComponent$1(t));
  }
  return tgt;
}

function convertObservation$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Observation');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "triggeredBy", "bodyStructure");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason", "organizer", "context", "supportingDevice");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertObservationStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  for (let t of $J.iter(src.getFocusList())) {
    tgt.addFocus(Reference40_N.convertReference$2(t));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "effective", tgt, tgt.getExtension());
  if (src.hasIssued()) {
    tgt.setIssuedElement(Instant40_N.convertInstant$2(src.getIssuedElement()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(Reference40_N.convertReference$2(t));
  }
  {
    CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  }
  if (src.hasDataAbsentReason()) {
    tgt.setDataAbsentReason(CodeableConcept40_N.convertCodeableConcept$2(src.getDataAbsentReason()));
  }
  for (let t of $J.iter(src.getInterpretationList())) {
    tgt.addInterpretation(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  if (src.hasBodySite()) {
    tgt.setBodySite(CodeableConcept40_N.convertCodeableConcept$2(src.getBodySite()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$2(src.getMethod()));
  }
  if (src.hasSpecimen()) {
    tgt.setSpecimen(Reference40_N.convertReference$2(src.getSpecimen()));
  }
  if (src.hasDevice()) {
    tgt.setDevice(Reference40_N.convertReference$2(src.getDevice()));
  }
  for (let t of $J.iter(src.getReferenceRangeList())) {
    tgt.addReferenceRange(convertObservationReferenceRangeComponent$2(t));
  }
  for (let t of $J.iter(src.getHasMemberList())) {
    tgt.addHasMember(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getDerivedFromList())) {
    tgt.addDerivedFrom(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getComponentList())) {
    tgt.addComponent(convertObservationComponentComponent$2(t));
  }
  return tgt;
}

function convertObservation(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Observation'))) {
    return convertObservation$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Observation'))) {
    return convertObservation$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObservation for ' + $J.describeArgs(a));
}
function convertObservationStatus$1(src) {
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

function convertObservationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Observation.ObservationStatus');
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

function convertObservationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertObservationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertObservationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObservationStatus for ' + $J.describeArgs(a));
}
function convertObservationReferenceRangeComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Observation.referenceRange');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Observation.referenceRange", "5.0", ["normalValue"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Observation.referenceRange", "5.0", "normalValue");
  if (src.hasLow()) {
    tgt.setLow(SimpleQuantity40_N.convertSimpleQuantity$1(src.getLow()));
  }
  if (src.hasHigh()) {
    tgt.setHigh(SimpleQuantity40_N.convertSimpleQuantity$1(src.getHigh()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  for (let t of $J.iter(src.getAppliesTo())) {
    tgt.addAppliesTo(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasAge()) {
    tgt.setAge(Range40_N.convertRange$1(src.getAge()));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertStringToMarkdown(src.getTextElement()));
  }
  return tgt;
}

function convertObservationReferenceRangeComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Observation.referenceRange');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Observation.referenceRange", tgt.getExtension(), "5.0", "normalValue");
  if (src.hasLow()) {
    tgt.setLow(SimpleQuantity40_N.convertSimpleQuantity$2(src.getLow()));
  }
  if (src.hasHigh()) {
    tgt.setHigh(SimpleQuantity40_N.convertSimpleQuantity$2(src.getHigh()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  for (let t of $J.iter(src.getAppliesToList())) {
    tgt.addAppliesTo(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasAge()) {
    tgt.setAge(Range40_N.convertRange$2(src.getAge()));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  return tgt;
}

function convertObservationReferenceRangeComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Observation.referenceRange'))) {
    return convertObservationReferenceRangeComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Observation.referenceRange'))) {
    return convertObservationReferenceRangeComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObservationReferenceRangeComponent for ' + $J.describeArgs(a));
}
function convertObservationComponentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Observation.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  {
    CrossVersionElements40_N.choiceToR6(src, src.getExtension(), "Observation.component", "value", tgt, tgt.getExtension());
  }
  if (src.hasDataAbsentReason()) {
    tgt.setDataAbsentReason(CodeableConcept40_N.convertCodeableConcept$1(src.getDataAbsentReason()));
  }
  for (let t of $J.iter(src.getInterpretation())) {
    tgt.addInterpretation(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getReferenceRange())) {
    tgt.addReferenceRange(convertObservationReferenceRangeComponent$1(t));
  }
  return tgt;
}

function convertObservationComponentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Observation.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  {
    CrossVersionElements40_N.choiceToR4(src, src.getExtension(), "Observation.component", "value", tgt, tgt.getExtension());
  }
  if (src.hasDataAbsentReason()) {
    tgt.setDataAbsentReason(CodeableConcept40_N.convertCodeableConcept$2(src.getDataAbsentReason()));
  }
  for (let t of $J.iter(src.getInterpretationList())) {
    tgt.addInterpretation(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getReferenceRangeList())) {
    tgt.addReferenceRange(convertObservationReferenceRangeComponent$2(t));
  }
  return tgt;
}

function convertObservationComponentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Observation.component'))) {
    return convertObservationComponentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Observation.component'))) {
    return convertObservationComponentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObservationComponentComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertObservation,
  convertObservation$1,
  convertObservation$2,
  convertObservationStatus,
  convertObservationStatus$1,
  convertObservationStatus$2,
  convertObservationReferenceRangeComponent,
  convertObservationReferenceRangeComponent$1,
  convertObservationReferenceRangeComponent$2,
  convertObservationComponentComponent,
  convertObservationComponentComponent$1,
  convertObservationComponentComponent$2
});
