//
// Generated from conv40_N/resources40_N/ImagingStudy40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const UnsignedInt40_N = require('../datatypes40_N/primitive40_N/UnsignedInt40_N');

const SOP_CLASS_SYSTEM = "urn:ietf:rfc:3986";
const SOP_CLASS_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ImagingStudy.series.instance.sopClass";

function convertImagingStudy$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImagingStudy');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ImagingStudy", "5.0", ["procedure"], CrossVersionElements40_N.urls("ImagingStudy", "6.0", [])));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ImagingStudy", tgt.getExtension(), "interpreter", "procedureCode");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertImagingStudyStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getModality())) {
    tgt.addModality(CodeableConcept40_N.convertCodingToCodeableConcept(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImagingStudy.modality"));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasStarted()) {
    tgt.setStartedElement(DateTime40_N.convertDateTime$1(src.getStartedElement()));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  if (src.hasReferrer()) {
    tgt.setReferrer(Reference40_N.convertReference$1(src.getReferrer()));
  }
  for (let t of $J.iter(src.getEndpoint())) {
    tgt.addEndpoint(Reference40_N.convertReference$1(t));
  }
  if (src.hasNumberOfSeries()) {
    tgt.setNumberOfSeriesElement(UnsignedInt40_N.convertUnsignedInt$1(src.getNumberOfSeriesElement()));
  }
  if (src.hasNumberOfInstances()) {
    tgt.setNumberOfInstancesElement(UnsignedInt40_N.convertUnsignedInt$1(src.getNumberOfInstancesElement()));
  }
  if (src.hasProcedureReference()) {
    tgt.addProcedure(Reference40_N.convertReference$1(src.getProcedureReference()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "procedure");
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getSeries())) {
    tgt.addSeries(convertImagingStudySeriesComponent$1(t));
  }
  return tgt;
}

function convertImagingStudy$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImagingStudy');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ImagingStudy", "4.0", ["interpreter", "procedureCode"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ImagingStudy", "interpreter", "procedureCode");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertImagingStudyStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getModalityList())) {
    tgt.addModality(CodeableConcept40_N.convertCodeableConceptToCoding(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImagingStudy.modality"));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasStarted()) {
    tgt.setStartedElement(DateTime40_N.convertDateTime$2(src.getStartedElement()));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  if (src.hasReferrer()) {
    tgt.setReferrer(Reference40_N.convertReference$2(src.getReferrer()));
  }
  for (let t of $J.iter(src.getEndpointList())) {
    tgt.addEndpoint(Reference40_N.convertReference$2(t));
  }
  if (src.hasNumberOfSeries()) {
    tgt.setNumberOfSeriesElement(UnsignedInt40_N.convertUnsignedInt$2(src.getNumberOfSeriesElement()));
  }
  if (src.hasNumberOfInstances()) {
    tgt.setNumberOfInstancesElement(UnsignedInt40_N.convertUnsignedInt$2(src.getNumberOfInstancesElement()));
  }
  for (let t of $J.iter(src.getProcedureList())) {
    if (!tgt.hasProcedureReference()) {
      tgt.setProcedureReference(Reference40_N.convertReference$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("ImagingStudy", "5.0", "procedure"), Reference40_N.convertReference$2(t));
    }
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getSeriesList())) {
    tgt.addSeries(convertImagingStudySeriesComponent$2(t));
  }
  return tgt;
}

function convertImagingStudy(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImagingStudy'))) {
    return convertImagingStudy$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImagingStudy'))) {
    return convertImagingStudy$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImagingStudy for ' + $J.describeArgs(a));
}
function convertImagingStudyStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ImagingStudy.ImagingStudyStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "registered":
        tgt.setValue("registered");
        break;
      case "available":
        tgt.setValue("available");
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

function convertImagingStudyStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ImagingStudy.ImagingStudyStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "registered":
        tgt.setValue("registered");
        break;
      case "available":
        tgt.setValue("available");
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

function convertImagingStudyStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertImagingStudyStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertImagingStudyStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImagingStudyStatus for ' + $J.describeArgs(a));
}
function convertImagingStudySeriesComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImagingStudy.series');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("ImagingStudy.series", "5.0", "bodySite"));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ImagingStudy.series", tgt.getExtension(), "laterality");
  if (src.hasUid()) {
    tgt.setUidElement(Id40_N.convertId$1(src.getUidElement()));
  }
  if (src.hasNumber()) {
    tgt.setNumberElement(UnsignedInt40_N.convertUnsignedInt$1(src.getNumberElement()));
  }
  if (src.hasModality()) {
    tgt.setModality(CodeableConcept40_N.convertCodingToCodeableConcept(src.getModality(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImagingStudy.series.modality"));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasNumberOfInstances()) {
    tgt.setNumberOfInstancesElement(UnsignedInt40_N.convertUnsignedInt$1(src.getNumberOfInstancesElement()));
  }
  for (let t of $J.iter(src.getEndpoint())) {
    tgt.addEndpoint(Reference40_N.convertReference$1(t));
  }
  if (src.hasBodySite()) {
    tgt.addBodySite($J.construct('r6', 'CodeableReference', null, CodeableConcept40_N.convertCodingToCodeableConcept(src.getBodySite(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImagingStudy.series.bodySite.concept")));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "ImagingStudy.series", "5.0", "bodySite");
  for (let t of $J.iter(src.getSpecimen())) {
    tgt.addSpecimen(Reference40_N.convertReference$1(t));
  }
  if (src.hasStarted()) {
    tgt.setStartedElement(DateTime40_N.convertDateTime$1(src.getStartedElement()));
  }
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(convertImagingStudySeriesPerformerComponent$1(t));
  }
  for (let t of $J.iter(src.getInstance())) {
    tgt.addInstance(convertImagingStudySeriesInstanceComponent$1(t));
  }
  return tgt;
}

function convertImagingStudySeriesComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImagingStudy.series');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("ImagingStudy.series", "4.0", "laterality"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ImagingStudy.series", "laterality");
  if (src.hasUid()) {
    tgt.setUidElement(Id40_N.convertId$2(src.getUidElement()));
  }
  if (src.hasNumber()) {
    tgt.setNumberElement(UnsignedInt40_N.convertUnsignedInt$2(src.getNumberElement()));
  }
  if (src.hasModality()) {
    tgt.setModality(CodeableConcept40_N.convertCodeableConceptToCoding(src.getModality(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImagingStudy.series.modality"));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasNumberOfInstances()) {
    tgt.setNumberOfInstancesElement(UnsignedInt40_N.convertUnsignedInt$2(src.getNumberOfInstancesElement()));
  }
  for (let t of $J.iter(src.getEndpointList())) {
    tgt.addEndpoint(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getBodySiteList())) {
    if ((((!tgt.hasBodySite() && t.hasConcept()) && !t.hasReference()) && !t.hasId()) && !t.hasExtension()) {
      tgt.setBodySite(CodeableConcept40_N.convertCodeableConceptToCoding(t.getConcept(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImagingStudy.series.bodySite.concept"));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("ImagingStudy.series", "5.0", "bodySite"), t));
    }
  }
  for (let t of $J.iter(src.getSpecimenList())) {
    tgt.addSpecimen(Reference40_N.convertReference$2(t));
  }
  if (src.hasStarted()) {
    tgt.setStartedElement(DateTime40_N.convertDateTime$2(src.getStartedElement()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(convertImagingStudySeriesPerformerComponent$2(t));
  }
  for (let t of $J.iter(src.getInstanceList())) {
    tgt.addInstance(convertImagingStudySeriesInstanceComponent$2(t));
  }
  return tgt;
}

function convertImagingStudySeriesComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImagingStudy.series'))) {
    return convertImagingStudySeriesComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImagingStudy.series'))) {
    return convertImagingStudySeriesComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImagingStudySeriesComponent for ' + $J.describeArgs(a));
}
function convertImagingStudySeriesPerformerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImagingStudy.series.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$1(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$1(src.getActor()));
  }
  return tgt;
}

function convertImagingStudySeriesPerformerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImagingStudy.series.performer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFunction()) {
    tgt.setFunction(CodeableConcept40_N.convertCodeableConcept$2(src.getFunction()));
  }
  if (src.hasActor()) {
    tgt.setActor(Reference40_N.convertReference$2(src.getActor()));
  }
  return tgt;
}

function convertImagingStudySeriesPerformerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImagingStudy.series.performer'))) {
    return convertImagingStudySeriesPerformerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImagingStudy.series.performer'))) {
    return convertImagingStudySeriesPerformerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImagingStudySeriesPerformerComponent for ' + $J.describeArgs(a));
}
function convertImagingStudySeriesInstanceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImagingStudy.series.instance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("ImagingStudy.series.instance", "6.0", "numberOfFrames"));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "ImagingStudy.series.instance", "6.0", "numberOfFrames");
  if (src.hasSopClass()) {
    if (src.getSopClass().hasCode()) {
      tgt.setSopClass(src.getSopClass().getCode());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getSopClass().getCodeElement(), tgt.getSopClassElement());
    }
    if ((((((!(($J.m(SOP_CLASS_SYSTEM, "equals", src.getSopClass().getSystem()) && (src.getSopClass().getCode() != null)) && src.getSopClass().getCode().startsWith("urn:oid:"))) || src.getSopClass().hasDisplay()) || src.getSopClass().hasVersion()) || src.getSopClass().hasUserSelected()) || src.getSopClass().hasId()) || src.getSopClass().hasExtension()) {
      tgt.getSopClassElement().addExtension(SOP_CLASS_EXTENSION_URL, Coding40_N.convertCoding$1(src.getSopClass()));
    }
  }
  if (src.hasUid()) {
    tgt.setUidElement(Id40_N.convertId$1(src.getUidElement()));
  }
  if (src.hasNumber()) {
    tgt.setNumberElement(UnsignedInt40_N.convertUnsignedInt$1(src.getNumberElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  return tgt;
}

function convertImagingStudySeriesInstanceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImagingStudy.series.instance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "ImagingStudy.series.instance", tgt.getExtension(), "6.0", "numberOfFrames");
  if (src.hasSopClassElement()) {
    if (src.getSopClassElement().hasExtension(SOP_CLASS_EXTENSION_URL)) {
      tgt.setSopClass(Coding40_N.convertCoding$2($J.cast(src.getSopClassElement().getExtensionByUrl(SOP_CLASS_EXTENSION_URL).getValue(), 'r6', 'Coding')));
    } else if (src.hasSopClass()) {
      tgt.setSopClass($J.construct('r4', 'Coding', null, SOP_CLASS_SYSTEM, src.getSopClass(), null));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getSopClassElement(), tgt.getSopClass().getCodeElement());
    }
  }
  if (src.hasUid()) {
    tgt.setUidElement(Id40_N.convertId$2(src.getUidElement()));
  }
  if (src.hasNumber()) {
    tgt.setNumberElement(UnsignedInt40_N.convertUnsignedInt$2(src.getNumberElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  return tgt;
}

function convertImagingStudySeriesInstanceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImagingStudy.series.instance'))) {
    return convertImagingStudySeriesInstanceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImagingStudy.series.instance'))) {
    return convertImagingStudySeriesInstanceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImagingStudySeriesInstanceComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  SOP_CLASS_SYSTEM,
  SOP_CLASS_EXTENSION_URL,
  convertImagingStudy,
  convertImagingStudy$1,
  convertImagingStudy$2,
  convertImagingStudyStatus,
  convertImagingStudyStatus$1,
  convertImagingStudyStatus$2,
  convertImagingStudySeriesComponent,
  convertImagingStudySeriesComponent$1,
  convertImagingStudySeriesComponent$2,
  convertImagingStudySeriesPerformerComponent,
  convertImagingStudySeriesPerformerComponent$1,
  convertImagingStudySeriesPerformerComponent$2,
  convertImagingStudySeriesInstanceComponent,
  convertImagingStudySeriesInstanceComponent$1,
  convertImagingStudySeriesInstanceComponent$2
});
