//
// Generated from conv40_N/resources40_N/ArtifactAssessment40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');

const TYPE_SYSTEM = "http://hl7.org/fhir/fhir-types";
const TYPE_CODE = "ArtifactAssessment";
const V5 = ["title", "citeAs", "artifact", "date", "copyright", "approvalDate", "lastReviewDate", "content", "workflowStatus", "disposition"];
const V6 = ["relatesTo"];

function isArtifactAssessment(src) {
  return src.getCode().hasCoding(TYPE_SYSTEM, TYPE_CODE);
}

function convertArtifactAssessment$1(src) {
  if (src == null) {
    return null;
  }
  if (!isArtifactAssessment(src)) {
    throw new $J.FHIRException("Error in logic: this basic resource is not an ArtifactAssessment");
  }
  let tgt = $J.create('r6', 'ArtifactAssessment');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ArtifactAssessment", "5.0", V5, CrossVersionElements40_N.urls("ArtifactAssessment", "6.0", V6)));
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "title", "citeAs");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "artifact", "date", "copyright", "approvalDate", "lastReviewDate", "content", "workflowStatus", "disposition");
  return tgt;
}

function convertArtifactAssessment$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Basic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  tgt.getCode().addCoding().setSystem(TYPE_SYSTEM).setCode(TYPE_CODE);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  return tgt;
}

function convertArtifactAssessment(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Basic'))) {
    return convertArtifactAssessment$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ArtifactAssessment'))) {
    return convertArtifactAssessment$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertArtifactAssessment for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  TYPE_SYSTEM,
  TYPE_CODE,
  V5,
  V6,
  isArtifactAssessment,
  convertArtifactAssessment,
  convertArtifactAssessment$1,
  convertArtifactAssessment$2
});
