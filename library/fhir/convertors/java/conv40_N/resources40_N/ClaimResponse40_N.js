//
// Generated from conv40_N/resources40_N/ClaimResponse40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Decimal40_N = require('../datatypes40_N/primitive40_N/Decimal40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Money40_N = require('../datatypes40_N/general40_N/Money40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const PositiveInt40_N = require('../datatypes40_N/primitive40_N/PositiveInt40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertClaimResponse$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ClaimResponse", "5.0", ["traceNumber", "decision", "event", "encounter", "diagnosisRelatedGroup"], CrossVersionElements40_N.urls("ClaimResponse", "6.0", ["statusReason", "supportingInfo"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "decision", "event", "encounter", "diagnosisRelatedGroup");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason", "supportingInfo");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertClaimResponseStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasSubType()) {
    tgt.setSubType(CodeableConcept40_N.convertCodeableConcept$1(src.getSubType()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasPatient()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getPatient()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$1(src.getInsurer()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference$1(src.getRequestor()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$1(src.getRequest()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR6Code(src.getOutcomeElement(), convertRemittanceOutcome$1(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$1(src.getDispositionElement()));
  }
  if (src.hasPreAuthRef()) {
    tgt.setPreAuthRefElement(String40_N.convertString$1(src.getPreAuthRefElement()));
  }
  if (src.hasPreAuthPeriod()) {
    tgt.setPreAuthPeriod(Period40_N.convertPeriod$1(src.getPreAuthPeriod()));
  }
  if (src.hasPayeeType()) {
    tgt.setPayeeType(CodeableConcept40_N.convertCodeableConcept$1(src.getPayeeType()));
  }
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertItemComponent$1(t));
  }
  for (let t of $J.iter(src.getAddItem())) {
    tgt.addAddItem(convertAddedItemComponent$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  for (let t of $J.iter(src.getTotal())) {
    tgt.addTotal(convertTotalComponent$1(t));
  }
  if (src.hasPayment()) {
    tgt.setPayment(convertPaymentComponent$1(src.getPayment()));
  }
  if (src.hasFundsReserve()) {
    tgt.setFundsReserve(CodeableConcept40_N.convertCodeableConcept$1(src.getFundsReserve()));
  }
  if (src.hasFormCode()) {
    tgt.setFormCode(CodeableConcept40_N.convertCodeableConcept$1(src.getFormCode()));
  }
  if (src.hasForm()) {
    tgt.setForm(Attachment40_N.convertAttachment$1(src.getForm()));
  }
  for (let t of $J.iter(src.getProcessNote())) {
    tgt.addProcessNote(convertNoteComponent$1(t));
  }
  for (let t of $J.iter(src.getCommunicationRequest())) {
    tgt.addCommunicationRequest(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(convertInsuranceComponent$1(t));
  }
  for (let t of $J.iter(src.getError())) {
    tgt.addError(convertErrorComponent$1(t));
  }
  return tgt;
}

function convertClaimResponse$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "decision", "event", "encounter", "diagnosisRelatedGroup");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason", "supportingInfo");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertClaimResponseStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasSubType()) {
    tgt.setSubType(CodeableConcept40_N.convertCodeableConcept$2(src.getSubType()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasSubject()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$2(src.getInsurer()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference$2(src.getRequestor()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$2(src.getRequest()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR4Code(src.getOutcomeElement(), convertRemittanceOutcome$2(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$2(src.getDispositionElement()));
  }
  if (src.hasPreAuthRef()) {
    tgt.setPreAuthRefElement(String40_N.convertString$2(src.getPreAuthRefElement()));
  }
  if (src.hasPreAuthPeriod()) {
    tgt.setPreAuthPeriod(Period40_N.convertPeriod$2(src.getPreAuthPeriod()));
  }
  if (src.hasPayeeType()) {
    tgt.setPayeeType(CodeableConcept40_N.convertCodeableConcept$2(src.getPayeeType()));
  }
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertItemComponent$2(t));
  }
  for (let t of $J.iter(src.getAddItemList())) {
    tgt.addAddItem(convertAddedItemComponent$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  for (let t of $J.iter(src.getTotalList())) {
    tgt.addTotal(convertTotalComponent$2(t));
  }
  if (src.hasPayment()) {
    tgt.setPayment(convertPaymentComponent$2(src.getPayment()));
  }
  if (src.hasFundsReserve()) {
    tgt.setFundsReserve(CodeableConcept40_N.convertCodeableConcept$2(src.getFundsReserve()));
  }
  if (src.hasFormCode()) {
    tgt.setFormCode(CodeableConcept40_N.convertCodeableConcept$2(src.getFormCode()));
  }
  if (src.hasForm()) {
    tgt.setForm(Attachment40_N.convertAttachment$2(src.getForm()));
  }
  for (let t of $J.iter(src.getProcessNoteList())) {
    tgt.addProcessNote(convertNoteComponent$2(t));
  }
  for (let t of $J.iter(src.getCommunicationRequestList())) {
    tgt.addCommunicationRequest(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(convertInsuranceComponent$2(t));
  }
  for (let t of $J.iter(src.getErrorList())) {
    tgt.addError(convertErrorComponent$2(t));
  }
  return tgt;
}

function convertClaimResponse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse'))) {
    return convertClaimResponse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse'))) {
    return convertClaimResponse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertClaimResponse for ' + $J.describeArgs(a));
}
function convertClaimResponseStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "draft":
        tgt.setValue("draft");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertClaimResponseStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ClaimResponse.ClaimResponseStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "draft":
        tgt.setValue("draft");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertClaimResponseStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertClaimResponseStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertClaimResponseStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertClaimResponseStatus for ' + $J.describeArgs(a));
}
function convertUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.Use');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "claim":
        tgt.setValue("claim");
        break;
      case "preauthorization":
        tgt.setValue("preauthorization");
        break;
      case "predetermination":
        tgt.setValue("predetermination");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ClaimResponse.Use');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "claim":
        tgt.setValue("claim");
        break;
      case "preauthorization":
        tgt.setValue("preauthorization");
        break;
      case "predetermination":
        tgt.setValue("predetermination");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUse for ' + $J.describeArgs(a));
}
function convertRemittanceOutcome$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ClaimProcessingCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "queued":
        tgt.setValue("queued");
        break;
      case "complete":
        tgt.setValue("complete");
        break;
      case "error":
        tgt.setValue("error");
        break;
      case "partial":
        tgt.setValue("partial");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRemittanceOutcome$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ClaimResponse.RemittanceOutcome');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "queued":
        tgt.setValue("queued");
        break;
      case "complete":
        tgt.setValue("complete");
        break;
      case "error":
        tgt.setValue("error");
        break;
      case "partial":
        tgt.setValue("partial");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRemittanceOutcome(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRemittanceOutcome$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRemittanceOutcome$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRemittanceOutcome for ' + $J.describeArgs(a));
}
function convertItemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.item", "5.0", ["traceNumber", "reviewOutcome"], CrossVersionElements40_N.urls("ClaimResponse.item", "6.0", ["informationSequence"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "reviewOutcome");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "informationSequence");
  if (src.hasItemSequence()) {
    tgt.setItemSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getItemSequenceElement()));
  }
  for (let t of $J.iter(src.getNoteNumber())) {
    $J.m(tgt.getNoteNumberList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail(convertItemDetailComponent$1(t));
  }
  return tgt;
}

function convertItemComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "reviewOutcome");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "informationSequence");
  if (src.hasItemSequence()) {
    tgt.setItemSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getItemSequenceElement()));
  }
  for (let t of $J.iter(src.getNoteNumberList())) {
    $J.m(tgt.getNoteNumber(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  for (let t of $J.iter(src.getDetailList())) {
    tgt.addDetail(convertItemDetailComponent$2(t));
  }
  return tgt;
}

function convertItemComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.item'))) {
    return convertItemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.item'))) {
    return convertItemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertItemComponent for ' + $J.describeArgs(a));
}
function convertAdjudicationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.item.adjudication');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.item.adjudication", "5.0", [], CrossVersionElements40_N.urls("ClaimResponse.item.adjudication", "6.0", ["decisionDate"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "decisionDate");
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$1(src.getReason()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$1(src.getAmount()));
  }
  if (src.hasValue()) {
    tgt.setQuantity(Decimal40_N.convertDecimalToQuantity(src.getValueElement(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ClaimResponse.item.adjudication.quantity"));
  }
  return tgt;
}

function convertAdjudicationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.item.adjudication');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "decisionDate");
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$2(src.getReason()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$2(src.getAmount()));
  }
  if (src.hasQuantity()) {
    tgt.setValueElement(Decimal40_N.convertQuantityToDecimal(src.getQuantity(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ClaimResponse.item.adjudication.quantity"));
  }
  return tgt;
}

function convertAdjudicationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.item.adjudication'))) {
    return convertAdjudicationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.item.adjudication'))) {
    return convertAdjudicationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAdjudicationComponent for ' + $J.describeArgs(a));
}
function convertItemDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.item.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.item.detail", "5.0", ["traceNumber", "reviewOutcome"], CrossVersionElements40_N.urls("ClaimResponse.item.detail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "reviewOutcome");
  if (src.hasDetailSequence()) {
    tgt.setDetailSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getDetailSequenceElement()));
  }
  for (let t of $J.iter(src.getNoteNumber())) {
    $J.m(tgt.getNoteNumberList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  for (let t of $J.iter(src.getSubDetail())) {
    tgt.addSubDetail(convertSubDetailComponent$1(t));
  }
  return tgt;
}

function convertItemDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.item.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "reviewOutcome");
  if (src.hasDetailSequence()) {
    tgt.setDetailSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getDetailSequenceElement()));
  }
  for (let t of $J.iter(src.getNoteNumberList())) {
    $J.m(tgt.getNoteNumber(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  for (let t of $J.iter(src.getSubDetailList())) {
    tgt.addSubDetail(convertSubDetailComponent$2(t));
  }
  return tgt;
}

function convertItemDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.item.detail'))) {
    return convertItemDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.item.detail'))) {
    return convertItemDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertItemDetailComponent for ' + $J.describeArgs(a));
}
function convertSubDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.item.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.item.detail.subDetail", "5.0", ["traceNumber", "reviewOutcome"], CrossVersionElements40_N.urls("ClaimResponse.item.detail.subDetail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "reviewOutcome");
  if (src.hasSubDetailSequence()) {
    tgt.setSubDetailSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSubDetailSequenceElement()));
  }
  for (let t of $J.iter(src.getNoteNumber())) {
    $J.m(tgt.getNoteNumberList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  return tgt;
}

function convertSubDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.item.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "reviewOutcome");
  if (src.hasSubDetailSequence()) {
    tgt.setSubDetailSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSubDetailSequenceElement()));
  }
  for (let t of $J.iter(src.getNoteNumberList())) {
    $J.m(tgt.getNoteNumber(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  return tgt;
}

function convertSubDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.item.detail.subDetail'))) {
    return convertSubDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.item.detail.subDetail'))) {
    return convertSubDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSubDetailComponent for ' + $J.describeArgs(a));
}
function convertAddedItemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.addItem');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.addItem", "5.0", ["traceNumber", "revenue", "productOrServiceEnd", "request", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ClaimResponse.addItem", "6.0", ["subject", "informationSequence", "category"], CrossVersionElements40_N.url("ClaimResponse.addItem", "5.0", "bodySite"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "revenue", "productOrServiceEnd", "request", "tax", "reviewOutcome");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subject", "informationSequence", "category");
  for (let t of $J.iter(src.getItemSequence())) {
    $J.m(tgt.getItemSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getDetailSequence())) {
    $J.m(tgt.getDetailSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getSubdetailSequence())) {
    $J.m(tgt.getSubdetailSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getProvider())) {
    tgt.addProvider(Reference40_N.convertReference$1(t));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$1(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getProgramCode())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$1(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$1(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$1(src.getNet()));
  }
  if (src.hasBodySite()) {
    tgt.getBodySiteFirstRep().addSite(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getBodySite()));
  }
  for (let t of $J.iter(src.getSubSite())) {
    tgt.getBodySiteFirstRep().addSubSite(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "ClaimResponse.addItem", "5.0", "bodySite");
  for (let t of $J.iter(src.getNoteNumber())) {
    $J.m(tgt.getNoteNumberList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail(convertAddedItemDetailComponent$1(t));
  }
  return tgt;
}

function convertAddedItemComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.addItem');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "revenue", "productOrServiceEnd", "request", "tax", "reviewOutcome");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "subject", "informationSequence", "category");
  for (let t of $J.iter(src.getItemSequenceList())) {
    $J.m(tgt.getItemSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getDetailSequenceList())) {
    $J.m(tgt.getDetailSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getSubdetailSequenceList())) {
    $J.m(tgt.getSubdetailSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getProviderList())) {
    tgt.addProvider(Reference40_N.convertReference$2(t));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$2(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getProgramCodeList())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$2(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$2(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$2(src.getNet()));
  }
  if ((((($J.m(src.getBodySiteList(), "size") === 1) && ($J.m(src.getBodySiteFirstRep().getSiteList(), "size") <= 1)) && !src.getBodySiteFirstRep().hasId()) && !src.getBodySiteFirstRep().hasExtension()) && !src.getBodySiteFirstRep().hasModifierExtension()) {
    if (src.getBodySiteFirstRep().hasSite()) {
      tgt.setBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getBodySiteFirstRep().getSiteFirstRep()));
    }
    for (let t of $J.iter(src.getBodySiteFirstRep().getSubSiteList())) {
      tgt.addSubSite(CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  } else {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "ClaimResponse.addItem", tgt.getExtension(), "5.0", "bodySite");
  }
  for (let t of $J.iter(src.getNoteNumberList())) {
    $J.m(tgt.getNoteNumber(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  for (let t of $J.iter(src.getDetailList())) {
    tgt.addDetail(convertAddedItemDetailComponent$2(t));
  }
  return tgt;
}

function convertAddedItemComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.addItem'))) {
    return convertAddedItemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.addItem'))) {
    return convertAddedItemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddedItemComponent for ' + $J.describeArgs(a));
}
function convertAddedItemDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.addItem.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.addItem.detail", "5.0", ["traceNumber", "revenue", "productOrServiceEnd", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ClaimResponse.addItem.detail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "revenue", "productOrServiceEnd", "tax", "reviewOutcome");
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$1(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$1(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$1(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$1(src.getNet()));
  }
  for (let t of $J.iter(src.getNoteNumber())) {
    $J.m(tgt.getNoteNumberList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  for (let t of $J.iter(src.getSubDetail())) {
    tgt.addSubDetail(convertAddedItemSubDetailComponent$1(t));
  }
  return tgt;
}

function convertAddedItemDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.addItem.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "revenue", "productOrServiceEnd", "tax", "reviewOutcome");
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$2(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$2(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$2(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$2(src.getNet()));
  }
  for (let t of $J.iter(src.getNoteNumberList())) {
    $J.m(tgt.getNoteNumber(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  for (let t of $J.iter(src.getSubDetailList())) {
    tgt.addSubDetail(convertAddedItemSubDetailComponent$2(t));
  }
  return tgt;
}

function convertAddedItemDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.addItem.detail'))) {
    return convertAddedItemDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.addItem.detail'))) {
    return convertAddedItemDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddedItemDetailComponent for ' + $J.describeArgs(a));
}
function convertAddedItemSubDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.addItem.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.addItem.detail.subDetail", "5.0", ["traceNumber", "revenue", "productOrServiceEnd", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ClaimResponse.addItem.detail.subDetail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "revenue", "productOrServiceEnd", "tax", "reviewOutcome");
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$1(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$1(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$1(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$1(src.getNet()));
  }
  for (let t of $J.iter(src.getNoteNumber())) {
    $J.m(tgt.getNoteNumberList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  return tgt;
}

function convertAddedItemSubDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.addItem.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "revenue", "productOrServiceEnd", "tax", "reviewOutcome");
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$2(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$2(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$2(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$2(src.getNet()));
  }
  for (let t of $J.iter(src.getNoteNumberList())) {
    $J.m(tgt.getNoteNumber(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  return tgt;
}

function convertAddedItemSubDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.addItem.detail.subDetail'))) {
    return convertAddedItemSubDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.addItem.detail.subDetail'))) {
    return convertAddedItemSubDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddedItemSubDetailComponent for ' + $J.describeArgs(a));
}
function convertTotalComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.total');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$1(src.getAmount()));
  }
  return tgt;
}

function convertTotalComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.total');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$2(src.getAmount()));
  }
  return tgt;
}

function convertTotalComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.total'))) {
    return convertTotalComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.total'))) {
    return convertTotalComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTotalComponent for ' + $J.describeArgs(a));
}
function convertPaymentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.payment');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasAdjustment()) {
    tgt.setAdjustment(Money40_N.convertMoney$1(src.getAdjustment()));
  }
  if (src.hasAdjustmentReason()) {
    tgt.setAdjustmentReason(CodeableConcept40_N.convertCodeableConcept$1(src.getAdjustmentReason()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$1(src.getDateElement()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$1(src.getAmount()));
  }
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  return tgt;
}

function convertPaymentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.payment');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasAdjustment()) {
    tgt.setAdjustment(Money40_N.convertMoney$2(src.getAdjustment()));
  }
  if (src.hasAdjustmentReason()) {
    tgt.setAdjustmentReason(CodeableConcept40_N.convertCodeableConcept$2(src.getAdjustmentReason()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$2(src.getDateElement()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$2(src.getAmount()));
  }
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifier()));
  }
  return tgt;
}

function convertPaymentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.payment'))) {
    return convertPaymentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.payment'))) {
    return convertPaymentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPaymentComponent for ' + $J.describeArgs(a));
}
function convertNoteComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.processNote');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.processNote", "5.0", [], CrossVersionElements40_N.urls("ClaimResponse.processNote", "6.0", ["class"], CrossVersionElements40_N.url("ClaimResponse.processNote", "5.0", "type"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "class");
  if (src.hasNumber()) {
    tgt.setNumberElement(PositiveInt40_N.convertPositiveInt$1(src.getNumberElement()));
  }
  if (src.hasType()) {
    let kept = CodeableConcept40_N.keptCodeableConcept(src.getTypeElement(), CrossVersionElements40_N.url("ClaimResponse.processNote", "5.0", "type"));
    if (kept != null) {
      tgt.setType(kept);
    } else {
      tgt.getType().addCoding().setSystem("http://hl7.org/fhir/note-type").setCode($J.m(src.getType(), "toCode"));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getTypeElement(), tgt.getType().getCodingFirstRep().getCodeElement());
    }
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertStringToMarkdown(src.getTextElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguage(CodeableConcept40_N.convertCodeableConcept$1(src.getLanguage()));
  }
  return tgt;
}

function convertNoteComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.processNote');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "class");
  if (src.hasNumber()) {
    tgt.setNumberElement(PositiveInt40_N.convertPositiveInt$2(src.getNumberElement()));
  }
  if (src.hasType()) {
    let noteType = null;
    for (let c of $J.iter(src.getType().getCodingList())) {
      if ((noteType == null) && $J.m("http://hl7.org/fhir/note-type", "equals", c.getSystem())) {
        noteType = c;
      }
    }
    if (noteType != null) {
      tgt.setType($J.enumFromCode('org.hl7.fhir.r4.model.Enumerations.NoteType', noteType.getCode()));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(noteType.getCodeElement(), tgt.getTypeElement());
    }
    let regen = null;
    if (tgt.hasType()) {
      regen = $J.create('r6', 'CodeableConcept');
      let code = $J.prim('r6', 'code', $J.m(tgt.getType(), "toCode"));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(tgt.getTypeElement(), code);
      regen.addCoding().setSystem("http://hl7.org/fhir/note-type").setCodeElement(code);
    }
    CodeableConcept40_N.keepCodeableConcept(src.getType(), tgt.getTypeElement(), regen, CrossVersionElements40_N.url("ClaimResponse.processNote", "5.0", "type"));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguage(CodeableConcept40_N.convertCodeableConcept$2(src.getLanguage()));
  }
  return tgt;
}

function convertNoteComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.processNote'))) {
    return convertNoteComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.processNote'))) {
    return convertNoteComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNoteComponent for ' + $J.describeArgs(a));
}
function convertInsuranceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$1(src.getFocalElement()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$1(src.getCoverage()));
  }
  if (src.hasBusinessArrangement()) {
    tgt.setBusinessArrangementElement(String40_N.convertString$1(src.getBusinessArrangementElement()));
  }
  if (src.hasClaimResponse()) {
    tgt.setClaimResponse(Reference40_N.convertReference$1(src.getClaimResponse()));
  }
  return tgt;
}

function convertInsuranceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$2(src.getFocalElement()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$2(src.getCoverage()));
  }
  if (src.hasBusinessArrangement()) {
    tgt.setBusinessArrangementElement(String40_N.convertString$2(src.getBusinessArrangementElement()));
  }
  if (src.hasClaimResponse()) {
    tgt.setClaimResponse(Reference40_N.convertReference$2(src.getClaimResponse()));
  }
  return tgt;
}

function convertInsuranceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.insurance'))) {
    return convertInsuranceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.insurance'))) {
    return convertInsuranceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInsuranceComponent for ' + $J.describeArgs(a));
}
function convertErrorComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ClaimResponse.error');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ClaimResponse.error", "5.0", ["expression"], CrossVersionElements40_N.urls("ClaimResponse.error", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "expression");
  if (src.hasItemSequence()) {
    tgt.setItemSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getItemSequenceElement()));
  }
  if (src.hasDetailSequence()) {
    tgt.setDetailSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getDetailSequenceElement()));
  }
  if (src.hasSubDetailSequence()) {
    tgt.setSubDetailSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSubDetailSequenceElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  return tgt;
}

function convertErrorComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ClaimResponse.error');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "expression");
  if (src.hasItemSequence()) {
    tgt.setItemSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getItemSequenceElement()));
  }
  if (src.hasDetailSequence()) {
    tgt.setDetailSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getDetailSequenceElement()));
  }
  if (src.hasSubDetailSequence()) {
    tgt.setSubDetailSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSubDetailSequenceElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  return tgt;
}

function convertErrorComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ClaimResponse.error'))) {
    return convertErrorComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ClaimResponse.error'))) {
    return convertErrorComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertErrorComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertClaimResponse,
  convertClaimResponse$1,
  convertClaimResponse$2,
  convertClaimResponseStatus,
  convertClaimResponseStatus$1,
  convertClaimResponseStatus$2,
  convertUse,
  convertUse$1,
  convertUse$2,
  convertRemittanceOutcome,
  convertRemittanceOutcome$1,
  convertRemittanceOutcome$2,
  convertItemComponent,
  convertItemComponent$1,
  convertItemComponent$2,
  convertAdjudicationComponent,
  convertAdjudicationComponent$1,
  convertAdjudicationComponent$2,
  convertItemDetailComponent,
  convertItemDetailComponent$1,
  convertItemDetailComponent$2,
  convertSubDetailComponent,
  convertSubDetailComponent$1,
  convertSubDetailComponent$2,
  convertAddedItemComponent,
  convertAddedItemComponent$1,
  convertAddedItemComponent$2,
  convertAddedItemDetailComponent,
  convertAddedItemDetailComponent$1,
  convertAddedItemDetailComponent$2,
  convertAddedItemSubDetailComponent,
  convertAddedItemSubDetailComponent$1,
  convertAddedItemSubDetailComponent$2,
  convertTotalComponent,
  convertTotalComponent$1,
  convertTotalComponent$2,
  convertPaymentComponent,
  convertPaymentComponent$1,
  convertPaymentComponent$2,
  convertNoteComponent,
  convertNoteComponent$1,
  convertNoteComponent$2,
  convertInsuranceComponent,
  convertInsuranceComponent$1,
  convertInsuranceComponent$2,
  convertErrorComponent,
  convertErrorComponent$1,
  convertErrorComponent$2
});
