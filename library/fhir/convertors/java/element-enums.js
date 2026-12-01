//
// Generated from the Java model classes (model-meta.json) (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

// for each version, type (or backbone element) and element, the Java enumeration (in enums.js) of an Enumeration element
module.exports = {
  "r4": {
    "Account": {
      "status": "org.hl7.fhir.r4.model.Account.AccountStatus"
    },
    "ActivityDefinition": {
      "intent": "org.hl7.fhir.r4.model.ActivityDefinition.RequestIntent",
      "kind": "org.hl7.fhir.r4.model.ActivityDefinition.ActivityDefinitionKind",
      "priority": "org.hl7.fhir.r4.model.ActivityDefinition.RequestPriority"
    },
    "ActivityDefinition.participant": {
      "type": "org.hl7.fhir.r4.model.ActivityDefinition.ActivityParticipantType"
    },
    "Address": {
      "type": "org.hl7.fhir.r4.model.Address.AddressType",
      "use": "org.hl7.fhir.r4.model.Address.AddressUse"
    },
    "AdverseEvent": {
      "actuality": "org.hl7.fhir.r4.model.AdverseEvent.AdverseEventActuality"
    },
    "AllergyIntolerance": {
      "category": "org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceCategory",
      "criticality": "org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceCriticality",
      "type": "org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceType"
    },
    "AllergyIntolerance.reaction": {
      "severity": "org.hl7.fhir.r4.model.AllergyIntolerance.AllergyIntoleranceSeverity"
    },
    "Appointment": {
      "status": "org.hl7.fhir.r4.model.Appointment.AppointmentStatus"
    },
    "Appointment.participant": {
      "required": "org.hl7.fhir.r4.model.Appointment.ParticipantRequired",
      "status": "org.hl7.fhir.r4.model.Appointment.ParticipationStatus"
    },
    "AppointmentResponse": {
      "participantStatus": "org.hl7.fhir.r4.model.AppointmentResponse.ParticipantStatus"
    },
    "AuditEvent": {
      "action": "org.hl7.fhir.r4.model.AuditEvent.AuditEventAction",
      "outcome": "org.hl7.fhir.r4.model.AuditEvent.AuditEventOutcome"
    },
    "AuditEvent.agent.network": {
      "type": "org.hl7.fhir.r4.model.AuditEvent.AuditEventAgentNetworkType"
    },
    "BiologicallyDerivedProduct": {
      "productCategory": "org.hl7.fhir.r4.model.BiologicallyDerivedProduct.BiologicallyDerivedProductCategory",
      "status": "org.hl7.fhir.r4.model.BiologicallyDerivedProduct.BiologicallyDerivedProductStatus"
    },
    "BiologicallyDerivedProduct.storage": {
      "scale": "org.hl7.fhir.r4.model.BiologicallyDerivedProduct.BiologicallyDerivedProductStorageScale"
    },
    "Bundle": {
      "type": "org.hl7.fhir.r4.model.Bundle.BundleType"
    },
    "Bundle.entry.request": {
      "method": "org.hl7.fhir.r4.model.Bundle.HTTPVerb"
    },
    "Bundle.entry.search": {
      "mode": "org.hl7.fhir.r4.model.Bundle.SearchEntryMode"
    },
    "CapabilityStatement": {
      "fhirVersion": "org.hl7.fhir.r4.model.Enumerations.FHIRVersion",
      "kind": "org.hl7.fhir.r4.model.CapabilityStatement.CapabilityStatementKind"
    },
    "CapabilityStatement.document": {
      "mode": "org.hl7.fhir.r4.model.CapabilityStatement.DocumentMode"
    },
    "CapabilityStatement.messaging.supportedMessage": {
      "mode": "org.hl7.fhir.r4.model.CapabilityStatement.EventCapabilityMode"
    },
    "CapabilityStatement.rest": {
      "mode": "org.hl7.fhir.r4.model.CapabilityStatement.RestfulCapabilityMode"
    },
    "CapabilityStatement.rest.interaction": {
      "code": "org.hl7.fhir.r4.model.CapabilityStatement.SystemRestfulInteraction"
    },
    "CapabilityStatement.rest.resource": {
      "conditionalDelete": "org.hl7.fhir.r4.model.CapabilityStatement.ConditionalDeleteStatus",
      "conditionalRead": "org.hl7.fhir.r4.model.CapabilityStatement.ConditionalReadStatus",
      "referencePolicy": "org.hl7.fhir.r4.model.CapabilityStatement.ReferenceHandlingPolicy",
      "versioning": "org.hl7.fhir.r4.model.CapabilityStatement.ResourceVersionPolicy"
    },
    "CapabilityStatement.rest.resource.interaction": {
      "code": "org.hl7.fhir.r4.model.CapabilityStatement.TypeRestfulInteraction"
    },
    "CapabilityStatement.rest.resource.searchParam": {
      "type": "org.hl7.fhir.r4.model.Enumerations.SearchParamType"
    },
    "CarePlan": {
      "intent": "org.hl7.fhir.r4.model.CarePlan.CarePlanIntent",
      "status": "org.hl7.fhir.r4.model.CarePlan.CarePlanStatus"
    },
    "CarePlan.activity.detail": {
      "kind": "org.hl7.fhir.r4.model.CarePlan.CarePlanActivityKind",
      "status": "org.hl7.fhir.r4.model.CarePlan.CarePlanActivityStatus"
    },
    "CareTeam": {
      "status": "org.hl7.fhir.r4.model.CareTeam.CareTeamStatus"
    },
    "CatalogEntry": {
      "status": "org.hl7.fhir.r4.model.Enumerations.PublicationStatus"
    },
    "CatalogEntry.relatedEntry": {
      "relationtype": "org.hl7.fhir.r4.model.CatalogEntry.CatalogEntryRelationType"
    },
    "ChargeItem": {
      "status": "org.hl7.fhir.r4.model.ChargeItem.ChargeItemStatus"
    },
    "ChargeItemDefinition.propertyGroup.priceComponent": {
      "type": "org.hl7.fhir.r4.model.ChargeItemDefinition.ChargeItemDefinitionPriceComponentType"
    },
    "Claim": {
      "status": "org.hl7.fhir.r4.model.Claim.ClaimStatus",
      "use": "org.hl7.fhir.r4.model.Claim.Use"
    },
    "ClaimResponse": {
      "outcome": "org.hl7.fhir.r4.model.ClaimResponse.RemittanceOutcome",
      "status": "org.hl7.fhir.r4.model.ClaimResponse.ClaimResponseStatus",
      "use": "org.hl7.fhir.r4.model.ClaimResponse.Use"
    },
    "ClaimResponse.processNote": {
      "type": "org.hl7.fhir.r4.model.Enumerations.NoteType"
    },
    "ClinicalImpression": {
      "status": "org.hl7.fhir.r4.model.ClinicalImpression.ClinicalImpressionStatus"
    },
    "CodeSystem": {
      "content": "org.hl7.fhir.r4.model.CodeSystem.CodeSystemContentMode",
      "hierarchyMeaning": "org.hl7.fhir.r4.model.CodeSystem.CodeSystemHierarchyMeaning"
    },
    "CodeSystem.filter": {
      "operator": "org.hl7.fhir.r4.model.CodeSystem.FilterOperator"
    },
    "CodeSystem.property": {
      "type": "org.hl7.fhir.r4.model.CodeSystem.PropertyType"
    },
    "Communication": {
      "priority": "org.hl7.fhir.r4.model.Communication.CommunicationPriority",
      "status": "org.hl7.fhir.r4.model.Communication.CommunicationStatus"
    },
    "CommunicationRequest": {
      "priority": "org.hl7.fhir.r4.model.CommunicationRequest.CommunicationPriority",
      "status": "org.hl7.fhir.r4.model.CommunicationRequest.CommunicationRequestStatus"
    },
    "CompartmentDefinition": {
      "code": "org.hl7.fhir.r4.model.CompartmentDefinition.CompartmentType"
    },
    "Composition": {
      "confidentiality": "org.hl7.fhir.r4.model.Composition.DocumentConfidentiality",
      "status": "org.hl7.fhir.r4.model.Composition.CompositionStatus"
    },
    "Composition.attester": {
      "mode": "org.hl7.fhir.r4.model.Composition.CompositionAttestationMode"
    },
    "Composition.relatesTo": {
      "code": "org.hl7.fhir.r4.model.Composition.DocumentRelationshipType"
    },
    "Composition.section": {
      "mode": "org.hl7.fhir.r4.model.Composition.SectionMode"
    },
    "ConceptMap.group.element.target": {
      "equivalence": "org.hl7.fhir.r4.model.Enumerations.ConceptMapEquivalence"
    },
    "ConceptMap.group.unmapped": {
      "mode": "org.hl7.fhir.r4.model.ConceptMap.ConceptMapGroupUnmappedMode"
    },
    "Consent": {
      "status": "org.hl7.fhir.r4.model.Consent.ConsentState"
    },
    "Consent.provision": {
      "type": "org.hl7.fhir.r4.model.Consent.ConsentProvisionType"
    },
    "Consent.provision.data": {
      "meaning": "org.hl7.fhir.r4.model.Consent.ConsentDataMeaning"
    },
    "ContactPoint": {
      "system": "org.hl7.fhir.r4.model.ContactPoint.ContactPointSystem",
      "use": "org.hl7.fhir.r4.model.ContactPoint.ContactPointUse"
    },
    "Contract": {
      "status": "org.hl7.fhir.r4.model.Contract.ContractStatus"
    },
    "Contract.contentDefinition": {
      "publicationStatus": "org.hl7.fhir.r4.model.Contract.ContractPublicationStatus"
    },
    "Contributor": {
      "type": "org.hl7.fhir.r4.model.Contributor.ContributorType"
    },
    "Coverage": {
      "status": "org.hl7.fhir.r4.model.Coverage.CoverageStatus"
    },
    "CoverageEligibilityRequest": {
      "purpose": "org.hl7.fhir.r4.model.CoverageEligibilityRequest.EligibilityRequestPurpose",
      "status": "org.hl7.fhir.r4.model.CoverageEligibilityRequest.EligibilityRequestStatus"
    },
    "CoverageEligibilityResponse": {
      "outcome": "org.hl7.fhir.r4.model.Enumerations.RemittanceOutcome",
      "purpose": "org.hl7.fhir.r4.model.CoverageEligibilityResponse.EligibilityResponsePurpose",
      "status": "org.hl7.fhir.r4.model.CoverageEligibilityResponse.EligibilityResponseStatus"
    },
    "DataRequirement.sort": {
      "direction": "org.hl7.fhir.r4.model.DataRequirement.SortDirection"
    },
    "DetectedIssue": {
      "severity": "org.hl7.fhir.r4.model.DetectedIssue.DetectedIssueSeverity",
      "status": "org.hl7.fhir.r4.model.DetectedIssue.DetectedIssueStatus"
    },
    "Device": {
      "status": "org.hl7.fhir.r4.model.Device.FHIRDeviceStatus"
    },
    "Device.deviceName": {
      "type": "org.hl7.fhir.r4.model.Device.DeviceNameType"
    },
    "Device.udiCarrier": {
      "entryType": "org.hl7.fhir.r4.model.Device.UDIEntryType"
    },
    "DeviceDefinition.deviceName": {
      "type": "org.hl7.fhir.r4.model.DeviceDefinition.DeviceNameType"
    },
    "DeviceMetric": {
      "category": "org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricCategory",
      "color": "org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricColor",
      "operationalStatus": "org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricOperationalStatus"
    },
    "DeviceMetric.calibration": {
      "state": "org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricCalibrationState",
      "type": "org.hl7.fhir.r4.model.DeviceMetric.DeviceMetricCalibrationType"
    },
    "DeviceRequest": {
      "intent": "org.hl7.fhir.r4.model.DeviceRequest.RequestIntent",
      "priority": "org.hl7.fhir.r4.model.DeviceRequest.RequestPriority",
      "status": "org.hl7.fhir.r4.model.DeviceRequest.DeviceRequestStatus"
    },
    "DeviceUseStatement": {
      "status": "org.hl7.fhir.r4.model.DeviceUseStatement.DeviceUseStatementStatus"
    },
    "DiagnosticReport": {
      "status": "org.hl7.fhir.r4.model.DiagnosticReport.DiagnosticReportStatus"
    },
    "DocumentManifest": {
      "status": "org.hl7.fhir.r4.model.Enumerations.DocumentReferenceStatus"
    },
    "DocumentReference": {
      "docStatus": "org.hl7.fhir.r4.model.DocumentReference.ReferredDocumentStatus",
      "status": "org.hl7.fhir.r4.model.Enumerations.DocumentReferenceStatus"
    },
    "DocumentReference.relatesTo": {
      "code": "org.hl7.fhir.r4.model.DocumentReference.DocumentRelationshipType"
    },
    "EffectEvidenceSynthesis.resultsByExposure": {
      "exposureState": "org.hl7.fhir.r4.model.EffectEvidenceSynthesis.ExposureState"
    },
    "ElementDefinition": {
      "representation": "org.hl7.fhir.r4.model.ElementDefinition.PropertyRepresentation"
    },
    "ElementDefinition.binding": {
      "strength": "org.hl7.fhir.r4.model.Enumerations.BindingStrength"
    },
    "ElementDefinition.constraint": {
      "severity": "org.hl7.fhir.r4.model.ElementDefinition.ConstraintSeverity"
    },
    "ElementDefinition.slicing": {
      "rules": "org.hl7.fhir.r4.model.ElementDefinition.SlicingRules"
    },
    "ElementDefinition.slicing.discriminator": {
      "type": "org.hl7.fhir.r4.model.ElementDefinition.DiscriminatorType"
    },
    "ElementDefinition.type": {
      "aggregation": "org.hl7.fhir.r4.model.ElementDefinition.AggregationMode",
      "versioning": "org.hl7.fhir.r4.model.ElementDefinition.ReferenceVersionRules"
    },
    "Encounter": {
      "status": "org.hl7.fhir.r4.model.Encounter.EncounterStatus"
    },
    "Encounter.location": {
      "status": "org.hl7.fhir.r4.model.Encounter.EncounterLocationStatus"
    },
    "Encounter.statusHistory": {
      "status": "org.hl7.fhir.r4.model.Encounter.EncounterStatus"
    },
    "Endpoint": {
      "status": "org.hl7.fhir.r4.model.Endpoint.EndpointStatus"
    },
    "EnrollmentRequest": {
      "status": "org.hl7.fhir.r4.model.EnrollmentRequest.EnrollmentRequestStatus"
    },
    "EnrollmentResponse": {
      "outcome": "org.hl7.fhir.r4.model.Enumerations.RemittanceOutcome",
      "status": "org.hl7.fhir.r4.model.EnrollmentResponse.EnrollmentResponseStatus"
    },
    "EpisodeOfCare": {
      "status": "org.hl7.fhir.r4.model.EpisodeOfCare.EpisodeOfCareStatus"
    },
    "EpisodeOfCare.statusHistory": {
      "status": "org.hl7.fhir.r4.model.EpisodeOfCare.EpisodeOfCareStatus"
    },
    "EvidenceVariable": {
      "type": "org.hl7.fhir.r4.model.EvidenceVariable.EvidenceVariableType"
    },
    "EvidenceVariable.characteristic": {
      "groupMeasure": "org.hl7.fhir.r4.model.EvidenceVariable.GroupMeasure"
    },
    "ExampleScenario.actor": {
      "type": "org.hl7.fhir.r4.model.ExampleScenario.ExampleScenarioActorType"
    },
    "ExampleScenario.instance": {
      "resourceType": "org.hl7.fhir.r4.model.ExampleScenario.FHIRResourceType"
    },
    "ExplanationOfBenefit": {
      "outcome": "org.hl7.fhir.r4.model.ExplanationOfBenefit.RemittanceOutcome",
      "status": "org.hl7.fhir.r4.model.ExplanationOfBenefit.ExplanationOfBenefitStatus",
      "use": "org.hl7.fhir.r4.model.ExplanationOfBenefit.Use"
    },
    "ExplanationOfBenefit.processNote": {
      "type": "org.hl7.fhir.r4.model.Enumerations.NoteType"
    },
    "FamilyMemberHistory": {
      "status": "org.hl7.fhir.r4.model.FamilyMemberHistory.FamilyHistoryStatus"
    },
    "Flag": {
      "status": "org.hl7.fhir.r4.model.Flag.FlagStatus"
    },
    "Goal": {
      "lifecycleStatus": "org.hl7.fhir.r4.model.Goal.GoalLifecycleStatus"
    },
    "GraphDefinition.link.target.compartment": {
      "code": "org.hl7.fhir.r4.model.GraphDefinition.CompartmentCode",
      "rule": "org.hl7.fhir.r4.model.GraphDefinition.GraphCompartmentRule",
      "use": "org.hl7.fhir.r4.model.GraphDefinition.GraphCompartmentUse"
    },
    "Group": {
      "type": "org.hl7.fhir.r4.model.Group.GroupType"
    },
    "GuidanceResponse": {
      "status": "org.hl7.fhir.r4.model.GuidanceResponse.GuidanceResponseStatus"
    },
    "HealthcareService.availableTime": {
      "daysOfWeek": "org.hl7.fhir.r4.model.HealthcareService.DaysOfWeek"
    },
    "HumanName": {
      "use": "org.hl7.fhir.r4.model.HumanName.NameUse"
    },
    "Identifier": {
      "use": "org.hl7.fhir.r4.model.Identifier.IdentifierUse"
    },
    "ImagingStudy": {
      "status": "org.hl7.fhir.r4.model.ImagingStudy.ImagingStudyStatus"
    },
    "Immunization": {
      "status": "org.hl7.fhir.r4.model.Immunization.ImmunizationStatus"
    },
    "ImmunizationEvaluation": {
      "status": "org.hl7.fhir.r4.model.ImmunizationEvaluation.ImmunizationEvaluationStatus"
    },
    "ImplementationGuide": {
      "fhirVersion": "org.hl7.fhir.r4.model.Enumerations.FHIRVersion",
      "license": "org.hl7.fhir.r4.model.ImplementationGuide.SPDXLicense"
    },
    "ImplementationGuide.definition.page": {
      "generation": "org.hl7.fhir.r4.model.ImplementationGuide.GuidePageGeneration"
    },
    "ImplementationGuide.definition.resource": {
      "fhirVersion": "org.hl7.fhir.r4.model.Enumerations.FHIRVersion"
    },
    "InsurancePlan": {
      "status": "org.hl7.fhir.r4.model.Enumerations.PublicationStatus"
    },
    "Invoice": {
      "status": "org.hl7.fhir.r4.model.Invoice.InvoiceStatus"
    },
    "Invoice.lineItem.priceComponent": {
      "type": "org.hl7.fhir.r4.model.Invoice.InvoicePriceComponentType"
    },
    "Linkage.item": {
      "type": "org.hl7.fhir.r4.model.Linkage.LinkageType"
    },
    "List": {
      "mode": "org.hl7.fhir.r4.model.ListResource.ListMode",
      "status": "org.hl7.fhir.r4.model.ListResource.ListStatus"
    },
    "Location": {
      "mode": "org.hl7.fhir.r4.model.Location.LocationMode",
      "status": "org.hl7.fhir.r4.model.Location.LocationStatus"
    },
    "Location.hoursOfOperation": {
      "daysOfWeek": "org.hl7.fhir.r4.model.Location.DaysOfWeek"
    },
    "MeasureReport": {
      "status": "org.hl7.fhir.r4.model.MeasureReport.MeasureReportStatus",
      "type": "org.hl7.fhir.r4.model.MeasureReport.MeasureReportType"
    },
    "Media": {
      "status": "org.hl7.fhir.r4.model.Media.MediaStatus"
    },
    "Medication": {
      "status": "org.hl7.fhir.r4.model.Medication.MedicationStatus"
    },
    "MedicationAdministration": {
      "status": "org.hl7.fhir.r4.model.MedicationAdministration.MedicationAdministrationStatus"
    },
    "MedicationDispense": {
      "status": "org.hl7.fhir.r4.model.MedicationDispense.MedicationDispenseStatus"
    },
    "MedicationKnowledge": {
      "status": "org.hl7.fhir.r4.model.MedicationKnowledge.MedicationKnowledgeStatus"
    },
    "MedicationRequest": {
      "intent": "org.hl7.fhir.r4.model.MedicationRequest.MedicationRequestIntent",
      "priority": "org.hl7.fhir.r4.model.MedicationRequest.MedicationRequestPriority",
      "status": "org.hl7.fhir.r4.model.MedicationRequest.MedicationRequestStatus"
    },
    "MedicationStatement": {
      "status": "org.hl7.fhir.r4.model.MedicationStatement.MedicationStatementStatus"
    },
    "MessageDefinition": {
      "category": "org.hl7.fhir.r4.model.MessageDefinition.MessageSignificanceCategory",
      "responseRequired": "org.hl7.fhir.r4.model.MessageDefinition.MessageheaderResponseRequest"
    },
    "MessageHeader.response": {
      "code": "org.hl7.fhir.r4.model.MessageHeader.ResponseType"
    },
    "MetadataResource": {
      "status": "org.hl7.fhir.r4.model.Enumerations.PublicationStatus"
    },
    "MolecularSequence": {
      "type": "org.hl7.fhir.r4.model.MolecularSequence.SequenceType"
    },
    "MolecularSequence.quality": {
      "type": "org.hl7.fhir.r4.model.MolecularSequence.QualityType"
    },
    "MolecularSequence.referenceSeq": {
      "orientation": "org.hl7.fhir.r4.model.MolecularSequence.OrientationType",
      "strand": "org.hl7.fhir.r4.model.MolecularSequence.StrandType"
    },
    "MolecularSequence.repository": {
      "type": "org.hl7.fhir.r4.model.MolecularSequence.RepositoryType"
    },
    "NamingSystem": {
      "kind": "org.hl7.fhir.r4.model.NamingSystem.NamingSystemType"
    },
    "NamingSystem.uniqueId": {
      "type": "org.hl7.fhir.r4.model.NamingSystem.NamingSystemIdentifierType"
    },
    "Narrative": {
      "status": "org.hl7.fhir.r4.model.Narrative.NarrativeStatus"
    },
    "NutritionOrder": {
      "intent": "org.hl7.fhir.r4.model.NutritionOrder.NutritiionOrderIntent",
      "status": "org.hl7.fhir.r4.model.NutritionOrder.NutritionOrderStatus"
    },
    "Observation": {
      "status": "org.hl7.fhir.r4.model.Observation.ObservationStatus"
    },
    "ObservationDefinition": {
      "permittedDataType": "org.hl7.fhir.r4.model.ObservationDefinition.ObservationDataType"
    },
    "ObservationDefinition.qualifiedInterval": {
      "category": "org.hl7.fhir.r4.model.ObservationDefinition.ObservationRangeCategory",
      "gender": "org.hl7.fhir.r4.model.Enumerations.AdministrativeGender"
    },
    "OperationDefinition": {
      "kind": "org.hl7.fhir.r4.model.OperationDefinition.OperationKind"
    },
    "OperationDefinition.parameter": {
      "searchType": "org.hl7.fhir.r4.model.Enumerations.SearchParamType",
      "use": "org.hl7.fhir.r4.model.OperationDefinition.OperationParameterUse"
    },
    "OperationDefinition.parameter.binding": {
      "strength": "org.hl7.fhir.r4.model.Enumerations.BindingStrength"
    },
    "OperationOutcome.issue": {
      "code": "org.hl7.fhir.r4.model.OperationOutcome.IssueType",
      "severity": "org.hl7.fhir.r4.model.OperationOutcome.IssueSeverity"
    },
    "ParameterDefinition": {
      "use": "org.hl7.fhir.r4.model.ParameterDefinition.ParameterUse"
    },
    "Patient": {
      "gender": "org.hl7.fhir.r4.model.Enumerations.AdministrativeGender"
    },
    "Patient.contact": {
      "gender": "org.hl7.fhir.r4.model.Enumerations.AdministrativeGender"
    },
    "Patient.link": {
      "type": "org.hl7.fhir.r4.model.Patient.LinkType"
    },
    "PaymentNotice": {
      "status": "org.hl7.fhir.r4.model.PaymentNotice.PaymentNoticeStatus"
    },
    "PaymentReconciliation": {
      "outcome": "org.hl7.fhir.r4.model.Enumerations.RemittanceOutcome",
      "status": "org.hl7.fhir.r4.model.PaymentReconciliation.PaymentReconciliationStatus"
    },
    "PaymentReconciliation.processNote": {
      "type": "org.hl7.fhir.r4.model.Enumerations.NoteType"
    },
    "Person": {
      "gender": "org.hl7.fhir.r4.model.Enumerations.AdministrativeGender"
    },
    "Person.link": {
      "assurance": "org.hl7.fhir.r4.model.Person.IdentityAssuranceLevel"
    },
    "PlanDefinition.action": {
      "cardinalityBehavior": "org.hl7.fhir.r4.model.PlanDefinition.ActionCardinalityBehavior",
      "groupingBehavior": "org.hl7.fhir.r4.model.PlanDefinition.ActionGroupingBehavior",
      "precheckBehavior": "org.hl7.fhir.r4.model.PlanDefinition.ActionPrecheckBehavior",
      "priority": "org.hl7.fhir.r4.model.PlanDefinition.RequestPriority",
      "requiredBehavior": "org.hl7.fhir.r4.model.PlanDefinition.ActionRequiredBehavior",
      "selectionBehavior": "org.hl7.fhir.r4.model.PlanDefinition.ActionSelectionBehavior"
    },
    "PlanDefinition.action.condition": {
      "kind": "org.hl7.fhir.r4.model.PlanDefinition.ActionConditionKind"
    },
    "PlanDefinition.action.participant": {
      "type": "org.hl7.fhir.r4.model.PlanDefinition.ActionParticipantType"
    },
    "PlanDefinition.action.relatedAction": {
      "relationship": "org.hl7.fhir.r4.model.PlanDefinition.ActionRelationshipType"
    },
    "Practitioner": {
      "gender": "org.hl7.fhir.r4.model.Enumerations.AdministrativeGender"
    },
    "PractitionerRole.availableTime": {
      "daysOfWeek": "org.hl7.fhir.r4.model.PractitionerRole.DaysOfWeek"
    },
    "Procedure": {
      "status": "org.hl7.fhir.r4.model.Procedure.ProcedureStatus"
    },
    "Provenance.entity": {
      "role": "org.hl7.fhir.r4.model.Provenance.ProvenanceEntityRole"
    },
    "Quantity": {
      "comparator": "org.hl7.fhir.r4.model.Quantity.QuantityComparator"
    },
    "Questionnaire.item": {
      "enableBehavior": "org.hl7.fhir.r4.model.Questionnaire.EnableWhenBehavior",
      "type": "org.hl7.fhir.r4.model.Questionnaire.QuestionnaireItemType"
    },
    "Questionnaire.item.enableWhen": {
      "operator": "org.hl7.fhir.r4.model.Questionnaire.QuestionnaireItemOperator"
    },
    "QuestionnaireResponse": {
      "status": "org.hl7.fhir.r4.model.QuestionnaireResponse.QuestionnaireResponseStatus"
    },
    "RelatedArtifact": {
      "type": "org.hl7.fhir.r4.model.RelatedArtifact.RelatedArtifactType"
    },
    "RelatedPerson": {
      "gender": "org.hl7.fhir.r4.model.Enumerations.AdministrativeGender"
    },
    "RequestGroup": {
      "intent": "org.hl7.fhir.r4.model.RequestGroup.RequestIntent",
      "priority": "org.hl7.fhir.r4.model.RequestGroup.RequestPriority",
      "status": "org.hl7.fhir.r4.model.RequestGroup.RequestStatus"
    },
    "RequestGroup.action": {
      "cardinalityBehavior": "org.hl7.fhir.r4.model.RequestGroup.ActionCardinalityBehavior",
      "groupingBehavior": "org.hl7.fhir.r4.model.RequestGroup.ActionGroupingBehavior",
      "precheckBehavior": "org.hl7.fhir.r4.model.RequestGroup.ActionPrecheckBehavior",
      "priority": "org.hl7.fhir.r4.model.RequestGroup.RequestPriority",
      "requiredBehavior": "org.hl7.fhir.r4.model.RequestGroup.ActionRequiredBehavior",
      "selectionBehavior": "org.hl7.fhir.r4.model.RequestGroup.ActionSelectionBehavior"
    },
    "RequestGroup.action.condition": {
      "kind": "org.hl7.fhir.r4.model.RequestGroup.ActionConditionKind"
    },
    "RequestGroup.action.relatedAction": {
      "relationship": "org.hl7.fhir.r4.model.RequestGroup.ActionRelationshipType"
    },
    "ResearchElementDefinition": {
      "type": "org.hl7.fhir.r4.model.ResearchElementDefinition.ResearchElementType",
      "variableType": "org.hl7.fhir.r4.model.ResearchElementDefinition.VariableType"
    },
    "ResearchElementDefinition.characteristic": {
      "participantEffectiveGroupMeasure": "org.hl7.fhir.r4.model.ResearchElementDefinition.GroupMeasure",
      "studyEffectiveGroupMeasure": "org.hl7.fhir.r4.model.ResearchElementDefinition.GroupMeasure"
    },
    "ResearchStudy": {
      "status": "org.hl7.fhir.r4.model.ResearchStudy.ResearchStudyStatus"
    },
    "ResearchSubject": {
      "status": "org.hl7.fhir.r4.model.ResearchSubject.ResearchSubjectStatus"
    },
    "RiskAssessment": {
      "status": "org.hl7.fhir.r4.model.RiskAssessment.RiskAssessmentStatus"
    },
    "SearchParameter": {
      "comparator": "org.hl7.fhir.r4.model.SearchParameter.SearchComparator",
      "modifier": "org.hl7.fhir.r4.model.SearchParameter.SearchModifierCode",
      "type": "org.hl7.fhir.r4.model.Enumerations.SearchParamType",
      "xpathUsage": "org.hl7.fhir.r4.model.SearchParameter.XPathUsageType"
    },
    "ServiceRequest": {
      "intent": "org.hl7.fhir.r4.model.ServiceRequest.ServiceRequestIntent",
      "priority": "org.hl7.fhir.r4.model.ServiceRequest.ServiceRequestPriority",
      "status": "org.hl7.fhir.r4.model.ServiceRequest.ServiceRequestStatus"
    },
    "Slot": {
      "status": "org.hl7.fhir.r4.model.Slot.SlotStatus"
    },
    "Specimen": {
      "status": "org.hl7.fhir.r4.model.Specimen.SpecimenStatus"
    },
    "SpecimenDefinition.typeTested": {
      "preference": "org.hl7.fhir.r4.model.SpecimenDefinition.SpecimenContainedPreference"
    },
    "StructureDefinition": {
      "derivation": "org.hl7.fhir.r4.model.StructureDefinition.TypeDerivationRule",
      "fhirVersion": "org.hl7.fhir.r4.model.Enumerations.FHIRVersion",
      "kind": "org.hl7.fhir.r4.model.StructureDefinition.StructureDefinitionKind"
    },
    "StructureDefinition.context": {
      "type": "org.hl7.fhir.r4.model.StructureDefinition.ExtensionContextType"
    },
    "StructureMap.group": {
      "typeMode": "org.hl7.fhir.r4.model.StructureMap.StructureMapGroupTypeMode"
    },
    "StructureMap.group.input": {
      "mode": "org.hl7.fhir.r4.model.StructureMap.StructureMapInputMode"
    },
    "StructureMap.group.rule.source": {
      "listMode": "org.hl7.fhir.r4.model.StructureMap.StructureMapSourceListMode"
    },
    "StructureMap.group.rule.target": {
      "contextType": "org.hl7.fhir.r4.model.StructureMap.StructureMapContextType",
      "listMode": "org.hl7.fhir.r4.model.StructureMap.StructureMapTargetListMode",
      "transform": "org.hl7.fhir.r4.model.StructureMap.StructureMapTransform"
    },
    "StructureMap.structure": {
      "mode": "org.hl7.fhir.r4.model.StructureMap.StructureMapModelMode"
    },
    "Subscription": {
      "status": "org.hl7.fhir.r4.model.Subscription.SubscriptionStatus"
    },
    "Subscription.channel": {
      "type": "org.hl7.fhir.r4.model.Subscription.SubscriptionChannelType"
    },
    "Substance": {
      "status": "org.hl7.fhir.r4.model.Substance.FHIRSubstanceStatus"
    },
    "SupplyDelivery": {
      "status": "org.hl7.fhir.r4.model.SupplyDelivery.SupplyDeliveryStatus"
    },
    "SupplyRequest": {
      "priority": "org.hl7.fhir.r4.model.SupplyRequest.RequestPriority",
      "status": "org.hl7.fhir.r4.model.SupplyRequest.SupplyRequestStatus"
    },
    "Task": {
      "intent": "org.hl7.fhir.r4.model.Task.TaskIntent",
      "priority": "org.hl7.fhir.r4.model.Task.TaskPriority",
      "status": "org.hl7.fhir.r4.model.Task.TaskStatus"
    },
    "TerminologyCapabilities": {
      "codeSearch": "org.hl7.fhir.r4.model.TerminologyCapabilities.CodeSearchSupport",
      "kind": "org.hl7.fhir.r4.model.TerminologyCapabilities.CapabilityStatementKind"
    },
    "TestReport": {
      "result": "org.hl7.fhir.r4.model.TestReport.TestReportResult",
      "status": "org.hl7.fhir.r4.model.TestReport.TestReportStatus"
    },
    "TestReport.participant": {
      "type": "org.hl7.fhir.r4.model.TestReport.TestReportParticipantType"
    },
    "TestReport.setup.action.assert": {
      "result": "org.hl7.fhir.r4.model.TestReport.TestReportActionResult"
    },
    "TestReport.setup.action.operation": {
      "result": "org.hl7.fhir.r4.model.TestReport.TestReportActionResult"
    },
    "TestScript.setup.action.assert": {
      "direction": "org.hl7.fhir.r4.model.TestScript.AssertionDirectionType",
      "operator": "org.hl7.fhir.r4.model.TestScript.AssertionOperatorType",
      "requestMethod": "org.hl7.fhir.r4.model.TestScript.TestScriptRequestMethodCode",
      "response": "org.hl7.fhir.r4.model.TestScript.AssertionResponseTypes"
    },
    "TestScript.setup.action.operation": {
      "method": "org.hl7.fhir.r4.model.TestScript.TestScriptRequestMethodCode"
    },
    "Timing.repeat": {
      "dayOfWeek": "org.hl7.fhir.r4.model.Timing.DayOfWeek",
      "durationUnit": "org.hl7.fhir.r4.model.Timing.UnitsOfTime",
      "periodUnit": "org.hl7.fhir.r4.model.Timing.UnitsOfTime",
      "when": "org.hl7.fhir.r4.model.Timing.EventTiming"
    },
    "TriggerDefinition": {
      "type": "org.hl7.fhir.r4.model.TriggerDefinition.TriggerType"
    },
    "ValueSet.compose.include.filter": {
      "op": "org.hl7.fhir.r4.model.ValueSet.FilterOperator"
    },
    "VerificationResult": {
      "status": "org.hl7.fhir.r4.model.VerificationResult.Status"
    },
    "VisionPrescription": {
      "status": "org.hl7.fhir.r4.model.VisionPrescription.VisionStatus"
    },
    "VisionPrescription.lensSpecification": {
      "eye": "org.hl7.fhir.r4.model.VisionPrescription.VisionEyes"
    },
    "VisionPrescription.lensSpecification.prism": {
      "base": "org.hl7.fhir.r4.model.VisionPrescription.VisionBase"
    }
  },
  "r6": {
    "Account": {
      "status": "org.hl7.fhir.model.core.Account.AccountStatus"
    },
    "ActivityDefinition": {
      "intent": "org.hl7.fhir.model.core.Enumerations.RequestIntent",
      "kind": "org.hl7.fhir.model.core.ActivityDefinition.RequestResourceTypes",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ActivityDefinition.participant": {
      "type": "org.hl7.fhir.model.core.Enumerations.ActionParticipantType"
    },
    "ActorDefinition": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus",
      "type": "org.hl7.fhir.model.core.Enumerations.ActorDefinitionActorType"
    },
    "Address": {
      "type": "org.hl7.fhir.model.core.Address.AddressType",
      "use": "org.hl7.fhir.model.core.Address.AddressUse"
    },
    "AdministrableProductDefinition": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "AdverseEvent": {
      "actuality": "org.hl7.fhir.model.core.AdverseEvent.AdverseEventActuality",
      "status": "org.hl7.fhir.model.core.AdverseEvent.AdverseEventStatus"
    },
    "AllergyIntolerance": {
      "criticality": "org.hl7.fhir.model.core.AllergyIntolerance.AllergyIntoleranceCriticality"
    },
    "AllergyIntolerance.reaction": {
      "severity": "org.hl7.fhir.model.core.AllergyIntolerance.AllergyIntoleranceSeverity"
    },
    "Appointment": {
      "status": "org.hl7.fhir.model.core.Appointment.AppointmentStatus"
    },
    "Appointment.participant": {
      "status": "org.hl7.fhir.model.core.Appointment.ParticipationStatus"
    },
    "Appointment.recurrenceTemplate.monthlyTemplate": {
      "dayOfWeek": "org.hl7.fhir.model.core.Enumerations.DaysOfWeek",
      "nthWeekOfMonth": "org.hl7.fhir.model.core.Appointment.WeekOfMonth"
    },
    "Appointment.recurrenceTemplate.weeklyTemplate": {
      "daysOfWeekList": "org.hl7.fhir.model.core.Enumerations.DaysOfWeek"
    },
    "AppointmentResponse": {
      "participantStatus": "org.hl7.fhir.model.core.AppointmentResponse.AppointmentResponseStatus"
    },
    "ArtifactAssessment": {
      "disposition": "org.hl7.fhir.model.core.ArtifactAssessment.ArtifactAssessmentDisposition",
      "workflowStatus": "org.hl7.fhir.model.core.ArtifactAssessment.ArtifactAssessmentWorkflowStatus"
    },
    "AuditEvent": {
      "action": "org.hl7.fhir.model.core.AuditEvent.AuditEventAction",
      "severity": "org.hl7.fhir.model.core.AuditEvent.AuditEventSeverity"
    },
    "Availability.availableTime": {
      "daysOfWeekList": "org.hl7.fhir.model.core.Enumerations.DaysOfWeek"
    },
    "Bundle": {
      "type": "org.hl7.fhir.model.core.Bundle.BundleType"
    },
    "Bundle.entry.request": {
      "method": "org.hl7.fhir.model.core.Bundle.HTTPVerb"
    },
    "Bundle.entry.search": {
      "mode": "org.hl7.fhir.model.core.Bundle.SearchEntryMode"
    },
    "Bundle.link": {
      "relation": "org.hl7.fhir.model.core.Bundle.LinkRelationTypes"
    },
    "CDSHooksResponse.cards": {
      "indicator": "org.hl7.fhir.model.tools.CDSHooksResponse.CDSIndicatorCodesVS",
      "selectionBehavior": "org.hl7.fhir.model.tools.CDSHooksResponse.CDSSelectionBehaviorCodesVS"
    },
    "CDSHooksResponse.cards.links": {
      "type": "org.hl7.fhir.model.tools.CDSHooksResponse.CDSLinkTypeCodesVS"
    },
    "CDSHooksResponse.cards.suggestions.actions": {
      "type": "org.hl7.fhir.model.tools.CDSHooksResponse.CDSActionTypeCodesVS"
    },
    "CapabilityStatement": {
      "fhirVersion": "org.hl7.fhir.model.core.Enumerations.FHIRVersion",
      "kind": "org.hl7.fhir.model.core.Enumerations.CapabilityStatementKind",
      "patchFormatList": "org.hl7.fhir.model.core.CapabilityStatement.PatchMimeTypes",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "CapabilityStatement.document": {
      "mode": "org.hl7.fhir.model.core.CapabilityStatement.DocumentMode"
    },
    "CapabilityStatement.messaging.supportedMessage": {
      "mode": "org.hl7.fhir.model.core.CapabilityStatement.EventCapabilityMode"
    },
    "CapabilityStatement.rest": {
      "mode": "org.hl7.fhir.model.core.CapabilityStatement.RestfulCapabilityMode"
    },
    "CapabilityStatement.rest.interaction": {
      "code": "org.hl7.fhir.model.core.CapabilityStatement.SystemRestfulInteraction"
    },
    "CapabilityStatement.rest.resource": {
      "conditionalDelete": "org.hl7.fhir.model.core.CapabilityStatement.ConditionalDeleteStatus",
      "conditionalRead": "org.hl7.fhir.model.core.CapabilityStatement.ConditionalReadStatus",
      "referencePolicyList": "org.hl7.fhir.model.core.CapabilityStatement.ReferenceHandlingPolicy",
      "versioning": "org.hl7.fhir.model.core.CapabilityStatement.ResourceVersionPolicy"
    },
    "CapabilityStatement.rest.resource.interaction": {
      "code": "org.hl7.fhir.model.core.CapabilityStatement.TypeRestfulInteraction"
    },
    "CapabilityStatement.rest.resource.searchParam": {
      "type": "org.hl7.fhir.model.core.Enumerations.SearchParamType"
    },
    "CarePlan": {
      "intent": "org.hl7.fhir.model.core.CarePlan.CarePlanIntent",
      "status": "org.hl7.fhir.model.core.Enumerations.RequestStatus"
    },
    "CareTeam": {
      "status": "org.hl7.fhir.model.core.CareTeam.CareTeamStatus"
    },
    "Claim": {
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes",
      "use": "org.hl7.fhir.model.core.Enumerations.Use"
    },
    "ClaimResponse": {
      "outcome": "org.hl7.fhir.model.core.Enumerations.ClaimProcessingCodes",
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes",
      "use": "org.hl7.fhir.model.core.Enumerations.Use"
    },
    "ClinicalUseDefinition": {
      "type": "org.hl7.fhir.model.core.ClinicalUseDefinition.ClinicalUseDefinitionType"
    },
    "CodeSystem": {
      "content": "org.hl7.fhir.model.core.Enumerations.CodeSystemContentMode",
      "hierarchyMeaning": "org.hl7.fhir.model.core.CodeSystem.CodeSystemHierarchyMeaning",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "CodeSystem.filter": {
      "operatorList": "org.hl7.fhir.model.core.Enumerations.FilterOperator"
    },
    "CodeSystem.property": {
      "type": "org.hl7.fhir.model.core.CodeSystem.PropertyType"
    },
    "Communication": {
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.EventStatus"
    },
    "CommunicationRequest": {
      "intent": "org.hl7.fhir.model.core.Enumerations.RequestIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.RequestStatus"
    },
    "CompartmentDefinition": {
      "code": "org.hl7.fhir.model.core.CompartmentDefinition.CompartmentType",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "CompartmentDefinition.resource": {
      "code": "org.hl7.fhir.model.core.CompartmentDefinition.ExtendedResourceTypes"
    },
    "Composition": {
      "status": "org.hl7.fhir.model.core.Enumerations.CompositionStatus"
    },
    "ConceptMap": {
      "allowedRelationshipList": "org.hl7.fhir.model.core.Enumerations.ConceptMapRelationship",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ConceptMap.additionalAttribute": {
      "type": "org.hl7.fhir.model.core.ConceptMap.ConceptMapAttributeType"
    },
    "ConceptMap.group.element.target": {
      "relationship": "org.hl7.fhir.model.core.Enumerations.ConceptMapRelationship"
    },
    "ConceptMap.group.unmapped": {
      "mode": "org.hl7.fhir.model.core.ConceptMap.ConceptMapGroupUnmappedMode",
      "relationship": "org.hl7.fhir.model.core.Enumerations.ConceptMapRelationship"
    },
    "ConceptMap.property": {
      "type": "org.hl7.fhir.model.core.ConceptMap.ConceptMapPropertyType"
    },
    "Consent": {
      "decision": "org.hl7.fhir.model.core.Consent.ConsentProvisionType",
      "status": "org.hl7.fhir.model.core.Consent.ConsentState"
    },
    "Consent.provision.data": {
      "meaning": "org.hl7.fhir.model.core.Consent.ConsentDataMeaning"
    },
    "ContactPoint": {
      "system": "org.hl7.fhir.model.core.ContactPoint.ContactPointSystem",
      "use": "org.hl7.fhir.model.core.ContactPoint.ContactPointUse"
    },
    "Coverage": {
      "kind": "org.hl7.fhir.model.core.Coverage.Kind",
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes"
    },
    "CoverageEligibilityRequest": {
      "purposeList": "org.hl7.fhir.model.core.CoverageEligibilityRequest.EligibilityRequestPurpose",
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes"
    },
    "CoverageEligibilityResponse": {
      "outcome": "org.hl7.fhir.model.core.CoverageEligibilityResponse.EligibilityOutcome",
      "purposeList": "org.hl7.fhir.model.core.CoverageEligibilityResponse.EligibilityResponsePurpose",
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes"
    },
    "DataRequirement": {
      "type": "org.hl7.fhir.model.core.Enumerations.FHIRTypes"
    },
    "DataRequirement.sort": {
      "direction": "org.hl7.fhir.model.core.DataRequirement.SortDirection"
    },
    "DataRequirement.valueFilter": {
      "comparator": "org.hl7.fhir.model.core.DataRequirement.ValueFilterComparator"
    },
    "DetectedIssue": {
      "status": "org.hl7.fhir.model.core.DetectedIssue.DetectedIssueStatus"
    },
    "Device": {
      "status": "org.hl7.fhir.model.core.Device.FHIRDeviceStatus"
    },
    "Device.udiCarrier": {
      "entryType": "org.hl7.fhir.model.core.Device.UDIEntryType"
    },
    "DeviceAlert": {
      "status": "org.hl7.fhir.model.core.DeviceAlert.DeviceAlertStatusCodes"
    },
    "DeviceAssociation": {
      "status": "org.hl7.fhir.model.core.DeviceAssociation.DeviceAssociationStatusCodes"
    },
    "DeviceDefinition": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "DeviceDefinition.correctiveAction": {
      "scope": "org.hl7.fhir.model.core.DeviceDefinition.DeviceCorrectiveActionScope"
    },
    "DeviceMetric": {
      "operationalStatus": "org.hl7.fhir.model.core.DeviceMetric.DeviceMetricOperationalStatus",
      "status": "org.hl7.fhir.model.core.DeviceMetric.DeviceMetricStatus"
    },
    "DeviceRequest": {
      "intent": "org.hl7.fhir.model.core.Enumerations.RequestIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.RequestStatus"
    },
    "DiagnosticReport": {
      "status": "org.hl7.fhir.model.core.DiagnosticReport.DiagnosticReportStatus"
    },
    "DocumentReference": {
      "docStatus": "org.hl7.fhir.model.core.Enumerations.CompositionStatus",
      "status": "org.hl7.fhir.model.core.DocumentReference.DocumentReferenceStatus"
    },
    "DosageCondition": {
      "operation": "org.hl7.fhir.model.core.DosageCondition.ComparisonOperationVS"
    },
    "DosageSafety.doseLimit": {
      "scope": "org.hl7.fhir.model.core.DosageSafety.DoseLimitScopeVS"
    },
    "ElementDefinition": {
      "representationList": "org.hl7.fhir.model.core.ElementDefinition.PropertyRepresentation"
    },
    "ElementDefinition.binding": {
      "strength": "org.hl7.fhir.model.core.Enumerations.BindingStrength"
    },
    "ElementDefinition.binding.additional": {
      "purpose": "org.hl7.fhir.model.core.ElementDefinition.AdditionalBindingPurposeVS"
    },
    "ElementDefinition.constraint": {
      "severity": "org.hl7.fhir.model.core.ElementDefinition.ConstraintSeverity"
    },
    "ElementDefinition.slicing": {
      "rules": "org.hl7.fhir.model.core.ElementDefinition.SlicingRules"
    },
    "ElementDefinition.slicing.discriminator": {
      "type": "org.hl7.fhir.model.core.ElementDefinition.DiscriminatorType"
    },
    "ElementDefinition.type": {
      "aggregationList": "org.hl7.fhir.model.core.ElementDefinition.AggregationMode",
      "versioning": "org.hl7.fhir.model.core.ElementDefinition.ReferenceVersionRules"
    },
    "Encounter": {
      "status": "org.hl7.fhir.model.core.Encounter.EncounterStatus"
    },
    "Encounter.location": {
      "status": "org.hl7.fhir.model.core.Encounter.EncounterLocationStatus"
    },
    "Endpoint": {
      "status": "org.hl7.fhir.model.core.Endpoint.EndpointStatus"
    },
    "EpisodeOfCare": {
      "status": "org.hl7.fhir.model.core.EpisodeOfCare.EpisodeOfCareStatus"
    },
    "EpisodeOfCare.statusHistory": {
      "status": "org.hl7.fhir.model.core.EpisodeOfCare.EpisodeOfCareStatus"
    },
    "EventDefinition": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "Evidence": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "Evidence.variableDefinition": {
      "variableRole": "org.hl7.fhir.model.core.Evidence.EvidenceVariableRole"
    },
    "EvidenceVariable": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ExampleScenario": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ExampleScenario.actor": {
      "type": "org.hl7.fhir.model.core.Enumerations.ActorDefinitionActorType"
    },
    "ExplanationOfBenefit": {
      "outcome": "org.hl7.fhir.model.core.Enumerations.ClaimProcessingCodes",
      "status": "org.hl7.fhir.model.core.ExplanationOfBenefit.ExplanationOfBenefitStatus",
      "use": "org.hl7.fhir.model.core.Enumerations.Use"
    },
    "FamilyMemberHistory": {
      "status": "org.hl7.fhir.model.core.FamilyMemberHistory.FamilyHistoryStatus"
    },
    "Flag": {
      "status": "org.hl7.fhir.model.core.Flag.FlagStatus"
    },
    "Goal": {
      "lifecycleStatus": "org.hl7.fhir.model.core.Goal.GoalLifecycleStatus"
    },
    "Goal.acceptance": {
      "status": "org.hl7.fhir.model.core.Goal.GoalAcceptStatus"
    },
    "GraphDefinition.link.compartment": {
      "rule": "org.hl7.fhir.model.api.GraphDefinition.GraphCompartmentRuleValueSet",
      "use": "org.hl7.fhir.model.api.GraphDefinition.GraphCompartmentUseValueSet"
    },
    "Group": {
      "combinationMethod": "org.hl7.fhir.model.core.Group.GroupCharacteristicCombination",
      "membership": "org.hl7.fhir.model.core.Group.GroupMembershipBasis",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus",
      "type": "org.hl7.fhir.model.core.Group.GroupType"
    },
    "GuidanceResponse": {
      "status": "org.hl7.fhir.model.core.GuidanceResponse.GuidanceResponseStatus"
    },
    "HumanName": {
      "use": "org.hl7.fhir.model.core.HumanName.NameUse"
    },
    "Identifier": {
      "use": "org.hl7.fhir.model.core.Identifier.IdentifierUse"
    },
    "ImagingSelection": {
      "status": "org.hl7.fhir.model.core.ImagingSelection.ImagingSelectionStatus"
    },
    "ImagingSelection.imageRegion3D": {
      "regionType": "org.hl7.fhir.model.core.ImagingSelection.ImagingSelection3DGraphicType"
    },
    "ImagingSelection.instance.imageRegion2D": {
      "regionType": "org.hl7.fhir.model.core.ImagingSelection.ImagingSelection2DGraphicType"
    },
    "ImagingStudy": {
      "status": "org.hl7.fhir.model.core.ImagingStudy.ImagingStudyStatus"
    },
    "Immunization": {
      "status": "org.hl7.fhir.model.core.Immunization.ImmunizationStatusCodes"
    },
    "ImplementationGuide": {
      "fhirVersionList": "org.hl7.fhir.model.core.Enumerations.FHIRVersion",
      "license": "org.hl7.fhir.model.core.ImplementationGuide.SPDXLicense",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ImplementationGuide.definition.page": {
      "generation": "org.hl7.fhir.model.core.ImplementationGuide.GuidePageGeneration"
    },
    "ImplementationGuide.definition.resource": {
      "fhirVersionList": "org.hl7.fhir.model.core.Enumerations.FHIRVersion"
    },
    "Ingredient": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "Ingredient.manufacturer": {
      "role": "org.hl7.fhir.model.core.Ingredient.IngredientManufacturerRole"
    },
    "Library": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "List": {
      "mode": "org.hl7.fhir.model.core.ListResource.ListMode",
      "status": "org.hl7.fhir.model.core.ListResource.ListStatus"
    },
    "Location": {
      "mode": "org.hl7.fhir.model.core.Location.LocationMode",
      "status": "org.hl7.fhir.model.core.Location.LocationStatus"
    },
    "ManufacturedItemDefinition": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "Measure": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "Measure.group": {
      "basis": "org.hl7.fhir.model.core.Enumerations.FHIRTypes"
    },
    "MeasureReport": {
      "dataUpdateType": "org.hl7.fhir.model.core.MeasureReport.SubmitDataUpdateType",
      "status": "org.hl7.fhir.model.core.MeasureReport.MeasureReportStatus",
      "type": "org.hl7.fhir.model.core.MeasureReport.MeasureReportType"
    },
    "Medication": {
      "status": "org.hl7.fhir.model.core.Medication.MedicationStatusCodes"
    },
    "MedicationAdministration": {
      "status": "org.hl7.fhir.model.core.MedicationAdministration.MedicationAdministrationStatusCodes"
    },
    "MedicationDispense": {
      "status": "org.hl7.fhir.model.core.MedicationDispense.MedicationDispenseStatusCodes"
    },
    "MedicationRequest": {
      "intent": "org.hl7.fhir.model.core.MedicationRequest.MedicationRequestIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.MedicationRequest.MedicationrequestStatus"
    },
    "MedicationStatement": {
      "status": "org.hl7.fhir.model.core.MedicationStatement.MedicationStatementStatusCodes"
    },
    "MessageDefinition": {
      "category": "org.hl7.fhir.model.core.MessageDefinition.MessageSignificanceCategory",
      "responseRequired": "org.hl7.fhir.model.core.MessageDefinition.MessageheaderResponseRequest",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "MessageHeader.response": {
      "code": "org.hl7.fhir.model.core.MessageHeader.ResponseType"
    },
    "MonetaryComponent": {
      "type": "org.hl7.fhir.model.core.MonetaryComponent.PriceComponentType"
    },
    "NamingSystem": {
      "kind": "org.hl7.fhir.model.core.NamingSystem.NamingSystemType",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "NamingSystem.uniqueId": {
      "type": "org.hl7.fhir.model.core.NamingSystem.NamingSystemIdentifierType"
    },
    "Narrative": {
      "status": "org.hl7.fhir.model.core.Narrative.NarrativeStatus"
    },
    "NutritionIntake": {
      "status": "org.hl7.fhir.model.core.Enumerations.EventStatus"
    },
    "NutritionOrder": {
      "intent": "org.hl7.fhir.model.core.Enumerations.RequestIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.RequestStatus"
    },
    "NutritionProduct": {
      "status": "org.hl7.fhir.model.core.NutritionProduct.NutritionProductStatus"
    },
    "Observation": {
      "status": "org.hl7.fhir.model.core.Enumerations.ObservationStatus"
    },
    "Observation.triggeredBy": {
      "type": "org.hl7.fhir.model.core.Observation.TriggeredBytype"
    },
    "ObservationDefinition": {
      "permittedDataTypeList": "org.hl7.fhir.model.core.ObservationDefinition.ObservationDataType",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ObservationDefinition.component": {
      "permittedDataTypeList": "org.hl7.fhir.model.core.ObservationDefinition.ObservationDataType"
    },
    "ObservationDefinition.qualifiedValue": {
      "rangeCategory": "org.hl7.fhir.model.core.ObservationDefinition.ObservationRangeCategory",
      "sexParameterForClinicalUse": "org.hl7.fhir.model.core.Enumerations.AdministrativeGender"
    },
    "OperationDefinition": {
      "kind": "org.hl7.fhir.model.core.OperationDefinition.OperationKind",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus",
      "synchronicity": "org.hl7.fhir.model.core.OperationDefinition.OperationSynchronicityControl"
    },
    "OperationDefinition.parameter": {
      "allowedTypeList": "org.hl7.fhir.model.core.Enumerations.FHIRTypes",
      "scopeList": "org.hl7.fhir.model.core.OperationDefinition.OperationParameterScope",
      "searchType": "org.hl7.fhir.model.core.Enumerations.SearchParamType",
      "use": "org.hl7.fhir.model.core.Enumerations.OperationParameterUse"
    },
    "OperationDefinition.parameter.binding": {
      "strength": "org.hl7.fhir.model.core.Enumerations.BindingStrength"
    },
    "OperationOutcome.issue": {
      "code": "org.hl7.fhir.model.core.OperationOutcome.IssueType",
      "severity": "org.hl7.fhir.model.core.OperationOutcome.IssueSeverity"
    },
    "ParameterDefinition": {
      "type": "org.hl7.fhir.model.core.Enumerations.FHIRTypes",
      "use": "org.hl7.fhir.model.core.Enumerations.OperationParameterUse"
    },
    "Patient": {
      "gender": "org.hl7.fhir.model.core.Enumerations.AdministrativeGender"
    },
    "Patient.contact": {
      "gender": "org.hl7.fhir.model.core.Enumerations.AdministrativeGender"
    },
    "Patient.link": {
      "type": "org.hl7.fhir.model.core.Patient.LinkType"
    },
    "PaymentNotice": {
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes"
    },
    "PaymentReconciliation": {
      "outcome": "org.hl7.fhir.model.core.PaymentReconciliation.PaymentOutcome",
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes"
    },
    "PaymentReconciliation.processNote": {
      "type": "org.hl7.fhir.model.core.PaymentReconciliation.NoteType"
    },
    "Person": {
      "gender": "org.hl7.fhir.model.core.Enumerations.AdministrativeGender"
    },
    "Person.link": {
      "assurance": "org.hl7.fhir.model.core.Person.IdentityAssuranceLevel"
    },
    "PlanDefinition": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "PlanDefinition.action": {
      "applicabilityBehavior": "org.hl7.fhir.model.core.Enumerations.ActionApplicabilityBehavior",
      "cardinalityBehavior": "org.hl7.fhir.model.core.Enumerations.ActionCardinalityBehavior",
      "groupingBehavior": "org.hl7.fhir.model.core.Enumerations.ActionGroupingBehavior",
      "precheckBehavior": "org.hl7.fhir.model.core.Enumerations.ActionPrecheckBehavior",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "requiredBehavior": "org.hl7.fhir.model.core.Enumerations.ActionRequiredBehavior",
      "selectionBehavior": "org.hl7.fhir.model.core.Enumerations.ActionSelectionBehavior"
    },
    "PlanDefinition.action.condition": {
      "kind": "org.hl7.fhir.model.core.Enumerations.ActionConditionKind"
    },
    "PlanDefinition.action.participant": {
      "type": "org.hl7.fhir.model.core.Enumerations.ActionParticipantType"
    },
    "PlanDefinition.action.relatedAction": {
      "endRelationship": "org.hl7.fhir.model.core.Enumerations.ActionRelationshipType",
      "relationship": "org.hl7.fhir.model.core.Enumerations.ActionRelationshipType"
    },
    "PlanDefinition.actor.option": {
      "type": "org.hl7.fhir.model.core.Enumerations.ActionParticipantType"
    },
    "Practitioner": {
      "gender": "org.hl7.fhir.model.core.Enumerations.AdministrativeGender"
    },
    "Procedure": {
      "status": "org.hl7.fhir.model.core.Enumerations.EventStatus"
    },
    "Provenance.entity": {
      "role": "org.hl7.fhir.model.core.Provenance.ProvenanceEntityRole"
    },
    "Quantity": {
      "comparator": "org.hl7.fhir.model.core.Enumerations.QuantityComparator"
    },
    "Questionnaire": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "Questionnaire.item": {
      "answerConstraint": "org.hl7.fhir.model.core.Questionnaire.QuestionnaireAnswerConstraint",
      "disabledDisplay": "org.hl7.fhir.model.core.Questionnaire.QuestionnaireItemDisabledDisplay",
      "enableBehavior": "org.hl7.fhir.model.core.Questionnaire.EnableWhenBehavior",
      "type": "org.hl7.fhir.model.core.Questionnaire.QuestionnaireItemTypeUsable"
    },
    "Questionnaire.item.enableWhen": {
      "operator": "org.hl7.fhir.model.core.Questionnaire.QuestionnaireItemOperator"
    },
    "QuestionnaireResponse": {
      "status": "org.hl7.fhir.model.core.QuestionnaireResponse.QuestionnaireResponseStatus"
    },
    "RelatedArtifact": {
      "type": "org.hl7.fhir.model.core.RelatedArtifact.RelatedArtifactType"
    },
    "RelatedPerson": {
      "gender": "org.hl7.fhir.model.core.Enumerations.AdministrativeGender"
    },
    "RequestOrchestration": {
      "intent": "org.hl7.fhir.model.core.Enumerations.RequestIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.RequestStatus"
    },
    "RequestOrchestration.action": {
      "applicabilityBehavior": "org.hl7.fhir.model.core.Enumerations.ActionApplicabilityBehavior",
      "cardinalityBehavior": "org.hl7.fhir.model.core.Enumerations.ActionCardinalityBehavior",
      "groupingBehavior": "org.hl7.fhir.model.core.Enumerations.ActionGroupingBehavior",
      "precheckBehavior": "org.hl7.fhir.model.core.Enumerations.ActionPrecheckBehavior",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "requiredBehavior": "org.hl7.fhir.model.core.Enumerations.ActionRequiredBehavior",
      "selectionBehavior": "org.hl7.fhir.model.core.Enumerations.ActionSelectionBehavior"
    },
    "RequestOrchestration.action.condition": {
      "kind": "org.hl7.fhir.model.core.Enumerations.ActionConditionKind"
    },
    "RequestOrchestration.action.participant": {
      "type": "org.hl7.fhir.model.core.Enumerations.ActionParticipantType"
    },
    "RequestOrchestration.action.relatedAction": {
      "endRelationship": "org.hl7.fhir.model.core.Enumerations.ActionRelationshipType",
      "relationship": "org.hl7.fhir.model.core.Enumerations.ActionRelationshipType"
    },
    "Requirements": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "Requirements.statement": {
      "conformanceList": "org.hl7.fhir.model.core.Requirements.ConformanceExpectation"
    },
    "ResearchStudy": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ResearchSubject": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "RiskAssessment": {
      "status": "org.hl7.fhir.model.core.Enumerations.ObservationStatus"
    },
    "SearchParameter": {
      "comparatorList": "org.hl7.fhir.model.core.Enumerations.SearchComparator",
      "modifierList": "org.hl7.fhir.model.core.SearchParameter.SearchModifierAllCodes",
      "processingMode": "org.hl7.fhir.model.core.SearchParameter.SearchProcessingModeType",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus",
      "type": "org.hl7.fhir.model.core.Enumerations.SearchParamType"
    },
    "ServiceRequest": {
      "intent": "org.hl7.fhir.model.core.Enumerations.RequestIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.RequestStatus"
    },
    "Slot": {
      "status": "org.hl7.fhir.model.core.Slot.SlotStatus"
    },
    "Specimen": {
      "combined": "org.hl7.fhir.model.core.Specimen.SpecimenCombined",
      "status": "org.hl7.fhir.model.core.Specimen.SpecimenStatus"
    },
    "SpecimenDefinition": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "SpecimenDefinition.typeTested": {
      "preference": "org.hl7.fhir.model.core.SpecimenDefinition.SpecimenContainedPreference"
    },
    "StructureDefinition": {
      "derivation": "org.hl7.fhir.model.core.StructureDefinition.TypeDerivationRule",
      "fhirVersion": "org.hl7.fhir.model.core.Enumerations.FHIRVersion",
      "kind": "org.hl7.fhir.model.core.StructureDefinition.StructureDefinitionKind",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "StructureDefinition.context": {
      "type": "org.hl7.fhir.model.core.StructureDefinition.ExtensionContextType"
    },
    "StructureMap.group": {
      "typeMode": "org.hl7.fhir.model.fml.StructureMap.StructureMapGroupTypeModeVS"
    },
    "StructureMap.group.input": {
      "mode": "org.hl7.fhir.model.fml.StructureMap.StructureMapInputModeVS"
    },
    "StructureMap.group.rule.source": {
      "listMode": "org.hl7.fhir.model.fml.StructureMap.StructureMapSourceListModeVS"
    },
    "StructureMap.group.rule.target": {
      "listModeList": "org.hl7.fhir.model.fml.StructureMap.StructureMapTargetListModeVS",
      "transform": "org.hl7.fhir.model.fml.StructureMap.StructureMapTransformVS"
    },
    "StructureMap.structure": {
      "mode": "org.hl7.fhir.model.fml.StructureMap.StructureMapModelModeVS"
    },
    "Subscription": {
      "content": "org.hl7.fhir.model.core.Subscription.SubscriptionPayloadContent",
      "status": "org.hl7.fhir.model.core.Enumerations.SubscriptionStatusCodes"
    },
    "Subscription.filterBy": {
      "comparator": "org.hl7.fhir.model.core.Enumerations.SearchComparator",
      "modifier": "org.hl7.fhir.model.core.Enumerations.SearchModifierCode"
    },
    "SubscriptionStatus": {
      "status": "org.hl7.fhir.model.core.Enumerations.SubscriptionStatusCodes",
      "type": "org.hl7.fhir.model.core.SubscriptionStatus.SubscriptionNotificationType"
    },
    "SubscriptionTopic": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "SubscriptionTopic.trigger": {
      "supportedInteractionList": "org.hl7.fhir.model.core.SubscriptionTopic.InteractionTrigger"
    },
    "SubscriptionTopic.trigger.canFilterBy": {
      "comparatorList": "org.hl7.fhir.model.core.Enumerations.SearchComparator",
      "modifierList": "org.hl7.fhir.model.core.Enumerations.SearchModifierCode"
    },
    "SubscriptionTopic.trigger.queryCriteria": {
      "resultForCreate": "org.hl7.fhir.model.core.SubscriptionTopic.CriteriaNotExistsBehavior",
      "resultForDelete": "org.hl7.fhir.model.core.SubscriptionTopic.CriteriaNotExistsBehavior"
    },
    "Substance": {
      "status": "org.hl7.fhir.model.core.Substance.FHIRSubstanceStatus"
    },
    "Task": {
      "intent": "org.hl7.fhir.model.core.Task.TaskIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Task.TaskStatus"
    },
    "TerminologyCapabilities": {
      "codeSearch": "org.hl7.fhir.model.core.TerminologyCapabilities.CodeSearchSupport",
      "kind": "org.hl7.fhir.model.core.Enumerations.CapabilityStatementKind",
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "TerminologyCapabilities.codeSystem": {
      "content": "org.hl7.fhir.model.core.Enumerations.CodeSystemContentMode"
    },
    "TerminologyCapabilities.codeSystem.version": {
      "content": "org.hl7.fhir.model.core.Enumerations.CodeSystemContentMode"
    },
    "TerminologyCapabilities.supplements": {
      "globals": "org.hl7.fhir.model.core.TerminologyCapabilities.GlobalLangPackSupportVS"
    },
    "TestReport": {
      "result": "org.hl7.fhir.model.testing.TestReport.TestReportResultValueSet",
      "status": "org.hl7.fhir.model.testing.TestReport.TestReportStatusValueSet"
    },
    "TestReport.participant": {
      "type": "org.hl7.fhir.model.testing.TestReport.TestReportParticipantTypeValueSet"
    },
    "TestReport.setup.action.assert": {
      "result": "org.hl7.fhir.model.testing.TestReport.TestReportActionResultValueSet"
    },
    "TestReport.setup.action.operation": {
      "result": "org.hl7.fhir.model.testing.TestReport.TestReportActionResultValueSet"
    },
    "TestReport.test": {
      "result": "org.hl7.fhir.model.testing.TestReport.TestReportActionResultValueSet"
    },
    "TestScript.setup.action.assert": {
      "defaultManualCompletion": "org.hl7.fhir.model.testing.TestScript.AssertionManualCompletionTypeValueSet",
      "direction": "org.hl7.fhir.model.testing.TestScript.AssertionDirectionTypeValueSet",
      "operator": "org.hl7.fhir.model.testing.TestScript.AssertionOperatorTypeValueSet",
      "requestMethod": "org.hl7.fhir.model.testing.TestScript.TestScriptRequestMethodCodeValueSet",
      "response": "org.hl7.fhir.model.testing.TestScript.AssertionResponseTypesValueSet"
    },
    "TestScript.setup.action.operation": {
      "method": "org.hl7.fhir.model.testing.TestScript.TestScriptRequestMethodCodeValueSet"
    },
    "Timing.repeat": {
      "dayOfWeekList": "org.hl7.fhir.model.core.Enumerations.DaysOfWeek",
      "durationUnit": "org.hl7.fhir.model.core.Timing.UnitsOfTime",
      "periodUnit": "org.hl7.fhir.model.core.Timing.UnitsOfTime",
      "whenList": "org.hl7.fhir.model.core.Timing.EventTiming"
    },
    "TriggerDefinition": {
      "type": "org.hl7.fhir.model.core.TriggerDefinition.TriggerType"
    },
    "ValueSet": {
      "status": "org.hl7.fhir.model.core.Enumerations.PublicationStatus"
    },
    "ValueSet.compose.include.filter": {
      "op": "org.hl7.fhir.model.core.Enumerations.FilterOperator"
    },
    "VisionPrescription": {
      "intent": "org.hl7.fhir.model.core.Enumerations.RequestIntent",
      "priority": "org.hl7.fhir.model.core.Enumerations.RequestPriority",
      "status": "org.hl7.fhir.model.core.Enumerations.FinancialResourceStatusCodes"
    },
    "VisionPrescription.lensSpecification": {
      "eye": "org.hl7.fhir.model.core.VisionPrescription.VisionEyes"
    },
    "VisionPrescription.lensSpecification.prism": {
      "base": "org.hl7.fhir.model.core.VisionPrescription.VisionBase"
    }
  }
};
