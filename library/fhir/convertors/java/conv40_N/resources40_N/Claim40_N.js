//
// Generated from conv40_N/resources40_N/Claim40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Decimal40_N = require('../datatypes40_N/primitive40_N/Decimal40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Money40_N = require('../datatypes40_N/general40_N/Money40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const PositiveInt40_N = require('../datatypes40_N/primitive40_N/PositiveInt40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const SimpleQuantity40_N = require('../datatypes40_N/general40_N/SimpleQuantity40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertClaim$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Claim", "5.0", ["traceNumber", "encounter", "diagnosisRelatedGroup", "event", "patientPaid"], CrossVersionElements40_N.urls("Claim", "6.0", ["statusReason"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "encounter", "diagnosisRelatedGroup", "event", "patientPaid");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertClaimStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasSubType()) {
    tgt.setSubType(CodeableConcept40_N.convertCodeableConcept$1(src.getSubType()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR6Code(src.getUseElement(), convertUse$1(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasPatient()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getPatient()));
  }
  if (src.hasBillablePeriod()) {
    tgt.setBillablePeriod(Period40_N.convertPeriod$1(src.getBillablePeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$1(src.getCreatedElement()));
  }
  if (src.hasEnterer()) {
    tgt.setEnterer(Reference40_N.convertReference$1(src.getEnterer()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$1(src.getInsurer()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$1(src.getPriority()));
  }
  if (src.hasFundsReserve()) {
    tgt.setFundsReserve(CodeableConcept40_N.convertCodeableConcept$1(src.getFundsReserve()));
  }
  for (let t of $J.iter(src.getRelated())) {
    tgt.addRelated(convertRelatedClaimComponent$1(t));
  }
  if (src.hasPrescription()) {
    tgt.setRequest(Reference40_N.convertReference$1(src.getPrescription()));
  }
  if (src.hasOriginalPrescription()) {
    tgt.setOriginalPrescription(Reference40_N.convertReference$1(src.getOriginalPrescription()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(convertPayeeComponent$1(src.getPayee()));
  }
  if (src.hasReferral()) {
    tgt.setReferral(Reference40_N.convertReference$1(src.getReferral()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$1(src.getFacility()));
  }
  for (let t of $J.iter(src.getCareTeam())) {
    tgt.addCareTeam(convertCareTeamComponent$1(t));
  }
  for (let t of $J.iter(src.getSupportingInfo())) {
    tgt.addSupportingInfo(convertSupportingInformationComponent$1(t));
  }
  for (let t of $J.iter(src.getDiagnosis())) {
    tgt.addDiagnosis(convertDiagnosisComponent$1(t));
  }
  for (let t of $J.iter(src.getProcedure())) {
    tgt.addProcedure(convertProcedureComponent$1(t));
  }
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(convertInsuranceComponent$1(t));
  }
  if (src.hasAccident()) {
    tgt.setAccident(convertAccidentComponent$1(src.getAccident()));
  }
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertItemComponent$1(t));
  }
  if (src.hasTotal()) {
    tgt.setTotal(Money40_N.convertMoney$1(src.getTotal()));
  }
  return tgt;
}

function convertClaim$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "encounter", "diagnosisRelatedGroup", "event", "patientPaid");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "statusReason");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertClaimStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasSubType()) {
    tgt.setSubType(CodeableConcept40_N.convertCodeableConcept$2(src.getSubType()));
  }
  if (src.hasUse()) {
    tgt.setUseElement(CrossVersionElements40_N.toR4Code(src.getUseElement(), convertUse$2(src.getUseElement()), src.fhirType(), "use"));
  }
  if (src.hasSubject()) {
    tgt.setPatient(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasBillablePeriod()) {
    tgt.setBillablePeriod(Period40_N.convertPeriod$2(src.getBillablePeriod()));
  }
  if (src.hasCreated()) {
    tgt.setCreatedElement(DateTime40_N.convertDateTime$2(src.getCreatedElement()));
  }
  if (src.hasEnterer()) {
    tgt.setEnterer(Reference40_N.convertReference$2(src.getEnterer()));
  }
  if (src.hasInsurer()) {
    tgt.setInsurer(Reference40_N.convertReference$2(src.getInsurer()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getProvider()));
  }
  if (src.hasPriority()) {
    tgt.setPriority(CodeableConcept40_N.convertCodeableConcept$2(src.getPriority()));
  }
  if (src.hasFundsReserve()) {
    tgt.setFundsReserve(CodeableConcept40_N.convertCodeableConcept$2(src.getFundsReserve()));
  }
  for (let t of $J.iter(src.getRelatedList())) {
    tgt.addRelated(convertRelatedClaimComponent$2(t));
  }
  if (src.hasRequest()) {
    tgt.setPrescription(Reference40_N.convertReference$2(src.getRequest()));
  }
  if (src.hasOriginalPrescription()) {
    tgt.setOriginalPrescription(Reference40_N.convertReference$2(src.getOriginalPrescription()));
  }
  if (src.hasPayee()) {
    tgt.setPayee(convertPayeeComponent$2(src.getPayee()));
  }
  if (src.hasReferral()) {
    tgt.setReferral(Reference40_N.convertReference$2(src.getReferral()));
  }
  if (src.hasFacility()) {
    tgt.setFacility(Reference40_N.convertReference$2(src.getFacility()));
  }
  for (let t of $J.iter(src.getCareTeamList())) {
    tgt.addCareTeam(convertCareTeamComponent$2(t));
  }
  for (let t of $J.iter(src.getSupportingInfoList())) {
    tgt.addSupportingInfo(convertSupportingInformationComponent$2(t));
  }
  for (let t of $J.iter(src.getDiagnosisList())) {
    tgt.addDiagnosis(convertDiagnosisComponent$2(t));
  }
  for (let t of $J.iter(src.getProcedureList())) {
    tgt.addProcedure(convertProcedureComponent$2(t));
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(convertInsuranceComponent$2(t));
  }
  if (src.hasAccident()) {
    tgt.setAccident(convertAccidentComponent$2(src.getAccident()));
  }
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertItemComponent$2(t));
  }
  if (src.hasTotal()) {
    tgt.setTotal(Money40_N.convertMoney$2(src.getTotal()));
  }
  return tgt;
}

function convertClaim(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim'))) {
    return convertClaim$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim'))) {
    return convertClaim$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertClaim for ' + $J.describeArgs(a));
}
function convertClaimStatus$1(src) {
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

function convertClaimStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Claim.ClaimStatus');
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

function convertClaimStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertClaimStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertClaimStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertClaimStatus for ' + $J.describeArgs(a));
}
function convertUse$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.Use');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "claim":
        tgt.setValue("claim");
        break;
      case "preauthorization":
        tgt.setValue("preauthorization");
        break;
      case "predetermination":
        tgt.setValue("predetermination");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertUse$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Claim.Use');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "claim":
        tgt.setValue("claim");
        break;
      case "preauthorization":
        tgt.setValue("preauthorization");
        break;
      case "predetermination":
        tgt.setValue("predetermination");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertUse(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertUse$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertUse$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUse for ' + $J.describeArgs(a));
}
function convertRelatedClaimComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.related');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasClaim()) {
    tgt.setClaim(Reference40_N.convertReference$1(src.getClaim()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$1(src.getRelationship()));
  }
  if (src.hasReference()) {
    tgt.setReference(Identifier40_N.convertIdentifier$1(src.getReference()));
  }
  return tgt;
}

function convertRelatedClaimComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.related');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasClaim()) {
    tgt.setClaim(Reference40_N.convertReference$2(src.getClaim()));
  }
  if (src.hasRelationship()) {
    tgt.setRelationship(CodeableConcept40_N.convertCodeableConcept$2(src.getRelationship()));
  }
  if (src.hasReference()) {
    tgt.setReference(Identifier40_N.convertIdentifier$2(src.getReference()));
  }
  return tgt;
}

function convertRelatedClaimComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.related'))) {
    return convertRelatedClaimComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.related'))) {
    return convertRelatedClaimComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRelatedClaimComponent for ' + $J.describeArgs(a));
}
function convertPayeeComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.payee');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$1(src.getParty()));
  }
  return tgt;
}

function convertPayeeComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.payee');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$2(src.getParty()));
  }
  return tgt;
}

function convertPayeeComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.payee'))) {
    return convertPayeeComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.payee'))) {
    return convertPayeeComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPayeeComponent for ' + $J.describeArgs(a));
}
function convertCareTeamComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.careTeam');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Claim.careTeam", tgt.getExtension(), "responsible");
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$1(src.getProvider()));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept$1(src.getRole()));
  }
  if (src.hasQualification()) {
    tgt.setSpecialty(CodeableConcept40_N.convertCodeableConcept$1(src.getQualification()));
  }
  return tgt;
}

function convertCareTeamComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.careTeam');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Claim.careTeam", "4.0", ["responsible"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Claim.careTeam", "responsible");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasProvider()) {
    tgt.setProvider(Reference40_N.convertReference$2(src.getProvider()));
  }
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept$2(src.getRole()));
  }
  if (src.hasSpecialty()) {
    tgt.setQualification(CodeableConcept40_N.convertCodeableConcept$2(src.getSpecialty()));
  }
  return tgt;
}

function convertCareTeamComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.careTeam'))) {
    return convertCareTeamComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.careTeam'))) {
    return convertCareTeamComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCareTeamComponent for ' + $J.describeArgs(a));
}
function convertSupportingInformationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.supportingInfo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Claim.supportingInfo", "5.0", [], CrossVersionElements40_N.urls("Claim.supportingInfo", "6.0", ["subCategory"], VersionConvertorConstants.EXT_CLAIM_SUPPORTINGINFO_TIMING)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subCategory");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasTimingDateType()) {
    tgt.setTiming(Date40_N.convertDatetoDateTime$1(src.getTimingDateType()));
  } else {
    CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "timing", tgt, tgt.getExtension());
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_CLAIM_SUPPORTINGINFO_TIMING)) {
    tgt.setTiming($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_CLAIM_SUPPORTINGINFO_TIMING).getValue()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$1(src.getReason()));
  }
  return tgt;
}

function convertSupportingInformationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.supportingInfo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "subCategory");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasTiming()) {
    if (($J.isInstance(src.getTiming(), 'r6', 'DateTimeType')) && !$J.m(src.getTiming().primitiveValue(), "contains", "T")) {
      tgt.setTiming(Date40_N.convertDateTimeToDate$1($J.cast(src.getTiming(), 'r6', 'DateTimeType')));
    } else if ($J.isInstance(src.getTiming(), 'r6', 'Period')) {
      tgt.setTiming($J.context('40_N').getVersionConvertor_40_N().convertType(src.getTiming()));
    } else {
      tgt.addExtension(VersionConvertorConstants.EXT_CLAIM_SUPPORTINGINFO_TIMING, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getTiming()));
    }
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$2(src.getReason()));
  }
  return tgt;
}

function convertSupportingInformationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.supportingInfo'))) {
    return convertSupportingInformationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.supportingInfo'))) {
    return convertSupportingInformationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSupportingInformationComponent for ' + $J.describeArgs(a));
}
function convertDiagnosisComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.diagnosis');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Claim.diagnosis", tgt.getExtension(), "packageCode");
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasDiagnosis()) {
    tgt.setDiagnosis(CodeableConcept40_N.convertChoiceToCodeableReference(src.getDiagnosis()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasOnAdmission()) {
    tgt.setOnAdmission(CodeableConcept40_N.convertCodeableConcept$1(src.getOnAdmission()));
  }
  return tgt;
}

function convertDiagnosisComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.diagnosis');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Claim.diagnosis", "4.0", ["packageCode"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Claim.diagnosis", "packageCode");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasDiagnosis()) {
    tgt.setDiagnosis(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getDiagnosis()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasOnAdmission()) {
    tgt.setOnAdmission(CodeableConcept40_N.convertCodeableConcept$2(src.getOnAdmission()));
  }
  return tgt;
}

function convertDiagnosisComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.diagnosis'))) {
    return convertDiagnosisComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.diagnosis'))) {
    return convertDiagnosisComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiagnosisComponent for ' + $J.describeArgs(a));
}
function convertProcedureComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.procedure');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasProcedure()) {
    tgt.setProcedure(CodeableConcept40_N.convertChoiceToCodeableReference(src.getProcedure()));
  }
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertProcedureComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.procedure');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasProcedure()) {
    tgt.setProcedure(CodeableConcept40_N.convertCodeableReferenceToChoice(src.getProcedure()));
  }
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertProcedureComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.procedure'))) {
    return convertProcedureComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.procedure'))) {
    return convertProcedureComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProcedureComponent for ' + $J.describeArgs(a));
}
function convertInsuranceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$1(src.getFocalElement()));
  }
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$1(src.getCoverage()));
  }
  if (src.hasBusinessArrangement()) {
    tgt.setBusinessArrangementElement(String40_N.convertString$1(src.getBusinessArrangementElement()));
  }
  for (let t of $J.iter(src.getPreAuthRef())) {
    $J.m(tgt.getPreAuthRefList(), "add", String40_N.convertString$1(t));
  }
  if (src.hasClaimResponse()) {
    tgt.setClaimResponse(Reference40_N.convertReference$1(src.getClaimResponse()));
  }
  return tgt;
}

function convertInsuranceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.insurance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasFocal()) {
    tgt.setFocalElement(Boolean40_N.convertBoolean$2(src.getFocalElement()));
  }
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifier()));
  }
  if (src.hasCoverage()) {
    tgt.setCoverage(Reference40_N.convertReference$2(src.getCoverage()));
  }
  if (src.hasBusinessArrangement()) {
    tgt.setBusinessArrangementElement(String40_N.convertString$2(src.getBusinessArrangementElement()));
  }
  for (let t of $J.iter(src.getPreAuthRefList())) {
    $J.m(tgt.getPreAuthRef(), "add", String40_N.convertString$2(t));
  }
  if (src.hasClaimResponse()) {
    tgt.setClaimResponse(Reference40_N.convertReference$2(src.getClaimResponse()));
  }
  return tgt;
}

function convertInsuranceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.insurance'))) {
    return convertInsuranceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.insurance'))) {
    return convertInsuranceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertInsuranceComponent for ' + $J.describeArgs(a));
}
function convertAccidentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.accident');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$1(src.getDateElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  return tgt;
}

function convertAccidentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.accident');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDate()) {
    tgt.setDateElement(Date40_N.convertDate$2(src.getDateElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  return tgt;
}

function convertAccidentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.accident'))) {
    return convertAccidentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.accident'))) {
    return convertAccidentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAccidentComponent for ' + $J.describeArgs(a));
}
function convertItemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Claim.item", "5.0", ["traceNumber", "productOrServiceEnd", "request", "patientPaid", "tax"], CrossVersionElements40_N.urls("Claim.item", "6.0", ["subject"], CrossVersionElements40_N.url("Claim.item", "5.0", "bodySite"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "productOrServiceEnd", "request", "patientPaid", "tax");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "subject");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getCareTeamSequence())) {
    $J.m(tgt.getCareTeamSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getDiagnosisSequence())) {
    $J.m(tgt.getDiagnosisSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getProcedureSequence())) {
    $J.m(tgt.getProcedureSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  for (let t of $J.iter(src.getInformationSequence())) {
    $J.m(tgt.getInformationSequenceList(), "add", PositiveInt40_N.convertPositiveInt$1(t));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$1(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$1(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getProgramCode())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$1(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$1(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$1(src.getNet()));
  }
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
  }
  if (src.hasBodySite()) {
    tgt.getBodySiteFirstRep().addSite(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getBodySite()));
  }
  for (let t of $J.iter(src.getSubSite())) {
    tgt.getBodySiteFirstRep().addSubSite(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Claim.item", "5.0", "bodySite");
  for (let t of $J.iter(src.getEncounter())) {
    tgt.addEncounter(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail(convertDetailComponent$1(t));
  }
  return tgt;
}

function convertItemComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "productOrServiceEnd", "request", "patientPaid", "tax");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "subject");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  for (let t of $J.iter(src.getCareTeamSequenceList())) {
    $J.m(tgt.getCareTeamSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getDiagnosisSequenceList())) {
    $J.m(tgt.getDiagnosisSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getProcedureSequenceList())) {
    $J.m(tgt.getProcedureSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  for (let t of $J.iter(src.getInformationSequenceList())) {
    $J.m(tgt.getInformationSequence(), "add", PositiveInt40_N.convertPositiveInt$2(t));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$2(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$2(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getProgramCodeList())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "serviced", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "location", tgt, tgt.getExtension());
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$2(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$2(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$2(src.getNet()));
  }
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
  }
  if ((((($J.m(src.getBodySiteList(), "size") === 1) && ($J.m(src.getBodySiteFirstRep().getSiteList(), "size") <= 1)) && !src.getBodySiteFirstRep().hasId()) && !src.getBodySiteFirstRep().hasExtension()) && !src.getBodySiteFirstRep().hasModifierExtension()) {
    if (src.getBodySiteFirstRep().hasSite()) {
      tgt.setBodySite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getBodySiteFirstRep().getSiteFirstRep()));
    }
    for (let t of $J.iter(src.getBodySiteFirstRep().getSubSiteList())) {
      tgt.addSubSite(CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  } else {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "Claim.item", tgt.getExtension(), "5.0", "bodySite");
  }
  for (let t of $J.iter(src.getEncounterList())) {
    tgt.addEncounter(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getDetailList())) {
    tgt.addDetail(convertDetailComponent$2(t));
  }
  return tgt;
}

function convertItemComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.item'))) {
    return convertItemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.item'))) {
    return convertItemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertItemComponent for ' + $J.describeArgs(a));
}
function convertDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.item.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Claim.item.detail", "5.0", ["traceNumber", "productOrServiceEnd", "patientPaid", "tax"], CrossVersionElements40_N.urls("Claim.item.detail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$1(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$1(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getProgramCode())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$1(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$1(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$1(src.getNet()));
  }
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getSubDetail())) {
    tgt.addSubDetail(convertSubDetailComponent$1(t));
  }
  return tgt;
}

function convertDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.item.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$2(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$2(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getProgramCodeList())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$2(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$2(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$2(src.getNet()));
  }
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getSubDetailList())) {
    tgt.addSubDetail(convertSubDetailComponent$2(t));
  }
  return tgt;
}

function convertDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.item.detail'))) {
    return convertDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.item.detail'))) {
    return convertDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDetailComponent for ' + $J.describeArgs(a));
}
function convertSubDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Claim.item.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Claim.item.detail.subDetail", "5.0", ["traceNumber", "productOrServiceEnd", "patientPaid", "tax"], CrossVersionElements40_N.urls("Claim.item.detail.subDetail", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$1(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$1(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$1(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$1(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifier())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getProgramCode())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$1(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$1(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$1(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$1(src.getNet()));
  }
  for (let t of $J.iter(src.getUdi())) {
    tgt.addUdi(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertSubDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Claim.item.detail.subDetail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "traceNumber", "productOrServiceEnd", "patientPaid", "tax");
  if (src.hasSequence()) {
    tgt.setSequenceElement(PositiveInt40_N.convertPositiveInt$2(src.getSequenceElement()));
  }
  if (src.hasRevenue()) {
    tgt.setRevenue(CodeableConcept40_N.convertCodeableConcept$2(src.getRevenue()));
  }
  if (src.hasCategory()) {
    tgt.setCategory(CodeableConcept40_N.convertCodeableConcept$2(src.getCategory()));
  }
  if (src.hasProductOrService()) {
    tgt.setProductOrService(CodeableConcept40_N.convertCodeableConcept$2(src.getProductOrService()));
  }
  for (let t of $J.iter(src.getModifierList())) {
    tgt.addModifier(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getProgramCodeList())) {
    tgt.addProgramCode(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasQuantity()) {
    tgt.setQuantity(SimpleQuantity40_N.convertSimpleQuantity$2(src.getQuantity()));
  }
  if (src.hasUnitPrice()) {
    tgt.setUnitPrice(Money40_N.convertMoney$2(src.getUnitPrice()));
  }
  if (src.hasFactor()) {
    tgt.setFactorElement(Decimal40_N.convertDecimal$2(src.getFactorElement()));
  }
  if (src.hasNet()) {
    tgt.setNet(Money40_N.convertMoney$2(src.getNet()));
  }
  for (let t of $J.iter(src.getUdiList())) {
    tgt.addUdi(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertSubDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Claim.item.detail.subDetail'))) {
    return convertSubDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Claim.item.detail.subDetail'))) {
    return convertSubDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSubDetailComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertClaim,
  convertClaim$1,
  convertClaim$2,
  convertClaimStatus,
  convertClaimStatus$1,
  convertClaimStatus$2,
  convertUse,
  convertUse$1,
  convertUse$2,
  convertRelatedClaimComponent,
  convertRelatedClaimComponent$1,
  convertRelatedClaimComponent$2,
  convertPayeeComponent,
  convertPayeeComponent$1,
  convertPayeeComponent$2,
  convertCareTeamComponent,
  convertCareTeamComponent$1,
  convertCareTeamComponent$2,
  convertSupportingInformationComponent,
  convertSupportingInformationComponent$1,
  convertSupportingInformationComponent$2,
  convertDiagnosisComponent,
  convertDiagnosisComponent$1,
  convertDiagnosisComponent$2,
  convertProcedureComponent,
  convertProcedureComponent$1,
  convertProcedureComponent$2,
  convertInsuranceComponent,
  convertInsuranceComponent$1,
  convertInsuranceComponent$2,
  convertAccidentComponent,
  convertAccidentComponent$1,
  convertAccidentComponent$2,
  convertItemComponent,
  convertItemComponent$1,
  convertItemComponent$2,
  convertDetailComponent,
  convertDetailComponent$1,
  convertDetailComponent$2,
  convertSubDetailComponent,
  convertSubDetailComponent$1,
  convertSubDetailComponent$2
});
