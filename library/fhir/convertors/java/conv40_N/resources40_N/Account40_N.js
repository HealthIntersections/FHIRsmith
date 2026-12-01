//
// Generated from conv40_N/resources40_N/Account40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const PositiveInt40_N = require('../datatypes40_N/primitive40_N/PositiveInt40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertAccount$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Account');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Account", "5.0", ["billingStatus", "diagnosis", "procedure", "currency", "balance", "calculatedAt"], CrossVersionElements40_N.urls("Account", "6.0", ["covers"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "billingStatus", "diagnosis", "procedure", "currency", "balance", "calculatedAt");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "covers");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertAccountStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  for (let t of $J.iter(src.getSubject())) {
    tgt.addSubject(Reference40_N.convertReference$1(t));
  }
  if (src.hasServicePeriod()) {
    tgt.setServicePeriod(Period40_N.convertPeriod$1(src.getServicePeriod()));
  }
  for (let t of $J.iter(src.getCoverage())) {
    tgt.addCoverage(convertCoverageComponent$1(t));
  }
  if (src.hasOwner()) {
    tgt.setOwner(Reference40_N.convertReference$1(src.getOwner()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getGuarantor())) {
    tgt.addGuarantor(convertGuarantorComponent$1(t));
  }
  if (src.hasPartOf()) {
    tgt.setParent(Reference40_N.convertReference$1(src.getPartOf()));
  }
  return tgt;
}

function convertAccount$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Account');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "billingStatus", "diagnosis", "procedure", "currency", "balance", "calculatedAt");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "covers");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertAccountStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  for (let t of $J.iter(src.getSubjectList())) {
    tgt.addSubject(Reference40_N.convertReference$2(t));
  }
  if (src.hasServicePeriod()) {
    tgt.setServicePeriod(Period40_N.convertPeriod$2(src.getServicePeriod()));
  }
  for (let t of $J.iter(src.getCoverageList())) {
    tgt.addCoverage(convertCoverageComponent$2(t));
  }
  if (src.hasOwner()) {
    tgt.setOwner(Reference40_N.convertReference$2(src.getOwner()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getGuarantorList())) {
    tgt.addGuarantor(convertGuarantorComponent$2(t));
  }
  if (src.hasParent()) {
    tgt.setPartOf(Reference40_N.convertReference$2(src.getParent()));
  }
  return tgt;
}

function convertAccount(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Account'))) {
    return convertAccount$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Account'))) {
    return convertAccount$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAccount for ' + $J.describeArgs(a));
}
function convertAccountStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Account.AccountStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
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

function convertAccountStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Account.AccountStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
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

function convertAccountStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAccountStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAccountStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAccountStatus for ' + $J.describeArgs(a));
}
function convertCoverageComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Account.coverage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$1(src.getCoverage()));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(PositiveInt40_N.convertPositiveInt$1(src.getPriorityElement()));
  }
  return tgt;
}

function convertCoverageComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Account.coverage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$2(src.getCoverage()));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(PositiveInt40_N.convertPositiveInt$2(src.getPriorityElement()));
  }
  return tgt;
}

function convertCoverageComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Account.coverage'))) {
    return convertCoverageComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Account.coverage'))) {
    return convertCoverageComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCoverageComponent for ' + $J.describeArgs(a));
}
function convertGuarantorComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Account.guarantor');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Account.guarantor", "5.0", [], CrossVersionElements40_N.urls("Account.guarantor", "6.0", ["account", "responsibility", "limit", "rank"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "account", "responsibility", "limit", "rank");
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$1(src.getParty()));
  }
  if (src.hasOnHold()) {
    tgt.setOnHoldElement(Boolean40_N.convertBoolean$1(src.getOnHoldElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertGuarantorComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Account.guarantor');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "account", "responsibility", "limit", "rank");
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$2(src.getParty()));
  }
  if (src.hasOnHold()) {
    tgt.setOnHoldElement(Boolean40_N.convertBoolean$2(src.getOnHoldElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertGuarantorComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Account.guarantor'))) {
    return convertGuarantorComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Account.guarantor'))) {
    return convertGuarantorComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGuarantorComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertAccount,
  convertAccount$1,
  convertAccount$2,
  convertAccountStatus,
  convertAccountStatus$1,
  convertAccountStatus$2,
  convertCoverageComponent,
  convertCoverageComponent$1,
  convertCoverageComponent$2,
  convertGuarantorComponent,
  convertGuarantorComponent$1,
  convertGuarantorComponent$2
});
