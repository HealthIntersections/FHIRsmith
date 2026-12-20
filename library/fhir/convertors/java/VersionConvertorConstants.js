//
// Generated from VersionConvertorConstants.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('./runtime');

const EXT_PAYLOAD_CONTENT = "http://hl7.org/fhir/4.0/StructureDefinition/extension-CommunicationRequest.payload.content";
const EXT_IG_CONFORMANCE_MESSAGE_EVENT = "http://hl7.org/fhir/1.0/StructureDefinition/extension-Conformance.messaging.event";
const EXT_IG_DEPENDSON_VERSION_EXTENSION = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ImplementationGuide.dependsOn.version";
const EXT_MODIFIER_REASON_EXTENSION = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ElementDefinition.isModifierReason";
const EXT_MODIFIER_REASON_LEGACY = "No Modifier Reason provideed in previous versions of FHIR";
const EXT_PROFILE_EXTENSION = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ElementDefinition.type.profile";
const EXT_ACCEPT_UNKNOWN_EXTENSION_URL = "http://hl7.org/fhir/3.0/StructureDefinition/extension-CapabilityStatement.acceptUnknown";
const EXT_CARE_PLAN_ACTIVITY_DETAIL_COMPONENT_EXTENSION = "http://hl7.org/fhir/3.0/StructureDefinition/extension-CarePlan.activity.detail.category";
const EXT_EXP_VS_CONT_PROP = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.expansion.contains.property";
const EXT_TESTSCRIPT_SCOPE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-TestScript.scope";
const EXT_ACTUAL_RESOURCE_NAME = "http://hl7.org/fhir/tools/StructureDefinition/original-resource-name";
const EXT_GROUP_INDEX = "http://hl7.org/fhir/tools/StructureDefinition/conversion-group-index";
const EXT_SECURITY_LABEL_ONLY = "http://hl7.org/fhir/tools/StructureDefinition/conversion-security-label-only";
const EXT_ADDITIONAL_BINDING = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ElementDefinition.binding.additional";
const EXT_CONSTRAINT_SUPPRESS = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ElementDefinition.constraint.suppress";
const EXT_DISCRIMINATOR_TYPE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ElementDefinition.slicing.discriminator.type";
const EXT_CS_PROFILE = "http://hl7.org/fhir/3.0/StructureDefinition/extension-CapabilityStatement.profile";
const EXT_IG_DEFINITION_PAGE_NAME = "http://hl7.org/fhir/tools/StructureDefinition/ig-page-name";
const EXT_IG_DEFINITION_PARAMETER = "http://hl7.org/fhir/tools/StructureDefinition/ig-parameter";
const EXT_IG_DEFINITION_PARAM_URL_BASE = "http://hl7.org/fhir/guide-parameter-code";
const EXT_IG_DEFINITION_PARAM_URL_EXT = "http://hl7.org/fhir/tools/CodeSystem/ig-parameters";
const EXT_IG_DEFINITION_RESOURCE_PROFILE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImplementationGuide.definition.resource.profile";
const EXT_IG_MANIFEST_RESOURCE_PROFILE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImplementationGuide.manifest.resource.profile";
const EXT_IG_PAGE_SOURCE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImplementationGuide.definition.page.source";
const EXT_IG_DEPENDSON_REASON = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ImplementationGuide.dependsOn.reason";
const EXT_MED_ISBRAND = "http://hl7.org/fhir/3.0/StructureDefinition/extension-Medication.isBrand";
const EXT_MED_OTC = "http://hl7.org/fhir/3.0/StructureDefinition/extension-MedicationOTC";
const EXT_MED_IMAGE = "http://hl7.org/fhir/3.0/StructureDefinition/extension-MedicationImage";
const EXT_MED_PACK_CONTAINER = "http://hl7.org/fhir/3.0/StructureDefinition/extension-Medication.package.container";
const EXT_MED_PACK_AMOUNT = "http://hl7.org/fhir/3.0/StructureDefinition/extension-Medication.package.content.amount";
const EXT_MED_PACK_CONTENT = "http://hl7.org/fhir/3.0/StructureDefinition/extension-Medication.package.content";
const EXT_MUST_VALUE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ElementDefinition.mustHaveValue";
const EXT_NAMINGSYSTEM_TITLE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-NamingSystem.title";
const EXT_NAMINGSYSTEM_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-NamingSystem.url";
const EXT_NAMINGSYSTEM_VERSION = "http://hl7.org/fhir/5.0/StructureDefinition/extension-NamingSystem.version";
const EXT_OLD_CONCEPTMAP_EQUIVALENCE = "http://hl7.org/fhir/1.0/StructureDefinition/extension-ConceptMap.element.target.equivalence";
const CONCEPTMAP_EQUIVALENCES_KEPT_BY_RELATIONSHIP = $J.SetStatic.of("relatedto", "equivalent", "wider", "narrower", "disjoint");
const EXT_OPDEF_ORIGINAL_TYPE = "http://hl7.org/fhir/4.0/StructureDefinition/extension-OperationDefinition.parameter.type";
const EXT_PARAMDEF_TYPE_R5 = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ParameterDefinition.type";
const EXT_DATAREQ_TYPE_R5 = "http://hl7.org/fhir/5.0/StructureDefinition/extension-DataRequirement.type";
const EXT_OPDEF_PARAM_TYPE_R5 = "http://hl7.org/fhir/5.0/StructureDefinition/extension-OperationDefinition.parameter.type";
const EXT_BASE_TYPE_MARKERS = [EXT_PARAMDEF_TYPE_R5, EXT_DATAREQ_TYPE_R5, EXT_OPDEF_PARAM_TYPE_R5];
const EXT_PAT_ANIMAL = "http://hl7.org/fhir/StructureDefinition/patient-animal";
const EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL = $J.Extensions.EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL;
const EXT_VALUE_ALT = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ElementDefinition.valueAlternatives";
const EXT_VS_EXP_PROP = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.expansion.property";
const EXT_VS_EXTENSIBLE = "http://hl7.org/fhir/1.0/StructureDefinition/extension-ValueSet.extensible";
const EXT_NOT_GIVEN_EXTENSION_URL = "http://hl7.org/fhir/3.0/StructureDefinition/extension-Immunization.notGiven";
const EXT_IG_DEPENDSON_PACKAGE_EXTENSION = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ImplementationGuide.dependsOn.packageId";
const EXT_MED_REQ_ONBEHALF = "http://hl7.org/fhir/3.0/StructureDefinition/extension-MedicationRequest.requester.onBehalfOf";
const EXT_MED_STAT_STATUS = "http://hl7.org/fhir/3.0/StructureDefinition/extension-MedicationStatement.status";
const EXT_MED_STAT_STATUS_4 = "http://hl7.org/fhir/4.0/StructureDefinition/extension-MedicationStatement.status";
const EXT_MED_STAT_STATUS_5 = "http://hl7.org/fhir/5.0/StructureDefinition/extension-MedicationStatement.status";
const EXT_MED_STAT_TAKEN = "http://hl7.org/fhir/3.0/StructureDefinition/extension-MedicationStatement.taken";
const EXT_COM_REQ_ONBEHALF = "http://hl7.org/fhir/3.0/StructureDefinition/extension-CommunicationRequest.requester.onBehalfOf";
const EXT_DOC_REF_CREATED = "http://hl7.org/fhir/3.0/StructureDefinition/extension-DocumentReference.created";
const EXT_DIA_REP_PERFORMER = "http://hl7.org/fhir/3.0/StructureDefinition/extension-DiagnosticReport.performer.role";
const EXT_CODEABLE_REFERENCE_REFERENCE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-CodeableReference.reference";
const EXT_CODEABLE_REFERENCE_CONCEPT = "http://hl7.org/fhir/5.0/StructureDefinition/extension-CodeableReference.concept";
const EXT_TASK_FOCUS = "http://hl7.org/fhir/6.0/StructureDefinition/extension-Task.focus";
const EXT_CLAIM_SUPPORTINGINFO_TIMING = "http://hl7.org/fhir/6.0/StructureDefinition/extension-Claim.supportingInfo.timing";
const EXT_EOB_SUPPORTINGINFO_TIMING = "http://hl7.org/fhir/6.0/StructureDefinition/extension-ExplanationOfBenefit.supportingInfo.timing";
const EXT_RISK_PREDICTION_PROBABILITY = "http://hl7.org/fhir/6.0/StructureDefinition/extension-RiskAssessment.prediction.probability";
const EXT_SERVICEREQUEST_AS_NEEDED_FOR = "http://hl7.org/fhir/6.0/StructureDefinition/extension-ServiceRequest.asNeededFor";
const EXT_PROCEDURE_OUTCOME = "http://hl7.org/fhir/6.0/StructureDefinition/extension-Procedure.outcome";
const EXT_VERSION_ALGORITHM = "http://hl7.org/fhir/5.0/StructureDefinition/extension-CanonicalResource.versionAlgorithm";
const EXT_VS_SCOPE = "http://hl7.org/fhir/StructureDefinition/valueset-scope";
const EXT_CS_FILTER_OPERATOR = "http://hl7.org/fhir/6.0/StructureDefinition/extension-CodeSystem.filter.operator";
const EXT_CS_FILTER_OPERATOR_R5 = "http://hl7.org/fhir/5.0/StructureDefinition/extension-CodeSystem.filter.operator";
const EXT_CS_DESIGNATION_ADDITIONAL_USE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-CodeSystem.concept.designation.additionalUse";
const EXT_VS_DESIGNATION_ADDITIONAL_USE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.include.concept.designation.additionalUse";
const IMPLICIT_RULES_OMITTED_MANDATORY_CODE = "https://hl7.org/fhir/implicit-rules/omitted-mandatory-interversion-code";
const EXT_VALUESET_FILTER_OP = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.include.filter.op";
const EXT_VALUESET_FILTER_OP_R6 = "http://hl7.org/fhir/6.0/StructureDefinition/extension-ValueSet.compose.include.filter.op";
const EXT_VALUESET_FILTER_FILTER = "http://hl7.org/fhir/6.0/StructureDefinition/extension-ValueSet.compose.include.filter.filter";
const EXT_VS_COMPOSE_PROPERTY = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.property";
const EXT_VS_INCLUDE_COPYRIGHT = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.include.copyright";
const EXT_EXPRESSION_LANGUAGE = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Expression.language";
const EXT_ORIGINAL_DATATYPE = "http://hl7.org/fhir/tools/StructureDefinition/original-datatype";

function refToVS(url) {
  if (url == null) {
    return null;
  }
  if ($J.m(url, "equals", "http://www.genenames.org")) {
    return "http://hl7.org/fhir/ValueSet/genenames";
  } else if ($J.m(url, "equals", "http://varnomen.hgvs.org/")) {
    return "http://hl7.org/fhir/ValueSet/variants";
  } else if ($J.m(url, "equals", "http://www.ncbi.nlm.nih.gov/nuccore?db=nuccore")) {
    return "http://hl7.org/fhir/ValueSet/ref-sequences";
  } else if ($J.m(url, "equals", "http://www.ensembl.org/")) {
    return "http://hl7.org/fhir/ValueSet/ensembl";
  } else if ($J.m(url, "equals", "http://www.ncbi.nlm.nih.gov/clinvar/variation")) {
    return "http://hl7.org/fhir/ValueSet/clinvar";
  } else if ($J.m(url, "equals", "http://cancer.sanger.ac.uk/cancergenome/projects/cosmic/")) {
    return "http://hl7.org/fhir/ValueSet/cosmic";
  } else if ($J.m(url, "equals", "http://www.ncbi.nlm.nih.gov/projects/SNP/")) {
    return "http://hl7.org/fhir/ValueSet/bbsnp";
  } else if ($J.m(url, "equals", "http://www.sequenceontology.org/")) {
    return "http://hl7.org/fhir/ValueSet/sequenceontology";
  } else if ($J.m(url, "equals", "http://www.ebi.ac.uk/")) {
    return "http://hl7.org/fhir/ValueSet/allelename";
  } else if ($J.m(url, "equals", "https://www.iso.org/iso-4217-currency-codes.html")) {
    return "http://hl7.org/fhir/ValueSet/currencies";
  } else if ($J.m(url, "equals", "http://www.rfc-editor.org/bcp/bcp13.txt")) {
    return "http://hl7.org/fhir/ValueSet/mimetypes";
  } else {
    return url;
  }
}

function vsToRef(url) {
  if (url == null) {
    return null;
  }
  if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/genenames")) {
    return "http://www.genenames.org";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/variants")) {
    return "http://varnomen.hgvs.org/";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/ref-sequences")) {
    return "http://www.ncbi.nlm.nih.gov/nuccore?db=nuccore";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/ensembl")) {
    return "http://www.ensembl.org/";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/clinvar")) {
    return "http://www.ncbi.nlm.nih.gov/clinvar/variation";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/cosmic")) {
    return "http://cancer.sanger.ac.uk/cancergenome/projects/cosmic/";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/bbsnp")) {
    return "http://www.ncbi.nlm.nih.gov/projects/SNP/";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/sequenceontology")) {
    return "http://www.sequenceontology.org/";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/allelename")) {
    return "http://www.ebi.ac.uk/";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/currencies")) {
    return "https://www.iso.org/iso-4217-currency-codes.html";
  } else if ($J.m(url, "equals", "http://hl7.org/fhir/ValueSet/mimetypes")) {
    return "http://www.rfc-editor.org/bcp/bcp13.txt";
  } else {
    return null;
  }
}

Object.assign(module.exports, {
  EXT_PAYLOAD_CONTENT,
  EXT_IG_CONFORMANCE_MESSAGE_EVENT,
  EXT_IG_DEPENDSON_VERSION_EXTENSION,
  EXT_MODIFIER_REASON_EXTENSION,
  EXT_MODIFIER_REASON_LEGACY,
  EXT_PROFILE_EXTENSION,
  EXT_ACCEPT_UNKNOWN_EXTENSION_URL,
  EXT_CARE_PLAN_ACTIVITY_DETAIL_COMPONENT_EXTENSION,
  EXT_EXP_VS_CONT_PROP,
  EXT_TESTSCRIPT_SCOPE,
  EXT_ACTUAL_RESOURCE_NAME,
  EXT_GROUP_INDEX,
  EXT_SECURITY_LABEL_ONLY,
  EXT_ADDITIONAL_BINDING,
  EXT_CONSTRAINT_SUPPRESS,
  EXT_DISCRIMINATOR_TYPE,
  EXT_CS_PROFILE,
  EXT_IG_DEFINITION_PAGE_NAME,
  EXT_IG_DEFINITION_PARAMETER,
  EXT_IG_DEFINITION_PARAM_URL_BASE,
  EXT_IG_DEFINITION_PARAM_URL_EXT,
  EXT_IG_DEFINITION_RESOURCE_PROFILE,
  EXT_IG_MANIFEST_RESOURCE_PROFILE,
  EXT_IG_PAGE_SOURCE,
  EXT_IG_DEPENDSON_REASON,
  EXT_MED_ISBRAND,
  EXT_MED_OTC,
  EXT_MED_IMAGE,
  EXT_MED_PACK_CONTAINER,
  EXT_MED_PACK_AMOUNT,
  EXT_MED_PACK_CONTENT,
  EXT_MUST_VALUE,
  EXT_NAMINGSYSTEM_TITLE,
  EXT_NAMINGSYSTEM_URL,
  EXT_NAMINGSYSTEM_VERSION,
  EXT_OLD_CONCEPTMAP_EQUIVALENCE,
  CONCEPTMAP_EQUIVALENCES_KEPT_BY_RELATIONSHIP,
  EXT_OPDEF_ORIGINAL_TYPE,
  EXT_PARAMDEF_TYPE_R5,
  EXT_DATAREQ_TYPE_R5,
  EXT_OPDEF_PARAM_TYPE_R5,
  EXT_BASE_TYPE_MARKERS,
  EXT_PAT_ANIMAL,
  EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL,
  EXT_VALUE_ALT,
  EXT_VS_EXP_PROP,
  EXT_VS_EXTENSIBLE,
  EXT_NOT_GIVEN_EXTENSION_URL,
  EXT_IG_DEPENDSON_PACKAGE_EXTENSION,
  EXT_MED_REQ_ONBEHALF,
  EXT_MED_STAT_STATUS,
  EXT_MED_STAT_STATUS_4,
  EXT_MED_STAT_STATUS_5,
  EXT_MED_STAT_TAKEN,
  EXT_COM_REQ_ONBEHALF,
  EXT_DOC_REF_CREATED,
  EXT_DIA_REP_PERFORMER,
  EXT_CODEABLE_REFERENCE_REFERENCE,
  EXT_CODEABLE_REFERENCE_CONCEPT,
  EXT_TASK_FOCUS,
  EXT_CLAIM_SUPPORTINGINFO_TIMING,
  EXT_EOB_SUPPORTINGINFO_TIMING,
  EXT_RISK_PREDICTION_PROBABILITY,
  EXT_SERVICEREQUEST_AS_NEEDED_FOR,
  EXT_PROCEDURE_OUTCOME,
  EXT_VERSION_ALGORITHM,
  EXT_VS_SCOPE,
  EXT_CS_FILTER_OPERATOR,
  EXT_CS_FILTER_OPERATOR_R5,
  EXT_CS_DESIGNATION_ADDITIONAL_USE,
  EXT_VS_DESIGNATION_ADDITIONAL_USE,
  IMPLICIT_RULES_OMITTED_MANDATORY_CODE,
  EXT_VALUESET_FILTER_OP,
  EXT_VALUESET_FILTER_OP_R6,
  EXT_VALUESET_FILTER_FILTER,
  EXT_VS_COMPOSE_PROPERTY,
  EXT_VS_INCLUDE_COPYRIGHT,
  EXT_EXPRESSION_LANGUAGE,
  EXT_ORIGINAL_DATATYPE,
  refToVS,
  vsToRef
});
