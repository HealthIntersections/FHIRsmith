//
// Generated from conv40_N/resources40_N/ImplementationGuide40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertImplementationGuide$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ImplementationGuide", "5.0", ["identifier", "purpose", "copyrightLabel"], CrossVersionElements40_N.urls("ImplementationGuide", "6.0", [], VersionConvertorConstants.EXT_VERSION_ALGORITHM)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "identifier", "purpose", "copyrightLabel");
  if (tgt.hasImplicitRules() && $J.m(VersionConvertorConstants.IMPLICIT_RULES_OMITTED_MANDATORY_CODE, "equals", tgt.getImplicitRules())) {
    tgt.setImplicitRulesElement(null);
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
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
  for (let t of $J.iter(src.getJurisdiction())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1(src.getCopyrightElement()));
  }
  if (src.hasPackageId()) {
    tgt.setPackageIdElement(Id40_N.convertId$1(src.getPackageIdElement()));
  }
  if (src.hasLicense()) {
    tgt.setLicenseElement(convertSPDXLicense$1(src.getLicenseElement()));
  }
  tgt.setFhirVersionList($J.m(src.getFhirVersion(), "stream").map((...a) => Enumerations40_N.convertFHIRVersion(...a)).collect($J.Collectors.toList()));
  for (let t of $J.iter(src.getDependsOn())) {
    tgt.addDependsOn(convertImplementationGuideDependsOnComponent$1(t));
  }
  for (let t of $J.iter(src.getGlobal())) {
    tgt.addGlobal(convertImplementationGuideGlobalComponent$1(t));
  }
  if (src.hasDefinition()) {
    tgt.setDefinition(convertImplementationGuideDefinitionComponent$1(src.getDefinition()));
  }
  if (src.hasManifest()) {
    tgt.setManifest(convertImplementationGuideManifestComponent$1(src.getManifest()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuide$2(src, produceIllegalParameters) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "identifier", "purpose", "copyrightLabel");
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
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
  for (let t of $J.iter(src.getJurisdictionList())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasPackageId()) {
    tgt.setPackageIdElement(Id40_N.convertId$2(src.getPackageIdElement()));
  }
  if (src.hasLicense()) {
    tgt.setLicenseElement(convertSPDXLicense$2(src.getLicenseElement()));
  }
  tgt.setFhirVersion($J.m(src.getFhirVersionList(), "stream").map((...a) => Enumerations40_N.convertFHIRVersion(...a)).collect($J.Collectors.toList()));
  for (let t of $J.iter(src.getDependsOnList())) {
    tgt.addDependsOn(convertImplementationGuideDependsOnComponent$2(t));
  }
  for (let t of $J.iter(src.getGlobalList())) {
    tgt.addGlobal(convertImplementationGuideGlobalComponent$2(t));
  }
  if (src.hasDefinition()) {
    tgt.setDefinition(convertImplementationGuideDefinitionComponent$2(src.getDefinition(), produceIllegalParameters));
  }
  if (src.hasManifest()) {
    tgt.setManifest(convertImplementationGuideManifestComponent$2(src.getManifest()));
  }
  if ((tgt.hasDefinition() && tgt.getDefinition().hasPage()) && hasOmittedPageName(tgt.getDefinition().getPage())) {
    tgt.setImplicitRules(VersionConvertorConstants.IMPLICIT_RULES_OMITTED_MANDATORY_CODE);
  }
  return tgt;
}

function convertImplementationGuide(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide')) && (a[1] == null || typeof a[1] === 'boolean')) {
    return convertImplementationGuide$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide'))) {
    return convertImplementationGuide$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuide for ' + $J.describeArgs(a));
}
function hasOmittedPageName(page) {
  if (page == null) {
    return false;
  }
  if (!page.hasName()) {
    return true;
  }
  for (let p of $J.iter(page.getPage())) {
    if (hasOmittedPageName(p)) {
      return true;
    }
  }
  return false;
}

function convertSPDXLicense$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ImplementationGuide.SPDXLicense');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.ImplementationGuide.SPDXLicense', $J.m(src.getValue(), "toCode")));
  return tgt;
}

function convertSPDXLicense$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ImplementationGuide.SPDXLicense');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  tgt.setValue($J.enumFromCode('org.hl7.fhir.r4.model.ImplementationGuide.SPDXLicense', $J.m(src.getValue(), "toCode")));
  return tgt;
}

function convertSPDXLicense(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSPDXLicense$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSPDXLicense$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSPDXLicense for ' + $J.describeArgs(a));
}
function convertImplementationGuideDependsOnComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.dependsOn');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_IG_DEPENDSON_REASON);
  if (src.hasUri()) {
    tgt.setUriElement(Canonical40_N.convertCanonical$1(src.getUriElement()));
  }
  if (src.hasPackageId()) {
    tgt.setPackageIdElement(Id40_N.convertId$1(src.getPackageIdElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_IG_DEPENDSON_REASON)) {
    tgt.setReasonElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(VersionConvertorConstants.EXT_IG_DEPENDSON_REASON).getValue(), 'r4', 'MarkdownType')));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDependsOnComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.dependsOn');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasUri()) {
    tgt.setUriElement(Canonical40_N.convertCanonical$2(src.getUriElement()));
  }
  if (src.hasPackageId()) {
    tgt.setPackageIdElement(Id40_N.convertId$2(src.getPackageIdElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasReason()) {
    tgt.addExtension(VersionConvertorConstants.EXT_IG_DEPENDSON_REASON, MarkDown40_N.convertMarkdown$2(src.getReasonElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDependsOnComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.dependsOn'))) {
    return convertImplementationGuideDependsOnComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.dependsOn'))) {
    return convertImplementationGuideDependsOnComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideDependsOnComponent for ' + $J.describeArgs(a));
}
function convertImplementationGuideGlobalComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.global');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUriFromCode(src.getTypeElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$1(src.getProfileElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideGlobalComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.global');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUriToCode(src.getTypeElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$2(src.getProfileElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideGlobalComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.global'))) {
    return convertImplementationGuideGlobalComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.global'))) {
    return convertImplementationGuideGlobalComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideGlobalComponent for ' + $J.describeArgs(a));
}
function convertImplementationGuideDefinitionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.definition');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_IG_DEFINITION_PARAMETER);
  for (let t of $J.iter(src.getGrouping())) {
    tgt.addGrouping(convertImplementationGuideDefinitionGroupingComponent$1(t));
  }
  for (let t of $J.iter(src.getResource())) {
    tgt.addResource(convertImplementationGuideDefinitionResourceComponent$1(t));
  }
  if (src.hasPage()) {
    tgt.setPage(convertImplementationGuideDefinitionPageComponent$1(src.getPage()));
  }
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(convertImplementationGuideDefinitionParameterComponent$1(t));
  }
  for (let e of $J.iter($J.Extensions.getExtensions(src, VersionConvertorConstants.EXT_IG_DEFINITION_PARAMETER))) {
    let p = $J.create('r6', 'ImplementationGuide.definition.parameter');
    p.getCode().setCode($J.Extensions.readStringExtension(e, "code"));
    p.getCode().setSystem(VersionConvertorConstants.EXT_IG_DEFINITION_PARAM_URL_EXT);
    let ce = e.getExtensionByUrl("code");
    let codeUrl = CrossVersionElements40_N.url("ImplementationGuide.definition.parameter", "5.0", "code");
    if ((ce != null) && ce.hasValue()) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ce.getValue(), p.getCode().getCodeElement(), codeUrl);
    }
    if ((((ce != null) && ce.hasValue()) && ce.getValue().hasExtension(codeUrl)) && ($J.isInstance(ce.getValue().getExtensionByUrl(codeUrl).getValue(), 'r4', 'Coding'))) {
      p.setCode(Coding40_N.convertCoding$1($J.cast(ce.getValue().getExtensionByUrl(codeUrl).getValue(), 'r4', 'Coding')));
    }
    let ve = e.getExtensionByUrl("value");
    if ((ve != null) && ($J.isInstance(ve.getValue(), 'r4', 'StringType'))) {
      p.setValueElement(String40_N.convertString$1($J.cast(ve.getValue(), 'r4', 'StringType')));
    } else {
      p.setValue($J.Extensions.readStringExtension(e, "value"));
    }
    tgt.addParameter(p);
  }
  for (let t of $J.iter(src.getTemplate())) {
    tgt.addTemplate(convertImplementationGuideDefinitionTemplateComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionComponent$2(src, produceIllegalParameters) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.definition');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getGroupingList())) {
    tgt.addGrouping(convertImplementationGuideDefinitionGroupingComponent$2(t));
  }
  for (let t of $J.iter(src.getResourceList())) {
    tgt.addResource(convertImplementationGuideDefinitionResourceComponent$2(t));
  }
  if (src.hasPage()) {
    tgt.setPage(convertImplementationGuideDefinitionPageComponent$2(src.getPage()));
  }
  for (let t of $J.iter(src.getParameterList())) {
    if (produceIllegalParameters || $J.Utilities.existsInList(t.getCode().getCode(), "apply", "path-resource", "path-pages", "path-tx-cache", "expansion-parameter", "rule-broken-links", "generate-xml", "generate-json", "generate-turtle", "html-template")) {
      tgt.addParameter(convertImplementationGuideDefinitionParameterComponent$2(t));
    } else {
      let e = $J.construct('r4', 'Extension', null, VersionConvertorConstants.EXT_IG_DEFINITION_PARAMETER);
      let code = $J.prim('r4', 'code', t.getCode().getCode());
      if (t.getCode().hasCodeElement()) {
        $J.context('40_N').getVersionConvertor_40_N().copyElement(t.getCode().getCodeElement(), code);
      }
      let eCode = $J.construct('r4', 'Extension', null, "code", code);
      let c = t.getCode();
      if (Coding40_N.hasMoreThanCode(c, VersionConvertorConstants.EXT_IG_DEFINITION_PARAM_URL_EXT)) {
        eCode.getValue().addExtension(CrossVersionElements40_N.url("ImplementationGuide.definition.parameter", "5.0", "code"), Coding40_N.convertCoding$2(c));
      }
      let eValue = $J.construct('r4', 'Extension', null, "value", t.hasValueElement() ? String40_N.convertString$2(t.getValueElement()) : $J.prim('r4', 'string', t.getValue()));
      e.addExtension(eCode);
      e.addExtension(eValue);
      tgt.addExtension(e);
    }
  }
  for (let t of $J.iter(src.getTemplateList())) {
    tgt.addTemplate(convertImplementationGuideDefinitionTemplateComponent$2(t));
  }
  return tgt;
}

function convertImplementationGuideDefinitionComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.definition')) && (a[1] == null || typeof a[1] === 'boolean')) {
    return convertImplementationGuideDefinitionComponent$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.definition'))) {
    return convertImplementationGuideDefinitionComponent$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideDefinitionComponent for ' + $J.describeArgs(a));
}
function convertImplementationGuideDefinitionGroupingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.definition.grouping');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionGroupingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.definition.grouping');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionGroupingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.definition.grouping'))) {
    return convertImplementationGuideDefinitionGroupingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.definition.grouping'))) {
    return convertImplementationGuideDefinitionGroupingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideDefinitionGroupingComponent for ' + $J.describeArgs(a));
}
function convertImplementationGuideDefinitionResourceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.definition.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_IG_DEFINITION_RESOURCE_PROFILE);
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference$1(src.getReference()));
  }
  tgt.setFhirVersionList($J.m(src.getFhirVersion(), "stream").map((...a) => Enumerations40_N.convertFHIRVersion(...a)).collect($J.Collectors.toList()));
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasExampleBooleanType()) {
    tgt.setIsExampleElement(Boolean40_N.convertBoolean$1(src.getExampleBooleanType()));
  }
  if (src.hasExampleCanonicalType()) {
    tgt.setIsExample(true);
    $J.m(tgt.getProfileList(), "add", Canonical40_N.convertCanonical$1(src.getExampleCanonicalType()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_IG_DEFINITION_RESOURCE_PROFILE))) {
    $J.m(tgt.getProfileList(), "add", Canonical40_N.convertCanonical$1($J.cast(ext.getValue(), 'r4', 'CanonicalType')));
  }
  if (src.hasGroupingId()) {
    tgt.setGroupingIdElement(Id40_N.convertId$1(src.getGroupingIdElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionResourceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.definition.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference$2(src.getReference()));
  }
  tgt.setFhirVersion($J.m(src.getFhirVersionList(), "stream").map((...a) => Enumerations40_N.convertFHIRVersion(...a)).collect($J.Collectors.toList()));
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasIsExample()) {
    tgt.setExample($J.context('40_N').getVersionConvertor_40_N().convertType(src.getIsExampleElement()));
  }
  let profileAsExample = (((src.hasProfile() && src.hasIsExample()) && src.getIsExample()) && !src.getIsExampleElement().hasId()) && !src.getIsExampleElement().hasExtension();
  if (profileAsExample) {
    tgt.setExample($J.context('40_N').getVersionConvertor_40_N().convertType($J.m(src.getProfileList(), "get", 0)));
  }
  for (let p of $J.iter($J.m(src.getProfileList(), "subList", profileAsExample ? 1 : 0, $J.m(src.getProfileList(), "size")))) {
    tgt.addExtension(VersionConvertorConstants.EXT_IG_DEFINITION_RESOURCE_PROFILE, Canonical40_N.convertCanonical$2(p));
  }
  if (src.hasGroupingId()) {
    tgt.setGroupingIdElement(Id40_N.convertId$2(src.getGroupingIdElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionResourceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.definition.resource'))) {
    return convertImplementationGuideDefinitionResourceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.definition.resource'))) {
    return convertImplementationGuideDefinitionResourceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideDefinitionResourceComponent for ' + $J.describeArgs(a));
}
function convertImplementationGuideDefinitionPageComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.definition.page');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_IG_DEFINITION_PAGE_NAME, VersionConvertorConstants.EXT_IG_PAGE_SOURCE);
  if (src.hasExtension(VersionConvertorConstants.EXT_IG_DEFINITION_PAGE_NAME)) {
    tgt.setNameElement(Url40_N.convertUrl$1($J.cast(src.getExtensionByUrl(VersionConvertorConstants.EXT_IG_DEFINITION_PAGE_NAME).getValue(), 'r4', 'UrlType')));
  }
  if (src.hasNameReference()) {
    CrossVersionElements40_N.r4ElementsToExtensions(src, "ImplementationGuide.definition.page", tgt.getExtension(), "name");
    tgt.setSource($J.prim('r6', 'url', src.getNameReference().getReference()));
    if (!tgt.hasName()) {
      tgt.setName(tgt.getSourceUrlType().asStringValue());
    }
  }
  if (src.hasNameUrlType()) {
    tgt.setSource(Url40_N.convertUrl$1(src.getNameUrlType()));
    if (!tgt.hasName()) {
      tgt.setName(tgt.getSourceUrlType().asStringValue());
    }
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_IG_PAGE_SOURCE)) {
    let v = src.getExtensionByUrl(VersionConvertorConstants.EXT_IG_PAGE_SOURCE).getValue();
    if ($J.isInstance(v, 'r4', 'MarkdownType')) {
      tgt.setSource(MarkDown40_N.convertMarkdown$1($J.cast(v, 'r4', 'MarkdownType')));
    } else if ($J.isInstance(v, 'r4', 'StringType')) {
      tgt.setSource(String40_N.convertString$1($J.cast(v, 'r4', 'StringType')));
    }
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasGeneration()) {
    tgt.setGenerationElement(convertGuidePageGeneration$1(src.getGenerationElement()));
  }
  for (let t of $J.iter(src.getPage())) {
    tgt.addPage(convertImplementationGuideDefinitionPageComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionPageComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.definition.page');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName() && (!(src.hasSourceUrlType() && $J.m(src.getName(), "equals", src.getSourceUrlType().getValue())))) {
    tgt.addExtension().setUrl(VersionConvertorConstants.EXT_IG_DEFINITION_PAGE_NAME).setValue(Url40_N.convertUrl$2(src.getNameElement()));
  }
  if (src.hasSourceUrlType()) {
    tgt.setName(Url40_N.convertUrl$2(src.getSourceUrlType()));
  } else if (src.hasSourceMarkdownType()) {
    tgt.addExtension(VersionConvertorConstants.EXT_IG_PAGE_SOURCE, MarkDown40_N.convertMarkdown$2(src.getSourceMarkdownType()));
  } else if (src.hasSourceStringType()) {
    tgt.addExtension(VersionConvertorConstants.EXT_IG_PAGE_SOURCE, String40_N.convertString$2(src.getSourceStringType()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasGeneration()) {
    tgt.setGenerationElement(convertGuidePageGeneration$2(src.getGenerationElement()));
  }
  for (let t of $J.iter(src.getPageList())) {
    tgt.addPage(convertImplementationGuideDefinitionPageComponent$2(t));
  }
  let pn = CrossVersionElements40_N.url("ImplementationGuide.definition.page", "4.0", "name");
  if (src.hasExtension(pn)) {
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(pn, "equals", e.getUrl()));
    CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ImplementationGuide.definition.page", "name");
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionPageComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.definition.page'))) {
    return convertImplementationGuideDefinitionPageComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.definition.page'))) {
    return convertImplementationGuideDefinitionPageComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideDefinitionPageComponent for ' + $J.describeArgs(a));
}
function convertGuidePageGeneration$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ImplementationGuide.GuidePageGeneration');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "html":
        tgt.setValue("html");
        break;
      case "markdown":
        tgt.setValue("markdown");
        break;
      case "xml":
        tgt.setValue("xml");
        break;
      case "generated":
        tgt.setValue("generated");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertGuidePageGeneration$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ImplementationGuide.GuidePageGeneration');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "html":
        tgt.setValue("html");
        break;
      case "markdown":
        tgt.setValue("markdown");
        break;
      case "xml":
        tgt.setValue("xml");
        break;
      case "generated":
        tgt.setValue("generated");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertGuidePageGeneration(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertGuidePageGeneration$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertGuidePageGeneration$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGuidePageGeneration for ' + $J.describeArgs(a));
}
function convertImplementationGuideDefinitionParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.definition.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.getCode().setCode(src.getCode());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getCodeElement(), tgt.getCode().getCodeElement());
    if ($J.Utilities.existsInList(tgt.getCode().getCode(), "apply", "path-resource", "path-pages", "path-tx-cache", "expansion-parameter", "rule-broken-links", "generate-xml", "generate-json", "generate-turtle", "html-template")) {
      tgt.getCode().setSystem(VersionConvertorConstants.EXT_IG_DEFINITION_PARAM_URL_BASE);
    } else {
      tgt.getCode().setSystem(VersionConvertorConstants.EXT_IG_DEFINITION_PARAM_URL_EXT);
    }
  }
  let codeUrl = CrossVersionElements40_N.url("ImplementationGuide.definition.parameter", "5.0", "code");
  if (src.hasExtension(codeUrl) && ($J.isInstance(src.getExtensionByUrl(codeUrl).getValue(), 'r4', 'Coding'))) {
    tgt.setCode(Coding40_N.convertCoding$1($J.cast(src.getExtensionByUrl(codeUrl).getValue(), 'r4', 'Coding')));
  }
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(codeUrl, "equals", e.getUrl()));
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.definition.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(src.getCode().getCode());
    if (src.getCode().hasCodeElement()) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getCode().getCodeElement(), tgt.getCodeElement());
    }
    let c = src.getCode();
    let system = $J.Utilities.existsInList(c.getCode(), "apply", "path-resource", "path-pages", "path-tx-cache", "expansion-parameter", "rule-broken-links", "generate-xml", "generate-json", "generate-turtle", "html-template") ? VersionConvertorConstants.EXT_IG_DEFINITION_PARAM_URL_BASE : VersionConvertorConstants.EXT_IG_DEFINITION_PARAM_URL_EXT;
    if (Coding40_N.hasMoreThanCode(c, system)) {
      tgt.addExtension(CrossVersionElements40_N.url("ImplementationGuide.definition.parameter", "5.0", "code"), Coding40_N.convertCoding$2(c));
    }
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.definition.parameter'))) {
    return convertImplementationGuideDefinitionParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.definition.parameter'))) {
    return convertImplementationGuideDefinitionParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideDefinitionParameterComponent for ' + $J.describeArgs(a));
}
function convertGuideParameterCode$1(src) {
  if (src == null) {
    return null;
  }
  switch (src) {
    case "apply":
      return "apply";
    case "path-resource":
      return "path-resource";
    case "path-pages":
      return "path-pages";
    case "path-tx-cache":
      return "path-tx-cache";
    case "expansion-parameter":
      return "expansion-parameter";
    case "rule-broken-links":
      return "rule-broken-links";
    case "generate-xml":
      return "generate-xml";
    case "generate-json":
      return "generate-json";
    case "generate-turtle":
      return "generate-turtle";
    case "html-template":
      return "html-template";
    default:
      return null;
  }
}

function convertGuideParameterCode$2(src) {
  if (src == null) {
    return null;
  }
  switch (src) {
    case "apply":
      return "apply";
    case "path-resource":
      return "path-resource";
    case "path-pages":
      return "path-pages";
    case "path-tx-cache":
      return "path-tx-cache";
    case "expansion-parameter":
      return "expansion-parameter";
    case "rule-broken-links":
      return "rule-broken-links";
    case "generate-xml":
      return "generate-xml";
    case "generate-json":
      return "generate-json";
    case "generate-turtle":
      return "generate-turtle";
    case "html-template":
      return "html-template";
    default:
      return null;
  }
}

function convertGuideParameterCode(...a) {
  if (a.length === 1 && (a[0] == null || typeof a[0] === 'string')) {
    return convertGuideParameterCode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || typeof a[0] === 'string')) {
    return convertGuideParameterCode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGuideParameterCode for ' + $J.describeArgs(a));
}
function convertImplementationGuideDefinitionTemplateComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.definition.template');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasSource()) {
    tgt.setSourceElement(String40_N.convertString$1(src.getSourceElement()));
  }
  if (src.hasScope()) {
    tgt.setScopeElement(String40_N.convertString$1(src.getScopeElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionTemplateComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.definition.template');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasSource()) {
    tgt.setSourceElement(String40_N.convertString$2(src.getSourceElement()));
  }
  if (src.hasScope()) {
    tgt.setScopeElement(String40_N.convertString$2(src.getScopeElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideDefinitionTemplateComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.definition.template'))) {
    return convertImplementationGuideDefinitionTemplateComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.definition.template'))) {
    return convertImplementationGuideDefinitionTemplateComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideDefinitionTemplateComponent for ' + $J.describeArgs(a));
}
function convertImplementationGuideManifestComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.manifest');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRendering()) {
    tgt.setRenderingElement(Url40_N.convertUrl$1(src.getRenderingElement()));
  }
  for (let t of $J.iter(src.getResource())) {
    tgt.addResource(convertManifestResourceComponent$1(t));
  }
  for (let t of $J.iter(src.getPage())) {
    tgt.addPage(convertManifestPageComponent$1(t));
  }
  for (let t of $J.iter(src.getImage())) {
    $J.m(tgt.getImageList(), "add", String40_N.convertString$1(t));
  }
  for (let t of $J.iter(src.getOther())) {
    $J.m(tgt.getOtherList(), "add", String40_N.convertString$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideManifestComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.manifest');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRendering()) {
    tgt.setRenderingElement(Url40_N.convertUrl$2(src.getRenderingElement()));
  }
  for (let t of $J.iter(src.getResourceList())) {
    tgt.addResource(convertManifestResourceComponent$2(t));
  }
  for (let t of $J.iter(src.getPageList())) {
    tgt.addPage(convertManifestPageComponent$2(t));
  }
  for (let t of $J.iter(src.getImageList())) {
    $J.m(tgt.getImage(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getOtherList())) {
    $J.m(tgt.getOther(), "add", String40_N.convertString$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertImplementationGuideManifestComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.manifest'))) {
    return convertImplementationGuideManifestComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.manifest'))) {
    return convertImplementationGuideManifestComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertImplementationGuideManifestComponent for ' + $J.describeArgs(a));
}
function convertManifestResourceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.manifest.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_IG_MANIFEST_RESOURCE_PROFILE);
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference$1(src.getReference()));
  }
  if (src.hasExampleBooleanType()) {
    tgt.setIsExampleElement(Boolean40_N.convertBoolean$1(src.getExampleBooleanType()));
  }
  if (src.hasExampleCanonicalType()) {
    tgt.setIsExample(true);
    $J.m(tgt.getProfileList(), "add", Canonical40_N.convertCanonical$1(src.getExampleCanonicalType()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_IG_MANIFEST_RESOURCE_PROFILE))) {
    $J.m(tgt.getProfileList(), "add", Canonical40_N.convertCanonical$1($J.cast(ext.getValue(), 'r4', 'CanonicalType')));
  }
  if (src.hasRelativePath()) {
    tgt.setRelativePathElement(Url40_N.convertUrl$1(src.getRelativePathElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertManifestResourceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.manifest.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference$2(src.getReference()));
  }
  if (src.hasIsExample()) {
    tgt.setExample(Boolean40_N.convertBoolean$2(src.getIsExampleElement()));
  }
  let profileAsExample = (((src.hasProfile() && src.hasIsExample()) && src.getIsExample()) && !src.getIsExampleElement().hasId()) && !src.getIsExampleElement().hasExtension();
  if (profileAsExample) {
    tgt.setExample(Canonical40_N.convertCanonical$2($J.m(src.getProfileList(), "get", 0)));
  }
  for (let p of $J.iter($J.m(src.getProfileList(), "subList", profileAsExample ? 1 : 0, $J.m(src.getProfileList(), "size")))) {
    tgt.addExtension(VersionConvertorConstants.EXT_IG_MANIFEST_RESOURCE_PROFILE, Canonical40_N.convertCanonical$2(p));
  }
  if (src.hasRelativePath()) {
    tgt.setRelativePathElement(Url40_N.convertUrl$2(src.getRelativePathElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertManifestResourceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.manifest.resource'))) {
    return convertManifestResourceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.manifest.resource'))) {
    return convertManifestResourceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertManifestResourceComponent for ' + $J.describeArgs(a));
}
function convertManifestPageComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ImplementationGuide.manifest.page');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  for (let t of $J.iter(src.getAnchor())) {
    $J.m(tgt.getAnchorList(), "add", String40_N.convertString$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertManifestPageComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ImplementationGuide.manifest.page');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  for (let t of $J.iter(src.getAnchorList())) {
    $J.m(tgt.getAnchor(), "add", String40_N.convertString$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertManifestPageComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ImplementationGuide.manifest.page'))) {
    return convertManifestPageComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ImplementationGuide.manifest.page'))) {
    return convertManifestPageComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertManifestPageComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertImplementationGuide,
  convertImplementationGuide$1,
  convertImplementationGuide$2,
  hasOmittedPageName,
  convertSPDXLicense,
  convertSPDXLicense$1,
  convertSPDXLicense$2,
  convertImplementationGuideDependsOnComponent,
  convertImplementationGuideDependsOnComponent$1,
  convertImplementationGuideDependsOnComponent$2,
  convertImplementationGuideGlobalComponent,
  convertImplementationGuideGlobalComponent$1,
  convertImplementationGuideGlobalComponent$2,
  convertImplementationGuideDefinitionComponent,
  convertImplementationGuideDefinitionComponent$1,
  convertImplementationGuideDefinitionComponent$2,
  convertImplementationGuideDefinitionGroupingComponent,
  convertImplementationGuideDefinitionGroupingComponent$1,
  convertImplementationGuideDefinitionGroupingComponent$2,
  convertImplementationGuideDefinitionResourceComponent,
  convertImplementationGuideDefinitionResourceComponent$1,
  convertImplementationGuideDefinitionResourceComponent$2,
  convertImplementationGuideDefinitionPageComponent,
  convertImplementationGuideDefinitionPageComponent$1,
  convertImplementationGuideDefinitionPageComponent$2,
  convertGuidePageGeneration,
  convertGuidePageGeneration$1,
  convertGuidePageGeneration$2,
  convertImplementationGuideDefinitionParameterComponent,
  convertImplementationGuideDefinitionParameterComponent$1,
  convertImplementationGuideDefinitionParameterComponent$2,
  convertGuideParameterCode,
  convertGuideParameterCode$1,
  convertGuideParameterCode$2,
  convertImplementationGuideDefinitionTemplateComponent,
  convertImplementationGuideDefinitionTemplateComponent$1,
  convertImplementationGuideDefinitionTemplateComponent$2,
  convertImplementationGuideManifestComponent,
  convertImplementationGuideManifestComponent$1,
  convertImplementationGuideManifestComponent$2,
  convertManifestResourceComponent,
  convertManifestResourceComponent$1,
  convertManifestResourceComponent$2,
  convertManifestPageComponent,
  convertManifestPageComponent$1,
  convertManifestPageComponent$2
});
