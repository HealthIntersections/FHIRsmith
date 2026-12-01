//
// Generated from conv40_N/datatypes40_N/primitive40_N/Integer40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertInteger$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'integer', src.getValueAsString()) : $J.prim('r6', 'integer');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInteger$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'integer', src.getValueAsString()) : $J.prim('r4', 'integer');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInteger$3(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'integer', src.getValueAsString()) : $J.prim('r4', 'integer');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInteger(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'IntegerType'))) {
    return convertInteger$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'IntegerType'))) {
    return convertInteger$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UnsignedIntType'))) {
    return convertInteger$3(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInteger for ' + $J.describeArgs(a));
}
function convertInteger64$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'integer64', src.getValueAsString()) : $J.prim('r6', 'integer64');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInteger64$2(src) {
  let tgt = $J.prim('r4', 'integer');
  if (src.hasValue()) {
    try {
      tgt.setValueAsString(src.getValueAsString());
    } catch ($e) {
      if ($J.isException($e, ["Exception"])) {
        tgt.setValueAsString("0");
      } else {
        throw $e;
      }
    }
  }
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertInteger64(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'IntegerType'))) {
    return convertInteger64$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Integer64Type'))) {
    return convertInteger64$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInteger64 for ' + $J.describeArgs(a));
}
function convertIntegerToUnsigned(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'unsignedInt', src.getValueAsString()) : $J.prim('r6', 'unsignedInt');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

Object.assign(module.exports, {
  convertInteger,
  convertInteger$1,
  convertInteger$2,
  convertInteger$3,
  convertInteger64,
  convertInteger64$1,
  convertInteger64$2,
  convertIntegerToUnsigned
});
