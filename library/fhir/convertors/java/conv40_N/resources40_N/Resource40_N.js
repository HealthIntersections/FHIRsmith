//
// Generated from conv40_N/resources40_N/Resource40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Account40_N = require('./Account40_N');
const ActivityDefinition40_N = require('./ActivityDefinition40_N');
const ActorDefinition40_N = require('./ActorDefinition40_N');
const AdverseEvent40_N = require('./AdverseEvent40_N');
const AllergyIntolerance40_N = require('./AllergyIntolerance40_N');
const Appointment40_N = require('./Appointment40_N');
const AppointmentResponse40_N = require('./AppointmentResponse40_N');
const ArtifactAssessment40_N = require('./ArtifactAssessment40_N');
const AuditEvent40_N = require('./AuditEvent40_N');
const Basic40_N = require('./Basic40_N');
const Binary40_N = require('./Binary40_N');
const BiologicallyDerivedProduct40_N = require('./BiologicallyDerivedProduct40_N');
const BodyStructure40_N = require('./BodyStructure40_N');
const Bundle40_N = require('./Bundle40_N');
const CapabilityStatement40_N = require('./CapabilityStatement40_N');
const CarePlan40_N = require('./CarePlan40_N');
const CareTeam40_N = require('./CareTeam40_N');
const Claim40_N = require('./Claim40_N');
const ClaimResponse40_N = require('./ClaimResponse40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeSystem40_N = require('./CodeSystem40_N');
const Communication40_N = require('./Communication40_N');
const CommunicationRequest40_N = require('./CommunicationRequest40_N');
const CompartmentDefinition40_N = require('./CompartmentDefinition40_N');
const Composition40_N = require('./Composition40_N');
const ConceptMap40_N = require('./ConceptMap40_N');
const Condition40_N = require('./Condition40_N');
const Consent40_N = require('./Consent40_N');
const Coverage40_N = require('./Coverage40_N');
const CoverageEligibilityRequest40_N = require('./CoverageEligibilityRequest40_N');
const CoverageEligibilityResponse40_N = require('./CoverageEligibilityResponse40_N');
const DetectedIssue40_N = require('./DetectedIssue40_N');
const Device40_N = require('./Device40_N');
const DeviceAssociation40_N = require('./DeviceAssociation40_N');
const DeviceDefinition40_N = require('./DeviceDefinition40_N');
const DeviceMetric40_N = require('./DeviceMetric40_N');
const DeviceRequest40_N = require('./DeviceRequest40_N');
const DiagnosticReport40_N = require('./DiagnosticReport40_N');
const DocumentReference40_N = require('./DocumentReference40_N');
const Encounter40_N = require('./Encounter40_N');
const Endpoint40_N = require('./Endpoint40_N');
const EpisodeOfCare40_N = require('./EpisodeOfCare40_N');
const EventDefinition40_N = require('./EventDefinition40_N');
const Evidence40_N = require('./Evidence40_N');
const EvidenceVariable40_N = require('./EvidenceVariable40_N');
const ExampleScenario40_N = require('./ExampleScenario40_N');
const ExplanationOfBenefit40_N = require('./ExplanationOfBenefit40_N');
const Extension40_N = require('../datatypes40_N/special40_N/Extension40_N');
const FamilyMemberHistory40_N = require('./FamilyMemberHistory40_N');
const Flag40_N = require('./Flag40_N');
const Goal40_N = require('./Goal40_N');
const GraphDefinition40_N = require('./GraphDefinition40_N');
const Group40_N = require('./Group40_N');
const GuidanceResponse40_N = require('./GuidanceResponse40_N');
const HealthcareService40_N = require('./HealthcareService40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const ImagingStudy40_N = require('./ImagingStudy40_N');
const Immunization40_N = require('./Immunization40_N');
const ImplementationGuide40_N = require('./ImplementationGuide40_N');
const Library40_N = require('./Library40_N');
const ListResource40_N = require('./ListResource40_N');
const Location40_N = require('./Location40_N');
const Measure40_N = require('./Measure40_N');
const MeasureReport40_N = require('./MeasureReport40_N');
const Media40_N = require('./Media40_N');
const Medication40_N = require('./Medication40_N');
const MedicationAdministration40_N = require('./MedicationAdministration40_N');
const MedicationDispense40_N = require('./MedicationDispense40_N');
const MedicationRequest40_N = require('./MedicationRequest40_N');
const MedicationStatement40_N = require('./MedicationStatement40_N');
const MessageDefinition40_N = require('./MessageDefinition40_N');
const MessageHeader40_N = require('./MessageHeader40_N');
const Meta40_N = require('../datatypes40_N/special40_N/Meta40_N');
const NamingSystem40_N = require('./NamingSystem40_N');
const Narrative40_N = require('../datatypes40_N/special40_N/Narrative40_N');
const NutritionIntake40_N = require('./NutritionIntake40_N');
const NutritionOrder40_N = require('./NutritionOrder40_N');
const Observation40_N = require('./Observation40_N');
const ObservationDefinition40_N = require('./ObservationDefinition40_N');
const OperationDefinition40_N = require('./OperationDefinition40_N');
const OperationOutcome40_N = require('./OperationOutcome40_N');
const Organization40_N = require('./Organization40_N');
const OrganizationAffiliation40_N = require('./OrganizationAffiliation40_N');
const Parameters40_N = require('./Parameters40_N');
const Patient40_N = require('./Patient40_N');
const PaymentNotice40_N = require('./PaymentNotice40_N');
const PaymentReconciliation40_N = require('./PaymentReconciliation40_N');
const Person40_N = require('./Person40_N');
const PlanDefinition40_N = require('./PlanDefinition40_N');
const Practitioner40_N = require('./Practitioner40_N');
const PractitionerRole40_N = require('./PractitionerRole40_N');
const Procedure40_N = require('./Procedure40_N');
const Provenance40_N = require('./Provenance40_N');
const Questionnaire40_N = require('./Questionnaire40_N');
const QuestionnaireResponse40_N = require('./QuestionnaireResponse40_N');
const RelatedPerson40_N = require('./RelatedPerson40_N');
const RequestOrchestration40_N = require('./RequestOrchestration40_N');
const Requirements40_N = require('./Requirements40_N');
const ResearchStudy40_N = require('./ResearchStudy40_N');
const ResearchSubject40_N = require('./ResearchSubject40_N');
const RiskAssessment40_N = require('./RiskAssessment40_N');
const Schedule40_N = require('./Schedule40_N');
const SearchParameter40_N = require('./SearchParameter40_N');
const ServiceRequest40_N = require('./ServiceRequest40_N');
const Slot40_N = require('./Slot40_N');
const Specimen40_N = require('./Specimen40_N');
const SpecimenDefinition40_N = require('./SpecimenDefinition40_N');
const StructureDefinition40_N = require('./StructureDefinition40_N');
const StructureMap40_N = require('./StructureMap40_N');
const Subscription40_N = require('./Subscription40_N');
const SubscriptionTopic40_N = require('./SubscriptionTopic40_N');
const Substance40_N = require('./Substance40_N');
const Task40_N = require('./Task40_N');
const TerminologyCapabilities40_N = require('./TerminologyCapabilities40_N');
const TestPlan40_N = require('./TestPlan40_N');
const TestReport40_N = require('./TestReport40_N');
const TestScript40_N = require('./TestScript40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const ValueSet40_N = require('./ValueSet40_N');
const VisionPrescription40_N = require('./VisionPrescription40_N');

class Resource40_N {
  constructor(advisor) {
    this.advisor = null;
    this.advisor = advisor;
  }
  copyResource$1(src, tgt) {
    if (src.hasId()) {
      tgt.setIdElement(Id40_N.convertId$1(src.getIdElement()));
    }
    if (src.hasMeta()) {
      tgt.setMeta(Meta40_N.convertMeta$1(src.getMeta()));
    }
    if (src.hasImplicitRules()) {
      tgt.setImplicitRulesElement(Uri40_N.convertUri$1(src.getImplicitRulesElement()));
    }
    if (src.hasLanguage()) {
      tgt.setLanguageElement(Code40_N.convertCode$1(src.getLanguageElement()));
    }
  }

  copyResource$2(src, tgt) {
    if (src.hasId()) {
      tgt.setIdElement(Id40_N.convertId$2(src.getIdElement()));
    }
    if (src.hasMeta()) {
      tgt.setMeta(Meta40_N.convertMeta$2(src.getMeta()));
    }
    if (src.hasImplicitRules()) {
      tgt.setImplicitRulesElement(Uri40_N.convertUri$2(src.getImplicitRulesElement()));
    }
    if (src.hasLanguage()) {
      tgt.setLanguageElement(Code40_N.convertCode$2(src.getLanguageElement()));
    }
  }

  copyResource(...a) {
    if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Resource')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Resource'))) {
      return this.copyResource$1(...a);
    }
    if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Resource')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Resource'))) {
      return this.copyResource$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of copyResource for ' + $J.describeArgs(a));
  }
  convertResource$1(src) {
    if (src == null) {
      return null;
    }
    if ($J.isInstance(src, 'r4', 'Parameters')) {
      return Parameters40_N.convertParameters$1($J.cast(src, 'r4', 'Parameters'));
    }
    if ($J.isInstance(src, 'r4', 'Account')) {
      return Account40_N.convertAccount$1($J.cast(src, 'r4', 'Account'));
    }
    if ($J.isInstance(src, 'r4', 'ActivityDefinition')) {
      return ActivityDefinition40_N.convertActivityDefinition$1($J.cast(src, 'r4', 'ActivityDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'AllergyIntolerance')) {
      return AllergyIntolerance40_N.convertAllergyIntolerance$1($J.cast(src, 'r4', 'AllergyIntolerance'));
    }
    if ($J.isInstance(src, 'r4', 'Appointment')) {
      return Appointment40_N.convertAppointment$1($J.cast(src, 'r4', 'Appointment'));
    }
    if ($J.isInstance(src, 'r4', 'AppointmentResponse')) {
      return AppointmentResponse40_N.convertAppointmentResponse$1($J.cast(src, 'r4', 'AppointmentResponse'));
    }
    if ($J.isInstance(src, 'r4', 'AdverseEvent')) {
      return AdverseEvent40_N.convertAdverseEvent$1($J.cast(src, 'r4', 'AdverseEvent'));
    }
    if ($J.isInstance(src, 'r4', 'AuditEvent')) {
      return AuditEvent40_N.convertAuditEvent$1($J.cast(src, 'r4', 'AuditEvent'));
    }
    if ($J.isInstance(src, 'r4', 'Basic')) {
      let basic = $J.cast(src, 'r4', 'Basic');
      if (basic.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "ActorDefinition")) {
        return ActorDefinition40_N.convertActorDefinition$1($J.cast(src, 'r4', 'Basic'));
      } else if (basic.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "Requirements")) {
        return Requirements40_N.convertRequirements$1($J.cast(src, 'r4', 'Basic'));
      } else if (basic.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "SubscriptionTopic")) {
        return SubscriptionTopic40_N.convertSubscriptionTopic$1($J.cast(src, 'r4', 'Basic'));
      } else if (DeviceAssociation40_N.isDeviceAssociation(basic)) {
        return DeviceAssociation40_N.convertDeviceAssociation$1(basic);
      } else if (NutritionIntake40_N.isNutritionIntake(basic)) {
        return NutritionIntake40_N.convertNutritionIntake$1(basic);
      } else if (ArtifactAssessment40_N.isArtifactAssessment(basic)) {
        return ArtifactAssessment40_N.convertArtifactAssessment$1(basic);
      } else if (basic.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "TestPlan")) {
        return TestPlan40_N.convertTestPlan$2($J.cast(src, 'r4', 'Basic'));
      } else {
        return Basic40_N.convertBasic$1($J.cast(src, 'r4', 'Basic'));
      }
    }
    if ($J.isInstance(src, 'r4', 'Binary')) {
      return Binary40_N.convertBinary$1($J.cast(src, 'r4', 'Binary'));
    }
    if ($J.isInstance(src, 'r4', 'BiologicallyDerivedProduct')) {
      return BiologicallyDerivedProduct40_N.convertBiologicallyDerivedProduct$1($J.cast(src, 'r4', 'BiologicallyDerivedProduct'));
    }
    if ($J.isInstance(src, 'r4', 'BodyStructure')) {
      return BodyStructure40_N.convertBodyStructure$1($J.cast(src, 'r4', 'BodyStructure'));
    }
    if ($J.isInstance(src, 'r4', 'Bundle')) {
      return Bundle40_N.convertBundle$1($J.cast(src, 'r4', 'Bundle'));
    }
    if ($J.isInstance(src, 'r4', 'CapabilityStatement')) {
      return CapabilityStatement40_N.convertCapabilityStatement$1($J.cast(src, 'r4', 'CapabilityStatement'));
    }
    if ($J.isInstance(src, 'r4', 'CarePlan')) {
      return CarePlan40_N.convertCarePlan$1($J.cast(src, 'r4', 'CarePlan'));
    }
    if ($J.isInstance(src, 'r4', 'CareTeam')) {
      return CareTeam40_N.convertCareTeam$1($J.cast(src, 'r4', 'CareTeam'));
    }
    if ($J.isInstance(src, 'r4', 'Claim')) {
      return Claim40_N.convertClaim$1($J.cast(src, 'r4', 'Claim'));
    }
    if ($J.isInstance(src, 'r4', 'ClaimResponse')) {
      return ClaimResponse40_N.convertClaimResponse$1($J.cast(src, 'r4', 'ClaimResponse'));
    }
    if ($J.isInstance(src, 'r4', 'CodeSystem')) {
      return CodeSystem40_N.convertCodeSystem$1($J.cast(src, 'r4', 'CodeSystem'));
    }
    if ($J.isInstance(src, 'r4', 'Communication')) {
      return Communication40_N.convertCommunication$1($J.cast(src, 'r4', 'Communication'));
    }
    if ($J.isInstance(src, 'r4', 'CommunicationRequest')) {
      return CommunicationRequest40_N.convertCommunicationRequest$1($J.cast(src, 'r4', 'CommunicationRequest'));
    }
    if ($J.isInstance(src, 'r4', 'CompartmentDefinition')) {
      return CompartmentDefinition40_N.convertCompartmentDefinition$1($J.cast(src, 'r4', 'CompartmentDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'Composition')) {
      return Composition40_N.convertComposition$1($J.cast(src, 'r4', 'Composition'));
    }
    if ($J.isInstance(src, 'r4', 'ConceptMap')) {
      return ConceptMap40_N.convertConceptMap$1($J.cast(src, 'r4', 'ConceptMap'));
    }
    if ($J.isInstance(src, 'r4', 'Condition')) {
      return Condition40_N.convertCondition$1($J.cast(src, 'r4', 'Condition'));
    }
    if ($J.isInstance(src, 'r4', 'Consent')) {
      return Consent40_N.convertConsent$1($J.cast(src, 'r4', 'Consent'));
    }
    if ($J.isInstance(src, 'r4', 'Coverage')) {
      return Coverage40_N.convertCoverage$1($J.cast(src, 'r4', 'Coverage'));
    }
    if ($J.isInstance(src, 'r4', 'CoverageEligibilityRequest')) {
      return CoverageEligibilityRequest40_N.convertCoverageEligibilityRequest$1($J.cast(src, 'r4', 'CoverageEligibilityRequest'));
    }
    if ($J.isInstance(src, 'r4', 'CoverageEligibilityResponse')) {
      return CoverageEligibilityResponse40_N.convertCoverageEligibilityResponse$1($J.cast(src, 'r4', 'CoverageEligibilityResponse'));
    }
    if ($J.isInstance(src, 'r4', 'DetectedIssue')) {
      return DetectedIssue40_N.convertDetectedIssue$1($J.cast(src, 'r4', 'DetectedIssue'));
    }
    if ($J.isInstance(src, 'r4', 'DeviceDefinition')) {
      return DeviceDefinition40_N.convertDeviceDefinition$1($J.cast(src, 'r4', 'DeviceDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'Device')) {
      return Device40_N.convertDevice$1($J.cast(src, 'r4', 'Device'));
    }
    if ($J.isInstance(src, 'r4', 'DeviceMetric')) {
      return DeviceMetric40_N.convertDeviceMetric$1($J.cast(src, 'r4', 'DeviceMetric'));
    }
    if ($J.isInstance(src, 'r4', 'DeviceRequest')) {
      return DeviceRequest40_N.convertDeviceRequest$1($J.cast(src, 'r4', 'DeviceRequest'));
    }
    if ($J.isInstance(src, 'r4', 'DiagnosticReport')) {
      return DiagnosticReport40_N.convertDiagnosticReport$1($J.cast(src, 'r4', 'DiagnosticReport'));
    }
    if ($J.isInstance(src, 'r4', 'DocumentReference')) {
      return DocumentReference40_N.convertDocumentReference$1($J.cast(src, 'r4', 'DocumentReference'));
    }
    if ($J.isInstance(src, 'r4', 'Encounter')) {
      return Encounter40_N.convertEncounter$1($J.cast(src, 'r4', 'Encounter'));
    }
    if ($J.isInstance(src, 'r4', 'Endpoint')) {
      return Endpoint40_N.convertEndpoint$1($J.cast(src, 'r4', 'Endpoint'));
    }
    if ($J.isInstance(src, 'r4', 'EpisodeOfCare')) {
      return EpisodeOfCare40_N.convertEpisodeOfCare$1($J.cast(src, 'r4', 'EpisodeOfCare'));
    }
    if ($J.isInstance(src, 'r4', 'EventDefinition')) {
      return EventDefinition40_N.convertEventDefinition$1($J.cast(src, 'r4', 'EventDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'ExampleScenario')) {
      return ExampleScenario40_N.convertExampleScenario$1($J.cast(src, 'r4', 'ExampleScenario'));
    }
    if ($J.isInstance(src, 'r4', 'ExplanationOfBenefit')) {
      return ExplanationOfBenefit40_N.convertExplanationOfBenefit$1($J.cast(src, 'r4', 'ExplanationOfBenefit'));
    }
    if ($J.isInstance(src, 'r4', 'FamilyMemberHistory')) {
      return FamilyMemberHistory40_N.convertFamilyMemberHistory$1($J.cast(src, 'r4', 'FamilyMemberHistory'));
    }
    if ($J.isInstance(src, 'r4', 'Flag')) {
      return Flag40_N.convertFlag$1($J.cast(src, 'r4', 'Flag'));
    }
    if ($J.isInstance(src, 'r4', 'Goal')) {
      return Goal40_N.convertGoal$1($J.cast(src, 'r4', 'Goal'));
    }
    if ($J.isInstance(src, 'r4', 'Group')) {
      return Group40_N.convertGroup$1($J.cast(src, 'r4', 'Group'));
    }
    if ($J.isInstance(src, 'r4', 'GuidanceResponse')) {
      return GuidanceResponse40_N.convertGuidanceResponse$1($J.cast(src, 'r4', 'GuidanceResponse'));
    }
    if ($J.isInstance(src, 'r4', 'HealthcareService')) {
      return HealthcareService40_N.convertHealthcareService$1($J.cast(src, 'r4', 'HealthcareService'));
    }
    if ($J.isInstance(src, 'r4', 'ImagingStudy')) {
      return ImagingStudy40_N.convertImagingStudy$1($J.cast(src, 'r4', 'ImagingStudy'));
    }
    if ($J.isInstance(src, 'r4', 'Immunization')) {
      return Immunization40_N.convertImmunization$1($J.cast(src, 'r4', 'Immunization'));
    }
    if ($J.isInstance(src, 'r4', 'ImplementationGuide')) {
      return ImplementationGuide40_N.convertImplementationGuide$1($J.cast(src, 'r4', 'ImplementationGuide'));
    }
    if ($J.isInstance(src, 'r4', 'Library')) {
      return Library40_N.convertLibrary$1($J.cast(src, 'r4', 'Library'));
    }
    if ($J.isInstance(src, 'r4', 'List')) {
      return ListResource40_N.convertListResource$1($J.cast(src, 'r4', 'List'));
    }
    if ($J.isInstance(src, 'r4', 'Location')) {
      return Location40_N.convertLocation$1($J.cast(src, 'r4', 'Location'));
    }
    if ($J.isInstance(src, 'r4', 'Measure')) {
      return Measure40_N.convertMeasure$1($J.cast(src, 'r4', 'Measure'));
    }
    if ($J.isInstance(src, 'r4', 'MeasureReport')) {
      return MeasureReport40_N.convertMeasureReport$1($J.cast(src, 'r4', 'MeasureReport'));
    }
    if ($J.isInstance(src, 'r4', 'Media')) {
      return Media40_N.convertMedia$1($J.cast(src, 'r4', 'Media'));
    }
    if ($J.isInstance(src, 'r4', 'Medication')) {
      return Medication40_N.convertMedication$1($J.cast(src, 'r4', 'Medication'));
    }
    if ($J.isInstance(src, 'r4', 'MedicationAdministration')) {
      return MedicationAdministration40_N.convertMedicationAdministration$1($J.cast(src, 'r4', 'MedicationAdministration'));
    }
    if ($J.isInstance(src, 'r4', 'MedicationDispense')) {
      return MedicationDispense40_N.convertMedicationDispense$1($J.cast(src, 'r4', 'MedicationDispense'));
    }
    if ($J.isInstance(src, 'r4', 'MedicationRequest')) {
      return MedicationRequest40_N.convertMedicationRequest$1($J.cast(src, 'r4', 'MedicationRequest'));
    }
    if ($J.isInstance(src, 'r4', 'MedicationStatement')) {
      return MedicationStatement40_N.convertMedicationStatement$1($J.cast(src, 'r4', 'MedicationStatement'));
    }
    if ($J.isInstance(src, 'r4', 'MessageDefinition')) {
      return MessageDefinition40_N.convertMessageDefinition$1($J.cast(src, 'r4', 'MessageDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'MessageHeader')) {
      return MessageHeader40_N.convertMessageHeader$1($J.cast(src, 'r4', 'MessageHeader'));
    }
    if ($J.isInstance(src, 'r4', 'NamingSystem')) {
      return NamingSystem40_N.convertNamingSystem$1($J.cast(src, 'r4', 'NamingSystem'));
    }
    if ($J.isInstance(src, 'r4', 'NutritionOrder')) {
      return NutritionOrder40_N.convertNutritionOrder$1($J.cast(src, 'r4', 'NutritionOrder'));
    }
    if ($J.isInstance(src, 'r4', 'Observation')) {
      return Observation40_N.convertObservation$1($J.cast(src, 'r4', 'Observation'));
    }
    if ($J.isInstance(src, 'r4', 'ObservationDefinition')) {
      return ObservationDefinition40_N.convertObservationDefinition$1($J.cast(src, 'r4', 'ObservationDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'OperationDefinition')) {
      return OperationDefinition40_N.convertOperationDefinition$1($J.cast(src, 'r4', 'OperationDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'OperationOutcome')) {
      return OperationOutcome40_N.convertOperationOutcome$1($J.cast(src, 'r4', 'OperationOutcome'));
    }
    if ($J.isInstance(src, 'r4', 'Organization')) {
      return Organization40_N.convertOrganization$1($J.cast(src, 'r4', 'Organization'));
    }
    if ($J.isInstance(src, 'r4', 'OrganizationAffiliation')) {
      return OrganizationAffiliation40_N.convertOrganizationAffiliation$1($J.cast(src, 'r4', 'OrganizationAffiliation'));
    }
    if ($J.isInstance(src, 'r4', 'Patient')) {
      return Patient40_N.convertPatient$1($J.cast(src, 'r4', 'Patient'));
    }
    if ($J.isInstance(src, 'r4', 'PaymentNotice')) {
      return PaymentNotice40_N.convertPaymentNotice$1($J.cast(src, 'r4', 'PaymentNotice'));
    }
    if ($J.isInstance(src, 'r4', 'PaymentReconciliation')) {
      return PaymentReconciliation40_N.convertPaymentReconciliation$1($J.cast(src, 'r4', 'PaymentReconciliation'));
    }
    if ($J.isInstance(src, 'r4', 'RequestGroup')) {
      return RequestOrchestration40_N.convertRequestOrchestration$1($J.cast(src, 'r4', 'RequestGroup'));
    }
    if ($J.isInstance(src, 'r4', 'Evidence')) {
      return Evidence40_N.convertEvidence$1($J.cast(src, 'r4', 'Evidence'));
    }
    if ($J.isInstance(src, 'r4', 'EvidenceVariable')) {
      return EvidenceVariable40_N.convertEvidenceVariable$1($J.cast(src, 'r4', 'EvidenceVariable'));
    }
    if ($J.isInstance(src, 'r4', 'ResearchStudy')) {
      return ResearchStudy40_N.convertResearchStudy$1($J.cast(src, 'r4', 'ResearchStudy'));
    }
    if ($J.isInstance(src, 'r4', 'ResearchSubject')) {
      return ResearchSubject40_N.convertResearchSubject$1($J.cast(src, 'r4', 'ResearchSubject'));
    }
    if ($J.isInstance(src, 'r4', 'Person')) {
      return Person40_N.convertPerson$1($J.cast(src, 'r4', 'Person'));
    }
    if ($J.isInstance(src, 'r4', 'PlanDefinition')) {
      return PlanDefinition40_N.convertPlanDefinition$1($J.cast(src, 'r4', 'PlanDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'Practitioner')) {
      return Practitioner40_N.convertPractitioner$1($J.cast(src, 'r4', 'Practitioner'));
    }
    if ($J.isInstance(src, 'r4', 'PractitionerRole')) {
      return PractitionerRole40_N.convertPractitionerRole$1($J.cast(src, 'r4', 'PractitionerRole'));
    }
    if ($J.isInstance(src, 'r4', 'Procedure')) {
      return Procedure40_N.convertProcedure$1($J.cast(src, 'r4', 'Procedure'));
    }
    if ($J.isInstance(src, 'r4', 'Provenance')) {
      return Provenance40_N.convertProvenance$1($J.cast(src, 'r4', 'Provenance'));
    }
    if ($J.isInstance(src, 'r4', 'Questionnaire')) {
      return Questionnaire40_N.convertQuestionnaire$1($J.cast(src, 'r4', 'Questionnaire'));
    }
    if ($J.isInstance(src, 'r4', 'QuestionnaireResponse')) {
      return QuestionnaireResponse40_N.convertQuestionnaireResponse$1($J.cast(src, 'r4', 'QuestionnaireResponse'));
    }
    if ($J.isInstance(src, 'r4', 'RelatedPerson')) {
      return RelatedPerson40_N.convertRelatedPerson$1($J.cast(src, 'r4', 'RelatedPerson'));
    }
    if ($J.isInstance(src, 'r4', 'RiskAssessment')) {
      return RiskAssessment40_N.convertRiskAssessment$1($J.cast(src, 'r4', 'RiskAssessment'));
    }
    if ($J.isInstance(src, 'r4', 'Schedule')) {
      return Schedule40_N.convertSchedule$1($J.cast(src, 'r4', 'Schedule'));
    }
    if ($J.isInstance(src, 'r4', 'SearchParameter')) {
      return SearchParameter40_N.convertSearchParameter$1($J.cast(src, 'r4', 'SearchParameter'));
    }
    if ($J.isInstance(src, 'r4', 'ServiceRequest')) {
      return ServiceRequest40_N.convertServiceRequest$1($J.cast(src, 'r4', 'ServiceRequest'));
    }
    if ($J.isInstance(src, 'r4', 'Slot')) {
      return Slot40_N.convertSlot$1($J.cast(src, 'r4', 'Slot'));
    }
    if ($J.isInstance(src, 'r4', 'Specimen')) {
      return Specimen40_N.convertSpecimen$1($J.cast(src, 'r4', 'Specimen'));
    }
    if ($J.isInstance(src, 'r4', 'SpecimenDefinition')) {
      return SpecimenDefinition40_N.convertSpecimenDefinition$1($J.cast(src, 'r4', 'SpecimenDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'StructureDefinition')) {
      return StructureDefinition40_N.convertStructureDefinition$1($J.cast(src, 'r4', 'StructureDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'Substance')) {
      return Substance40_N.convertSubstance$1($J.cast(src, 'r4', 'Substance'));
    }
    if ($J.isInstance(src, 'r4', 'Task')) {
      return Task40_N.convertTask$1($J.cast(src, 'r4', 'Task'));
    }
    if ($J.isInstance(src, 'r4', 'TerminologyCapabilities')) {
      return TerminologyCapabilities40_N.convertTerminologyCapabilities$1($J.cast(src, 'r4', 'TerminologyCapabilities'));
    }
    if ($J.isInstance(src, 'r4', 'ValueSet')) {
      return ValueSet40_N.convertValueSet$1($J.cast(src, 'r4', 'ValueSet'));
    }
    if ($J.isInstance(src, 'r4', 'VisionPrescription')) {
      return VisionPrescription40_N.convertVisionPrescription$1($J.cast(src, 'r4', 'VisionPrescription'));
    }
    if ($J.isInstance(src, 'r4', 'Subscription')) {
      return Subscription40_N.convertSubscription$1($J.cast(src, 'r4', 'Subscription'));
    }
    if ($J.isInstance(src, 'r4', 'GraphDefinition')) {
      return GraphDefinition40_N.convertGraphDefinition$1($J.cast(src, 'r4', 'GraphDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'StructureMap')) {
      return StructureMap40_N.convertStructureMap$1($J.cast(src, 'r4', 'StructureMap'));
    }
    if ($J.isInstance(src, 'r4', 'TestReport')) {
      return TestReport40_N.convertTestReport$1($J.cast(src, 'r4', 'TestReport'));
    }
    if ($J.isInstance(src, 'r4', 'TestScript')) {
      return TestScript40_N.convertTestScript$1($J.cast(src, 'r4', 'TestScript'));
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new $J.FHIRException(("The resource " + src.fhirType()) + " cannot be converted from R4 to RN");
    } else {
      return null;
    }
  }

  convertResource$2(src) {
    if (src == null) {
      return null;
    }
    if ($J.isInstance(src, 'r6', 'Parameters')) {
      return Parameters40_N.convertParameters$2($J.cast(src, 'r6', 'Parameters'));
    }
    if ($J.isInstance(src, 'r6', 'Account')) {
      return Account40_N.convertAccount$2($J.cast(src, 'r6', 'Account'));
    }
    if ($J.isInstance(src, 'r6', 'ActivityDefinition')) {
      return ActivityDefinition40_N.convertActivityDefinition$2($J.cast(src, 'r6', 'ActivityDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'AllergyIntolerance')) {
      return AllergyIntolerance40_N.convertAllergyIntolerance$2($J.cast(src, 'r6', 'AllergyIntolerance'));
    }
    if ($J.isInstance(src, 'r6', 'DeviceAssociation')) {
      return DeviceAssociation40_N.convertDeviceAssociation$2($J.cast(src, 'r6', 'DeviceAssociation'));
    }
    if ($J.isInstance(src, 'r6', 'NutritionIntake')) {
      return NutritionIntake40_N.convertNutritionIntake$2($J.cast(src, 'r6', 'NutritionIntake'));
    }
    if ($J.isInstance(src, 'r6', 'ArtifactAssessment')) {
      return ArtifactAssessment40_N.convertArtifactAssessment$2($J.cast(src, 'r6', 'ArtifactAssessment'));
    }
    if ($J.isInstance(src, 'r6', 'ActorDefinition')) {
      return ActorDefinition40_N.convertActorDefinition$2($J.cast(src, 'r6', 'ActorDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'Appointment')) {
      return Appointment40_N.convertAppointment$2($J.cast(src, 'r6', 'Appointment'));
    }
    if ($J.isInstance(src, 'r6', 'AppointmentResponse')) {
      return AppointmentResponse40_N.convertAppointmentResponse$2($J.cast(src, 'r6', 'AppointmentResponse'));
    }
    if ($J.isInstance(src, 'r6', 'AdverseEvent')) {
      return AdverseEvent40_N.convertAdverseEvent$2($J.cast(src, 'r6', 'AdverseEvent'));
    }
    if ($J.isInstance(src, 'r6', 'AuditEvent')) {
      return AuditEvent40_N.convertAuditEvent$2($J.cast(src, 'r6', 'AuditEvent'));
    }
    if ($J.isInstance(src, 'r6', 'Basic')) {
      return Basic40_N.convertBasic$2($J.cast(src, 'r6', 'Basic'));
    }
    if ($J.isInstance(src, 'r6', 'Binary')) {
      return Binary40_N.convertBinary$2($J.cast(src, 'r6', 'Binary'));
    }
    if ($J.isInstance(src, 'r6', 'BiologicallyDerivedProduct')) {
      return BiologicallyDerivedProduct40_N.convertBiologicallyDerivedProduct$2($J.cast(src, 'r6', 'BiologicallyDerivedProduct'));
    }
    if ($J.isInstance(src, 'r6', 'BodyStructure')) {
      return BodyStructure40_N.convertBodyStructure$2($J.cast(src, 'r6', 'BodyStructure'));
    }
    if ($J.isInstance(src, 'r6', 'Bundle')) {
      return Bundle40_N.convertBundle$2($J.cast(src, 'r6', 'Bundle'));
    }
    if ($J.isInstance(src, 'r6', 'CapabilityStatement')) {
      return CapabilityStatement40_N.convertCapabilityStatement$2($J.cast(src, 'r6', 'CapabilityStatement'));
    }
    if ($J.isInstance(src, 'r6', 'CarePlan')) {
      return CarePlan40_N.convertCarePlan$2($J.cast(src, 'r6', 'CarePlan'));
    }
    if ($J.isInstance(src, 'r6', 'CareTeam')) {
      return CareTeam40_N.convertCareTeam$2($J.cast(src, 'r6', 'CareTeam'));
    }
    if ($J.isInstance(src, 'r6', 'Claim')) {
      return Claim40_N.convertClaim$2($J.cast(src, 'r6', 'Claim'));
    }
    if ($J.isInstance(src, 'r6', 'ClaimResponse')) {
      return ClaimResponse40_N.convertClaimResponse$2($J.cast(src, 'r6', 'ClaimResponse'));
    }
    if ($J.isInstance(src, 'r6', 'CodeSystem')) {
      return CodeSystem40_N.convertCodeSystem$2($J.cast(src, 'r6', 'CodeSystem'));
    }
    if ($J.isInstance(src, 'r6', 'Communication')) {
      return Communication40_N.convertCommunication$2($J.cast(src, 'r6', 'Communication'));
    }
    if ($J.isInstance(src, 'r6', 'CommunicationRequest')) {
      return CommunicationRequest40_N.convertCommunicationRequest$2($J.cast(src, 'r6', 'CommunicationRequest'));
    }
    if ($J.isInstance(src, 'r6', 'CompartmentDefinition')) {
      return CompartmentDefinition40_N.convertCompartmentDefinition$2($J.cast(src, 'r6', 'CompartmentDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'Composition')) {
      return Composition40_N.convertComposition$2($J.cast(src, 'r6', 'Composition'));
    }
    if ($J.isInstance(src, 'r6', 'ConceptMap')) {
      return ConceptMap40_N.convertConceptMap$2($J.cast(src, 'r6', 'ConceptMap'));
    }
    if ($J.isInstance(src, 'r6', 'Condition')) {
      return Condition40_N.convertCondition$2($J.cast(src, 'r6', 'Condition'));
    }
    if ($J.isInstance(src, 'r6', 'Consent')) {
      return Consent40_N.convertConsent$2($J.cast(src, 'r6', 'Consent'));
    }
    if ($J.isInstance(src, 'r6', 'Coverage')) {
      return Coverage40_N.convertCoverage$2($J.cast(src, 'r6', 'Coverage'));
    }
    if ($J.isInstance(src, 'r6', 'CoverageEligibilityRequest')) {
      return CoverageEligibilityRequest40_N.convertCoverageEligibilityRequest$2($J.cast(src, 'r6', 'CoverageEligibilityRequest'));
    }
    if ($J.isInstance(src, 'r6', 'CoverageEligibilityResponse')) {
      return CoverageEligibilityResponse40_N.convertCoverageEligibilityResponse$2($J.cast(src, 'r6', 'CoverageEligibilityResponse'));
    }
    if ($J.isInstance(src, 'r6', 'DetectedIssue')) {
      return DetectedIssue40_N.convertDetectedIssue$2($J.cast(src, 'r6', 'DetectedIssue'));
    }
    if ($J.isInstance(src, 'r6', 'DeviceDefinition')) {
      return DeviceDefinition40_N.convertDeviceDefinition$2($J.cast(src, 'r6', 'DeviceDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'Device')) {
      return Device40_N.convertDevice$2($J.cast(src, 'r6', 'Device'));
    }
    if ($J.isInstance(src, 'r6', 'DeviceMetric')) {
      return DeviceMetric40_N.convertDeviceMetric$2($J.cast(src, 'r6', 'DeviceMetric'));
    }
    if ($J.isInstance(src, 'r6', 'DeviceRequest')) {
      return DeviceRequest40_N.convertDeviceRequest$2($J.cast(src, 'r6', 'DeviceRequest'));
    }
    if ($J.isInstance(src, 'r6', 'DiagnosticReport')) {
      return DiagnosticReport40_N.convertDiagnosticReport$2($J.cast(src, 'r6', 'DiagnosticReport'));
    }
    if (($J.isInstance(src, 'r6', 'DocumentReference')) && Media40_N.isMedia($J.cast(src, 'r6', 'DocumentReference'))) {
      return Media40_N.convertMedia$2($J.cast(src, 'r6', 'DocumentReference'));
    }
    if ($J.isInstance(src, 'r6', 'DocumentReference')) {
      return DocumentReference40_N.convertDocumentReference$2($J.cast(src, 'r6', 'DocumentReference'));
    }
    if ($J.isInstance(src, 'r6', 'Encounter')) {
      return Encounter40_N.convertEncounter$2($J.cast(src, 'r6', 'Encounter'));
    }
    if ($J.isInstance(src, 'r6', 'Endpoint')) {
      return Endpoint40_N.convertEndpoint$2($J.cast(src, 'r6', 'Endpoint'));
    }
    if ($J.isInstance(src, 'r6', 'EpisodeOfCare')) {
      return EpisodeOfCare40_N.convertEpisodeOfCare$2($J.cast(src, 'r6', 'EpisodeOfCare'));
    }
    if ($J.isInstance(src, 'r6', 'EventDefinition')) {
      return EventDefinition40_N.convertEventDefinition$2($J.cast(src, 'r6', 'EventDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'ExampleScenario')) {
      return ExampleScenario40_N.convertExampleScenario$2($J.cast(src, 'r6', 'ExampleScenario'));
    }
    if ($J.isInstance(src, 'r6', 'ExplanationOfBenefit')) {
      return ExplanationOfBenefit40_N.convertExplanationOfBenefit$2($J.cast(src, 'r6', 'ExplanationOfBenefit'));
    }
    if ($J.isInstance(src, 'r6', 'FamilyMemberHistory')) {
      return FamilyMemberHistory40_N.convertFamilyMemberHistory$2($J.cast(src, 'r6', 'FamilyMemberHistory'));
    }
    if ($J.isInstance(src, 'r6', 'Flag')) {
      return Flag40_N.convertFlag$2($J.cast(src, 'r6', 'Flag'));
    }
    if ($J.isInstance(src, 'r6', 'Goal')) {
      return Goal40_N.convertGoal$2($J.cast(src, 'r6', 'Goal'));
    }
    if ($J.isInstance(src, 'r6', 'Group')) {
      return Group40_N.convertGroup$2($J.cast(src, 'r6', 'Group'));
    }
    if ($J.isInstance(src, 'r6', 'GuidanceResponse')) {
      return GuidanceResponse40_N.convertGuidanceResponse$2($J.cast(src, 'r6', 'GuidanceResponse'));
    }
    if ($J.isInstance(src, 'r6', 'HealthcareService')) {
      return HealthcareService40_N.convertHealthcareService$2($J.cast(src, 'r6', 'HealthcareService'));
    }
    if ($J.isInstance(src, 'r6', 'ImagingStudy')) {
      return ImagingStudy40_N.convertImagingStudy$2($J.cast(src, 'r6', 'ImagingStudy'));
    }
    if ($J.isInstance(src, 'r6', 'Immunization')) {
      return Immunization40_N.convertImmunization$2($J.cast(src, 'r6', 'Immunization'));
    }
    if ($J.isInstance(src, 'r6', 'ImplementationGuide')) {
      return ImplementationGuide40_N.convertImplementationGuide$2($J.cast(src, 'r6', 'ImplementationGuide'), this.advisor.produceIllegalParameters());
    }
    if ($J.isInstance(src, 'r6', 'Library')) {
      return Library40_N.convertLibrary$2($J.cast(src, 'r6', 'Library'));
    }
    if ($J.isInstance(src, 'r6', 'List')) {
      return ListResource40_N.convertListResource$2($J.cast(src, 'r6', 'List'));
    }
    if ($J.isInstance(src, 'r6', 'Location')) {
      return Location40_N.convertLocation$2($J.cast(src, 'r6', 'Location'));
    }
    if ($J.isInstance(src, 'r6', 'Measure')) {
      return Measure40_N.convertMeasure$2($J.cast(src, 'r6', 'Measure'));
    }
    if ($J.isInstance(src, 'r6', 'MeasureReport')) {
      return MeasureReport40_N.convertMeasureReport$2($J.cast(src, 'r6', 'MeasureReport'));
    }
    if ($J.isInstance(src, 'r6', 'Medication')) {
      return Medication40_N.convertMedication$2($J.cast(src, 'r6', 'Medication'));
    }
    if ($J.isInstance(src, 'r6', 'MedicationAdministration')) {
      return MedicationAdministration40_N.convertMedicationAdministration$2($J.cast(src, 'r6', 'MedicationAdministration'));
    }
    if ($J.isInstance(src, 'r6', 'MedicationDispense')) {
      return MedicationDispense40_N.convertMedicationDispense$2($J.cast(src, 'r6', 'MedicationDispense'));
    }
    if ($J.isInstance(src, 'r6', 'MedicationRequest')) {
      return MedicationRequest40_N.convertMedicationRequest$2($J.cast(src, 'r6', 'MedicationRequest'));
    }
    if ($J.isInstance(src, 'r6', 'MedicationStatement')) {
      return MedicationStatement40_N.convertMedicationStatement$2($J.cast(src, 'r6', 'MedicationStatement'));
    }
    if ($J.isInstance(src, 'r6', 'MessageDefinition')) {
      return MessageDefinition40_N.convertMessageDefinition$2($J.cast(src, 'r6', 'MessageDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'MessageHeader')) {
      return MessageHeader40_N.convertMessageHeader$2($J.cast(src, 'r6', 'MessageHeader'));
    }
    if ($J.isInstance(src, 'r6', 'NamingSystem')) {
      return NamingSystem40_N.convertNamingSystem$2($J.cast(src, 'r6', 'NamingSystem'));
    }
    if ($J.isInstance(src, 'r6', 'NutritionOrder')) {
      return NutritionOrder40_N.convertNutritionOrder$2($J.cast(src, 'r6', 'NutritionOrder'));
    }
    if ($J.isInstance(src, 'r6', 'Observation')) {
      return Observation40_N.convertObservation$2($J.cast(src, 'r6', 'Observation'));
    }
    if ($J.isInstance(src, 'r6', 'ObservationDefinition')) {
      return ObservationDefinition40_N.convertObservationDefinition$2($J.cast(src, 'r6', 'ObservationDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'OperationDefinition')) {
      return OperationDefinition40_N.convertOperationDefinition$2($J.cast(src, 'r6', 'OperationDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'OperationOutcome')) {
      return OperationOutcome40_N.convertOperationOutcome$2($J.cast(src, 'r6', 'OperationOutcome'));
    }
    if ($J.isInstance(src, 'r6', 'Organization')) {
      return Organization40_N.convertOrganization$2($J.cast(src, 'r6', 'Organization'));
    }
    if ($J.isInstance(src, 'r6', 'OrganizationAffiliation')) {
      return OrganizationAffiliation40_N.convertOrganizationAffiliation$2($J.cast(src, 'r6', 'OrganizationAffiliation'));
    }
    if ($J.isInstance(src, 'r6', 'Patient')) {
      return Patient40_N.convertPatient$2($J.cast(src, 'r6', 'Patient'));
    }
    if ($J.isInstance(src, 'r6', 'PaymentNotice')) {
      return PaymentNotice40_N.convertPaymentNotice$2($J.cast(src, 'r6', 'PaymentNotice'));
    }
    if ($J.isInstance(src, 'r6', 'PaymentReconciliation')) {
      return PaymentReconciliation40_N.convertPaymentReconciliation$2($J.cast(src, 'r6', 'PaymentReconciliation'));
    }
    if ($J.isInstance(src, 'r6', 'RequestOrchestration')) {
      return RequestOrchestration40_N.convertRequestOrchestration$2($J.cast(src, 'r6', 'RequestOrchestration'));
    }
    if ($J.isInstance(src, 'r6', 'Evidence')) {
      return Evidence40_N.convertEvidence$2($J.cast(src, 'r6', 'Evidence'));
    }
    if ($J.isInstance(src, 'r6', 'EvidenceVariable')) {
      return EvidenceVariable40_N.convertEvidenceVariable$2($J.cast(src, 'r6', 'EvidenceVariable'));
    }
    if ($J.isInstance(src, 'r6', 'ResearchStudy')) {
      return ResearchStudy40_N.convertResearchStudy$2($J.cast(src, 'r6', 'ResearchStudy'));
    }
    if ($J.isInstance(src, 'r6', 'ResearchSubject')) {
      return ResearchSubject40_N.convertResearchSubject$2($J.cast(src, 'r6', 'ResearchSubject'));
    }
    if ($J.isInstance(src, 'r6', 'Person')) {
      return Person40_N.convertPerson$2($J.cast(src, 'r6', 'Person'));
    }
    if ($J.isInstance(src, 'r6', 'PlanDefinition')) {
      return PlanDefinition40_N.convertPlanDefinition$2($J.cast(src, 'r6', 'PlanDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'Practitioner')) {
      return Practitioner40_N.convertPractitioner$2($J.cast(src, 'r6', 'Practitioner'));
    }
    if ($J.isInstance(src, 'r6', 'PractitionerRole')) {
      return PractitionerRole40_N.convertPractitionerRole$2($J.cast(src, 'r6', 'PractitionerRole'));
    }
    if ($J.isInstance(src, 'r6', 'Procedure')) {
      return Procedure40_N.convertProcedure$2($J.cast(src, 'r6', 'Procedure'));
    }
    if ($J.isInstance(src, 'r6', 'Provenance')) {
      return Provenance40_N.convertProvenance$2($J.cast(src, 'r6', 'Provenance'));
    }
    if ($J.isInstance(src, 'r6', 'Questionnaire')) {
      return Questionnaire40_N.convertQuestionnaire$2($J.cast(src, 'r6', 'Questionnaire'));
    }
    if ($J.isInstance(src, 'r6', 'QuestionnaireResponse')) {
      return QuestionnaireResponse40_N.convertQuestionnaireResponse$2($J.cast(src, 'r6', 'QuestionnaireResponse'));
    }
    if ($J.isInstance(src, 'r6', 'RelatedPerson')) {
      return RelatedPerson40_N.convertRelatedPerson$2($J.cast(src, 'r6', 'RelatedPerson'));
    }
    if ($J.isInstance(src, 'r6', 'Requirements')) {
      return Requirements40_N.convertRequirements$2($J.cast(src, 'r6', 'Requirements'));
    }
    if ($J.isInstance(src, 'r6', 'RiskAssessment')) {
      return RiskAssessment40_N.convertRiskAssessment$2($J.cast(src, 'r6', 'RiskAssessment'));
    }
    if ($J.isInstance(src, 'r6', 'Schedule')) {
      return Schedule40_N.convertSchedule$2($J.cast(src, 'r6', 'Schedule'));
    }
    if ($J.isInstance(src, 'r6', 'SearchParameter')) {
      return SearchParameter40_N.convertSearchParameter$2($J.cast(src, 'r6', 'SearchParameter'));
    }
    if ($J.isInstance(src, 'r6', 'ServiceRequest')) {
      return ServiceRequest40_N.convertServiceRequest$2($J.cast(src, 'r6', 'ServiceRequest'));
    }
    if ($J.isInstance(src, 'r6', 'Slot')) {
      return Slot40_N.convertSlot$2($J.cast(src, 'r6', 'Slot'));
    }
    if ($J.isInstance(src, 'r6', 'Specimen')) {
      return Specimen40_N.convertSpecimen$2($J.cast(src, 'r6', 'Specimen'));
    }
    if ($J.isInstance(src, 'r6', 'SpecimenDefinition')) {
      return SpecimenDefinition40_N.convertSpecimenDefinition$2($J.cast(src, 'r6', 'SpecimenDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'StructureDefinition')) {
      return StructureDefinition40_N.convertStructureDefinition$2($J.cast(src, 'r6', 'StructureDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'SubscriptionTopic')) {
      return SubscriptionTopic40_N.convertSubscriptionTopic$2($J.cast(src, 'r6', 'SubscriptionTopic'));
    }
    if ($J.isInstance(src, 'r6', 'Substance')) {
      return Substance40_N.convertSubstance$2($J.cast(src, 'r6', 'Substance'));
    }
    if ($J.isInstance(src, 'r6', 'Task')) {
      return Task40_N.convertTask$2($J.cast(src, 'r6', 'Task'));
    }
    if ($J.isInstance(src, 'r6', 'TerminologyCapabilities')) {
      return TerminologyCapabilities40_N.convertTerminologyCapabilities$2($J.cast(src, 'r6', 'TerminologyCapabilities'));
    }
    if ($J.isInstance(src, 'r6', 'ValueSet')) {
      return ValueSet40_N.convertValueSet$2($J.cast(src, 'r6', 'ValueSet'));
    }
    if ($J.isInstance(src, 'r6', 'VisionPrescription')) {
      return VisionPrescription40_N.convertVisionPrescription$2($J.cast(src, 'r6', 'VisionPrescription'));
    }
    if ($J.isInstance(src, 'r6', 'Subscription')) {
      return Subscription40_N.convertSubscription$2($J.cast(src, 'r6', 'Subscription'));
    }
    if ($J.isInstance(src, 'r6', 'GraphDefinition')) {
      return GraphDefinition40_N.convertGraphDefinition$2($J.cast(src, 'r6', 'GraphDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'StructureMap')) {
      return StructureMap40_N.convertStructureMap$2($J.cast(src, 'r6', 'StructureMap'));
    }
    if ($J.isInstance(src, 'r6', 'TestPlan')) {
      return TestPlan40_N.convertTestPlan$1($J.cast(src, 'r6', 'TestPlan'));
    }
    if ($J.isInstance(src, 'r6', 'TestReport')) {
      return TestReport40_N.convertTestReport$2($J.cast(src, 'r6', 'TestReport'));
    }
    if ($J.isInstance(src, 'r6', 'TestScript')) {
      return TestScript40_N.convertTestScript$2($J.cast(src, 'r6', 'TestScript'));
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new $J.FHIRException(("The resource " + src.fhirType()) + " cannot be converted from RN to R4");
    } else {
      return null;
    }
  }

  convertResource(...a) {
    if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Resource'))) {
      return this.convertResource$1(...a);
    }
    if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Resource'))) {
      return this.convertResource$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of convertResource for ' + $J.describeArgs(a));
  }
  copyDomainResource$1(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.copyResource(src, tgt);
    if (src.hasText()) {
      tgt.setText(Narrative40_N.convertNarrative$1(src.getText()));
    }
    $J.m($J.m(src.getContained(), "stream").map((...a) => this.convertResource(...a)), "forEach", (...a) => tgt.addContained(...a));
    $J.m(src.getExtension(), "forEach", (extension) => { if (this.advisor.useAdvisorForExtension(extension)) {   let convertExtension = $J.create('r6', 'Extension');   this.advisor.handleExtension(extension, convertExtension);   tgt.addExtension(convertExtension); } else if (!this.advisor.ignoreExtension(extension) && !$J.m($J.Arrays.asList(extensionUrlsToIgnore), "contains", extension.getUrl())) {   tgt.addExtension(Extension40_N.convertExtension$1(extension)); } });
    $J.m($J.m(src.getModifierExtension(), "stream").filter((extension) => !this.advisor.ignoreExtension(extension)).map((...a) => Extension40_N.convertExtension(...a)), "forEach", (...a) => tgt.addModifierExtension(...a));
  }

  copyDomainResource$2(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.copyResource(src, tgt);
    if (src.hasText()) {
      tgt.setText(Narrative40_N.convertNarrative$2(src.getText()));
    }
    $J.m($J.m(src.getContained(), "stream").map((...a) => this.convertResource(...a)), "forEach", (...a) => tgt.addContained(...a));
    $J.m(src.getExtension(), "forEach", (extension) => { if (this.advisor.useAdvisorForExtension(extension)) {   let convertExtension = $J.create('r4', 'Extension');   this.advisor.handleExtension(extension, convertExtension);   tgt.addExtension(convertExtension); } else if (!this.advisor.ignoreExtension(extension) && !$J.m($J.Arrays.asList(extensionUrlsToIgnore), "contains", extension.getUrl())) {   tgt.addExtension(Extension40_N.convertExtension$2(extension)); } });
    $J.m($J.m(src.getModifierExtension(), "stream").filter((extension) => !this.advisor.ignoreExtension(extension)).map((...a) => Extension40_N.convertExtension(...a)), "forEach", (...a) => tgt.addModifierExtension(...a));
  }

  copyDomainResource(...a) {
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DomainResource')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'DomainResource'))) {
      return this.copyDomainResource$1(...a);
    }
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DomainResource')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'DomainResource'))) {
      return this.copyDomainResource$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of copyDomainResource for ' + $J.describeArgs(a));
  }
}
Object.assign(module.exports, { Resource40_N });
