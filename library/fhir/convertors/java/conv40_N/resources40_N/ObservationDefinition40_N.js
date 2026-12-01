//
// Generated from conv40_N/resources40_N/ObservationDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Range40_N = require('../datatypes40_N/general40_N/Range40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const QV = "ObservationDefinition.qualifiedValue";
const QD = "ObservationDefinition.quantitativeDetails";
const QV_V5 = ["validCodedValueSet", "normalCodedValueSet", "abnormalCodedValueSet", "criticalCodedValueSet"];
const QV_V6 = ["interpretation"];

function convertObservationDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ObservationDefinition');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ObservationDefinition", tgt.getExtension(), "validCodedValueSet", "normalCodedValueSet", "abnormalCodedValueSet", "criticalCodedValueSet");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ObservationDefinition", "5.0", ["url", "version", "versionAlgorithm", "name", "title", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod", "derivedFromCanonical", "derivedFromUri", "subject", "performerType", "specimen", "device", "hasMember", "component"], CrossVersionElements40_N.urls("ObservationDefinition", "6.0", ["bodyStructure", "supportingDevice"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "url", "version", "versionAlgorithm", "name", "title", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod", "derivedFromCanonical", "derivedFromUri", "subject", "performerType", "specimen", "device", "hasMember", "component");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "bodyStructure", "supportingDevice");
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  tgt.setPermittedDataTypeList($J.m(src.getPermittedDataType(), "stream").map((...a) => convertObservationDataType(...a)).collect($J.Collectors.toList()));
  if (src.hasMultipleResultsAllowed()) {
    tgt.setMultipleResultsAllowedElement(Boolean40_N.convertBoolean$1(src.getMultipleResultsAllowedElement()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$1(src.getMethod()));
  }
  if (src.hasPreferredReportName()) {
    tgt.setPreferredReportNameElement(String40_N.convertString$1(src.getPreferredReportNameElement()));
  }
  if (src.hasQuantitativeDetails()) {
    for (let c of $J.iter(src.getQuantitativeDetails().getUnit().getCoding())) {
      tgt.addPermittedUnit(Coding40_N.convertCoding$1(c));
    }
    CrossVersionElements40_N.r4ElementsToExtensions(src.getQuantitativeDetails(), QD, tgt.getExtension(), "customaryUnit", "conversionFactor", "decimalPrecision");
    let unit = src.getQuantitativeDetails().getUnit();
    if ((unit.hasText() || unit.hasId()) || unit.hasExtension()) {
      CrossVersionElements40_N.r4ElementsToExtensions(src.getQuantitativeDetails(), QD, tgt.getExtension(), "unit");
    }
  }
  for (let t of $J.iter(src.getQualifiedInterval())) {
    tgt.addQualifiedValue(convertQualifiedInterval(t));
  }
  return tgt;
}

function convertObservationDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ObservationDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ObservationDefinition", "4.0", ["validCodedValueSet", "normalCodedValueSet", "abnormalCodedValueSet", "criticalCodedValueSet"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ObservationDefinition", "validCodedValueSet", "normalCodedValueSet", "abnormalCodedValueSet", "criticalCodedValueSet");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "url", "version", "versionAlgorithm", "name", "title", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod", "derivedFromCanonical", "derivedFromUri", "subject", "performerType", "specimen", "device", "hasMember", "component");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "bodyStructure", "supportingDevice");
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  tgt.setPermittedDataType($J.m(src.getPermittedDataTypeList(), "stream").map((...a) => convertObservationDataType(...a)).collect($J.Collectors.toList()));
  if (src.hasMultipleResultsAllowed()) {
    tgt.setMultipleResultsAllowedElement(Boolean40_N.convertBoolean$2(src.getMultipleResultsAllowedElement()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$2(src.getMethod()));
  }
  if (src.hasPreferredReportName()) {
    tgt.setPreferredReportNameElement(String40_N.convertString$2(src.getPreferredReportNameElement()));
  }
  let unitUrl = CrossVersionElements40_N.url(QD, "4.0", "unit");
  if (!src.hasExtension(unitUrl)) {
    for (let c of $J.iter(src.getPermittedUnitList())) {
      tgt.getQuantitativeDetails().getUnit().addCoding(Coding40_N.convertCoding$2(c));
    }
  }
  for (let n of $J.iter(["customaryUnit", "conversionFactor", "decimalPrecision", "unit"])) {
    let u = CrossVersionElements40_N.url(QD, "4.0", n);
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(u, "equals", e.getUrl()));
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt.getQuantitativeDetails(), QD, "customaryUnit", "conversionFactor", "decimalPrecision", "unit");
  for (let t of $J.iter(src.getQualifiedValueList())) {
    tgt.addQualifiedInterval(convertQualifiedValue(t));
  }
  return tgt;
}

function convertObservationDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ObservationDefinition'))) {
    return convertObservationDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ObservationDefinition'))) {
    return convertObservationDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObservationDefinition for ' + $J.describeArgs(a));
}
function convertQualifiedInterval(src) {
  let tgt = $J.create('r6', 'ObservationDefinition.qualifiedValue');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(QV, "5.0", QV_V5, CrossVersionElements40_N.urls(QV, "6.0", QV_V6)));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, QV, "5.0", QV_V5);
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, QV, "6.0", QV_V6);
  if (src.hasContext()) {
    tgt.setContext(CodeableConcept40_N.convertCodeableConcept$1(src.getContext()));
  }
  for (let t of $J.iter(src.getAppliesTo())) {
    tgt.addAppliesTo(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasGender()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getGenderElement(), tgt.getSexParameterForClinicalUseElement());
    tgt.getSexParameterForClinicalUseElement().setValueAsString(src.getGenderElement().getValueAsString());
  }
  if (src.hasAge()) {
    tgt.setAge(Range40_N.convertRange$1(src.getAge()));
  }
  if (src.hasGestationalAge()) {
    tgt.setGestationalAge(Range40_N.convertRange$1(src.getGestationalAge()));
  }
  if (src.hasCondition()) {
    tgt.setConditionElement(String40_N.convertString$1(src.getConditionElement()));
  }
  if (src.hasCategory()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getCategoryElement(), tgt.getRangeCategoryElement());
    tgt.getRangeCategoryElement().setValueAsString(src.getCategoryElement().getValueAsString());
  }
  if (src.hasRange()) {
    tgt.setRange(Range40_N.convertRange$1(src.getRange()));
  }
  return tgt;
}

function convertQualifiedValue(src) {
  let tgt = $J.create('r4', 'ObservationDefinition.qualifiedInterval');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, QV, tgt.getExtension(), "5.0", QV_V5);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, QV, tgt.getExtension(), "6.0", QV_V6);
  if (src.hasRangeCategory()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getRangeCategoryElement(), tgt.getCategoryElement());
    tgt.getCategoryElement().setValueAsString(src.getRangeCategoryElement().getValueAsString());
  }
  if (src.hasRange()) {
    tgt.setRange(Range40_N.convertRange$2(src.getRange()));
  }
  if (src.hasContext()) {
    tgt.setContext(CodeableConcept40_N.convertCodeableConcept$2(src.getContext()));
  }
  for (let t of $J.iter(src.getAppliesToList())) {
    tgt.addAppliesTo(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasSexParameterForClinicalUse()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getSexParameterForClinicalUseElement(), tgt.getGenderElement());
    tgt.getGenderElement().setValueAsString(src.getSexParameterForClinicalUseElement().getValueAsString());
  }
  if (src.hasAge()) {
    tgt.setAge(Range40_N.convertRange$2(src.getAge()));
  }
  if (src.hasGestationalAge()) {
    tgt.setGestationalAge(Range40_N.convertRange$2(src.getGestationalAge()));
  }
  if (src.hasCondition()) {
    tgt.setConditionElement(String40_N.convertString$2(src.getConditionElement()));
  }
  return tgt;
}

function convertObservationDataType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ObservationDefinition.ObservationDataType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "Quantity":
        tgt.setValue("Quantity");
        break;
      case "CodeableConcept":
        tgt.setValue("CodeableConcept");
        break;
      case "string":
        tgt.setValue("string");
        break;
      case "boolean":
        tgt.setValue("boolean");
        break;
      case "integer":
        tgt.setValue("integer");
        break;
      case "Range":
        tgt.setValue("Range");
        break;
      case "Ratio":
        tgt.setValue("Ratio");
        break;
      case "SampledData":
        tgt.setValue("SampledData");
        break;
      case "time":
        tgt.setValue("time");
        break;
      case "dateTime":
        tgt.setValue("dateTime");
        break;
      case "Period":
        tgt.setValue("Period");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertObservationDataType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ObservationDefinition.ObservationDataType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "Quantity":
        tgt.setValue("Quantity");
        break;
      case "CodeableConcept":
        tgt.setValue("CodeableConcept");
        break;
      case "string":
        tgt.setValue("string");
        break;
      case "boolean":
        tgt.setValue("boolean");
        break;
      case "integer":
        tgt.setValue("integer");
        break;
      case "Range":
        tgt.setValue("Range");
        break;
      case "Ratio":
        tgt.setValue("Ratio");
        break;
      case "SampledData":
        tgt.setValue("SampledData");
        break;
      case "time":
        tgt.setValue("time");
        break;
      case "dateTime":
        tgt.setValue("dateTime");
        break;
      case "Period":
        tgt.setValue("Period");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertObservationDataType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertObservationDataType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertObservationDataType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObservationDataType for ' + $J.describeArgs(a));
}
function convertObservationRangeCategory$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ObservationDefinition.ObservationRangeCategory');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "reference":
        tgt.setValue("reference");
        break;
      case "critical":
        tgt.setValue("critical");
        break;
      case "absolute":
        tgt.setValue("absolute");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertObservationRangeCategory$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ObservationDefinition.ObservationRangeCategory');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "reference":
        tgt.setValue("reference");
        break;
      case "critical":
        tgt.setValue("critical");
        break;
      case "absolute":
        tgt.setValue("absolute");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertObservationRangeCategory(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertObservationRangeCategory$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertObservationRangeCategory$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObservationRangeCategory for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  QV,
  QD,
  QV_V5,
  QV_V6,
  convertObservationDefinition,
  convertObservationDefinition$1,
  convertObservationDefinition$2,
  convertQualifiedInterval,
  convertQualifiedValue,
  convertObservationDataType,
  convertObservationDataType$1,
  convertObservationDataType$2,
  convertObservationRangeCategory,
  convertObservationRangeCategory$1,
  convertObservationRangeCategory$2
});
