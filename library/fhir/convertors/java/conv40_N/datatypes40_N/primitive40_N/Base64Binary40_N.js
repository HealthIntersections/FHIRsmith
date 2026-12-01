//
// Generated from conv40_N/datatypes40_N/primitive40_N/Base64Binary40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertBase64Binary$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'base64Binary', src.getValue()) : $J.prim('r6', 'base64Binary');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertBase64Binary$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'base64Binary', src.getValue()) : $J.prim('r4', 'base64Binary');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertBase64Binary(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Base64BinaryType'))) {
    return convertBase64Binary$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Base64BinaryType'))) {
    return convertBase64Binary$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBase64Binary for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertBase64Binary,
  convertBase64Binary$1,
  convertBase64Binary$2
});
