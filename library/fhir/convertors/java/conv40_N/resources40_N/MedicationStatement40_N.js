//
// Generated from conv40_N/resources40_N/MedicationStatement40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const DosageDetails40_N = require('../datatypes40_N/special40_N/DosageDetails40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertMedicationStatement$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MedicationStatement');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "MedicationStatement", tgt.getExtension(), "basedOn", "statusReason");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationStatement", "5.0", ["relatedClinicalInformation", "adherence"], CrossVersionElements40_N.urls("MedicationStatement", "6.0", ["author"], CrossVersionElements40_N.url("MedicationStatement", "5.0", "category"), CrossVersionElements40_N.url("MedicationStatement", "5.0", "informationSource"), VersionConvertorConstants.EXT_MED_STAT_STATUS_5)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "relatedClinicalInformation", "adherence");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "author");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  if (src.hasPrimitiveExtension(VersionConvertorConstants.EXT_MED_STAT_STATUS_5)) {
    if (src.hasStatus()) {
      tgt.setStatusElement(convertMedicationStatementStatus$1(src.getStatusElement()));
    }
    tgt.setStatus($J.enumFromCode('org.hl7.fhir.model.core.MedicationStatement.MedicationStatementStatusCodes', src.getExtensionString(VersionConvertorConstants.EXT_MED_STAT_STATUS_5)));
  } else if (src.hasStatus()) {
    tgt.addExtension($J.construct('r6', 'Extension', null, VersionConvertorConstants.EXT_MED_STAT_STATUS_4, $J.prim('r6', 'code', $J.m(src.getStatus(), "toCode"))));
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertMedicationStatementStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasCategory()) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "category");
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertChoiceToCodeableReference(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasContext()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getContext()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "effective", tgt, tgt.getExtension());
  if (src.hasDateAsserted()) {
    tgt.setDateAssertedElement(DateTime40_N.convertDateTime$1(src.getDateAssertedElement()));
  }
  if (src.hasInformationSource()) {
    tgt.addInformationSource(Reference40_N.convertReference$1(src.getInformationSource()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "informationSource");
  for (let t of $J.iter(src.getDerivedFrom())) {
    tgt.addDerivedFrom(Reference40_N.convertReference$1(t));
  }
  CodeableConcept40_N.convertReasonsToR6(src.getReasonCode(), src.getReasonReference(), tgt.getReasonList());
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  DosageDetails40_N.convertDosages(src.getDosage(), src.getExtension(), tgt.getExtension(), "MedicationStatement.dosage", tgt.getDosage());
  return tgt;
}

function convertMedicationStatement$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MedicationStatement');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("MedicationStatement", "4.0", ["basedOn", "statusReason"], VersionConvertorConstants.EXT_MED_STAT_STATUS_4));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "MedicationStatement", "basedOn", "statusReason");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "relatedClinicalInformation", "adherence");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "author");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  if (src.hasPrimitiveExtension(VersionConvertorConstants.EXT_MED_STAT_STATUS_4)) {
    if (src.hasStatus()) {
      tgt.setStatusElement(convertMedicationStatementStatus$2(src.getStatusElement()));
    }
    tgt.setStatus($J.enumFromCode('org.hl7.fhir.r4.model.MedicationStatement.MedicationStatementStatus', src.getExtensionString(VersionConvertorConstants.EXT_MED_STAT_STATUS_4)));
  } else if (src.hasStatus()) {
    tgt.addExtension($J.construct('r4', 'Extension', null, VersionConvertorConstants.EXT_MED_STAT_STATUS_5, $J.prim('r4', 'code', $J.m(src.getStatus(), "toCode"))));
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertMedicationStatementStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    if (!tgt.hasCategory()) {
      tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationStatement", "5.0", "category"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  if (src.hasMedication()) {
    tgt.setMedication(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getMedication()));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasEncounter()) {
    tgt.setContext(Reference40_N.convertReference$2(src.getEncounter()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "effective", tgt, tgt.getExtension());
  if (src.hasDateAsserted()) {
    tgt.setDateAssertedElement(DateTime40_N.convertDateTime$2(src.getDateAssertedElement()));
  }
  for (let t of $J.iter(src.getInformationSourceList())) {
    if (!tgt.hasInformationSource()) {
      tgt.setInformationSource(Reference40_N.convertReference$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("MedicationStatement", "5.0", "informationSource"), Reference40_N.convertReference$2(t));
    }
  }
  for (let t of $J.iter(src.getDerivedFromList())) {
    tgt.addDerivedFrom(Reference40_N.convertReference$2(t));
  }
  CodeableConcept40_N.convertReasonsToR4(src.getReasonList(), tgt.getReasonCode(), tgt.getReasonReference());
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  if (src.hasDosage()) {
    DosageDetails40_N.convertDosageDetails(src.getDosage(), "MedicationStatement.dosage", tgt.getDosage(), tgt.getExtension());
  }
  return tgt;
}

function convertMedicationStatement(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MedicationStatement'))) {
    return convertMedicationStatement$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MedicationStatement'))) {
    return convertMedicationStatement$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationStatement for ' + $J.describeArgs(a));
}
function convertMedicationStatementStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MedicationStatement.MedicationStatementStatusCodes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("recorded");
        break;
      case "completed":
        tgt.setValue("recorded");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "intended":
        tgt.setValue("recorded");
        break;
      case "stopped":
        tgt.setValue("recorded");
        break;
      case "on-hold":
        tgt.setValue("recorded");
        break;
      case "unknown":
        tgt.setValue("recorded");
        break;
      case "not-taken":
        tgt.setValue("recorded");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMedicationStatementStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MedicationStatement.MedicationStatementStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "recorded":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "draft":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertMedicationStatementStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertMedicationStatementStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertMedicationStatementStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMedicationStatementStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertMedicationStatement,
  convertMedicationStatement$1,
  convertMedicationStatement$2,
  convertMedicationStatementStatus,
  convertMedicationStatementStatus$1,
  convertMedicationStatementStatus$2
});
