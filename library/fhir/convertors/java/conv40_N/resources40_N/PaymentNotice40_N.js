//
// Generated from conv40_N/resources40_N/PaymentNotice40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Money40_N = require('../datatypes40_N/general40_N/Money40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');


function convertPaymentNotice$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'PaymentNotice');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("PaymentNotice", "5.0", [], CrossVersionElements40_N.urls("PaymentNotice", "6.0", ["statusReason", "claimIdentifier", "patient"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason", "claimIdentifier", "patient");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertPaymentNoticeStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$1(src.getRequest()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(Reference40_N.convertReference$1(src.getResponse()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasProvider()) {
    tgt.setReporter(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasPayment()) {
    tgt.setPayment(Reference40_N.convertReference$1(src.getPayment()));
  }
  if (src.hasPaymentDate()) {
    tgt.setPaymentDateElement(Date40_N.convertDate$1(src.getPaymentDateElement()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(Reference40_N.convertReference$1(src.getPayee()));
  }
  if (src.hasRecipient()) {
    tgt.setRecipient(Reference40_N.convertReference$1(src.getRecipient()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$1(src.getAmount()));
  }
  if (src.hasPaymentStatus()) {
    tgt.setPaymentStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getPaymentStatus()));
  }
  return tgt;
}

function convertPaymentNotice$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'PaymentNotice');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason", "claimIdentifier", "patient");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertPaymentNoticeStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasRequest()) {
    tgt.setRequest(Reference40_N.convertReference$2(src.getRequest()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(Reference40_N.convertReference$2(src.getResponse()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasReporter()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getReporter()));
  }
  if (src.hasPayment()) {
    tgt.setPayment(Reference40_N.convertReference$2(src.getPayment()));
  }
  if (src.hasPaymentDate()) {
    tgt.setPaymentDateElement(Date40_N.convertDate$2(src.getPaymentDateElement()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(Reference40_N.convertReference$2(src.getPayee()));
  }
  if (src.hasRecipient()) {
    tgt.setRecipient(Reference40_N.convertReference$2(src.getRecipient()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(Money40_N.convertMoney$2(src.getAmount()));
  }
  if (src.hasPaymentStatus()) {
    tgt.setPaymentStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getPaymentStatus()));
  }
  return tgt;
}

function convertPaymentNotice(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PaymentNotice'))) {
    return convertPaymentNotice$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PaymentNotice'))) {
    return convertPaymentNotice$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPaymentNotice for ' + $J.describeArgs(a));
}
function convertPaymentNoticeStatus$1(src) {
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

function convertPaymentNoticeStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.PaymentNotice.PaymentNoticeStatus');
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

function convertPaymentNoticeStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertPaymentNoticeStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertPaymentNoticeStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPaymentNoticeStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertPaymentNotice,
  convertPaymentNotice$1,
  convertPaymentNotice$2,
  convertPaymentNoticeStatus,
  convertPaymentNoticeStatus$1,
  convertPaymentNoticeStatus$2
});
