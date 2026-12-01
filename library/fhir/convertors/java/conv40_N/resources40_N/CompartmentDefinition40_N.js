//
// Generated from conv40_N/resources40_N/CompartmentDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const CODE_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-CompartmentDefinition.code";
const CODE_URL = CrossVersionElements40_N.url("CompartmentDefinition.resource", "4.0", "code");

function convertCompartmentDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CompartmentDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("CompartmentDefinition", "5.0", ["title"], CrossVersionElements40_N.urls("CompartmentDefinition", "6.0", [], VersionConvertorConstants.EXT_VERSION_ALGORITHM)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "title");
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$1(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$1(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString$1(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$1(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContext())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext$1(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1(src.getPurposeElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(convertCompartmentType$1(src.getCodeElement()));
  }
  if (src.hasSearch()) {
    tgt.setSearchElement(Boolean40_N.convertBoolean$1(src.getSearchElement()));
  }
  for (let t of $J.iter(src.getResource())) {
    tgt.addResource(convertCompartmentDefinitionResourceComponent$1(t));
  }
  return tgt;
}

function convertCompartmentDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CompartmentDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "title");
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$2(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$2(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString$2(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContextList())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext$2(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(convertCompartmentType$2(src.getCodeElement()));
  }
  if (src.hasSearch()) {
    tgt.setSearchElement(Boolean40_N.convertBoolean$2(src.getSearchElement()));
  }
  for (let t of $J.iter(src.getResourceList())) {
    tgt.addResource(convertCompartmentDefinitionResourceComponent$2(t));
  }
  return tgt;
}

function convertCompartmentDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CompartmentDefinition'))) {
    return convertCompartmentDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CompartmentDefinition'))) {
    return convertCompartmentDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompartmentDefinition for ' + $J.describeArgs(a));
}
function convertCompartmentType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CompartmentDefinition.CompartmentType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CODE_EXTENSION_URL);
  if (src.hasExtension(CODE_EXTENSION_URL)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.CompartmentDefinition.CompartmentType', src.getExtensionByUrl(CODE_EXTENSION_URL).getValue().primitiveValue()));
    return tgt;
  }
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "Patient":
        tgt.setValue("Patient");
        break;
      case "Encounter":
        tgt.setValue("Encounter");
        break;
      case "RelatedPerson":
        tgt.setValue("RelatedPerson");
        break;
      case "Practitioner":
        tgt.setValue("Practitioner");
        break;
      case "Device":
        tgt.setValue("Device");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCompartmentType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CompartmentDefinition.CompartmentType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "Patient":
        tgt.setValue("Patient");
        break;
      case "Encounter":
        tgt.setValue("Encounter");
        break;
      case "RelatedPerson":
        tgt.setValue("RelatedPerson");
        break;
      case "Practitioner":
        tgt.setValue("Practitioner");
        break;
      case "Device":
        tgt.setValue("Device");
        break;
      default:
        tgt.setValue(null);
        tgt.addExtension(CODE_EXTENSION_URL, $J.prim('r4', 'code', src.getCode()));
        break;
    }
  }
  return tgt;
}

function convertCompartmentType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCompartmentType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCompartmentType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompartmentType for ' + $J.describeArgs(a));
}
function convertCompartmentDefinitionResourceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CompartmentDefinition.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("CompartmentDefinition.resource", "5.0", ["startParam", "endParam"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "CompartmentDefinition.resource", "5.0", "startParam", "endParam");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "CompartmentDefinition.resource", tgt.getExtension(), "documentation");
  if (src.hasCode()) {
    tgt.setCodeElement(convertResourceCode$1(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getParam())) {
    $J.m(tgt.getParamList(), "add", String40_N.convertString$1(t));
  }
  return tgt;
}

function convertCompartmentDefinitionResourceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CompartmentDefinition.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("CompartmentDefinition.resource", "4.0", "documentation"));
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "CompartmentDefinition.resource", tgt.getExtension(), "5.0", "startParam", "endParam");
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "CompartmentDefinition.resource", "documentation");
  if (src.hasCode()) {
    tgt.setCodeElement(convertResourceCode$2(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getParamList())) {
    $J.m(tgt.getParam(), "add", String40_N.convertString$2(t));
  }
  return tgt;
}

function convertCompartmentDefinitionResourceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CompartmentDefinition.resource'))) {
    return convertCompartmentDefinitionResourceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CompartmentDefinition.resource'))) {
    return convertCompartmentDefinitionResourceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompartmentDefinitionResourceComponent for ' + $J.describeArgs(a));
}
function convertResourceCode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CompartmentDefinition.ExtendedResourceTypes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (Utilities40_N.canHoldR6(tgt, src.getCode())) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.CompartmentDefinition.ExtendedResourceTypes', src.getCode()));
  } else {
    tgt.addExtension(CODE_URL, $J.prim('r6', 'code', src.getCode()));
  }
  return tgt;
}

function convertResourceCode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.prim('r4', 'code');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CODE_URL);
  if (src.hasExtension(CODE_URL)) {
    tgt.setValue(src.getExtensionString(CODE_URL));
  } else if (src.getValue() != null) {
    tgt.setValue($J.m(src.getValue(), "toCode"));
  }
  return tgt;
}

function convertResourceCode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeType'))) {
    return convertResourceCode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertResourceCode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertResourceCode for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  CODE_EXTENSION_URL,
  CODE_URL,
  convertCompartmentDefinition,
  convertCompartmentDefinition$1,
  convertCompartmentDefinition$2,
  convertCompartmentType,
  convertCompartmentType$1,
  convertCompartmentType$2,
  convertCompartmentDefinitionResourceComponent,
  convertCompartmentDefinitionResourceComponent$1,
  convertCompartmentDefinitionResourceComponent$2,
  convertResourceCode,
  convertResourceCode$1,
  convertResourceCode$2
});
