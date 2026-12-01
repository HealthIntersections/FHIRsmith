//
// Generated from conv40_N/resources40_N/CommunicationRequest40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertCommunicationRequest$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CommunicationRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("CommunicationRequest", "5.0", ["intent", "informationProvider"], CrossVersionElements40_N.urls("CommunicationRequest", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "intent");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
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
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertCommunicationRequestStatus$1(src.getStatusElement()), src.fhirType(), "status"));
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
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean$1(src.getDoNotPerformElement()));
  }
  for (let t of $J.iter(src.getMedium())) {
    tgt.addMedium(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  for (let t of $J.iter(src.getAbout())) {
    tgt.addAbout(Reference40_N.convertReference$1(t));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  for (let t of $J.iter(src.getPayload())) {
    tgt.addPayload(convertCommunicationRequestPayloadComponent$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$1(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$1(src.getRequester()));
  }
  for (let t of $J.iter(src.getRecipient())) {
    tgt.addRecipient(Reference40_N.convertReference$1(t));
  }
  if (src.hasSender()) {
    tgt.addInformationProvider(Reference40_N.convertReference$1(src.getSender()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "informationProvider");
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertCommunicationRequest$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CommunicationRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "intent");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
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
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertCommunicationRequestStatus$2(src.getStatusElement()), src.fhirType(), "status"));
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
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean$2(src.getDoNotPerformElement()));
  }
  for (let t of $J.iter(src.getMediumList())) {
    tgt.addMedium(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  for (let t of $J.iter(src.getAboutList())) {
    tgt.addAbout(Reference40_N.convertReference$2(t));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  for (let t of $J.iter(src.getPayloadList())) {
    tgt.addPayload(convertCommunicationRequestPayloadComponent$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$2(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$2(src.getRequester()));
  }
  for (let t of $J.iter(src.getRecipientList())) {
    tgt.addRecipient(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getInformationProviderList())) {
    if (!tgt.hasSender()) {
      tgt.setSender(Reference40_N.convertReference$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("CommunicationRequest", "5.0", "informationProvider"), Reference40_N.convertReference$2(t));
    }
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertCommunicationRequest(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CommunicationRequest'))) {
    return convertCommunicationRequest$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CommunicationRequest'))) {
    return convertCommunicationRequest$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCommunicationRequest for ' + $J.describeArgs(a));
}
function convertCommunicationRequestStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "revoked":
        tgt.setValue("revoked");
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

function convertCommunicationRequestStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CommunicationRequest.CommunicationRequestStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "revoked":
        tgt.setValue("revoked");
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

function convertCommunicationRequestStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCommunicationRequestStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCommunicationRequestStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCommunicationRequestStatus for ' + $J.describeArgs(a));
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
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CommunicationRequest.CommunicationPriority');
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
function convertCommunicationRequestPayloadComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CommunicationRequest.payload');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if ($J.Extensions.hasExtension(src, VersionConvertorConstants.EXT_PAYLOAD_CONTENT)) {
    let e = $J.Extensions.getExtension(src, VersionConvertorConstants.EXT_PAYLOAD_CONTENT);
    tgt.setContent($J.context('40_N').getVersionConvertor_40_N().convertType(e.getValue()));
    $J.Extensions.removeExtension(tgt, VersionConvertorConstants.EXT_PAYLOAD_CONTENT);
  } else if (src.hasContent()) {
    let content = src.getContent();
    tgt.setContent($J.context('40_N').getVersionConvertor_40_N().convertType(content));
  }
  return tgt;
}

function convertCommunicationRequestPayloadComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CommunicationRequest.payload');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasContent()) {
    let content = src.getContent();
    if ($J.isInstance(content, 'r6', 'CodeableConcept')) {
      let code = $J.cast(content, 'r6', 'CodeableConcept');
      if (code.hasText()) {
        tgt.setContent($J.prim('r4', 'string', code.getText()));
      }
      let e = $J.construct('r4', 'Extension', null, VersionConvertorConstants.EXT_PAYLOAD_CONTENT);
      e.setValue($J.context('40_N').getVersionConvertor_40_N().convertType(code));
      tgt.addExtension(e);
    } else {
      tgt.setContent($J.context('40_N').getVersionConvertor_40_N().convertType(content));
    }
  }
  return tgt;
}

function convertCommunicationRequestPayloadComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CommunicationRequest.payload'))) {
    return convertCommunicationRequestPayloadComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CommunicationRequest.payload'))) {
    return convertCommunicationRequestPayloadComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCommunicationRequestPayloadComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCommunicationRequest,
  convertCommunicationRequest$1,
  convertCommunicationRequest$2,
  convertCommunicationRequestStatus,
  convertCommunicationRequestStatus$1,
  convertCommunicationRequestStatus$2,
  convertCommunicationPriority,
  convertCommunicationPriority$1,
  convertCommunicationPriority$2,
  convertCommunicationRequestPayloadComponent,
  convertCommunicationRequestPayloadComponent$1,
  convertCommunicationRequestPayloadComponent$2
});
