//
// Generated from conv40_N/datatypes40_N/primitive40_N/Oid40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertOid$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'oid', src.getValueAsString()) : $J.prim('r6', 'oid');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertOid$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'oid', src.getValueAsString()) : $J.prim('r4', 'oid');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertOid(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OidType'))) {
    return convertOid$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OidType'))) {
    return convertOid$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOid for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertOid,
  convertOid$1,
  convertOid$2
});
