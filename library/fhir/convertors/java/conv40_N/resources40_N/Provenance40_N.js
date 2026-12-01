//
// Generated from conv40_N/resources40_N/Provenance40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const Signature40_N = require('../datatypes40_N/general40_N/Signature40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');


function convertProvenance$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Provenance');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Provenance", "5.0", ["basedOn", "patient", "encounter"], CrossVersionElements40_N.urls("Provenance", "6.0", ["why"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "basedOn", "patient", "encounter");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "why");
  for (let t of $J.iter(src.getTarget())) {
    tgt.addTarget(Reference40_N.convertReference$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "occurred", tgt, tgt.getExtension());
  if (src.hasRecorded()) {
    tgt.setRecordedElement(Instant40_N.convertInstant$1(src.getRecordedElement()));
  }
  for (let t of $J.iter(src.getPolicy())) {
    $J.m(tgt.getPolicyList(), "add", Uri40_N.convertUri$1(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  for (let t of $J.iter(src.getReason())) {
    tgt.addAuthorization(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasActivity()) {
    tgt.setActivity(CodeableConcept40_N.convertCodeableConcept$1(src.getActivity()));
  }
  for (let t of $J.iter(src.getAgent())) {
    tgt.addAgent(convertProvenanceAgentComponent$1(t));
  }
  for (let t of $J.iter(src.getEntity())) {
    tgt.addEntity(convertProvenanceEntityComponent$1(t));
  }
  for (let t of $J.iter(src.getSignature())) {
    tgt.addSignature(Signature40_N.convertSignature$1(t));
  }
  return tgt;
}

function convertProvenance$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Provenance');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "basedOn", "patient", "encounter");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "why");
  for (let t of $J.iter(src.getTargetList())) {
    tgt.addTarget(Reference40_N.convertReference$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "occurred", tgt, tgt.getExtension());
  if (src.hasRecorded()) {
    tgt.setRecordedElement(Instant40_N.convertInstant$2(src.getRecordedElement()));
  }
  for (let t of $J.iter(src.getPolicyList())) {
    $J.m(tgt.getPolicy(), "add", Uri40_N.convertUri$2(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  for (let t of $J.iter(src.getAuthorizationList())) {
    tgt.addReason(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasActivity()) {
    tgt.setActivity(CodeableConcept40_N.convertCodeableConcept$2(src.getActivity()));
  }
  for (let t of $J.iter(src.getAgentList())) {
    tgt.addAgent(convertProvenanceAgentComponent$2(t));
  }
  for (let t of $J.iter(src.getEntityList())) {
    tgt.addEntity(convertProvenanceEntityComponent$2(t));
  }
  for (let t of $J.iter(src.getSignatureList())) {
    tgt.addSignature(Signature40_N.convertSignature$2(t));
  }
  return tgt;
}

function convertProvenance(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Provenance'))) {
    return convertProvenance$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Provenance'))) {
    return convertProvenance$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProvenance for ' + $J.describeArgs(a));
}
function convertProvenanceAgentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Provenance.agent');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  for (let t of $J.iter(src.getRole())) {
    tgt.addRole(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasWho()) {
    tgt.setWho(Reference40_N.convertReference$1(src.getWho()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$1(src.getOnBehalfOf()));
  }
  return tgt;
}

function convertProvenanceAgentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Provenance.agent');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  for (let t of $J.iter(src.getRoleList())) {
    tgt.addRole(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasWho()) {
    tgt.setWho(Reference40_N.convertReference$2(src.getWho()));
  }
  if (src.hasOnBehalfOf()) {
    tgt.setOnBehalfOf(Reference40_N.convertReference$2(src.getOnBehalfOf()));
  }
  return tgt;
}

function convertProvenanceAgentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Provenance.agent'))) {
    return convertProvenanceAgentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Provenance.agent'))) {
    return convertProvenanceAgentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProvenanceAgentComponent for ' + $J.describeArgs(a));
}
function convertProvenanceEntityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Provenance.entity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRole()) {
    tgt.setRoleElement(CrossVersionElements40_N.toR6Code(src.getRoleElement(), convertProvenanceEntityRole$1(src.getRoleElement()), src.fhirType(), "role"));
  }
  if (src.hasWhat()) {
    tgt.setWhat(Reference40_N.convertReference$1(src.getWhat()));
  }
  for (let t of $J.iter(src.getAgent())) {
    tgt.addAgent(convertProvenanceAgentComponent$1(t));
  }
  return tgt;
}

function convertProvenanceEntityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Provenance.entity');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRole()) {
    tgt.setRoleElement(CrossVersionElements40_N.toR4Code(src.getRoleElement(), convertProvenanceEntityRole$2(src.getRoleElement()), src.fhirType(), "role"));
  }
  if (src.hasWhat()) {
    tgt.setWhat(Reference40_N.convertReference$2(src.getWhat()));
  }
  for (let t of $J.iter(src.getAgentList())) {
    tgt.addAgent(convertProvenanceAgentComponent$2(t));
  }
  return tgt;
}

function convertProvenanceEntityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Provenance.entity'))) {
    return convertProvenanceEntityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Provenance.entity'))) {
    return convertProvenanceEntityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProvenanceEntityComponent for ' + $J.describeArgs(a));
}
function convertProvenanceEntityRole$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Provenance.ProvenanceEntityRole');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "derivation":
        tgt.setValue("instantiates");
        break;
      case "revision":
        tgt.setValue("revision");
        break;
      case "quotation":
        tgt.setValue("quotation");
        break;
      case "source":
        tgt.setValue("source");
        break;
      case "removal":
        tgt.setValue("removal");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertProvenanceEntityRole$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Provenance.ProvenanceEntityRole');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instantiates":
        tgt.setValue("derivation");
        break;
      case "revision":
        tgt.setValue("revision");
        break;
      case "quotation":
        tgt.setValue("quotation");
        break;
      case "source":
        tgt.setValue("source");
        break;
      case "removal":
        tgt.setValue("removal");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertProvenanceEntityRole(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertProvenanceEntityRole$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertProvenanceEntityRole$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertProvenanceEntityRole for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertProvenance,
  convertProvenance$1,
  convertProvenance$2,
  convertProvenanceAgentComponent,
  convertProvenanceAgentComponent$1,
  convertProvenanceAgentComponent$2,
  convertProvenanceEntityComponent,
  convertProvenanceEntityComponent$1,
  convertProvenanceEntityComponent$2,
  convertProvenanceEntityRole,
  convertProvenanceEntityRole$1,
  convertProvenanceEntityRole$2
});
