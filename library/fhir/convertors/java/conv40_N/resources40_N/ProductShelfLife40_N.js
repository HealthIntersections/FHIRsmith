//
// Generated from conv40_N/resources40_N/ProductShelfLife40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const BackboneElement40_N = require('../datatypes40_N/BackboneElement40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Quantity40_N = require('../datatypes40_N/general40_N/Quantity40_N');


function convertProductShelfLife$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ProductShelfLife');
  BackboneElement40_N.copyBackboneElement$4(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "ProductShelfLife", tgt.getExtension(), "identifier");
  let url5 = CrossVersionElements40_N.url("ProductShelfLife", "5.0", "period");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url5, "equals", e.getUrl()));
  if (src.hasPeriod()) {
    let d = $J.create('r6', 'Duration');
    Quantity40_N.copyQuantity$1(src.getPeriod(), d);
    tgt.setPeriod(d);
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "ProductShelfLife", "5.0", "period");
  for (let t of $J.iter(src.getSpecialPrecautionsForStorage())) {
    tgt.addSpecialPrecautionsForStorage(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  return tgt;
}

function convertProductShelfLife$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ProductShelfLife');
  BackboneElement40_N.copyBackboneElement$3(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  let idUrl = CrossVersionElements40_N.url("ProductShelfLife", "4.0", "identifier");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(idUrl, "equals", e.getUrl()));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "ProductShelfLife", "identifier");
  if (src.hasPeriodDuration()) {
    tgt.setPeriod(Quantity40_N.convertQuantity$2(src.getPeriodDuration()));
  } else if (src.hasPeriod()) {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "ProductShelfLife", tgt.getExtension(), "5.0", "period");
  }
  for (let t of $J.iter(src.getSpecialPrecautionsForStorageList())) {
    tgt.addSpecialPrecautionsForStorage(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  return tgt;
}

function convertProductShelfLife(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ProductShelfLife'))) {
    return convertProductShelfLife$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ProductShelfLife'))) {
    return convertProductShelfLife$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProductShelfLife for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertProductShelfLife,
  convertProductShelfLife$1,
  convertProductShelfLife$2
});
