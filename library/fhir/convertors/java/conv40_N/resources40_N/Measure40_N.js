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
    tgt.addExtension(SCORING_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept(src.getScoring()));
  }
  if (src.hasCompositeScoring()) {
    tgt.addExtension(COMPOSITE_SCORING_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept(src.getCompositeScoring()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addExtension(TYPE_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasImprovementNotation()) {
    tgt.addExtension(IMPROVEMENT_NOTATION_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept(src.getImprovementNotation()));
  }
  if (src.hasGuidance()) {
    tgt.addExtension(GUIDANCE_EXTENSION_URL, MarkDown40_N.convertMarkdown(src.getGuidanceElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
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
  if (src.hasSubtitle()) {
    tgt.setSubtitleElement(String40_N.convertString(src.getSubtitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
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
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertStringToMarkdown(src.getUsageElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getTopic())) {
    tgt.addTopic(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getAuthor())) {
    tgt.addAuthor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEditor())) {
    tgt.addEditor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getReviewer())) {
    tgt.addReviewer(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEndorser())) {
    tgt.addEndorser(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getRelatedArtifact())) {
    tgt.addRelatedArtifact(RelatedArtifact40_N.convertRelatedArtifact(t));
  }
  for (let t of $J.iter(src.getLibrary())) {
    $J.m(tgt.getLibraryList(), "add", Canonical40_N.convertCanonical(t));
  }
  if (src.hasDisclaimer()) {
    tgt.setDisclaimerElement(MarkDown40_N.convertMarkdown(src.getDisclaimerElement()));
  }
  if (src.hasRiskAdjustment()) {
    tgt.setRiskAdjustmentElement(String40_N.convertStringToMarkdown(src.getRiskAdjustmentElement()));
  }
  if (src.hasRateAggregation()) {
    tgt.setRateAggregationElement(String40_N.convertStringToMarkdown(src.getRateAggregationElement()));
  }
  if (src.hasRationale()) {
    tgt.setRationaleElement(MarkDown40_N.convertMarkdown(src.getRationaleElement()));
  }
  if (src.hasClinicalRecommendationStatement()) {
    tgt.setClinicalRecommendationStatementElement(MarkDown40_N.convertMarkdown(src.getClinicalRecommendationStatementElement()));
  }
  let termCode = CrossVersionElements40_N.url("Measure.term", "5.0", "code");
  for (let t of $J.iter(src.getDefinition())) {
    let term = tgt.addTerm().setDefinitionElement(MarkDown40_N.convertMarkdown(t));
    if (t.hasExtension(termCode) && ($J.isInstance(t.getExtensionByUrl(termCode).getValue(), 'r4', 'CodeableConcept'))) {
      term.setCode(CodeableConcept40_N.convertCodeableConcept($J.cast(t.getExtensionByUrl(termCode).getValue(), 'r4', 'CodeableConcept')));
    }
    $J.m(term.getDefinitionElement().getExtension(), "removeIf", (e) => $J.m(termCode, "equals", e.getUrl()));
  }
  for (let t of $J.iter(src.getGroup())) {
    tgt.addGroup(convertMeasureGroupComponent(t));
  }
  for (let t of $J.iter(src.getSupplementalData())) {
    tgt.addSupplementalData(convertMeasureSupplementalDataComponent(t));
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
    tgt.setScoring(CodeableConcept40_N.convertCodeableConcept($J.cast(src.getExtensionByUrl(SCORING_EXTENSION_URL).getValue(), 'r6', 'CodeableConcept')));
  }
  if (src.hasExtension(COMPOSITE_SCORING_EXTENSION_URL)) {
    tgt.setCompositeScoring(CodeableConcept40_N.convertCodeableConcept($J.cast(src.getExtensionByUrl(COMPOSITE_SCORING_EXTENSION_URL).getValue(), 'r6', 'CodeableConcept')));
  }
  for (let t of $J.iter(src.getExtensionsByUrl(TYPE_EXTENSION_URL))) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept($J.cast(t.getValue(), 'r6', 'CodeableConcept')));
  }
  if (src.hasExtension(IMPROVEMENT_NOTATION_EXTENSION_URL)) {
    tgt.setImprovementNotation(CodeableConcept40_N.convertCodeableConcept($J.cast(src.getExtensionByUrl(IMPROVEMENT_NOTATION_EXTENSION_URL).getValue(), 'r6', 'CodeableConcept')));
  }
  if (src.hasExtension(GUIDANCE_EXTENSION_URL)) {
    tgt.setGuidanceElement(MarkDown40_N.convertMarkdown($J.cast(src.getExtensionByUrl(GUIDANCE_EXTENSION_URL).getValue(), 'r6', 'MarkdownType')));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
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
  if (src.hasSubtitle()) {
    tgt.setSubtitleElement(String40_N.convertString(src.getSubtitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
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
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertString(src.getUsageElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getTopicList())) {
    tgt.addTopic(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getAuthorList())) {
    tgt.addAuthor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEditorList())) {
    tgt.addEditor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getReviewerList())) {
    tgt.addReviewer(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEndorserList())) {
    tgt.addEndorser(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getRelatedArtifactList())) {
    tgt.addRelatedArtifact(RelatedArtifact40_N.convertRelatedArtifact(t));
  }
  for (let t of $J.iter(src.getLibraryList())) {
    $J.m(tgt.getLibrary(), "add", Canonical40_N.convertCanonical(t));
  }
  if (src.hasDisclaimer()) {
    tgt.setDisclaimerElement(MarkDown40_N.convertMarkdown(src.getDisclaimerElement()));
  }
  if (src.hasRiskAdjustment()) {
    tgt.setRiskAdjustmentElement(String40_N.convertString(src.getRiskAdjustmentElement()));
  }
  if (src.hasRateAggregation()) {
    tgt.setRateAggregationElement(String40_N.convertString(src.getRateAggregationElement()));
  }
  if (src.hasRationale()) {
    tgt.setRationaleElement(MarkDown40_N.convertMarkdown(src.getRationaleElement()));
  }
  if (src.hasClinicalRecommendationStatement()) {
    tgt.setClinicalRecommendationStatementElement(MarkDown40_N.convertMarkdown(src.getClinicalRecommendationStatementElement()));
  }
  for (let t of $J.iter(src.getTermList())) {
    let d = t.hasDefinitionElement() ? MarkDown40_N.convertMarkdown(t.getDefinitionElement()) : $J.prim('r4', 'markdown');
    if (t.hasCode()) {
      d.addExtension(CrossVersionElements40_N.url("Measure.term", "5.0", "code"), CodeableConcept40_N.convertCodeableConcept(t.getCode()));
    }
    $J.m(tgt.getDefinition(), "add", d);
  }
  for (let t of $J.iter(src.getGroupList())) {
    tgt.addGroup(convertMeasureGroupComponent(t));
  }
  for (let t of $J.iter(src.getSupplementalDataList())) {
    tgt.addSupplementalData(convertMeasureSupplementalDataComponent(t));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getPopulation())) {
    tgt.addPopulation(convertMeasureGroupPopulationComponent(t));
  }
  for (let t of $J.iter(src.getStratifier())) {
    tgt.addStratifier(convertMeasureGroupStratifierComponent(t));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getPopulationList())) {
    tgt.addPopulation(convertMeasureGroupPopulationComponent(t));
  }
  for (let t of $J.iter(src.getStratifierList())) {
    tgt.addStratifier(convertMeasureGroupStratifierComponent(t));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
  }
  for (let t of $J.iter(src.getComponent())) {
    tgt.addComponent(convertMeasureGroupStratifierComponentComponent(t));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
  }
  for (let t of $J.iter(src.getComponentList())) {
    tgt.addComponent(convertMeasureGroupStratifierComponentComponent(t));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  for (let t of $J.iter(src.getUsage())) {
    tgt.addUsage(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  for (let t of $J.iter(src.getUsageList())) {
    tgt.addUsage(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasCriteria()) {
    tgt.setCriteria(Expression40_N.convertExpression(src.getCriteria()));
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
  convertMeasureGroupComponent,
  convertMeasureGroupPopulationComponent,
  convertMeasureGroupStratifierComponent,
  convertMeasureGroupStratifierComponentComponent,
  convertMeasureSupplementalDataComponent
});
