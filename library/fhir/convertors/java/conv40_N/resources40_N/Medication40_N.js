//
// Generated from conv40_N/resources40_N/Medication40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Ratio40_N = require('../datatypes40_N/general40_N/Ratio40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertMedication$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Medication');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Medication", tgt.getExtension(), "amount");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Medication", "5.0", ["definition"], CrossVersionElements40_N.urls("Medication", "6.0", ["packageSize"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "definition");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "packageSize");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertMedicationStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasManufacturer()) {
    tgt.setMarketingAuthorizationHolder(Reference40_N.convertReference$1(src.getManufacturer()));
  }
  if (src.hasForm()) {
    tgt.setDoseForm(CodeableConcept40_N.convertCodeableConcept$1(src.getForm()));
  }
  for (let t of $J.iter(src.getIngredient())) {
    tgt.addIngredient(convertMedicationIngredientComponent$1(t));
  }
  if (src.hasBatch()) {
    tgt.setInstance(convertMedicationBatchComponent$1(src.getBatch()));
  }
  return tgt;
}

function convertMedication$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Medication');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Medication", "4.0", ["amount"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Medication", "amount");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "definition");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "packageSize");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertMedicationStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasMarketingAuthorizationHolder()) {
    tgt.setManufacturer(Reference40_N.convertReference$2(src.getMarketingAuthorizationHolder()));
  }
  if (src.hasDoseForm()) {
    tgt.setForm(CodeableConcept40_N.convertCodeableConcept$2(src.getDoseForm()));
  }
  for (let t of $J.iter(src.getIngredientList())) {
    tgt.addIngredient(convertMedicationIngredientComponent$2(t));
  }
  if (src.hasInstance()) {
    tgt.setBatch(convertMedicationBatchComponent$2(src.getInstance()));
  }
  return tgt;
}

function convertMedication(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Medication'))) {
    return convertMedication$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Medication'))) {
    return convertMedication$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedication for ' + $J.describeArgs(a));
}
function convertMedicationStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Medication.MedicationStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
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

function convertMedicationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Medication.MedicationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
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

function convertMedicationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMedicationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMedicationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationStatus for ' + $J.describeArgs(a));
}
function convertMedicationIngredientComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Medication.ingredient');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Medication.ingredient", "5.0", [], CrossVersionElements40_N.urls("Medication.ingredient", "6.0", ["role"], CrossVersionElements40_N.url("Medication.ingredient", "5.0", "strength"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "role");
  if (src.hasItem()) {
    tgt.setItem(CodeableConcept40_N.convertChoiceToCodeableReference(src.getItem()));
  }
  if (src.hasIsActive()) {
    tgt.setIsActiveElement(Boolean40_N.convertBoolean$1(src.getIsActiveElement()));
  }
  if (src.hasStrength()) {
    tgt.setStrength(Ratio40_N.convertRatio$1(src.getStrength()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Medication.ingredient", "5.0", "strength");
  return tgt;
}

function convertMedicationIngredientComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Medication.ingredient');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "role");
  if (src.hasItem()) {
    tgt.setItem(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getItem()));
  }
  if (src.hasIsActive()) {
    tgt.setIsActiveElement(Boolean40_N.convertBoolean$2(src.getIsActiveElement()));
  }
  if (src.hasStrengthRatio()) {
    tgt.setStrength(Ratio40_N.convertRatio$2(src.getStrengthRatio()));
  } else if (src.hasStrength()) {
    tgt.addExtension(CrossVersionElements40_N.url("Medication.ingredient", "5.0", "strength"), $J.context('40_N').getVersionConvertor_40_N().convertType(src.getStrength()));
  }
  return tgt;
}

function convertMedicationIngredientComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Medication.ingredient'))) {
    return convertMedicationIngredientComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Medication.ingredient'))) {
    return convertMedicationIngredientComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationIngredientComponent for ' + $J.describeArgs(a));
}
function convertMedicationBatchComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Medication.instance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("Medication.instance", "6.0", "identifier"));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Medication.instance", "6.0", "identifier");
  if (src.hasLotNumber()) {
    tgt.setLotNumberElement(String40_N.convertString$1(src.getLotNumberElement()));
  }
  if (src.hasExpirationDate()) {
    tgt.setExpirationDateElement(DateTime40_N.convertDateTime$1(src.getExpirationDateElement()));
  }
  return tgt;
}

function convertMedicationBatchComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Medication.batch');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Medication.instance", tgt.getExtension(), "6.0", "identifier");
  if (src.hasLotNumber()) {
    tgt.setLotNumberElement(String40_N.convertString$2(src.getLotNumberElement()));
  }
  if (src.hasExpirationDate()) {
    tgt.setExpirationDateElement(DateTime40_N.convertDateTime$2(src.getExpirationDateElement()));
  }
  return tgt;
}

function convertMedicationBatchComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Medication.batch'))) {
    return convertMedicationBatchComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Medication.instance'))) {
    return convertMedicationBatchComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationBatchComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMedication,
  convertMedication$1,
  convertMedication$2,
  convertMedicationStatus,
  convertMedicationStatus$1,
  convertMedicationStatus$2,
  convertMedicationIngredientComponent,
  convertMedicationIngredientComponent$1,
  convertMedicationIngredientComponent$2,
  convertMedicationBatchComponent,
  convertMedicationBatchComponent$1,
  convertMedicationBatchComponent$2
});
