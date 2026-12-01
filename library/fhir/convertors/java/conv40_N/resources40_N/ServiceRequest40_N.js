//
// Generated from conv40_N/resources40_N/ServiceRequest40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertServiceRequest$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ServiceRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ServiceRequest", "5.0", ["focus"], CrossVersionElements40_N.urls("ServiceRequest", "6.0", ["statusReason"], CrossVersionElements40_N.url("ServiceRequest", "5.0", "orderDetail"), CrossVersionElements40_N.url("ServiceRequest", "5.0", "supportingInfo"), CrossVersionElements40_N.url("ServiceRequest", "5.0", "patientInstruction"), CrossVersionElements40_N.url("ServiceRequest", "5.0", "asNeeded"), VersionConvertorConstants.EXT_SERVICEREQUEST_AS_NEEDED_FOR)));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ServiceRequest", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri", "specimen");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "focus");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getReplaces())) {
    tgt.addReplaces(Reference40_N.convertReference$1(t));
  }
  if (src.hasRequisition()) {
    tgt.setRequisition(Identifier40_N.convertIdentifier$1(src.getRequisition()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertServiceRequestStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR6Code(src.getIntentElement(), convertServiceRequestIntent$1(src.getIntentElement()), src.fhirType(), "intent"));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR6Code(src.getPriorityElement(), convertServiceRequestPriority$1(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean$1(src.getDoNotPerformElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getCode()));
  }
  for (let t of $J.iter(src.getOrderDetail())) {
    tgt.addOrderDetail().addParameter().setValue(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "orderDetail");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "quantity", tgt, tgt.getExtension());
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasAsNeededBooleanType()) {
    tgt.setAsNeededElement(Boolean40_N.convertBoolean$1(src.getAsNeededBooleanType()));
  } else if (src.hasAsNeededCodeableConcept()) {
    tgt.addAsNeededFor(CodeableConcept40_N.convertCodeableConcept$1(src.getAsNeededCodeableConcept()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "asNeeded");
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_SERVICEREQUEST_AS_NEEDED_FOR))) {
    tgt.addAsNeededFor(CodeableConcept40_N.convertCodeableConcept$1($J.cast(ext.getValue(), 'r4', 'CodeableConcept')));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$1(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$1(src.getRequester()));
  }
  if (src.hasPerformerType()) {
    tgt.setPerformerType(CodeableConcept40_N.convertCodeableConcept$1(src.getPerformerType()));
  }
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addPerformer(Reference40_N.convertReference$1(t));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getLocationCode(), src.getLocationReference(), tgt.getLocationList());
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getSupportingInfo())) {
    tgt.addSupportingInfo(Reference40_N.convertReferenceToCodeableReference(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "supportingInfo");
  for (let t of $J.iter(src.getBodySite())) {
    tgt.addBodyStructure(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  if (src.hasPatientInstruction()) {
    tgt.addPatientInstruction().setInstruction(String40_N.convertStringToMarkdown(src.getPatientInstructionElement()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "patientInstruction");
  for (let t of $J.iter(src.getRelevantHistory())) {
    tgt.addRelevantHistory(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertServiceRequest$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ServiceRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ServiceRequest", "4.0", ["instantiatesCanonical", "instantiatesUri", "specimen"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ServiceRequest", "instantiatesCanonical", "instantiatesUri", "specimen");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "focus");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getReplacesList())) {
    tgt.addReplaces(Reference40_N.convertReference$2(t));
  }
  if (src.hasRequisition()) {
    tgt.setRequisition(Identifier40_N.convertIdentifier$2(src.getRequisition()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertServiceRequestStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR4Code(src.getIntentElement(), convertServiceRequestIntent$2(src.getIntentElement()), src.fhirType(), "intent"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR4Code(src.getPriorityElement(), convertServiceRequestPriority$2(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean$2(src.getDoNotPerformElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getCode()));
  }
  for (let t of $J.iter(src.getOrderDetailList())) {
    if (isSimpleOrderDetail(t)) {
      tgt.addOrderDetail(CodeableConcept40_N.convertCodeableConcept$2(t.getParameterFirstRep().getValueCodeableConcept()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("ServiceRequest", "5.0", "orderDetail"), t));
    }
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "quantity", tgt, tgt.getExtension());
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "occurrence", tgt, tgt.getExtension());
  if (src.hasAsNeededFor()) {
    tgt.setAsNeeded(CodeableConcept40_N.convertCodeableConcept$2($J.m(src.getAsNeededForList(), "get", 0)));
    for (let i = 1; i < $J.m(src.getAsNeededForList(), "size"); i++) {
      tgt.addExtension(VersionConvertorConstants.EXT_SERVICEREQUEST_AS_NEEDED_FOR, CodeableConcept40_N.convertCodeableConcept$2($J.m(src.getAsNeededForList(), "get", i)));
    }
    if (src.hasAsNeededElement()) {
      tgt.addExtension(CrossVersionElements40_N.url("ServiceRequest", "5.0", "asNeeded"), Boolean40_N.convertBoolean$2(src.getAsNeededElement()));
    }
  } else if (src.hasAsNeeded()) {
    tgt.setAsNeeded(Boolean40_N.convertBoolean$2(src.getAsNeededElement()));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$2(src.getAuthoredOnElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$2(src.getRequester()));
  }
  if (src.hasPerformerType()) {
    tgt.setPerformerType(CodeableConcept40_N.convertCodeableConcept$2(src.getPerformerType()));
  }
  for (let t of $J.iter(src.getPerformerList())) {
    tgt.addPerformer(Reference40_N.convertReference$2(t));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getLocationList(), tgt.getLocationCode(), tgt.getLocationReference());
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getSupportingInfoList())) {
    if (((t.hasReference() && !t.hasConcept()) && !t.hasId()) && !t.hasExtension()) {
      tgt.addSupportingInfo(Reference40_N.convertReference$2(t.getReference()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("ServiceRequest", "5.0", "supportingInfo"), t));
    }
  }
  for (let t of $J.iter(src.getBodyStructureList())) {
    tgt.addBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getPatientInstructionList())) {
    if ((((!tgt.hasPatientInstruction() && t.hasInstructionMarkdownType()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      tgt.setPatientInstructionElement(String40_N.convertString$2(t.getInstructionMarkdownType()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("ServiceRequest", "5.0", "patientInstruction"), t));
    }
  }
  for (let t of $J.iter(src.getRelevantHistoryList())) {
    tgt.addRelevantHistory(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertServiceRequest(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ServiceRequest'))) {
    return convertServiceRequest$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ServiceRequest'))) {
    return convertServiceRequest$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertServiceRequest for ' + $J.describeArgs(a));
}
function convertServiceRequestStatus$1(src) {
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

function convertServiceRequestStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ServiceRequest.ServiceRequestStatus');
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

function convertServiceRequestStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertServiceRequestStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertServiceRequestStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertServiceRequestStatus for ' + $J.describeArgs(a));
}
function convertServiceRequestIntent$1(src) {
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

function convertServiceRequestIntent$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ServiceRequest.ServiceRequestIntent');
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

function convertServiceRequestIntent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertServiceRequestIntent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertServiceRequestIntent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertServiceRequestIntent for ' + $J.describeArgs(a));
}
function convertServiceRequestPriority$1(src) {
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

function convertServiceRequestPriority$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ServiceRequest.ServiceRequestPriority');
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

function convertServiceRequestPriority(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertServiceRequestPriority$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertServiceRequestPriority$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertServiceRequestPriority for ' + $J.describeArgs(a));
}
function isSimpleOrderDetail(t) {
  return ((((((((!t.hasId() && !t.hasExtension()) && !t.hasModifierExtension()) && !t.hasParameterFocus()) && ($J.m(t.getParameterList(), "size") === 1)) && t.getParameterFirstRep().hasValueCodeableConcept()) && !t.getParameterFirstRep().hasCode()) && !t.getParameterFirstRep().hasId()) && !t.getParameterFirstRep().hasExtension()) && !t.getParameterFirstRep().hasModifierExtension();
}

Object.assign(module.exports, {
  convertServiceRequest,
  convertServiceRequest$1,
  convertServiceRequest$2,
  convertServiceRequestStatus,
  convertServiceRequestStatus$1,
  convertServiceRequestStatus$2,
  convertServiceRequestIntent,
  convertServiceRequestIntent$1,
  convertServiceRequestIntent$2,
  convertServiceRequestPriority,
  convertServiceRequestPriority$1,
  convertServiceRequestPriority$2,
  isSimpleOrderDetail
});
