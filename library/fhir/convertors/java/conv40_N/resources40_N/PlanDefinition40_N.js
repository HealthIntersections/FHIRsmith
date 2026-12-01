//
// Generated from conv40_N/resources40_N/PlanDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DataRequirement40_N = require('../datatypes40_N/metadata40_N/DataRequirement40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Duration40_N = require('../datatypes40_N/general40_N/Duration40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Expression40_N = require('../datatypes40_N/metadata40_N/Expression40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const RelatedArtifact40_N = require('../datatypes40_N/metadata40_N/RelatedArtifact40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const TriggerDefinition40_N = require('../datatypes40_N/metadata40_N/TriggerDefinition40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');


function convertPlanDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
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
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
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
  for (let t of $J.iter(src.getGoal())) {
    tgt.addGoal(convertPlanDefinitionGoalComponent$1(t));
  }
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertPlanDefinitionActionComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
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
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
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
  for (let t of $J.iter(src.getGoalList())) {
    tgt.addGoal(convertPlanDefinitionGoalComponent$2(t));
  }
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertPlanDefinitionActionComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition'))) {
    return convertPlanDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition'))) {
    return convertPlanDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinition for ' + $J.describeArgs(a));
}
function convertPlanDefinitionGoalComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition.goal');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasDescription()) {
    tgt.setDescription(CodeableConcept40_N.convertCodeableConcept$1(src.getDescription()));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$1(src.getPriority()));
  }
  if (src.hasStart()) {
    tgt.setStart(CodeableConcept40_N.convertCodeableConcept$1(src.getStart()));
  }
  for (let t of $J.iter(src.getAddresses())) {
    tgt.addAddresses(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getDocumentation())) {
    tgt.addDocumentation(RelatedArtifact40_N.convertRelatedArtifact$1(t));
  }
  for (let t of $J.iter(src.getTarget())) {
    tgt.addTarget(convertPlanDefinitionGoalTargetComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionGoalComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition.goal');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasDescription()) {
    tgt.setDescription(CodeableConcept40_N.convertCodeableConcept$2(src.getDescription()));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$2(src.getPriority()));
  }
  if (src.hasStart()) {
    tgt.setStart(CodeableConcept40_N.convertCodeableConcept$2(src.getStart()));
  }
  for (let t of $J.iter(src.getAddressesList())) {
    tgt.addAddresses(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getDocumentationList())) {
    tgt.addDocumentation(RelatedArtifact40_N.convertRelatedArtifact$2(t));
  }
  for (let t of $J.iter(src.getTargetList())) {
    tgt.addTarget(convertPlanDefinitionGoalTargetComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionGoalComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition.goal'))) {
    return convertPlanDefinitionGoalComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition.goal'))) {
    return convertPlanDefinitionGoalComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinitionGoalComponent for ' + $J.describeArgs(a));
}
function convertPlanDefinitionGoalTargetComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition.goal.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMeasure()) {
    tgt.setMeasure(CodeableConcept40_N.convertCodeableConcept$1(src.getMeasure()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "detail", tgt, tgt.getExtension());
  if (src.hasDue()) {
    tgt.setDue(Duration40_N.convertDuration$1(src.getDue()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionGoalTargetComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition.goal.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMeasure()) {
    tgt.setMeasure(CodeableConcept40_N.convertCodeableConcept$2(src.getMeasure()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "detail", tgt, tgt.getExtension());
  if (src.hasDue()) {
    tgt.setDue(Duration40_N.convertDuration$2(src.getDue()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionGoalTargetComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition.goal.target'))) {
    return convertPlanDefinitionGoalTargetComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition.goal.target'))) {
    return convertPlanDefinitionGoalTargetComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinitionGoalTargetComponent for ' + $J.describeArgs(a));
}
function convertPlanDefinitionActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPrefix()) {
    tgt.setPrefixElement(String40_N.convertString$1(src.getPrefixElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasTextEquivalent()) {
    tgt.setTextEquivalentElement(String40_N.convertStringToMarkdown(src.getTextEquivalentElement()));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR6Code(src.getPriorityElement(), convertRequestPriority$1(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  for (let t of $J.iter(src.getCode())) {
    if (!tgt.hasCode()) {
      tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("PlanDefinition.action", "4.0", "code"), CodeableConcept40_N.convertCodeableConcept$1(t));
    }
  }
  for (let t of $J.iter(src.getReason())) {
    tgt.addReason(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getDocumentation())) {
    tgt.addDocumentation(RelatedArtifact40_N.convertRelatedArtifact$1(t));
  }
  for (let t of $J.iter(src.getGoalId())) {
    $J.m(tgt.getGoalIdList(), "add", Id40_N.convertIdToString(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getTrigger())) {
    tgt.addTrigger(TriggerDefinition40_N.convertTriggerDefinition$1(t));
  }
  for (let t of $J.iter(src.getCondition())) {
    tgt.addCondition(convertPlanDefinitionActionConditionComponent$1(t));
  }
  for (let t of $J.iter(src.getInput())) {
    tgt.addInput(unwrapExtensions(t, wrapInput(DataRequirement40_N.convertDataRequirement$1(t)), "PlanDefinition.action.input"));
  }
  for (let t of $J.iter(src.getOutput())) {
    tgt.addOutput(unwrapExtensions(t, wrapOutput(DataRequirement40_N.convertDataRequirement$1(t)), "PlanDefinition.action.output"));
  }
  for (let t of $J.iter(src.getRelatedAction())) {
    tgt.addRelatedAction(convertPlanDefinitionActionRelatedActionComponent$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), "PlanDefinition.action", "timing", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getParticipant())) {
    tgt.addParticipant(convertPlanDefinitionActionParticipantComponent$1(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasGroupingBehavior()) {
    tgt.setGroupingBehaviorElement(CrossVersionElements40_N.toR6Code(src.getGroupingBehaviorElement(), convertActionGroupingBehavior$1(src.getGroupingBehaviorElement()), src.fhirType(), "groupingBehavior"));
  }
  if (src.hasSelectionBehavior()) {
    tgt.setSelectionBehaviorElement(CrossVersionElements40_N.toR6Code(src.getSelectionBehaviorElement(), convertActionSelectionBehavior$1(src.getSelectionBehaviorElement()), src.fhirType(), "selectionBehavior"));
  }
  if (src.hasRequiredBehavior()) {
    tgt.setRequiredBehaviorElement(CrossVersionElements40_N.toR6Code(src.getRequiredBehaviorElement(), convertActionRequiredBehavior$1(src.getRequiredBehaviorElement()), src.fhirType(), "requiredBehavior"));
  }
  if (src.hasPrecheckBehavior()) {
    tgt.setPrecheckBehaviorElement(CrossVersionElements40_N.toR6Code(src.getPrecheckBehaviorElement(), convertActionPrecheckBehavior$1(src.getPrecheckBehaviorElement()), src.fhirType(), "precheckBehavior"));
  }
  if (src.hasCardinalityBehavior()) {
    tgt.setCardinalityBehaviorElement(CrossVersionElements40_N.toR6Code(src.getCardinalityBehaviorElement(), convertActionCardinalityBehavior$1(src.getCardinalityBehaviorElement()), src.fhirType(), "cardinalityBehavior"));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "definition", tgt, tgt.getExtension());
  if (src.hasTransform()) {
    tgt.setTransformElement(Canonical40_N.convertCanonical$1(src.getTransformElement()));
  }
  for (let t of $J.iter(src.getDynamicValue())) {
    tgt.addDynamicValue(convertPlanDefinitionActionDynamicValueComponent$1(t));
  }
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertPlanDefinitionActionComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPrefix()) {
    tgt.setPrefixElement(String40_N.convertString$2(src.getPrefixElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasTextEquivalent()) {
    tgt.setTextEquivalentElement(String40_N.convertString$2(src.getTextEquivalentElement()));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR4Code(src.getPriorityElement(), convertRequestPriority$2(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasCode()) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  let codeUrl = CrossVersionElements40_N.url("PlanDefinition.action", "4.0", "code");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(codeUrl, "equals", e.getUrl()));
  for (let e of $J.iter(src.getExtensionsByUrl(codeUrl))) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2($J.cast(e.getValue(), 'r6', 'CodeableConcept')));
  }
  for (let t of $J.iter(src.getReasonList())) {
    tgt.addReason(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getDocumentationList())) {
    tgt.addDocumentation(RelatedArtifact40_N.convertRelatedArtifact$2(t));
  }
  for (let t of $J.iter(src.getGoalIdList())) {
    $J.m(tgt.getGoalId(), "add", Id40_N.convertId$3(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getTriggerList())) {
    tgt.addTrigger(TriggerDefinition40_N.convertTriggerDefinition$2(t));
  }
  for (let t of $J.iter(src.getConditionList())) {
    tgt.addCondition(convertPlanDefinitionActionConditionComponent$2(t));
  }
  for (let t of $J.iter(src.getInputList())) {
    tgt.addInput(wrapperExtensions(t, t.hasRequirement() ? DataRequirement40_N.convertDataRequirement$2(t.getRequirement()) : $J.create('r4', 'DataRequirement'), "PlanDefinition.action.input"));
  }
  for (let t of $J.iter(src.getOutputList())) {
    tgt.addOutput(wrapperExtensions(t, t.hasRequirement() ? DataRequirement40_N.convertDataRequirement$2(t.getRequirement()) : $J.create('r4', 'DataRequirement'), "PlanDefinition.action.output"));
  }
  for (let t of $J.iter(src.getRelatedActionList())) {
    tgt.addRelatedAction(convertPlanDefinitionActionRelatedActionComponent$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), "PlanDefinition.action", "timing", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getParticipantList())) {
    tgt.addParticipant(convertPlanDefinitionActionParticipantComponent$2(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasGroupingBehavior()) {
    tgt.setGroupingBehaviorElement(CrossVersionElements40_N.toR4Code(src.getGroupingBehaviorElement(), convertActionGroupingBehavior$2(src.getGroupingBehaviorElement()), src.fhirType(), "groupingBehavior"));
  }
  if (src.hasSelectionBehavior()) {
    tgt.setSelectionBehaviorElement(CrossVersionElements40_N.toR4Code(src.getSelectionBehaviorElement(), convertActionSelectionBehavior$2(src.getSelectionBehaviorElement()), src.fhirType(), "selectionBehavior"));
  }
  if (src.hasRequiredBehavior()) {
    tgt.setRequiredBehaviorElement(CrossVersionElements40_N.toR4Code(src.getRequiredBehaviorElement(), convertActionRequiredBehavior$2(src.getRequiredBehaviorElement()), src.fhirType(), "requiredBehavior"));
  }
  if (src.hasPrecheckBehavior()) {
    tgt.setPrecheckBehaviorElement(CrossVersionElements40_N.toR4Code(src.getPrecheckBehaviorElement(), convertActionPrecheckBehavior$2(src.getPrecheckBehaviorElement()), src.fhirType(), "precheckBehavior"));
  }
  if (src.hasCardinalityBehavior()) {
    tgt.setCardinalityBehaviorElement(CrossVersionElements40_N.toR4Code(src.getCardinalityBehaviorElement(), convertActionCardinalityBehavior$2(src.getCardinalityBehaviorElement()), src.fhirType(), "cardinalityBehavior"));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "definition", tgt, tgt.getExtension());
  if (src.hasTransform()) {
    tgt.setTransformElement(Canonical40_N.convertCanonical$2(src.getTransformElement()));
  }
  for (let t of $J.iter(src.getDynamicValueList())) {
    tgt.addDynamicValue(convertPlanDefinitionActionDynamicValueComponent$2(t));
  }
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertPlanDefinitionActionComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition.action'))) {
    return convertPlanDefinitionActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition.action'))) {
    return convertPlanDefinitionActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinitionActionComponent for ' + $J.describeArgs(a));
}
function wrapOutput(dr) {
  return $J.create('r6', 'PlanDefinition.action.output').setRequirement(dr);
}

function wrapperExtensions(wrapper, dr, path) {
  CrossVersionElements40_N.elementsToExtensionsForPath(wrapper, path, dr.getExtension(), "5.0", "title", "relatedData");
  return dr;
}

function unwrapExtensions(src, wrapper, path) {
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), wrapper, path, "5.0", "title", "relatedData");
  let dr = $J.cast($J.m(wrapper.getChildByName("requirement").getValues(), "get", 0), 'r6', 'DataRequirement');
  for (let name of $J.iter(["title", "relatedData"])) {
    let url = CrossVersionElements40_N.url(path, "5.0", name);
    $J.m(dr.getExtension(), "removeIf", (e) => $J.m(url, "equals", e.getUrl()));
  }
  return wrapper;
}

function wrapInput(dr) {
  return $J.create('r6', 'PlanDefinition.action.input').setRequirement(dr);
}

function convertRequestPriority$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRequestPriority$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.RequestPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRequestPriority(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRequestPriority$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRequestPriority$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRequestPriority for ' + $J.describeArgs(a));
}
function convertActionGroupingBehavior$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionGroupingBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "visual-group":
        tgt.setValue("visual-group");
        break;
      case "logical-group":
        tgt.setValue("logical-group");
        break;
      case "sentence-group":
        tgt.setValue("sentence-group");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionGroupingBehavior$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionGroupingBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "visual-group":
        tgt.setValue("visual-group");
        break;
      case "logical-group":
        tgt.setValue("logical-group");
        break;
      case "sentence-group":
        tgt.setValue("sentence-group");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionGroupingBehavior(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionGroupingBehavior$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionGroupingBehavior$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionGroupingBehavior for ' + $J.describeArgs(a));
}
function convertActionSelectionBehavior$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionSelectionBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "any":
        tgt.setValue("any");
        break;
      case "all":
        tgt.setValue("all");
        break;
      case "all-or-none":
        tgt.setValue("all-or-none");
        break;
      case "exactly-one":
        tgt.setValue("exactly-one");
        break;
      case "at-most-one":
        tgt.setValue("at-most-one");
        break;
      case "one-or-more":
        tgt.setValue("one-or-more");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionSelectionBehavior$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionSelectionBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "any":
        tgt.setValue("any");
        break;
      case "all":
        tgt.setValue("all");
        break;
      case "all-or-none":
        tgt.setValue("all-or-none");
        break;
      case "exactly-one":
        tgt.setValue("exactly-one");
        break;
      case "at-most-one":
        tgt.setValue("at-most-one");
        break;
      case "one-or-more":
        tgt.setValue("one-or-more");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionSelectionBehavior(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionSelectionBehavior$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionSelectionBehavior$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionSelectionBehavior for ' + $J.describeArgs(a));
}
function convertActionRequiredBehavior$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionRequiredBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "must":
        tgt.setValue("must");
        break;
      case "could":
        tgt.setValue("could");
        break;
      case "must-unless-documented":
        tgt.setValue("must-unless-documented");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionRequiredBehavior$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionRequiredBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "must":
        tgt.setValue("must");
        break;
      case "could":
        tgt.setValue("could");
        break;
      case "must-unless-documented":
        tgt.setValue("must-unless-documented");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionRequiredBehavior(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionRequiredBehavior$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionRequiredBehavior$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionRequiredBehavior for ' + $J.describeArgs(a));
}
function convertActionPrecheckBehavior$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionPrecheckBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "yes":
        tgt.setValue("yes");
        break;
      case "no":
        tgt.setValue("no");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionPrecheckBehavior$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionPrecheckBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "yes":
        tgt.setValue("yes");
        break;
      case "no":
        tgt.setValue("no");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionPrecheckBehavior(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionPrecheckBehavior$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionPrecheckBehavior$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionPrecheckBehavior for ' + $J.describeArgs(a));
}
function convertActionCardinalityBehavior$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionCardinalityBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "single":
        tgt.setValue("single");
        break;
      case "multiple":
        tgt.setValue("multiple");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionCardinalityBehavior$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionCardinalityBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "single":
        tgt.setValue("single");
        break;
      case "multiple":
        tgt.setValue("multiple");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionCardinalityBehavior(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionCardinalityBehavior$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionCardinalityBehavior$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionCardinalityBehavior for ' + $J.describeArgs(a));
}
function convertPlanDefinitionActionConditionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition.action.condition');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR6Code(src.getKindElement(), convertActionConditionKind$1(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasExpression()) {
    tgt.setExpression(Expression40_N.convertExpression$1(src.getExpression()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionConditionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition.action.condition');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR4Code(src.getKindElement(), convertActionConditionKind$2(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasExpression()) {
    tgt.setExpression(Expression40_N.convertExpression$3(src.getExpression()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionConditionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition.action.condition'))) {
    return convertPlanDefinitionActionConditionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition.action.condition'))) {
    return convertPlanDefinitionActionConditionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinitionActionConditionComponent for ' + $J.describeArgs(a));
}
function convertActionConditionKind$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionConditionKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "applicability":
        tgt.setValue("applicability");
        break;
      case "start":
        tgt.setValue("start");
        break;
      case "stop":
        tgt.setValue("stop");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionConditionKind$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionConditionKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "applicability":
        tgt.setValue("applicability");
        break;
      case "start":
        tgt.setValue("start");
        break;
      case "stop":
        tgt.setValue("stop");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionConditionKind(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionConditionKind$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionConditionKind$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionConditionKind for ' + $J.describeArgs(a));
}
function convertPlanDefinitionActionRelatedActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition.action.relatedAction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasActionId()) {
    tgt.setTargetIdElement(Id40_N.convertIdToString(src.getActionIdElement()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationshipElement(CrossVersionElements40_N.toR6Code(src.getRelationshipElement(), convertActionRelationshipType$1(src.getRelationshipElement()), src.fhirType(), "relationship"));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "offset", tgt, tgt.getExtension());
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionRelatedActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition.action.relatedAction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTargetId()) {
    tgt.setActionIdElement(Id40_N.convertId$3(src.getTargetIdElement()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationshipElement(CrossVersionElements40_N.toR4Code(src.getRelationshipElement(), convertActionRelationshipType$2(src.getRelationshipElement()), src.fhirType(), "relationship"));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "offset", tgt, tgt.getExtension());
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionRelatedActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition.action.relatedAction'))) {
    return convertPlanDefinitionActionRelatedActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition.action.relatedAction'))) {
    return convertPlanDefinitionActionRelatedActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinitionActionRelatedActionComponent for ' + $J.describeArgs(a));
}
function convertActionRelationshipType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionRelationshipType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "before-start":
        tgt.setValue("before-start");
        break;
      case "before":
        tgt.setValue("before");
        break;
      case "before-end":
        tgt.setValue("before-end");
        break;
      case "concurrent-with-start":
        tgt.setValue("concurrent-with-start");
        break;
      case "concurrent":
        tgt.setValue("concurrent");
        break;
      case "concurrent-with-end":
        tgt.setValue("concurrent-with-end");
        break;
      case "after-start":
        tgt.setValue("after-start");
        break;
      case "after":
        tgt.setValue("after");
        break;
      case "after-end":
        tgt.setValue("after-end");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionRelationshipType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionRelationshipType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "before-start":
        tgt.setValue("before-start");
        break;
      case "before":
        tgt.setValue("before");
        break;
      case "before-end":
        tgt.setValue("before-end");
        break;
      case "concurrent-with-start":
        tgt.setValue("concurrent-with-start");
        break;
      case "concurrent":
        tgt.setValue("concurrent");
        break;
      case "concurrent-with-end":
        tgt.setValue("concurrent-with-end");
        break;
      case "after-start":
        tgt.setValue("after-start");
        break;
      case "after":
        tgt.setValue("after");
        break;
      case "after-end":
        tgt.setValue("after-end");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionRelationshipType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionRelationshipType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionRelationshipType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionRelationshipType for ' + $J.describeArgs(a));
}
function convertPlanDefinitionActionParticipantComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition.action.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertActionParticipantType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept$1(src.getRole()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionParticipantComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition.action.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertActionParticipantType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept$2(src.getRole()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionParticipantComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition.action.participant'))) {
    return convertPlanDefinitionActionParticipantComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition.action.participant'))) {
    return convertPlanDefinitionActionParticipantComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinitionActionParticipantComponent for ' + $J.describeArgs(a));
}
function convertActionParticipantType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionParticipantType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "patient":
        tgt.setValue("patient");
        break;
      case "practitioner":
        tgt.setValue("practitioner");
        break;
      case "related-person":
        tgt.setValue("relatedperson");
        break;
      case "device":
        tgt.setValue("device");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionParticipantType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PlanDefinition.ActionParticipantType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "patient":
        tgt.setValue("patient");
        break;
      case "practitioner":
        tgt.setValue("practitioner");
        break;
      case "relatedperson":
        tgt.setValue("related-person");
        break;
      case "device":
        tgt.setValue("device");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActionParticipantType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActionParticipantType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActionParticipantType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActionParticipantType for ' + $J.describeArgs(a));
}
function convertPlanDefinitionActionDynamicValueComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PlanDefinition.action.dynamicValue');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpression(Expression40_N.convertExpression$1(src.getExpression()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionDynamicValueComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PlanDefinition.action.dynamicValue');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpression(Expression40_N.convertExpression$3(src.getExpression()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertPlanDefinitionActionDynamicValueComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PlanDefinition.action.dynamicValue'))) {
    return convertPlanDefinitionActionDynamicValueComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PlanDefinition.action.dynamicValue'))) {
    return convertPlanDefinitionActionDynamicValueComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPlanDefinitionActionDynamicValueComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertPlanDefinition,
  convertPlanDefinition$1,
  convertPlanDefinition$2,
  convertPlanDefinitionGoalComponent,
  convertPlanDefinitionGoalComponent$1,
  convertPlanDefinitionGoalComponent$2,
  convertPlanDefinitionGoalTargetComponent,
  convertPlanDefinitionGoalTargetComponent$1,
  convertPlanDefinitionGoalTargetComponent$2,
  convertPlanDefinitionActionComponent,
  convertPlanDefinitionActionComponent$1,
  convertPlanDefinitionActionComponent$2,
  wrapOutput,
  wrapperExtensions,
  unwrapExtensions,
  wrapInput,
  convertRequestPriority,
  convertRequestPriority$1,
  convertRequestPriority$2,
  convertActionGroupingBehavior,
  convertActionGroupingBehavior$1,
  convertActionGroupingBehavior$2,
  convertActionSelectionBehavior,
  convertActionSelectionBehavior$1,
  convertActionSelectionBehavior$2,
  convertActionRequiredBehavior,
  convertActionRequiredBehavior$1,
  convertActionRequiredBehavior$2,
  convertActionPrecheckBehavior,
  convertActionPrecheckBehavior$1,
  convertActionPrecheckBehavior$2,
  convertActionCardinalityBehavior,
  convertActionCardinalityBehavior$1,
  convertActionCardinalityBehavior$2,
  convertPlanDefinitionActionConditionComponent,
  convertPlanDefinitionActionConditionComponent$1,
  convertPlanDefinitionActionConditionComponent$2,
  convertActionConditionKind,
  convertActionConditionKind$1,
  convertActionConditionKind$2,
  convertPlanDefinitionActionRelatedActionComponent,
  convertPlanDefinitionActionRelatedActionComponent$1,
  convertPlanDefinitionActionRelatedActionComponent$2,
  convertActionRelationshipType,
  convertActionRelationshipType$1,
  convertActionRelationshipType$2,
  convertPlanDefinitionActionParticipantComponent,
  convertPlanDefinitionActionParticipantComponent$1,
  convertPlanDefinitionActionParticipantComponent$2,
  convertActionParticipantType,
  convertActionParticipantType$1,
  convertActionParticipantType$2,
  convertPlanDefinitionActionDynamicValueComponent,
  convertPlanDefinitionActionDynamicValueComponent$1,
  convertPlanDefinitionActionDynamicValueComponent$2
});
