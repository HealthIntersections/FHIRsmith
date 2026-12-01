//
// Generated from conv40_N/datatypes40_N/general40_N/HumanName40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Period40_N = require('./Period40_N');
const String40_N = require('../primitive40_N/String40_N');


function convertHumanName$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'HumanName');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertNameUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$1(src.getTextElement()));
  }
  if (src.hasFamily()) {
    tgt.setFamilyElement(String40_N.convertString$1(src.getFamilyElement()));
  }
  for (let t of $J.iter(src.getGiven())) {
    $J.m(tgt.getGivenList(), "add", String40_N.convertString$1(t));
  }
  for (let t of $J.iter(src.getPrefix())) {
    $J.m(tgt.getPrefixList(), "add", String40_N.convertString$1(t));
  }
  for (let t of $J.iter(src.getSuffix())) {
    $J.m(tgt.getSuffixList(), "add", String40_N.convertString$1(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertHumanName$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'HumanName');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertNameUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  if (src.hasFamily()) {
    tgt.setFamilyElement(String40_N.convertString$2(src.getFamilyElement()));
  }
  for (let t of $J.iter(src.getGivenList())) {
    $J.m(tgt.getGiven(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getPrefixList())) {
    $J.m(tgt.getPrefix(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getSuffixList())) {
    $J.m(tgt.getSuffix(), "add", String40_N.convertString$2(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertHumanName(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'HumanName'))) {
    return convertHumanName$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'HumanName'))) {
    return convertHumanName$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertHumanName for ' + $J.describeArgs(a));
}
function convertNameUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.HumanName.NameUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "usual":
        tgt.setValue("usual");
        break;
      case "official":
        tgt.setValue("official");
        break;
      case "temp":
        tgt.setValue("temp");
        break;
      case "nickname":
        tgt.setValue("nickname");
        break;
      case "anonymous":
        tgt.setValue("anonymous");
        break;
      case "old":
        tgt.setValue("old");
        break;
      case "maiden":
        tgt.setValue("maiden");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNameUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.HumanName.NameUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "usual":
        tgt.setValue("usual");
        break;
      case "official":
        tgt.setValue("official");
        break;
      case "temp":
        tgt.setValue("temp");
        break;
      case "nickname":
        tgt.setValue("nickname");
        break;
      case "anonymous":
        tgt.setValue("anonymous");
        break;
      case "old":
        tgt.setValue("old");
        break;
      case "maiden":
        tgt.setValue("maiden");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNameUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertNameUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertNameUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNameUse for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertHumanName,
  convertHumanName$1,
  convertHumanName$2,
  convertNameUse,
  convertNameUse$1,
  convertNameUse$2
});
