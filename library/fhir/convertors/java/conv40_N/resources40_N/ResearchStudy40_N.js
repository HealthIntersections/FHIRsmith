//
// Generated from conv40_N/resources40_N/ResearchStudy40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');

const STATUS_SYSTEM = "http://hl7.org/fhir/research-study-status";
const ROLE_SYSTEM = "http://hl7.org/fhir/research-study-party-role";
const RS = "ResearchStudy";
const RECRUITMENT = "ResearchStudy.recruitment";
const SAME = ["identifier", "title", "protocol", "partOf", "phase", "condition", "keyword", "description", "period", "site", "note"];
const R4_ONLY = ["contact", "relatedArtifact"];
const V5 = ["url", "version", "name", "label", "date", "studyDesign", "descriptionSummary", "result"];
const V6 = ["citeAs", "relatesTo"];
const RECRUITMENT_V5 = ["targetNumber", "actualNumber", "actualGroup"];
const RECRUITMENT_V6 = ["description"];
const STATUS_URL = CrossVersionElements40_N.url(RS, "5.0", "status");
const PROGRESS_URL = CrossVersionElements40_N.url(RS, "5.0", "progressStatus");
const PURPOSE_URL = CrossVersionElements40_N.url(RS, "6.0", "purposeType");
const PARTY_URL = CrossVersionElements40_N.url(RS, "5.0", "associatedParty");
const ENROLLMENT_URL = CrossVersionElements40_N.url(RS, "4.0", "enrollment");
const ARM = "ResearchStudy.arm";
const GROUP = "ResearchStudy.comparisonGroup";
const GROUP_V5 = ["observedGroup"];
const GROUP_V6 = ["targetNumber", "actualNumber", "eligibility"];
const OBJECTIVE = "ResearchStudy.objective";

function convertResearchStudy$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ResearchStudy');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls(RS, "5.0", V5, CrossVersionElements40_N.urls(RS, "6.0", V6, CrossVersionElements40_N.urls(RECRUITMENT, "5.0", RECRUITMENT_V5, CrossVersionElements40_N.urls(RECRUITMENT, "6.0", RECRUITMENT_V6, STATUS_URL, PROGRESS_URL, PURPOSE_URL, PARTY_URL)))));
  CrossVersionElements40_N.r4ElementsToExtensions(src, RS, tgt.getExtension(), R4_ONLY);
  CrossVersionElements40_N.copySameElements$1(src, tgt, SAME);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "status", "progressStatus");
  if (!tgt.hasStatus()) {
    tgt.setStatus("unknown");
  }
  if (src.hasStatus() && !hasProgress(tgt, src.getStatusElement().getValueAsString())) {
    tgt.addProgressStatus(progressFor$1(src.getStatusElement()));
  }
  if (src.hasPrimaryPurposeType()) {
    tgt.addPurposeType(CodeableConcept40_N.convertCodeableConcept$1(src.getPrimaryPurposeType()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "purposeType");
  for (let t of $J.iter(src.getCategory())) {
    tgt.addClassifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getLocation())) {
    tgt.addRegion(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasReasonStopped()) {
    tgt.setWhyStopped(CodeableConcept40_N.convertCodeableConcept$1(src.getReasonStopped()));
  }
  for (let t of $J.iter(src.getFocus())) {
    tgt.addFocus(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  for (let t of $J.iter(src.getEnrollment())) {
    if (!tgt.getRecruitment().hasEligibility()) {
      tgt.getRecruitment().setEligibility(Reference40_N.convertReference$1(t));
    } else {
      tgt.addExtension(ENROLLMENT_URL, Reference40_N.convertReference$1(t));
    }
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt.getRecruitment(), RECRUITMENT, "5.0", RECRUITMENT_V5);
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt.getRecruitment(), RECRUITMENT, "6.0", RECRUITMENT_V6);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "associatedParty");
  let others = $J.JList.from(tgt.getAssociatedPartyList());
  $J.m(tgt.getAssociatedPartyList(), "clear");
  if (src.hasSponsor()) {
    let p = partyFor("sponsor", Reference40_N.convertReference$1(src.getSponsor()));
    if ($J.m(others, "stream").noneMatch((o) => o.equalsDeep(p))) {
      tgt.addAssociatedParty(p);
    }
  }
  if (src.hasPrincipalInvestigator()) {
    let p = partyFor("primary-investigator", Reference40_N.convertReference$1(src.getPrincipalInvestigator()));
    if ($J.m(others, "stream").noneMatch((o) => o.equalsDeep(p))) {
      tgt.addAssociatedParty(p);
    }
  }
  $J.m(tgt.getAssociatedPartyList(), "addAll", others);
  for (let t of $J.iter(src.getArm())) {
    tgt.addComparisonGroup(convertArm$1(t));
  }
  for (let t of $J.iter(src.getObjective())) {
    tgt.addObjective(convertObjective$1(t));
  }
  return tgt;
}

function convertResearchStudy$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ResearchStudy');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls(RS, "4.0", R4_ONLY, ENROLLMENT_URL));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, RS, R4_ONLY);
  CrossVersionElements40_N.copySameElements$2(src, tgt, SAME);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  if (src.hasStatus() && (((src.getStatus() !== "unknown") || src.getStatusElement().hasExtension()) || src.getStatusElement().hasId())) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "status");
  }
  let status = null;
  for (let t of $J.iter(src.getProgressStatusList())) {
    if (t.getActual() && t.getState().hasCoding(STATUS_SYSTEM)) {
      status = t;
    }
  }
  if (status != null) {
    if (Utilities40_N.canHoldR4(tgt.getStatusElement(), codeInSystem(status.getState()))) {
      tgt.getStatusElement().setValueAsString(codeInSystem(status.getState()));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(codingInSystem(status.getState()).getCodeElement(), tgt.getStatusElement());
    } else {
      tgt.setStatusElement(null);
      status = null;
    }
  }
  let allProgress = false;
  for (let t of $J.iter(src.getProgressStatusList())) {
    if ((!$J.same(t, status)) || !t.equalsDeep(progressFor$1(tgt.getStatusElement()))) {
      allProgress = true;
    }
  }
  if (allProgress) {
    for (let t of $J.iter(src.getProgressStatusList())) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(PROGRESS_URL, t));
    }
  }
  for (let t of $J.iter(src.getPurposeTypeList())) {
    if (!tgt.hasPrimaryPurposeType()) {
      tgt.setPrimaryPurposeType(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(PURPOSE_URL, CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  for (let t of $J.iter(src.getClassifierList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getRegionList())) {
    tgt.addLocation(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasWhyStopped()) {
    tgt.setReasonStopped(CodeableConcept40_N.convertCodeableConcept$2(src.getWhyStopped()));
  }
  for (let t of $J.iter(src.getFocusList())) {
    tgt.addFocus(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  if (src.hasRecruitment()) {
    if (src.getRecruitment().hasEligibility()) {
      tgt.addEnrollment(Reference40_N.convertReference$2(src.getRecruitment().getEligibility()));
    }
    CrossVersionElements40_N.elementsToExtensionsForPath(src.getRecruitment(), RECRUITMENT, tgt.getExtension(), "5.0", RECRUITMENT_V5);
    CrossVersionElements40_N.elementsToExtensionsForPath(src.getRecruitment(), RECRUITMENT, tgt.getExtension(), "6.0", RECRUITMENT_V6);
  }
  for (let e of $J.iter(src.getExtensionsByUrl(ENROLLMENT_URL))) {
    tgt.addEnrollment(Reference40_N.convertReference$2($J.cast(e.getValue(), 'r6', 'Reference')));
  }
  let sponsor = null;
  let pi = null;
  for (let t of $J.iter(src.getAssociatedPartyList())) {
    if ((sponsor == null) && isParty(t, "sponsor")) {
      sponsor = t;
    } else if ((pi == null) && isParty(t, "primary-investigator")) {
      pi = t;
    }
  }
  let order = new $J.JList();
  if (sponsor != null) {
    $J.m(order, "add", sponsor);
  }
  if (pi != null) {
    $J.m(order, "add", pi);
  }
  for (let t of $J.iter(src.getAssociatedPartyList())) {
    if ((!$J.same(t, sponsor)) && (!$J.same(t, pi))) {
      $J.m(order, "add", t);
    }
  }
  let all = false;
  for (let i = 0; i < $J.m(order, "size"); i++) {
    all = all || (!$J.same($J.m(order, "get", i), $J.m(src.getAssociatedPartyList(), "get", i)));
  }
  if (sponsor != null) {
    tgt.setSponsor(Reference40_N.convertReference$2(sponsor.getParty()));
  }
  if (pi != null) {
    tgt.setPrincipalInvestigator(Reference40_N.convertReference$2(pi.getParty()));
  }
  for (let t of $J.iter(src.getAssociatedPartyList())) {
    if (all || ((!$J.same(t, sponsor)) && (!$J.same(t, pi)))) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(PARTY_URL, t));
    }
  }
  for (let t of $J.iter(src.getComparisonGroupList())) {
    tgt.addArm(convertArm$2(t));
  }
  for (let t of $J.iter(src.getObjectiveList())) {
    tgt.addObjective(convertObjective$2(t));
  }
  return tgt;
}

function convertResearchStudy(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ResearchStudy'))) {
    return convertResearchStudy$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ResearchStudy'))) {
    return convertResearchStudy$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertResearchStudy for ' + $J.describeArgs(a));
}
function codingInSystem(cc) {
  for (let c of $J.iter(cc.getCodingList())) {
    if ($J.m(STATUS_SYSTEM, "equals", c.getSystem())) {
      return c;
    }
  }
  return null;
}

function progressFor$1(status) {
  let tgt = progressFor$2(status.getValueAsString());
  $J.context('40_N').getVersionConvertor_40_N().copyElement(status, tgt.getState().getCodingFirstRep().getCodeElement());
  return tgt;
}

function progressFor$2(code) {
  let tgt = $J.create('r6', 'ResearchStudy.progressStatus');
  tgt.getState().addCoding().setSystem(STATUS_SYSTEM).setCode(code);
  tgt.setActual(true);
  return tgt;
}

function progressFor(...a) {
  if (a.length === 1 && (a[0] == null || typeof a[0] === 'string')) {
    return progressFor$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return progressFor$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of progressFor for ' + $J.describeArgs(a));
}
function codeInSystem(cc) {
  for (let c of $J.iter(cc.getCodingList())) {
    if ($J.m(STATUS_SYSTEM, "equals", c.getSystem())) {
      return c.getCode();
    }
  }
  return null;
}

function hasProgress(tgt, code) {
  for (let t of $J.iter(tgt.getProgressStatusList())) {
    if (t.getActual() && t.getState().hasCoding(STATUS_SYSTEM, code)) {
      return true;
    }
  }
  return false;
}

function partyFor(role, party) {
  let tgt = $J.create('r6', 'ResearchStudy.associatedParty');
  tgt.getRole().addCoding().setSystem(ROLE_SYSTEM).setCode(role);
  tgt.setParty(party);
  return tgt;
}

function isParty(src, role) {
  return src.hasParty() && src.equalsDeep(partyFor(role, src.getParty()));
}

function convertArm$1(src) {
  let tgt = $J.create('r6', 'ResearchStudy.comparisonGroup');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(GROUP, "5.0", GROUP_V5, CrossVersionElements40_N.urls(GROUP, "6.0", GROUP_V6)));
  CrossVersionElements40_N.r4ElementsToExtensions(src, ARM, tgt.getExtension(), "type");
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, GROUP, "5.0", GROUP_V5);
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, GROUP, "6.0", GROUP_V6);
  return tgt;
}

function convertArm$2(src) {
  let tgt = $J.create('r4', 'ResearchStudy.arm');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url(ARM, "4.0", "type"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, ARM, "type");
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescription(src.getDescription());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getDescriptionElement(), tgt.getDescriptionElement());
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, GROUP, tgt.getExtension(), "5.0", GROUP_V5);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, GROUP, tgt.getExtension(), "6.0", GROUP_V6);
  return tgt;
}

function convertArm(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ResearchStudy.arm'))) {
    return convertArm$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ResearchStudy.comparisonGroup'))) {
    return convertArm$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertArm for ' + $J.describeArgs(a));
}
function convertObjective$1(src) {
  let tgt = $J.create('r6', 'ResearchStudy.objective');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url(OBJECTIVE, "5.0", "description"), CrossVersionElements40_N.url(OBJECTIVE, "6.0", "outcomeMeasure"));
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, OBJECTIVE, "5.0", "description");
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, OBJECTIVE, "6.0", "outcomeMeasure");
  return tgt;
}

function convertObjective$2(src) {
  let tgt = $J.create('r4', 'ResearchStudy.objective');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, OBJECTIVE, tgt.getExtension(), "5.0", "description");
  CrossVersionElements40_N.elementsToExtensionsForPath(src, OBJECTIVE, tgt.getExtension(), "6.0", "outcomeMeasure");
  return tgt;
}

function convertObjective(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ResearchStudy.objective'))) {
    return convertObjective$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ResearchStudy.objective'))) {
    return convertObjective$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertObjective for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  STATUS_SYSTEM,
  ROLE_SYSTEM,
  RS,
  RECRUITMENT,
  SAME,
  R4_ONLY,
  V5,
  V6,
  RECRUITMENT_V5,
  RECRUITMENT_V6,
  STATUS_URL,
  PROGRESS_URL,
  PURPOSE_URL,
  PARTY_URL,
  ENROLLMENT_URL,
  ARM,
  GROUP,
  GROUP_V5,
  GROUP_V6,
  OBJECTIVE,
  convertResearchStudy,
  convertResearchStudy$1,
  convertResearchStudy$2,
  codingInSystem,
  progressFor,
  progressFor$1,
  progressFor$2,
  codeInSystem,
  hasProgress,
  partyFor,
  isParty,
  convertArm,
  convertArm$1,
  convertArm$2,
  convertObjective,
  convertObjective$1,
  convertObjective$2
});
