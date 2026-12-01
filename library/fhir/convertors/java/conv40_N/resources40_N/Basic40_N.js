//
// Generated from conv40_N/resources40_N/Basic40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');


function convertBasic$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Basic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(Date40_N.convertDatetoDateTime$2(src.getCreatedElement(), "Basic", "6.0", "created"));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$1(src.getAuthor()));
  }
  return tgt;
}

function convertBasic$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Basic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(Date40_N.convertDateTimeToDate$2(src.getCreatedElement(), "Basic", "6.0", "created"));
  }
  if (src.hasAuthor()) {
    tgt.setAuthor(Reference40_N.convertReference$2(src.getAuthor()));
  }
  return tgt;
}

function convertBasic(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Basic'))) {
    return convertBasic$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Basic'))) {
    return convertBasic$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBasic for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertBasic,
  convertBasic$1,
  convertBasic$2
});
