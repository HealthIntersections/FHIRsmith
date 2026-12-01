//
// Generated from conv40_N/resources40_N/Coverage40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const PositiveInt40_N = require('../datatypes40_N/primitive40_N/PositiveInt40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertCoverage$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Coverage');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Coverage", tgt.getExtension(), "contract");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Coverage", "5.0", ["kind", "paymentBy"], CrossVersionElements40_N.urls("Coverage", "6.0", ["statusReason"], CrossVersionElements40_N.url("Coverage", "5.0", "subscriberId"), CrossVersionElements40_N.url("Coverage", "5.0", "network"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "kind");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertCoverageStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasPolicyHolder()) {
    tgt.setPolicyHolder(Reference40_N.convertReference$1(src.getPolicyHolder()));
  }
  if (src.hasSubscriber()) {
    tgt.setSubscriber(Reference40_N.convertReference$1(src.getSubscriber()));
  }
  if (src.hasSubscriberId()) {
    tgt.addSubscriberId().setValueElement(String40_N.convertString$1(src.getSubscriberIdElement()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "subscriberId");
  if (src.hasBeneficiary()) {
    tgt.setBeneficiary(Reference40_N.convertReference$1(src.getBeneficiary()));
  }
  if (src.hasDependent()) {
    tgt.setDependentElement(String40_N.convertString$1(src.getDependentElement()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$1(src.getRelationship()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  for (let t of $J.iter(src.getPayor())) {
    if (isPaymentByParty(t)) {
      tgt.addPaymentBy().setParty(Reference40_N.convertReference$1(t));
    } else if (!tgt.hasInsurer()) {
      tgt.setInsurer(Reference40_N.convertReference$1(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Coverage", "4.0", "payor"), Reference40_N.convertReference$1(t));
    }
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "paymentBy");
  if (src.hasNetwork()) {
    tgt.setNetwork($J.create('r6', 'Reference').setDisplayElement(String40_N.convertString$1(src.getNetworkElement())));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "network");
  for (let t of $J.iter(src.getClass_())) {
    tgt.addClass_(convertClassComponent$1(t));
  }
  if (src.hasOrder()) {
    tgt.setOrderElement(PositiveInt40_N.convertPositiveInt$1(src.getOrderElement()));
  }
  for (let t of $J.iter(src.getCostToBeneficiary())) {
    tgt.addCostToBeneficiary(convertCostToBeneficiaryComponent$1(t));
  }
  if (src.hasSubrogation()) {
    tgt.setSubrogationElement(Boolean40_N.convertBoolean$1(src.getSubrogationElement()));
  }
  return tgt;
}

function convertCoverage$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Coverage');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Coverage", "4.0", ["contract", "payor"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Coverage", "contract");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "kind");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertCoverageStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasPolicyHolder()) {
    tgt.setPolicyHolder(Reference40_N.convertReference$2(src.getPolicyHolder()));
  }
  if (src.hasSubscriber()) {
    tgt.setSubscriber(Reference40_N.convertReference$2(src.getSubscriber()));
  }
  for (let t of $J.iter(src.getSubscriberIdList())) {
    if ((!tgt.hasSubscriberId() && $J.m(tgt.getExtensionsByUrl(CrossVersionElements40_N.url("Coverage", "5.0", "subscriberId")), "isEmpty")) && isValueOnly(t)) {
      tgt.setSubscriberIdElement(String40_N.convertString$2(t.getValueElement()));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Coverage", "5.0", "subscriberId"), Identifier40_N.convertIdentifier$2(t));
    }
  }
  if (src.hasBeneficiary()) {
    tgt.setBeneficiary(Reference40_N.convertReference$2(src.getBeneficiary()));
  }
  if (src.hasDependent()) {
    tgt.setDependentElement(String40_N.convertString$2(src.getDependentElement()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$2(src.getRelationship()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasInsurer()) {
    tgt.addPayor(Reference40_N.convertReference$2(src.getInsurer()));
  }
  for (let t of $J.iter(src.getPaymentByList())) {
    if ((((t.hasParty() && !t.hasResponsibility()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      tgt.addPayor(Reference40_N.convertReference$2(t.getParty()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Coverage", "5.0", "paymentBy"), t));
    }
  }
  for (let ext of $J.iter(src.getExtension())) {
    if ($J.m(CrossVersionElements40_N.url("Coverage", "4.0", "payor"), "equals", ext.getUrl())) {
      tgt.addPayor(Reference40_N.convertReference$2($J.cast(ext.getValue(), 'r6', 'Reference')));
    }
  }
  if (src.hasNetwork()) {
    if (((((src.getNetwork().hasDisplay() && !src.getNetwork().hasReference()) && !src.getNetwork().hasIdentifier()) && !src.getNetwork().hasType()) && !src.getNetwork().hasId()) && !src.getNetwork().hasExtension()) {
      tgt.setNetworkElement(String40_N.convertString$2(src.getNetwork().getDisplayElement()));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Coverage", "5.0", "network"), Reference40_N.convertReference$2(src.getNetwork()));
    }
  }
  for (let t of $J.iter(src.getClass_List())) {
    tgt.addClass_(convertClassComponent$2(t));
  }
  if (src.hasOrder()) {
    tgt.setOrderElement(PositiveInt40_N.convertPositiveInt$2(src.getOrderElement()));
  }
  for (let t of $J.iter(src.getCostToBeneficiaryList())) {
    tgt.addCostToBeneficiary(convertCostToBeneficiaryComponent$2(t));
  }
  if (src.hasSubrogation()) {
    tgt.setSubrogationElement(Boolean40_N.convertBoolean$2(src.getSubrogationElement()));
  }
  return tgt;
}

function convertCoverage(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Coverage'))) {
    return convertCoverage$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Coverage'))) {
    return convertCoverage$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCoverage for ' + $J.describeArgs(a));
}
function convertCoverageStatus$1(src) {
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

function convertCoverageStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Coverage.CoverageStatus');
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

function convertCoverageStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCoverageStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCoverageStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCoverageStatus for ' + $J.describeArgs(a));
}
function convertClassComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Coverage.class');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Coverage.class", "5.0", [], CrossVersionElements40_N.urls("Coverage.class", "6.0", ["code"], CrossVersionElements40_N.url("Coverage.class", "5.0", "value"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "code");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasValue()) {
    tgt.getValue().setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Coverage.class", "5.0", "value");
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  return tgt;
}

function convertClassComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Coverage.class');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "code");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValue().getValueElement()));
    if (!isValueOnly(src.getValue())) {
      tgt.addExtension(CrossVersionElements40_N.url("Coverage.class", "5.0", "value"), Identifier40_N.convertIdentifier$2(src.getValue()));
    }
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  return tgt;
}

function convertClassComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Coverage.class'))) {
    return convertClassComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Coverage.class'))) {
    return convertClassComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertClassComponent for ' + $J.describeArgs(a));
}
function convertCostToBeneficiaryComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Coverage.costToBeneficiary');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Coverage.costToBeneficiary", "5.0", ["category", "network", "unit", "term"], CrossVersionElements40_N.urls("Coverage.costToBeneficiary", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "category", "network", "unit", "term");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getException())) {
    tgt.addException(convertExemptionComponent$1(t));
  }
  return tgt;
}

function convertCostToBeneficiaryComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Coverage.costToBeneficiary');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "category", "network", "unit", "term");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getExceptionList())) {
    tgt.addException(convertExemptionComponent$2(t));
  }
  return tgt;
}

function convertCostToBeneficiaryComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Coverage.costToBeneficiary'))) {
    return convertCostToBeneficiaryComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Coverage.costToBeneficiary'))) {
    return convertCostToBeneficiaryComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCostToBeneficiaryComponent for ' + $J.describeArgs(a));
}
function convertExemptionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Coverage.costToBeneficiary.exception');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertExemptionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Coverage.costToBeneficiary.exception');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertExemptionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Coverage.costToBeneficiary.exception'))) {
    return convertExemptionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Coverage.costToBeneficiary.exception'))) {
    return convertExemptionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExemptionComponent for ' + $J.describeArgs(a));
}
function isValueOnly(t) {
  return ((((((t.hasValue() && !t.hasSystem()) && !t.hasUse()) && !t.hasType()) && !t.hasPeriod()) && !t.hasAssigner()) && !t.hasId()) && !t.hasExtension();
}

function isPaymentByParty(ref) {
  let type = ref.hasType() ? ref.getType() : ((ref.hasReference() && $J.m(ref.getReference(), "contains", "/")) ? ref.getReference().substring(0, $J.m(ref.getReference(), "indexOf", "/")) : null);
  if ((type != null) && $J.m(type, "contains", "/")) {
    type = type.substring(type.lastIndexOf("/") + 1);
  }
  return $J.m("Patient", "equals", type) || $J.m("RelatedPerson", "equals", type);
}

Object.assign(module.exports, {
  convertCoverage,
  convertCoverage$1,
  convertCoverage$2,
  convertCoverageStatus,
  convertCoverageStatus$1,
  convertCoverageStatus$2,
  convertClassComponent,
  convertClassComponent$1,
  convertClassComponent$2,
  convertCostToBeneficiaryComponent,
  convertCostToBeneficiaryComponent$1,
  convertCostToBeneficiaryComponent$2,
  convertExemptionComponent,
  convertExemptionComponent$1,
  convertExemptionComponent$2,
  isValueOnly,
  isPaymentByParty
});
