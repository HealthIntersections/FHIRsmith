//
// Generated from conv40_N/datatypes40_N/general40_N/Money40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Code40_N = require('../primitive40_N/Code40_N');
const Decimal40_N = require('../primitive40_N/Decimal40_N');


function convertMoney$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Money');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setValueElement(Decimal40_N.convertDecimal$1(src.getValueElement()));
  }
  if (src.hasCurrency()) {
    tgt.setCurrencyElement(Code40_N.convertCode$1(src.getCurrencyElement()));
  }
  return tgt;
}

function convertMoney$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Money');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.setValueElement(Decimal40_N.convertDecimal$2(src.getValueElement()));
  }
  if (src.hasCurrency()) {
    tgt.setCurrencyElement(Code40_N.convertCode$2(src.getCurrencyElement()));
  }
  return tgt;
}

function convertMoney(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Money'))) {
    return convertMoney$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Money'))) {
    return convertMoney$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMoney for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMoney,
  convertMoney$1,
  convertMoney$2
});
