//
// Generated from conv40_N/resources40_N/SpecimenDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Duration40_N = require('../datatypes40_N/general40_N/Duration40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Range40_N = require('../datatypes40_N/general40_N/Range40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');


function convertSpecimenDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SpecimenDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("SpecimenDefinition", "5.0", ["url", "version", "versionAlgorithm", "name", "title", "derivedFromCanonical", "derivedFromUri", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod"], CrossVersionElements40_N.urls("SpecimenDefinition", "6.0", ["subjectReference"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "url", "version", "versionAlgorithm", "name", "title", "derivedFromCanonical", "derivedFromUri", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subjectReference");
  if (src.hasIdentifier()) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "identifier", tgt.getExtension());
  if (src.hasTypeCollected()) {
    tgt.setTypeCollected(CodeableConcept40_N.convertCodeableConcept$1(src.getTypeCollected()));
  }
  for (let t of $J.iter(src.getPatientPreparation())) {
    tgt.addPatientPreparation(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasTimeAspect()) {
    tgt.setTimeAspectElement(String40_N.convertString$1(src.getTimeAspectElement()));
  }
  for (let t of $J.iter(src.getCollection())) {
    tgt.addCollection(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getTypeTested())) {
    tgt.addTypeTested(convertSpecimenDefinitionTypeTestedComponent$1(t));
  }
  return tgt;
}

function convertSpecimenDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SpecimenDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "url", "version", "versionAlgorithm", "name", "title", "derivedFromCanonical", "derivedFromUri", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "subjectReference");
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifierFirstRep()));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "identifier", tgt.getExtension());
  if (src.hasTypeCollected()) {
    tgt.setTypeCollected(CodeableConcept40_N.convertCodeableConcept$2(src.getTypeCollected()));
  }
  for (let t of $J.iter(src.getPatientPreparationList())) {
    tgt.addPatientPreparation(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasTimeAspect()) {
    tgt.setTimeAspectElement(String40_N.convertString$2(src.getTimeAspectElement()));
  }
  for (let t of $J.iter(src.getCollectionList())) {
    tgt.addCollection(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getTypeTestedList())) {
    tgt.addTypeTested(convertSpecimenDefinitionTypeTestedComponent$2(t));
  }
  return tgt;
}

function convertSpecimenDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SpecimenDefinition'))) {
    return convertSpecimenDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SpecimenDefinition'))) {
    return convertSpecimenDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenDefinition for ' + $J.describeArgs(a));
}
function convertSpecimenDefinitionTypeTestedComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SpecimenDefinition.typeTested');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("SpecimenDefinition.typeTested", "5.0", ["singleUse", "testingDestination"], CrossVersionElements40_N.urls("SpecimenDefinition.typeTested", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "singleUse", "testingDestination");
  if (src.hasIsDerived()) {
    tgt.setIsDerivedElement(Boolean40_N.convertBoolean$1(src.getIsDerivedElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasPreference()) {
    tgt.setPreferenceElement(CrossVersionElements40_N.toR6Code(src.getPreferenceElement(), convertSpecimenContainedPreference$1(src.getPreferenceElement()), src.fhirType(), "preference"));
  }
  if (src.hasContainer()) {
    tgt.setContainer(convertSpecimenDefinitionTypeTestedContainerComponent$1(src.getContainer()));
  }
  if (src.hasRequirement()) {
    tgt.setRequirementElement(String40_N.convertStringToMarkdown(src.getRequirementElement()));
  }
  if (src.hasRetentionTime()) {
    tgt.setRetentionTime(Duration40_N.convertDuration$1(src.getRetentionTime()));
  }
  for (let t of $J.iter(src.getRejectionCriterion())) {
    tgt.addRejectionCriterion(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getHandling())) {
    tgt.addHandling(convertSpecimenDefinitionTypeTestedHandlingComponent$1(t));
  }
  return tgt;
}

function convertSpecimenDefinitionTypeTestedComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SpecimenDefinition.typeTested');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "singleUse", "testingDestination");
  if (src.hasIsDerived()) {
    tgt.setIsDerivedElement(Boolean40_N.convertBoolean$2(src.getIsDerivedElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasPreference()) {
    tgt.setPreferenceElement(CrossVersionElements40_N.toR4Code(src.getPreferenceElement(), convertSpecimenContainedPreference$2(src.getPreferenceElement()), src.fhirType(), "preference"));
  }
  if (src.hasContainer()) {
    tgt.setContainer(convertSpecimenDefinitionTypeTestedContainerComponent$2(src.getContainer()));
  }
  if (src.hasRequirement()) {
    tgt.setRequirementElement(String40_N.convertString$2(src.getRequirementElement()));
  }
  if (src.hasRetentionTime()) {
    tgt.setRetentionTime(Duration40_N.convertDuration$2(src.getRetentionTime()));
  }
  for (let t of $J.iter(src.getRejectionCriterionList())) {
    tgt.addRejectionCriterion(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getHandlingList())) {
    tgt.addHandling(convertSpecimenDefinitionTypeTestedHandlingComponent$2(t));
  }
  return tgt;
}

function convertSpecimenDefinitionTypeTestedComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SpecimenDefinition.typeTested'))) {
    return convertSpecimenDefinitionTypeTestedComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SpecimenDefinition.typeTested'))) {
    return convertSpecimenDefinitionTypeTestedComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenDefinitionTypeTestedComponent for ' + $J.describeArgs(a));
}
function convertSpecimenContainedPreference$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.SpecimenDefinition.SpecimenContainedPreference');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preferred":
        tgt.setValue("preferred");
        break;
      case "alternate":
        tgt.setValue("alternate");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSpecimenContainedPreference$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.SpecimenDefinition.SpecimenContainedPreference');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preferred":
        tgt.setValue("preferred");
        break;
      case "alternate":
        tgt.setValue("alternate");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSpecimenContainedPreference(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSpecimenContainedPreference$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSpecimenContainedPreference$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenContainedPreference for ' + $J.describeArgs(a));
}
function convertSpecimenDefinitionTypeTestedContainerComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SpecimenDefinition.typeTested.container');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("SpecimenDefinition.typeTested.container", "6.0", "device"));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "SpecimenDefinition.typeTested.container", tgt.getExtension(), "material", "cap", "description", "capacity");
  if (src.hasType()) {
    tgt.setDevice(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "SpecimenDefinition.typeTested.container", "6.0", "device");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "minimumVolume", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getAdditive())) {
    tgt.addAdditive(convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$1(t));
  }
  if (src.hasPreparation()) {
    tgt.setPreparationElement(String40_N.convertStringToMarkdown(src.getPreparationElement()));
  }
  return tgt;
}

function convertSpecimenDefinitionTypeTestedContainerComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SpecimenDefinition.typeTested.container');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("SpecimenDefinition.typeTested.container", "4.0", ["material", "cap", "description", "capacity"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "SpecimenDefinition.typeTested.container", "material", "cap", "description", "capacity");
  if (src.hasDeviceCodeableConcept()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getDeviceCodeableConcept()));
  } else if (src.hasDevice()) {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "SpecimenDefinition.typeTested.container", tgt.getExtension(), "6.0", "device");
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "minimumVolume", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getAdditiveList())) {
    tgt.addAdditive(convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$2(t));
  }
  if (src.hasPreparation()) {
    tgt.setPreparationElement(String40_N.convertString$2(src.getPreparationElement()));
  }
  return tgt;
}

function convertSpecimenDefinitionTypeTestedContainerComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SpecimenDefinition.typeTested.container'))) {
    return convertSpecimenDefinitionTypeTestedContainerComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SpecimenDefinition.typeTested.container'))) {
    return convertSpecimenDefinitionTypeTestedContainerComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenDefinitionTypeTestedContainerComponent for ' + $J.describeArgs(a));
}
function convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SpecimenDefinition.typeTested.container.additive');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("SpecimenDefinition.typeTested.container.additive", "6.0", "quantity"));
  if (src.hasAdditive()) {
    tgt.setType(CodeableConcept40_N.convertChoiceToCodeableReference(src.getAdditive()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "SpecimenDefinition.typeTested.container.additive", "6.0", "quantity");
  return tgt;
}

function convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SpecimenDefinition.typeTested.container.additive');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setAdditive(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getType()));
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "SpecimenDefinition.typeTested.container.additive", tgt.getExtension(), "6.0", "quantity");
  return tgt;
}

function convertSpecimenDefinitionTypeTestedContainerAdditiveComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SpecimenDefinition.typeTested.container.additive'))) {
    return convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SpecimenDefinition.typeTested.container.additive'))) {
    return convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenDefinitionTypeTestedContainerAdditiveComponent for ' + $J.describeArgs(a));
}
function convertSpecimenDefinitionTypeTestedHandlingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'SpecimenDefinition.typeTested.handling');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTemperatureQualifier()) {
    tgt.setTemperatureQualifier(CodeableConcept40_N.convertCodeableConcept$1(src.getTemperatureQualifier()));
  }
  if (src.hasTemperatureRange()) {
    tgt.setTemperatureRange(Range40_N.convertRange$1(src.getTemperatureRange()));
  }
  if (src.hasMaxDuration()) {
    tgt.setMaxDuration(Duration40_N.convertDuration$1(src.getMaxDuration()));
  }
  if (src.hasInstruction()) {
    tgt.setInstructionElement(String40_N.convertStringToMarkdown(src.getInstructionElement()));
  }
  return tgt;
}

function convertSpecimenDefinitionTypeTestedHandlingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'SpecimenDefinition.typeTested.handling');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTemperatureQualifier()) {
    tgt.setTemperatureQualifier(CodeableConcept40_N.convertCodeableConcept$2(src.getTemperatureQualifier()));
  }
  if (src.hasTemperatureRange()) {
    tgt.setTemperatureRange(Range40_N.convertRange$2(src.getTemperatureRange()));
  }
  if (src.hasMaxDuration()) {
    tgt.setMaxDuration(Duration40_N.convertDuration$2(src.getMaxDuration()));
  }
  if (src.hasInstruction()) {
    tgt.setInstructionElement(String40_N.convertString$2(src.getInstructionElement()));
  }
  return tgt;
}

function convertSpecimenDefinitionTypeTestedHandlingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'SpecimenDefinition.typeTested.handling'))) {
    return convertSpecimenDefinitionTypeTestedHandlingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'SpecimenDefinition.typeTested.handling'))) {
    return convertSpecimenDefinitionTypeTestedHandlingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecimenDefinitionTypeTestedHandlingComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertSpecimenDefinition,
  convertSpecimenDefinition$1,
  convertSpecimenDefinition$2,
  convertSpecimenDefinitionTypeTestedComponent,
  convertSpecimenDefinitionTypeTestedComponent$1,
  convertSpecimenDefinitionTypeTestedComponent$2,
  convertSpecimenContainedPreference,
  convertSpecimenContainedPreference$1,
  convertSpecimenContainedPreference$2,
  convertSpecimenDefinitionTypeTestedContainerComponent,
  convertSpecimenDefinitionTypeTestedContainerComponent$1,
  convertSpecimenDefinitionTypeTestedContainerComponent$2,
  convertSpecimenDefinitionTypeTestedContainerAdditiveComponent,
  convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$1,
  convertSpecimenDefinitionTypeTestedContainerAdditiveComponent$2,
  convertSpecimenDefinitionTypeTestedHandlingComponent,
  convertSpecimenDefinitionTypeTestedHandlingComponent$1,
  convertSpecimenDefinitionTypeTestedHandlingComponent$2
});
