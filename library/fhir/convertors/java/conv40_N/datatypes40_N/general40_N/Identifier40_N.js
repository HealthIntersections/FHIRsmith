//
// Generated from conv40_N/datatypes40_N/general40_N/Identifier40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CodeableConcept40_N = require('./CodeableConcept40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Period40_N = require('./Period40_N');
const Reference40_N = require('../special40_N/Reference40_N');
const String40_N = require('../primitive40_N/String40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');


function convertIdentifier$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Identifier');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertIdentifierUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$1(src.getSystemElement()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasAssigner()) {
    tgt.setAssigner(Reference40_N.convertReference$1(src.getAssigner()));
  }
  return tgt;
}

function convertIdentifier$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Identifier');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertIdentifierUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$2(src.getSystemElement()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasAssigner()) {
    tgt.setAssigner(Reference40_N.convertReference$2(src.getAssigner()));
  }
  return tgt;
}

function convertIdentifier(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Identifier'))) {
    return convertIdentifier$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Identifier'))) {
    return convertIdentifier$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertIdentifier for ' + $J.describeArgs(a));
}
function convertIdentifierUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Identifier.IdentifierUse');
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
      case "secondary":
        tgt.setValue("secondary");
        break;
      case "old":
        tgt.setValue("old");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIdentifierUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Identifier.IdentifierUse');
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
      case "secondary":
        tgt.setValue("secondary");
        break;
      case "old":
        tgt.setValue("old");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIdentifierUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertIdentifierUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertIdentifierUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertIdentifierUse for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertIdentifier,
  convertIdentifier$1,
  convertIdentifier$2,
  convertIdentifierUse,
  convertIdentifierUse$1,
  convertIdentifierUse$2
});
