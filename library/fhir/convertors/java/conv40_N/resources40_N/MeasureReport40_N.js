//
// Generated from conv40_N/resources40_N/MeasureReport40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Integer40_N = require('../datatypes40_N/primitive40_N/Integer40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Quantity40_N = require('../datatypes40_N/general40_N/Quantity40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');


function convertMeasureReport$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MeasureReport');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "MeasureReport", tgt.getExtension(), "improvementNotation");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MeasureReport", "5.0", ["dataUpdateType", "reportingVendor", "location", "inputParameters", "supplementalData"], CrossVersionElements40_N.urls("MeasureReport", "6.0", ["category", "messages"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "dataUpdateType", "reportingVendor", "location", "inputParameters", "supplementalData");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "category", "messages");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertMeasureReportStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertMeasureReportType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasMeasure()) {
    tgt.setMeasureElement(Canonical40_N.convertCanonical$1(src.getMeasureElement()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasReporter()) {
    tgt.setReporter(Reference40_N.convertReference$1(src.getReporter()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  for (let t of $J.iter(src.getGroup())) {
    tgt.addGroup(convertMeasureReportGroupComponent$1(t));
  }
  for (let t of $J.iter(src.getEvaluatedResource())) {
    tgt.addEvaluatedResource(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertMeasureReport$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MeasureReport');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MeasureReport", "4.0", ["improvementNotation"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "MeasureReport", "improvementNotation");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "dataUpdateType", "reportingVendor", "location", "inputParameters", "supplementalData");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "category", "messages");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertMeasureReportStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertMeasureReportType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasMeasure()) {
    tgt.setMeasureElement(Canonical40_N.convertCanonical$2(src.getMeasureElement()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasReporter()) {
    tgt.setReporter(Reference40_N.convertReference$2(src.getReporter()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  for (let t of $J.iter(src.getGroupList())) {
    tgt.addGroup(convertMeasureReportGroupComponent$2(t));
  }
  for (let t of $J.iter(src.getEvaluatedResourceList())) {
    tgt.addEvaluatedResource(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertMeasureReport(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MeasureReport'))) {
    return convertMeasureReport$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MeasureReport'))) {
    return convertMeasureReport$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureReport for ' + $J.describeArgs(a));
}
function convertMeasureReportStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MeasureReport.MeasureReportStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "complete":
        tgt.setValue("complete");
        break;
      case "pending":
        tgt.setValue("pending");
        break;
      case "error":
        tgt.setValue("error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMeasureReportStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MeasureReport.MeasureReportStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "complete":
        tgt.setValue("complete");
        break;
      case "pending":
        tgt.setValue("pending");
        break;
      case "error":
        tgt.setValue("error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMeasureReportStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMeasureReportStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMeasureReportStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureReportStatus for ' + $J.describeArgs(a));
}
function convertMeasureReportType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MeasureReport.MeasureReportType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "individual":
        tgt.setValue("individual");
        break;
      case "subject-list":
        tgt.setValue("subject-list");
        break;
      case "summary":
        tgt.setValue("summary");
        break;
      case "data-collection":
        tgt.setValue("data-exchange");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMeasureReportType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MeasureReport.MeasureReportType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "individual":
        tgt.setValue("individual");
        break;
      case "subject-list":
        tgt.setValue("subject-list");
        break;
      case "summary":
        tgt.setValue("summary");
        break;
      case "data-exchange":
        tgt.setValue("data-collection");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMeasureReportType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMeasureReportType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMeasureReportType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureReportType for ' + $J.describeArgs(a));
}
function convertMeasureReportGroupComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MeasureReport.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("MeasureReport.group", "5.0", ["linkId", "subject", "measureScore"], CrossVersionElements40_N.urls("MeasureReport.group", "6.0", ["title", "calculatedDate", "description", "type", "scoring", "compositeScoring", "improvementNotation", "improvementNotationGuidance"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "subject", "measureScore");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "title", "calculatedDate", "description", "type", "scoring", "compositeScoring", "improvementNotation", "improvementNotationGuidance");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  for (let t of $J.iter(src.getPopulation())) {
    tgt.addPopulation(convertMeasureReportGroupPopulationComponent$1(t));
  }
  if (src.hasMeasureScore()) {
    tgt.setMeasureScore(Quantity40_N.convertQuantity$1(src.getMeasureScore()));
  }
  for (let t of $J.iter(src.getStratifier())) {
    tgt.addStratifier(convertMeasureReportGroupStratifierComponent$1(t));
  }
  return tgt;
}

function convertMeasureReportGroupComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MeasureReport.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId", "subject");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "title", "calculatedDate", "description", "type", "scoring", "compositeScoring", "improvementNotation", "improvementNotationGuidance");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  for (let t of $J.iter(src.getPopulationList())) {
    tgt.addPopulation(convertMeasureReportGroupPopulationComponent$2(t));
  }
  if (src.hasMeasureScore() && $J.m("Quantity", "equals", src.getMeasureScore().fhirType())) {
    tgt.setMeasureScore(Quantity40_N.convertQuantity$2(src.getMeasureScoreQuantity()));
  } else if (src.hasMeasureScore()) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "measureScore");
  }
  for (let t of $J.iter(src.getStratifierList())) {
    tgt.addStratifier(convertMeasureReportGroupStratifierComponent$2(t));
  }
  return tgt;
}

function convertMeasureReportGroupComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MeasureReport.group'))) {
    return convertMeasureReportGroupComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MeasureReport.group'))) {
    return convertMeasureReportGroupComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureReportGroupComponent for ' + $J.describeArgs(a));
}
function convertMeasureReportGroupPopulationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MeasureReport.group.population');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("MeasureReport.group.population", "5.0", ["linkId", "subjectReport", "subjects"], CrossVersionElements40_N.urls("MeasureReport.group.population", "6.0", ["title", "description", "countQuantity"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "subjectReport", "subjects");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "title", "description", "countQuantity");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasCount()) {
    tgt.setCountElement(Integer40_N.convertInteger$1(src.getCountElement()));
  }
  if (src.hasSubjectResults()) {
    tgt.setSubjectResults(Reference40_N.convertReference$1(src.getSubjectResults()));
  }
  return tgt;
}

function convertMeasureReportGroupPopulationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MeasureReport.group.population');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId", "subjectReport", "subjects");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "title", "description", "countQuantity");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasCount()) {
    tgt.setCountElement(Integer40_N.convertInteger$2(src.getCountElement()));
  }
  if (src.hasSubjectResults()) {
    tgt.setSubjectResults(Reference40_N.convertReference$2(src.getSubjectResults()));
  }
  return tgt;
}

function convertMeasureReportGroupPopulationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MeasureReport.group.population'))) {
    return convertMeasureReportGroupPopulationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MeasureReport.group.population'))) {
    return convertMeasureReportGroupPopulationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureReportGroupPopulationComponent for ' + $J.describeArgs(a));
}
function convertMeasureReportGroupStratifierComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MeasureReport.group.stratifier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("MeasureReport.group.stratifier", "5.0", ["linkId"], CrossVersionElements40_N.urls("MeasureReport.group.stratifier", "6.0", ["title", "description"], CrossVersionElements40_N.url("MeasureReport.group.stratifier", "4.0", "code"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "title", "description");
  for (let t of $J.iter(src.getCode())) {
    if (!tgt.hasCode()) {
      tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MeasureReport.group.stratifier", "4.0", "code"), CodeableConcept40_N.convertCodeableConcept$1(t));
    }
  }
  for (let t of $J.iter(src.getStratum())) {
    tgt.addStratum(convertStratifierGroupComponent$1(t));
  }
  return tgt;
}

function convertMeasureReportGroupStratifierComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MeasureReport.group.stratifier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("MeasureReport.group.stratifier", "4.0", "code"));
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "title", "description");
  if (src.hasCode()) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  for (let e of $J.iter(src.getExtensionsByUrl(CrossVersionElements40_N.url("MeasureReport.group.stratifier", "4.0", "code")))) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2($J.cast(e.getValue(), 'r6', 'CodeableConcept')));
  }
  for (let t of $J.iter(src.getStratumList())) {
    tgt.addStratum(convertStratifierGroupComponent$2(t));
  }
  return tgt;
}

function convertMeasureReportGroupStratifierComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MeasureReport.group.stratifier'))) {
    return convertMeasureReportGroupStratifierComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MeasureReport.group.stratifier'))) {
    return convertMeasureReportGroupStratifierComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureReportGroupStratifierComponent for ' + $J.describeArgs(a));
}
function convertStratifierGroupComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MeasureReport.group.stratifier.stratum');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("MeasureReport.group.stratifier.stratum", "5.0", ["value", "measureScore"], CrossVersionElements40_N.urls("MeasureReport.group.stratifier.stratum", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "value", "measureScore");
  if (src.hasValue()) {
    tgt.setValue(CodeableConcept40_N.convertCodeableConcept$1(src.getValue()));
  }
  for (let t of $J.iter(src.getComponent())) {
    tgt.addComponent(convertStratifierGroupComponentComponent$1(t));
  }
  for (let t of $J.iter(src.getPopulation())) {
    tgt.addPopulation(convertStratifierGroupPopulationComponent$1(t));
  }
  if (src.hasMeasureScore()) {
    tgt.setMeasureScore(Quantity40_N.convertQuantity$1(src.getMeasureScore()));
  }
  return tgt;
}

function convertStratifierGroupComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MeasureReport.group.stratifier.stratum');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasValueCodeableConcept()) {
    tgt.setValue(CodeableConcept40_N.convertCodeableConcept$2(src.getValueCodeableConcept()));
  } else if (src.hasValue()) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "value");
  }
  for (let t of $J.iter(src.getComponentList())) {
    tgt.addComponent(convertStratifierGroupComponentComponent$2(t));
  }
  for (let t of $J.iter(src.getPopulationList())) {
    tgt.addPopulation(convertStratifierGroupPopulationComponent$2(t));
  }
  if (src.hasMeasureScore() && $J.m("Quantity", "equals", src.getMeasureScore().fhirType())) {
    tgt.setMeasureScore(Quantity40_N.convertQuantity$2(src.getMeasureScoreQuantity()));
  } else if (src.hasMeasureScore()) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "measureScore");
  }
  return tgt;
}

function convertStratifierGroupComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MeasureReport.group.stratifier.stratum'))) {
    return convertStratifierGroupComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MeasureReport.group.stratifier.stratum'))) {
    return convertStratifierGroupComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStratifierGroupComponent for ' + $J.describeArgs(a));
}
function convertStratifierGroupComponentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MeasureReport.group.stratifier.stratum.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("MeasureReport.group.stratifier.stratum.component", "5.0", ["linkId", "value"], CrossVersionElements40_N.urls("MeasureReport.group.stratifier.stratum.component", "6.0", ["description"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "value");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "description");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasValue()) {
    tgt.setValue(CodeableConcept40_N.convertCodeableConcept$1(src.getValue()));
  }
  return tgt;
}

function convertStratifierGroupComponentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MeasureReport.group.stratifier.stratum.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "description");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasValueCodeableConcept()) {
    tgt.setValue(CodeableConcept40_N.convertCodeableConcept$2(src.getValueCodeableConcept()));
  } else if (src.hasValue()) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "value");
  }
  return tgt;
}

function convertStratifierGroupComponentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MeasureReport.group.stratifier.stratum.component'))) {
    return convertStratifierGroupComponentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MeasureReport.group.stratifier.stratum.component'))) {
    return convertStratifierGroupComponentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStratifierGroupComponentComponent for ' + $J.describeArgs(a));
}
function convertStratifierGroupPopulationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MeasureReport.group.stratifier.stratum.population');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("MeasureReport.group.stratifier.stratum.population", "5.0", ["linkId", "subjectReport", "subjects"], CrossVersionElements40_N.urls("MeasureReport.group.stratifier.stratum.population", "6.0", ["countQuantity"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "subjectReport", "subjects");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "countQuantity");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasCount()) {
    tgt.setCountElement(Integer40_N.convertInteger$1(src.getCountElement()));
  }
  if (src.hasSubjectResults()) {
    tgt.setSubjectResults(Reference40_N.convertReference$1(src.getSubjectResults()));
  }
  return tgt;
}

function convertStratifierGroupPopulationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MeasureReport.group.stratifier.stratum.population');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId", "subjectReport", "subjects");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "countQuantity");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasCount()) {
    tgt.setCountElement(Integer40_N.convertInteger$2(src.getCountElement()));
  }
  if (src.hasSubjectResults()) {
    tgt.setSubjectResults(Reference40_N.convertReference$2(src.getSubjectResults()));
  }
  return tgt;
}

function convertStratifierGroupPopulationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MeasureReport.group.stratifier.stratum.population'))) {
    return convertStratifierGroupPopulationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MeasureReport.group.stratifier.stratum.population'))) {
    return convertStratifierGroupPopulationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStratifierGroupPopulationComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMeasureReport,
  convertMeasureReport$1,
  convertMeasureReport$2,
  convertMeasureReportStatus,
  convertMeasureReportStatus$1,
  convertMeasureReportStatus$2,
  convertMeasureReportType,
  convertMeasureReportType$1,
  convertMeasureReportType$2,
  convertMeasureReportGroupComponent,
  convertMeasureReportGroupComponent$1,
  convertMeasureReportGroupComponent$2,
  convertMeasureReportGroupPopulationComponent,
  convertMeasureReportGroupPopulationComponent$1,
  convertMeasureReportGroupPopulationComponent$2,
  convertMeasureReportGroupStratifierComponent,
  convertMeasureReportGroupStratifierComponent$1,
  convertMeasureReportGroupStratifierComponent$2,
  convertStratifierGroupComponent,
  convertStratifierGroupComponent$1,
  convertStratifierGroupComponent$2,
  convertStratifierGroupComponentComponent,
  convertStratifierGroupComponentComponent$1,
  convertStratifierGroupComponentComponent$2,
  convertStratifierGroupPopulationComponent,
  convertStratifierGroupPopulationComponent$1,
  convertStratifierGroupPopulationComponent$2
});
