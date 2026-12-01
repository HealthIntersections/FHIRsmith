//
// Generated from conv40_N/datatypes40_N/primitive40_N/MarkDown40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');


function convertMarkdown$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'markdown', src.getValueAsString()) : $J.prim('r6', 'markdown');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertMarkdown$2(src) {
  let tgt = src.hasValue() ? $J.prim('r4', 'markdown', src.getValueAsString()) : $J.prim('r4', 'markdown');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertMarkdown(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MarkdownType'))) {
    return convertMarkdown$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MarkdownType'))) {
    return convertMarkdown$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMarkdown for ' + $J.describeArgs(a));
}
function convertStringToMarkdown(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'markdown', src.getValueAsString()) : $J.prim('r6', 'markdown');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

Object.assign(module.exports, {
  convertMarkdown,
  convertMarkdown$1,
  convertMarkdown$2,
  convertStringToMarkdown
});
