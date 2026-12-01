//
// Generated from conv40_N/resources40_N/Substance40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function isSimpleInstance(t) {
  return ((!t.hasIdentifier() && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension();
}

function convertSubstance$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Substance');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Substance", tgt.getExtension(), "ingredient");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertFHIRSubstanceStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (($J.m(src.getInstance(), "size") === 1) && isSimpleInstance(src.getInstanceFirstRep())) {
    let t = src.getInstanceFirstRep();
    if (t.hasExpiry()) {
      tgt.setExpiryElement(DateTime40_N.convertDateTime$1(t.getExpiryElement()));
    }
    if (t.hasQuantity()) {
      tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(t.getQuantity()));
    }
  } else {
    CrossVersionElements40_N.r4ElementsToExtensions(src, "Substance", tgt.getExtension(), "instance");
  }
  return tgt;
}

function convertSubstance$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Substance');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Substance", "4.0", ["ingredient", "instance"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Substance", "ingredient");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertFHIRSubstanceStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasExpiry() || src.hasQuantity()) {
    let t = tgt.addInstance();
    if (src.hasExpiry()) {
      t.setExpiryElement(DateTime40_N.convertDateTime$2(src.getExpiryElement()));
    }
    if (src.hasQuantity()) {
      t.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
    }
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Substance", "instance");
  return tgt;
}

function convertSubstance(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Substance'))) {
    return convertSubstance$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Substance'))) {
    return convertSubstance$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSubstance for ' + $J.describeArgs(a));
}
function convertFHIRSubstanceStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Substance.FHIRSubstanceStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFHIRSubstanceStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Substance.FHIRSubstanceStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFHIRSubstanceStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertFHIRSubstanceStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertFHIRSubstanceStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFHIRSubstanceStatus for ' + $J.describeArgs(a));
}
function convertSubstanceInstanceComponent$1(src, tgt) {
  if (src.hasIdentifier()) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  if (src.hasExpiry()) {
    tgt.setExpiryElement(DateTime40_N.convertDateTime$1(src.getExpiryElement()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
}

function convertSubstanceInstanceComponent$2(src) {
  let tgt = $J.create('r4', 'Substance.instance');
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasExpiry()) {
    tgt.setExpiryElement(DateTime40_N.convertDateTime$2(src.getExpiryElement()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  return tgt;
}

function convertSubstanceInstanceComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Substance.instance')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Substance'))) {
    return convertSubstanceInstanceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Substance'))) {
    return convertSubstanceInstanceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSubstanceInstanceComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  isSimpleInstance,
  convertSubstance,
  convertSubstance$1,
  convertSubstance$2,
  convertFHIRSubstanceStatus,
  convertFHIRSubstanceStatus$1,
  convertFHIRSubstanceStatus$2,
  convertSubstanceInstanceComponent,
  convertSubstanceInstanceComponent$1,
  convertSubstanceInstanceComponent$2
});
