//
// Generated from conv40_N/resources40_N/SubscriptionTopic40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');

const V5 = ["url", "version", "versionAlgorithm", "name", "title", "derivedFrom", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod"];
const V6 = ["trigger"];

function convertSubscriptionTopic$1(src) {
  if (src == null) {
    return null;
  }
  if (!src.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "SubscriptionTopic")) {
    throw new $J.FHIRException("Error in logic: this basic resource is not an SubscriptionTopic");
  }
  let tgt = $J.create('r6', 'SubscriptionTopic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("SubscriptionTopic", "5.0", V5, CrossVersionElements40_N.urls("SubscriptionTopic", "6.0", V6)));
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  return tgt;
}

function convertSubscriptionTopic$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Basic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  tgt.getCode().getCodingFirstRep().setSystem("http://hl7.org/fhir/fhir-types").setCode("SubscriptionTopic");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  return tgt;
}

function convertSubscriptionTopic(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Basic'))) {
    return convertSubscriptionTopic$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SubscriptionTopic'))) {
    return convertSubscriptionTopic$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSubscriptionTopic for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  V5,
  V6,
  convertSubscriptionTopic,
  convertSubscriptionTopic$1,
  convertSubscriptionTopic$2
});
