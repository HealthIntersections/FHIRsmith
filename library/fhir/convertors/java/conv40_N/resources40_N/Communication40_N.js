//
// Generated from conv40_N/resources40_N/Communication40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const PAYLOAD_CONCEPT_URL = CrossVersionElements40_N.url("Communication.payload", "5.0", "content");

function convertCommunication$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Communication');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Communication", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getInResponseTo())) {
    tgt.addInResponseTo(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertCommunicationStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$1(src.getStatusReason()));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR6Code(src.getPriorityElement(), convertCommunicationPriority$1(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  for (let t of $J.iter(src.getMedium())) {
    tgt.addMedium(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasTopic()) {
    tgt.setTopic(CodeableConcept40_N.convertCodeableConcept$1(src.getTopic()));
  }
  for (let t of $J.iter(src.getAbout())) {
    tgt.addAbout(Reference40_N.convertReference$1(t));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasSent()) {
    tgt.setSentElement(DateTime40_N.convertDateTime$1(src.getSentElement()));
  }
  if (src.hasReceived()) {
    tgt.setReceivedElement(DateTime40_N.convertDateTime$1(src.getReceivedElement()));
  }
  for (let t of $J.iter(src.getRecipient())) {
    tgt.addRecipient(Reference40_N.convertReference$1(t));
  }
  if (src.hasSender()) {
    tgt.setSender(Reference40_N.convertReference$1(src.getSender()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getPayload())) {
    tgt.addPayload(convertCommunicationPayloadComponent$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertCommunication$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Communication');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Communication", "4.0", ["instantiatesCanonical", "instantiatesUri"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Communication", "instantiatesCanonical", "instantiatesUri");
  for (let t of $J.iter(src.getIdentifierList())) {
    $J.m(tgt.getIdentifier(), "add", Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getInResponseToList())) {
    tgt.addInResponseTo(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertCommunicationStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.setStatusReason(CodeableConcept40_N.convertCodeableConcept$2(src.getStatusReason()));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR4Code(src.getPriorityElement(), convertCommunicationPriority$2(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  for (let t of $J.iter(src.getMediumList())) {
    tgt.addMedium(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasTopic()) {
    tgt.setTopic(CodeableConcept40_N.convertCodeableConcept$2(src.getTopic()));
  }
  for (let t of $J.iter(src.getAboutList())) {
    tgt.addAbout(Reference40_N.convertReference$2(t));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasSent()) {
    tgt.setSentElement(DateTime40_N.convertDateTime$2(src.getSentElement()));
  }
  if (src.hasReceived()) {
    tgt.setReceivedElement(DateTime40_N.convertDateTime$2(src.getReceivedElement()));
  }
  for (let t of $J.iter(src.getRecipientList())) {
    tgt.addRecipient(Reference40_N.convertReference$2(t));
  }
  if (src.hasSender()) {
    tgt.setSender(Reference40_N.convertReference$2(src.getSender()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getPayloadList())) {
    tgt.addPayload(convertCommunicationPayloadComponent$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertCommunication(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Communication'))) {
    return convertCommunication$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Communication'))) {
    return convertCommunication$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCommunication for ' + $J.describeArgs(a));
}
function convertCommunicationStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.EventStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preparation":
        tgt.setValue("preparation");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCommunicationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Communication.CommunicationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preparation":
        tgt.setValue("preparation");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "not-done":
        tgt.setValue("not-done");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "stopped":
        tgt.setValue("stopped");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCommunicationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCommunicationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCommunicationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCommunicationStatus for ' + $J.describeArgs(a));
}
function convertCommunicationPriority$1(src) {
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

function convertCommunicationPriority$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Communication.CommunicationPriority');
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

function convertCommunicationPriority(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCommunicationPriority$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCommunicationPriority$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCommunicationPriority for ' + $J.describeArgs(a));
}
function convertCommunicationPayloadComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Communication.payload');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasContent()) {
    if (($J.isInstance(src.getContent(), 'r4', 'StringType')) && src.getContent().hasExtension(PAYLOAD_CONCEPT_URL)) {
      let tgtc = CodeableConcept40_N.convertStringToCodeableConcept(src.getContentStringType(), PAYLOAD_CONCEPT_URL);
      $J.m(tgtc.getExtension(), "removeIf", (e) => $J.m(PAYLOAD_CONCEPT_URL, "equals", e.getUrl()));
      tgt.setContent(tgtc);
    } else if ($J.isInstance(src.getContent(), 'r4', 'StringType')) {
      tgt.setContent(String40_N.convertString$1(src.getContentStringType()));
    } else {
      CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "content", tgt, tgt.getExtension());
    }
  }
  return tgt;
}

function convertCommunicationPayloadComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Communication.payload');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasContent()) {
    if (src.hasContentCodeableConcept()) {
      let tgts = $J.prim('r4', 'string');
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getContent(), tgts);
      tgts.setValue(src.getContentCodeableConcept().getText());
      tgts.addExtension(PAYLOAD_CONCEPT_URL, CodeableConcept40_N.convertCodeableConcept$2(src.getContentCodeableConcept()));
      tgt.setContent(tgts);
    } else {
      CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "content", tgt, tgt.getExtension());
    }
  }
  return tgt;
}

function convertCommunicationPayloadComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Communication.payload'))) {
    return convertCommunicationPayloadComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Communication.payload'))) {
    return convertCommunicationPayloadComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCommunicationPayloadComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  PAYLOAD_CONCEPT_URL,
  convertCommunication,
  convertCommunication$1,
  convertCommunication$2,
  convertCommunicationStatus,
  convertCommunicationStatus$1,
  convertCommunicationStatus$2,
  convertCommunicationPriority,
  convertCommunicationPriority$1,
  convertCommunicationPriority$2,
  convertCommunicationPayloadComponent,
  convertCommunicationPayloadComponent$1,
  convertCommunicationPayloadComponent$2
});
