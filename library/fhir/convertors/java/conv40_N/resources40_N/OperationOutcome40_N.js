//
// Generated from conv40_N/resources40_N/OperationOutcome40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const SEVERITY_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-OperationOutcome.issue.severity";
const TYPE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-OperationOutcome.issue.code";
const ISSUE_LOCATION_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-OperationOutcome.issue.location";

function convertOperationOutcome$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OperationOutcome');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIssue())) {
    tgt.addIssue(convertOperationOutcomeIssueComponent$1(t));
  }
  return tgt;
}

function convertOperationOutcome$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OperationOutcome');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  for (let t of $J.iter(src.getIssueList())) {
    tgt.addIssue(convertOperationOutcomeIssueComponent$2(t));
  }
  return tgt;
}

function convertOperationOutcome(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OperationOutcome'))) {
    return convertOperationOutcome$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OperationOutcome'))) {
    return convertOperationOutcome$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationOutcome for ' + $J.describeArgs(a));
}
function convertOperationOutcomeIssueComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'OperationOutcome.issue');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getLocation())) {
    tgt.addExtension(ISSUE_LOCATION_EXTENSION_URL, String40_N.convertString$1(t));
  }
  if (src.hasSeverity()) {
    tgt.setSeverityElement(CrossVersionElements40_N.toR6Code(src.getSeverityElement(), convertIssueSeverity$1(src.getSeverityElement()), src.fhirType(), "severity"));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR6Code(src.getCodeElement(), convertIssueType$1(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDetails()) {
    tgt.setDetails(CodeableConcept40_N.convertCodeableConcept$1(src.getDetails()));
  }
  if (src.hasDiagnostics()) {
    tgt.setDiagnosticsElement(String40_N.convertString$1(src.getDiagnosticsElement()));
  }
  for (let t of $J.iter(src.getExpression())) {
    $J.m(tgt.getExpressionList(), "add", String40_N.convertString$1(t));
  }
  return tgt;
}

function convertOperationOutcomeIssueComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'OperationOutcome.issue');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, ISSUE_LOCATION_EXTENSION_URL);
  for (let ext of $J.iter(src.getExtensionsByUrl(ISSUE_LOCATION_EXTENSION_URL))) {
    $J.m(tgt.getLocation(), "add", String40_N.convertString$2($J.cast(ext.getValue(), 'r6', 'StringType')));
  }
  if (src.hasSeverity()) {
    tgt.setSeverityElement(CrossVersionElements40_N.toR4Code(src.getSeverityElement(), convertIssueSeverity$2(src.getSeverityElement()), src.fhirType(), "severity"));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR4Code(src.getCodeElement(), convertIssueType$2(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDetails()) {
    tgt.setDetails(CodeableConcept40_N.convertCodeableConcept$2(src.getDetails()));
  }
  if (src.hasDiagnostics()) {
    tgt.setDiagnosticsElement(String40_N.convertString$2(src.getDiagnosticsElement()));
  }
  for (let t of $J.iter(src.getExpressionList())) {
    $J.m(tgt.getExpression(), "add", String40_N.convertString$2(t));
  }
  return tgt;
}

function convertOperationOutcomeIssueComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'OperationOutcome.issue'))) {
    return convertOperationOutcomeIssueComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'OperationOutcome.issue'))) {
    return convertOperationOutcomeIssueComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOperationOutcomeIssueComponent for ' + $J.describeArgs(a));
}
function convertIssueSeverity$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.OperationOutcome.IssueSeverity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, SEVERITY_EXTENSION_URL);
  if (src.hasExtension(SEVERITY_EXTENSION_URL)) {
    tgt.setValueAsString(src.getExtensionString(SEVERITY_EXTENSION_URL));
  } else if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "fatal":
        tgt.setValue("fatal");
        break;
      case "error":
        tgt.setValue("error");
        break;
      case "warning":
        tgt.setValue("warning");
        break;
      case "information":
        tgt.setValue("information");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIssueSeverity$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.OperationOutcome.IssueSeverity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "fatal":
        tgt.setValue("fatal");
        break;
      case "error":
        tgt.setValue("error");
        break;
      case "warning":
        tgt.setValue("warning");
        break;
      case "information":
        tgt.setValue("information");
        break;
      case "success":
        tgt.setValue("information");
        tgt.addExtension(SEVERITY_EXTENSION_URL, $J.prim('r4', 'code', src.getCode()));
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIssueSeverity(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertIssueSeverity$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertIssueSeverity$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertIssueSeverity for ' + $J.describeArgs(a));
}
function convertIssueType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.OperationOutcome.IssueType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, TYPE_EXTENSION_URL);
  if (src.hasExtension(TYPE_EXTENSION_URL)) {
    tgt.setValueAsString(src.getExtensionString(TYPE_EXTENSION_URL));
  } else if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "invalid":
        tgt.setValue("invalid");
        break;
      case "structure":
        tgt.setValue("structure");
        break;
      case "required":
        tgt.setValue("required");
        break;
      case "value":
        tgt.setValue("value");
        break;
      case "invariant":
        tgt.setValue("invariant");
        break;
      case "security":
        tgt.setValue("security");
        break;
      case "login":
        tgt.setValue("login");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      case "expired":
        tgt.setValue("expired");
        break;
      case "forbidden":
        tgt.setValue("forbidden");
        break;
      case "suppressed":
        tgt.setValue("suppressed");
        break;
      case "processing":
        tgt.setValue("processing");
        break;
      case "not-supported":
        tgt.setValue("not-supported");
        break;
      case "duplicate":
        tgt.setValue("duplicate");
        break;
      case "multiple-matches":
        tgt.setValue("multiple-matches");
        break;
      case "not-found":
        tgt.setValue("not-found");
        break;
      case "deleted":
        tgt.setValue("deleted");
        break;
      case "too-long":
        tgt.setValue("too-long");
        break;
      case "code-invalid":
        tgt.setValue("code-invalid");
        break;
      case "extension":
        tgt.setValue("extension");
        break;
      case "too-costly":
        tgt.setValue("too-costly");
        break;
      case "business-rule":
        tgt.setValue("business-rule");
        break;
      case "conflict":
        tgt.setValue("conflict");
        break;
      case "transient":
        tgt.setValue("transient");
        break;
      case "lock-error":
        tgt.setValue("lock-error");
        break;
      case "no-store":
        tgt.setValue("no-store");
        break;
      case "exception":
        tgt.setValue("exception");
        break;
      case "timeout":
        tgt.setValue("timeout");
        break;
      case "incomplete":
        tgt.setValue("incomplete");
        break;
      case "throttled":
        tgt.setValue("throttled");
        break;
      case "informational":
        tgt.setValue("informational");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIssueType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.OperationOutcome.IssueType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "invalid":
        tgt.setValue("invalid");
        break;
      case "structure":
        tgt.setValue("structure");
        break;
      case "required":
        tgt.setValue("required");
        break;
      case "value":
        tgt.setValue("value");
        break;
      case "invariant":
        tgt.setValue("invariant");
        break;
      case "security":
        tgt.setValue("security");
        break;
      case "login":
        tgt.setValue("login");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      case "expired":
        tgt.setValue("expired");
        break;
      case "forbidden":
        tgt.setValue("forbidden");
        break;
      case "suppressed":
        tgt.setValue("suppressed");
        break;
      case "processing":
        tgt.setValue("processing");
        break;
      case "not-supported":
        tgt.setValue("not-supported");
        break;
      case "duplicate":
        tgt.setValue("duplicate");
        break;
      case "multiple-matches":
        tgt.setValue("multiple-matches");
        break;
      case "not-found":
        tgt.setValue("not-found");
        break;
      case "deleted":
        tgt.setValue("deleted");
        break;
      case "too-long":
        tgt.setValue("too-long");
        break;
      case "code-invalid":
        tgt.setValue("code-invalid");
        break;
      case "extension":
        tgt.setValue("extension");
        break;
      case "too-costly":
        tgt.setValue("too-costly");
        break;
      case "business-rule":
        tgt.setValue("business-rule");
        break;
      case "conflict":
        tgt.setValue("conflict");
        break;
      case "transient":
        tgt.setValue("transient");
        break;
      case "lock-error":
        tgt.setValue("lock-error");
        break;
      case "no-store":
        tgt.setValue("no-store");
        break;
      case "exception":
        tgt.setValue("exception");
        break;
      case "timeout":
        tgt.setValue("timeout");
        break;
      case "incomplete":
        tgt.setValue("incomplete");
        break;
      case "throttled":
        tgt.setValue("throttled");
        break;
      case "informational":
        tgt.setValue("informational");
        break;
      case "success":
      case "limited-filter":
        tgt.setValue("informational");
        tgt.addExtension(TYPE_EXTENSION_URL, $J.prim('r4', 'code', src.getCode()));
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertIssueType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertIssueType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertIssueType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertIssueType for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  SEVERITY_EXTENSION_URL,
  TYPE_EXTENSION_URL,
  ISSUE_LOCATION_EXTENSION_URL,
  convertOperationOutcome,
  convertOperationOutcome$1,
  convertOperationOutcome$2,
  convertOperationOutcomeIssueComponent,
  convertOperationOutcomeIssueComponent$1,
  convertOperationOutcomeIssueComponent$2,
  convertIssueSeverity,
  convertIssueSeverity$1,
  convertIssueSeverity$2,
  convertIssueType,
  convertIssueType$1,
  convertIssueType$2
});
