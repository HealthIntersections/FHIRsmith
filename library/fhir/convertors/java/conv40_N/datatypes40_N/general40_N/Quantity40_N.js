//
// Generated from conv40_N/datatypes40_N/general40_N/Quantity40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Code40_N = require('../primitive40_N/Code40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Decimal40_N = require('../primitive40_N/Decimal40_N');
const String40_N = require('../primitive40_N/String40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');


function convertQuantity$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Quantity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setValueElement(Decimal40_N.convertDecimal$1(src.getValueElement()));
  }
  if (src.hasComparator()) {
    tgt.setComparatorElement(CrossVersionElements40_N.toR6Code(src.getComparatorElement(), convertQuantityComparator$1(src.getComparatorElement()), src.fhirType(), "comparator"));
  }
  if (src.hasUnit()) {
    tgt.setUnitElement(String40_N.convertString$1(src.getUnitElement()));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$1(src.getSystemElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  return tgt;
}

function convertQuantity$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Quantity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setValueElement(Decimal40_N.convertDecimal$2(src.getValueElement()));
  }
  if (src.hasComparator()) {
    tgt.setComparatorElement(CrossVersionElements40_N.toR4Code(src.getComparatorElement(), convertQuantityComparator$2(src.getComparatorElement()), src.fhirType(), "comparator"));
  }
  if (src.hasUnit()) {
    tgt.setUnitElement(String40_N.convertString$2(src.getUnitElement()));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$2(src.getSystemElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  return tgt;
}

function convertQuantity(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Quantity'))) {
    return convertQuantity$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Quantity'))) {
    return convertQuantity$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuantity for ' + $J.describeArgs(a));
}
function convertQuantityComparator$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.QuantityComparator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "<":
        tgt.setValue("<");
        break;
      case "<=":
        tgt.setValue("<=");
        break;
      case ">=":
        tgt.setValue(">=");
        break;
      case ">":
        tgt.setValue(">");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertQuantityComparator$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Quantity.QuantityComparator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "<":
        tgt.setValue("<");
        break;
      case "<=":
        tgt.setValue("<=");
        break;
      case ">=":
        tgt.setValue(">=");
        break;
      case ">":
        tgt.setValue(">");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertQuantityComparator(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertQuantityComparator$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertQuantityComparator$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuantityComparator for ' + $J.describeArgs(a));
}
function copyQuantity$1(src, tgt) {
  if ((src == null) || (tgt == null)) {
    return;
  }
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setValueElement(Decimal40_N.convertDecimal$1(src.getValueElement()));
  }
  if (src.hasComparator()) {
    tgt.setComparatorElement(CrossVersionElements40_N.toR6Code(src.getComparatorElement(), convertQuantityComparator$1(src.getComparatorElement()), src.fhirType(), "comparator"));
  }
  if (src.hasUnit()) {
    tgt.setUnitElement(String40_N.convertString$1(src.getUnitElement()));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$1(src.getSystemElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
}

function copyQuantity$2(src, tgt) {
  if ((src == null) || (tgt == null)) {
    return;
  }
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setValueElement(Decimal40_N.convertDecimal$2(src.getValueElement()));
  }
  if (src.hasComparator()) {
    tgt.setComparatorElement(CrossVersionElements40_N.toR4Code(src.getComparatorElement(), convertQuantityComparator$2(src.getComparatorElement()), src.fhirType(), "comparator"));
  }
  if (src.hasUnit()) {
    tgt.setUnitElement(String40_N.convertString$2(src.getUnitElement()));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$2(src.getSystemElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
}

function copyQuantity(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Quantity')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Quantity'))) {
    return copyQuantity$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Quantity')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Quantity'))) {
    return copyQuantity$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of copyQuantity for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertQuantity,
  convertQuantity$1,
  convertQuantity$2,
  convertQuantityComparator,
  convertQuantityComparator$1,
  convertQuantityComparator$2,
  copyQuantity,
  copyQuantity$1,
  copyQuantity$2
});
