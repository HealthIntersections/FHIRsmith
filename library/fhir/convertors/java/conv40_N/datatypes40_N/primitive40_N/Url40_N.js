//
// Generated from conv40_N/datatypes40_N/primitive40_N/Url40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertUrl$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'url', src.getValueAsString()) : $J.prim('r6', 'url');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUrl$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'url', src.getValueAsString()) : $J.prim('r4', 'url');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUrl(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'UrlType'))) {
    return convertUrl$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UrlType'))) {
    return convertUrl$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUrl for ' + $J.describeArgs(a));
}
function convertUriToUrl$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'url', src.getValueAsString()) : $J.prim('r6', 'url');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUriToUrl$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'url', src.getValueAsString()) : $J.prim('r4', 'url');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUriToUrl(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'UriType'))) {
    return convertUriToUrl$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UriType'))) {
    return convertUriToUrl$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUriToUrl for ' + $J.describeArgs(a));
}
function convertUrlToUri$1(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'uri', src.getValueAsString()) : $J.prim('r4', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUrlToUri$2(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'uri', src.getValueAsString()) : $J.prim('r6', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertUrlToUri(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UrlType'))) {
    return convertUrlToUri$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'UrlType'))) {
    return convertUrlToUri$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUrlToUri for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertUrl,
  convertUrl$1,
  convertUrl$2,
  convertUriToUrl,
  convertUriToUrl$1,
  convertUriToUrl$2,
  convertUrlToUri,
  convertUrlToUri$1,
  convertUrlToUri$2
});
