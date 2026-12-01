//
// Generated from conv40_N/resources40_N/NutritionOrder40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Timing40_N = require('../datatypes40_N/general40_N/Timing40_N');


function convertNutritionOrder$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NutritionOrder');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("NutritionOrder", "5.0", ["basedOn", "groupIdentifier", "priority", "supportingInformation", "performer", "outsideFoodAllowed"], CrossVersionElements40_N.urls("NutritionOrder", "6.0", [], CrossVersionElements40_N.url("NutritionOrder", "6.0", "additive"))));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "NutritionOrder", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri", "instantiates");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "basedOn", "groupIdentifier", "priority", "supportingInformation", "performer", "outsideFoodAllowed");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertNutritionOrderStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR6Code(src.getIntentElement(), convertNutritiionOrderIntent$1(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasPatient()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getPatient()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasDateTime()) {
    tgt.setDateTimeElement(DateTime40_N.convertDateTime$1(src.getDateTimeElement()));
  }
  if (src.hasOrderer()) {
    tgt.setRequester(Reference40_N.convertReference$1(src.getOrderer()));
  }
  for (let t of $J.iter(src.getAllergyIntolerance())) {
    tgt.addAllergyIntolerance(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getFoodPreferenceModifier())) {
    tgt.addFoodPreferenceModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getExcludeFoodModifier())) {
    tgt.addExcludeFoodModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasOralDiet()) {
    tgt.setOralDiet(convertNutritionOrderOralDietComponent$1(src.getOralDiet()));
  }
  for (let t of $J.iter(src.getSupplement())) {
    tgt.addSupplement(convertNutritionOrderSupplementComponent$1(t));
  }
  if (src.hasEnteralFormula()) {
    tgt.setEnteralFormula(convertNutritionOrderEnteralFormulaComponent$1(src.getEnteralFormula()));
  }
  if (src.hasEnteralFormula() && (src.getEnteralFormula().hasAdditiveType() || src.getEnteralFormula().hasAdditiveProductName())) {
    let a = tgt.addAdditive();
    if (src.getEnteralFormula().hasAdditiveType()) {
      a.setModularType(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getEnteralFormula().getAdditiveType()));
    }
    if (src.getEnteralFormula().hasAdditiveProductName()) {
      a.setProductNameElement(String40_N.convertString$1(src.getEnteralFormula().getAdditiveProductNameElement()));
    }
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "additive");
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  return tgt;
}

function convertNutritionOrder$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NutritionOrder');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("NutritionOrder", "4.0", ["instantiatesCanonical", "instantiatesUri", "instantiates"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "NutritionOrder", "instantiatesCanonical", "instantiatesUri", "instantiates");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "basedOn", "groupIdentifier", "priority", "supportingInformation", "performer", "outsideFoodAllowed");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertNutritionOrderStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR4Code(src.getIntentElement(), convertNutritiionOrderIntent$2(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasSubject()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasDateTime()) {
    tgt.setDateTimeElement(DateTime40_N.convertDateTime$2(src.getDateTimeElement()));
  }
  if (src.hasRequester()) {
    tgt.setOrderer(Reference40_N.convertReference$2(src.getRequester()));
  }
  for (let t of $J.iter(src.getAllergyIntoleranceList())) {
    tgt.addAllergyIntolerance(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getFoodPreferenceModifierList())) {
    tgt.addFoodPreferenceModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getExcludeFoodModifierList())) {
    tgt.addExcludeFoodModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasOralDiet()) {
    tgt.setOralDiet(convertNutritionOrderOralDietComponent$2(src.getOralDiet()));
  }
  for (let t of $J.iter(src.getSupplementList())) {
    tgt.addSupplement(convertNutritionOrderSupplementComponent$2(t));
  }
  if (src.hasEnteralFormula()) {
    tgt.setEnteralFormula(convertNutritionOrderEnteralFormulaComponent$2(src.getEnteralFormula()));
  }
  let first = true;
  for (let t of $J.iter(src.getAdditiveList())) {
    if ((first && tgt.hasEnteralFormula()) && isSimpleAdditive(t)) {
      if (t.hasModularType()) {
        tgt.getEnteralFormula().setAdditiveType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t.getModularType()));
      }
      if (t.hasProductName()) {
        tgt.getEnteralFormula().setAdditiveProductNameElement(String40_N.convertString$2(t.getProductNameElement()));
      }
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("NutritionOrder", "6.0", "additive"), t));
    }
    first = false;
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  return tgt;
}

function convertNutritionOrder(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NutritionOrder'))) {
    return convertNutritionOrder$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionOrder'))) {
    return convertNutritionOrder$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrder for ' + $J.describeArgs(a));
}
function convertNutritionOrderStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "revoked":
        tgt.setValue("revoked");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNutritionOrderStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.NutritionOrder.NutritionOrderStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "revoked":
        tgt.setValue("revoked");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNutritionOrderStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertNutritionOrderStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertNutritionOrderStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrderStatus for ' + $J.describeArgs(a));
}
function convertNutritiionOrderIntent$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "directive":
        tgt.setValue("directive");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNutritiionOrderIntent$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.NutritionOrder.NutritiionOrderIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "directive":
        tgt.setValue("directive");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNutritiionOrderIntent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertNutritiionOrderIntent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertNutritiionOrderIntent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritiionOrderIntent for ' + $J.describeArgs(a));
}
function convertNutritionOrderOralDietComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NutritionOrder.oralDiet');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("NutritionOrder.oralDiet", "6.0", "caloricDensity"), CrossVersionElements40_N.url("NutritionOrder.oralDiet.schedule", "5.0", "asNeeded"), CrossVersionElements40_N.url("NutritionOrder.oralDiet.schedule", "5.0", "asNeededFor"));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "NutritionOrder.oralDiet", tgt.getExtension(), "fluidConsistencyType");
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "NutritionOrder.oralDiet", "6.0", "caloricDensity");
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getSchedule())) {
    tgt.getSchedule().addTiming(Timing40_N.convertTiming$2(t));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt.getSchedule(), "NutritionOrder.oralDiet.schedule", "5.0", "asNeeded", "asNeededFor");
  for (let t of $J.iter(src.getNutrient())) {
    tgt.addNutrient(convertNutritionOrderOralDietNutrientComponent$1(t));
  }
  for (let t of $J.iter(src.getTexture())) {
    tgt.addTexture(convertNutritionOrderOralDietTextureComponent$1(t));
  }
  if (src.hasInstruction()) {
    tgt.setInstructionElement(String40_N.convertString$1(src.getInstructionElement()));
  }
  return tgt;
}

function convertNutritionOrderOralDietComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NutritionOrder.oralDiet');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("NutritionOrder.oralDiet", "4.0", "fluidConsistencyType"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "NutritionOrder.oralDiet", "fluidConsistencyType");
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "NutritionOrder.oralDiet", tgt.getExtension(), "6.0", "caloricDensity");
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasSchedule()) {
    for (let t of $J.iter(src.getSchedule().getTimingList())) {
      tgt.addSchedule(Timing40_N.convertTiming$1(t));
    }
    CrossVersionElements40_N.elementsToExtensionsForPath(src.getSchedule(), "NutritionOrder.oralDiet.schedule", tgt.getExtension(), "5.0", "asNeeded", "asNeededFor");
  }
  for (let t of $J.iter(src.getNutrientList())) {
    tgt.addNutrient(convertNutritionOrderOralDietNutrientComponent$2(t));
  }
  for (let t of $J.iter(src.getTextureList())) {
    tgt.addTexture(convertNutritionOrderOralDietTextureComponent$2(t));
  }
  if (src.hasInstruction()) {
    tgt.setInstructionElement(String40_N.convertString$2(src.getInstructionElement()));
  }
  return tgt;
}

function convertNutritionOrderOralDietComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NutritionOrder.oralDiet'))) {
    return convertNutritionOrderOralDietComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionOrder.oralDiet'))) {
    return convertNutritionOrderOralDietComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrderOralDietComponent for ' + $J.describeArgs(a));
}
function convertNutritionOrderOralDietNutrientComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NutritionOrder.oralDiet.nutrient');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasModifier()) {
    tgt.setModifier(CodeableConcept40_N.convertCodeableConcept$1(src.getModifier()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(SimpleQuantity40_N.convertSimpleQuantity$1(src.getAmount()));
  }
  return tgt;
}

function convertNutritionOrderOralDietNutrientComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NutritionOrder.oralDiet.nutrient');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasModifier()) {
    tgt.setModifier(CodeableConcept40_N.convertCodeableConcept$2(src.getModifier()));
  }
  if (src.hasAmount()) {
    tgt.setAmount(SimpleQuantity40_N.convertSimpleQuantity$2(src.getAmount()));
  }
  return tgt;
}

function convertNutritionOrderOralDietNutrientComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NutritionOrder.oralDiet.nutrient'))) {
    return convertNutritionOrderOralDietNutrientComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionOrder.oralDiet.nutrient'))) {
    return convertNutritionOrderOralDietNutrientComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrderOralDietNutrientComponent for ' + $J.describeArgs(a));
}
function convertNutritionOrderOralDietTextureComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NutritionOrder.oralDiet.texture');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasModifier()) {
    tgt.setModifier(CodeableConcept40_N.convertCodeableConcept$1(src.getModifier()));
  }
  if (src.hasFoodType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getFoodType()));
  }
  return tgt;
}

function convertNutritionOrderOralDietTextureComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NutritionOrder.oralDiet.texture');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasModifier()) {
    tgt.setModifier(CodeableConcept40_N.convertCodeableConcept$2(src.getModifier()));
  }
  if (src.hasType()) {
    tgt.setFoodType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  return tgt;
}

function convertNutritionOrderOralDietTextureComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NutritionOrder.oralDiet.texture'))) {
    return convertNutritionOrderOralDietTextureComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionOrder.oralDiet.texture'))) {
    return convertNutritionOrderOralDietTextureComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrderOralDietTextureComponent for ' + $J.describeArgs(a));
}
function convertNutritionOrderSupplementComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NutritionOrder.supplement');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("NutritionOrder.supplement", "6.0", "caloricDensity"), CrossVersionElements40_N.url("NutritionOrder.supplement.schedule", "5.0", "asNeeded"), CrossVersionElements40_N.url("NutritionOrder.supplement.schedule", "5.0", "asNeededFor"));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "NutritionOrder.supplement", "6.0", "caloricDensity");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getType()));
  }
  if (src.hasProductName()) {
    tgt.setProductNameElement(String40_N.convertString$1(src.getProductNameElement()));
  }
  for (let t of $J.iter(src.getSchedule())) {
    tgt.getSchedule().addTiming(Timing40_N.convertTiming$2(t));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt.getSchedule(), "NutritionOrder.supplement.schedule", "5.0", "asNeeded", "asNeededFor");
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasInstruction()) {
    tgt.setInstructionElement(String40_N.convertString$1(src.getInstructionElement()));
  }
  return tgt;
}

function convertNutritionOrderSupplementComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NutritionOrder.supplement');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "NutritionOrder.supplement", tgt.getExtension(), "6.0", "caloricDensity");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getType()));
  }
  if (src.hasProductName()) {
    tgt.setProductNameElement(String40_N.convertString$2(src.getProductNameElement()));
  }
  if (src.hasSchedule()) {
    for (let t of $J.iter(src.getSchedule().getTimingList())) {
      tgt.addSchedule(Timing40_N.convertTiming$1(t));
    }
    CrossVersionElements40_N.elementsToExtensionsForPath(src.getSchedule(), "NutritionOrder.supplement.schedule", tgt.getExtension(), "5.0", "asNeeded", "asNeededFor");
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasInstruction()) {
    tgt.setInstructionElement(String40_N.convertString$2(src.getInstructionElement()));
  }
  return tgt;
}

function convertNutritionOrderSupplementComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NutritionOrder.supplement'))) {
    return convertNutritionOrderSupplementComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionOrder.supplement'))) {
    return convertNutritionOrderSupplementComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrderSupplementComponent for ' + $J.describeArgs(a));
}
function convertNutritionOrderEnteralFormulaComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NutritionOrder.enteralFormula');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("NutritionOrder.enteralFormula", "6.0", "type"), CrossVersionElements40_N.url("NutritionOrder.enteralFormula", "5.0", "deliveryDevice"), CrossVersionElements40_N.url("NutritionOrder.enteralFormula", "5.0", "routeOfAdministration"));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "NutritionOrder.enteralFormula", "5.0", "deliveryDevice");
  if (src.hasBaseFormulaType()) {
    tgt.addType(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getBaseFormulaType()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "NutritionOrder.enteralFormula", "6.0", "type");
  if (src.hasBaseFormulaProductName()) {
    tgt.setProductNameElement(String40_N.convertString$1(src.getBaseFormulaProductNameElement()));
  }
  if (src.hasCaloricDensity()) {
    tgt.setCaloricDensity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getCaloricDensity()));
  }
  if (src.hasRouteofAdministration()) {
    tgt.addRouteOfAdministration(CodeableConcept40_N.convertCodeableConcept$1(src.getRouteofAdministration()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "NutritionOrder.enteralFormula", "5.0", "routeOfAdministration");
  for (let t of $J.iter(src.getAdministration())) {
    tgt.addAdministration(convertNutritionOrderEnteralFormulaAdministrationComponent$1(t));
  }
  if (src.hasMaxVolumeToDeliver()) {
    tgt.setMaxVolumeToAdminister(SimpleQuantity40_N.convertSimpleQuantity$1(src.getMaxVolumeToDeliver()));
  }
  if (src.hasAdministrationInstruction()) {
    tgt.setAdministrationInstructionElement(String40_N.convertStringToMarkdown(src.getAdministrationInstructionElement()));
  }
  return tgt;
}

function convertNutritionOrderEnteralFormulaComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NutritionOrder.enteralFormula');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "NutritionOrder.enteralFormula", tgt.getExtension(), "5.0", "deliveryDevice");
  for (let t of $J.iter(src.getTypeList())) {
    if (!tgt.hasBaseFormulaType()) {
      tgt.setBaseFormulaType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("NutritionOrder.enteralFormula", "6.0", "type"), t));
    }
  }
  if (src.hasProductName()) {
    tgt.setBaseFormulaProductNameElement(String40_N.convertString$2(src.getProductNameElement()));
  }
  if (src.hasCaloricDensity()) {
    tgt.setCaloricDensity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getCaloricDensity()));
  }
  for (let t of $J.iter(src.getRouteOfAdministrationList())) {
    if (!tgt.hasRouteofAdministration()) {
      tgt.setRouteofAdministration(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("NutritionOrder.enteralFormula", "5.0", "routeOfAdministration"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  for (let t of $J.iter(src.getAdministrationList())) {
    tgt.addAdministration(convertNutritionOrderEnteralFormulaAdministrationComponent$2(t));
  }
  if (src.hasMaxVolumeToAdminister()) {
    tgt.setMaxVolumeToDeliver(SimpleQuantity40_N.convertSimpleQuantity$2(src.getMaxVolumeToAdminister()));
  }
  if (src.hasAdministrationInstruction()) {
    tgt.setAdministrationInstructionElement(String40_N.convertString$2(src.getAdministrationInstructionElement()));
  }
  return tgt;
}

function convertNutritionOrderEnteralFormulaComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NutritionOrder.enteralFormula'))) {
    return convertNutritionOrderEnteralFormulaComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionOrder.enteralFormula'))) {
    return convertNutritionOrderEnteralFormulaComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrderEnteralFormulaComponent for ' + $J.describeArgs(a));
}
function convertNutritionOrderEnteralFormulaAdministrationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NutritionOrder.enteralFormula.administration');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("NutritionOrder.enteralFormula.administration.schedule", "5.0", ["timing", "asNeeded", "asNeededFor"]));
  if (src.hasSchedule()) {
    tgt.getSchedule().addTiming(Timing40_N.convertTiming$2(src.getSchedule()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt.getSchedule(), "NutritionOrder.enteralFormula.administration.schedule", "5.0", "timing", "asNeeded", "asNeededFor");
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "rate", tgt, tgt.getExtension());
  return tgt;
}

function convertNutritionOrderEnteralFormulaAdministrationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NutritionOrder.enteralFormula.administration');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSchedule()) {
    for (let t of $J.iter(src.getSchedule().getTimingList())) {
      if (!tgt.hasSchedule()) {
        tgt.setSchedule(Timing40_N.convertTiming$1(t));
      } else {
        tgt.addExtension(CrossVersionElements40_N.url("NutritionOrder.enteralFormula.administration.schedule", "5.0", "timing"), Timing40_N.convertTiming$1(t));
      }
    }
    CrossVersionElements40_N.elementsToExtensionsForPath(src.getSchedule(), "NutritionOrder.enteralFormula.administration.schedule", tgt.getExtension(), "5.0", "asNeeded", "asNeededFor");
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "rate", tgt, tgt.getExtension());
  return tgt;
}

function convertNutritionOrderEnteralFormulaAdministrationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NutritionOrder.enteralFormula.administration'))) {
    return convertNutritionOrderEnteralFormulaAdministrationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NutritionOrder.enteralFormula.administration'))) {
    return convertNutritionOrderEnteralFormulaAdministrationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNutritionOrderEnteralFormulaAdministrationComponent for ' + $J.describeArgs(a));
}
function isSimpleAdditive(t) {
  return ((((!t.hasId() && !t.hasExtension()) && !t.hasModifierExtension()) && !t.hasQuantity()) && !t.hasRouteOfAdministration()) && (t.hasModularType() || t.hasProductName());
}

Object.assign(module.exports, {
  convertNutritionOrder,
  convertNutritionOrder$1,
  convertNutritionOrder$2,
  convertNutritionOrderStatus,
  convertNutritionOrderStatus$1,
  convertNutritionOrderStatus$2,
  convertNutritiionOrderIntent,
  convertNutritiionOrderIntent$1,
  convertNutritiionOrderIntent$2,
  convertNutritionOrderOralDietComponent,
  convertNutritionOrderOralDietComponent$1,
  convertNutritionOrderOralDietComponent$2,
  convertNutritionOrderOralDietNutrientComponent,
  convertNutritionOrderOralDietNutrientComponent$1,
  convertNutritionOrderOralDietNutrientComponent$2,
  convertNutritionOrderOralDietTextureComponent,
  convertNutritionOrderOralDietTextureComponent$1,
  convertNutritionOrderOralDietTextureComponent$2,
  convertNutritionOrderSupplementComponent,
  convertNutritionOrderSupplementComponent$1,
  convertNutritionOrderSupplementComponent$2,
  convertNutritionOrderEnteralFormulaComponent,
  convertNutritionOrderEnteralFormulaComponent$1,
  convertNutritionOrderEnteralFormulaComponent$2,
  convertNutritionOrderEnteralFormulaAdministrationComponent,
  convertNutritionOrderEnteralFormulaAdministrationComponent$1,
  convertNutritionOrderEnteralFormulaAdministrationComponent$2,
  isSimpleAdditive
});
