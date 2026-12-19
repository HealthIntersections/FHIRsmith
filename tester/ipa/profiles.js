//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * What IPA 1.1.0 (hl7.fhir.uv.ipa#1.1.0, FHIR R4) asks of a server, as the IPA runs test it:
 * from its server CapabilityStatement (the types, their search parameters and how strongly
 * each is asked for) and its profiles (the Must Support elements).
 *
 * The validator checks the profiles themselves (cardinality, bindings, invariants): the Must
 * Support elements are here because a server may leave them out when it has no data, so their
 * absence is a note, never a failure.
 *
 * A search parameter is { name, type (token, date, string), path (where its values are in the
 * resource: see matching.js valuesAt), expectation (SHALL, SHOULD or MAY), codeOnly (a token
 * searched for by code alone) }.
 *
 * @module tester/ipa/profiles
 */

const IPA = 'http://hl7.org/fhir/uv/ipa';
const IPA_PACKAGE = 'hl7.fhir.uv.ipa#1.1.0';
// IPS, for the summary documents
const IPS_PACKAGE = 'hl7.fhir.uv.ips#2.0.1';
const IPS_BUNDLE = 'http://hl7.org/fhir/uv/ips/StructureDefinition/Bundle-uv-ips';
// what the IG's conformance page says a server instantiates, and the CapabilityStatement's url
const IPA_CAPABILITY_STATEMENTS = [`${IPA}/CapabilityStatement/ipa`, `${IPA}/CapabilityStatement/ipa-server`];
const PROBLEM_LIST_ITEM = `${IPA}/StructureDefinition/ipa-problem-list-item`;
const VITAL_SIGNS = 'http://hl7.org/fhir/StructureDefinition/vitalsigns';
const DOCREF = `${IPA}/OperationDefinition/docref`;

// the SMART on FHIR capabilities an IPA server SHALL support (access.html)
const SMART_CAPABILITIES = ['launch-standalone', 'context-standalone-patient', 'permission-patient', 'permission-offline',
  'sso-openid-connect', 'client-public', 'client-confidential-asymmetric'];

// where a resource refers to a practitioner (Practitioner or PractitionerRole)
const PRACTITIONER_PATHS = {
  Patient: ['generalPractitioner'],
  AllergyIntolerance: ['recorder', 'asserter'],
  Condition: ['recorder', 'asserter'],
  DocumentReference: ['author'],
  Immunization: ['performer.actor'],
  MedicationRequest: ['requester', 'recorder'],
  MedicationStatement: ['informationSource'],
  Observation: ['performer']
};

/** The Patient profile, and its search parameters */
const PATIENT = {
  type: 'Patient',
  profile: `${IPA}/StructureDefinition/ipa-patient`,
  mustSupport: ['identifier', 'identifier.value', 'active', 'name', 'gender', 'birthDate', 'link'],
  params: [
    { name: '_id', type: 'id', expectation: 'SHALL' },
    { name: 'identifier', type: 'identifier', path: 'identifier', expectation: 'SHALL' },
    { name: 'name', type: 'string', path: ['name.text', 'name.family', 'name.given', 'name.prefix', 'name.suffix'], from: 'name.family', expectation: 'SHOULD' },
    { name: 'family', type: 'string', path: 'name.family', expectation: 'SHOULD' },
    { name: 'given', type: 'string', path: 'name.given', expectation: 'SHOULD' },
    { name: 'birthdate', type: 'date', path: 'birthDate', expectation: 'SHOULD' },
    { name: 'gender', type: 'token', path: 'gender', expectation: 'SHOULD' }
  ]
};

/**
 * The patient's clinical data: the types searched by patient, in the order they're tested.
 * subject: the element that says whose it is; patient: how strongly the patient search
 * parameter is asked for; extraProfiles: (resource) => the other profiles it should meet
 */
const CLINICAL = [
  {
    type: 'AllergyIntolerance',
    profile: `${IPA}/StructureDefinition/ipa-allergyintolerance`,
    subject: 'patient',
    patient: 'SHALL',
    mustSupport: ['clinicalStatus', 'verificationStatus', 'code', 'patient'],
    params: [
      { name: 'clinical-status', type: 'token', path: 'clinicalStatus', expectation: 'MAY' }
    ]
  },
  {
    type: 'Condition',
    profile: `${IPA}/StructureDefinition/ipa-condition`,
    subject: 'subject',
    patient: 'SHALL',
    mustSupport: ['clinicalStatus', 'verificationStatus', 'category', 'code', 'subject'],
    extraProfiles: (r) => (r.category || []).some(c => (c.coding || []).some(x => x.code === 'problem-list-item')) ? [PROBLEM_LIST_ITEM] : [],
    params: [
      { name: 'category', type: 'token', path: 'category', expectation: 'MAY' },
      { name: 'clinical-status', type: 'token', path: 'clinicalStatus', expectation: 'MAY' },
      { name: 'verification-status', type: 'token', path: 'verificationStatus', expectation: 'MAY' },
      { name: 'code', type: 'token', path: 'code', expectation: 'MAY' },
      { name: 'onset-date', type: 'date', path: ['onsetDateTime', 'onsetPeriod'], expectation: 'MAY' }
    ]
  },
  {
    type: 'DocumentReference',
    profile: `${IPA}/StructureDefinition/ipa-documentreference`,
    subject: 'subject',
    patient: 'SHALL',
    mustSupport: ['status', 'type', 'category', 'subject', 'date', 'author', 'content', 'content.attachment', 'content.attachment.contentType',
      'content.attachment.data', 'content.attachment.url', 'content.format', 'context', 'context.encounter', 'context.period'],
    params: [
      { name: '_id', type: 'id', expectation: 'SHALL' },
      { name: 'category', type: 'token', path: 'category', expectation: 'MAY' },
      { name: 'contenttype', type: 'token', path: 'content.attachment.contentType', codeOnly: true, expectation: 'MAY' },
      { name: 'date', type: 'date', path: 'date', expectation: 'MAY' },
      { name: 'period', type: 'date', path: 'context.period', expectation: 'MAY' },
      { name: 'status', type: 'token', path: 'status', expectation: 'MAY' },
      { name: 'type', type: 'token', path: 'type', expectation: 'MAY' }
    ]
  },
  {
    type: 'Immunization',
    profile: `${IPA}/StructureDefinition/ipa-immunization`,
    subject: 'patient',
    patient: 'SHALL',
    mustSupport: ['status', 'vaccineCode', 'patient', 'occurrence[x]'],
    params: [
      { name: 'date', type: 'date', path: 'occurrenceDateTime', expectation: 'MAY' },
      { name: 'status', type: 'token', path: 'status', expectation: 'MAY' }
    ]
  },
  {
    type: 'MedicationRequest',
    profile: `${IPA}/StructureDefinition/ipa-medicationrequest`,
    subject: 'subject',
    patient: 'SHALL',
    mustSupport: ['status', 'intent', 'reported[x]', 'medication[x]', 'subject', 'encounter', 'authoredOn', 'requester', 'dosageInstruction',
      'dosageInstruction.text'],
    params: [
      { name: 'category', type: 'token', path: 'category', expectation: 'SHOULD' },
      { name: 'code', type: 'token', path: 'medicationCodeableConcept', expectation: 'SHOULD' },
      { name: 'authoredon', type: 'date', path: 'authoredOn', expectation: 'MAY' },
      { name: 'intent', type: 'token', path: 'intent', expectation: 'MAY' },
      { name: 'status', type: 'token', path: 'status', expectation: 'MAY' }
    ]
  },
  {
    type: 'MedicationStatement',
    profile: `${IPA}/StructureDefinition/ipa-medicationstatement`,
    subject: 'subject',
    patient: 'SHALL',
    mustSupport: ['status', 'statusReason', 'medication[x]', 'subject', 'context', 'effective[x]', 'informationSource', 'dosage', 'dosage.text'],
    params: [
      { name: 'status', type: 'token', path: 'status', expectation: 'MAY' }
    ]
  },
  {
    type: 'Observation',
    profile: `${IPA}/StructureDefinition/ipa-observation`,
    subject: 'subject',
    patient: 'MAY',
    mustSupport: ['status', 'category', 'code', 'subject', 'effective[x]', 'value[x]', 'dataAbsentReason'],
    extraProfiles: (r) => (r.category || []).some(c => (c.coding || []).some(x => x.code === 'vital-signs')) ? [VITAL_SIGNS] : [],
    params: [
      { name: 'category', type: 'token', path: 'category', expectation: 'MAY' },
      { name: 'code', type: 'token', path: 'code', expectation: 'MAY' },
      { name: 'date', type: 'date', path: ['effectiveDateTime', 'effectivePeriod', 'effectiveInstant'], expectation: 'MAY' },
      { name: 'status', type: 'token', path: 'status', expectation: 'MAY' }
    ]
  }
];

/** The types IPA has read-only, reached by following references from the patient's data */
const REFERENCED = [
  { type: 'Medication', profile: `${IPA}/StructureDefinition/ipa-medication`, mustSupport: ['code'], from: { MedicationRequest: ['medicationReference'], MedicationStatement: ['medicationReference'] } },
  { type: 'Practitioner', profile: `${IPA}/StructureDefinition/ipa-practitioner`, mustSupport: ['name'], from: PRACTITIONER_PATHS },
  { type: 'PractitionerRole', profile: `${IPA}/StructureDefinition/ipa-practitionerrole`, mustSupport: ['practitioner'], from: PRACTITIONER_PATHS }
];

module.exports = { IPA, IPA_PACKAGE, IPS_PACKAGE, IPS_BUNDLE, IPA_CAPABILITY_STATEMENTS, PROBLEM_LIST_ITEM, VITAL_SIGNS, DOCREF, SMART_CAPABILITIES,
  PATIENT, CLINICAL, REFERENCED };
