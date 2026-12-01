//
// Generated from conv40_N/datatypes40_N/general40_N/Address40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Period40_N = require('./Period40_N');
const String40_N = require('../primitive40_N/String40_N');


function convertAddress$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Address');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertAddressUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertAddressType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$1(src.getTextElement()));
  }
  for (let t of $J.iter(src.getLine())) {
    $J.m(tgt.getLineList(), "add", String40_N.convertString$1(t));
  }
  if (src.hasCity()) {
    tgt.setCityElement(String40_N.convertString$1(src.getCityElement()));
  }
  if (src.hasDistrict()) {
    tgt.setDistrictElement(String40_N.convertString$1(src.getDistrictElement()));
  }
  if (src.hasState()) {
    tgt.setStateElement(String40_N.convertString$1(src.getStateElement()));
  }
  if (src.hasPostalCode()) {
    tgt.setPostalCodeElement(String40_N.convertString$1(src.getPostalCodeElement()));
  }
  if (src.hasCountry()) {
    tgt.setCountryElement(String40_N.convertString$1(src.getCountryElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertAddress$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Address');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertAddressUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertAddressType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  for (let t of $J.iter(src.getLineList())) {
    $J.m(tgt.getLine(), "add", String40_N.convertString$2(t));
  }
  if (src.hasCity()) {
    tgt.setCityElement(String40_N.convertString$2(src.getCityElement()));
  }
  if (src.hasDistrict()) {
    tgt.setDistrictElement(String40_N.convertString$2(src.getDistrictElement()));
  }
  if (src.hasState()) {
    tgt.setStateElement(String40_N.convertString$2(src.getStateElement()));
  }
  if (src.hasPostalCode()) {
    tgt.setPostalCodeElement(String40_N.convertString$2(src.getPostalCodeElement()));
  }
  if (src.hasCountry()) {
    tgt.setCountryElement(String40_N.convertString$2(src.getCountryElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertAddress(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Address'))) {
    return convertAddress$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Address'))) {
    return convertAddress$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddress for ' + $J.describeArgs(a));
}
function convertAddressUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Address.AddressUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "home":
        tgt.setValue("home");
        break;
      case "work":
        tgt.setValue("work");
        break;
      case "temp":
        tgt.setValue("temp");
        break;
      case "old":
        tgt.setValue("old");
        break;
      case "billing":
        tgt.setValue("billing");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAddressUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Address.AddressUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "home":
        tgt.setValue("home");
        break;
      case "work":
        tgt.setValue("work");
        break;
      case "temp":
        tgt.setValue("temp");
        break;
      case "old":
        tgt.setValue("old");
        break;
      case "billing":
        tgt.setValue("billing");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAddressUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAddressUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAddressUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddressUse for ' + $J.describeArgs(a));
}
function convertAddressType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Address.AddressType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "postal":
        tgt.setValue("postal");
        break;
      case "physical":
        tgt.setValue("physical");
        break;
      case "both":
        tgt.setValue("both");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAddressType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Address.AddressType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "postal":
        tgt.setValue("postal");
        break;
      case "physical":
        tgt.setValue("physical");
        break;
      case "both":
        tgt.setValue("both");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAddressType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAddressType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAddressType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAddressType for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertAddress,
  convertAddress$1,
  convertAddress$2,
  convertAddressUse,
  convertAddressUse$1,
  convertAddressUse$2,
  convertAddressType,
  convertAddressType$1,
  convertAddressType$2
});
