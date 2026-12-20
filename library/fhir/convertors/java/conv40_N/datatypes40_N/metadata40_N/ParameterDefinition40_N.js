//
// Generated from conv40_N/datatypes40_N/metadata40_N/ParameterDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Canonical40_N = require('../primitive40_N/Canonical40_N');
const Code40_N = require('../primitive40_N/Code40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const Integer40_N = require('../primitive40_N/Integer40_N');
const String40_N = require('../primitive40_N/String40_N');
const Utilities40_N = require('../Utilities40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');


function convertParameterDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ParameterDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Code40_N.convertCode$1(src.getNameElement()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertParameterUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasMin()) {
    tgt.setMinElement(Integer40_N.convertInteger$1(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$1(src.getMaxElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$1(src.getDocumentationElement()));
  }
  if (src.hasType()) {
    Utilities40_N.convertType$1(src.getTypeElement(), tgt.getTypeElement());
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$1(src.getProfileElement()));
  }
  return tgt;
}

function convertParameterDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ParameterDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Code40_N.convertCode$2(src.getNameElement()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertParameterUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasMin()) {
    tgt.setMinElement(Integer40_N.convertInteger$2(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$2(src.getMaxElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$2(src.getDocumentationElement()));
  }
  if (src.hasType()) {
    Utilities40_N.convertType$2(src.getTypeElement(), tgt.getTypeElement(), VersionConvertorConstants.EXT_PARAMDEF_TYPE_R5);
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$2(src.getProfileElement()));
  }
  return tgt;
}

function convertParameterDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ParameterDefinition'))) {
    return convertParameterDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ParameterDefinition'))) {
    return convertParameterDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParameterDefinition for ' + $J.describeArgs(a));
}
function convertParameterUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.OperationParameterUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "in":
        tgt.setValue("in");
        break;
      case "out":
        tgt.setValue("out");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertParameterUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ParameterDefinition.ParameterUse');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "in":
        tgt.setValue("in");
        break;
      case "out":
        tgt.setValue("out");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertParameterUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertParameterUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertParameterUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParameterUse for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertParameterDefinition,
  convertParameterDefinition$1,
  convertParameterDefinition$2,
  convertParameterUse,
  convertParameterUse$1,
  convertParameterUse$2
});
