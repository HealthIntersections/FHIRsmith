//
// Generated from conv40_N/datatypes40_N/special40_N/Narrative40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('./CrossVersionElements40_N');
const xhtml40_N = require('./xhtml40_N');


function convertNarrative$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Narrative');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertNarrativeStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasDiv()) {
    tgt.setDiv(xhtml40_N.convertXhtml(src.getDiv()));
  }
  return tgt;
}

function convertNarrative$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Narrative');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertNarrativeStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasDiv()) {
    tgt.setDiv(xhtml40_N.convertXhtml(src.getDiv()));
  }
  return tgt;
}

function convertNarrative(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Narrative'))) {
    return convertNarrative$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Narrative'))) {
    return convertNarrative$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNarrative for ' + $J.describeArgs(a));
}
function convertNarrativeStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Narrative.NarrativeStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "generated":
        tgt.setValue("generated");
        break;
      case "extensions":
        tgt.setValue("extensions");
        break;
      case "additional":
        tgt.setValue("additional");
        break;
      case "empty":
        tgt.setValue("empty");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNarrativeStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Narrative.NarrativeStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "generated":
        tgt.setValue("generated");
        break;
      case "extensions":
        tgt.setValue("extensions");
        break;
      case "additional":
        tgt.setValue("additional");
        break;
      case "empty":
        tgt.setValue("empty");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNarrativeStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertNarrativeStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertNarrativeStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNarrativeStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertNarrative,
  convertNarrative$1,
  convertNarrative$2,
  convertNarrativeStatus,
  convertNarrativeStatus$1,
  convertNarrativeStatus$2
});
