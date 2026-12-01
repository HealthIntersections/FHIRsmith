//
// Generated from conv40_N/resources40_N/EvidenceVariable40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');

const SAME = ["url", "identifier", "version", "name", "title", "status", "date", "publisher", "contact", "description", "useContext", "note", "copyright", "approvalDate", "lastReviewDate", "author", "editor", "reviewer", "endorser", "shortTitle", "effectivePeriod"];
const R4_ONLY = ["subtitle", "jurisdiction", "topic", "relatedArtifact", "type", "characteristic"];
const V5 = ["versionAlgorithm", "experimental", "purpose", "copyrightLabel", "actual", "handling", "category"];
const V6 = ["citeAs", "recorder", "relatesTo", "definition", "definitionModifier", "conditional", "classifier", "dataStorage", "timing", "period", "constraint", "missingDataMeaning", "unacceptableDataHandling"];

function convertEvidenceVariable$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'EvidenceVariable');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("EvidenceVariable", "5.0", V5, CrossVersionElements40_N.urls("EvidenceVariable", "6.0", V6)));
  CrossVersionElements40_N.copySameElements$1(src, tgt, SAME);
  CrossVersionElements40_N.r4ElementsToExtensions(src, "EvidenceVariable", tgt.getExtension(), R4_ONLY);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  return tgt;
}

function convertEvidenceVariable$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'EvidenceVariable');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("EvidenceVariable", "4.0", R4_ONLY));
  CrossVersionElements40_N.copySameElements$2(src, tgt, SAME);
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "EvidenceVariable", R4_ONLY);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  return tgt;
}

function convertEvidenceVariable(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'EvidenceVariable'))) {
    return convertEvidenceVariable$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'EvidenceVariable'))) {
    return convertEvidenceVariable$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEvidenceVariable for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  SAME,
  R4_ONLY,
  V5,
  V6,
  convertEvidenceVariable,
  convertEvidenceVariable$1,
  convertEvidenceVariable$2
});
