//
// Generated from conv40_N/resources40_N/SearchParameter40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const XPATH_USAGE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-SearchParameter.xpathUsage";
const MODIFIER_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-SearchParameter.modifier";

function convertSearchParameter$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SearchParameter');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("SearchParameter", "5.0", ["identifier", "title", "copyright", "copyrightLabel", "constraint"], CrossVersionElements40_N.urls("SearchParameter", "6.0", ["aliasCode"], VersionConvertorConstants.EXT_VERSION_ALGORITHM)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "identifier", "title", "copyright", "copyrightLabel", "constraint");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "aliasCode");
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDerivedFrom()) {
    tgt.setDerivedFromElement(Canonical40_N.convertCanonical(src.getDerivedFromElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContext())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext(t));
  }
  for (let t of $J.iter(src.getJurisdiction())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown(src.getPurposeElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getBase())) {
    $J.m(tgt.getBaseList(), "add", Uri40_N.convertUriFromCode(t));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Enumerations40_N.convertSearchParamType(src.getTypeElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString(src.getExpressionElement()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "SearchParameter", tgt.getExtension(), "xpath");
  if (src.hasXpathUsage()) {
    tgt.setProcessingModeElement(convertXPathUsageType(src.getXpathUsageElement()));
  }
  for (let t of $J.iter(src.getTarget())) {
    $J.m(tgt.getTargetList(), "add", Uri40_N.convertUriFromCode(t));
  }
  if (src.hasMultipleOr()) {
    tgt.setMultipleOrElement(Boolean40_N.convertBoolean(src.getMultipleOrElement()));
  }
  if (src.hasMultipleAnd()) {
    tgt.setMultipleAndElement(Boolean40_N.convertBoolean(src.getMultipleAndElement()));
  }
  tgt.setComparatorList($J.m(src.getComparator(), "stream").map((...a) => convertSearchComparator(...a)).collect($J.Collectors.toList()));
  tgt.setModifierList($J.m(src.getModifier(), "stream").map((...a) => convertSearchModifierCode(...a)).collect($J.Collectors.toList()));
  for (let t of $J.iter(src.getChain())) {
    $J.m(tgt.getChainList(), "add", String40_N.convertString(t));
  }
  for (let t of $J.iter(src.getComponent())) {
    tgt.addComponent(convertSearchParameterComponentComponent(t));
  }
  return tgt;
}

function convertSearchParameter$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SearchParameter');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.url("SearchParameter", "4.0", "xpath"));
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "identifier", "title", "copyright", "copyrightLabel", "constraint");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "aliasCode");
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDerivedFrom()) {
    tgt.setDerivedFromElement(Canonical40_N.convertCanonical(src.getDerivedFromElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContextList())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext(t));
  }
  for (let t of $J.iter(src.getJurisdictionList())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown(src.getPurposeElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getBaseList())) {
    $J.m(tgt.getBase(), "add", Uri40_N.convertUriToCode(t));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Enumerations40_N.convertSearchParamType(src.getTypeElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString(src.getExpressionElement()));
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "SearchParameter", "xpath");
  if (src.hasProcessingMode()) {
    tgt.setXpathUsageElement(convertXPathUsageType(src.getProcessingModeElement()));
  }
  for (let t of $J.iter(src.getTargetList())) {
    $J.m(tgt.getTarget(), "add", Uri40_N.convertUriToCode(t));
  }
  if (src.hasMultipleOr()) {
    tgt.setMultipleOrElement(Boolean40_N.convertBoolean(src.getMultipleOrElement()));
  }
  if (src.hasMultipleAnd()) {
    tgt.setMultipleAndElement(Boolean40_N.convertBoolean(src.getMultipleAndElement()));
  }
  tgt.setComparator($J.m(src.getComparatorList(), "stream").map((...a) => convertSearchComparator(...a)).collect($J.Collectors.toList()));
  tgt.setModifier($J.m(src.getModifierList(), "stream").map((...a) => convertSearchModifierCode(...a)).collect($J.Collectors.toList()));
  for (let t of $J.iter(src.getChainList())) {
    $J.m(tgt.getChain(), "add", String40_N.convertString(t));
  }
  for (let t of $J.iter(src.getComponentList())) {
    tgt.addComponent(convertSearchParameterComponentComponent(t));
  }
  return tgt;
}

function convertSearchParameter(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SearchParameter'))) {
    return convertSearchParameter$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SearchParameter'))) {
    return convertSearchParameter$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSearchParameter for ' + $J.describeArgs(a));
}
function convertXPathUsageType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.SearchParameter.SearchProcessingModeType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "normal":
        tgt.setValue("normal");
        break;
      case "phonetic":
        tgt.setValue("phonetic");
        break;
      case "nearby":
      case "distance":
        tgt.setValue("other");
        tgt.addExtension(XPATH_USAGE_EXTENSION_URL, $J.prim('r6', 'code', src.getCode()));
        break;
      case "other":
        tgt.setValue("other");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertXPathUsageType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.SearchParameter.XPathUsageType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, XPATH_USAGE_EXTENSION_URL);
  if (src.hasExtension(XPATH_USAGE_EXTENSION_URL)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.r4.model.SearchParameter.XPathUsageType', src.getExtensionByUrl(XPATH_USAGE_EXTENSION_URL).getValue().primitiveValue()));
    return tgt;
  }
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "normal":
        tgt.setValue("normal");
        break;
      case "phonetic":
        tgt.setValue("phonetic");
        break;
      case "other":
        tgt.setValue("other");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertXPathUsageType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertXPathUsageType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertXPathUsageType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertXPathUsageType for ' + $J.describeArgs(a));
}
function convertSearchComparator$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.SearchComparator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "eq":
        tgt.setValue("eq");
        break;
      case "ne":
        tgt.setValue("ne");
        break;
      case "gt":
        tgt.setValue("gt");
        break;
      case "lt":
        tgt.setValue("lt");
        break;
      case "ge":
        tgt.setValue("ge");
        break;
      case "le":
        tgt.setValue("le");
        break;
      case "sa":
        tgt.setValue("sa");
        break;
      case "eb":
        tgt.setValue("eb");
        break;
      case "ap":
        tgt.setValue("ap");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSearchComparator$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.SearchParameter.SearchComparator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "eq":
        tgt.setValue("eq");
        break;
      case "ne":
        tgt.setValue("ne");
        break;
      case "gt":
        tgt.setValue("gt");
        break;
      case "lt":
        tgt.setValue("lt");
        break;
      case "ge":
        tgt.setValue("ge");
        break;
      case "le":
        tgt.setValue("le");
        break;
      case "sa":
        tgt.setValue("sa");
        break;
      case "eb":
        tgt.setValue("eb");
        break;
      case "ap":
        tgt.setValue("ap");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSearchComparator(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSearchComparator$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSearchComparator$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSearchComparator for ' + $J.describeArgs(a));
}
function convertSearchModifierCode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.SearchParameter.SearchModifierAllCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, MODIFIER_EXTENSION_URL);
  if (src.hasExtension(MODIFIER_EXTENSION_URL)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.SearchParameter.SearchModifierAllCodes', src.getExtensionByUrl(MODIFIER_EXTENSION_URL).getValue().primitiveValue()));
    return tgt;
  }
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "missing":
        tgt.setValue("missing");
        break;
      case "exact":
        tgt.setValue("exact");
        break;
      case "contains":
        tgt.setValue("contains");
        break;
      case "not":
        tgt.setValue("not");
        break;
      case "text":
        tgt.setValue("text");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "not-in":
        tgt.setValue("not-in");
        break;
      case "below":
        tgt.setValue("below");
        break;
      case "above":
        tgt.setValue("above");
        break;
      case "type":
        tgt.setValue("type");
        break;
      case "identifier":
        tgt.setValue("identifier");
        break;
      case "ofType":
        tgt.setValue("of-type");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSearchModifierCode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.SearchParameter.SearchModifierCode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "missing":
        tgt.setValue("missing");
        break;
      case "exact":
        tgt.setValue("exact");
        break;
      case "contains":
        tgt.setValue("contains");
        break;
      case "not":
        tgt.setValue("not");
        break;
      case "text":
        tgt.setValue("text");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "not-in":
        tgt.setValue("not-in");
        break;
      case "below":
        tgt.setValue("below");
        break;
      case "above":
        tgt.setValue("above");
        break;
      case "type":
        tgt.setValue("type");
        break;
      case "identifier":
        tgt.setValue("identifier");
        break;
      case "of-type":
        tgt.setValue("ofType");
        break;
      default:
        tgt.setValue(null);
        tgt.addExtension(MODIFIER_EXTENSION_URL, $J.prim('r4', 'code', src.getCode()));
        break;
    }
  }
  return tgt;
}

function convertSearchModifierCode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSearchModifierCode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSearchModifierCode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSearchModifierCode for ' + $J.describeArgs(a));
}
function convertSearchParameterComponentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SearchParameter.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical(src.getDefinitionElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString(src.getExpressionElement()));
  }
  return tgt;
}

function convertSearchParameterComponentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SearchParameter.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical(src.getDefinitionElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString(src.getExpressionElement()));
  }
  return tgt;
}

function convertSearchParameterComponentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SearchParameter.component'))) {
    return convertSearchParameterComponentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SearchParameter.component'))) {
    return convertSearchParameterComponentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSearchParameterComponentComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  XPATH_USAGE_EXTENSION_URL,
  MODIFIER_EXTENSION_URL,
  convertSearchParameter,
  convertXPathUsageType,
  convertSearchComparator,
  convertSearchModifierCode,
  convertSearchParameterComponentComponent
});
