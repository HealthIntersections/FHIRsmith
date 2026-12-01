//
// Generated from conv40_N/resources40_N/MessageDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const UnsignedInt40_N = require('../datatypes40_N/primitive40_N/UnsignedInt40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertMessageDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MessageDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MessageDefinition", "5.0", ["copyrightLabel"], CrossVersionElements40_N.urls("MessageDefinition", "6.0", [], VersionConvertorConstants.EXT_VERSION_ALGORITHM)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "copyrightLabel");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "MessageDefinition", tgt.getExtension(), "graph");
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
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
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  for (let t of $J.iter(src.getReplaces())) {
    $J.m(tgt.getReplacesList(), "add", Canonical40_N.convertCanonical$1(t));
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
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1(src.getCopyrightElement()));
  }
  if (src.hasBase()) {
    tgt.setBaseElement(Canonical40_N.convertCanonical$1(src.getBaseElement()));
  }
  for (let t of $J.iter(src.getParent())) {
    $J.m(tgt.getParentList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "event", tgt, tgt.getExtension());
  if (src.hasCategory()) {
    tgt.setCategoryElement(CrossVersionElements40_N.toR6Code(src.getCategoryElement(), convertMessageSignificanceCategory$1(src.getCategoryElement()), src.fhirType(), "category"));
  }
  for (let t of $J.iter(src.getFocus())) {
    tgt.addFocus(convertMessageDefinitionFocusComponent$1(t));
  }
  if (src.hasResponseRequired()) {
    tgt.setResponseRequiredElement(CrossVersionElements40_N.toR6Code(src.getResponseRequiredElement(), convertMessageheaderResponseRequest$1(src.getResponseRequiredElement()), src.fhirType(), "responseRequired"));
  }
  for (let t of $J.iter(src.getAllowedResponse())) {
    tgt.addAllowedResponse(convertMessageDefinitionAllowedResponseComponent$1(t));
  }
  return tgt;
}

function convertMessageDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MessageDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.url("MessageDefinition", "4.0", "graph"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "MessageDefinition", "graph");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "copyrightLabel");
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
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
  for (let t of $J.iter(src.getReplacesList())) {
    $J.m(tgt.getReplaces(), "add", Canonical40_N.convertCanonical$2(t));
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
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasBase()) {
    tgt.setBaseElement(Canonical40_N.convertCanonical$2(src.getBaseElement()));
  }
  for (let t of $J.iter(src.getParentList())) {
    $J.m(tgt.getParent(), "add", Canonical40_N.convertCanonical$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "event", tgt, tgt.getExtension());
  if (src.hasCategory()) {
    tgt.setCategoryElement(CrossVersionElements40_N.toR4Code(src.getCategoryElement(), convertMessageSignificanceCategory$2(src.getCategoryElement()), src.fhirType(), "category"));
  }
  for (let t of $J.iter(src.getFocusList())) {
    tgt.addFocus(convertMessageDefinitionFocusComponent$2(t));
  }
  if (src.hasResponseRequired()) {
    tgt.setResponseRequiredElement(CrossVersionElements40_N.toR4Code(src.getResponseRequiredElement(), convertMessageheaderResponseRequest$2(src.getResponseRequiredElement()), src.fhirType(), "responseRequired"));
  }
  for (let t of $J.iter(src.getAllowedResponseList())) {
    tgt.addAllowedResponse(convertMessageDefinitionAllowedResponseComponent$2(t));
  }
  return tgt;
}

function convertMessageDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MessageDefinition'))) {
    return convertMessageDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MessageDefinition'))) {
    return convertMessageDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageDefinition for ' + $J.describeArgs(a));
}
function convertMessageSignificanceCategory$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MessageDefinition.MessageSignificanceCategory');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "consequence":
        tgt.setValue("consequence");
        break;
      case "currency":
        tgt.setValue("currency");
        break;
      case "notification":
        tgt.setValue("notification");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMessageSignificanceCategory$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MessageDefinition.MessageSignificanceCategory');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "consequence":
        tgt.setValue("consequence");
        break;
      case "currency":
        tgt.setValue("currency");
        break;
      case "notification":
        tgt.setValue("notification");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMessageSignificanceCategory(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMessageSignificanceCategory$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMessageSignificanceCategory$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageSignificanceCategory for ' + $J.describeArgs(a));
}
function convertMessageheaderResponseRequest$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MessageDefinition.MessageheaderResponseRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "always":
        tgt.setValue("always");
        break;
      case "on-error":
        tgt.setValue("on-error");
        break;
      case "never":
        tgt.setValue("never");
        break;
      case "on-success":
        tgt.setValue("on-success");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMessageheaderResponseRequest$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MessageDefinition.MessageheaderResponseRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "always":
        tgt.setValue("always");
        break;
      case "on-error":
        tgt.setValue("on-error");
        break;
      case "never":
        tgt.setValue("never");
        break;
      case "on-success":
        tgt.setValue("on-success");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMessageheaderResponseRequest(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMessageheaderResponseRequest$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMessageheaderResponseRequest$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageheaderResponseRequest for ' + $J.describeArgs(a));
}
function convertMessageDefinitionFocusComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MessageDefinition.focus');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Uri40_N.convertUriFromCode(src.getCodeElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$1(src.getProfileElement()));
  }
  if (src.hasMin()) {
    tgt.setMinElement(UnsignedInt40_N.convertUnsignedInt$1(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$1(src.getMaxElement()));
  }
  return tgt;
}

function convertMessageDefinitionFocusComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MessageDefinition.focus');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Uri40_N.convertUriToCode(src.getCodeElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$2(src.getProfileElement()));
  }
  if (src.hasMin()) {
    tgt.setMinElement(UnsignedInt40_N.convertUnsignedInt$2(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$2(src.getMaxElement()));
  }
  return tgt;
}

function convertMessageDefinitionFocusComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MessageDefinition.focus'))) {
    return convertMessageDefinitionFocusComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MessageDefinition.focus'))) {
    return convertMessageDefinitionFocusComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageDefinitionFocusComponent for ' + $J.describeArgs(a));
}
function convertMessageDefinitionAllowedResponseComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MessageDefinition.allowedResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMessage()) {
    tgt.setMessageElement(Canonical40_N.convertCanonical$1(src.getMessageElement()));
  }
  if (src.hasSituation()) {
    tgt.setSituationElement(MarkDown40_N.convertMarkdown$1(src.getSituationElement()));
  }
  return tgt;
}

function convertMessageDefinitionAllowedResponseComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MessageDefinition.allowedResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMessage()) {
    tgt.setMessageElement(Canonical40_N.convertCanonical$2(src.getMessageElement()));
  }
  if (src.hasSituation()) {
    tgt.setSituationElement(MarkDown40_N.convertMarkdown$2(src.getSituationElement()));
  }
  return tgt;
}

function convertMessageDefinitionAllowedResponseComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MessageDefinition.allowedResponse'))) {
    return convertMessageDefinitionAllowedResponseComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MessageDefinition.allowedResponse'))) {
    return convertMessageDefinitionAllowedResponseComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageDefinitionAllowedResponseComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMessageDefinition,
  convertMessageDefinition$1,
  convertMessageDefinition$2,
  convertMessageSignificanceCategory,
  convertMessageSignificanceCategory$1,
  convertMessageSignificanceCategory$2,
  convertMessageheaderResponseRequest,
  convertMessageheaderResponseRequest$1,
  convertMessageheaderResponseRequest$2,
  convertMessageDefinitionFocusComponent,
  convertMessageDefinitionFocusComponent$1,
  convertMessageDefinitionFocusComponent$2,
  convertMessageDefinitionAllowedResponseComponent,
  convertMessageDefinitionAllowedResponseComponent$1,
  convertMessageDefinitionAllowedResponseComponent$2
});
