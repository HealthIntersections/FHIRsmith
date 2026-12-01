//
// Generated from conv40_N/resources40_N/DeviceMetric40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');


function keepCodeableConcept(src, tgt, regenerated, path) {
  if ((tgt != null) && ((regenerated == null) || !src.equalsDeep(regenerated))) {
    tgt.addExtension("http://hl7.org/fhir/6.0/StructureDefinition/extension-" + path, CodeableConcept40_N.convertCodeableConcept$2(src));
  }
}

function hasKeptCodeableConcept(src, path) {
  return src.hasExtension("http://hl7.org/fhir/6.0/StructureDefinition/extension-" + path);
}

function keptCodeableConcept(src, path) {
  return CodeableConcept40_N.convertCodeableConcept$1($J.cast(src.getExtensionByUrl("http://hl7.org/fhir/6.0/StructureDefinition/extension-" + path).getValue(), 'r4', 'CodeableConcept'));
}

function convertDeviceMetric$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceMetric');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DeviceMetric", "5.0", ["measurementFrequency"], CrossVersionElements40_N.urls("DeviceMetric", "6.0", ["status", "availability"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "status", "availability");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "measurementFrequency");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasUnit()) {
    tgt.setUnit(CodeableConcept40_N.convertCodeableConcept$1(src.getUnit()));
  }
  if (src.hasSource()) {
    tgt.setDevice(Reference40_N.convertReference$1(src.getSource()));
  }
  if (src.hasOperationalStatus()) {
    tgt.setOperationalStatusElement(CrossVersionElements40_N.toR6Code(src.getOperationalStatusElement(), convertDeviceMetricOperationalStatus$1(src.getOperationalStatusElement()), src.fhirType(), "operationalStatus"));
  }
  if (src.hasCategory()) {
    tgt.setCategory(hasKeptCodeableConcept(src.getCategoryElement(), "DeviceMetric.category") ? keptCodeableConcept(src.getCategoryElement(), "DeviceMetric.category") : convertDeviceMetricCategory$1(src.getCategoryElement()));
  }
  if (src.hasColor()) {
    tgt.setColor(hasKeptCodeableConcept(src.getColorElement(), "DeviceMetric.color") ? keptCodeableConcept(src.getColorElement(), "DeviceMetric.color") : convertDeviceMetricColor$1(src.getColorElement()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "DeviceMetric", tgt.getExtension(), "parent", "measurementPeriod");
  for (let t of $J.iter(src.getCalibration())) {
    tgt.addCalibration(convertDeviceMetricCalibrationComponent$1(t));
  }
  return tgt;
}

function convertDeviceMetric$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceMetric');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DeviceMetric", "4.0", ["parent", "measurementPeriod"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "DeviceMetric", "parent", "measurementPeriod");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "status", "availability");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasUnit()) {
    tgt.setUnit(CodeableConcept40_N.convertCodeableConcept$2(src.getUnit()));
  }
  if (src.hasDevice()) {
    tgt.setSource(Reference40_N.convertReference$2(src.getDevice()));
  }
  if (src.hasOperationalStatus()) {
    tgt.setOperationalStatusElement(CrossVersionElements40_N.toR4Code(src.getOperationalStatusElement(), convertDeviceMetricOperationalStatus$2(src.getOperationalStatusElement()), src.fhirType(), "operationalStatus"));
  }
  if (src.hasCategory()) {
    tgt.setCategoryElement(convertDeviceMetricCategory$2(src.getCategory()));
    keepCodeableConcept(src.getCategory(), tgt.getCategoryElement(), convertDeviceMetricCategory$1(tgt.getCategoryElement()), "DeviceMetric.category");
  }
  if (src.hasColor()) {
    tgt.setColorElement(convertDeviceMetricColor$2(src.getColor()));
    keepCodeableConcept(src.getColor(), tgt.getColorElement(), convertDeviceMetricColor$1(tgt.getColorElement()), "DeviceMetric.color");
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "measurementFrequency");
  for (let t of $J.iter(src.getCalibrationList())) {
    tgt.addCalibration(convertDeviceMetricCalibrationComponent$2(t));
  }
  return tgt;
}

function convertDeviceMetric(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceMetric'))) {
    return convertDeviceMetric$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceMetric'))) {
    return convertDeviceMetric$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceMetric for ' + $J.describeArgs(a));
}
function convertDeviceMetricOperationalStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.DeviceMetric.DeviceMetricOperationalStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "on":
        tgt.setValue("on");
        break;
      case "off":
        tgt.setValue("off");
        break;
      case "standby":
        tgt.setValue("standby");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDeviceMetricOperationalStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricOperationalStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "on":
        tgt.setValue("on");
        break;
      case "off":
        tgt.setValue("off");
        break;
      case "standby":
        tgt.setValue("standby");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDeviceMetricOperationalStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDeviceMetricOperationalStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDeviceMetricOperationalStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceMetricOperationalStatus for ' + $J.describeArgs(a));
}
function convertDeviceMetricColor$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  tgt.addCoding("http://terminology.hl7.org/ValueSet/color-codes", src.getCode(), null);
  return tgt;
}

function convertDeviceMetricColor$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricColor');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding() && Utilities40_N.canHoldR4(tgt, src.getCodingFirstRep().getCode())) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricColor', src.getCodingFirstRep().getCode()));
  }
  return tgt;
}

function convertDeviceMetricColor(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertDeviceMetricColor$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDeviceMetricColor$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceMetricColor for ' + $J.describeArgs(a));
}
function convertDeviceMetricCategory$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    switch (src.getValue()) {
      case "measurement":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-category", "measurement", "Measurement");
        break;
      case "setting":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-category", "setting", "Setting");
        break;
      case "calculation":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-category", "calculation", "Calculation");
        break;
      case "unspecified":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-category", "unspecified", "Unspecified");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertDeviceMetricCategory$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricCategory');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-category", "measurement")) {
    tgt.setValue("measurement");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-category", "setting")) {
    tgt.setValue("setting");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-category", "calculation")) {
    tgt.setValue("calculation");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-category", "unspecified")) {
    tgt.setValue("unspecified");
  }
  return tgt;
}

function convertDeviceMetricCategory(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertDeviceMetricCategory$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDeviceMetricCategory$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceMetricCategory for ' + $J.describeArgs(a));
}
function convertDeviceMetricCalibrationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceMetric.calibration');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(hasKeptCodeableConcept(src.getTypeElement(), "DeviceMetric.calibration.type") ? keptCodeableConcept(src.getTypeElement(), "DeviceMetric.calibration.type") : convertDeviceMetricCalibrationType$1(src.getTypeElement()));
  }
  if (src.hasState()) {
    tgt.setState(hasKeptCodeableConcept(src.getStateElement(), "DeviceMetric.calibration.state") ? keptCodeableConcept(src.getStateElement(), "DeviceMetric.calibration.state") : convertDeviceMetricCalibrationState$1(src.getStateElement()));
  }
  if (src.hasTime()) {
    tgt.setTimeElement(Instant40_N.convertInstant$1(src.getTimeElement()));
  }
  return tgt;
}

function convertDeviceMetricCalibrationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceMetric.calibration');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(convertDeviceMetricCalibrationType$2(src.getType()));
    keepCodeableConcept(src.getType(), tgt.getTypeElement(), convertDeviceMetricCalibrationType$1(tgt.getTypeElement()), "DeviceMetric.calibration.type");
  }
  if (src.hasState()) {
    tgt.setStateElement(convertDeviceMetricCalibrationState$2(src.getState()));
    keepCodeableConcept(src.getState(), tgt.getStateElement(), convertDeviceMetricCalibrationState$1(tgt.getStateElement()), "DeviceMetric.calibration.state");
  }
  if (src.hasTime()) {
    tgt.setTimeElement(Instant40_N.convertInstant$2(src.getTimeElement()));
  }
  return tgt;
}

function convertDeviceMetricCalibrationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceMetric.calibration'))) {
    return convertDeviceMetricCalibrationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceMetric.calibration'))) {
    return convertDeviceMetricCalibrationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceMetricCalibrationComponent for ' + $J.describeArgs(a));
}
function convertDeviceMetricCalibrationType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    switch (src.getValue()) {
      case "unspecified":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "unspecified", "Unspecified");
        break;
      case "offset":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "offset", "Offset");
        break;
      case "gain":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "gain", "Gain");
        break;
      case "two-point":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "two-point", "Two Point");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertDeviceMetricCalibrationType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricCalibrationType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "unspecified")) {
    tgt.setValue("unspecified");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "offset")) {
    tgt.setValue("offset");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "gain")) {
    tgt.setValue("gain");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-type", "two-point")) {
    tgt.setValue("two-point");
  }
  return tgt;
}

function convertDeviceMetricCalibrationType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertDeviceMetricCalibrationType$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDeviceMetricCalibrationType$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceMetricCalibrationType for ' + $J.describeArgs(a));
}
function convertDeviceMetricCalibrationState$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() != null) {
    switch (src.getValue()) {
      case "not-calibrated":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "not-calibrated", "Not Calibrated");
        break;
      case "calibration-required":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "calibration-required", "Calibration Required");
        break;
      case "calibrated":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "calibrated", "Calibrated");
        break;
      case "unspecified":
        tgt.addCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "unknown", "Unknown");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertDeviceMetricCalibrationState$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricCalibrationState');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "not-calibrated")) {
    tgt.setValue("not-calibrated");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "calibration-required")) {
    tgt.setValue("calibration-required");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "calibrated")) {
    tgt.setValue("calibrated");
  } else if (src.hasCoding("http://terminology.hl7.org/CodeSystem/metric-calibration-state", "unknown")) {
    tgt.setValue("unspecified");
  }
  return tgt;
}

function convertDeviceMetricCalibrationState(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertDeviceMetricCalibrationState$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDeviceMetricCalibrationState$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceMetricCalibrationState for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  keepCodeableConcept,
  hasKeptCodeableConcept,
  keptCodeableConcept,
  convertDeviceMetric,
  convertDeviceMetric$1,
  convertDeviceMetric$2,
  convertDeviceMetricOperationalStatus,
  convertDeviceMetricOperationalStatus$1,
  convertDeviceMetricOperationalStatus$2,
  convertDeviceMetricColor,
  convertDeviceMetricColor$1,
  convertDeviceMetricColor$2,
  convertDeviceMetricCategory,
  convertDeviceMetricCategory$1,
  convertDeviceMetricCategory$2,
  convertDeviceMetricCalibrationComponent,
  convertDeviceMetricCalibrationComponent$1,
  convertDeviceMetricCalibrationComponent$2,
  convertDeviceMetricCalibrationType,
  convertDeviceMetricCalibrationType$1,
  convertDeviceMetricCalibrationType$2,
  convertDeviceMetricCalibrationState,
  convertDeviceMetricCalibrationState$1,
  convertDeviceMetricCalibrationState$2
});
