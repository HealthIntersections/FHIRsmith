//
// Generated from conv40_N/resources40_N/CoverageEligibilityResponse40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');

const STATUS_REASON_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-CoverageEligibilityResponse.statusReason";

function convertCoverageEligibilityResponse$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, STATUS_REASON_EXTENSION_URL, CrossVersionElements40_N.url("CoverageEligibilityResponse", "5.0", "event"));
  for (let t of $J.iter(src.getIdentifier())) {
    $J.m(tgt.getIdentifierList(), "add", Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasExtension(STATUS_REASON_EXTENSION_URL)) {
    tgt.setStatusReasonElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(STATUS_REASON_EXTENSION_URL).getValue(), 'r4', 'StringType')));
  }
  for (let t of $J.iter(src.getPurpose())) {
    $J.m(tgt.getPurposeList(), "add", convertEligibilityResponsePurpose$1(t));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$1(src.getPatient()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "event");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference$1(src.getRequestor()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$1(src.getRequest()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR6Code(src.getOutcomeElement(), convertEligibilityOutcome$1(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$1(src.getDispositionElement()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$1(src.getInsurer()));
  }
  for (let t of $J.iter(src.getInsurance())) {
    $J.m(tgt.getInsuranceList(), "add", convertInsuranceComponent$1(t));
  }
  if (src.hasPreAuthRef()) {
    tgt.setPreAuthRefElement(String40_N.convertString$1(src.getPreAuthRefElement()));
  }
  if (src.hasForm()) {
    tgt.setForm(CodeableConcept40_N.convertCodeableConcept$1(src.getForm()));
  }
  for (let t of $J.iter(src.getError())) {
    $J.m(tgt.getErrorList(), "add", convertErrorsComponent$1(t));
  }
  return tgt;
}

function convertCoverageEligibilityResponse$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityResponse');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifierList())) {
    $J.m(tgt.getIdentifier(), "add", Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.addExtension(STATUS_REASON_EXTENSION_URL, String40_N.convertString$2(src.getStatusReasonElement()));
  }
  for (let t of $J.iter(src.getPurposeList())) {
    $J.m(tgt.getPurpose(), "add", convertEligibilityResponsePurpose$2(t));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getPatient()));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "event");
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference$2(src.getRequestor()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$2(src.getRequest()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR4Code(src.getOutcomeElement(), convertEligibilityOutcome$2(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$2(src.getDispositionElement()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$2(src.getInsurer()));
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    $J.m(tgt.getInsurance(), "add", convertInsuranceComponent$2(t));
  }
  if (src.hasPreAuthRef()) {
    tgt.setPreAuthRefElement(String40_N.convertString$2(src.getPreAuthRefElement()));
  }
  if (src.hasForm()) {
    tgt.setForm(CodeableConcept40_N.convertCodeableConcept$2(src.getForm()));
  }
  for (let t of $J.iter(src.getErrorList())) {
    $J.m(tgt.getError(), "add", convertErrorsComponent$2(t));
  }
  return tgt;
}

function convertCoverageEligibilityResponse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityResponse'))) {
    return convertCoverageEligibilityResponse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityResponse'))) {
    return convertCoverageEligibilityResponse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCoverageEligibilityResponse for ' + $J.describeArgs(a));
}
function convertInsuranceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityResponse.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$1(src.getCoverage()));
  }
  if (src.hasInforce()) {
    tgt.setInforceElement(Boolean40_N.convertBoolean$1(src.getInforceElement()));
  }
  if (src.hasBenefitPeriod()) {
    tgt.setBenefitPeriod(Period40_N.convertPeriod$1(src.getBenefitPeriod()));
  }
  for (let t of $J.iter(src.getItem())) {
    $J.m(tgt.getItemList(), "add", convertItemsComponent$1(t));
  }
  return tgt;
}

function convertInsuranceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityResponse.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$2(src.getCoverage()));
  }
  if (src.hasInforce()) {
    tgt.setInforceElement(Boolean40_N.convertBoolean$2(src.getInforceElement()));
  }
  if (src.hasBenefitPeriod()) {
    tgt.setBenefitPeriod(Period40_N.convertPeriod$2(src.getBenefitPeriod()));
  }
  for (let t of $J.iter(src.getItemList())) {
    $J.m(tgt.getItem(), "add", convertItemsComponent$2(t));
  }
  return tgt;
}

function convertInsuranceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityResponse.insurance'))) {
    return convertInsuranceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityResponse.insurance'))) {
    return convertInsuranceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInsuranceComponent for ' + $J.describeArgs(a));
}
function convertItemsComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityResponse.insurance.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$1(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    $J.m(tgt.getModifierList(), "add", CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasExcluded()) {
    tgt.setExcludedElement(Boolean40_N.convertBoolean$1(src.getExcludedElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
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
  for (let t of $J.iter(src.getBenefit())) {
    $J.m(tgt.getBenefitList(), "add", convertBenefitComponent$1(t));
  }
  if (src.hasAuthorizationRequired()) {
    tgt.setAuthorizationRequiredElement(Boolean40_N.convertBoolean$1(src.getAuthorizationRequiredElement()));
  }
  for (let t of $J.iter(src.getAuthorizationSupporting())) {
    $J.m(tgt.getAuthorizationSupportingList(), "add", CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasAuthorizationUrl()) {
    tgt.setAuthorizationUrlElement(Uri40_N.convertUri$1(src.getAuthorizationUrlElement()));
  }
  return tgt;
}

function convertItemsComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityResponse.insurance.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$2(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    $J.m(tgt.getModifier(), "add", CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getProvider()));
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
  for (let t of $J.iter(src.getBenefitList())) {
    $J.m(tgt.getBenefit(), "add", convertBenefitComponent$2(t));
  }
  if (src.hasAuthorizationRequired()) {
    tgt.setAuthorizationRequiredElement(Boolean40_N.convertBoolean$2(src.getAuthorizationRequiredElement()));
  }
  for (let t of $J.iter(src.getAuthorizationSupportingList())) {
    $J.m(tgt.getAuthorizationSupporting(), "add", CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasAuthorizationUrl()) {
    tgt.setAuthorizationUrlElement(Uri40_N.convertUri$2(src.getAuthorizationUrlElement()));
  }
  return tgt;
}

function convertItemsComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityResponse.insurance.item'))) {
    return convertItemsComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityResponse.insurance.item'))) {
    return convertItemsComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertItemsComponent for ' + $J.describeArgs(a));
}
function convertBenefitComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityResponse.insurance.item.benefit');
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
  let tgt = $J.create('r4', 'CoverageEligibilityResponse.insurance.item.benefit');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "allowed", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "used", tgt, tgt.getExtension());
  return tgt;
}

function convertBenefitComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityResponse.insurance.item.benefit'))) {
    return convertBenefitComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityResponse.insurance.item.benefit'))) {
    return convertBenefitComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBenefitComponent for ' + $J.describeArgs(a));
}
function convertErrorsComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityResponse.error');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("CoverageEligibilityResponse.error", "5.0", "expression"));
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "expression");
  return tgt;
}

function convertErrorsComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityResponse.error');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "expression");
  return tgt;
}

function convertErrorsComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityResponse.error'))) {
    return convertErrorsComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityResponse.error'))) {
    return convertErrorsComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertErrorsComponent for ' + $J.describeArgs(a));
}
function convertEligibilityOutcome$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CoverageEligibilityResponse.EligibilityOutcome');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    tgt.setValueAsString(src.getValueAsString());
  }
  return tgt;
}

function convertEligibilityOutcome$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.RemittanceOutcome');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    tgt.setValueAsString(src.getValueAsString());
  }
  return tgt;
}

function convertEligibilityOutcome(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEligibilityOutcome$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEligibilityOutcome$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEligibilityOutcome for ' + $J.describeArgs(a));
}
function convertStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    tgt.setValueAsString(src.getValueAsString());
  }
  return tgt;
}

function convertStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CoverageEligibilityResponse.EligibilityResponseStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    tgt.setValueAsString(src.getValueAsString());
  }
  return tgt;
}

function convertStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStatus for ' + $J.describeArgs(a));
}
function convertEligibilityResponsePurpose$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CoverageEligibilityResponse.EligibilityResponsePurpose');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "auth-requirements":
        tgt.setValue("auth-requirements");
        break;
      case "benefits":
        tgt.setValue("benefits");
        break;
      case "discovery":
        tgt.setValue("discovery");
        break;
      case "validation":
        tgt.setValue("validation");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEligibilityResponsePurpose$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CoverageEligibilityResponse.EligibilityResponsePurpose');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "auth-requirements":
        tgt.setValue("auth-requirements");
        break;
      case "benefits":
        tgt.setValue("benefits");
        break;
      case "discovery":
        tgt.setValue("discovery");
        break;
      case "validation":
        tgt.setValue("validation");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEligibilityResponsePurpose(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEligibilityResponsePurpose$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEligibilityResponsePurpose$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEligibilityResponsePurpose for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  STATUS_REASON_EXTENSION_URL,
  convertCoverageEligibilityResponse,
  convertCoverageEligibilityResponse$1,
  convertCoverageEligibilityResponse$2,
  convertInsuranceComponent,
  convertInsuranceComponent$1,
  convertInsuranceComponent$2,
  convertItemsComponent,
  convertItemsComponent$1,
  convertItemsComponent$2,
  convertBenefitComponent,
  convertBenefitComponent$1,
  convertBenefitComponent$2,
  convertErrorsComponent,
  convertErrorsComponent$1,
  convertErrorsComponent$2,
  convertEligibilityOutcome,
  convertEligibilityOutcome$1,
  convertEligibilityOutcome$2,
  convertStatus,
  convertStatus$1,
  convertStatus$2,
  convertEligibilityResponsePurpose,
  convertEligibilityResponsePurpose$1,
  convertEligibilityResponsePurpose$2
});
