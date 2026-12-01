//
// Generated from conv40_N/resources40_N/ExplanationOfBenefit40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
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
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertExplanationOfBenefit$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ExplanationOfBenefit", tgt.getExtension(), "originalPrescription");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit", "5.0", ["traceNumber", "event", "encounter", "decision", "diagnosisRelatedGroup", "patientPaid"], CrossVersionElements40_N.urls("ExplanationOfBenefit", "6.0", ["statusReason"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "event", "encounter", "decision", "diagnosisRelatedGroup", "patientPaid");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertExplanationOfBenefitStatus$1(src.getStatusElement()), src.fhirType(), "status"));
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
  if (src.hasBillablePeriod()) {
    tgt.setBillablePeriod(Period40_N.convertPeriod$1(src.getBillablePeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasEnterer()) {
    tgt.setEnterer(Reference40_N.convertReference$1(src.getEnterer()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$1(src.getInsurer()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$1(src.getPriority()));
  }
  if (src.hasFundsReserveRequested()) {
    tgt.setFundsReserveRequested(CodeableConcept40_N.convertCodeableConcept$1(src.getFundsReserveRequested()));
  }
  if (src.hasFundsReserve()) {
    tgt.setFundsReserve(CodeableConcept40_N.convertCodeableConcept$1(src.getFundsReserve()));
  }
  for (let t of $J.iter(src.getRelated())) {
    tgt.addRelated(convertRelatedClaimComponent$1(t));
  }
  if (src.hasPrescription()) {
    tgt.setRequest(Reference40_N.convertReference$1(src.getPrescription()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(convertPayeeComponent$1(src.getPayee()));
  }
  if (src.hasReferral()) {
    tgt.setReferral(Reference40_N.convertReference$1(src.getReferral()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$1(src.getFacility()));
  }
  if (src.hasClaim()) {
    tgt.setClaim(Reference40_N.convertReference$1(src.getClaim()));
  }
  if (src.hasClaimResponse()) {
    tgt.setClaimResponse(Reference40_N.convertReference$1(src.getClaimResponse()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR6Code(src.getOutcomeElement(), convertRemittanceOutcome$1(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$1(src.getDispositionElement()));
  }
  for (let t of $J.iter(src.getPreAuthRef())) {
    $J.m(tgt.getPreAuthRefList(), "add", String40_N.convertString$1(t));
  }
  for (let t of $J.iter(src.getPreAuthRefPeriod())) {
    tgt.addPreAuthRefPeriod(Period40_N.convertPeriod$1(t));
  }
  for (let t of $J.iter(src.getCareTeam())) {
    tgt.addCareTeam(convertCareTeamComponent$1(t));
  }
  for (let t of $J.iter(src.getSupportingInfo())) {
    tgt.addSupportingInfo(convertSupportingInformationComponent$1(t));
  }
  for (let t of $J.iter(src.getDiagnosis())) {
    tgt.addDiagnosis(convertDiagnosisComponent$1(t));
  }
  for (let t of $J.iter(src.getProcedure())) {
    tgt.addProcedure(convertProcedureComponent$1(t));
  }
  if (src.hasPrecedence()) {
    tgt.setPrecedenceElement(PositiveInt40_N.convertPositiveInt$1(src.getPrecedenceElement()));
  }
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(convertInsuranceComponent$1(t));
  }
  if (src.hasAccident()) {
    tgt.setAccident(convertAccidentComponent$1(src.getAccident()));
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
  if (src.hasFormCode()) {
    tgt.setFormCode(CodeableConcept40_N.convertCodeableConcept$1(src.getFormCode()));
  }
  if (src.hasForm()) {
    tgt.setForm(Attachment40_N.convertAttachment$1(src.getForm()));
  }
  for (let t of $J.iter(src.getProcessNote())) {
    tgt.addProcessNote(convertNoteComponent$1(t));
  }
  if (src.hasBenefitPeriod()) {
    tgt.setBenefitPeriod(Period40_N.convertPeriod$1(src.getBenefitPeriod()));
  }
  for (let t of $J.iter(src.getBenefitBalance())) {
    tgt.addBenefitBalance(convertBenefitBalanceComponent$1(t));
  }
  return tgt;
}

function convertExplanationOfBenefit$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit", "4.0", ["originalPrescription"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ExplanationOfBenefit", "originalPrescription");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "event", "encounter", "decision", "diagnosisRelatedGroup", "patientPaid");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertExplanationOfBenefitStatus$2(src.getStatusElement()), src.fhirType(), "status"));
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
  if (src.hasBillablePeriod()) {
    tgt.setBillablePeriod(Period40_N.convertPeriod$2(src.getBillablePeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasEnterer()) {
    tgt.setEnterer(Reference40_N.convertReference$2(src.getEnterer()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$2(src.getInsurer()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getProvider()));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$2(src.getPriority()));
  }
  if (src.hasFundsReserveRequested()) {
    tgt.setFundsReserveRequested(CodeableConcept40_N.convertCodeableConcept$2(src.getFundsReserveRequested()));
  }
  if (src.hasFundsReserve()) {
    tgt.setFundsReserve(CodeableConcept40_N.convertCodeableConcept$2(src.getFundsReserve()));
  }
  for (let t of $J.iter(src.getRelatedList())) {
    tgt.addRelated(convertRelatedClaimComponent$2(t));
  }
  if (src.hasRequest()) {
    tgt.setPrescription(Reference40_N.convertReference$2(src.getRequest()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(convertPayeeComponent$2(src.getPayee()));
  }
  if (src.hasReferral()) {
    tgt.setReferral(Reference40_N.convertReference$2(src.getReferral()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$2(src.getFacility()));
  }
  if (src.hasClaim()) {
    tgt.setClaim(Reference40_N.convertReference$2(src.getClaim()));
  }
  if (src.hasClaimResponse()) {
    tgt.setClaimResponse(Reference40_N.convertReference$2(src.getClaimResponse()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR4Code(src.getOutcomeElement(), convertRemittanceOutcome$2(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$2(src.getDispositionElement()));
  }
  for (let t of $J.iter(src.getPreAuthRefList())) {
    $J.m(tgt.getPreAuthRef(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getPreAuthRefPeriodList())) {
    tgt.addPreAuthRefPeriod(Period40_N.convertPeriod$2(t));
  }
  for (let t of $J.iter(src.getCareTeamList())) {
    tgt.addCareTeam(convertCareTeamComponent$2(t));
  }
  for (let t of $J.iter(src.getSupportingInfoList())) {
    tgt.addSupportingInfo(convertSupportingInformationComponent$2(t));
  }
  for (let t of $J.iter(src.getDiagnosisList())) {
    tgt.addDiagnosis(convertDiagnosisComponent$2(t));
  }
  for (let t of $J.iter(src.getProcedureList())) {
    tgt.addProcedure(convertProcedureComponent$2(t));
  }
  if (src.hasPrecedence()) {
    tgt.setPrecedenceElement(PositiveInt40_N.convertPositiveInt$2(src.getPrecedenceElement()));
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(convertInsuranceComponent$2(t));
  }
  if (src.hasAccident()) {
    tgt.setAccident(convertAccidentComponent$2(src.getAccident()));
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
  if (src.hasFormCode()) {
    tgt.setFormCode(CodeableConcept40_N.convertCodeableConcept$2(src.getFormCode()));
  }
  if (src.hasForm()) {
    tgt.setForm(Attachment40_N.convertAttachment$2(src.getForm()));
  }
  for (let t of $J.iter(src.getProcessNoteList())) {
    tgt.addProcessNote(convertNoteComponent$2(t));
  }
  if (src.hasBenefitPeriod()) {
    tgt.setBenefitPeriod(Period40_N.convertPeriod$2(src.getBenefitPeriod()));
  }
  for (let t of $J.iter(src.getBenefitBalanceList())) {
    tgt.addBenefitBalance(convertBenefitBalanceComponent$2(t));
  }
  return tgt;
}

function convertExplanationOfBenefit(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit'))) {
    return convertExplanationOfBenefit$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit'))) {
    return convertExplanationOfBenefit$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExplanationOfBenefit for ' + $J.describeArgs(a));
}
function convertExplanationOfBenefitStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ExplanationOfBenefit.ExplanationOfBenefitStatus');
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

function convertExplanationOfBenefitStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ExplanationOfBenefit.ExplanationOfBenefitStatus');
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

function convertExplanationOfBenefitStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertExplanationOfBenefitStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertExplanationOfBenefitStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExplanationOfBenefitStatus for ' + $J.describeArgs(a));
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
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ExplanationOfBenefit.Use');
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
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ExplanationOfBenefit.RemittanceOutcome');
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
function convertRelatedClaimComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.related');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasClaim()) {
    tgt.setClaim(Reference40_N.convertReference$1(src.getClaim()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$1(src.getRelationship()));
  }
  if (src.hasReference()) {
    tgt.setReference(Identifier40_N.convertIdentifier$1(src.getReference()));
  }
  return tgt;
}

function convertRelatedClaimComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.related');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasClaim()) {
    tgt.setClaim(Reference40_N.convertReference$2(src.getClaim()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$2(src.getRelationship()));
  }
  if (src.hasReference()) {
    tgt.setReference(Identifier40_N.convertIdentifier$2(src.getReference()));
  }
  return tgt;
}

function convertRelatedClaimComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.related'))) {
    return convertRelatedClaimComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.related'))) {
    return convertRelatedClaimComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRelatedClaimComponent for ' + $J.describeArgs(a));
}
function convertPayeeComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.payee');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$1(src.getParty()));
  }
  return tgt;
}

function convertPayeeComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.payee');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$2(src.getParty()));
  }
  return tgt;
}

function convertPayeeComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.payee'))) {
    return convertPayeeComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.payee'))) {
    return convertPayeeComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPayeeComponent for ' + $J.describeArgs(a));
}
function convertCareTeamComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.careTeam');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ExplanationOfBenefit.careTeam", tgt.getExtension(), "responsible");
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept$1(src.getRole()));
  }
  if (src.hasQualification()) {
    tgt.setSpecialty(CodeableConcept40_N.convertCodeableConcept$1(src.getQualification()));
  }
  return tgt;
}

function convertCareTeamComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.careTeam');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.careTeam", "4.0", ["responsible"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ExplanationOfBenefit.careTeam", "responsible");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getProvider()));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept$2(src.getRole()));
  }
  if (src.hasSpecialty()) {
    tgt.setQualification(CodeableConcept40_N.convertCodeableConcept$2(src.getSpecialty()));
  }
  return tgt;
}

function convertCareTeamComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.careTeam'))) {
    return convertCareTeamComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.careTeam'))) {
    return convertCareTeamComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCareTeamComponent for ' + $J.describeArgs(a));
}
function convertSupportingInformationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.supportingInfo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.supportingInfo", "5.0", [], CrossVersionElements40_N.urls("ExplanationOfBenefit.supportingInfo", "6.0", ["subCategory"], VersionConvertorConstants.EXT_EOB_SUPPORTINGINFO_TIMING)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subCategory");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasTimingDateType()) {
    tgt.setTiming(Date40_N.convertDatetoDateTime$1(src.getTimingDateType()));
  } else {
    CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "timing", tgt, tgt.getExtension());
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_EOB_SUPPORTINGINFO_TIMING)) {
    tgt.setTiming($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_EOB_SUPPORTINGINFO_TIMING).getValue()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasReason()) {
    tgt.setReason(Coding40_N.convertCoding$1(src.getReason()));
  }
  return tgt;
}

function convertSupportingInformationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.supportingInfo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "subCategory");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasTiming()) {
    if (($J.isInstance(src.getTiming(), 'r6', 'DateTimeType')) && !$J.m(src.getTiming().primitiveValue(), "contains", "T")) {
      tgt.setTiming(Date40_N.convertDateTimeToDate$1($J.cast(src.getTiming(), 'r6', 'DateTimeType')));
    } else if ($J.isInstance(src.getTiming(), 'r6', 'Period')) {
      tgt.setTiming($J.context('40_N').getVersionConvertor_40_N().convertType(src.getTiming()));
    } else {
      tgt.addExtension(VersionConvertorConstants.EXT_EOB_SUPPORTINGINFO_TIMING, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getTiming()));
    }
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasReason()) {
    tgt.setReason(Coding40_N.convertCoding$2(src.getReason()));
  }
  return tgt;
}

function convertSupportingInformationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.supportingInfo'))) {
    return convertSupportingInformationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.supportingInfo'))) {
    return convertSupportingInformationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSupportingInformationComponent for ' + $J.describeArgs(a));
}
function convertDiagnosisComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.diagnosis');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ExplanationOfBenefit.diagnosis", tgt.getExtension(), "packageCode");
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasDiagnosis()) {
    tgt.setDiagnosis(CodeableConcept40_N.convertChoiceToCodeableReference(src.getDiagnosis()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasOnAdmission()) {
    tgt.setOnAdmission(CodeableConcept40_N.convertCodeableConcept$1(src.getOnAdmission()));
  }
  return tgt;
}

function convertDiagnosisComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.diagnosis", "4.0", ["packageCode"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ExplanationOfBenefit.diagnosis", "packageCode");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasDiagnosis()) {
    tgt.setDiagnosis(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getDiagnosis()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasOnAdmission()) {
    tgt.setOnAdmission(CodeableConcept40_N.convertCodeableConcept$2(src.getOnAdmission()));
  }
  return tgt;
}

function convertDiagnosisComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.diagnosis'))) {
    return convertDiagnosisComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.diagnosis'))) {
    return convertDiagnosisComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosisComponent for ' + $J.describeArgs(a));
}
function convertProcedureComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.procedure');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasProcedure()) {
    tgt.setProcedure(CodeableConcept40_N.convertChoiceToCodeableReference(src.getProcedure()));
  }
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertProcedureComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.procedure');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasProcedure()) {
    tgt.setProcedure(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getProcedure()));
  }
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertProcedureComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.procedure'))) {
    return convertProcedureComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.procedure'))) {
    return convertProcedureComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProcedureComponent for ' + $J.describeArgs(a));
}
function convertInsuranceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$1(src.getFocalElement()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$1(src.getCoverage()));
  }
  for (let t of $J.iter(src.getPreAuthRef())) {
    $J.m(tgt.getPreAuthRefList(), "add", String40_N.convertString$1(t));
  }
  return tgt;
}

function convertInsuranceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$2(src.getFocalElement()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$2(src.getCoverage()));
  }
  for (let t of $J.iter(src.getPreAuthRefList())) {
    $J.m(tgt.getPreAuthRef(), "add", String40_N.convertString$2(t));
  }
  return tgt;
}

function convertInsuranceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.insurance'))) {
    return convertInsuranceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.insurance'))) {
    return convertInsuranceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInsuranceComponent for ' + $J.describeArgs(a));
}
function convertAccidentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.accident');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$1(src.getDateElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  return tgt;
}

function convertAccidentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.accident');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$2(src.getDateElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  return tgt;
}

function convertAccidentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.accident'))) {
    return convertAccidentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.accident'))) {
    return convertAccidentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAccidentComponent for ' + $J.describeArgs(a));
}
function convertItemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.item", "5.0", ["traceNumber", "productOrServiceEnd", "request", "patientPaid", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ExplanationOfBenefit.item", "6.0", ["subject"], CrossVersionElements40_N.url("ExplanationOfBenefit.item", "5.0", "bodySite"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "productOrServiceEnd", "request", "patientPaid", "tax", "reviewOutcome");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subject");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getCareTeamSequence())) {
    $J.m(tgt.getCareTeamSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getDiagnosisSequence())) {
    $J.m(tgt.getDiagnosisSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getProcedureSequence())) {
    $J.m(tgt.getProcedureSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getInformationSequence())) {
    $J.m(tgt.getInformationSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$1(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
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
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
  }
  if (src.hasBodySite()) {
    tgt.getBodySiteFirstRep().addSite(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getBodySite()));
  }
  for (let t of $J.iter(src.getSubSite())) {
    tgt.getBodySiteFirstRep().addSubSite(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "ExplanationOfBenefit.item", "5.0", "bodySite");
  for (let t of $J.iter(src.getEncounter())) {
    tgt.addEncounter(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getNoteNumber())) {
    $J.m(tgt.getNoteNumberList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getAdjudication())) {
    tgt.addAdjudication(convertAdjudicationComponent$1(t));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail(convertDetailComponent$1(t));
  }
  return tgt;
}

function convertItemComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "productOrServiceEnd", "request", "patientPaid", "tax", "reviewOutcome");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "subject");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getCareTeamSequenceList())) {
    $J.m(tgt.getCareTeamSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getDiagnosisSequenceList())) {
    $J.m(tgt.getDiagnosisSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getProcedureSequenceList())) {
    $J.m(tgt.getProcedureSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getInformationSequenceList())) {
    $J.m(tgt.getInformationSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$2(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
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
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
  }
  if ((((($J.m(src.getBodySiteList(), "size") === 1) && ($J.m(src.getBodySiteFirstRep().getSiteList(), "size") <= 1)) && !src.getBodySiteFirstRep().hasId()) && !src.getBodySiteFirstRep().hasExtension()) && !src.getBodySiteFirstRep().hasModifierExtension()) {
    if (src.getBodySiteFirstRep().hasSite()) {
      tgt.setBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getBodySiteFirstRep().getSiteFirstRep()));
    }
    for (let t of $J.iter(src.getBodySiteFirstRep().getSubSiteList())) {
      tgt.addSubSite(CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  } else {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "ExplanationOfBenefit.item", tgt.getExtension(), "5.0", "bodySite");
  }
  for (let t of $J.iter(src.getEncounterList())) {
    tgt.addEncounter(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getNoteNumberList())) {
    $J.m(tgt.getNoteNumber(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getAdjudicationList())) {
    tgt.addAdjudication(convertAdjudicationComponent$2(t));
  }
  for (let t of $J.iter(src.getDetailList())) {
    tgt.addDetail(convertDetailComponent$2(t));
  }
  return tgt;
}

function convertItemComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.item'))) {
    return convertItemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.item'))) {
    return convertItemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertItemComponent for ' + $J.describeArgs(a));
}
function convertAdjudicationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.item.adjudication');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.item.adjudication", "5.0", [], CrossVersionElements40_N.urls("ExplanationOfBenefit.item.adjudication", "6.0", ["decisionDate"])));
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
    tgt.setQuantity(Decimal40_N.convertDecimalToQuantity(src.getValueElement(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExplanationOfBenefit.item.adjudication.quantity"));
  }
  return tgt;
}

function convertAdjudicationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.item.adjudication');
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
    tgt.setValueElement(Decimal40_N.convertQuantityToDecimal(src.getQuantity(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExplanationOfBenefit.item.adjudication.quantity"));
  }
  return tgt;
}

function convertAdjudicationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.item.adjudication'))) {
    return convertAdjudicationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.item.adjudication'))) {
    return convertAdjudicationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAdjudicationComponent for ' + $J.describeArgs(a));
}
function convertDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.item.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.item.detail", "5.0", ["traceNumber", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ExplanationOfBenefit.item.detail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$1(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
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
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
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

function convertDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.item.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$2(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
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
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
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

function convertDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.item.detail'))) {
    return convertDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.item.detail'))) {
    return convertDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetailComponent for ' + $J.describeArgs(a));
}
function convertSubDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.item.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.item.detail.subDetail", "5.0", ["traceNumber", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ExplanationOfBenefit.item.detail.subDetail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$1(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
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
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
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
  let tgt = $J.create('r4', 'ExplanationOfBenefit.item.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$2(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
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
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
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
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.item.detail.subDetail'))) {
    return convertSubDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.item.detail.subDetail'))) {
    return convertSubDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSubDetailComponent for ' + $J.describeArgs(a));
}
function convertAddedItemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.addItem');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.addItem", "5.0", ["traceNumber", "revenue", "productOrServiceEnd", "request", "patientPaid", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ExplanationOfBenefit.addItem", "6.0", ["subject", "informationSequence", "category"], CrossVersionElements40_N.url("ExplanationOfBenefit.addItem", "5.0", "bodySite"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "revenue", "productOrServiceEnd", "request", "patientPaid", "tax", "reviewOutcome");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subject", "informationSequence", "category");
  for (let t of $J.iter(src.getItemSequence())) {
    $J.m(tgt.getItemSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getDetailSequence())) {
    $J.m(tgt.getDetailSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getSubDetailSequence())) {
    $J.m(tgt.getSubDetailSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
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
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "ExplanationOfBenefit.addItem", "5.0", "bodySite");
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
  let tgt = $J.create('r4', 'ExplanationOfBenefit.addItem');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "revenue", "productOrServiceEnd", "request", "patientPaid", "tax", "reviewOutcome");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "subject", "informationSequence", "category");
  for (let t of $J.iter(src.getItemSequenceList())) {
    $J.m(tgt.getItemSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getDetailSequenceList())) {
    $J.m(tgt.getDetailSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getSubDetailSequenceList())) {
    $J.m(tgt.getSubDetailSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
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
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "ExplanationOfBenefit.addItem", tgt.getExtension(), "5.0", "bodySite");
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
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.addItem'))) {
    return convertAddedItemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.addItem'))) {
    return convertAddedItemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddedItemComponent for ' + $J.describeArgs(a));
}
function convertAddedItemDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.addItem.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.addItem.detail", "5.0", ["traceNumber", "revenue", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ExplanationOfBenefit.addItem.detail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "revenue", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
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
    tgt.addSubDetail(convertAddedItemDetailSubDetailComponent$1(t));
  }
  return tgt;
}

function convertAddedItemDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.addItem.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "revenue", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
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
    tgt.addSubDetail(convertAddedItemDetailSubDetailComponent$2(t));
  }
  return tgt;
}

function convertAddedItemDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.addItem.detail'))) {
    return convertAddedItemDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.addItem.detail'))) {
    return convertAddedItemDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddedItemDetailComponent for ' + $J.describeArgs(a));
}
function convertAddedItemDetailSubDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.addItem.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.addItem.detail.subDetail", "5.0", ["traceNumber", "revenue", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome"], CrossVersionElements40_N.urls("ExplanationOfBenefit.addItem.detail.subDetail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "revenue", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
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

function convertAddedItemDetailSubDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.addItem.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "revenue", "productOrServiceEnd", "patientPaid", "tax", "reviewOutcome");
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

function convertAddedItemDetailSubDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.addItem.detail.subDetail'))) {
    return convertAddedItemDetailSubDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.addItem.detail.subDetail'))) {
    return convertAddedItemDetailSubDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddedItemDetailSubDetailComponent for ' + $J.describeArgs(a));
}
function convertTotalComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.total');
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
  let tgt = $J.create('r4', 'ExplanationOfBenefit.total');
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
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.total'))) {
    return convertTotalComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.total'))) {
    return convertTotalComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTotalComponent for ' + $J.describeArgs(a));
}
function convertPaymentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.payment');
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
  let tgt = $J.create('r4', 'ExplanationOfBenefit.payment');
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
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.payment'))) {
    return convertPaymentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.payment'))) {
    return convertPaymentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPaymentComponent for ' + $J.describeArgs(a));
}
function convertNoteComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.processNote');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("ExplanationOfBenefit.processNote", "5.0", [], CrossVersionElements40_N.urls("ExplanationOfBenefit.processNote", "6.0", ["class"], CrossVersionElements40_N.url("ExplanationOfBenefit.processNote", "5.0", "type"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "class");
  if (src.hasNumber()) {
    tgt.setNumberElement(PositiveInt40_N.convertPositiveInt$1(src.getNumberElement()));
  }
  if (src.hasType()) {
    let kept = CodeableConcept40_N.keptCodeableConcept(src.getTypeElement(), CrossVersionElements40_N.url("ExplanationOfBenefit.processNote", "5.0", "type"));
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
  let tgt = $J.create('r4', 'ExplanationOfBenefit.processNote');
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
    CodeableConcept40_N.keepCodeableConcept(src.getType(), tgt.getTypeElement(), regen, CrossVersionElements40_N.url("ExplanationOfBenefit.processNote", "5.0", "type"));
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
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.processNote'))) {
    return convertNoteComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.processNote'))) {
    return convertNoteComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNoteComponent for ' + $J.describeArgs(a));
}
function convertBenefitBalanceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.benefitBalance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasExcluded()) {
    tgt.setExcludedElement(Boolean40_N.convertBoolean$1(src.getExcludedElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasNetwork()) {
    tgt.setNetwork(CodeableConcept40_N.convertCodeableConcept$1(src.getNetwork()));
  }
  if (src.hasUnit()) {
    tgt.setUnit(CodeableConcept40_N.convertCodeableConcept$1(src.getUnit()));
  }
  if (src.hasTerm()) {
    tgt.setTerm(CodeableConcept40_N.convertCodeableConcept$1(src.getTerm()));
  }
  for (let t of $J.iter(src.getFinancial())) {
    tgt.addFinancial(convertBenefitComponent$1(t));
  }
  return tgt;
}

function convertBenefitBalanceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.benefitBalance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasExcluded()) {
    tgt.setExcludedElement(Boolean40_N.convertBoolean$2(src.getExcludedElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasNetwork()) {
    tgt.setNetwork(CodeableConcept40_N.convertCodeableConcept$2(src.getNetwork()));
  }
  if (src.hasUnit()) {
    tgt.setUnit(CodeableConcept40_N.convertCodeableConcept$2(src.getUnit()));
  }
  if (src.hasTerm()) {
    tgt.setTerm(CodeableConcept40_N.convertCodeableConcept$2(src.getTerm()));
  }
  for (let t of $J.iter(src.getFinancialList())) {
    tgt.addFinancial(convertBenefitComponent$2(t));
  }
  return tgt;
}

function convertBenefitBalanceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.benefitBalance'))) {
    return convertBenefitBalanceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.benefitBalance'))) {
    return convertBenefitBalanceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBenefitBalanceComponent for ' + $J.describeArgs(a));
}
function convertBenefitComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExplanationOfBenefit.benefitBalance.financial');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "allowed", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "used", tgt, tgt.getExtension());
  return tgt;
}

function convertBenefitComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExplanationOfBenefit.benefitBalance.financial');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "allowed", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "used", tgt, tgt.getExtension());
  return tgt;
}

function convertBenefitComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExplanationOfBenefit.benefitBalance.financial'))) {
    return convertBenefitComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExplanationOfBenefit.benefitBalance.financial'))) {
    return convertBenefitComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBenefitComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertExplanationOfBenefit,
  convertExplanationOfBenefit$1,
  convertExplanationOfBenefit$2,
  convertExplanationOfBenefitStatus,
  convertExplanationOfBenefitStatus$1,
  convertExplanationOfBenefitStatus$2,
  convertUse,
  convertUse$1,
  convertUse$2,
  convertRemittanceOutcome,
  convertRemittanceOutcome$1,
  convertRemittanceOutcome$2,
  convertRelatedClaimComponent,
  convertRelatedClaimComponent$1,
  convertRelatedClaimComponent$2,
  convertPayeeComponent,
  convertPayeeComponent$1,
  convertPayeeComponent$2,
  convertCareTeamComponent,
  convertCareTeamComponent$1,
  convertCareTeamComponent$2,
  convertSupportingInformationComponent,
  convertSupportingInformationComponent$1,
  convertSupportingInformationComponent$2,
  convertDiagnosisComponent,
  convertDiagnosisComponent$1,
  convertDiagnosisComponent$2,
  convertProcedureComponent,
  convertProcedureComponent$1,
  convertProcedureComponent$2,
  convertInsuranceComponent,
  convertInsuranceComponent$1,
  convertInsuranceComponent$2,
  convertAccidentComponent,
  convertAccidentComponent$1,
  convertAccidentComponent$2,
  convertItemComponent,
  convertItemComponent$1,
  convertItemComponent$2,
  convertAdjudicationComponent,
  convertAdjudicationComponent$1,
  convertAdjudicationComponent$2,
  convertDetailComponent,
  convertDetailComponent$1,
  convertDetailComponent$2,
  convertSubDetailComponent,
  convertSubDetailComponent$1,
  convertSubDetailComponent$2,
  convertAddedItemComponent,
  convertAddedItemComponent$1,
  convertAddedItemComponent$2,
  convertAddedItemDetailComponent,
  convertAddedItemDetailComponent$1,
  convertAddedItemDetailComponent$2,
  convertAddedItemDetailSubDetailComponent,
  convertAddedItemDetailSubDetailComponent$1,
  convertAddedItemDetailSubDetailComponent$2,
  convertTotalComponent,
  convertTotalComponent$1,
  convertTotalComponent$2,
  convertPaymentComponent,
  convertPaymentComponent$1,
  convertPaymentComponent$2,
  convertNoteComponent,
  convertNoteComponent$1,
  convertNoteComponent$2,
  convertBenefitBalanceComponent,
  convertBenefitBalanceComponent$1,
  convertBenefitBalanceComponent$2,
  convertBenefitComponent,
  convertBenefitComponent$1,
  convertBenefitComponent$2
});
