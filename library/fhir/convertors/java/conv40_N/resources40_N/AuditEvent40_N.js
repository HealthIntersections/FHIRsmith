//
// Generated from conv40_N/resources40_N/AuditEvent40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Base64Binary40_N = require('../datatypes40_N/primitive40_N/Base64Binary40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');

const OUTCOME_SYSTEM = "http://terminology.hl7.org/CodeSystem/audit-event-outcome";
const OUTCOME_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.outcome";
const OCCURRED_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.occurred";
const NETWORK_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.agent.network";
const NETWORK_TYPE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-AuditEvent.agent.network.type";
const SITE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.source.site";

function isR4Outcome(src) {
  let c = src.getCode();
  if (((src.hasId() || src.hasExtension()) || src.hasModifierExtension()) || ($J.m(src.getDetailList(), "size") > 1)) {
    return false;
  }
  if (src.hasCode() && Coding40_N.hasMoreThanCode(c, OUTCOME_SYSTEM)) {
    return false;
  }
  if (src.hasDetail()) {
    let d = src.getDetailFirstRep();
    if ((d.hasCoding() || d.hasId()) || d.hasExtension()) {
      return false;
    }
  }
  return true;
}

function convertAuditEvent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AuditEvent');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("AuditEvent", "5.0", ["severity", "basedOn", "patient", "encounter"], CrossVersionElements40_N.urls("AuditEvent", "6.0", [], OUTCOME_EXTENSION_URL, OCCURRED_EXTENSION_URL)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "severity", "basedOn", "patient", "encounter");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodingToCodeableConcept(src.getType(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.type"));
  }
  for (let t of $J.iter(src.getSubtype())) {
    tgt.addSubtype(CodeableConcept40_N.convertCodingToCodeableConcept(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.subtype"));
  }
  if (src.hasAction()) {
    tgt.setActionElement(CrossVersionElements40_N.toR6Code(src.getActionElement(), convertAuditEventAction$1(src.getActionElement()), src.fhirType(), "action"));
  }
  if (src.hasPeriod()) {
    tgt.setOccurred(Period40_N.convertPeriod$1(src.getPeriod()));
  } else if (src.hasExtension(OCCURRED_EXTENSION_URL)) {
    tgt.setOccurred($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(OCCURRED_EXTENSION_URL).getValue()));
  }
  if (src.hasRecorded()) {
    tgt.setRecordedElement(Instant40_N.convertInstant$1(src.getRecordedElement()));
  }
  if (src.hasExtension(OUTCOME_EXTENSION_URL)) {
    CrossVersionDatatype40_N.populateDatatype(src.getExtensionByUrl(OUTCOME_EXTENSION_URL), tgt.getOutcome());
  } else {
    if (src.hasOutcome()) {
      tgt.getOutcome().getCode().setSystem(OUTCOME_SYSTEM).setCode($J.m(src.getOutcome(), "toCode"));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getOutcomeElement(), tgt.getOutcome().getCode().getCodeElement());
    }
    if (src.hasOutcomeDesc()) {
      tgt.getOutcome().getDetailFirstRep().setTextElement(String40_N.convertString$1(src.getOutcomeDescElement()));
    }
  }
  for (let t of $J.iter(src.getPurposeOfEvent())) {
    tgt.addAuthorization(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getAgent())) {
    tgt.addAgent(convertAuditEventAgentComponent$1(t));
  }
  if (src.hasSource()) {
    tgt.setSource(convertAuditEventSourceComponent$1(src.getSource()));
  }
  for (let t of $J.iter(src.getEntity())) {
    tgt.addEntity(convertAuditEventEntityComponent$1(t));
  }
  return tgt;
}

function convertAuditEvent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AuditEvent');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "severity", "basedOn", "patient", "encounter");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConceptToCoding(src.getType(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.type"));
  }
  for (let t of $J.iter(src.getSubtypeList())) {
    tgt.addSubtype(CodeableConcept40_N.convertCodeableConceptToCoding(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.subtype"));
  }
  if (src.hasAction()) {
    tgt.setActionElement(CrossVersionElements40_N.toR4Code(src.getActionElement(), convertAuditEventAction$2(src.getActionElement()), src.fhirType(), "action"));
  }
  if (src.hasOccurredPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getOccurredPeriod()));
  } else if (src.hasOccurred()) {
    tgt.addExtension(OCCURRED_EXTENSION_URL, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getOccurred()));
  }
  if (src.hasRecorded()) {
    tgt.setRecordedElement(Instant40_N.convertInstant$2(src.getRecordedElement()));
  }
  if (src.hasOutcome()) {
    let r4Code = $J.m(OUTCOME_SYSTEM, "equals", src.getOutcome().getCode().getSystem()) && Utilities40_N.canHoldR4(tgt.getOutcomeElement(), src.getOutcome().getCode().getCode());
    if (r4Code) {
      tgt.getOutcomeElement().setValueAsString(src.getOutcome().getCode().getCode());
      if (src.getOutcome().getCode().hasCodeElement()) {
        $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getOutcome().getCode().getCodeElement(), tgt.getOutcomeElement());
      }
    }
    if (src.getOutcome().hasDetail() && src.getOutcome().getDetailFirstRep().hasText()) {
      tgt.setOutcomeDescElement(String40_N.convertString$2(src.getOutcome().getDetailFirstRep().getTextElement()));
    }
    if (!isR4Outcome(src.getOutcome()) || (src.getOutcome().getCode().hasCode() && !r4Code)) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(OUTCOME_EXTENSION_URL, src.getOutcome()));
    }
  }
  for (let t of $J.iter(src.getAuthorizationList())) {
    tgt.addPurposeOfEvent(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getAgentList())) {
    tgt.addAgent(convertAuditEventAgentComponent$2(t));
  }
  if (src.hasSource()) {
    tgt.setSource(convertAuditEventSourceComponent$2(src.getSource()));
  }
  for (let t of $J.iter(src.getEntityList())) {
    tgt.addEntity(convertAuditEventEntityComponent$2(t));
  }
  return tgt;
}

function convertAuditEvent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AuditEvent'))) {
    return convertAuditEvent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AuditEvent'))) {
    return convertAuditEvent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAuditEvent for ' + $J.describeArgs(a));
}
function convertAuditEventAction$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.AuditEvent.AuditEventAction');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "C":
        tgt.setValue("C");
        break;
      case "R":
        tgt.setValue("R");
        break;
      case "U":
        tgt.setValue("U");
        break;
      case "D":
        tgt.setValue("D");
        break;
      case "E":
        tgt.setValue("E");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAuditEventAction$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.AuditEvent.AuditEventAction');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "C":
        tgt.setValue("C");
        break;
      case "R":
        tgt.setValue("R");
        break;
      case "U":
        tgt.setValue("U");
        break;
      case "D":
        tgt.setValue("D");
        break;
      case "E":
        tgt.setValue("E");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAuditEventAction(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAuditEventAction$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAuditEventAction$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAuditEventAction for ' + $J.describeArgs(a));
}
function convertAuditEventAgentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AuditEvent.agent');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("AuditEvent.agent", "4.0", ["altId", "name", "media"], NETWORK_TYPE_EXTENSION_URL));
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  for (let t of $J.iter(src.getRole())) {
    tgt.addRole(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasWho()) {
    tgt.setWho(Reference40_N.convertReference$1(src.getWho()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "AuditEvent.agent", tgt.getExtension(), "altId", "name", "media");
  if (src.hasRequestor()) {
    tgt.setRequestorElement(Boolean40_N.convertBoolean$1(src.getRequestorElement()));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  for (let t of $J.iter(src.getPolicy())) {
    $J.m(tgt.getPolicyList(), "add", Uri40_N.convertUri$1(t));
  }
  if (src.hasNetwork()) {
    if (src.getNetwork().hasExtension(NETWORK_EXTENSION_URL)) {
      tgt.setNetwork($J.context('40_N').getVersionConvertor_40_N().convertType(src.getNetwork().getExtensionByUrl(NETWORK_EXTENSION_URL).getValue()));
    } else if (src.getNetwork().hasAddress()) {
      let address = (src.getNetwork().getType() === "5") ? $J.prim('r6', 'uri', src.getNetwork().getAddress()) : $J.prim('r6', 'string', src.getNetwork().getAddress());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getNetwork().getAddressElement(), address);
      tgt.setNetwork(address);
    }
    if (src.getNetwork().hasType() && ((((src.getNetwork().getType() !== "5") || !src.getNetwork().hasAddress()) || src.getNetwork().getTypeElement().hasId()) || src.getNetwork().getTypeElement().hasExtension())) {
      let type = $J.prim('r6', 'code', src.getNetwork().getTypeElement().getValueAsString());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getNetwork().getTypeElement(), type);
      tgt.addExtension(NETWORK_TYPE_EXTENSION_URL, type);
    }
  }
  for (let t of $J.iter(src.getPurposeOfUse())) {
    tgt.addAuthorization(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  return tgt;
}

function convertAuditEventAgentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AuditEvent.agent');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("AuditEvent.agent", "4.0", ["altId", "name", "media"], NETWORK_TYPE_EXTENSION_URL));
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  for (let t of $J.iter(src.getRoleList())) {
    tgt.addRole(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasWho()) {
    tgt.setWho(Reference40_N.convertReference$2(src.getWho()));
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "AuditEvent.agent", "altId", "name", "media");
  if (src.hasRequestor()) {
    tgt.setRequestorElement(Boolean40_N.convertBoolean$2(src.getRequestorElement()));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  for (let t of $J.iter(src.getPolicyList())) {
    $J.m(tgt.getPolicy(), "add", Uri40_N.convertUri$2(t));
  }
  if (src.hasNetworkStringType() || src.hasNetworkUriType()) {
    tgt.getNetwork().setAddress(src.getNetwork().primitiveValue());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getNetwork(), tgt.getNetwork().getAddressElement());
    if (src.hasExtension(NETWORK_TYPE_EXTENSION_URL)) {
      tgt.getNetwork().getTypeElement().setValueAsString(src.getExtensionByUrl(NETWORK_TYPE_EXTENSION_URL).getValue().primitiveValue());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(NETWORK_TYPE_EXTENSION_URL).getValue(), tgt.getNetwork().getTypeElement());
    } else if (src.hasNetworkUriType()) {
      tgt.getNetwork().setType("5");
    }
  } else if (src.hasNetwork()) {
    tgt.getNetwork().addExtension(NETWORK_EXTENSION_URL, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getNetwork()));
  }
  if ((!src.hasNetworkStringType() && !src.hasNetworkUriType()) && src.hasExtension(NETWORK_TYPE_EXTENSION_URL)) {
    tgt.getNetwork().getTypeElement().setValueAsString(src.getExtensionByUrl(NETWORK_TYPE_EXTENSION_URL).getValue().primitiveValue());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(NETWORK_TYPE_EXTENSION_URL).getValue(), tgt.getNetwork().getTypeElement());
  }
  for (let t of $J.iter(src.getAuthorizationList())) {
    tgt.addPurposeOfUse(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  return tgt;
}

function convertAuditEventAgentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AuditEvent.agent'))) {
    return convertAuditEventAgentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AuditEvent.agent'))) {
    return convertAuditEventAgentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAuditEventAgentComponent for ' + $J.describeArgs(a));
}
function convertAuditEventSourceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AuditEvent.source');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSite()) {
    if (src.getSiteElement().hasExtension(SITE_EXTENSION_URL)) {
      tgt.setSite(Reference40_N.convertReference$1($J.cast(src.getSiteElement().getExtensionByUrl(SITE_EXTENSION_URL).getValue(), 'r4', 'Reference')));
    } else {
      tgt.getSite().setDisplayElement(String40_N.convertString$1(src.getSiteElement()));
    }
  }
  if (src.hasObserver()) {
    tgt.setObserver(Reference40_N.convertReference$1(src.getObserver()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(CodeableConcept40_N.convertCodingToCodeableConcept(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.source.type"));
  }
  return tgt;
}

function convertAuditEventSourceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AuditEvent.source');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSite()) {
    if (src.getSite().hasDisplayElement()) {
      tgt.setSiteElement(String40_N.convertString$2(src.getSite().getDisplayElement()));
    }
    let r = src.getSite();
    if (((((r.hasReference() || r.hasIdentifier()) || r.hasType()) || r.hasId()) || r.hasExtension()) || !r.hasDisplay()) {
      tgt.getSiteElement().addExtension(SITE_EXTENSION_URL, Reference40_N.convertReference$2(r));
    }
  }
  if (src.hasObserver()) {
    tgt.setObserver(Reference40_N.convertReference$2(src.getObserver()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(CodeableConcept40_N.convertCodeableConceptToCoding(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.source.type"));
  }
  return tgt;
}

function convertAuditEventSourceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AuditEvent.source'))) {
    return convertAuditEventSourceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AuditEvent.source'))) {
    return convertAuditEventSourceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAuditEventSourceComponent for ' + $J.describeArgs(a));
}
function convertAuditEventEntityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AuditEvent.entity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("AuditEvent.entity", "5.0", ["agent"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "AuditEvent.entity", "5.0", "agent");
  if (src.hasWhat()) {
    tgt.setWhat(Reference40_N.convertReference$1(src.getWhat()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "AuditEvent.entity", tgt.getExtension(), "type", "lifecycle", "name");
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodingToCodeableConcept(src.getRole(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.entity.role"));
  }
  for (let t of $J.iter(src.getSecurityLabel())) {
    tgt.addSecurityLabel(CodeableConcept40_N.convertCodingToCodeableConcept(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.entity.securityLabel"));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasQuery()) {
    tgt.setQueryElement(Base64Binary40_N.convertBase64Binary$1(src.getQueryElement()));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail(convertAuditEventEntityDetailComponent$1(t));
  }
  return tgt;
}

function convertAuditEventEntityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AuditEvent.entity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("AuditEvent.entity", "4.0", ["type", "lifecycle", "name"]));
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "AuditEvent.entity", tgt.getExtension(), "5.0", "agent");
  if (src.hasWhat()) {
    tgt.setWhat(Reference40_N.convertReference$2(src.getWhat()));
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "AuditEvent.entity", "type", "lifecycle", "name");
  if (src.hasRole()) {
    tgt.setRole(CodeableConcept40_N.convertCodeableConceptToCoding(src.getRole(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.entity.role"));
  }
  for (let t of $J.iter(src.getSecurityLabelList())) {
    tgt.addSecurityLabel(CodeableConcept40_N.convertCodeableConceptToCoding(t, "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.entity.securityLabel"));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasQuery()) {
    tgt.setQueryElement(Base64Binary40_N.convertBase64Binary$2(src.getQueryElement()));
  }
  for (let t of $J.iter(src.getDetailList())) {
    tgt.addDetail(convertAuditEventEntityDetailComponent$2(t));
  }
  return tgt;
}

function convertAuditEventEntityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AuditEvent.entity'))) {
    return convertAuditEventEntityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AuditEvent.entity'))) {
    return convertAuditEventEntityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAuditEventEntityComponent for ' + $J.describeArgs(a));
}
function convertAuditEventEntityDetailComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'AuditEvent.entity.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertStringToCodeableConcept(src.getTypeElement(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.entity.detail.type"));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertAuditEventEntityDetailComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'AuditEvent.entity.detail');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CodeableConcept40_N.convertCodeableConceptToString(src.getType(), "http://hl7.org/fhir/5.0/StructureDefinition/extension-AuditEvent.entity.detail.type"));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertAuditEventEntityDetailComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'AuditEvent.entity.detail'))) {
    return convertAuditEventEntityDetailComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'AuditEvent.entity.detail'))) {
    return convertAuditEventEntityDetailComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAuditEventEntityDetailComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  OUTCOME_SYSTEM,
  OUTCOME_EXTENSION_URL,
  OCCURRED_EXTENSION_URL,
  NETWORK_EXTENSION_URL,
  NETWORK_TYPE_EXTENSION_URL,
  SITE_EXTENSION_URL,
  isR4Outcome,
  convertAuditEvent,
  convertAuditEvent$1,
  convertAuditEvent$2,
  convertAuditEventAction,
  convertAuditEventAction$1,
  convertAuditEventAction$2,
  convertAuditEventAgentComponent,
  convertAuditEventAgentComponent$1,
  convertAuditEventAgentComponent$2,
  convertAuditEventSourceComponent,
  convertAuditEventSourceComponent$1,
  convertAuditEventSourceComponent$2,
  convertAuditEventEntityComponent,
  convertAuditEventEntityComponent$1,
  convertAuditEventEntityComponent$2,
  convertAuditEventEntityDetailComponent,
  convertAuditEventEntityDetailComponent$1,
  convertAuditEventEntityDetailComponent$2
});
