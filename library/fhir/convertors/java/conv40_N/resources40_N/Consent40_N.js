//
// Generated from conv40_N/resources40_N/Consent40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const PROVISION_TYPE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Consent.provision.type";
const DATETIME_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Consent.dateTime";

function opposite(type) {
  if (type == null) {
    return null;
  }
  switch (type) {
    case "deny":
      return "permit";
    case "permit":
      return "deny";
    default:
      return null;
  }
}

function isResourceType(system) {
  return $J.m("http://hl7.org/fhir/resource-types", "equals", system) || $J.m("http://hl7.org/fhir/fhir-types", "equals", system);
}

function convertConsent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Consent');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Consent", "5.0", ["period", "sourceAttachment", "sourceReference", "provision", "grantor", "controller", "policyBasis", "policyText", "regulatoryBasis"], CrossVersionElements40_N.urls("Consent", "6.0", [], DATETIME_EXTENSION_URL)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "period", "policyBasis", "policyText", "regulatoryBasis");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Consent", tgt.getExtension(), "scope", "policy", "policyRule");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertConsentState(src.getStatusElement()), src.fhirType(), "status"));
  }
  CrossVersionElements40_N.keepR4Code(src.getStatusElement(), tgt.getStatusElement(), convertConsentState(tgt.getStatusElement()), CrossVersionElements40_N.url("Consent", "4.0", "status"));
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasPatient()) {
    tgt.setSubject(Reference40_N.convertReference(src.getPatient()));
  }
  if (src.hasDateTime()) {
    tgt.setDateElement(DateTime40_N.convertDateTimeToDate(src.getDateTimeElement()));
    if ($J.m(src.getDateTimeElement().getPrecision(), "compareTo", $J.TemporalPrecisionEnum.DAY) > 0) {
      tgt.addExtension(DATETIME_EXTENSION_URL, DateTime40_N.convertDateTime(src.getDateTimeElement()));
    }
  }
  for (let t of $J.iter(src.getPerformer())) {
    tgt.addGrantee(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getOrganization())) {
    tgt.addManager(Reference40_N.convertReference(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "grantor", "controller");
  if (src.hasSourceAttachment()) {
    tgt.addSourceAttachment(Attachment40_N.convertAttachment(src.getSourceAttachment()));
  }
  if (src.hasSourceReference()) {
    tgt.addSourceReference(Reference40_N.convertReference(src.getSourceReference()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "sourceAttachment", "sourceReference");
  for (let t of $J.iter(src.getVerification())) {
    tgt.addVerification(convertConsentVerificationComponent(t));
  }
  if (src.hasProvision()) {
    let rest = src.getProvision().copy();
    rest.setTypeElement(null);
    if (!$J.m(rest, "isEmpty")) {
      tgt.addProvision(convertprovisionComponent(src.getProvision()));
    }
    if (src.getProvision().hasType()) {
      tgt.setDecisionElement(convertConsentProvisionType(src.getProvision().getTypeElement()));
    }
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "provision");
  return tgt;
}

function convertConsent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Consent');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Consent", "4.0", ["scope", "policy", "policyRule"], DATETIME_EXTENSION_URL));
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "period", "grantor", "controller", "policyBasis", "policyText", "regulatoryBasis");
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Consent", "scope", "policy", "policyRule");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertConsentState(src.getStatusElement()), src.fhirType(), "status"));
  }
  CrossVersionElements40_N.restoreR4Code(tgt.getStatusElement(), CrossVersionElements40_N.url("Consent", "4.0", "status"));
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasSubject()) {
    tgt.setPatient(Reference40_N.convertReference(src.getSubject()));
  }
  if (src.hasExtension(DATETIME_EXTENSION_URL)) {
    tgt.setDateTimeElement(DateTime40_N.convertDateTime($J.cast(src.getExtensionByUrl(DATETIME_EXTENSION_URL).getValue(), 'r6', 'DateTimeType')));
  } else if (src.hasDate()) {
    tgt.setDateTimeElement(DateTime40_N.convertDateToDateTime(src.getDateElement()));
  }
  for (let t of $J.iter(src.getGranteeList())) {
    tgt.addPerformer(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getManagerList())) {
    tgt.addOrganization(Reference40_N.convertReference(t));
  }
  for (let t of $J.iter(src.getSourceAttachmentList())) {
    if (!tgt.hasSource()) {
      tgt.setSource(Attachment40_N.convertAttachment(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Consent", "5.0", "sourceAttachment"), Attachment40_N.convertAttachment(t));
    }
  }
  for (let t of $J.iter(src.getSourceReferenceList())) {
    if (!tgt.hasSource()) {
      tgt.setSource(Reference40_N.convertReference(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Consent", "5.0", "sourceReference"), Reference40_N.convertReference(t));
    }
  }
  for (let t of $J.iter(src.getVerificationList())) {
    tgt.addVerification(convertConsentVerificationComponent(t));
  }
  for (let t of $J.iter(src.getProvisionList())) {
    if (!tgt.hasProvision()) {
      tgt.setProvision(convertprovisionComponent(t, src.hasDecision() ? convertConsentProvisionType(src.getDecisionElement()).getValue() : null));
      if (src.hasDecision()) {
        tgt.getProvision().setTypeElement(convertConsentProvisionType(src.getDecisionElement()));
      }
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Consent", "5.0", "provision"), t));
    }
  }
  if (!tgt.hasProvision() && src.hasDecision()) {
    tgt.getProvision().setTypeElement(convertConsentProvisionType(src.getDecisionElement()));
  }
  return tgt;
}

function convertConsent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Consent'))) {
    return convertConsent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Consent'))) {
    return convertConsent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConsent for ' + $J.describeArgs(a));
}
function convertConsentState$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Consent.ConsentState');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "proposed":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "rejected":
        tgt.setValue("inactive");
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

function convertConsentState$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Consent.ConsentState');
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

function convertConsentState(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertConsentState$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertConsentState$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConsentState for ' + $J.describeArgs(a));
}
function convertConsentVerificationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Consent.verification');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Consent.verification", "5.0", ["verifiedBy"], CrossVersionElements40_N.urls("Consent.verification", "6.0", ["type", "date"])));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Consent.verification", "5.0", "verifiedBy");
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Consent.verification", "6.0", "type");
  if (src.hasVerified()) {
    tgt.setVerifiedElement(Boolean40_N.convertBoolean(src.getVerifiedElement()));
  }
  if (src.hasVerifiedWith()) {
    tgt.setVerifiedWith(Reference40_N.convertReference(src.getVerifiedWith()));
  }
  if (src.hasVerificationDate()) {
    $J.m(tgt.getDateList(), "add", DateTime40_N.convertDateTime(src.getVerificationDateElement()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Consent.verification", "6.0", "date");
  return tgt;
}

function convertConsentVerificationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Consent.verification');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Consent.verification", tgt.getExtension(), "5.0", "verifiedBy");
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Consent.verification", tgt.getExtension(), "6.0", "type");
  if (src.hasVerified()) {
    tgt.setVerifiedElement(Boolean40_N.convertBoolean(src.getVerifiedElement()));
  }
  if (src.hasVerifiedWith()) {
    tgt.setVerifiedWith(Reference40_N.convertReference(src.getVerifiedWith()));
  }
  for (let t of $J.iter(src.getDateList())) {
    if (!tgt.hasVerificationDate()) {
      tgt.setVerificationDateElement(DateTime40_N.convertDateTime(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Consent.verification", "6.0", "date"), DateTime40_N.convertDateTime(t));
    }
  }
  return tgt;
}

function convertConsentVerificationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Consent.verification'))) {
    return convertConsentVerificationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Consent.verification'))) {
    return convertConsentVerificationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConsentVerificationComponent for ' + $J.describeArgs(a));
}
function convertprovisionComponent$1(src) {
  return convertprovisionComponent(src, null, true);
}

function convertprovisionComponent$2(src, expected, root) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Consent.provision');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if ((!root && src.hasType()) && (((!$J.same(src.getType(), expected)) || src.getTypeElement().hasId()) || src.getTypeElement().hasExtension())) {
    let type = $J.prim('r6', 'code', src.getTypeElement().getValueAsString());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getTypeElement(), type);
    tgt.addModifierExtension(PROVISION_TYPE_EXTENSION_URL, type);
  }
  let childExpected = opposite(src.hasType() ? src.getType() : expected);
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod(src.getPeriod()));
  }
  for (let t of $J.iter(src.getActor())) {
    tgt.addActor(convertprovisionActorComponent(t));
  }
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getSecurityLabel())) {
    tgt.addSecurityLabel(Coding40_N.convertCoding(t));
  }
  for (let t of $J.iter(src.getPurpose())) {
    tgt.addPurpose(Coding40_N.convertCoding(t));
  }
  for (let t of $J.iter(src.getClass_())) {
    if (isResourceType(t.getSystem())) {
      tgt.addResourceType(Coding40_N.convertCoding(t));
    } else {
      tgt.addDocumentType(Coding40_N.convertCoding(t));
    }
  }
  for (let name of $J.iter(["resourceType", "documentType"])) {
    let url = CrossVersionElements40_N.url("Consent.provision", "5.0", name);
    CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Consent.provision", "5.0", name);
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url, "equals", e.getUrl()));
  }
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasDataPeriod()) {
    tgt.setDataPeriod(Period40_N.convertPeriod(src.getDataPeriod()));
  }
  for (let t of $J.iter(src.getData())) {
    tgt.addData(convertprovisionDataComponent(t));
  }
  for (let t of $J.iter(src.getProvision())) {
    tgt.addProvision(convertprovisionComponent(t, childExpected, false));
  }
  return tgt;
}

function convertprovisionComponent$3(src) {
  return convertprovisionComponent(src, null);
}

function convertprovisionComponent$4(src, type) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Consent.provision');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, PROVISION_TYPE_EXTENSION_URL);
  let typeValue = null;
  for (let ext of $J.iter(src.getModifierExtensionList())) {
    if ($J.m(PROVISION_TYPE_EXTENSION_URL, "equals", ext.getUrl()) && ext.hasValue()) {
      type = $J.enumFromCode('org.hl7.fhir.r4.model.Consent.ConsentProvisionType', ext.getValue().primitiveValue());
      typeValue = ext.getValue();
    }
  }
  if (type != null) {
    tgt.setType(type);
  }
  if (typeValue != null) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(typeValue, tgt.getTypeElement());
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod(src.getPeriod()));
  }
  for (let t of $J.iter(src.getActorList())) {
    tgt.addActor(convertprovisionActorComponent(t));
  }
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  for (let t of $J.iter(src.getSecurityLabelList())) {
    tgt.addSecurityLabel(Coding40_N.convertCoding(t));
  }
  for (let t of $J.iter(src.getPurposeList())) {
    tgt.addPurpose(Coding40_N.convertCoding(t));
  }
  if ($J.m(src.getResourceTypeList(), "stream").allMatch((c) => isResourceType(c.getSystem()))) {
    for (let t of $J.iter(src.getResourceTypeList())) {
      tgt.addClass_(Coding40_N.convertCoding(t));
    }
  } else {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "Consent.provision", tgt.getExtension(), "5.0", "resourceType");
  }
  if ($J.m(src.getDocumentTypeList(), "stream").noneMatch((c) => isResourceType(c.getSystem()))) {
    for (let t of $J.iter(src.getDocumentTypeList())) {
      tgt.addClass_(Coding40_N.convertCoding(t));
    }
  } else {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "Consent.provision", tgt.getExtension(), "5.0", "documentType");
  }
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasDataPeriod()) {
    tgt.setDataPeriod(Period40_N.convertPeriod(src.getDataPeriod()));
  }
  for (let t of $J.iter(src.getDataList())) {
    tgt.addData(convertprovisionDataComponent(t));
  }
  for (let t of $J.iter(src.getProvisionList())) {
    tgt.addProvision(convertprovisionComponent(t, opposite(type)));
  }
  return tgt;
}

function convertprovisionComponent(...a) {
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Consent.provision')) && (a[1] == null || typeof a[1] === 'string') && (a[2] == null || typeof a[2] === 'boolean')) {
    return convertprovisionComponent$2(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Consent.provision')) && (a[1] == null || typeof a[1] === 'string')) {
    return convertprovisionComponent$4(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Consent.provision'))) {
    return convertprovisionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Consent.provision'))) {
    return convertprovisionComponent$3(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertprovisionComponent for ' + $J.describeArgs(a));
}
function convertConsentProvisionType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Consent.ConsentProvisionType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "deny":
        tgt.setValue("deny");
        break;
      case "permit":
        tgt.setValue("permit");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConsentProvisionType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Consent.ConsentProvisionType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "deny":
        tgt.setValue("deny");
        break;
      case "permit":
        tgt.setValue("permit");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConsentProvisionType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertConsentProvisionType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertConsentProvisionType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConsentProvisionType for ' + $J.describeArgs(a));
}
function convertprovisionActorComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Consent.provision.actor');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept(src.getRole()));
  }
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference(src.getReference()));
  }
  return tgt;
}

function convertprovisionActorComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Consent.provision.actor');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConcept(src.getRole()));
  }
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference(src.getReference()));
  }
  return tgt;
}

function convertprovisionActorComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Consent.provision.actor'))) {
    return convertprovisionActorComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Consent.provision.actor'))) {
    return convertprovisionActorComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertprovisionActorComponent for ' + $J.describeArgs(a));
}
function convertprovisionDataComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Consent.provision.data');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMeaning()) {
    tgt.setMeaningElement(CrossVersionElements40_N.toR6Code(src.getMeaningElement(), convertConsentDataMeaning(src.getMeaningElement()), src.fhirType(), "meaning"));
  }
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference(src.getReference()));
  }
  return tgt;
}

function convertprovisionDataComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Consent.provision.data');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMeaning()) {
    tgt.setMeaningElement(CrossVersionElements40_N.toR4Code(src.getMeaningElement(), convertConsentDataMeaning(src.getMeaningElement()), src.fhirType(), "meaning"));
  }
  if (src.hasReference()) {
    tgt.setReference(Reference40_N.convertReference(src.getReference()));
  }
  return tgt;
}

function convertprovisionDataComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Consent.provision.data'))) {
    return convertprovisionDataComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Consent.provision.data'))) {
    return convertprovisionDataComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertprovisionDataComponent for ' + $J.describeArgs(a));
}
function convertConsentDataMeaning$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Consent.ConsentDataMeaning');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "related":
        tgt.setValue("related");
        break;
      case "dependents":
        tgt.setValue("dependents");
        break;
      case "authoredby":
        tgt.setValue("authoredby");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConsentDataMeaning$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Consent.ConsentDataMeaning');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "related":
        tgt.setValue("related");
        break;
      case "dependents":
        tgt.setValue("dependents");
        break;
      case "authoredby":
        tgt.setValue("authoredby");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConsentDataMeaning(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertConsentDataMeaning$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertConsentDataMeaning$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConsentDataMeaning for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  PROVISION_TYPE_EXTENSION_URL,
  DATETIME_EXTENSION_URL,
  opposite,
  isResourceType,
  convertConsent,
  convertConsentState,
  convertConsentVerificationComponent,
  convertprovisionComponent,
  convertConsentProvisionType,
  convertprovisionActorComponent,
  convertprovisionDataComponent,
  convertConsentDataMeaning
});
