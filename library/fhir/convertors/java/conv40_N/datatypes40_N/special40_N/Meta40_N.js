//
// Generated from conv40_N/datatypes40_N/special40_N/Meta40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Canonical40_N = require('../primitive40_N/Canonical40_N');
const Coding40_N = require('../general40_N/Coding40_N');
const Id40_N = require('../primitive40_N/Id40_N');
const Instant40_N = require('../primitive40_N/Instant40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');


function convertMeta$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Meta');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasVersionId()) {
    tgt.setVersionIdElement(Id40_N.convertId$1(src.getVersionIdElement()));
  }
  if (src.hasLastUpdated()) {
    tgt.setLastUpdatedElement(Instant40_N.convertInstant$1(src.getLastUpdatedElement()));
  }
  if (src.hasSource()) {
    tgt.setSourceElement(Uri40_N.convertUri$1(src.getSourceElement()));
  }
  for (let t of $J.iter(src.getProfile())) {
    $J.m(tgt.getProfile(), "add", Canonical40_N.convertCanonical$1(t));
  }
  for (let t of $J.iter(src.getSecurity())) {
    tgt.addSecurity(Coding40_N.convertCoding$1(t));
  }
  for (let t of $J.iter(src.getTag())) {
    tgt.addTag(Coding40_N.convertCoding$1(t));
  }
  return tgt;
}

function convertMeta$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Meta');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasVersionId()) {
    tgt.setVersionIdElement(Id40_N.convertId$2(src.getVersionIdElement()));
  }
  if (src.hasLastUpdated()) {
    tgt.setLastUpdatedElement(Instant40_N.convertInstant$2(src.getLastUpdatedElement()));
  }
  if (src.hasSource()) {
    tgt.setSourceElement(Uri40_N.convertUri$2(src.getSourceElement()));
  }
  for (let t of $J.iter(src.getProfileList())) {
    $J.m(tgt.getProfile(), "add", Canonical40_N.convertCanonical$2(t));
  }
  for (let t of $J.iter(src.getSecurityList())) {
    tgt.addSecurity(Coding40_N.convertCoding$2(t));
  }
  for (let t of $J.iter(src.getTagList())) {
    tgt.addTag(Coding40_N.convertCoding$2(t));
  }
  return tgt;
}

function convertMeta(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Meta'))) {
    return convertMeta$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Meta'))) {
    return convertMeta$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMeta for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMeta,
  convertMeta$1,
  convertMeta$2
});
