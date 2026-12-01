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
    $J.m(tgt.getIdentifierList(), "add", Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasExtension(STATUS_REASON_EXTENSION_URL)) {
    tgt.setStatusReasonElement(String40_N.convertString($J.cast(src.getExtensionByUrl(STATUS_REASON_EXTENSION_URL).getValue(), 'r4', 'StringType')));
  }
  for (let t of $J.iter(src.getPurpose())) {
    $J.m(tgt.getPurposeList(), "add", convertEligibilityResponsePurpose(t));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference(src.getPatient()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "event");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime(src.getCreatedElement()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference(src.getRequestor()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference(src.getRequest()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR6Code(src.getOutcomeElement(), convertEligibilityOutcome(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString(src.getDispositionElement()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference(src.getInsurer()));
  }
  for (let t of $J.iter(src.getInsurance())) {
    $J.m(tgt.getInsuranceList(), "add", convertInsuranceComponent(t));
  }
  if (src.hasPreAuthRef()) {
    tgt.setPreAuthRefElement(String40_N.convertString(src.getPreAuthRefElement()));
  }
  if (src.hasForm()) {
    tgt.setForm(CodeableConcept40_N.convertCodeableConcept(src.getForm()));
  }
  for (let t of $J.iter(src.getError())) {
    $J.m(tgt.getErrorList(), "add", convertErrorsComponent(t));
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
    $J.m(tgt.getIdentifier(), "add", Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.addExtension(STATUS_REASON_EXTENSION_URL, String40_N.convertString(src.getStatusReasonElement()));
  }
  for (let t of $J.iter(src.getPurposeList())) {
    $J.m(tgt.getPurpose(), "add", convertEligibilityResponsePurpose(t));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference(src.getPatient()));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "event");
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime(src.getCreatedElement()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference(src.getRequestor()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference(src.getRequest()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement(CrossVersionElements40_N.toR4Code(src.getOutcomeElement(), convertEligibilityOutcome(src.getOutcomeElement()), src.fhirType(), "outcome"));
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString(src.getDispositionElement()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference(src.getInsurer()));
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    $J.m(tgt.getInsurance(), "add", convertInsuranceComponent(t));
  }
  if (src.hasPreAuthRef()) {
    tgt.setPreAuthRefElement(String40_N.convertString(src.getPreAuthRefElement()));
  }
  if (src.hasForm()) {
    tgt.setForm(CodeableConcept40_N.convertCodeableConcept(src.getForm()));
  }
  for (let t of $J.iter(src.getErrorList())) {
    $J.m(tgt.getError(), "add", convertErrorsComponent(t));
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
    tgt.setCoverage(Reference40_N.convertReference(src.getCoverage()));
  }
  if (src.hasInforce()) {
    tgt.setInforceElement(Boolean40_N.convertBoolean(src.getInforceElement()));
  }
  if (src.hasBenefitPeriod()) {
    tgt.setBenefitPeriod(Period40_N.convertPeriod(src.getBenefitPeriod()));
  }
  for (let t of $J.iter(src.getItem())) {
    $J.m(tgt.getItemList(), "add", convertItemsComponent(t));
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
    tgt.setCoverage(Reference40_N.convertReference(src.getCoverage()));
  }
  if (src.hasInforce()) {
    tgt.setInforceElement(Boolean40_N.convertBoolean(src.getInforceElement()));
  }
  if (src.hasBenefitPeriod()) {
    tgt.setBenefitPeriod(Period40_N.convertPeriod(src.getBenefitPeriod()));
  }
  for (let t of $J.iter(src.getItemList())) {
    $J.m(tgt.getItem(), "add", convertItemsComponent(t));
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
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    $J.m(tgt.getModifierList(), "add", CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference(src.getProvider()));
  }
  if (src.hasExcluded()) {
    tgt.setExcludedElement(Boolean40_N.convertBoolean(src.getExcludedElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasNetwork()) {
    tgt.setNetwork(CodeableConcept40_N.convertCodeableConcept(src.getNetwork()));
  }
  if (src.hasUnit()) {
    tgt.setUnit(CodeableConcept40_N.convertCodeableConcept(src.getUnit()));
  }
  if (src.hasTerm()) {
    tgt.setTerm(CodeableConcept40_N.convertCodeableConcept(src.getTerm()));
  }
  for (let t of $J.iter(src.getBenefit())) {
    $J.m(tgt.getBenefitList(), "add", convertBenefitComponent(t));
  }
  if (src.hasAuthorizationRequired()) {
    tgt.setAuthorizationRequiredElement(Boolean40_N.convertBoolean(src.getAuthorizationRequiredElement()));
  }
  for (let t of $J.iter(src.getAuthorizationSupporting())) {
    $J.m(tgt.getAuthorizationSupportingList(), "add", CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasAuthorizationUrl()) {
    tgt.setAuthorizationUrlElement(Uri40_N.convertUri(src.getAuthorizationUrlElement()));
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
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    $J.m(tgt.getModifier(), "add", CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference(src.getProvider()));
  }
  if (src.hasExcluded()) {
    tgt.setExcludedElement(Boolean40_N.convertBoolean(src.getExcludedElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  if (src.hasNetwork()) {
    tgt.setNetwork(CodeableConcept40_N.convertCodeableConcept(src.getNetwork()));
  }
  if (src.hasUnit()) {
    tgt.setUnit(CodeableConcept40_N.convertCodeableConcept(src.getUnit()));
  }
  if (src.hasTerm()) {
    tgt.setTerm(CodeableConcept40_N.convertCodeableConcept(src.getTerm()));
  }
  for (let t of $J.iter(src.getBenefitList())) {
    $J.m(tgt.getBenefit(), "add", convertBenefitComponent(t));
  }
  if (src.hasAuthorizationRequired()) {
    tgt.setAuthorizationRequiredElement(Boolean40_N.convertBoolean(src.getAuthorizationRequiredElement()));
  }
  for (let t of $J.iter(src.getAuthorizationSupportingList())) {
    $J.m(tgt.getAuthorizationSupporting(), "add", CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasAuthorizationUrl()) {
    tgt.setAuthorizationUrlElement(Uri40_N.convertUri(src.getAuthorizationUrlElement()));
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
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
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
    tgt.setType(CodeableConcept40_N.convertCodeableConcept(src.getType()));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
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
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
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
  convertInsuranceComponent,
  convertItemsComponent,
  convertBenefitComponent,
  convertErrorsComponent,
  convertEligibilityOutcome,
  convertStatus,
  convertEligibilityResponsePurpose
});
