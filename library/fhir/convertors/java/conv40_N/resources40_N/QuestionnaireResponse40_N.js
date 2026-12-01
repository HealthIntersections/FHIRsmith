//
// Generated from conv40_N/resources40_N/QuestionnaireResponse40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');


function convertQuestionnaireResponse$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'QuestionnaireResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasIdentifier()) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "identifier", tgt.getExtension());
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  if (src.hasQuestionnaire()) {
    tgt.setQuestionnaireElement(Canonical40_N.convertCanonical$1(src.getQuestionnaireElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertQuestionnaireResponseStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasAuthored()) {
    tgt.setAuthoredElement(DateTime40_N.convertDateTime$1(src.getAuthoredElement()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$1(src.getAuthor()));
  }
  if (src.hasSource()) {
    tgt.setSource(Reference40_N.convertReference$1(src.getSource()));
  }
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertQuestionnaireResponseItemComponent$1(t));
  }
  return tgt;
}

function convertQuestionnaireResponse$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'QuestionnaireResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifierFirstRep()));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "identifier", tgt.getExtension());
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  if (src.hasQuestionnaire()) {
    tgt.setQuestionnaireElement(Canonical40_N.convertCanonical$2(src.getQuestionnaireElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertQuestionnaireResponseStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasAuthored()) {
    tgt.setAuthoredElement(DateTime40_N.convertDateTime$2(src.getAuthoredElement()));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$2(src.getAuthor()));
  }
  if (src.hasSource()) {
    tgt.setSource(Reference40_N.convertReference$2(src.getSource()));
  }
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertQuestionnaireResponseItemComponent$2(t));
  }
  return tgt;
}

function convertQuestionnaireResponse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'QuestionnaireResponse'))) {
    return convertQuestionnaireResponse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'QuestionnaireResponse'))) {
    return convertQuestionnaireResponse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireResponse for ' + $J.describeArgs(a));
}
function convertQuestionnaireResponseStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.QuestionnaireResponse.QuestionnaireResponseStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "amended":
        tgt.setValue("amended");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertQuestionnaireResponseStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.QuestionnaireResponse.QuestionnaireResponseStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "amended":
        tgt.setValue("amended");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertQuestionnaireResponseStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertQuestionnaireResponseStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertQuestionnaireResponseStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireResponseStatus for ' + $J.describeArgs(a));
}
function convertQuestionnaireResponseItemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'QuestionnaireResponse.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLinkId()) {
    tgt.setLinkIdElement(String40_N.convertString$1(src.getLinkIdElement()));
  }
  if (src.hasDefinition()) {
    $J.m(tgt.getDefinitionList(), "add", Uri40_N.convertUri$1(src.getDefinitionElement()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "definition", tgt.getExtension());
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$1(src.getTextElement()));
  }
  for (let t of $J.iter(src.getAnswer())) {
    tgt.addAnswer(convertQuestionnaireResponseItemAnswerComponent$1(t));
  }
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertQuestionnaireResponseItemComponent$1(t));
  }
  return tgt;
}

function convertQuestionnaireResponseItemComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'QuestionnaireResponse.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLinkId()) {
    tgt.setLinkIdElement(String40_N.convertString$2(src.getLinkIdElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Uri40_N.convertUri$2($J.m(src.getDefinitionList(), "get", 0)));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "definition", tgt.getExtension());
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  for (let t of $J.iter(src.getAnswerList())) {
    tgt.addAnswer(convertQuestionnaireResponseItemAnswerComponent$2(t));
  }
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertQuestionnaireResponseItemComponent$2(t));
  }
  return tgt;
}

function convertQuestionnaireResponseItemComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'QuestionnaireResponse.item'))) {
    return convertQuestionnaireResponseItemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'QuestionnaireResponse.item'))) {
    return convertQuestionnaireResponseItemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireResponseItemComponent for ' + $J.describeArgs(a));
}
function convertQuestionnaireResponseItemAnswerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'QuestionnaireResponse.item.answer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertQuestionnaireResponseItemComponent$1(t));
  }
  return tgt;
}

function convertQuestionnaireResponseItemAnswerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'QuestionnaireResponse.item.answer');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertQuestionnaireResponseItemComponent$2(t));
  }
  return tgt;
}

function convertQuestionnaireResponseItemAnswerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'QuestionnaireResponse.item.answer'))) {
    return convertQuestionnaireResponseItemAnswerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'QuestionnaireResponse.item.answer'))) {
    return convertQuestionnaireResponseItemAnswerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireResponseItemAnswerComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertQuestionnaireResponse,
  convertQuestionnaireResponse$1,
  convertQuestionnaireResponse$2,
  convertQuestionnaireResponseStatus,
  convertQuestionnaireResponseStatus$1,
  convertQuestionnaireResponseStatus$2,
  convertQuestionnaireResponseItemComponent,
  convertQuestionnaireResponseItemComponent$1,
  convertQuestionnaireResponseItemComponent$2,
  convertQuestionnaireResponseItemAnswerComponent,
  convertQuestionnaireResponseItemAnswerComponent$1,
  convertQuestionnaireResponseItemAnswerComponent$2
});
