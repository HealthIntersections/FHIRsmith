//
// Generated from conv40_N/datatypes40_N/general40_N/Annotation40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../primitive40_N/DateTime40_N');
const MarkDown40_N = require('../primitive40_N/MarkDown40_N');


function convertAnnotation$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Annotation');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "author", tgt, tgt.getExtension());
  if (src.hasTime()) {
    tgt.setTimeElement(DateTime40_N.convertDateTime$1(src.getTimeElement()));
  }
  if (src.hasText()) {
    tgt.setTextElement(MarkDown40_N.convertMarkdown$1(src.getTextElement()));
  }
  return tgt;
}

function convertAnnotation$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Annotation');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "author", tgt, tgt.getExtension());
  if (src.hasTime()) {
    tgt.setTimeElement(DateTime40_N.convertDateTime$2(src.getTimeElement()));
  }
  if (src.hasText()) {
    tgt.setTextElement(MarkDown40_N.convertMarkdown$2(src.getTextElement()));
  }
  return tgt;
}

function convertAnnotation(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Annotation'))) {
    return convertAnnotation$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Annotation'))) {
    return convertAnnotation$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAnnotation for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertAnnotation,
  convertAnnotation$1,
  convertAnnotation$2
});
