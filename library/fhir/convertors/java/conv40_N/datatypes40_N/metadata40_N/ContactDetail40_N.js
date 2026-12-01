//
// Generated from conv40_N/datatypes40_N/metadata40_N/ContactDetail40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const ContactPoint40_N = require('../general40_N/ContactPoint40_N');
const String40_N = require('../primitive40_N/String40_N');


function convertContactDetail$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ContactDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  for (let t of $J.iter(src.getTelecom())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
  }
  return tgt;
}

function convertContactDetail$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ContactDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  for (let t of $J.iter(src.getTelecomList())) {
    tgt.addTelecom(ContactPoint40_N.convertContactPoint$2(t));
  }
  return tgt;
}

function convertContactDetail(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ContactDetail'))) {
    return convertContactDetail$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ContactDetail'))) {
    return convertContactDetail$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertContactDetail for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertContactDetail,
  convertContactDetail$1,
  convertContactDetail$2
});
