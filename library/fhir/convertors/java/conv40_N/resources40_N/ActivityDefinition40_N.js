//
// Generated from conv40_N/resources40_N/ActivityDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const DosageDetails40_N = require('../datatypes40_N/special40_N/DosageDetails40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Expression40_N = require('../datatypes40_N/metadata40_N/Expression40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const RelatedArtifact40_N = require('../datatypes40_N/metadata40_N/RelatedArtifact40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertActivityDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ActivityDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ActivityDefinition", "5.0", ["versionAlgorithm", "copyrightLabel", "asNeeded"], CrossVersionElements40_N.urls("ActivityDefinition", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "versionAlgorithm", "copyrightLabel", "asNeeded");
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasSubtitle()) {
    tgt.setSubtitleElement(String40_N.convertString(src.getSubtitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContext())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext(t));
  }
  for (let t of $J.iter(src.getJurisdiction())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown(src.getPurposeElement()));
  }
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertStringToMarkdown(src.getUsageElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getTopic())) {
    tgt.addTopic(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getAuthor())) {
    tgt.addAuthor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEditor())) {
    tgt.addEditor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getReviewer())) {
    tgt.addReviewer(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEndorser())) {
    tgt.addEndorser(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getRelatedArtifact())) {
    tgt.addRelatedArtifact(RelatedArtifact40_N.convertRelatedArtifact(t));
  }
  for (let t of $J.iter(src.getLibrary())) {
    $J.m(tgt.getLibraryList(), "add", Canonical40_N.convertCanonical(t));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR6Code(src.getKindElement(), convertActivityDefinitionKind(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical(src.getProfileElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR6Code(src.getIntentElement(), convertRequestIntent(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR6Code(src.getPriorityElement(), convertRequestPriority(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean(src.getDoNotPerformElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), "ActivityDefinition", "timing", tgt, tgt.getExtension());
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReferenceToCodeableReference(src.getLocation()));
  }
  for (let t of $J.iter(src.getParticipant())) {
    tgt.addParticipant(convertActivityDefinitionParticipantComponent(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "product", tgt, tgt.getExtension());
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getQuantity()));
  }
  if (src.hasDosage()) {
    DosageDetails40_N.convertDosages(src.getDosage(), src.getExtension(), tgt.getExtension(), "ActivityDefinition.dosageInstruction", tgt.getDosageInstruction());
  }
  for (let t of $J.iter(src.getBodySite())) {
    tgt.addBodySite(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getSpecimenRequirement())) {
    $J.m(tgt.getSpecimenRequirementList(), "add", Reference40_N.convertReferenceToCanonical(t, CrossVersionElements40_N.url("ActivityDefinition", "4.0", "specimenRequirement")));
  }
  for (let t of $J.iter(src.getObservationRequirement())) {
    $J.m(tgt.getObservationRequirementList(), "add", Reference40_N.convertReferenceToCanonical(t, CrossVersionElements40_N.url("ActivityDefinition", "4.0", "observationRequirement")));
  }
  for (let t of $J.iter(src.getObservationResultRequirement())) {
    $J.m(tgt.getObservationResultRequirementList(), "add", Reference40_N.convertReferenceToCanonical(t, CrossVersionElements40_N.url("ActivityDefinition", "4.0", "observationResultRequirement")));
  }
  if (src.hasTransform()) {
    tgt.setTransformElement(Canonical40_N.convertCanonical(src.getTransformElement()));
  }
  for (let t of $J.iter(src.getDynamicValue())) {
    tgt.addDynamicValue(convertActivityDefinitionDynamicValueComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertActivityDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ActivityDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "versionAlgorithm", "copyrightLabel", "asNeeded");
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasSubtitle()) {
    tgt.setSubtitleElement(String40_N.convertString(src.getSubtitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContextList())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext(t));
  }
  for (let t of $J.iter(src.getJurisdictionList())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown(src.getPurposeElement()));
  }
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertString(src.getUsageElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getTopicList())) {
    tgt.addTopic(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getAuthorList())) {
    tgt.addAuthor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEditorList())) {
    tgt.addEditor(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getReviewerList())) {
    tgt.addReviewer(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getEndorserList())) {
    tgt.addEndorser(ContactDetail40_N.convertContactDetail(t));
  }
  for (let t of $J.iter(src.getRelatedArtifactList())) {
    tgt.addRelatedArtifact(RelatedArtifact40_N.convertRelatedArtifact(t));
  }
  for (let t of $J.iter(src.getLibraryList())) {
    $J.m(tgt.getLibrary(), "add", Canonical40_N.convertCanonical(t));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR4Code(src.getKindElement(), convertActivityDefinitionKind(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical(src.getProfileElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept(src.getCode()));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR4Code(src.getIntentElement(), convertRequestIntent(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR4Code(src.getPriorityElement(), convertRequestPriority(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasDoNotPerform()) {
    tgt.setDoNotPerformElement(Boolean40_N.convertBoolean(src.getDoNotPerformElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), "ActivityDefinition", "timing", tgt, tgt.getExtension());
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertCodeableReferenceToReference(src.getLocation()));
  }
  for (let t of $J.iter(src.getParticipantList())) {
    tgt.addParticipant(convertActivityDefinitionParticipantComponent(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "product", tgt, tgt.getExtension());
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity(src.getQuantity()));
  }
  if (src.hasDosageInstruction()) {
    DosageDetails40_N.convertDosageDetails(src.getDosageInstruction(), "ActivityDefinition.dosageInstruction", tgt.getDosage(), tgt.getExtension());
  }
  for (let t of $J.iter(src.getBodySiteList())) {
    tgt.addBodySite(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getSpecimenRequirementList())) {
    tgt.addSpecimenRequirement(Reference40_N.convertCanonicalToReference(t, CrossVersionElements40_N.url("ActivityDefinition", "4.0", "specimenRequirement")));
  }
  for (let t of $J.iter(src.getObservationRequirementList())) {
    tgt.addObservationRequirement(Reference40_N.convertCanonicalToReference(t, CrossVersionElements40_N.url("ActivityDefinition", "4.0", "observationRequirement")));
  }
  for (let t of $J.iter(src.getObservationResultRequirementList())) {
    tgt.addObservationResultRequirement(Reference40_N.convertCanonicalToReference(t, CrossVersionElements40_N.url("ActivityDefinition", "4.0", "observationResultRequirement")));
  }
  if (src.hasTransform()) {
    tgt.setTransformElement(Canonical40_N.convertCanonical(src.getTransformElement()));
  }
  for (let t of $J.iter(src.getDynamicValueList())) {
    tgt.addDynamicValue(convertActivityDefinitionDynamicValueComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertActivityDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ActivityDefinition'))) {
    return convertActivityDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ActivityDefinition'))) {
    return convertActivityDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActivityDefinition for ' + $J.describeArgs(a));
}
function convertActivityDefinitionKind$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ActivityDefinition.RequestResourceTypes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
    if (src.hasExtension(VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME)) {
      tgt.setValueAsString(src.getExtensionString(VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME));
      tgt.removeExtension(VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME);
    }
  } else {
    switch (src.getValue()) {
      case "Appointment":
        tgt.setValue("Appointment");
        break;
      case "CarePlan":
        tgt.setValue("CarePlan");
        break;
      case "Claim":
        tgt.setValue("Claim");
        break;
      case "CommunicationRequest":
        tgt.setValue("CommunicationRequest");
        break;
      case "DeviceRequest":
        tgt.setValue("DeviceRequest");
        break;
      case "MedicationRequest":
        tgt.setValue("MedicationRequest");
        break;
      case "NutritionOrder":
        tgt.setValue("NutritionOrder");
        break;
      case "ServiceRequest":
        tgt.setValue("ServiceRequest");
        break;
      case "Task":
        tgt.setValue("Task");
        break;
      case "VisionPrescription":
        tgt.setValue("VisionPrescription");
        break;
      default:
        tgt.setValue(null);
        tgt.addExtension(VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME, $J.prim('r6', 'code', src.getCode()));
        break;
    }
  }
  return tgt;
}

function convertActivityDefinitionKind$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ActivityDefinition.ActivityDefinitionKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME);
  if (src.hasExtension(VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME)) {
    tgt.setValueAsString(src.getExtensionString(VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME));
  } else {
    if (src.getValue() == null) {
      tgt.setValue(null);
    } else {
      switch (src.getValue()) {
        case "Appointment":
          tgt.setValue("Appointment");
          break;
        case "CarePlan":
          tgt.setValue("CarePlan");
          break;
        case "Claim":
          tgt.setValue("Claim");
          break;
        case "CommunicationRequest":
          tgt.setValue("CommunicationRequest");
          break;
        case "DeviceRequest":
          tgt.setValue("DeviceRequest");
          break;
        case "MedicationRequest":
          tgt.setValue("MedicationRequest");
          break;
        case "NutritionOrder":
          tgt.setValue("NutritionOrder");
          break;
        case "ServiceRequest":
          tgt.setValue("ServiceRequest");
          break;
        case "Task":
          tgt.setValue("Task");
          break;
        case "VisionPrescription":
          tgt.setValue("VisionPrescription");
          break;
        default:
          tgt.setValue(null);
          tgt.addExtension(VersionConvertorConstants.EXT_ACTUAL_RESOURCE_NAME, $J.prim('r4', 'code', src.getCode()));
          break;
      }
    }
  }
  return tgt;
}

function convertActivityDefinitionKind(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActivityDefinitionKind$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActivityDefinitionKind$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActivityDefinitionKind for ' + $J.describeArgs(a));
}
function convertRequestIntent$1(src) {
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

function convertRequestIntent$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ActivityDefinition.RequestIntent');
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

function convertRequestIntent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRequestIntent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRequestIntent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRequestIntent for ' + $J.describeArgs(a));
}
function convertRequestPriority$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRequestPriority$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ActivityDefinition.RequestPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRequestPriority(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRequestPriority$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRequestPriority$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRequestPriority for ' + $J.describeArgs(a));
}
function convertActivityDefinitionParticipantComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ActivityDefinition.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertActivityParticipantType(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept(src.getRole()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertActivityDefinitionParticipantComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ActivityDefinition.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertActivityParticipantType(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept(src.getRole()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertActivityDefinitionParticipantComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ActivityDefinition.participant'))) {
    return convertActivityDefinitionParticipantComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ActivityDefinition.participant'))) {
    return convertActivityDefinitionParticipantComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActivityDefinitionParticipantComponent for ' + $J.describeArgs(a));
}
function convertActivityParticipantType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActionParticipantType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "patient":
        tgt.setValue("patient");
        break;
      case "practitioner":
        tgt.setValue("practitioner");
        break;
      case "related-person":
        tgt.setValue("relatedperson");
        break;
      case "device":
        tgt.setValue("device");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActivityParticipantType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ActivityDefinition.ActivityParticipantType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "patient":
        tgt.setValue("patient");
        break;
      case "practitioner":
        tgt.setValue("practitioner");
        break;
      case "relatedperson":
        tgt.setValue("related-person");
        break;
      case "device":
        tgt.setValue("device");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertActivityParticipantType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertActivityParticipantType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertActivityParticipantType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActivityParticipantType for ' + $J.describeArgs(a));
}
function convertActivityDefinitionDynamicValueComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ActivityDefinition.dynamicValue');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString(src.getPathElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpression(Expression40_N.convertExpression(src.getExpression()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertActivityDefinitionDynamicValueComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ActivityDefinition.dynamicValue');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString(src.getPathElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpression(Expression40_N.convertExpression(src.getExpression()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertActivityDefinitionDynamicValueComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ActivityDefinition.dynamicValue'))) {
    return convertActivityDefinitionDynamicValueComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ActivityDefinition.dynamicValue'))) {
    return convertActivityDefinitionDynamicValueComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActivityDefinitionDynamicValueComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertActivityDefinition,
  convertActivityDefinitionKind,
  convertRequestIntent,
  convertRequestPriority,
  convertActivityDefinitionParticipantComponent,
  convertActivityParticipantType,
  convertActivityDefinitionDynamicValueComponent
});
