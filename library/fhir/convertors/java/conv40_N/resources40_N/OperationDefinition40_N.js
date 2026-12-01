//
// Generated from conv40_N/resources40_N/OperationDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const Integer40_N = require('../datatypes40_N/primitive40_N/Integer40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const R5_ELEMENTS = ["identifier", "copyright", "copyrightLabel"];
const R6_ELEMENTS = ["synchronicity"];
const PARAMETER_R5_ELEMENTS = ["scope", "allowedType"];

function convertOperationDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OperationDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("OperationDefinition", "5.0", R5_ELEMENTS, VersionConvertorConstants.EXT_VERSION_ALGORITHM, CrossVersionElements40_N.url("OperationDefinition", "6.0", "synchronicity")));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", R5_ELEMENTS);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", R6_ELEMENTS);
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
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$1(src.getStatusElement()));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR6Code(src.getKindElement(), convertOperationKind$1(src.getKindElement()), src.fhirType(), "kind"));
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
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1(src.getPurposeElement()));
  }
  if (src.hasAffectsState()) {
    tgt.setAffectsStateElement(Boolean40_N.convertBoolean$1(src.getAffectsStateElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(MarkDown40_N.convertMarkdown$1(src.getCommentElement()));
  }
  if (src.hasBase()) {
    tgt.setBaseElement(Canonical40_N.convertCanonical$1(src.getBaseElement()));
  }
  for (let t of $J.iter(src.getResource())) {
    $J.m(tgt.getResourceList(), "add", Code40_N.convertCodeToUri(t));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Boolean40_N.convertBoolean$1(src.getSystemElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Boolean40_N.convertBoolean$1(src.getTypeElement()));
  }
  if (src.hasInstance()) {
    tgt.setInstanceElement(Boolean40_N.convertBoolean$1(src.getInstanceElement()));
  }
  if (src.hasInputProfile()) {
    tgt.setInputProfileElement(Canonical40_N.convertCanonical$1(src.getInputProfileElement()));
  }
  if (src.hasOutputProfile()) {
    tgt.setOutputProfileElement(Canonical40_N.convertCanonical$1(src.getOutputProfileElement()));
  }
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(convertOperationDefinitionParameterComponent$1(t));
  }
  for (let t of $J.iter(src.getOverload())) {
    tgt.addOverload(convertOperationDefinitionOverloadComponent$1(t));
  }
  return tgt;
}

function convertOperationDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OperationDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", R5_ELEMENTS);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", R6_ELEMENTS);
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
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$2(src.getStatusElement()));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR4Code(src.getKindElement(), convertOperationKind$2(src.getKindElement()), src.fhirType(), "kind"));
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
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasAffectsState()) {
    tgt.setAffectsStateElement(Boolean40_N.convertBoolean$2(src.getAffectsStateElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(MarkDown40_N.convertMarkdown$2(src.getCommentElement()));
  }
  if (src.hasBase()) {
    tgt.setBaseElement(Canonical40_N.convertCanonical$2(src.getBaseElement()));
  }
  for (let t of $J.iter(src.getResourceList())) {
    $J.m(tgt.getResource(), "add", Code40_N.convertCodeFromUri(t));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Boolean40_N.convertBoolean$2(src.getSystemElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Boolean40_N.convertBoolean$2(src.getTypeElement()));
  }
  if (src.hasInstance()) {
    tgt.setInstanceElement(Boolean40_N.convertBoolean$2(src.getInstanceElement()));
  }
  if (src.hasInputProfile()) {
    tgt.setInputProfileElement(Canonical40_N.convertCanonical$2(src.getInputProfileElement()));
  }
  if (src.hasOutputProfile()) {
    tgt.setOutputProfileElement(Canonical40_N.convertCanonical$2(src.getOutputProfileElement()));
  }
  for (let t of $J.iter(src.getParameterList())) {
    tgt.addParameter(convertOperationDefinitionParameterComponent$2(t));
  }
  for (let t of $J.iter(src.getOverloadList())) {
    tgt.addOverload(convertOperationDefinitionOverloadComponent$2(t));
  }
  return tgt;
}

function convertOperationDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OperationDefinition'))) {
    return convertOperationDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OperationDefinition'))) {
    return convertOperationDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationDefinition for ' + $J.describeArgs(a));
}
function convertOperationKind$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.OperationDefinition.OperationKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "operation":
        tgt.setValue("operation");
        break;
      case "query":
        tgt.setValue("query");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertOperationKind$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.OperationDefinition.OperationKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "operation":
        tgt.setValue("operation");
        break;
      case "query":
        tgt.setValue("query");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertOperationKind(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertOperationKind$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertOperationKind$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationKind for ' + $J.describeArgs(a));
}
function convertOperationDefinitionParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OperationDefinition.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("OperationDefinition.parameter", "5.0", PARAMETER_R5_ELEMENTS));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", PARAMETER_R5_ELEMENTS);
  if (src.hasName()) {
    tgt.setNameElement(Code40_N.convertCode$1(src.getNameElement()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertOperationParameterUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasMin()) {
    tgt.setMinElement(Integer40_N.convertIntegerToUnsigned(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$1(src.getMaxElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertStringToMarkdown(src.getDocumentationElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Utilities40_N.convertParameterType$1(src.getTypeElement()));
  }
  for (let t of $J.iter(src.getTargetProfile())) {
    $J.m(tgt.getTargetProfileList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  if (src.hasSearchType()) {
    tgt.setSearchTypeElement(Enumerations40_N.convertSearchParamType$1(src.getSearchTypeElement()));
  }
  if (src.hasBinding()) {
    tgt.setBinding(convertOperationDefinitionParameterBindingComponent$1(src.getBinding()));
  }
  for (let t of $J.iter(src.getReferencedFrom())) {
    tgt.addReferencedFrom(convertOperationDefinitionParameterReferencedFromComponent$1(t));
  }
  for (let t of $J.iter(src.getPart())) {
    tgt.addPart(convertOperationDefinitionParameterComponent$1(t));
  }
  return tgt;
}

function convertOperationDefinitionParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OperationDefinition.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", PARAMETER_R5_ELEMENTS);
  if (src.hasName()) {
    tgt.setNameElement(Code40_N.convertCode$2(src.getNameElement()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertOperationParameterUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasMin()) {
    tgt.setMinElement(Integer40_N.convertInteger$3(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$2(src.getMaxElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$2(src.getDocumentationElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Utilities40_N.convertParameterType$2(src.getTypeElement()));
  }
  for (let t of $J.iter(src.getTargetProfileList())) {
    $J.m(tgt.getTargetProfile(), "add", Canonical40_N.convertCanonical$2(t));
  }
  if (src.hasSearchType()) {
    tgt.setSearchTypeElement(Enumerations40_N.convertSearchParamType$2(src.getSearchTypeElement()));
  }
  if (src.hasBinding()) {
    tgt.setBinding(convertOperationDefinitionParameterBindingComponent$2(src.getBinding()));
  }
  for (let t of $J.iter(src.getReferencedFromList())) {
    tgt.addReferencedFrom(convertOperationDefinitionParameterReferencedFromComponent$2(t));
  }
  for (let t of $J.iter(src.getPartList())) {
    tgt.addPart(convertOperationDefinitionParameterComponent$2(t));
  }
  return tgt;
}

function convertOperationDefinitionParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OperationDefinition.parameter'))) {
    return convertOperationDefinitionParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OperationDefinition.parameter'))) {
    return convertOperationDefinitionParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationDefinitionParameterComponent for ' + $J.describeArgs(a));
}
function convertOperationParameterUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.OperationParameterUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "in":
        tgt.setValue("in");
        break;
      case "out":
        tgt.setValue("out");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertOperationParameterUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.OperationDefinition.OperationParameterUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "in":
        tgt.setValue("in");
        break;
      case "out":
        tgt.setValue("out");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertOperationParameterUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertOperationParameterUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertOperationParameterUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationParameterUse for ' + $J.describeArgs(a));
}
function convertOperationDefinitionParameterBindingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OperationDefinition.parameter.binding');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasStrength()) {
    tgt.setStrengthElement(Enumerations40_N.convertBindingStrength$1(src.getStrengthElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$1(src.getValueSetElement()));
  }
  return tgt;
}

function convertOperationDefinitionParameterBindingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OperationDefinition.parameter.binding');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasStrength()) {
    tgt.setStrengthElement(Enumerations40_N.convertBindingStrength$2(src.getStrengthElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$2(src.getValueSetElement()));
  }
  return tgt;
}

function convertOperationDefinitionParameterBindingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OperationDefinition.parameter.binding'))) {
    return convertOperationDefinitionParameterBindingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OperationDefinition.parameter.binding'))) {
    return convertOperationDefinitionParameterBindingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationDefinitionParameterBindingComponent for ' + $J.describeArgs(a));
}
function convertOperationDefinitionParameterReferencedFromComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OperationDefinition.parameter.referencedFrom');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSource()) {
    tgt.setSourceElement(String40_N.convertString$1(src.getSourceElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(String40_N.convertString$1(src.getSourceIdElement()));
  }
  return tgt;
}

function convertOperationDefinitionParameterReferencedFromComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OperationDefinition.parameter.referencedFrom');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSource()) {
    tgt.setSourceElement(String40_N.convertString$2(src.getSourceElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(String40_N.convertString$2(src.getSourceIdElement()));
  }
  return tgt;
}

function convertOperationDefinitionParameterReferencedFromComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OperationDefinition.parameter.referencedFrom'))) {
    return convertOperationDefinitionParameterReferencedFromComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OperationDefinition.parameter.referencedFrom'))) {
    return convertOperationDefinitionParameterReferencedFromComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationDefinitionParameterReferencedFromComponent for ' + $J.describeArgs(a));
}
function convertOperationDefinitionOverloadComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OperationDefinition.overload');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getParameterName())) {
    $J.m(tgt.getParameterNameList(), "add", String40_N.convertString$1(t));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$1(src.getCommentElement()));
  }
  return tgt;
}

function convertOperationDefinitionOverloadComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OperationDefinition.overload');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getParameterNameList())) {
    $J.m(tgt.getParameterName(), "add", String40_N.convertString$2(t));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  return tgt;
}

function convertOperationDefinitionOverloadComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OperationDefinition.overload'))) {
    return convertOperationDefinitionOverloadComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OperationDefinition.overload'))) {
    return convertOperationDefinitionOverloadComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationDefinitionOverloadComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  R5_ELEMENTS,
  R6_ELEMENTS,
  PARAMETER_R5_ELEMENTS,
  convertOperationDefinition,
  convertOperationDefinition$1,
  convertOperationDefinition$2,
  convertOperationKind,
  convertOperationKind$1,
  convertOperationKind$2,
  convertOperationDefinitionParameterComponent,
  convertOperationDefinitionParameterComponent$1,
  convertOperationDefinitionParameterComponent$2,
  convertOperationParameterUse,
  convertOperationParameterUse$1,
  convertOperationParameterUse$2,
  convertOperationDefinitionParameterBindingComponent,
  convertOperationDefinitionParameterBindingComponent$1,
  convertOperationDefinitionParameterBindingComponent$2,
  convertOperationDefinitionParameterReferencedFromComponent,
  convertOperationDefinitionParameterReferencedFromComponent$1,
  convertOperationDefinitionParameterReferencedFromComponent$2,
  convertOperationDefinitionOverloadComponent,
  convertOperationDefinitionOverloadComponent$1,
  convertOperationDefinitionOverloadComponent$2
});
