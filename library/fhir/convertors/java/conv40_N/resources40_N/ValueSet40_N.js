//
// Generated from conv40_N/resources40_N/ValueSet40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Integer40_N = require('../datatypes40_N/primitive40_N/Integer40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertValueSet$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ValueSet", "5.0", CrossVersionElements40_N.R5_METADATA, VersionConvertorConstants.EXT_VERSION_ALGORITHM));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", CrossVersionElements40_N.R5_METADATA);
  if (tgt.hasImplicitRules() && $J.m(VersionConvertorConstants.IMPLICIT_RULES_OMITTED_MANDATORY_CODE, "equals", tgt.getImplicitRules())) {
    tgt.setImplicitRulesElement(null);
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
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
  if (src.hasImmutable()) {
    tgt.setImmutableElement(Boolean40_N.convertBoolean$1(src.getImmutableElement()));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1(src.getCopyrightElement()));
  }
  if (src.hasCompose()) {
    tgt.setCompose(convertValueSetComposeComponent$1(src.getCompose()));
  }
  if (src.hasExpansion()) {
    tgt.setExpansion(convertValueSetExpansionComponent$1(src.getExpansion()));
  }
  return tgt;
}

function convertValueSet$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", CrossVersionElements40_N.R5_METADATA);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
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
  if (src.hasImmutable()) {
    tgt.setImmutableElement(Boolean40_N.convertBoolean$2(src.getImmutableElement()));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasCompose()) {
    tgt.setCompose(convertValueSetComposeComponent$2(src.getCompose()));
    if (hasOmittedFilterOp$1(tgt.getCompose())) {
      tgt.setImplicitRules(VersionConvertorConstants.IMPLICIT_RULES_OMITTED_MANDATORY_CODE);
    }
  }
  if (src.hasExpansion()) {
    tgt.setExpansion(convertValueSetExpansionComponent$2(src.getExpansion()));
  }
  return tgt;
}

function convertValueSet(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet'))) {
    return convertValueSet$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet'))) {
    return convertValueSet$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertValueSet for ' + $J.describeArgs(a));
}
function hasOmittedFilterOp$1(compose) {
  for (let gc of $J.iter(compose.getInclude())) {
    if (hasOmittedFilterOp$2(gc)) {
      return true;
    }
  }
  for (let gc of $J.iter(compose.getExclude())) {
    if (hasOmittedFilterOp$2(gc)) {
      return true;
    }
  }
  return false;
}

function hasOmittedFilterOp$2(inc) {
  for (let f of $J.iter(inc.getFilter())) {
    if (f.getOpElement().hasExtension(VersionConvertorConstants.EXT_VALUESET_FILTER_OP) || f.getOpElement().hasExtension(VersionConvertorConstants.EXT_VALUESET_FILTER_OP_R6)) {
      return true;
    }
  }
  return false;
}

function hasOmittedFilterOp(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.compose'))) {
    return hasOmittedFilterOp$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.compose.include'))) {
    return hasOmittedFilterOp$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of hasOmittedFilterOp for ' + $J.describeArgs(a));
}
function convertValueSetComposeComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.compose');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_VS_COMPOSE_PROPERTY);
  if (src.hasLockedDate()) {
    tgt.setLockedDateElement(Date40_N.convertDate$1(src.getLockedDateElement()));
  }
  if (src.hasInactive()) {
    tgt.setInactiveElement(Boolean40_N.convertBoolean$1(src.getInactiveElement()));
  }
  for (let t of $J.iter(src.getInclude())) {
    tgt.addInclude(convertConceptSetComponent$1(t));
  }
  for (let t of $J.iter(src.getExclude())) {
    tgt.addExclude(convertConceptSetComponent$1(t));
  }
  for (let ex of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_VS_COMPOSE_PROPERTY))) {
    if (ex.hasValue() && ($J.isInstance(ex.getValue(), 'r4', 'StringType'))) {
      $J.m(tgt.getPropertyList(), "add", String40_N.convertString$1($J.cast(ex.getValue(), 'r4', 'StringType')));
    }
  }
  return tgt;
}

function convertValueSetComposeComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.compose');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLockedDate()) {
    tgt.setLockedDateElement(Date40_N.convertDate$2(src.getLockedDateElement()));
  }
  if (src.hasInactive()) {
    tgt.setInactiveElement(Boolean40_N.convertBoolean$2(src.getInactiveElement()));
  }
  for (let t of $J.iter(src.getIncludeList())) {
    tgt.addInclude(convertConceptSetComponent$2(t));
  }
  for (let t of $J.iter(src.getExcludeList())) {
    tgt.addExclude(convertConceptSetComponent$2(t));
  }
  for (let t of $J.iter(src.getPropertyList())) {
    tgt.addExtension(VersionConvertorConstants.EXT_VS_COMPOSE_PROPERTY, String40_N.convertString$2(t));
  }
  return tgt;
}

function convertValueSetComposeComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.compose'))) {
    return convertValueSetComposeComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.compose'))) {
    return convertValueSetComposeComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertValueSetComposeComponent for ' + $J.describeArgs(a));
}
function convertConceptSetComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.compose.include');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_VS_INCLUDE_COPYRIGHT);
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$1(src.getSystemElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  for (let t of $J.iter(src.getConcept())) {
    tgt.addConcept(convertConceptReferenceComponent$1(t));
  }
  for (let t of $J.iter(src.getFilter())) {
    tgt.addFilter(convertConceptSetFilterComponent$1(t));
  }
  for (let t of $J.iter(src.getValueSet())) {
    $J.m(tgt.getValueSetList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_VS_INCLUDE_COPYRIGHT)) {
    let v = src.getExtensionByUrl(VersionConvertorConstants.EXT_VS_INCLUDE_COPYRIGHT).getValue();
    if ($J.isInstance(v, 'r4', 'StringType')) {
      tgt.setCopyrightElement(String40_N.convertStringToMarkdown($J.cast(v, 'r4', 'StringType')));
    } else {
      tgt.setCopyright(src.getExtensionString(VersionConvertorConstants.EXT_VS_INCLUDE_COPYRIGHT));
    }
  }
  return tgt;
}

function convertConceptSetComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.compose.include');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$2(src.getSystemElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  for (let t of $J.iter(src.getConceptList())) {
    tgt.addConcept(convertConceptReferenceComponent$2(t));
  }
  for (let t of $J.iter(src.getFilterList())) {
    tgt.addFilter(convertConceptSetFilterComponent$2(t));
  }
  for (let t of $J.iter(src.getValueSetList())) {
    $J.m(tgt.getValueSet(), "add", Canonical40_N.convertCanonical$2(t));
  }
  if (src.hasCopyright()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VS_INCLUDE_COPYRIGHT, String40_N.convertMarkdownToString(src.getCopyrightElement()));
  }
  return tgt;
}

function convertConceptSetComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.compose.include'))) {
    return convertConceptSetComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.compose.include'))) {
    return convertConceptSetComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptSetComponent for ' + $J.describeArgs(a));
}
function convertConceptReferenceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.compose.include.concept');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  for (let t of $J.iter(src.getDesignation())) {
    tgt.addDesignation(convertConceptReferenceDesignationComponent$1(t));
  }
  return tgt;
}

function convertConceptReferenceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.compose.include.concept');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  for (let t of $J.iter(src.getDesignationList())) {
    tgt.addDesignation(convertConceptReferenceDesignationComponent$2(t));
  }
  return tgt;
}

function convertConceptReferenceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.compose.include.concept'))) {
    return convertConceptReferenceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.compose.include.concept'))) {
    return convertConceptReferenceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptReferenceComponent for ' + $J.describeArgs(a));
}
function convertConceptReferenceDesignationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.compose.include.concept.designation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_VS_DESIGNATION_ADDITIONAL_USE);
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$1(src.getLanguageElement()));
  }
  if (src.hasUse()) {
    tgt.setUse(Coding40_N.convertCoding$1(src.getUse()));
  }
  for (let ex of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_VS_DESIGNATION_ADDITIONAL_USE))) {
    if (ex.hasValue() && ($J.isInstance(ex.getValue(), 'r4', 'Coding'))) {
      tgt.addAdditionalUse(Coding40_N.convertCoding$1($J.cast(ex.getValue(), 'r4', 'Coding')));
    }
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  return tgt;
}

function convertConceptReferenceDesignationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.compose.include.concept.designation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$2(src.getLanguageElement()));
  }
  if (src.hasUse()) {
    tgt.setUse(Coding40_N.convertCoding$2(src.getUse()));
  }
  for (let t of $J.iter(src.getAdditionalUseList())) {
    tgt.addExtension(VersionConvertorConstants.EXT_VS_DESIGNATION_ADDITIONAL_USE, Coding40_N.convertCoding$2(t));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  return tgt;
}

function convertConceptReferenceDesignationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.compose.include.concept.designation'))) {
    return convertConceptReferenceDesignationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.compose.include.concept.designation'))) {
    return convertConceptReferenceDesignationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptReferenceDesignationComponent for ' + $J.describeArgs(a));
}
function convertConceptSetFilterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.compose.include.filter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_VALUESET_FILTER_FILTER);
  if (src.hasProperty()) {
    tgt.setPropertyElement(Code40_N.convertCode$1(src.getPropertyElement()));
  }
  if (src.hasOp()) {
    tgt.setOpElement(CrossVersionElements40_N.toR6Code(src.getOpElement(), convertFilterOperator$1(src.getOpElement()), src.fhirType(), "op"));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  for (let ex of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_VALUESET_FILTER_FILTER))) {
    tgt.addFilter(convertNestedFilter(ex));
  }
  return tgt;
}

function convertConceptSetFilterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.compose.include.filter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasProperty()) {
    tgt.setPropertyElement(Code40_N.convertCode$2(src.getPropertyElement()));
  }
  if (src.hasOp()) {
    tgt.setOpElement(CrossVersionElements40_N.toR4Code(src.getOpElement(), convertFilterOperator$2(src.getOpElement()), src.fhirType(), "op"));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  for (let t of $J.iter(src.getFilterList())) {
    tgt.addExtension(convertNestedFilterToExtension(t, VersionConvertorConstants.EXT_VALUESET_FILTER_FILTER));
  }
  return tgt;
}

function convertConceptSetFilterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.compose.include.filter'))) {
    return convertConceptSetFilterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.compose.include.filter'))) {
    return convertConceptSetFilterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptSetFilterComponent for ' + $J.describeArgs(a));
}
function convertNestedFilter(src) {
  let tgt = $J.create('r6', 'ValueSet.compose.include.filter');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "property", "op", "value", "filter");
  if (src.hasExtension("property")) {
    tgt.setProperty(src.getExtensionString("property"));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl("property").getValue(), tgt.getPropertyElement());
  }
  if (src.hasExtension("op")) {
    tgt.setOp($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.FilterOperator', src.getExtensionString("op")));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl("op").getValue(), tgt.getOpElement());
  }
  if (src.hasExtension("value")) {
    tgt.setValue(src.getExtensionString("value"));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl("value").getValue(), tgt.getValueElement());
  }
  for (let ex of $J.iter(src.getExtensionsByUrl("filter"))) {
    tgt.addFilter(convertNestedFilter(ex));
  }
  return tgt;
}

function convertNestedFilterToExtension(src, url) {
  let ext = $J.construct('r4', 'Extension', null, url);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, ext);
  if (src.hasProperty()) {
    ext.addExtension("property", Code40_N.convertCode$2(src.getPropertyElement()));
  }
  if (src.hasOp()) {
    let op = $J.prim('r4', 'code', $J.m(src.getOp(), "toCode"));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getOpElement(), op);
    ext.addExtension("op", op);
  }
  if (src.hasValue()) {
    ext.addExtension("value", String40_N.convertString$2(src.getValueElement()));
  }
  for (let t of $J.iter(src.getFilterList())) {
    ext.addExtension(convertNestedFilterToExtension(t, "filter"));
  }
  return ext;
}

function convertFilterOperator$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.FilterOperator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_VALUESET_FILTER_OP, VersionConvertorConstants.EXT_VALUESET_FILTER_OP_R6);
  if (src.hasExtension(VersionConvertorConstants.EXT_VALUESET_FILTER_OP)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.FilterOperator', src.getExtensionString(VersionConvertorConstants.EXT_VALUESET_FILTER_OP)));
  } else if (src.hasExtension(VersionConvertorConstants.EXT_VALUESET_FILTER_OP_R6)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.FilterOperator', src.getExtensionString(VersionConvertorConstants.EXT_VALUESET_FILTER_OP_R6)));
  } else if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "=":
        tgt.setValue("=");
        break;
      case "is-a":
        tgt.setValue("is-a");
        break;
      case "descendent-of":
        tgt.setValue("descendent-of");
        break;
      case "is-not-a":
        tgt.setValue("is-not-a");
        break;
      case "regex":
        tgt.setValue("regex");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "not-in":
        tgt.setValue("not-in");
        break;
      case "generalizes":
        tgt.setValue("generalizes");
        break;
      case "exists":
        tgt.setValue("exists");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFilterOperator$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ValueSet.FilterOperator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "=":
        tgt.setValue("=");
        break;
      case "is-a":
        tgt.setValue("is-a");
        break;
      case "descendent-of":
        tgt.setValue("descendent-of");
        break;
      case "is-not-a":
        tgt.setValue("is-not-a");
        break;
      case "regex":
        tgt.setValue("regex");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "not-in":
        tgt.setValue("not-in");
        break;
      case "generalizes":
        tgt.setValue("generalizes");
        break;
      case "child-of":
        tgt.addExtension(VersionConvertorConstants.EXT_VALUESET_FILTER_OP, $J.prim('r4', 'code', "child-of"));
        break;
      case "descendent-leaf":
        tgt.addExtension(VersionConvertorConstants.EXT_VALUESET_FILTER_OP, $J.prim('r4', 'code', "descendent-leaf"));
        break;
      case "property-value-of":
        tgt.addExtension(VersionConvertorConstants.EXT_VALUESET_FILTER_OP_R6, $J.prim('r4', 'code', "property-value-of"));
        break;
      case "exists":
        tgt.setValue("exists");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFilterOperator(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertFilterOperator$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertFilterOperator$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFilterOperator for ' + $J.describeArgs(a));
}
function convertValueSetExpansionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.expansion');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ValueSet.expansion", "5.0", ["next"], VersionConvertorConstants.EXT_VS_EXP_PROP));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "next");
  if (src.hasIdentifier()) {
    tgt.setIdentifierElement(Uri40_N.convertUri$1(src.getIdentifierElement()));
  }
  if (src.hasTimestamp()) {
    tgt.setTimestampElement(DateTime40_N.convertDateTime$1(src.getTimestampElement()));
  }
  if (src.hasTotal()) {
    tgt.setTotalElement(Integer40_N.convertInteger$1(src.getTotalElement()));
  }
  if (src.hasOffset()) {
    tgt.setOffsetElement(Integer40_N.convertInteger$1(src.getOffsetElement()));
  }
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(convertValueSetExpansionParameterComponent$1(t));
  }
  for (let t of $J.iter(src.getExtension())) {
    if ($J.m(VersionConvertorConstants.EXT_VS_EXP_PROP, "equals", t.getUrl())) {
      let tt = tgt.addProperty();
      $J.context('40_N').getVersionConvertor_40_N().copyElement(t, tt, "code", "uri");
      if (t.hasExtension("code") && t.getExtensionByUrl("code").hasValue()) {
        tt.setCode(t.getExtensionString("code"));
        $J.context('40_N').getVersionConvertor_40_N().copyElement(t.getExtensionByUrl("code").getValue(), tt.getCodeElement());
      }
      if (t.hasExtension("uri") && t.getExtensionByUrl("uri").hasValue()) {
        tt.setUri(t.getExtensionString("uri"));
        $J.context('40_N').getVersionConvertor_40_N().copyElement(t.getExtensionByUrl("uri").getValue(), tt.getUriElement());
      }
    }
  }
  for (let t of $J.iter(src.getContains())) {
    tgt.addContains(convertValueSetExpansionContainsComponent$1(t));
  }
  return tgt;
}

function convertValueSetExpansionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.expansion');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "next");
  if (src.hasIdentifier()) {
    tgt.setIdentifierElement(Uri40_N.convertUri$2(src.getIdentifierElement()));
  }
  if (src.hasTimestamp()) {
    tgt.setTimestampElement(DateTime40_N.convertDateTime$2(src.getTimestampElement()));
  }
  if (src.hasTotal()) {
    tgt.setTotalElement(Integer40_N.convertInteger$2(src.getTotalElement()));
  }
  if (src.hasOffset()) {
    tgt.setOffsetElement(Integer40_N.convertInteger$2(src.getOffsetElement()));
  }
  for (let t of $J.iter(src.getParameterList())) {
    tgt.addParameter(convertValueSetExpansionParameterComponent$2(t));
  }
  for (let t of $J.iter(src.getPropertyList())) {
    let ext = tgt.addExtension().setUrl(VersionConvertorConstants.EXT_VS_EXP_PROP);
    $J.context('40_N').getVersionConvertor_40_N().copyElement(t, ext);
    if (t.hasCode()) {
      ext.addExtension().setUrl("code").setValue($J.context('40_N').getVersionConvertor_40_N().convertType(t.getCodeElement()));
    }
    if (t.hasUri()) {
      ext.addExtension().setUrl("uri").setValue($J.context('40_N').getVersionConvertor_40_N().convertType(t.getUriElement()));
    }
  }
  for (let t of $J.iter(src.getContainsList())) {
    tgt.addContains(convertValueSetExpansionContainsComponent$2(t));
  }
  return tgt;
}

function convertValueSetExpansionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.expansion'))) {
    return convertValueSetExpansionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.expansion'))) {
    return convertValueSetExpansionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertValueSetExpansionComponent for ' + $J.describeArgs(a));
}
function convertValueSetExpansionParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.expansion.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertValueSetExpansionParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.expansion.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertValueSetExpansionParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.expansion.parameter'))) {
    return convertValueSetExpansionParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.expansion.parameter'))) {
    return convertValueSetExpansionParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertValueSetExpansionParameterComponent for ' + $J.describeArgs(a));
}
function convertValueSetExpansionContainsComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ValueSet.expansion.contains');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_EXP_VS_CONT_PROP);
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$1(src.getSystemElement()));
  }
  if (src.hasAbstract()) {
    tgt.setAbstractElement(Boolean40_N.convertBoolean$1(src.getAbstractElement()));
  }
  if (src.hasInactive()) {
    tgt.setInactiveElement(Boolean40_N.convertBoolean$1(src.getInactiveElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  for (let t of $J.iter(src.getDesignation())) {
    tgt.addDesignation(convertConceptReferenceDesignationComponent$1(t));
  }
  for (let t of $J.iter(src.getExtension())) {
    if ($J.m(VersionConvertorConstants.EXT_EXP_VS_CONT_PROP, "equals", t.getUrl())) {
      let prop = tgt.addProperty();
      $J.context('40_N').getVersionConvertor_40_N().copyElement(t, prop, "code", "value[x]", "value", "subProperty");
      prop.setCode(t.getExtensionString("code"));
      if (t.hasExtension("code")) {
        $J.context('40_N').getVersionConvertor_40_N().copyElement(t.getExtensionByUrl("code").getValue(), prop.getCodeElement());
      }
      if (t.hasExtension("value")) {
        prop.setValue($J.context('40_N').getVersionConvertor_40_N().convertType(t.getExtensionByUrl("value").getValue()));
      } else if (t.hasExtension("value[x]")) {
        prop.setValue($J.context('40_N').getVersionConvertor_40_N().convertType(t.getExtensionByUrl("value[x]").getValue()));
      }
      for (let spx of $J.iter(t.getExtensionsByUrl("subProperty"))) {
        let sp = prop.addSubProperty();
        $J.context('40_N').getVersionConvertor_40_N().copyElement(spx, sp, "code", "value");
        sp.setCode(spx.getExtensionString("code"));
        if (spx.hasExtension("code")) {
          $J.context('40_N').getVersionConvertor_40_N().copyElement(spx.getExtensionByUrl("code").getValue(), sp.getCodeElement());
        }
        if (spx.hasExtension("value")) {
          sp.setValue($J.context('40_N').getVersionConvertor_40_N().convertType(spx.getExtensionByUrl("value").getValue()));
        }
      }
    }
  }
  for (let t of $J.iter(src.getContains())) {
    tgt.addContains(convertValueSetExpansionContainsComponent$1(t));
  }
  return tgt;
}

function convertValueSetExpansionContainsComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ValueSet.expansion.contains');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$2(src.getSystemElement()));
  }
  if (src.hasAbstract()) {
    tgt.setAbstractElement(Boolean40_N.convertBoolean$2(src.getAbstractElement()));
  }
  if (src.hasInactive()) {
    tgt.setInactiveElement(Boolean40_N.convertBoolean$2(src.getInactiveElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  for (let t of $J.iter(src.getDesignationList())) {
    tgt.addDesignation(convertConceptReferenceDesignationComponent$2(t));
  }
  for (let t of $J.iter(src.getPropertyList())) {
    let ext = tgt.addExtension().setUrl(VersionConvertorConstants.EXT_EXP_VS_CONT_PROP);
    $J.context('40_N').getVersionConvertor_40_N().copyElement(t, ext, "code", "value");
    ext.addExtension().setUrl("code").setValue($J.context('40_N').getVersionConvertor_40_N().convertType(t.getCodeElement()));
    ext.addExtension().setUrl("value").setValue($J.context('40_N').getVersionConvertor_40_N().convertType(t.getValue()));
    for (let sp of $J.iter(t.getSubPropertyList())) {
      let spx = ext.addExtension().setUrl("subProperty");
      $J.context('40_N').getVersionConvertor_40_N().copyElement(sp, spx);
      spx.addExtension().setUrl("code").setValue($J.context('40_N').getVersionConvertor_40_N().convertType(sp.getCodeElement()));
      spx.addExtension().setUrl("value").setValue($J.context('40_N').getVersionConvertor_40_N().convertType(sp.getValue()));
    }
  }
  for (let t of $J.iter(src.getContainsList())) {
    tgt.addContains(convertValueSetExpansionContainsComponent$2(t));
  }
  return tgt;
}

function convertValueSetExpansionContainsComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ValueSet.expansion.contains'))) {
    return convertValueSetExpansionContainsComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ValueSet.expansion.contains'))) {
    return convertValueSetExpansionContainsComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertValueSetExpansionContainsComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertValueSet,
  convertValueSet$1,
  convertValueSet$2,
  hasOmittedFilterOp,
  hasOmittedFilterOp$1,
  hasOmittedFilterOp$2,
  convertValueSetComposeComponent,
  convertValueSetComposeComponent$1,
  convertValueSetComposeComponent$2,
  convertConceptSetComponent,
  convertConceptSetComponent$1,
  convertConceptSetComponent$2,
  convertConceptReferenceComponent,
  convertConceptReferenceComponent$1,
  convertConceptReferenceComponent$2,
  convertConceptReferenceDesignationComponent,
  convertConceptReferenceDesignationComponent$1,
  convertConceptReferenceDesignationComponent$2,
  convertConceptSetFilterComponent,
  convertConceptSetFilterComponent$1,
  convertConceptSetFilterComponent$2,
  convertNestedFilter,
  convertNestedFilterToExtension,
  convertFilterOperator,
  convertFilterOperator$1,
  convertFilterOperator$2,
  convertValueSetExpansionComponent,
  convertValueSetExpansionComponent$1,
  convertValueSetExpansionComponent$2,
  convertValueSetExpansionParameterComponent,
  convertValueSetExpansionParameterComponent$1,
  convertValueSetExpansionParameterComponent$2,
  convertValueSetExpansionContainsComponent,
  convertValueSetExpansionContainsComponent$1,
  convertValueSetExpansionContainsComponent$2
});
