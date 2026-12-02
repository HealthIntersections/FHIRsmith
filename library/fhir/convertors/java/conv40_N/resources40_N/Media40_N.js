//
// Generated from conv40_N/resources40_N/Media40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const STATUS_EXTENSION_URL = CrossVersionElements40_N.url("Media", "4.0", "status");
const R4_ONLY = ["partOf", "view", "reasonCode", "deviceName", "device", "note"];
const LISTS = ["category", "modality", "context", "author", "content"];
const DR_ONLY = ["version", "docStatus", "type", "event", "facilityType", "practiceSetting", "attester", "custodian", "relatesTo", "description", "securityLabel"];
const V6 = ["bodyStructure", "related"];
const MEDIA_SIZE = ["height", "width", "frames", "duration"];

function isMedia(src) {
  return src.hasExtension(STATUS_EXTENSION_URL);
}

function convertMedia$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DocumentReference');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DocumentReference", "5.0", DR_ONLY, CrossVersionElements40_N.urls("DocumentReference", "5.0", LISTS, CrossVersionElements40_N.urls("DocumentReference", "6.0", V6, CrossVersionElements40_N.url("DocumentReference", "5.0", "status"), CrossVersionElements40_N.url("DocumentReference", "5.0", "period"), CrossVersionElements40_N.url("DocumentReference", "5.0", "date")))));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Media", tgt.getExtension(), R4_ONLY);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    CrossVersionElements40_N.r4ElementsToExtensions(src, "Media", tgt.getExtension(), "status");
    tgt.setStatus((src.getStatus() === "entered-in-error") ? "entered-in-error" : "current");
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "status");
  if (src.hasType()) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasModality()) {
    tgt.addModality(CodeableConcept40_N.convertCodeableConcept$1(src.getModality()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.addContext(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasCreatedPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getCreatedPeriod()));
  } else if (src.hasCreated()) {
    CrossVersionElements40_N.r4ElementsToExtensions(src, "Media", tgt.getExtension(), "created");
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "period");
  if (src.hasIssued()) {
    tgt.getDateElement().setValueAsString(src.getIssuedElement().getValueAsString());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getIssuedElement(), tgt.getDateElement());
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "date");
  if (src.hasOperator()) {
    tgt.addAuthor(Reference40_N.convertReference$1(src.getOperator()));
  }
  if (src.hasBodySite()) {
    tgt.addBodyStructure(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getBodySite()));
  }
  if (src.hasContent()) {
    let att = Attachment40_N.convertAttachment$1(src.getContent());
    tgt.addContent().setAttachment(att);
    for (let n of $J.iter(MEDIA_SIZE)) {
      let p = src.getChildByName(n);
      if (p.hasValues()) {
        if (att.getChildByName(n).hasValues()) {
          CrossVersionElements40_N.r4ElementsToExtensions(src, "Media", tgt.getExtension(), n);
        } else {
          att.setProperty(n, $J.context('40_N').getVersionConvertor_40_N().convertType($J.m(p.getValues(), "get", 0)));
        }
      }
    }
  } else {
    CrossVersionElements40_N.r4ElementsToExtensions(src, "Media", tgt.getExtension(), MEDIA_SIZE);
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", LISTS);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", DR_ONLY);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  return tgt;
}

function convertMedia$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Media');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Media", "4.0", R4_ONLY, CrossVersionElements40_N.urls("Media", "4.0", MEDIA_SIZE, STATUS_EXTENSION_URL, CrossVersionElements40_N.url("Media", "4.0", "created"))));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Media", R4_ONLY);
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Media", "status", "created");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus() && !src.getStatusElement().equalsDeep(derivedStatus(tgt))) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "status");
  }
  for (let t of $J.iter(src.getCategoryList())) {
    if (!tgt.hasType()) {
      tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      rest$1(tgt, "category", t);
    }
  }
  for (let t of $J.iter(src.getModalityList())) {
    if (!tgt.hasModality()) {
      tgt.setModality(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      rest$1(tgt, "modality", t);
    }
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  for (let t of $J.iter(src.getContextList())) {
    if (!tgt.hasEncounter()) {
      tgt.setEncounter(Reference40_N.convertReference$2(t));
    } else {
      rest$1(tgt, "context", t);
    }
  }
  if (src.hasPeriod()) {
    if (!tgt.hasCreated()) {
      tgt.setCreated(Period40_N.convertPeriod$2(src.getPeriod()));
    } else {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "period");
    }
  }
  if (src.hasDate()) {
    try {
      tgt.getIssuedElement().setValueAsString(src.getDateElement().getValueAsString());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getDateElement(), tgt.getIssuedElement());
    } catch ($e) {
      if ($J.isException($e, ["Exception"])) {
        tgt.setIssuedElement(null);
        CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "date");
      } else {
        throw $e;
      }
    }
  }
  for (let t of $J.iter(src.getAuthorList())) {
    if (!tgt.hasOperator()) {
      tgt.setOperator(Reference40_N.convertReference$2(t));
    } else {
      rest$1(tgt, "author", t);
    }
  }
  for (let t of $J.iter(src.getBodyStructureList())) {
    if (!tgt.hasBodySite()) {
      tgt.setBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
    } else {
      rest$2(tgt, "bodyStructure", t, "6.0");
    }
  }
  for (let t of $J.iter(src.getContentList())) {
    if (((((!tgt.hasContent() && t.hasAttachment()) && !t.hasProfile()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      let att = Attachment40_N.convertAttachment$2(t.getAttachment());
      tgt.setContent(att);
      for (let n of $J.iter(MEDIA_SIZE)) {
        let url = CrossVersionElements40_N.url("Attachment", "5.0", n);
        if ((att.hasExtension(url) && !tgt.getChildByName(n).hasValues()) && !src.hasExtension(CrossVersionElements40_N.url("Media", "4.0", n))) {
          tgt.setProperty(n, att.getExtensionByUrl(url).getValue());
          $J.m(att.getExtension(), "removeIf", (e) => $J.m(url, "equals", e.getUrl()));
        }
      }
    } else {
      rest$1(tgt, "content", t);
    }
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Media", MEDIA_SIZE);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", DR_ONLY);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "related");
  return tgt;
}

function convertMedia(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Media'))) {
    return convertMedia$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DocumentReference'))) {
    return convertMedia$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedia for ' + $J.describeArgs(a));
}
function derivedStatus(tgt) {
  let dr = $J.create('r6', 'DocumentReference');
  if (tgt.hasStatus()) {
    dr.setStatus((tgt.getStatus() === "entered-in-error") ? "entered-in-error" : "current");
  }
  return dr.getStatusElement();
}

function rest$1(tgt, name, value) {
  rest$2(tgt, name, value, "5.0");
}

function rest$2(tgt, name, value, version) {
  let holder = $J.create('r6', 'DocumentReference');
  holder.setProperty(name, value);
  CrossVersionElements40_N.elementsToExtensions(holder, tgt.getExtension(), version, name);
}

function rest(...a) {
  if (a.length === 4 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Media')) && (a[1] == null || typeof a[1] === 'string') && (a[2] == null || $J.isInstance(a[2], 'r6', 'Base')) && (a[3] == null || typeof a[3] === 'string')) {
    return rest$2(...a);
  }
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Media')) && (a[1] == null || typeof a[1] === 'string') && (a[2] == null || $J.isInstance(a[2], 'r6', 'Base'))) {
    return rest$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of rest for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  STATUS_EXTENSION_URL,
  R4_ONLY,
  LISTS,
  DR_ONLY,
  V6,
  MEDIA_SIZE,
  isMedia,
  convertMedia,
  convertMedia$1,
  convertMedia$2,
  derivedStatus,
  rest,
  rest$1,
  rest$2
});
