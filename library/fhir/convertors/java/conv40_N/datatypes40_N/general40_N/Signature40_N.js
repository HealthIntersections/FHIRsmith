//
// Generated from conv40_N/datatypes40_N/general40_N/Signature40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Base64Binary40_N = require('../primitive40_N/Base64Binary40_N');
const Code40_N = require('../primitive40_N/Code40_N');
const Coding40_N = require('./Coding40_N');
const Instant40_N = require('../primitive40_N/Instant40_N');
const Reference40_N = require('../special40_N/Reference40_N');


function convertSignature$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Signature');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let t of $J.iter(src.getType())) {
    tgt.addType(Coding40_N.convertCoding$1(t));
  }
  if (src.hasWhen()) {
    tgt.setWhenElement(Instant40_N.convertInstant$1(src.getWhenElement()));
  }
  if (src.hasWho()) {
    tgt.setWho(Reference40_N.convertReference$1(src.getWho()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$1(src.getOnBehalfOf()));
  }
  if (src.hasTargetFormat()) {
    tgt.setTargetFormatElement(Code40_N.convertCode$1(src.getTargetFormatElement()));
  }
  if (src.hasSigFormat()) {
    tgt.setSigFormatElement(Code40_N.convertCode$1(src.getSigFormatElement()));
  }
  if (src.hasData()) {
    tgt.setDataElement(Base64Binary40_N.convertBase64Binary$1(src.getDataElement()));
  }
  return tgt;
}

function convertSignature$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Signature');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(Coding40_N.convertCoding$2(t));
  }
  if (src.hasWhen()) {
    tgt.setWhenElement(Instant40_N.convertInstant$2(src.getWhenElement()));
  }
  if (src.hasWho()) {
    tgt.setWho(Reference40_N.convertReference$2(src.getWho()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$2(src.getOnBehalfOf()));
  }
  if (src.hasTargetFormat()) {
    tgt.setTargetFormatElement(Code40_N.convertCode$2(src.getTargetFormatElement()));
  }
  if (src.hasSigFormat()) {
    tgt.setSigFormatElement(Code40_N.convertCode$2(src.getSigFormatElement()));
  }
  if (src.hasData()) {
    tgt.setDataElement(Base64Binary40_N.convertBase64Binary$2(src.getDataElement()));
  }
  return tgt;
}

function convertSignature(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Signature'))) {
    return convertSignature$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Signature'))) {
    return convertSignature$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSignature for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertSignature,
  convertSignature$1,
  convertSignature$2
});
