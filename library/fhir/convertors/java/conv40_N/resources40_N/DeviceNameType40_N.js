//
// Generated from conv40_N/resources40_N/DeviceNameType40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');

const SYSTEM = "http://terminology.hl7.org/CodeSystem/device-nametype";
const SYSTEM_R4 = "http://hl7.org/fhir/device-nametype";

function convertToR6(src, codeUrl, conceptUrl) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let kept = CodeableConcept40_N.keptCodeableConcept(src, conceptUrl);
  if (kept != null) {
    return kept;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, conceptUrl);
  let code = src.getValueAsString();
  if (code != null) {
    switch (code) {
      case "user-friendly-name":
      case "model-name":
        tgt.addCoding(SYSTEM, "user-friendly-name", "User Friendly name");
        break;
      case "patient-reported-name":
        tgt.addCoding(SYSTEM, "patient-reported-name", "Patient Reported name");
        break;
      case "manufacturer-name":
        tgt.addCoding(SYSTEM, "registered-name", "Registered name");
        break;
      default:
        break;
    }
    if (!$J.Utilities.existsInList(code, "user-friendly-name", "patient-reported-name", "manufacturer-name")) {
      tgt.addExtension(codeUrl, $J.prim('r6', 'code', code));
    }
  }
  return tgt;
}

function convertToR4(src, tgt, codeUrl, conceptUrl) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, codeUrl);
  if (src.hasExtension(codeUrl)) {
    tgt.setValueAsString(src.getExtensionByUrl(codeUrl).getValue().primitiveValue());
  } else if (src.hasCoding(SYSTEM, "user-friendly-name") || src.hasCoding(SYSTEM_R4, "user-friendly-name")) {
    tgt.setValueAsString("user-friendly-name");
  } else if (src.hasCoding(SYSTEM, "patient-reported-name") || src.hasCoding(SYSTEM_R4, "patient-reported-name")) {
    tgt.setValueAsString("patient-reported-name");
  } else if (src.hasCoding(SYSTEM, "registered-name") || src.hasCoding(SYSTEM_R4, "registered-name")) {
    tgt.setValueAsString("manufacturer-name");
  } else {
    tgt.setValueAsString("other");
  }
  let plain = tgt.copy();
  plain.setId(tgt.getId());
  CodeableConcept40_N.keepCodeableConcept(src, tgt, convertToR6(plain, codeUrl, conceptUrl), conceptUrl);
  return tgt;
}

Object.assign(module.exports, {
  SYSTEM,
  SYSTEM_R4,
  convertToR6,
  convertToR4
});
