//
// Generated from conv40_N/resources40_N/DeviceRequest40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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


function convertDeviceRequest$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DeviceRequest", "5.0", ["doNotPerform", "quantity", "asNeeded", "asNeededFor"], CrossVersionElements40_N.urls("DeviceRequest", "6.0", ["location"], CrossVersionElements40_N.url("DeviceRequest", "6.0", "product"))));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "DeviceRequest", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "doNotPerform", "quantity", "asNeeded", "asNeededFor");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "location");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getPriorRequest())) {
    tgt.addReplaces(Reference40_N.convertReference$1(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$1(src.getGroupIdentifier()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertDeviceRequestStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR6Code(src.getIntentElement(), convertRequestIntent$1(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR6Code(src.getPriorityElement(), convertRequestPriority$1(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasCodeCodeableConcept()) {
    tgt.setProduct(CodeableConcept40_N.convertCodeableConcept$1(src.getCodeCodeableConcept()));
  } else if (src.hasCodeReference()) {
    tgt.setProduct(Reference40_N.convertReference$1(src.getCodeReference()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "product");
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(convertDeviceRequestParameterComponent$1(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$1(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$1(src.getRequester()));
  }
  if (src.hasPerformerType()) {
    tgt.getPerformer().setConcept(CodeableConcept40_N.convertCodeableConcept$1(src.getPerformerType()));
  }
  if (src.hasPerformer()) {
    tgt.getPerformer().setReference(Reference40_N.convertReference$1(src.getPerformer()));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getSupportingInfo())) {
    tgt.addSupportingInfo(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getRelevantHistory())) {
    tgt.addRelevantHistory(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertDeviceRequest$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DeviceRequest", "4.0", ["instantiatesCanonical", "instantiatesUri"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "DeviceRequest", "instantiatesCanonical", "instantiatesUri");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "doNotPerform", "quantity", "asNeeded", "asNeededFor");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "location");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getReplacesList())) {
    tgt.addPriorRequest(Reference40_N.convertReference$2(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$2(src.getGroupIdentifier()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertDeviceRequestStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR4Code(src.getIntentElement(), convertRequestIntent$2(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR4Code(src.getPriorityElement(), convertRequestPriority$2(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasProductCodeableConcept()) {
    tgt.setCode($J.context('40_N').getVersionConvertor_40_N().convertType(src.getProductCodeableConcept()));
  } else if (src.hasProductReference()) {
    tgt.setCode($J.context('40_N').getVersionConvertor_40_N().convertType(src.getProductReference()));
  } else if (src.hasProduct()) {
    tgt.addExtension(CrossVersionElements40_N.url("DeviceRequest", "6.0", "product"), $J.context('40_N').getVersionConvertor_40_N().convertType(src.getProduct()));
  }
  for (let t of $J.iter(src.getParameterList())) {
    tgt.addParameter(convertDeviceRequestParameterComponent$2(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$2(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$2(src.getRequester()));
  }
  if (src.hasPerformer() && src.getPerformer().hasConcept()) {
    tgt.setPerformerType(CodeableConcept40_N.convertCodeableConcept$2(src.getPerformer().getConcept()));
  }
  if (src.hasPerformer() && src.getPerformer().hasReference()) {
    tgt.setPerformer(Reference40_N.convertReference$2(src.getPerformer().getReference()));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getSupportingInfoList())) {
    tgt.addSupportingInfo(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getRelevantHistoryList())) {
    tgt.addRelevantHistory(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertDeviceRequest(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceRequest'))) {
    return convertDeviceRequest$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceRequest'))) {
    return convertDeviceRequest$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceRequest for ' + $J.describeArgs(a));
}
function convertDeviceRequestStatus$1(src) {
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

function convertDeviceRequestStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceRequest.DeviceRequestStatus');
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

function convertDeviceRequestStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDeviceRequestStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDeviceRequestStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceRequestStatus for ' + $J.describeArgs(a));
}
function convertRequestIntent$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "directive":
        tgt.setValue("directive");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRequestIntent$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceRequest.RequestIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "directive":
        tgt.setValue("directive");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRequestIntent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRequestIntent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRequestIntent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRequestIntent for ' + $J.describeArgs(a));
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
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceRequest.RequestPriority');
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
function convertDeviceRequestParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceRequest.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceRequestParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceRequest.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceRequestParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceRequest.parameter'))) {
    return convertDeviceRequestParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceRequest.parameter'))) {
    return convertDeviceRequestParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceRequestParameterComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertDeviceRequest,
  convertDeviceRequest$1,
  convertDeviceRequest$2,
  convertDeviceRequestStatus,
  convertDeviceRequestStatus$1,
  convertDeviceRequestStatus$2,
  convertRequestIntent,
  convertRequestIntent$1,
  convertRequestIntent$2,
  convertRequestPriority,
  convertRequestPriority$1,
  convertRequestPriority$2,
  convertDeviceRequestParameterComponent,
  convertDeviceRequestParameterComponent$1,
  convertDeviceRequestParameterComponent$2
});
