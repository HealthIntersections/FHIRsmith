//
// Generated from conv40_N/resources40_N/CoverageEligibilityRequest40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Money40_N = require('../datatypes40_N/general40_N/Money40_N');
const PositiveInt40_N = require('../datatypes40_N/primitive40_N/PositiveInt40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertCoverageEligibilityRequest$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("CoverageEligibilityRequest", "5.0", ["event"], CrossVersionElements40_N.urls("CoverageEligibilityRequest", "6.0", ["statusReason"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "event");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertEligibilityRequestStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$1(src.getPriority()));
  }
  tgt.setPurposeList($J.m(src.getPurpose(), "stream").map((...a) => convertEligibilityRequestPurpose(...a)).collect($J.Collectors.toList()));
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$1(src.getPatient()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasEnterer()) {
    tgt.setEnterer(Reference40_N.convertReference$1(src.getEnterer()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$1(src.getInsurer()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$1(src.getFacility()));
  }
  for (let t of $J.iter(src.getSupportingInfo())) {
    tgt.addSupportingInfo(convertSupportingInformationComponent$1(t));
  }
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(convertInsuranceComponent$1(t));
  }
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertDetailsComponent$1(t));
  }
  return tgt;
}

function convertCoverageEligibilityRequest$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityRequest');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "event");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertEligibilityRequestStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$2(src.getPriority()));
  }
  tgt.setPurpose($J.m(src.getPurposeList(), "stream").map((...a) => convertEligibilityRequestPurpose(...a)).collect($J.Collectors.toList()));
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getPatient()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasEnterer()) {
    tgt.setEnterer(Reference40_N.convertReference$2(src.getEnterer()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getProvider()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$2(src.getInsurer()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$2(src.getFacility()));
  }
  for (let t of $J.iter(src.getSupportingInfoList())) {
    tgt.addSupportingInfo(convertSupportingInformationComponent$2(t));
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(convertInsuranceComponent$2(t));
  }
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertDetailsComponent$2(t));
  }
  return tgt;
}

function convertCoverageEligibilityRequest(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityRequest'))) {
    return convertCoverageEligibilityRequest$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityRequest'))) {
    return convertCoverageEligibilityRequest$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCoverageEligibilityRequest for ' + $J.describeArgs(a));
}
function convertEligibilityRequestStatus$1(src) {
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

function convertEligibilityRequestStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CoverageEligibilityRequest.EligibilityRequestStatus');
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

function convertEligibilityRequestStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEligibilityRequestStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEligibilityRequestStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEligibilityRequestStatus for ' + $J.describeArgs(a));
}
function convertEligibilityRequestPurpose$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CoverageEligibilityRequest.EligibilityRequestPurpose');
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

function convertEligibilityRequestPurpose$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CoverageEligibilityRequest.EligibilityRequestPurpose');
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

function convertEligibilityRequestPurpose(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEligibilityRequestPurpose$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEligibilityRequestPurpose$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEligibilityRequestPurpose for ' + $J.describeArgs(a));
}
function convertSupportingInformationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityRequest.supportingInfo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasInformation()) {
    tgt.setInformation(Reference40_N.convertReference$1(src.getInformation()));
  }
  if (src.hasAppliesToAll()) {
    tgt.setAppliesToAllElement(Boolean40_N.convertBoolean$1(src.getAppliesToAllElement()));
  }
  return tgt;
}

function convertSupportingInformationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityRequest.supportingInfo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasInformation()) {
    tgt.setInformation(Reference40_N.convertReference$2(src.getInformation()));
  }
  if (src.hasAppliesToAll()) {
    tgt.setAppliesToAllElement(Boolean40_N.convertBoolean$2(src.getAppliesToAllElement()));
  }
  return tgt;
}

function convertSupportingInformationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityRequest.supportingInfo'))) {
    return convertSupportingInformationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityRequest.supportingInfo'))) {
    return convertSupportingInformationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSupportingInformationComponent for ' + $J.describeArgs(a));
}
function convertInsuranceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityRequest.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$1(src.getFocalElement()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$1(src.getCoverage()));
  }
  if (src.hasBusinessArrangement()) {
    tgt.setBusinessArrangementElement(String40_N.convertString$1(src.getBusinessArrangementElement()));
  }
  return tgt;
}

function convertInsuranceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityRequest.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$2(src.getFocalElement()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$2(src.getCoverage()));
  }
  if (src.hasBusinessArrangement()) {
    tgt.setBusinessArrangementElement(String40_N.convertString$2(src.getBusinessArrangementElement()));
  }
  return tgt;
}

function convertInsuranceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityRequest.insurance'))) {
    return convertInsuranceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityRequest.insurance'))) {
    return convertInsuranceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInsuranceComponent for ' + $J.describeArgs(a));
}
function convertDetailsComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityRequest.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getSupportingInfoSequence())) {
    $J.m(tgt.getSupportingInfoSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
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
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$1(src.getUnitPrice()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$1(src.getFacility()));
  }
  for (let t of $J.iter(src.getDiagnosis())) {
    tgt.addDiagnosis(convertDiagnosisComponent$1(t));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertDetailsComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityRequest.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getSupportingInfoSequenceList())) {
    $J.m(tgt.getSupportingInfoSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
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
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getProvider()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$2(src.getUnitPrice()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$2(src.getFacility()));
  }
  for (let t of $J.iter(src.getDiagnosisList())) {
    tgt.addDiagnosis(convertDiagnosisComponent$2(t));
  }
  for (let t of $J.iter(src.getDetailList())) {
    tgt.addDetail(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertDetailsComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityRequest.item'))) {
    return convertDetailsComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityRequest.item'))) {
    return convertDetailsComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetailsComponent for ' + $J.describeArgs(a));
}
function convertDiagnosisComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CoverageEligibilityRequest.item.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDiagnosis()) {
    tgt.setDiagnosis(CodeableConcept40_N.convertChoiceToCodeableReference(src.getDiagnosis()));
  }
  return tgt;
}

function convertDiagnosisComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CoverageEligibilityRequest.item.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDiagnosis()) {
    tgt.setDiagnosis(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getDiagnosis()));
  }
  return tgt;
}

function convertDiagnosisComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CoverageEligibilityRequest.item.diagnosis'))) {
    return convertDiagnosisComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CoverageEligibilityRequest.item.diagnosis'))) {
    return convertDiagnosisComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosisComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCoverageEligibilityRequest,
  convertCoverageEligibilityRequest$1,
  convertCoverageEligibilityRequest$2,
  convertEligibilityRequestStatus,
  convertEligibilityRequestStatus$1,
  convertEligibilityRequestStatus$2,
  convertEligibilityRequestPurpose,
  convertEligibilityRequestPurpose$1,
  convertEligibilityRequestPurpose$2,
  convertSupportingInformationComponent,
  convertSupportingInformationComponent$1,
  convertSupportingInformationComponent$2,
  convertInsuranceComponent,
  convertInsuranceComponent$1,
  convertInsuranceComponent$2,
  convertDetailsComponent,
  convertDetailsComponent$1,
  convertDetailsComponent$2,
  convertDiagnosisComponent,
  convertDiagnosisComponent$1,
  convertDiagnosisComponent$2
});
