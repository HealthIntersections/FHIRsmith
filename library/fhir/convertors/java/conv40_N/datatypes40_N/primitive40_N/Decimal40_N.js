//
// Generated from conv40_N/datatypes40_N/primitive40_N/Decimal40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Quantity40_N = require('../general40_N/Quantity40_N');


function convertDecimal$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'decimal', src.getValueAsString()) : $J.prim('r6', 'decimal');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDecimal$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'decimal', src.getValueAsString()) : $J.prim('r4', 'decimal');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertDecimal(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DecimalType'))) {
    return convertDecimal$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DecimalType'))) {
    return convertDecimal$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDecimal for ' + $J.describeArgs(a));
}
function convertDecimalToQuantity(src, url) {
  if (src.hasExtension(url) && ($J.isInstance(src.getExtensionByUrl(url).getValue(), 'r4', 'Quantity'))) {
    return Quantity40_N.convertQuantity$1($J.cast(src.getExtensionByUrl(url).getValue(), 'r4', 'Quantity'));
  }
  let tgt = $J.create('r6', 'Quantity');
  let value = src.hasValue() ? $J.prim('r6', 'decimal', src.getValueAsString()) : $J.prim('r6', 'decimal');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, value, url);
  if (!$J.m(value, "isEmpty")) {
    tgt.setValueElement(value);
  }
  return tgt;
}

function convertQuantityToDecimal(src, url) {
  let tgt = convertDecimal$2(src.getValueElement());
  if (((((src.hasComparator() || src.hasUnit()) || src.hasSystem()) || src.hasCode()) || src.hasId()) || src.hasExtension()) {
    tgt.addExtension(url, Quantity40_N.convertQuantity$2(src));
  }
  return tgt;
}

Object.assign(module.exports, {
  convertDecimal,
  convertDecimal$1,
  convertDecimal$2,
  convertDecimalToQuantity,
  convertQuantityToDecimal
});
