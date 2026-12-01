//
// Generated from conv40_N/datatypes40_N/special40_N/Reference40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CodeableConcept40_N = require('../general40_N/CodeableConcept40_N');
const Identifier40_N = require('../general40_N/Identifier40_N');
const String40_N = require('../primitive40_N/String40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');

const EXT_DISPLAY = "http://hl7.org/fhir/StructureDefinition/display";

function convertReference$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Reference');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasReference()) {
    tgt.setReferenceElement(String40_N.convertString$1(src.getReferenceElement_()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUri$1(src.getTypeElement()));
  }
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  return tgt;
}

function convertReference$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Reference');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasReference()) {
    tgt.setReferenceElement(String40_N.convertString$2(src.getReferenceElement_()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUri$2(src.getTypeElement()));
  }
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifier()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  return tgt;
}

function convertReference(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Reference'))) {
    return convertReference$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Reference'))) {
    return convertReference$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertReference for ' + $J.describeArgs(a));
}
function convertReferenceToCodeableReference(src) {
  let tgt = $J.create('r6', 'CodeableReference');
  tgt.setReference(convertReference$1(src));
  let url = VersionConvertorConstants.EXT_CODEABLE_REFERENCE_CONCEPT;
  if (src.hasExtension(url) && ($J.isInstance(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'))) {
    tgt.setConcept(CodeableConcept40_N.convertCodeableConcept$1($J.cast(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept')));
    $J.m(tgt.getReference().getExtension(), "removeIf", (e) => $J.m(url, "equals", e.getUrl()));
    if ($J.m(tgt.getReference(), "isEmpty")) {
      tgt.setReference(null);
    }
  }
  let marker = VersionConvertorConstants.EXT_ORIGINAL_DATATYPE;
  if ($J.m("CodeableReference", "equals", src.getExtensionString(marker)) && tgt.hasReference()) {
    let r = tgt.getReference();
    $J.m(r.getExtension(), "removeIf", (e) => $J.m(marker, "equals", e.getUrl()));
    tgt.setId(r.getId());
    r.setId(null);
    $J.m(tgt.getExtension(), "addAll", r.getExtension());
    $J.m(r.getExtension(), "clear");
    if ($J.m(r, "isEmpty")) {
      tgt.setReference(null);
    }
  }
  return tgt;
}

function convertCodeableReferenceToReference(src) {
  if (src == null) {
    return null;
  }
  let tgt = src.hasReference() ? convertReference$2(src.getReference()) : $J.create('r4', 'Reference');
  if (((src.hasId() || src.hasExtension()) && !tgt.hasId()) && !tgt.hasExtension()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
    tgt.addExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, $J.prim('r4', 'code', "CodeableReference"));
  }
  if (src.hasConcept()) {
    tgt.addExtension(VersionConvertorConstants.EXT_CODEABLE_REFERENCE_CONCEPT, CodeableConcept40_N.convertCodeableConcept$2(src.getConcept()));
  }
  return tgt;
}

function convertReferenceToCanonical$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.prim('r6', 'canonical');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasReference()) {
    tgt.setValue(src.getReference());
  }
  if (src.hasDisplay()) {
    tgt.addExtension(EXT_DISPLAY, $J.prim('r6', 'string', src.getDisplay()));
  }
  return tgt;
}

function convertReferenceToCanonical$2(src, url) {
  let tgt = convertReferenceToCanonical$1(src);
  if ((tgt != null) && referenceHasMore(src)) {
    tgt.addExtension(url, convertReference$1(src));
  }
  return tgt;
}

function convertReferenceToCanonical$3(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Reference');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setReference(src.getValue());
  }
  restoreDisplay(tgt);
  return tgt;
}

function convertReferenceToCanonical(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Reference')) && (a[1] == null || typeof a[1] === 'string')) {
    return convertReferenceToCanonical$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Reference'))) {
    return convertReferenceToCanonical$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CanonicalType'))) {
    return convertReferenceToCanonical$3(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertReferenceToCanonical for ' + $J.describeArgs(a));
}
function referenceHasMore(src) {
  return ((((src.getReferenceElement_().hasId() || src.getReferenceElement_().hasExtension()) || src.getDisplayElement().hasId()) || src.getDisplayElement().hasExtension()) || src.hasType()) || src.hasIdentifier();
}

function convertCanonicalToReference$1(src, url) {
  if (src == null) {
    return null;
  }
  if (src.hasExtension(url) && ($J.isInstance(src.getExtensionByUrl(url).getValue(), 'r6', 'Reference'))) {
    return convertReference$2($J.cast(src.getExtensionByUrl(url).getValue(), 'r6', 'Reference'));
  }
  return convertCanonicalToReference$2(src);
}

function convertCanonicalToReference$2(src) {
  let dst = $J.construct('r4', 'Reference', null, src.getValue());
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, dst);
  restoreDisplay(dst);
  return dst;
}

function convertCanonicalToReference(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CanonicalType')) && (a[1] == null || typeof a[1] === 'string')) {
    return convertCanonicalToReference$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CanonicalType'))) {
    return convertCanonicalToReference$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCanonicalToReference for ' + $J.describeArgs(a));
}
function restoreDisplay(tgt) {
  if (tgt.hasExtension(EXT_DISPLAY)) {
    tgt.setDisplay(tgt.getExtensionByUrl(EXT_DISPLAY).getValue().primitiveValue());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(EXT_DISPLAY, "equals", e.getUrl()));
  }
}

function convertReferenceFromString(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Reference');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setReference(src.primitiveValue());
  }
  return tgt;
}

Object.assign(module.exports, {
  EXT_DISPLAY,
  convertReference,
  convertReference$1,
  convertReference$2,
  convertReferenceToCodeableReference,
  convertCodeableReferenceToReference,
  convertReferenceToCanonical,
  convertReferenceToCanonical$1,
  convertReferenceToCanonical$2,
  convertReferenceToCanonical$3,
  referenceHasMore,
  convertCanonicalToReference,
  convertCanonicalToReference$1,
  convertCanonicalToReference$2,
  restoreDisplay,
  convertReferenceFromString
});
