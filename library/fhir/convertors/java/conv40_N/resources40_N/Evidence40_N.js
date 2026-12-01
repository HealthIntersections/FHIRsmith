//
// Generated from conv40_N/resources40_N/Evidence40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');

const SAME = ["url", "identifier", "version", "name", "title", "status", "date", "publisher", "contact", "description", "useContext", "note", "copyright", "approvalDate", "lastReviewDate", "author", "editor", "reviewer", "endorser"];
const R4_ONLY = ["shortTitle", "subtitle", "jurisdiction", "effectivePeriod", "topic", "relatedArtifact", "exposureBackground", "exposureVariant", "outcome"];
const V5 = ["versionAlgorithm", "experimental", "citeAs", "purpose", "copyrightLabel", "assertion", "variableDefinition", "synthesisType", "studyDesign", "statistic", "certainty"];
const V6 = ["recorder", "relatesTo", "classification"];

function convertEvidence$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Evidence');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Evidence", "5.0", V5, CrossVersionElements40_N.urls("Evidence", "6.0", V6)));
  CrossVersionElements40_N.copySameElements$1(src, tgt, SAME);
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Evidence", tgt.getExtension(), R4_ONLY);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  return tgt;
}

function convertEvidence$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Evidence');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Evidence", "4.0", R4_ONLY));
  CrossVersionElements40_N.copySameElements$2(src, tgt, SAME);
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Evidence", R4_ONLY);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  return tgt;
}

function convertEvidence(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Evidence'))) {
    return convertEvidence$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Evidence'))) {
    return convertEvidence$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEvidence for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  SAME,
  R4_ONLY,
  V5,
  V6,
  convertEvidence,
  convertEvidence$1,
  convertEvidence$2
});
