//
// Generated from conv40_N/resources40_N/PaymentReconciliation40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Money40_N = require('../datatypes40_N/general40_N/Money40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const V5 = ["type", "kind", "enterer", "issuerType", "location", "method", "cardBrand", "accountNumber", "expirationDate", "processor", "referenceNumber", "authorization", "tenderedAmount", "returnedAmount"];
const V6 = ["statusReason"];
const ALLOCATION_V5 = ["targetItem", "encounter", "account"];
const ALLOCATION_V6 = ["characteristics", "noteNumber"];

function convertPaymentReconciliation$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PaymentReconciliation');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("PaymentReconciliation", "5.0", V5, CrossVersionElements40_N.urls("PaymentReconciliation", "6.0", V6)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement($J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes'));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getStatusElement(), tgt.getStatusElement());
    tgt.getStatusElement().setValueAsString(src.getStatusElement().getValueAsString());
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasPaymentIssuer()) {
    tgt.setPaymentIssuer(Reference40_N.convertReference$1(src.getPaymentIssuer()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$1(src.getRequest()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference$1(src.getRequestor()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement($J.enumeration('r6', 'org.hl7.fhir.model.core.PaymentReconciliation.PaymentOutcome'));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getOutcomeElement(), tgt.getOutcomeElement());
    tgt.getOutcomeElement().setValueAsString(src.getOutcomeElement().getValueAsString());
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$1(src.getDispositionElement()));
  }
  if (src.hasPaymentDate()) {
    tgt.setDateElement(Date40_N.convertDate$1(src.getPaymentDateElement()));
  }
  if (src.hasPaymentAmount()) {
    tgt.setAmount(Money40_N.convertMoney$1(src.getPaymentAmount()));
  }
  if (src.hasPaymentIdentifier()) {
    tgt.setPaymentIdentifier(Identifier40_N.convertIdentifier$1(src.getPaymentIdentifier()));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addAllocation(convertDetailsComponent$1(t));
  }
  if (src.hasFormCode()) {
    tgt.setFormCode(CodeableConcept40_N.convertCodeableConcept$1(src.getFormCode()));
  }
  for (let t of $J.iter(src.getProcessNote())) {
    tgt.addProcessNote(convertNotesComponent$1(t));
  }
  return tgt;
}

function convertPaymentReconciliation$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PaymentReconciliation');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement($J.enumeration('r4', 'org.hl7.fhir.r4.model.PaymentReconciliation.PaymentReconciliationStatus'));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getStatusElement(), tgt.getStatusElement());
    tgt.getStatusElement().setValueAsString(src.getStatusElement().getValueAsString());
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasPaymentIssuer()) {
    tgt.setPaymentIssuer(Reference40_N.convertReference$2(src.getPaymentIssuer()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$2(src.getRequest()));
  }
  if (src.hasRequestor()) {
    tgt.setRequestor(Reference40_N.convertReference$2(src.getRequestor()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcomeElement($J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.RemittanceOutcome'));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getOutcomeElement(), tgt.getOutcomeElement());
    tgt.getOutcomeElement().setValueAsString(src.getOutcomeElement().getValueAsString());
  }
  if (src.hasDisposition()) {
    tgt.setDispositionElement(String40_N.convertString$2(src.getDispositionElement()));
  }
  if (src.hasDate()) {
    tgt.setPaymentDateElement(Date40_N.convertDate$2(src.getDateElement()));
  }
  if (src.hasAmount()) {
    tgt.setPaymentAmount(Money40_N.convertMoney$2(src.getAmount()));
  }
  if (src.hasPaymentIdentifier()) {
    tgt.setPaymentIdentifier(Identifier40_N.convertIdentifier$2(src.getPaymentIdentifier()));
  }
  for (let t of $J.iter(src.getAllocationList())) {
    tgt.addDetail(convertDetailsComponent$2(t));
  }
  if (src.hasFormCode()) {
    tgt.setFormCode(CodeableConcept40_N.convertCodeableConcept$2(src.getFormCode()));
  }
  for (let t of $J.iter(src.getProcessNoteList())) {
    tgt.addProcessNote(convertNotesComponent$2(t));
  }
  return tgt;
}

function convertPaymentReconciliation(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PaymentReconciliation'))) {
    return convertPaymentReconciliation$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PaymentReconciliation'))) {
    return convertPaymentReconciliation$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPaymentReconciliation for ' + $J.describeArgs(a));
}
function convertDetailsComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PaymentReconciliation.allocation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("PaymentReconciliation.allocation", "5.0", ALLOCATION_V5, CrossVersionElements40_N.urls("PaymentReconciliation.allocation", "6.0", ALLOCATION_V6)));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "PaymentReconciliation.allocation", "5.0", ALLOCATION_V5);
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "PaymentReconciliation.allocation", "6.0", ALLOCATION_V6);
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  if (src.hasPredecessor()) {
    tgt.setPredecessor(Identifier40_N.convertIdentifier$1(src.getPredecessor()));
  }
  if (src.hasRequest()) {
    tgt.setTarget(Reference40_N.convertReference$1(src.getRequest()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasSubmitter()) {
    tgt.setSubmitter(Reference40_N.convertReference$1(src.getSubmitter()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(Reference40_N.convertReference$1(src.getResponse()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$1(src.getDateElement()));
  }
  if (src.hasResponsible()) {
    tgt.setResponsible(Reference40_N.convertReference$1(src.getResponsible()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(Reference40_N.convertReference$1(src.getPayee()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$1(src.getAmount()));
  }
  return tgt;
}

function convertDetailsComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PaymentReconciliation.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "PaymentReconciliation.allocation", tgt.getExtension(), "5.0", ALLOCATION_V5);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "PaymentReconciliation.allocation", tgt.getExtension(), "6.0", ALLOCATION_V6);
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifier()));
  }
  if (src.hasPredecessor()) {
    tgt.setPredecessor(Identifier40_N.convertIdentifier$2(src.getPredecessor()));
  }
  if (src.hasTarget()) {
    tgt.setRequest(Reference40_N.convertReference$2(src.getTarget()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasSubmitter()) {
    tgt.setSubmitter(Reference40_N.convertReference$2(src.getSubmitter()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(Reference40_N.convertReference$2(src.getResponse()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$2(src.getDateElement()));
  }
  if (src.hasResponsible()) {
    tgt.setResponsible(Reference40_N.convertReference$2(src.getResponsible()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(Reference40_N.convertReference$2(src.getPayee()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$2(src.getAmount()));
  }
  return tgt;
}

function convertDetailsComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PaymentReconciliation.detail'))) {
    return convertDetailsComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PaymentReconciliation.allocation'))) {
    return convertDetailsComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetailsComponent for ' + $J.describeArgs(a));
}
function convertNotesComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PaymentReconciliation.processNote');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("PaymentReconciliation.processNote", "6.0", ["class", "number"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "PaymentReconciliation.processNote", "6.0", "class", "number");
  if (src.hasType()) {
    tgt.setTypeElement(Enumerations40_N.convertNoteType$1(src.getTypeElement()));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertStringToMarkdown(src.getTextElement()));
  }
  return tgt;
}

function convertNotesComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PaymentReconciliation.processNote');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "PaymentReconciliation.processNote", tgt.getExtension(), "6.0", "class", "number");
  if (src.hasType()) {
    tgt.setTypeElement(Enumerations40_N.convertNoteType$2(src.getTypeElement()));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  return tgt;
}

function convertNotesComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PaymentReconciliation.processNote'))) {
    return convertNotesComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PaymentReconciliation.processNote'))) {
    return convertNotesComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNotesComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  V5,
  V6,
  ALLOCATION_V5,
  ALLOCATION_V6,
  convertPaymentReconciliation,
  convertPaymentReconciliation$1,
  convertPaymentReconciliation$2,
  convertDetailsComponent,
  convertDetailsComponent$1,
  convertDetailsComponent$2,
  convertNotesComponent,
  convertNotesComponent$1,
  convertNotesComponent$2
});
