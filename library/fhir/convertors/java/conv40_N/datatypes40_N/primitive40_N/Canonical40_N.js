//
// Generated from conv40_N/datatypes40_N/primitive40_N/Canonical40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertCanonical$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'canonical', src.getValueAsString()) : $J.prim('r6', 'canonical');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertCanonical$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'canonical', src.getValueAsString()) : $J.prim('r4', 'canonical');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertCanonical(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CanonicalType'))) {
    return convertCanonical$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CanonicalType'))) {
    return convertCanonical$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCanonical for ' + $J.describeArgs(a));
}
function convertCanonicalToUri$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'uri', src.getValueAsString()) : $J.prim('r6', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertCanonicalToUri$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'uri', src.getValueAsString()) : $J.prim('r4', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertCanonicalToUri(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CanonicalType'))) {
    return convertCanonicalToUri$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CanonicalType'))) {
    return convertCanonicalToUri$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCanonicalToUri for ' + $J.describeArgs(a));
}
function convertUriToCanonical$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'canonical', src.getValueAsString()) : $J.prim('r6', 'canonical');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUriToCanonical$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'canonical', src.getValueAsString()) : $J.prim('r4', 'canonical');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUriToCanonical(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'UriType'))) {
    return convertUriToCanonical$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UriType'))) {
    return convertUriToCanonical$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUriToCanonical for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCanonical,
  convertCanonical$1,
  convertCanonical$2,
  convertCanonicalToUri,
  convertCanonicalToUri$1,
  convertCanonicalToUri$2,
  convertUriToCanonical,
  convertUriToCanonical$1,
  convertUriToCanonical$2
});
