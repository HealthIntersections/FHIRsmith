//
// Generated from conv40_N/resources40_N/Specimen40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Duration40_N = require('../datatypes40_N/general40_N/Duration40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertSpecimen$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Specimen');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Specimen", "5.0", ["combined", "role", "feature"], CrossVersionElements40_N.urls("Specimen", "6.0", ["focus"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "combined", "role", "feature");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "focus");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Specimen", tgt.getExtension(), "accessionIdentifier");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertSpecimenStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference(src.getSubject()));
  }
  if (src.hasReceivedTime()) {
    tgt.setReceivedTimeElement(DateTime40_N.convertDateTime(src.getReceivedTimeElement()));
  }
  for (let t of $J.iter(src.getParent())) {
    tgt.addParent(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getRequest())) {
    tgt.addRequest(Reference40_N.convertReference(t));
  }
  if (src.hasCollection()) {
    tgt.setCollection(convertSpecimenCollectionComponent(src.getCollection()));
  }
  for (let t of $J.iter(src.getProcessing())) {
    tgt.addProcessing(convertSpecimenProcessingComponent(t));
  }
  for (let t of $J.iter(src.getContainer())) {
    tgt.addContainer(convertSpecimenContainerComponent(t));
  }
  for (let t of $J.iter(src.getCondition())) {
    tgt.addCondition(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation(t));
  }
  return tgt;
}

function convertSpecimen$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Specimen');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.url("Specimen", "4.0", "accessionIdentifier"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Specimen", "accessionIdentifier");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "combined", "role", "feature");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "focus");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertSpecimenStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference(src.getSubject()));
  }
  if (src.hasReceivedTime()) {
    tgt.setReceivedTimeElement(DateTime40_N.convertDateTime(src.getReceivedTimeElement()));
  }
  for (let t of $J.iter(src.getParentList())) {
    tgt.addParent(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getRequestList())) {
    tgt.addRequest(Reference40_N.convertReference(t));
  }
  if (src.hasCollection()) {
    tgt.setCollection(convertSpecimenCollectionComponent(src.getCollection()));
  }
  for (let t of $J.iter(src.getProcessingList())) {
    tgt.addProcessing(convertSpecimenProcessingComponent(t));
  }
  for (let t of $J.iter(src.getContainerList())) {
    tgt.addContainer(convertSpecimenContainerComponent(t));
  }
  for (let t of $J.iter(src.getConditionList())) {
    tgt.addCondition(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation(t));
  }
  return tgt;
}

function convertSpecimen(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Specimen'))) {
    return convertSpecimen$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Specimen'))) {
    return convertSpecimen$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimen for ' + $J.describeArgs(a));
}
function convertSpecimenStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Specimen.SpecimenStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "available":
        tgt.setValue("available");
        break;
      case "unavailable":
        tgt.setValue("unavailable");
        break;
      case "unsatisfactory":
        tgt.setValue("unsatisfactory");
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

function convertSpecimenStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Specimen.SpecimenStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "available":
        tgt.setValue("available");
        break;
      case "unavailable":
        tgt.setValue("unavailable");
        break;
      case "unsatisfactory":
        tgt.setValue("unsatisfactory");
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

function convertSpecimenStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSpecimenStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSpecimenStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenStatus for ' + $J.describeArgs(a));
}
function convertSpecimenCollectionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Specimen.collection');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Specimen.collection", "5.0", ["device", "procedure"], CrossVersionElements40_N.url("Specimen.collection", "6.0", "bodyStructure")));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "device", "procedure");
  if (src.hasCollector()) {
    tgt.setCollector(Reference40_N.convertReference(src.getCollector()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "collected", tgt, tgt.getExtension());
  if (src.hasDuration()) {
    tgt.setDuration(Duration40_N.convertDuration(src.getDuration()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getQuantity()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept(src.getMethod()));
  }
  if (src.hasBodySite()) {
    tgt.addBodyStructure(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getBodySite()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Specimen.collection", "6.0", "bodyStructure");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "fastingStatus", tgt, tgt.getExtension());
  return tgt;
}

function convertSpecimenCollectionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Specimen.collection');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "device", "procedure");
  if (src.hasCollector()) {
    tgt.setCollector(Reference40_N.convertReference(src.getCollector()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "collected", tgt, tgt.getExtension());
  if (src.hasDuration()) {
    tgt.setDuration(Duration40_N.convertDuration(src.getDuration()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getQuantity()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept(src.getMethod()));
  }
  for (let t of $J.iter(src.getBodyStructureList())) {
    if (!tgt.hasBodySite()) {
      tgt.setBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Specimen.collection", "6.0", "bodyStructure"), t));
    }
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "fastingStatus", tgt, tgt.getExtension());
  return tgt;
}

function convertSpecimenCollectionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Specimen.collection'))) {
    return convertSpecimenCollectionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Specimen.collection'))) {
    return convertSpecimenCollectionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenCollectionComponent for ' + $J.describeArgs(a));
}
function convertSpecimenProcessingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Specimen.processing');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Specimen.processing", "6.0", ["performer", "device", "additive"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Specimen.processing", "6.0", "performer", "device");
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasProcedure()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept(src.getProcedure()));
  }
  for (let t of $J.iter(src.getAdditive())) {
    tgt.addAdditive().getType().setReference(Reference40_N.convertReference(t));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Specimen.processing", "6.0", "additive");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "time", tgt, tgt.getExtension());
  return tgt;
}

function convertSpecimenProcessingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Specimen.processing');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Specimen.processing", tgt.getExtension(), "6.0", "performer", "device");
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasMethod()) {
    tgt.setProcedure(CodeableConcept40_N.convertCodeableConcept(src.getMethod()));
  }
  for (let t of $J.iter(src.getAdditiveList())) {
    if (((((t.getType().hasReference() && !t.getType().hasConcept()) && !t.hasQuantity()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      tgt.addAdditive(Reference40_N.convertReference(t.getType().getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Specimen.processing", "6.0", "additive"), t));
    }
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "time", tgt, tgt.getExtension());
  return tgt;
}

function convertSpecimenProcessingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Specimen.processing'))) {
    return convertSpecimenProcessingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Specimen.processing'))) {
    return convertSpecimenProcessingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenProcessingComponent for ' + $J.describeArgs(a));
}
function convertSpecimenContainerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Specimen.container');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setDevice(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getType()));
  }
  if (src.hasSpecimenQuantity()) {
    tgt.setSpecimenQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getSpecimenQuantity()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Specimen.container", tgt.getExtension(), "identifier", "description", "capacity", "additive");
  return tgt;
}

function convertSpecimenContainerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Specimen.container');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Specimen.container", "4.0", ["identifier", "description", "capacity", "additive"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Specimen.container", "identifier", "description", "capacity", "additive");
  if (src.hasDevice()) {
    tgt.setType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getDevice()));
  }
  if (src.hasSpecimenQuantity()) {
    tgt.setSpecimenQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getSpecimenQuantity()));
  }
  return tgt;
}

function convertSpecimenContainerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Specimen.container'))) {
    return convertSpecimenContainerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Specimen.container'))) {
    return convertSpecimenContainerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenContainerComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertSpecimen,
  convertSpecimenStatus,
  convertSpecimenCollectionComponent,
  convertSpecimenProcessingComponent,
  convertSpecimenContainerComponent
});
