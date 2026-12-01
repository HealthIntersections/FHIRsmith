//
// Generated from conv40_N/resources40_N/RequestOrchestration40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Expression40_N = require('../datatypes40_N/metadata40_N/Expression40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const RelatedArtifact40_N = require('../datatypes40_N/metadata40_N/RelatedArtifact40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const RO = "RequestOrchestration";
const ACTION = "RequestOrchestration.action";
const RELATED = "RequestOrchestration.action.relatedAction";
const RO_V5 = ["goal"];
const ACTION_V5 = ["linkId", "goal", "input", "output", "location", "definition", "transform", "dynamicValue"];
const ACTION_V6 = ["applicabilityBehavior"];
const RELATED_V5 = ["endRelationship"];
const PARTICIPANT_URL = CrossVersionElements40_N.url(ACTION, "5.0", "participant");

function convertRequestOrchestration$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'RequestOrchestration');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls(RO, "5.0", RO_V5));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", RO_V5);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getInstantiatesCanonical())) {
    $J.m(tgt.getInstantiatesCanonicalList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  for (let t of $J.iter(src.getInstantiatesUri())) {
    $J.m(tgt.getInstantiatesUriList(), "add", Uri40_N.convertUri$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getReplaces())) {
    tgt.addReplaces(Reference40_N.convertReference$1(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$1(src.getGroupIdentifier()));
  }
  if (src.hasStatus()) {
    toR6(src.getStatusElement(), tgt.getStatusElement(), src.fhirType(), "status");
  }
  if (src.hasIntent()) {
    toR6(src.getIntentElement(), tgt.getIntentElement(), src.fhirType(), "intent");
  }
  if (src.hasPriority()) {
    toR6(src.getPriorityElement(), tgt.getPriorityElement(), src.fhirType(), "priority");
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$1(src.getAuthoredOnElement()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$1(src.getAuthor()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertAction$1(t));
  }
  return tgt;
}

function convertRequestOrchestration$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'RequestGroup');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", RO_V5);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getInstantiatesCanonicalList())) {
    $J.m(tgt.getInstantiatesCanonical(), "add", Canonical40_N.convertCanonical$2(t));
  }
  for (let t of $J.iter(src.getInstantiatesUriList())) {
    $J.m(tgt.getInstantiatesUri(), "add", Uri40_N.convertUri$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getReplacesList())) {
    tgt.addReplaces(Reference40_N.convertReference$2(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$2(src.getGroupIdentifier()));
  }
  if (src.hasStatus()) {
    toR4(src.getStatusElement(), tgt.getStatusElement(), src.fhirType(), "status");
  }
  if (src.hasIntent()) {
    toR4(src.getIntentElement(), tgt.getIntentElement(), src.fhirType(), "intent");
  }
  if (src.hasPriority()) {
    toR4(src.getPriorityElement(), tgt.getPriorityElement(), src.fhirType(), "priority");
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$2(src.getAuthoredOnElement()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$2(src.getAuthor()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertAction$2(t));
  }
  return tgt;
}

function convertRequestOrchestration(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RequestGroup'))) {
    return convertRequestOrchestration$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RequestOrchestration'))) {
    return convertRequestOrchestration$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRequestOrchestration for ' + $J.describeArgs(a));
}
function convertAction$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'RequestOrchestration.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(ACTION, "5.0", ACTION_V5, CrossVersionElements40_N.urls(ACTION, "6.0", ACTION_V6, PARTICIPANT_URL)));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, ACTION, "5.0", ACTION_V5);
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, ACTION, "6.0", ACTION_V6);
  if (src.hasPrefix()) {
    tgt.setPrefixElement(String40_N.convertString$1(src.getPrefixElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasTextEquivalent()) {
    tgt.setTextEquivalentElement(MarkDown40_N.convertStringToMarkdown(src.getTextEquivalentElement()));
  }
  if (src.hasPriority()) {
    toR6(src.getPriorityElement(), tgt.getPriorityElement(), src.fhirType(), "priority");
  }
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getDocumentation())) {
    tgt.addDocumentation(RelatedArtifact40_N.convertRelatedArtifact$1(t));
  }
  for (let t of $J.iter(src.getCondition())) {
    let c = tgt.addCondition();
    $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(t, c);
    if (t.hasKind()) {
      toR6(t.getKindElement(), c.getKindElement(), t.fhirType(), "kind");
    }
    if (t.hasExpression()) {
      c.setExpression(Expression40_N.convertExpression$1(t.getExpression()));
    }
  }
  for (let t of $J.iter(src.getRelatedAction())) {
    tgt.addRelatedAction(convertRelatedAction$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), "RequestOrchestration.action", "timing", tgt, tgt.getExtension());
  let participants = new $J.JList();
  let index = new $J.IdentityMap();
  for (let t of $J.iter(src.getParticipant())) {
    let p = $J.create('r6', 'RequestOrchestration.action.participant');
    p.setActor(Reference40_N.convertReference$1(t));
    groupIndex(t, p.getActor(), p, index);
    $J.m(participants, "add", p);
  }
  for (let ext of $J.iter(src.getExtension())) {
    if ($J.m(PARTICIPANT_URL, "equals", ext.getUrl())) {
      let p = $J.create('r6', 'RequestOrchestration.action.participant');
      CrossVersionDatatype40_N.populateDatatype(ext, p);
      groupIndex(ext, p, p, index);
      $J.m(participants, "add", p);
    }
  }
  if (!$J.m(index, "isEmpty")) {
    $J.m(participants, "sort", (a, b) => $J.Integer.compare($J.m(index, "getOrDefault", a, $J.Integer.MAX_VALUE), $J.m(index, "getOrDefault", b, $J.Integer.MAX_VALUE)));
  }
  $J.m(tgt.getParticipantList(), "addAll", participants);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasGroupingBehavior()) {
    toR6(src.getGroupingBehaviorElement(), tgt.getGroupingBehaviorElement(), src.fhirType(), "groupingBehavior");
  }
  if (src.hasSelectionBehavior()) {
    toR6(src.getSelectionBehaviorElement(), tgt.getSelectionBehaviorElement(), src.fhirType(), "selectionBehavior");
  }
  if (src.hasRequiredBehavior()) {
    toR6(src.getRequiredBehaviorElement(), tgt.getRequiredBehaviorElement(), src.fhirType(), "requiredBehavior");
  }
  if (src.hasPrecheckBehavior()) {
    toR6(src.getPrecheckBehaviorElement(), tgt.getPrecheckBehaviorElement(), src.fhirType(), "precheckBehavior");
  }
  if (src.hasCardinalityBehavior()) {
    toR6(src.getCardinalityBehaviorElement(), tgt.getCardinalityBehaviorElement(), src.fhirType(), "cardinalityBehavior");
  }
  if (src.hasResource()) {
    tgt.setResource(Reference40_N.convertReference$1(src.getResource()));
  }
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertAction$1(t));
  }
  return tgt;
}

function convertAction$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'RequestGroup.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, ACTION, tgt.getExtension(), "5.0", ACTION_V5);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, ACTION, tgt.getExtension(), "6.0", ACTION_V6);
  if (src.hasPrefix()) {
    tgt.setPrefixElement(String40_N.convertString$2(src.getPrefixElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(markdownToString(src.getDescriptionElement()));
  }
  if (src.hasTextEquivalent()) {
    tgt.setTextEquivalentElement(markdownToString(src.getTextEquivalentElement()));
  }
  if (src.hasPriority()) {
    toR4(src.getPriorityElement(), tgt.getPriorityElement(), src.fhirType(), "priority");
  }
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getDocumentationList())) {
    tgt.addDocumentation(RelatedArtifact40_N.convertRelatedArtifact$2(t));
  }
  for (let t of $J.iter(src.getConditionList())) {
    let c = tgt.addCondition();
    $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(t, c);
    if (t.hasKind()) {
      toR4(t.getKindElement(), c.getKindElement(), t.fhirType(), "kind");
    }
    if (t.hasExpression()) {
      c.setExpression(Expression40_N.convertExpression$3(t.getExpression()));
    }
  }
  for (let t of $J.iter(src.getRelatedActionList())) {
    tgt.addRelatedAction(convertRelatedAction$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), "RequestOrchestration.action", "timing", tgt, tgt.getExtension());
  let reordered = false;
  let other = false;
  for (let t of $J.iter(src.getParticipantList())) {
    if (isJustAnActorReference(t) && other) {
      reordered = true;
    }
    other = other || !isJustAnActorReference(t);
  }
  for (let i = 0; i < $J.m(src.getParticipantList(), "size"); i++) {
    let t = $J.m(src.getParticipantList(), "get", i);
    let e;
    if (isJustAnActorReference(t)) {
      e = Reference40_N.convertReference$2(t.getActorReference());
      tgt.addParticipant($J.cast(e, 'r4', 'Reference'));
    } else {
      e = CrossVersionDatatype40_N.convertToExtension(PARTICIPANT_URL, t);
      tgt.addExtension($J.cast(e, 'r4', 'Extension'));
    }
    if (reordered) {
      e.addExtension(VersionConvertorConstants.EXT_GROUP_INDEX, $J.prim('r4', 'integer', i));
    }
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasGroupingBehavior()) {
    toR4(src.getGroupingBehaviorElement(), tgt.getGroupingBehaviorElement(), src.fhirType(), "groupingBehavior");
  }
  if (src.hasSelectionBehavior()) {
    toR4(src.getSelectionBehaviorElement(), tgt.getSelectionBehaviorElement(), src.fhirType(), "selectionBehavior");
  }
  if (src.hasRequiredBehavior()) {
    toR4(src.getRequiredBehaviorElement(), tgt.getRequiredBehaviorElement(), src.fhirType(), "requiredBehavior");
  }
  if (src.hasPrecheckBehavior()) {
    toR4(src.getPrecheckBehaviorElement(), tgt.getPrecheckBehaviorElement(), src.fhirType(), "precheckBehavior");
  }
  if (src.hasCardinalityBehavior()) {
    toR4(src.getCardinalityBehaviorElement(), tgt.getCardinalityBehaviorElement(), src.fhirType(), "cardinalityBehavior");
  }
  if (src.hasResource()) {
    tgt.setResource(Reference40_N.convertReference$2(src.getResource()));
  }
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertAction$2(t));
  }
  return tgt;
}

function convertAction(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RequestGroup.action'))) {
    return convertAction$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RequestOrchestration.action'))) {
    return convertAction$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAction for ' + $J.describeArgs(a));
}
function groupIndex(src, copy, p, index) {
  let ext = src.getExtensionByUrl(VersionConvertorConstants.EXT_GROUP_INDEX);
  if ((ext != null) && ($J.isInstance(ext.getValue(), 'r4', 'IntegerType'))) {
    $J.m(index, "put", p, ($J.cast(ext.getValue(), 'r4', 'IntegerType')).getValue());
  }
  if ($J.isInstance(copy, 'r6', 'Element')) {
    $J.m((copy).getExtension(), "removeIf", (e) => $J.m(VersionConvertorConstants.EXT_GROUP_INDEX, "equals", e.getUrl()));
  }
}

function isJustAnActorReference(p) {
  return ((((((((p.hasActor() && ($J.isInstance(p.getActor(), 'r6', 'Reference'))) && !p.hasId()) && !p.hasExtension()) && !p.hasModifierExtension()) && !p.hasType()) && !p.hasTypeCanonical()) && !p.hasTypeReference()) && !p.hasRole()) && !p.hasFunction();
}

function convertRelatedAction$1(src) {
  let tgt = $J.create('r6', 'RequestOrchestration.action.relatedAction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(RELATED, "5.0", RELATED_V5));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, RELATED, "5.0", RELATED_V5);
  if (src.hasActionId()) {
    tgt.setTargetIdElement(Id40_N.convertId$1(src.getActionIdElement()));
  }
  if (src.hasRelationship()) {
    toR6(src.getRelationshipElement(), tgt.getRelationshipElement(), src.fhirType(), "relationship");
  }
  if (src.hasOffset()) {
    tgt.setOffset($J.context('40_N').getVersionConvertor_40_N().convertType(src.getOffset()));
  }
  return tgt;
}

function convertRelatedAction$2(src) {
  let tgt = $J.create('r4', 'RequestGroup.action.relatedAction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, RELATED, tgt.getExtension(), "5.0", RELATED_V5);
  if (src.hasTargetId()) {
    tgt.setActionIdElement(Id40_N.convertId$2(src.getTargetIdElement()));
  }
  if (src.hasRelationship()) {
    toR4(src.getRelationshipElement(), tgt.getRelationshipElement(), src.fhirType(), "relationship");
  }
  if (src.hasOffset()) {
    tgt.setOffset($J.context('40_N').getVersionConvertor_40_N().convertType(src.getOffset()));
  }
  return tgt;
}

function convertRelatedAction(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RequestGroup.action.relatedAction'))) {
    return convertRelatedAction$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RequestOrchestration.action.relatedAction'))) {
    return convertRelatedAction$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRelatedAction for ' + $J.describeArgs(a));
}
function markdownToString(src) {
  let tgt = $J.prim('r4', 'string', src.getValue());
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function toR6(src, tgt, path, name) {
  CrossVersionElements40_N.copyCodeToR6(src, tgt, $J.m(path, "replace", "RequestGroup", "RequestOrchestration"), name);
}

function toR4(src, tgt, path, name) {
  CrossVersionElements40_N.copyCodeToR4(src, tgt, path, name);
}

Object.assign(module.exports, {
  RO,
  ACTION,
  RELATED,
  RO_V5,
  ACTION_V5,
  ACTION_V6,
  RELATED_V5,
  PARTICIPANT_URL,
  convertRequestOrchestration,
  convertRequestOrchestration$1,
  convertRequestOrchestration$2,
  convertAction,
  convertAction$1,
  convertAction$2,
  groupIndex,
  isJustAnActorReference,
  convertRelatedAction,
  convertRelatedAction$1,
  convertRelatedAction$2,
  markdownToString,
  toR6,
  toR4
});
