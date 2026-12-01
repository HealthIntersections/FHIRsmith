//
// Generated from conv40_N/resources40_N/VisionPrescription40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Decimal40_N = require('../datatypes40_N/primitive40_N/Decimal40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Integer40_N = require('../datatypes40_N/primitive40_N/Integer40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertVisionPrescription$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'VisionPrescription');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("VisionPrescription", "5.0", [], CrossVersionElements40_N.urls("VisionPrescription", "6.0", ["basedOn", "groupIdentifier", "intent", "priority", "effectiveEndDate"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "basedOn", "groupIdentifier", "intent", "priority", "effectiveEndDate");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertVisionStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime(src.getCreatedElement()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference(src.getPatient()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference(src.getEncounter()));
  }
  if (src.hasDateWritten()) {
    tgt.setDateWrittenElement(DateTime40_N.convertDateTime(src.getDateWrittenElement()));
  }
  if (src.hasPrescriber()) {
    tgt.setPrescriber(Reference40_N.convertReference(src.getPrescriber()));
  }
  for (let t of $J.iter(src.getLensSpecification())) {
    tgt.addLensSpecification(convertVisionPrescriptionLensSpecificationComponent(t));
  }
  return tgt;
}

function convertVisionPrescription$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'VisionPrescription');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "basedOn", "groupIdentifier", "intent", "priority", "effectiveEndDate");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertVisionStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime(src.getCreatedElement()));
  }
  if (src.hasPatient()) {
    tgt.setPatient(Reference40_N.convertReference(src.getPatient()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference(src.getEncounter()));
  }
  if (src.hasDateWritten()) {
    tgt.setDateWrittenElement(DateTime40_N.convertDateTime(src.getDateWrittenElement()));
  }
  if (src.hasPrescriber()) {
    tgt.setPrescriber(Reference40_N.convertReference(src.getPrescriber()));
  }
  for (let t of $J.iter(src.getLensSpecificationList())) {
    tgt.addLensSpecification(convertVisionPrescriptionLensSpecificationComponent(t));
  }
  return tgt;
}

function convertVisionPrescription(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'VisionPrescription'))) {
    return convertVisionPrescription$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'VisionPrescription'))) {
    return convertVisionPrescription$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertVisionPrescription for ' + $J.describeArgs(a));
}
function convertVisionStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "draft":
        tgt.setValue("draft");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertVisionStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.VisionPrescription.VisionStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "draft":
        tgt.setValue("draft");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertVisionStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertVisionStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertVisionStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertVisionStatus for ' + $J.describeArgs(a));
}
function convertVisionPrescriptionLensSpecificationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'VisionPrescription.lensSpecification');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasProduct()) {
    tgt.setProduct(CodeableConcept40_N.convertCodeableConcept(src.getProduct()));
  }
  if (src.hasEye()) {
    tgt.setEyeElement(CrossVersionElements40_N.toR6Code(src.getEyeElement(), convertVisionEyes(src.getEyeElement()), src.fhirType(), "eye"));
  }
  if (src.hasSphere()) {
    tgt.setSphereElement(Decimal40_N.convertDecimal(src.getSphereElement()));
  }
  if (src.hasCylinder()) {
    tgt.setCylinderElement(Decimal40_N.convertDecimal(src.getCylinderElement()));
  }
  if (src.hasAxis()) {
    tgt.setAxisElement(Integer40_N.convertInteger(src.getAxisElement()));
  }
  for (let t of $J.iter(src.getPrism())) {
    tgt.addPrism(convertPrismComponent(t));
  }
  if (src.hasAdd()) {
    tgt.setAddElement(Decimal40_N.convertDecimal(src.getAddElement()));
  }
  if (src.hasPower()) {
    tgt.setPowerElement(Decimal40_N.convertDecimal(src.getPowerElement()));
  }
  if (src.hasBackCurve()) {
    tgt.setBackCurveElement(Decimal40_N.convertDecimal(src.getBackCurveElement()));
  }
  if (src.hasDiameter()) {
    tgt.setDiameterElement(Decimal40_N.convertDecimal(src.getDiameterElement()));
  }
  if (src.hasDuration()) {
    tgt.setDuration(SimpleQuantity40_N.convertSimpleQuantity(src.getDuration()));
  }
  if (src.hasColor()) {
    tgt.setColorElement(String40_N.convertString(src.getColorElement()));
  }
  if (src.hasBrand()) {
    tgt.setBrandElement(String40_N.convertString(src.getBrandElement()));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation(t));
  }
  return tgt;
}

function convertVisionPrescriptionLensSpecificationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'VisionPrescription.lensSpecification');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasProduct()) {
    tgt.setProduct(CodeableConcept40_N.convertCodeableConcept(src.getProduct()));
  }
  if (src.hasEye()) {
    tgt.setEyeElement(CrossVersionElements40_N.toR4Code(src.getEyeElement(), convertVisionEyes(src.getEyeElement()), src.fhirType(), "eye"));
  }
  if (src.hasSphere()) {
    tgt.setSphereElement(Decimal40_N.convertDecimal(src.getSphereElement()));
  }
  if (src.hasCylinder()) {
    tgt.setCylinderElement(Decimal40_N.convertDecimal(src.getCylinderElement()));
  }
  if (src.hasAxis()) {
    tgt.setAxisElement(Integer40_N.convertInteger(src.getAxisElement()));
  }
  for (let t of $J.iter(src.getPrismList())) {
    tgt.addPrism(convertPrismComponent(t));
  }
  if (src.hasAdd()) {
    tgt.setAddElement(Decimal40_N.convertDecimal(src.getAddElement()));
  }
  if (src.hasPower()) {
    tgt.setPowerElement(Decimal40_N.convertDecimal(src.getPowerElement()));
  }
  if (src.hasBackCurve()) {
    tgt.setBackCurveElement(Decimal40_N.convertDecimal(src.getBackCurveElement()));
  }
  if (src.hasDiameter()) {
    tgt.setDiameterElement(Decimal40_N.convertDecimal(src.getDiameterElement()));
  }
  if (src.hasDuration()) {
    tgt.setDuration(SimpleQuantity40_N.convertSimpleQuantity(src.getDuration()));
  }
  if (src.hasColor()) {
    tgt.setColorElement(String40_N.convertString(src.getColorElement()));
  }
  if (src.hasBrand()) {
    tgt.setBrandElement(String40_N.convertString(src.getBrandElement()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation(t));
  }
  return tgt;
}

function convertVisionPrescriptionLensSpecificationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'VisionPrescription.lensSpecification'))) {
    return convertVisionPrescriptionLensSpecificationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'VisionPrescription.lensSpecification'))) {
    return convertVisionPrescriptionLensSpecificationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertVisionPrescriptionLensSpecificationComponent for ' + $J.describeArgs(a));
}
function convertVisionEyes$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.VisionPrescription.VisionEyes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "right":
        tgt.setValue("right");
        break;
      case "left":
        tgt.setValue("left");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertVisionEyes$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.VisionPrescription.VisionEyes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "right":
        tgt.setValue("right");
        break;
      case "left":
        tgt.setValue("left");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertVisionEyes(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertVisionEyes$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertVisionEyes$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertVisionEyes for ' + $J.describeArgs(a));
}
function convertPrismComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'VisionPrescription.lensSpecification.prism');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAmount()) {
    tgt.setAmountElement(Decimal40_N.convertDecimal(src.getAmountElement()));
  }
  if (src.hasBase()) {
    tgt.setBaseElement(CrossVersionElements40_N.toR6Code(src.getBaseElement(), convertVisionBase(src.getBaseElement()), src.fhirType(), "base"));
  }
  return tgt;
}

function convertPrismComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'VisionPrescription.lensSpecification.prism');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAmount()) {
    tgt.setAmountElement(Decimal40_N.convertDecimal(src.getAmountElement()));
  }
  if (src.hasBase()) {
    tgt.setBaseElement(CrossVersionElements40_N.toR4Code(src.getBaseElement(), convertVisionBase(src.getBaseElement()), src.fhirType(), "base"));
  }
  return tgt;
}

function convertPrismComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'VisionPrescription.lensSpecification.prism'))) {
    return convertPrismComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'VisionPrescription.lensSpecification.prism'))) {
    return convertPrismComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPrismComponent for ' + $J.describeArgs(a));
}
function convertVisionBase$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.VisionPrescription.VisionBase');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "up":
        tgt.setValue("up");
        break;
      case "down":
        tgt.setValue("down");
        break;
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

function convertVisionBase$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.VisionPrescription.VisionBase');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "up":
        tgt.setValue("up");
        break;
      case "down":
        tgt.setValue("down");
        break;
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

function convertVisionBase(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertVisionBase$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertVisionBase$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertVisionBase for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertVisionPrescription,
  convertVisionStatus,
  convertVisionPrescriptionLensSpecificationComponent,
  convertVisionEyes,
  convertPrismComponent,
  convertVisionBase
});
