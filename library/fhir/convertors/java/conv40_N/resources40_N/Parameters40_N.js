//
// Generated from conv40_N/resources40_N/Parameters40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertParameters$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Parameters');
  $J.context('40_N').getVersionConvertor_40_N().copyResource(src, tgt);
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(convertParametersParameterComponent$1(t));
  }
  return tgt;
}

function convertParameters$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Parameters');
  $J.context('40_N').getVersionConvertor_40_N().copyResource(src, tgt);
  for (let t of $J.iter(src.getParameterList())) {
    tgt.addParameter(convertParametersParameterComponent$2(t));
  }
  return tgt;
}

function convertParameters(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Parameters'))) {
    return convertParameters$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Parameters'))) {
    return convertParameters$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParameters for ' + $J.describeArgs(a));
}
function convertParametersParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Parameters.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasResource()) {
    tgt.setResource($J.context('40_N').getVersionConvertor_40_N().convertResource(src.getResource()));
  }
  for (let t of $J.iter(src.getPart())) {
    tgt.addPart(convertParametersParameterComponent$1(t));
  }
  return tgt;
}

function convertParametersParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Parameters.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasResource()) {
    tgt.setResource($J.context('40_N').getVersionConvertor_40_N().convertResource(src.getResource()));
  }
  for (let t of $J.iter(src.getPartList())) {
    tgt.addPart(convertParametersParameterComponent$2(t));
  }
  return tgt;
}

function convertParametersParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Parameters.parameter'))) {
    return convertParametersParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Parameters.parameter'))) {
    return convertParametersParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParametersParameterComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertParameters,
  convertParameters$1,
  convertParameters$2,
  convertParametersParameterComponent,
  convertParametersParameterComponent$1,
  convertParametersParameterComponent$2
});
