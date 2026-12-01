//
// Generated from conv40_N/datatypes40_N/general40_N/MoneyQuantity40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Quantity40_N = require('./Quantity40_N');


function convertMoneyQuantity$1(src) {
  return Quantity40_N.convertQuantity$1(src);
}

function convertMoneyQuantity$2(src) {
  return Quantity40_N.convertQuantity$2(src);
}

function convertMoneyQuantity(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Quantity'))) {
    return convertMoneyQuantity$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Quantity'))) {
    return convertMoneyQuantity$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMoneyQuantity for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMoneyQuantity,
  convertMoneyQuantity$1,
  convertMoneyQuantity$2
});
