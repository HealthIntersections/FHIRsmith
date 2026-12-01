//
// Generated from conv40_N/resources40_N/NutritionIntake40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const TYPE_SYSTEM = "http://hl7.org/fhir/fhir-types";
const TYPE_CODE = "NutritionIntake";
const V5 = ["basedOn", "partOf", "status", "statusReason", "code", "encounter", "occurrence", "recorded", "reported", "performer", "location", "derivedFrom", "reason", "note"];
const V6 = ["nutritionItem"];

function isNutritionIntake(src) {
  return src.getCode().hasCoding(TYPE_SYSTEM, TYPE_CODE);
}

function convertNutritionIntake$1(src) {
  if (src == null) {
    return null;
  }
  if (!isNutritionIntake(src)) {
    throw new $J.FHIRException("Error in logic: this basic resource is not a NutritionIntake");
  }
  let tgt = $J.create('r6', 'NutritionIntake');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("NutritionIntake", "5.0", V5, CrossVersionElements40_N.urls("NutritionIntake", "6.0", V6)));
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  return tgt;
}

function convertNutritionIntake$2(src) {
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
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  return tgt;
}

function convertNutritionIntake(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Basic'))) {
    return convertNutritionIntake$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionIntake'))) {
    return convertNutritionIntake$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionIntake for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  TYPE_SYSTEM,
  TYPE_CODE,
  V5,
  V6,
  isNutritionIntake,
  convertNutritionIntake,
  convertNutritionIntake$1,
  convertNutritionIntake$2
});
