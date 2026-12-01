//
// Generated from conv40_N/resources40_N/ResearchSubject40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');

const STATUS_SYSTEM = "http://hl7.org/fhir/research-subject-status";
const R4_ONLY = ["assignedArm", "actualArm"];
const V6 = ["subjectMilestone", "comparisonGroup"];

function convertResearchSubject$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ResearchSubject');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ResearchSubject", "6.0", V6, CrossVersionElements40_N.url("ResearchSubject", "5.0", "status"), CrossVersionElements40_N.url("ResearchSubject", "6.0", "subjectState"), CrossVersionElements40_N.url("ResearchSubject", "6.0", "consent")));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ResearchSubject", tgt.getExtension(), R4_ONLY);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "status");
  if (!tgt.hasStatus()) {
    tgt.setStatus("unknown");
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasStudy()) {
    tgt.setStudy(Reference40_N.convertReference$1(src.getStudy()));
  }
  if (src.hasIndividual()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getIndividual()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subjectState");
  if (src.hasStatus() && !tgt.hasSubjectState()) {
    let state = tgt.addSubjectState();
    state.getCode().addCoding().setSystem(STATUS_SYSTEM).setCode(src.getStatusElement().getValueAsString());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getStatusElement(), state.getCode().getCodingFirstRep().getCodeElement());
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  if (src.hasConsent()) {
    tgt.addConsent(Reference40_N.convertReference$1(src.getConsent()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "consent");
  return tgt;
}

function convertResearchSubject$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ResearchSubject');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ResearchSubject", "4.0", R4_ONLY));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ResearchSubject", R4_ONLY);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus() && (((src.getStatus() !== "unknown") || src.getStatusElement().hasExtension()) || src.getStatusElement().hasId())) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "status");
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasStudy()) {
    tgt.setStudy(Reference40_N.convertReference$2(src.getStudy()));
  }
  if (src.hasSubject()) {
    tgt.setIndividual(Reference40_N.convertReference$2(src.getSubject()));
  }
  let status = null;
  for (let t of $J.iter(src.getSubjectStateList())) {
    if (t.getCode().hasCoding(STATUS_SYSTEM)) {
      status = t;
    }
  }
  if (status != null) {
    if (Utilities40_N.canHoldR4(tgt.getStatusElement(), codeInSystem(status))) {
      tgt.getStatusElement().setValueAsString(codeInSystem(status));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(codingInSystem(status).getCodeElement(), tgt.getStatusElement());
    } else {
      tgt.setStatusElement(null);
      status = null;
    }
  }
  let url = CrossVersionElements40_N.url("ResearchSubject", "6.0", "subjectState");
  let all = false;
  for (let t of $J.iter(src.getSubjectStateList())) {
    if ((!$J.same(t, status)) || !isJustTheCode(t)) {
      all = true;
    }
  }
  for (let t of $J.iter(src.getSubjectStateList())) {
    if (all) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(url, t));
    }
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  for (let t of $J.iter(src.getConsentList())) {
    if (!tgt.hasConsent()) {
      tgt.setConsent(Reference40_N.convertReference$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("ResearchSubject", "6.0", "consent"), Reference40_N.convertReference$2(t));
    }
  }
  return tgt;
}

function convertResearchSubject(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ResearchSubject'))) {
    return convertResearchSubject$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ResearchSubject'))) {
    return convertResearchSubject$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertResearchSubject for ' + $J.describeArgs(a));
}
function codingInSystem(state) {
  for (let c of $J.iter(state.getCode().getCodingList())) {
    if ($J.m(STATUS_SYSTEM, "equals", c.getSystem())) {
      return c;
    }
  }
  return null;
}

function codeInSystem(state) {
  for (let c of $J.iter(state.getCode().getCodingList())) {
    if ($J.m(STATUS_SYSTEM, "equals", c.getSystem())) {
      return c.getCode();
    }
  }
  return null;
}

function isJustTheCode(state) {
  let regenerated = $J.create('r6', 'ResearchSubject.subjectState');
  regenerated.getCode().addCoding().setSystem(STATUS_SYSTEM).setCodeElement(codingInSystem(state).getCodeElement().copy(null));
  return state.equalsDeep(regenerated);
}

Object.assign(module.exports, {
  STATUS_SYSTEM,
  R4_ONLY,
  V6,
  convertResearchSubject,
  convertResearchSubject$1,
  convertResearchSubject$2,
  codingInSystem,
  codeInSystem,
  isJustTheCode
});
