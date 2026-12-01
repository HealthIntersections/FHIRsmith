//
// Generated from conv40_N/resources40_N/TerminologyCapabilities40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const CLOSURE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-TerminologyCapabilities.closure";
const R5_ELEMENTS = ["identifier", "copyrightLabel"];
const R6_ELEMENTS = ["supplements"];
const IMPLEMENTATION_R6_ELEMENTS = ["fragmentSupport", "supplementSupport"];
const CODESYSTEM_R5_ELEMENTS = ["content"];
const CODESYSTEM_R6_ELEMENTS = ["supplement", "versionAlgorithm"];
const VERSION_R6_ELEMENTS = ["content", "supplement"];

function ignore(path, r5, r6, ...others) {
  others = $J.varargs(others);
  let res = $J.JList.from($J.Arrays.asList(CrossVersionElements40_N.urls(path, "5.0", r5, others)));
  $J.m(res, "addAll", $J.Arrays.asList(CrossVersionElements40_N.urls(path, "6.0", r6)));
  return $J.m(res, "toArray", new Array(0).fill(null));
}

function convertTerminologyCapabilities$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, ignore("TerminologyCapabilities", R5_ELEMENTS, R6_ELEMENTS, VersionConvertorConstants.EXT_VERSION_ALGORITHM, CLOSURE_EXTENSION_URL));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", R5_ELEMENTS);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", R6_ELEMENTS);
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  if (src.hasClosure()) {
    let ext = $J.create('r6', 'Extension').setUrl(CLOSURE_EXTENSION_URL);
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getClosure(), ext);
    if (src.getClosure().hasTranslation()) {
      ext.addExtension("translation", Boolean40_N.convertBoolean(src.getClosure().getTranslationElement()));
    }
    tgt.addExtension(ext);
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
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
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
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR6Code(src.getKindElement(), convertCapabilityStatementKind(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasSoftware()) {
    tgt.setSoftware(convertTerminologyCapabilitiesSoftwareComponent(src.getSoftware()));
  }
  if (src.hasImplementation()) {
    tgt.setImplementation(convertTerminologyCapabilitiesImplementationComponent(src.getImplementation()));
  }
  if (src.hasLockedDate()) {
    tgt.setLockedDateElement(Boolean40_N.convertBoolean(src.getLockedDateElement()));
  }
  for (let t of $J.iter(src.getCodeSystem())) {
    tgt.addCodeSystem(convertTerminologyCapabilitiesCodeSystemComponent(t));
  }
  if (src.hasExpansion()) {
    tgt.setExpansion(convertTerminologyCapabilitiesExpansionComponent(src.getExpansion()));
  }
  if (src.hasCodeSearch()) {
    tgt.setCodeSearchElement(CrossVersionElements40_N.toR6Code(src.getCodeSearchElement(), convertCodeSearchSupport(src.getCodeSearchElement()), src.fhirType(), "codeSearch"));
  }
  if (src.hasValidateCode()) {
    tgt.setValidateCode(convertTerminologyCapabilitiesValidateCodeComponent(src.getValidateCode()));
  }
  if (src.hasTranslation()) {
    tgt.setTranslation(convertTerminologyCapabilitiesTranslationComponent(src.getTranslation()));
  }
  return tgt;
}

function convertTerminologyCapabilities$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CLOSURE_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", R5_ELEMENTS);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", R6_ELEMENTS);
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasExtension(CLOSURE_EXTENSION_URL)) {
    let ext = src.getExtensionByUrl(CLOSURE_EXTENSION_URL);
    $J.context('40_N').getVersionConvertor_40_N().copyElement(ext, tgt.getClosure(), "translation");
    if (ext.hasExtension("translation")) {
      tgt.getClosure().setTranslationElement(Boolean40_N.convertBoolean($J.cast(ext.getExtensionByUrl("translation").getValue(), 'r6', 'BooleanType')));
    }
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
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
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
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR4Code(src.getKindElement(), convertCapabilityStatementKind(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasSoftware()) {
    tgt.setSoftware(convertTerminologyCapabilitiesSoftwareComponent(src.getSoftware()));
  }
  if (src.hasImplementation()) {
    tgt.setImplementation(convertTerminologyCapabilitiesImplementationComponent(src.getImplementation()));
  }
  if (src.hasLockedDate()) {
    tgt.setLockedDateElement(Boolean40_N.convertBoolean(src.getLockedDateElement()));
  }
  for (let t of $J.iter(src.getCodeSystemList())) {
    tgt.addCodeSystem(convertTerminologyCapabilitiesCodeSystemComponent(t));
  }
  if (src.hasExpansion()) {
    tgt.setExpansion(convertTerminologyCapabilitiesExpansionComponent(src.getExpansion()));
  }
  if (src.hasCodeSearch()) {
    tgt.setCodeSearchElement(CrossVersionElements40_N.toR4Code(src.getCodeSearchElement(), convertCodeSearchSupport(src.getCodeSearchElement()), src.fhirType(), "codeSearch"));
  }
  if (src.hasValidateCode()) {
    tgt.setValidateCode(convertTerminologyCapabilitiesValidateCodeComponent(src.getValidateCode()));
  }
  if (src.hasTranslation()) {
    tgt.setTranslation(convertTerminologyCapabilitiesTranslationComponent(src.getTranslation()));
  }
  return tgt;
}

function convertTerminologyCapabilities(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities'))) {
    return convertTerminologyCapabilities$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities'))) {
    return convertTerminologyCapabilities$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilities for ' + $J.describeArgs(a));
}
function convertCapabilityStatementKind$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.CapabilityStatementKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "capability":
        tgt.setValue("capability");
        break;
      case "requirements":
        tgt.setValue("requirements");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCapabilityStatementKind$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TerminologyCapabilities.CapabilityStatementKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "capability":
        tgt.setValue("capability");
        break;
      case "requirements":
        tgt.setValue("requirements");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCapabilityStatementKind(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCapabilityStatementKind$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCapabilityStatementKind$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementKind for ' + $J.describeArgs(a));
}
function convertCodeSearchSupport$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.TerminologyCapabilities.CodeSearchSupport');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "explicit":
        tgt.setValue("in-compose");
        break;
      case "all":
        tgt.setValue("in-compose-or-expansion");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCodeSearchSupport$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TerminologyCapabilities.CodeSearchSupport');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "in-compose":
        tgt.setValue("explicit");
        break;
      case "in-compose-or-expansion":
        tgt.setValue("all");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCodeSearchSupport(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCodeSearchSupport$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCodeSearchSupport$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCodeSearchSupport for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesSoftwareComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.software');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesSoftwareComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.software');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesSoftwareComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.software'))) {
    return convertTerminologyCapabilitiesSoftwareComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.software'))) {
    return convertTerminologyCapabilitiesSoftwareComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesSoftwareComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesImplementationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.implementation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, ignore("TerminologyCapabilities.implementation", new Array(0).fill(null), IMPLEMENTATION_R6_ELEMENTS));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", IMPLEMENTATION_R6_ELEMENTS);
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl(src.getUrlElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesImplementationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.implementation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", IMPLEMENTATION_R6_ELEMENTS);
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl(src.getUrlElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesImplementationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.implementation'))) {
    return convertTerminologyCapabilitiesImplementationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.implementation'))) {
    return convertTerminologyCapabilitiesImplementationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesImplementationComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesCodeSystemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.codeSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, ignore("TerminologyCapabilities.codeSystem", CODESYSTEM_R5_ELEMENTS, CODESYSTEM_R6_ELEMENTS));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", CODESYSTEM_R5_ELEMENTS);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", CODESYSTEM_R6_ELEMENTS);
  if (src.hasUri()) {
    tgt.setUriElement(Canonical40_N.convertCanonical(src.getUriElement()));
  }
  for (let t of $J.iter(src.getVersion())) {
    tgt.addVersion(convertTerminologyCapabilitiesCodeSystemVersionComponent(t));
  }
  if (src.hasSubsumption()) {
    tgt.setSubsumptionElement(Boolean40_N.convertBoolean(src.getSubsumptionElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesCodeSystemComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.codeSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", CODESYSTEM_R5_ELEMENTS);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", CODESYSTEM_R6_ELEMENTS);
  if (src.hasUri()) {
    tgt.setUriElement(Canonical40_N.convertCanonical(src.getUriElement()));
  }
  for (let t of $J.iter(src.getVersionList())) {
    tgt.addVersion(convertTerminologyCapabilitiesCodeSystemVersionComponent(t));
  }
  if (src.hasSubsumption()) {
    tgt.setSubsumptionElement(Boolean40_N.convertBoolean(src.getSubsumptionElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesCodeSystemComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.codeSystem'))) {
    return convertTerminologyCapabilitiesCodeSystemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.codeSystem'))) {
    return convertTerminologyCapabilitiesCodeSystemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesCodeSystemComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesCodeSystemVersionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.codeSystem.version');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, ignore("TerminologyCapabilities.codeSystem.version", new Array(0).fill(null), VERSION_R6_ELEMENTS));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", VERSION_R6_ELEMENTS);
  if (src.hasCode()) {
    tgt.setValueElement(String40_N.convertString(src.getCodeElement()));
  }
  if (src.hasIsDefault()) {
    tgt.setIsDefaultElement(Boolean40_N.convertBoolean(src.getIsDefaultElement()));
  }
  if (src.hasCompositional()) {
    tgt.setCompositionalElement(Boolean40_N.convertBoolean(src.getCompositionalElement()));
  }
  for (let t of $J.iter(src.getLanguage())) {
    $J.m(tgt.getLanguageList(), "add", Code40_N.convertCode(t));
  }
  for (let t of $J.iter(src.getFilter())) {
    tgt.addFilter(convertTerminologyCapabilitiesCodeSystemVersionFilterComponent(t));
  }
  for (let t of $J.iter(src.getProperty())) {
    $J.m(tgt.getPropertyList(), "add", Code40_N.convertCode(t));
  }
  return tgt;
}

function convertTerminologyCapabilitiesCodeSystemVersionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.codeSystem.version');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", VERSION_R6_ELEMENTS);
  if (src.hasValue()) {
    tgt.setCodeElement(String40_N.convertString(src.getValueElement()));
  }
  if (src.hasIsDefault()) {
    tgt.setIsDefaultElement(Boolean40_N.convertBoolean(src.getIsDefaultElement()));
  }
  if (src.hasCompositional()) {
    tgt.setCompositionalElement(Boolean40_N.convertBoolean(src.getCompositionalElement()));
  }
  for (let t of $J.iter(src.getLanguageList())) {
    $J.m(tgt.getLanguage(), "add", Code40_N.convertCode(t));
  }
  for (let t of $J.iter(src.getFilterList())) {
    tgt.addFilter(convertTerminologyCapabilitiesCodeSystemVersionFilterComponent(t));
  }
  for (let t of $J.iter(src.getPropertyList())) {
    $J.m(tgt.getProperty(), "add", Code40_N.convertCode(t));
  }
  return tgt;
}

function convertTerminologyCapabilitiesCodeSystemVersionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.codeSystem.version'))) {
    return convertTerminologyCapabilitiesCodeSystemVersionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.codeSystem.version'))) {
    return convertTerminologyCapabilitiesCodeSystemVersionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesCodeSystemVersionComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesCodeSystemVersionFilterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.codeSystem.version.filter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getOp())) {
    $J.m(tgt.getOpList(), "add", Code40_N.convertCode(t));
  }
  return tgt;
}

function convertTerminologyCapabilitiesCodeSystemVersionFilterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.codeSystem.version.filter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getOpList())) {
    $J.m(tgt.getOp(), "add", Code40_N.convertCode(t));
  }
  return tgt;
}

function convertTerminologyCapabilitiesCodeSystemVersionFilterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.codeSystem.version.filter'))) {
    return convertTerminologyCapabilitiesCodeSystemVersionFilterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.codeSystem.version.filter'))) {
    return convertTerminologyCapabilitiesCodeSystemVersionFilterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesCodeSystemVersionFilterComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesExpansionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.expansion');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasHierarchical()) {
    tgt.setHierarchicalElement(Boolean40_N.convertBoolean(src.getHierarchicalElement()));
  }
  if (src.hasPaging()) {
    tgt.setPagingElement(Boolean40_N.convertBoolean(src.getPagingElement()));
  }
  if (src.hasIncomplete()) {
    tgt.setIncompleteElement(Boolean40_N.convertBoolean(src.getIncompleteElement()));
  }
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(convertTerminologyCapabilitiesExpansionParameterComponent(t));
  }
  if (src.hasTextFilter()) {
    tgt.setTextFilterElement(MarkDown40_N.convertMarkdown(src.getTextFilterElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesExpansionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.expansion');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasHierarchical()) {
    tgt.setHierarchicalElement(Boolean40_N.convertBoolean(src.getHierarchicalElement()));
  }
  if (src.hasPaging()) {
    tgt.setPagingElement(Boolean40_N.convertBoolean(src.getPagingElement()));
  }
  if (src.hasIncomplete()) {
    tgt.setIncompleteElement(Boolean40_N.convertBoolean(src.getIncompleteElement()));
  }
  for (let t of $J.iter(src.getParameterList())) {
    tgt.addParameter(convertTerminologyCapabilitiesExpansionParameterComponent(t));
  }
  if (src.hasTextFilter()) {
    tgt.setTextFilterElement(MarkDown40_N.convertMarkdown(src.getTextFilterElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesExpansionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.expansion'))) {
    return convertTerminologyCapabilitiesExpansionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.expansion'))) {
    return convertTerminologyCapabilitiesExpansionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesExpansionComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesExpansionParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.expansion.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Code40_N.convertCode(src.getNameElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertStringToMarkdown(src.getDocumentationElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesExpansionParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.expansion.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Code40_N.convertCode(src.getNameElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString(src.getDocumentationElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesExpansionParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.expansion.parameter'))) {
    return convertTerminologyCapabilitiesExpansionParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.expansion.parameter'))) {
    return convertTerminologyCapabilitiesExpansionParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesExpansionParameterComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesValidateCodeComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.validateCode');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTranslations()) {
    tgt.setTranslationsElement(Boolean40_N.convertBoolean(src.getTranslationsElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesValidateCodeComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.validateCode');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTranslations()) {
    tgt.setTranslationsElement(Boolean40_N.convertBoolean(src.getTranslationsElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesValidateCodeComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.validateCode'))) {
    return convertTerminologyCapabilitiesValidateCodeComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.validateCode'))) {
    return convertTerminologyCapabilitiesValidateCodeComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesValidateCodeComponent for ' + $J.describeArgs(a));
}
function convertTerminologyCapabilitiesTranslationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TerminologyCapabilities.translation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasNeedsMap()) {
    tgt.setNeedsMapElement(Boolean40_N.convertBoolean(src.getNeedsMapElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesTranslationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TerminologyCapabilities.translation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasNeedsMap()) {
    tgt.setNeedsMapElement(Boolean40_N.convertBoolean(src.getNeedsMapElement()));
  }
  return tgt;
}

function convertTerminologyCapabilitiesTranslationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TerminologyCapabilities.translation'))) {
    return convertTerminologyCapabilitiesTranslationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TerminologyCapabilities.translation'))) {
    return convertTerminologyCapabilitiesTranslationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTerminologyCapabilitiesTranslationComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  CLOSURE_EXTENSION_URL,
  R5_ELEMENTS,
  R6_ELEMENTS,
  IMPLEMENTATION_R6_ELEMENTS,
  CODESYSTEM_R5_ELEMENTS,
  CODESYSTEM_R6_ELEMENTS,
  VERSION_R6_ELEMENTS,
  ignore,
  convertTerminologyCapabilities,
  convertCapabilityStatementKind,
  convertCodeSearchSupport,
  convertTerminologyCapabilitiesSoftwareComponent,
  convertTerminologyCapabilitiesImplementationComponent,
  convertTerminologyCapabilitiesCodeSystemComponent,
  convertTerminologyCapabilitiesCodeSystemVersionComponent,
  convertTerminologyCapabilitiesCodeSystemVersionFilterComponent,
  convertTerminologyCapabilitiesExpansionComponent,
  convertTerminologyCapabilitiesExpansionParameterComponent,
  convertTerminologyCapabilitiesValidateCodeComponent,
  convertTerminologyCapabilitiesTranslationComponent
});
