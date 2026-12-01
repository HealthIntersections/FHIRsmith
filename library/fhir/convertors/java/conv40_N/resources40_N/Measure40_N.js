//
// Generated from conv40_N/resources40_N/Measure40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Expression40_N = require('../datatypes40_N/metadata40_N/Expression40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const RelatedArtifact40_N = require('../datatypes40_N/metadata40_N/RelatedArtifact40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');

const SCORING_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Measure.scoring";
const COMPOSITE_SCORING_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Measure.compositeScoring";
const TYPE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Measure.type";
const IMPROVEMENT_NOTATION_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Measure.improvementNotation";
const GUIDANCE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Measure.guidance";

function convertMeasure$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Measure');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Measure", "5.0", ["versionAlgorithm", "copyrightLabel"], CrossVersionElements40_N.urls("Measure", "6.0", ["reportingFrequency"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "versionAlgorithm", "copyrightLabel");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "reportingFrequency");
  if (src.hasScoring()) {
    tgt.addExtension(SCORING_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept$1(src.getScoring()));
  }
  if (src.hasCompositeScoring()) {
    tgt.addExtension(COMPOSITE_SCORING_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept$1(src.getCompositeScoring()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addExtension(TYPE_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasImprovementNotation()) {
    tgt.addExtension(IMPROVEMENT_NOTATION_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept$1(src.getImprovementNotation()));
  }
  if (src.hasGuidance()) {
    tgt.addExtension(GUIDANCE_EXTENSION_URL, MarkDown40_N.convertMarkdown$1(src.getGuidanceElement()));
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
  for (let t of $J.iter(src.getLibrary())) {
    $J.m(tgt.getLibraryList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  if (src.hasDisclaimer()) {
    tgt.setDisclaimerElement(MarkDown40_N.convertMarkdown$1(src.getDisclaimerElement()));
  }
  if (src.hasRiskAdjustment()) {
    tgt.setRiskAdjustmentElement(String40_N.convertStringToMarkdown(src.getRiskAdjustmentElement()));
  }
  if (src.hasRateAggregation()) {
    tgt.setRateAggregationElement(String40_N.convertStringToMarkdown(src.getRateAggregationElement()));
  }
  if (src.hasRationale()) {
    tgt.setRationaleElement(MarkDown40_N.convertMarkdown$1(src.getRationaleElement()));
  }
  if (src.hasClinicalRecommendationStatement()) {
    tgt.setClinicalRecommendationStatementElement(MarkDown40_N.convertMarkdown$1(src.getClinicalRecommendationStatementElement()));
  }
  let termCode = CrossVersionElements40_N.url("Measure.term", "5.0", "code");
  for (let t of $J.iter(src.getDefinition())) {
    let term = tgt.addTerm().setDefinitionElement(MarkDown40_N.convertMarkdown$1(t));
    if (t.hasExtension(termCode) && ($J.isInstance(t.getExtensionByUrl(termCode).getValue(), 'r4', 'CodeableConcept'))) {
      term.setCode(CodeableConcept40_N.convertCodeableConcept$1($J.cast(t.getExtensionByUrl(termCode).getValue(), 'r4', 'CodeableConcept')));
    }
    $J.m(term.getDefinitionElement().getExtension(), "removeIf", (e) => $J.m(termCode, "equals", e.getUrl()));
  }
  for (let t of $J.iter(src.getGroup())) {
    tgt.addGroup(convertMeasureGroupComponent$1(t));
  }
  for (let t of $J.iter(src.getSupplementalData())) {
    tgt.addSupplementalData(convertMeasureSupplementalDataComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertMeasure$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Measure');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, SCORING_EXTENSION_URL, COMPOSITE_SCORING_EXTENSION_URL, TYPE_EXTENSION_URL, IMPROVEMENT_NOTATION_EXTENSION_URL, GUIDANCE_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "versionAlgorithm", "copyrightLabel");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "reportingFrequency");
  if (src.hasExtension(SCORING_EXTENSION_URL)) {
    tgt.setScoring(CodeableConcept40_N.convertCodeableConcept$2($J.cast(src.getExtensionByUrl(SCORING_EXTENSION_URL).getValue(), 'r6', 'CodeableConcept')));
  }
  if (src.hasExtension(COMPOSITE_SCORING_EXTENSION_URL)) {
    tgt.setCompositeScoring(CodeableConcept40_N.convertCodeableConcept$2($J.cast(src.getExtensionByUrl(COMPOSITE_SCORING_EXTENSION_URL).getValue(), 'r6', 'CodeableConcept')));
  }
  for (let t of $J.iter(src.getExtensionsByUrl(TYPE_EXTENSION_URL))) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2($J.cast(t.getValue(), 'r6', 'CodeableConcept')));
  }
  if (src.hasExtension(IMPROVEMENT_NOTATION_EXTENSION_URL)) {
    tgt.setImprovementNotation(CodeableConcept40_N.convertCodeableConcept$2($J.cast(src.getExtensionByUrl(IMPROVEMENT_NOTATION_EXTENSION_URL).getValue(), 'r6', 'CodeableConcept')));
  }
  if (src.hasExtension(GUIDANCE_EXTENSION_URL)) {
    tgt.setGuidanceElement(MarkDown40_N.convertMarkdown$2($J.cast(src.getExtensionByUrl(GUIDANCE_EXTENSION_URL).getValue(), 'r6', 'MarkdownType')));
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
  for (let t of $J.iter(src.getLibraryList())) {
    $J.m(tgt.getLibrary(), "add", Canonical40_N.convertCanonical$2(t));
  }
  if (src.hasDisclaimer()) {
    tgt.setDisclaimerElement(MarkDown40_N.convertMarkdown$2(src.getDisclaimerElement()));
  }
  if (src.hasRiskAdjustment()) {
    tgt.setRiskAdjustmentElement(String40_N.convertString$2(src.getRiskAdjustmentElement()));
  }
  if (src.hasRateAggregation()) {
    tgt.setRateAggregationElement(String40_N.convertString$2(src.getRateAggregationElement()));
  }
  if (src.hasRationale()) {
    tgt.setRationaleElement(MarkDown40_N.convertMarkdown$2(src.getRationaleElement()));
  }
  if (src.hasClinicalRecommendationStatement()) {
    tgt.setClinicalRecommendationStatementElement(MarkDown40_N.convertMarkdown$2(src.getClinicalRecommendationStatementElement()));
  }
  for (let t of $J.iter(src.getTermList())) {
    let d = t.hasDefinitionElement() ? MarkDown40_N.convertMarkdown$2(t.getDefinitionElement()) : $J.prim('r4', 'markdown');
    if (t.hasCode()) {
      d.addExtension(CrossVersionElements40_N.url("Measure.term", "5.0", "code"), CodeableConcept40_N.convertCodeableConcept$2(t.getCode()));
    }
    $J.m(tgt.getDefinition(), "add", d);
  }
  for (let t of $J.iter(src.getGroupList())) {
    tgt.addGroup(convertMeasureGroupComponent$2(t));
  }
  for (let t of $J.iter(src.getSupplementalDataList())) {
    tgt.addSupplementalData(convertMeasureSupplementalDataComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertMeasure(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Measure'))) {
    return convertMeasure$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Measure'))) {
    return convertMeasure$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasure for ' + $J.describeArgs(a));
}
function convertMeasureGroupComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Measure.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Measure.group", "5.0", ["linkId", "type", "subject", "basis", "scoring", "scoringUnit", "rateAggregation", "improvementNotation", "library"], CrossVersionElements40_N.urls("Measure.group", "6.0", ["title", "basisRequirement", "scoringPrecision", "compositeScoring", "component", "improvementNotationGuidance"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "type", "subject", "basis", "scoring", "scoringUnit", "rateAggregation", "improvementNotation", "library");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "title", "basisRequirement", "scoringPrecision", "compositeScoring", "component", "improvementNotationGuidance");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getPopulation())) {
    tgt.addPopulation(convertMeasureGroupPopulationComponent$1(t));
  }
  for (let t of $J.iter(src.getStratifier())) {
    tgt.addStratifier(convertMeasureGroupStratifierComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Measure.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId", "type", "subject", "basis", "scoring", "scoringUnit", "rateAggregation", "improvementNotation", "library");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "title", "basisRequirement", "scoringPrecision", "compositeScoring", "component", "improvementNotationGuidance");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getPopulationList())) {
    tgt.addPopulation(convertMeasureGroupPopulationComponent$2(t));
  }
  for (let t of $J.iter(src.getStratifierList())) {
    tgt.addStratifier(convertMeasureGroupStratifierComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Measure.group'))) {
    return convertMeasureGroupComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Measure.group'))) {
    return convertMeasureGroupComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureGroupComponent for ' + $J.describeArgs(a));
}
function convertMeasureGroupPopulationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Measure.group.population');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Measure.group.population", "5.0", ["linkId", "groupDefinition", "inputPopulationId", "aggregateMethod"], CrossVersionElements40_N.urls("Measure.group.population", "6.0", ["title"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "groupDefinition", "inputPopulationId", "aggregateMethod");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "title");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$1(src.getCriteria()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupPopulationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Measure.group.population');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId", "groupDefinition", "inputPopulationId", "aggregateMethod");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "title");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$3(src.getCriteria()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupPopulationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Measure.group.population'))) {
    return convertMeasureGroupPopulationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Measure.group.population'))) {
    return convertMeasureGroupPopulationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureGroupPopulationComponent for ' + $J.describeArgs(a));
}
function convertMeasureGroupStratifierComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Measure.group.stratifier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Measure.group.stratifier", "5.0", ["linkId", "groupDefinition"], CrossVersionElements40_N.urls("Measure.group.stratifier", "6.0", ["title"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "groupDefinition");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "title");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$1(src.getCriteria()));
  }
  for (let t of $J.iter(src.getComponent())) {
    tgt.addComponent(convertMeasureGroupStratifierComponentComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupStratifierComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Measure.group.stratifier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId", "groupDefinition");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "title");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$3(src.getCriteria()));
  }
  for (let t of $J.iter(src.getComponentList())) {
    tgt.addComponent(convertMeasureGroupStratifierComponentComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupStratifierComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Measure.group.stratifier'))) {
    return convertMeasureGroupStratifierComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Measure.group.stratifier'))) {
    return convertMeasureGroupStratifierComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureGroupStratifierComponent for ' + $J.describeArgs(a));
}
function convertMeasureGroupStratifierComponentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Measure.group.stratifier.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Measure.group.stratifier.component", "5.0", ["linkId", "groupDefinition"], CrossVersionElements40_N.urls("Measure.group.stratifier.component", "6.0", ["valueSet", "unit"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId", "groupDefinition");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "valueSet", "unit");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$1(src.getCriteria()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupStratifierComponentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Measure.group.stratifier.component');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId", "groupDefinition");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "valueSet", "unit");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$3(src.getCriteria()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureGroupStratifierComponentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Measure.group.stratifier.component'))) {
    return convertMeasureGroupStratifierComponentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Measure.group.stratifier.component'))) {
    return convertMeasureGroupStratifierComponentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureGroupStratifierComponentComponent for ' + $J.describeArgs(a));
}
function convertMeasureSupplementalDataComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Measure.supplementalData');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Measure.supplementalData", "5.0", ["linkId"], CrossVersionElements40_N.urls("Measure.supplementalData", "6.0", ["valueSet", "unit"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "linkId");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "valueSet", "unit");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  for (let t of $J.iter(src.getUsage())) {
    tgt.addUsage(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$1(src.getCriteria()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureSupplementalDataComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Measure.supplementalData');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "linkId");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "valueSet", "unit");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  for (let t of $J.iter(src.getUsageList())) {
    tgt.addUsage(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression$3(src.getCriteria()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertMeasureSupplementalDataComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Measure.supplementalData'))) {
    return convertMeasureSupplementalDataComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Measure.supplementalData'))) {
    return convertMeasureSupplementalDataComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeasureSupplementalDataComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  SCORING_EXTENSION_URL,
  COMPOSITE_SCORING_EXTENSION_URL,
  TYPE_EXTENSION_URL,
  IMPROVEMENT_NOTATION_EXTENSION_URL,
  GUIDANCE_EXTENSION_URL,
  convertMeasure,
  convertMeasure$1,
  convertMeasure$2,
  convertMeasureGroupComponent,
  convertMeasureGroupComponent$1,
  convertMeasureGroupComponent$2,
  convertMeasureGroupPopulationComponent,
  convertMeasureGroupPopulationComponent$1,
  convertMeasureGroupPopulationComponent$2,
  convertMeasureGroupStratifierComponent,
  convertMeasureGroupStratifierComponent$1,
  convertMeasureGroupStratifierComponent$2,
  convertMeasureGroupStratifierComponentComponent,
  convertMeasureGroupStratifierComponentComponent$1,
  convertMeasureGroupStratifierComponentComponent$2,
  convertMeasureSupplementalDataComponent,
  convertMeasureSupplementalDataComponent$1,
  convertMeasureSupplementalDataComponent$2
});
