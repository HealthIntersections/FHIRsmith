//
// Generated from conv40_N/datatypes40_N/general40_N/Coding40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Boolean40_N = require('../primitive40_N/Boolean40_N');
const Code40_N = require('../primitive40_N/Code40_N');
const String40_N = require('../primitive40_N/String40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');


function convertCoding$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Coding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$1(src.getSystemElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  if (src.hasUserSelected()) {
    tgt.setUserSelectedElement(Boolean40_N.convertBoolean$1(src.getUserSelectedElement()));
  }
  return tgt;
}

function convertCoding$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Coding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasSystem()) {
    tgt.setSystemElement(Uri40_N.convertUri$2(src.getSystemElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  if (src.hasUserSelected()) {
    tgt.setUserSelectedElement(Boolean40_N.convertBoolean$2(src.getUserSelectedElement()));
  }
  return tgt;
}

function convertCoding$3(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Coding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding()) {
    if (src.getCodingFirstRep().hasSystem()) {
      tgt.setSystemElement(Uri40_N.convertUri$1(src.getCodingFirstRep().getSystemElement()));
    }
    if (src.getCodingFirstRep().hasVersion()) {
      tgt.setVersionElement(String40_N.convertString$1(src.getCodingFirstRep().getVersionElement()));
    }
    if (src.getCodingFirstRep().hasCode()) {
      tgt.setCodeElement(Code40_N.convertCode$1(src.getCodingFirstRep().getCodeElement()));
    }
    if (src.getCodingFirstRep().hasDisplay()) {
      tgt.setDisplayElement(String40_N.convertString$1(src.getCodingFirstRep().getDisplayElement()));
    }
    if (src.getCodingFirstRep().hasUserSelected()) {
      tgt.setUserSelectedElement(Boolean40_N.convertBoolean$1(src.getCodingFirstRep().getUserSelectedElement()));
    }
  }
  return tgt;
}

function convertCoding$4(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Coding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding()) {
    if (src.getCodingFirstRep().hasSystem()) {
      tgt.setSystemElement(Uri40_N.convertUri$2(src.getCodingFirstRep().getSystemElement()));
    }
    if (src.getCodingFirstRep().hasVersion()) {
      tgt.setVersionElement(String40_N.convertString$2(src.getCodingFirstRep().getVersionElement()));
    }
    if (src.getCodingFirstRep().hasCode()) {
      tgt.setCodeElement(Code40_N.convertCode$2(src.getCodingFirstRep().getCodeElement()));
    }
    if (src.getCodingFirstRep().hasDisplay()) {
      tgt.setDisplayElement(String40_N.convertString$2(src.getCodingFirstRep().getDisplayElement()));
    }
    if (src.getCodingFirstRep().hasUserSelected()) {
      tgt.setUserSelectedElement(Boolean40_N.convertBoolean$2(src.getCodingFirstRep().getUserSelectedElement()));
    }
  }
  return tgt;
}

function convertCoding(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Coding'))) {
    return convertCoding$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Coding'))) {
    return convertCoding$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeableConcept'))) {
    return convertCoding$3(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertCoding$4(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCoding for ' + $J.describeArgs(a));
}
function hasMoreThanCode(c, system) {
  return (((((!$J.m(system, "equals", c.getSystem()) || c.hasDisplay()) || c.hasVersion()) || c.hasUserSelected()) || c.hasId()) || c.hasExtension()) || (c.hasSystemElement() && (c.getSystemElement().hasId() || c.getSystemElement().hasExtension()));
}

function convertCodingToCodeableConcept(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  tgt.addCoding(convertCoding$1(src));
  return tgt;
}

Object.assign(module.exports, {
  convertCoding,
  convertCoding$1,
  convertCoding$2,
  convertCoding$3,
  convertCoding$4,
  hasMoreThanCode,
  convertCodingToCodeableConcept
});
