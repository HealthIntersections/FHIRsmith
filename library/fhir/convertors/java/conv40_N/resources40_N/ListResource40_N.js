//
// Generated from conv40_N/resources40_N/ListResource40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertListResource$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'List');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("List", "5.0", [], CrossVersionElements40_N.urls("List", "6.0", ["contributor"], "http://hl7.org/fhir/5.0/StructureDefinition/extension-List.subject")));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "contributor");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertListStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertListMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.addSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-List.subject"))) {
    tgt.addSubject(Reference40_N.convertReference$1($J.cast(ext.getValue(), 'r4', 'Reference')));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasSource()) {
    tgt.setSource(Reference40_N.convertReference$1(src.getSource()));
  }
  if (src.hasOrderedBy()) {
    tgt.setOrderedBy(CodeableConcept40_N.convertCodeableConcept$1(src.getOrderedBy()));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getEntry())) {
    tgt.addEntry(convertListEntryComponent$1(t));
  }
  if (src.hasEmptyReason()) {
    tgt.setEmptyReason(CodeableConcept40_N.convertCodeableConcept$1(src.getEmptyReason()));
  }
  return tgt;
}

function convertListResource$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'List');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "contributor");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertListStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertListMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  for (let t of $J.iter(src.getSubjectList())) {
    if (!tgt.hasSubject()) {
      tgt.setSubject(Reference40_N.convertReference$2(t));
    } else {
      tgt.addExtension("http://hl7.org/fhir/5.0/StructureDefinition/extension-List.subject", Reference40_N.convertReference$2(t));
    }
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasSource()) {
    tgt.setSource(Reference40_N.convertReference$2(src.getSource()));
  }
  if (src.hasOrderedBy()) {
    tgt.setOrderedBy(CodeableConcept40_N.convertCodeableConcept$2(src.getOrderedBy()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getEntryList())) {
    tgt.addEntry(convertListEntryComponent$2(t));
  }
  if (src.hasEmptyReason()) {
    tgt.setEmptyReason(CodeableConcept40_N.convertCodeableConcept$2(src.getEmptyReason()));
  }
  return tgt;
}

function convertListResource(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'List'))) {
    return convertListResource$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'List'))) {
    return convertListResource$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertListResource for ' + $J.describeArgs(a));
}
function convertListStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ListResource.ListStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "current":
        tgt.setValue("current");
        break;
      case "retired":
        tgt.setValue("retired");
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

function convertListStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ListResource.ListStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "current":
        tgt.setValue("current");
        break;
      case "retired":
        tgt.setValue("retired");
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

function convertListStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertListStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertListStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertListStatus for ' + $J.describeArgs(a));
}
function convertListMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ListResource.ListMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "working":
        tgt.setValue("working");
        break;
      case "snapshot":
        tgt.setValue("snapshot");
        break;
      case "changes":
        tgt.setValue("changes");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertListMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ListResource.ListMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "working":
        tgt.setValue("working");
        break;
      case "snapshot":
        tgt.setValue("snapshot");
        break;
      case "changes":
        tgt.setValue("changes");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertListMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertListMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertListMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertListMode for ' + $J.describeArgs(a));
}
function convertListEntryComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'List.entry');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFlag()) {
    tgt.setFlag(CodeableConcept40_N.convertCodeableConcept$1(src.getFlag()));
  }
  if (src.hasDeleted()) {
    tgt.setDeletedElement(Boolean40_N.convertBoolean$1(src.getDeletedElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasItem()) {
    tgt.setItem(Reference40_N.convertReference$1(src.getItem()));
  }
  return tgt;
}

function convertListEntryComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'List.entry');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFlag()) {
    tgt.setFlag(CodeableConcept40_N.convertCodeableConcept$2(src.getFlag()));
  }
  if (src.hasDeleted()) {
    tgt.setDeletedElement(Boolean40_N.convertBoolean$2(src.getDeletedElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasItem()) {
    tgt.setItem(Reference40_N.convertReference$2(src.getItem()));
  }
  return tgt;
}

function convertListEntryComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'List.entry'))) {
    return convertListEntryComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'List.entry'))) {
    return convertListEntryComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertListEntryComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertListResource,
  convertListResource$1,
  convertListResource$2,
  convertListStatus,
  convertListStatus$1,
  convertListStatus$2,
  convertListMode,
  convertListMode$1,
  convertListMode$2,
  convertListEntryComponent,
  convertListEntryComponent$1,
  convertListEntryComponent$2
});
