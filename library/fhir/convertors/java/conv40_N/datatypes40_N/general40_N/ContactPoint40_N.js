//
// Generated from conv40_N/datatypes40_N/general40_N/ContactPoint40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Period40_N = require('./Period40_N');
const PositiveInt40_N = require('../primitive40_N/PositiveInt40_N');
const String40_N = require('../primitive40_N/String40_N');


function convertContactPoint$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ContactPoint');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasSystem()) {
    tgt.setSystemElement(CrossVersionElements40_N.toR6Code(src.getSystemElement(), convertContactPointSystem$1(src.getSystemElement()), src.fhirType(), "system"));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertContactPointUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasRank()) {
    tgt.setRankElement(PositiveInt40_N.convertPositiveInt$1(src.getRankElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertContactPoint$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ContactPoint');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasSystem()) {
    tgt.setSystemElement(CrossVersionElements40_N.toR4Code(src.getSystemElement(), convertContactPointSystem$2(src.getSystemElement()), src.fhirType(), "system"));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertContactPointUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasRank()) {
    tgt.setRankElement(PositiveInt40_N.convertPositiveInt$2(src.getRankElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertContactPoint(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ContactPoint'))) {
    return convertContactPoint$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ContactPoint'))) {
    return convertContactPoint$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertContactPoint for ' + $J.describeArgs(a));
}
function convertContactPointSystem$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ContactPoint.ContactPointSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "phone":
        tgt.setValue("phone");
        break;
      case "fax":
        tgt.setValue("fax");
        break;
      case "email":
        tgt.setValue("email");
        break;
      case "pager":
        tgt.setValue("pager");
        break;
      case "url":
        tgt.setValue("url");
        break;
      case "sms":
        tgt.setValue("sms");
        break;
      case "other":
        tgt.setValue("other");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertContactPointSystem$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ContactPoint.ContactPointSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "phone":
        tgt.setValue("phone");
        break;
      case "fax":
        tgt.setValue("fax");
        break;
      case "email":
        tgt.setValue("email");
        break;
      case "pager":
        tgt.setValue("pager");
        break;
      case "url":
        tgt.setValue("url");
        break;
      case "sms":
        tgt.setValue("sms");
        break;
      case "other":
        tgt.setValue("other");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertContactPointSystem(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertContactPointSystem$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertContactPointSystem$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertContactPointSystem for ' + $J.describeArgs(a));
}
function convertContactPointUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ContactPoint.ContactPointUse');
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
      case "mobile":
        tgt.setValue("mobile");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertContactPointUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ContactPoint.ContactPointUse');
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
      case "mobile":
        tgt.setValue("mobile");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertContactPointUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertContactPointUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertContactPointUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertContactPointUse for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertContactPoint,
  convertContactPoint$1,
  convertContactPoint$2,
  convertContactPointSystem,
  convertContactPointSystem$1,
  convertContactPointSystem$2,
  convertContactPointUse,
  convertContactPointUse$1,
  convertContactPointUse$2
});
