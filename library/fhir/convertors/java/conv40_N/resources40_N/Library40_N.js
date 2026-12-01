//
// Generated from conv40_N/resources40_N/Library40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DataRequirement40_N = require('../datatypes40_N/metadata40_N/DataRequirement40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const ParameterDefinition40_N = require('../datatypes40_N/metadata40_N/ParameterDefinition40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const RelatedArtifact40_N = require('../datatypes40_N/metadata40_N/RelatedArtifact40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertLibrary$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Library');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Library", "5.0", ["copyrightLabel"], CrossVersionElements40_N.urls("Library", "6.0", [], VersionConvertorConstants.EXT_VERSION_ALGORITHM)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "copyrightLabel");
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
  if (src.hasSubtitle()) {
    tgt.setSubtitleElement(String40_N.convertString$1(src.getSubtitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$1(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$1(src.getExperimentalElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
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
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertStringToMarkdown(src.getUsageElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1(src.getCopyrightElement()));
  }
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate$1(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate$1(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod$1(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getTopic())) {
    tgt.addTopic(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getAuthor())) {
    tgt.addAuthor(ContactDetail40_N.convertContactDetail$1(t));
  }
  for (let t of $J.iter(src.getEditor())) {
    tgt.addEditor(ContactDetail40_N.convertContactDetail$1(t));
  }
  for (let t of $J.iter(src.getReviewer())) {
    tgt.addReviewer(ContactDetail40_N.convertContactDetail$1(t));
  }
  for (let t of $J.iter(src.getEndorser())) {
    tgt.addEndorser(ContactDetail40_N.convertContactDetail$1(t));
  }
  for (let t of $J.iter(src.getRelatedArtifact())) {
    tgt.addRelatedArtifact(RelatedArtifact40_N.convertRelatedArtifact$1(t));
  }
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(ParameterDefinition40_N.convertParameterDefinition$1(t));
  }
  for (let t of $J.iter(src.getDataRequirement())) {
    tgt.addDataRequirement(DataRequirement40_N.convertDataRequirement$1(t));
  }
  for (let t of $J.iter(src.getContent())) {
    tgt.addContent(Attachment40_N.convertAttachment$1(t));
  }
  return tgt;
}

function convertLibrary$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Library');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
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
  if (src.hasSubtitle()) {
    tgt.setSubtitleElement(String40_N.convertString$2(src.getSubtitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$2(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$2(src.getExperimentalElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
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
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertString$2(src.getUsageElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate$2(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate$2(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod$2(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getTopicList())) {
    tgt.addTopic(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getAuthorList())) {
    tgt.addAuthor(ContactDetail40_N.convertContactDetail$2(t));
  }
  for (let t of $J.iter(src.getEditorList())) {
    tgt.addEditor(ContactDetail40_N.convertContactDetail$2(t));
  }
  for (let t of $J.iter(src.getReviewerList())) {
    tgt.addReviewer(ContactDetail40_N.convertContactDetail$2(t));
  }
  for (let t of $J.iter(src.getEndorserList())) {
    tgt.addEndorser(ContactDetail40_N.convertContactDetail$2(t));
  }
  for (let t of $J.iter(src.getRelatedArtifactList())) {
    tgt.addRelatedArtifact(RelatedArtifact40_N.convertRelatedArtifact$2(t));
  }
  for (let t of $J.iter(src.getParameterList())) {
    tgt.addParameter(ParameterDefinition40_N.convertParameterDefinition$2(t));
  }
  for (let t of $J.iter(src.getDataRequirementList())) {
    tgt.addDataRequirement(DataRequirement40_N.convertDataRequirement$2(t));
  }
  for (let t of $J.iter(src.getContentList())) {
    tgt.addContent(Attachment40_N.convertAttachment$2(t));
  }
  return tgt;
}

function convertLibrary(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Library'))) {
    return convertLibrary$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Library'))) {
    return convertLibrary$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertLibrary for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertLibrary,
  convertLibrary$1,
  convertLibrary$2
});
