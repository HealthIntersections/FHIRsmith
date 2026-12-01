//
// Generated from conv40_N/datatypes40_N/general40_N/SampledData40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Decimal40_N = require('../primitive40_N/Decimal40_N');
const PositiveInt40_N = require('../primitive40_N/PositiveInt40_N');
const SimpleQuantity40_N = require('./SimpleQuantity40_N');
const String40_N = require('../primitive40_N/String40_N');


function isMilliseconds(src) {
  return !src.hasIntervalUnit() || $J.m("ms", "equals", src.getIntervalUnit());
}

function convertSampledData$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SampledData');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CrossVersionElements40_N.urls("SampledData", "5.0", ["interval", "intervalUnit", "codeMap", "offsets"], CrossVersionElements40_N.urls("SampledData", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "interval", "intervalUnit", "codeMap", "offsets");
  if (src.hasOrigin()) {
    tgt.setOrigin(SimpleQuantity40_N.convertSimpleQuantity$1(src.getOrigin()));
  }
  if (src.hasPeriod()) {
    tgt.setIntervalElement(Decimal40_N.convertDecimal$1(src.getPeriodElement()));
    tgt.setIntervalUnit("ms");
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$1(src.getFactorElement()));
  }
  if (src.hasLowerLimit()) {
    tgt.setLowerLimitElement(Decimal40_N.convertDecimal$1(src.getLowerLimitElement()));
  }
  if (src.hasUpperLimit()) {
    tgt.setUpperLimitElement(Decimal40_N.convertDecimal$1(src.getUpperLimitElement()));
  }
  if (src.hasDimensions()) {
    tgt.setDimensionsElement(PositiveInt40_N.convertPositiveInt$1(src.getDimensionsElement()));
  }
  if (src.hasData()) {
    tgt.setDataElement(String40_N.convertString$1(src.getDataElement()));
  }
  return tgt;
}

function convertSampledData$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SampledData');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "codeMap", "offsets");
  if (src.hasInterval() && !isMilliseconds(src)) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "interval", "intervalUnit");
  }
  if (src.hasOrigin()) {
    tgt.setOrigin(SimpleQuantity40_N.convertSimpleQuantity$2(src.getOrigin()));
  }
  if (src.hasInterval() && isMilliseconds(src)) {
    tgt.setPeriodElement(Decimal40_N.convertDecimal$2(src.getIntervalElement()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$2(src.getFactorElement()));
  }
  if (src.hasLowerLimit()) {
    tgt.setLowerLimitElement(Decimal40_N.convertDecimal$2(src.getLowerLimitElement()));
  }
  if (src.hasUpperLimit()) {
    tgt.setUpperLimitElement(Decimal40_N.convertDecimal$2(src.getUpperLimitElement()));
  }
  if (src.hasDimensions()) {
    tgt.setDimensionsElement(PositiveInt40_N.convertPositiveInt$2(src.getDimensionsElement()));
  }
  if (src.hasData()) {
    tgt.setDataElement(String40_N.convertString$2(src.getDataElement()));
  }
  return tgt;
}

function convertSampledData(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SampledData'))) {
    return convertSampledData$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SampledData'))) {
    return convertSampledData$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSampledData for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  isMilliseconds,
  convertSampledData,
  convertSampledData$1,
  convertSampledData$2
});
