//
// Generated from conv40_N/resources40_N/BodyStructure40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertBodyStructure$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'BodyStructure');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("BodyStructure", "5.0", ["includedStructure", "excludedStructure"]));
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$1(src.getActiveElement()));
  }
  if ((src.hasLocation() || src.hasLocationQualifier()) || src.hasMorphology()) {
    let is = tgt.addIncludedStructure();
    if (src.hasLocation()) {
      is.setStructure(CodeableConcept40_N.convertCodeableConcept$1(src.getLocation()));
    }
    for (let t of $J.iter(src.getLocationQualifier())) {
      is.addQualifier(CodeableConcept40_N.convertCodeableConcept$1(t));
    }
    if (src.hasMorphology()) {
      is.addMorphology(CodeableConcept40_N.convertCodeableConcept$1(src.getMorphology()));
    }
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "includedStructure", "excludedStructure");
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getImage())) {
    tgt.addImage(Attachment40_N.convertAttachment$1(t));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$1(src.getPatient()));
  }
  return tgt;
}

function convertBodyStructure$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'BodyStructure');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasActive()) {
    tgt.setActiveElement(Boolean40_N.convertBoolean$2(src.getActiveElement()));
  }
  let first = true;
  for (let t of $J.iter(src.getIncludedStructureList())) {
    if (first && isSimpleIncludedStructure(t)) {
      if (t.hasStructure()) {
        tgt.setLocation(CodeableConcept40_N.convertCodeableConcept$2(t.getStructure()));
      }
      for (let q of $J.iter(t.getQualifierList())) {
        tgt.addLocationQualifier(CodeableConcept40_N.convertCodeableConcept$2(q));
      }
      if (t.hasMorphology()) {
        tgt.setMorphology(CodeableConcept40_N.convertCodeableConcept$2(t.getMorphologyFirstRep()));
      }
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("BodyStructure", "5.0", "includedStructure"), t));
    }
    first = false;
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "excludedStructure");
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getImageList())) {
    tgt.addImage(Attachment40_N.convertAttachment$2(t));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getPatient()));
  }
  return tgt;
}

function convertBodyStructure(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'BodyStructure'))) {
    return convertBodyStructure$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BodyStructure'))) {
    return convertBodyStructure$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBodyStructure for ' + $J.describeArgs(a));
}
function isSimpleIncludedStructure(t) {
  return ((((((((t.hasStructure() && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) && !t.hasLaterality()) && !t.hasBodyLandmarkOrientation()) && !t.hasSpatialReference()) && !t.hasImage()) && !t.hasOrigin()) && ($J.m(t.getMorphologyList(), "size") <= 1);
}

Object.assign(module.exports, {
  convertBodyStructure,
  convertBodyStructure$1,
  convertBodyStructure$2,
  isSimpleIncludedStructure
});
