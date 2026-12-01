//
// Generated from conv40_N/datatypes40_N/general40_N/CodeableConcept40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Coding40_N = require('./Coding40_N');
const Reference40_N = require('../special40_N/Reference40_N');
const String40_N = require('../primitive40_N/String40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');


function convertCodeableConcept$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let t of $J.iter(src.getCoding())) {
    tgt.addCoding(Coding40_N.convertCoding(t));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString(src.getTextElement()));
  }
  return tgt;
}

function convertCodeableConcept$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let t of $J.iter(src.getCodingList())) {
    tgt.addCoding(Coding40_N.convertCoding(t));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString(src.getTextElement()));
  }
  return tgt;
}

function convertCodeableConcept(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeableConcept'))) {
    return convertCodeableConcept$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertCodeableConcept$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCodeableConcept for ' + $J.describeArgs(a));
}
function convertCodeableConceptToCodeableReference(src) {
  return (src == null) ? null : convertChoiceToCodeableReference(src);
}

function convertCodeableReferenceToCodeableConcept(src) {
  if (src == null) {
    return null;
  }
  let tgt = src.hasConcept() ? convertCodeableConcept(src.getConcept()) : $J.create('r4', 'CodeableConcept');
  if (src.hasReference()) {
    tgt.addExtension(VersionConvertorConstants.EXT_CODEABLE_REFERENCE_REFERENCE, Reference40_N.convertReference(src.getReference()));
  }
  return tgt;
}

function convertCodeableReferenceToChoice(src) {
  if (src == null) {
    return null;
  }
  if (src.hasConcept()) {
    let tgt = convertCodeableConcept(src.getConcept());
    if (src.hasReference()) {
      tgt.addExtension(VersionConvertorConstants.EXT_CODEABLE_REFERENCE_REFERENCE, Reference40_N.convertReference(src.getReference()));
    }
    return tgt;
  } else if (src.hasReference()) {
    return Reference40_N.convertReference(src.getReference());
  } else {
    return null;
  }
}

function convertChoiceToCodeableReference(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableReference');
  if ($J.isInstance(src, 'r4', 'CodeableConcept')) {
    let cc = $J.cast(src, 'r4', 'CodeableConcept');
    tgt.setConcept(convertCodeableConcept(cc));
    let ext = cc.getExtensionByUrl(VersionConvertorConstants.EXT_CODEABLE_REFERENCE_REFERENCE);
    if ((ext != null) && ($J.isInstance(ext.getValue(), 'r4', 'Reference'))) {
      tgt.getConcept().removeExtension(VersionConvertorConstants.EXT_CODEABLE_REFERENCE_REFERENCE);
      tgt.setReference(Reference40_N.convertReference($J.cast(ext.getValue(), 'r4', 'Reference')));
      if ($J.m(tgt.getConcept(), "isEmpty")) {
        tgt.setConcept(null);
      }
    }
  } else if ($J.isInstance(src, 'r4', 'Reference')) {
    tgt.setReference(Reference40_N.convertReference($J.cast(src, 'r4', 'Reference')));
  } else {
    throw new $J.FHIRException(("Unable to convert a " + src.fhirType()) + " to a CodeableReference");
  }
  return tgt;
}

function convertCodeableConceptToCoding(src, url) {
  if (src == null) {
    return null;
  }
  let tgt = src.hasCoding() ? Coding40_N.convertCoding(src.getCodingFirstRep()) : $J.create('r4', 'Coding');
  if (((($J.m(src.getCodingList(), "size") !== 1) || src.hasText()) || src.hasId()) || src.hasExtension()) {
    tgt.addExtension(url, convertCodeableConcept(src));
  }
  return tgt;
}

function convertCodingToCodeableConcept(src, url) {
  if (src == null) {
    return null;
  }
  if (src.hasExtension(url) && ($J.isInstance(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'))) {
    return convertCodeableConcept($J.cast(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'));
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  tgt.addCoding(Coding40_N.convertCoding(src));
  return tgt;
}

function convertCodeableConceptToString(src, url) {
  if (src == null) {
    return null;
  }
  let tgt = src.hasText() ? String40_N.convertString(src.getTextElement()) : $J.prim('r4', 'string', src.hasCoding() ? src.getCodingFirstRep().getCode() : null);
  if ((src.hasCoding() || src.hasId()) || src.hasExtension()) {
    tgt.addExtension(url, convertCodeableConcept(src));
  }
  return tgt;
}

function convertStringToCodeableConcept(src, url) {
  if (src == null) {
    return null;
  }
  if (src.hasExtension(url) && ($J.isInstance(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'))) {
    return convertCodeableConcept($J.cast(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'));
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  tgt.setTextElement(String40_N.convertString(src));
  return tgt;
}

function convertReasonsToR6(codes, references, tgt) {
  let list = new $J.JList();
  let index = new $J.IdentityMap();
  for (let t of $J.iter(codes)) {
    let cr = convertCodeableConceptToCodeableReference(t);
    takeIndex(t, cr.getConcept(), cr, index);
    $J.m(list, "add", cr);
  }
  for (let t of $J.iter(references)) {
    let cr = Reference40_N.convertReferenceToCodeableReference(t);
    takeIndex(t, cr.getReference(), cr, index);
    $J.m(list, "add", cr);
  }
  if (!$J.m(index, "isEmpty")) {
    $J.m(list, "sort", (a, b) => $J.Integer.compare($J.m(index, "getOrDefault", a, $J.Integer.MAX_VALUE), $J.m(index, "getOrDefault", b, $J.Integer.MAX_VALUE)));
  }
  $J.m(tgt, "addAll", list);
}

function takeIndex(src, tgt, cr, index) {
  let ext = src.getExtensionByUrl(VersionConvertorConstants.EXT_GROUP_INDEX);
  if (((ext != null) && ($J.isInstance(ext.getValue(), 'r4', 'IntegerType'))) && ($J.cast(ext.getValue(), 'r4', 'IntegerType')).hasValue()) {
    $J.m(index, "put", cr, ($J.cast(ext.getValue(), 'r4', 'IntegerType')).getValue());
  }
  if (tgt != null) {
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(VersionConvertorConstants.EXT_GROUP_INDEX, "equals", e.getUrl()));
  }
}

function convertReasonsToR4(src, codes, references) {
  let reordered = false;
  let sawReference = false;
  for (let t of $J.iter(src)) {
    if (t.hasConcept() && sawReference) {
      reordered = true;
    }
    if (!t.hasConcept() && t.hasReference()) {
      sawReference = true;
    }
  }
  for (let i = 0; i < $J.m(src, "size"); i++) {
    let t = $J.m(src, "get", i);
    let e = null;
    if (t.hasConcept()) {
      e = convertCodeableReferenceToCodeableConcept(t);
      $J.m(codes, "add", $J.cast(e, 'r4', 'CodeableConcept'));
    } else if (t.hasReference()) {
      e = Reference40_N.convertReference(t.getReference());
      $J.m(references, "add", $J.cast(e, 'r4', 'Reference'));
    }
    if ((e != null) && reordered) {
      e.addExtension(VersionConvertorConstants.EXT_GROUP_INDEX, $J.prim('r4', 'integer', i));
    }
  }
}

function keepCodeableConcept(src, tgt, regenerated, url) {
  if (((tgt != null) && (src != null)) && ((regenerated == null) || !src.equalsDeep(regenerated))) {
    tgt.addExtension(url, convertCodeableConcept(src));
  }
}

function keptCodeableConcept(src, url) {
  if (((src != null) && src.hasExtension(url)) && ($J.isInstance(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'))) {
    return convertCodeableConcept($J.cast(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'));
  }
  return null;
}

Object.assign(module.exports, {
  convertCodeableConcept,
  convertCodeableConceptToCodeableReference,
  convertCodeableReferenceToCodeableConcept,
  convertCodeableReferenceToChoice,
  convertChoiceToCodeableReference,
  convertCodeableConceptToCoding,
  convertCodingToCodeableConcept,
  convertCodeableConceptToString,
  convertStringToCodeableConcept,
  convertReasonsToR6,
  takeIndex,
  convertReasonsToR4,
  keepCodeableConcept,
  keptCodeableConcept
});
