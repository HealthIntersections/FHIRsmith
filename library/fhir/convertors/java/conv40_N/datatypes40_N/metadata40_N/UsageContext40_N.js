//
// Generated from conv40_N/datatypes40_N/metadata40_N/UsageContext40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Coding40_N = require('../general40_N/Coding40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');


function convertUsageContext$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'UsageContext');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(Coding40_N.convertCoding$1(src.getCode()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertUsageContext$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'UsageContext');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(Coding40_N.convertCoding$2(src.getCode()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertUsageContext(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'UsageContext'))) {
    return convertUsageContext$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UsageContext'))) {
    return convertUsageContext$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUsageContext for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertUsageContext,
  convertUsageContext$1,
  convertUsageContext$2
});
