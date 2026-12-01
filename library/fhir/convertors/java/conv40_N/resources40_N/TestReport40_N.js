//
// Generated from conv40_N/resources40_N/TestReport40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Decimal40_N = require('../datatypes40_N/primitive40_N/Decimal40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');


function convertTestReport$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier(src.getIdentifier()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertTestReportStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasTestScript()) {
    tgt.setTestScriptElement(Reference40_N.convertReferenceToCanonical(src.getTestScript(), CrossVersionElements40_N.url("TestReport", "4.0", "testScript")));
  }
  if (src.hasResult()) {
    tgt.setResultElement(CrossVersionElements40_N.toR6Code(src.getResultElement(), convertTestReportResult(src.getResultElement()), src.fhirType(), "result"));
  }
  if (src.hasScore()) {
    tgt.setScoreElement(Decimal40_N.convertDecimal(src.getScoreElement()));
  }
  if (src.hasTester()) {
    tgt.setTesterElement(String40_N.convertString(src.getTesterElement()));
  }
  if (src.hasIssued()) {
    tgt.setIssuedElement(DateTime40_N.convertDateTime(src.getIssuedElement()));
  }
  for (let t of $J.iter(src.getParticipant())) {
    tgt.addParticipant(convertTestReportParticipantComponent(t));
  }
  if (src.hasSetup()) {
    tgt.setSetup(convertTestReportSetupComponent(src.getSetup()));
  }
  for (let t of $J.iter(src.getTest())) {
    tgt.addTest(convertTestReportTestComponent(t));
  }
  if (src.hasTeardown()) {
    tgt.setTeardown(convertTestReportTeardownComponent(src.getTeardown()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestReport$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier(src.getIdentifier()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertTestReportStatus(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasTestScript()) {
    tgt.setTestScript(Reference40_N.convertCanonicalToReference(src.getTestScriptElement(), CrossVersionElements40_N.url("TestReport", "4.0", "testScript")));
  }
  if (src.hasResult()) {
    tgt.setResultElement(CrossVersionElements40_N.toR4Code(src.getResultElement(), convertTestReportResult(src.getResultElement()), src.fhirType(), "result"));
  }
  if (src.hasScore()) {
    tgt.setScoreElement(Decimal40_N.convertDecimal(src.getScoreElement()));
  }
  if (src.hasTester()) {
    tgt.setTesterElement(String40_N.convertString(src.getTesterElement()));
  }
  if (src.hasIssued()) {
    tgt.setIssuedElement(DateTime40_N.convertDateTime(src.getIssuedElement()));
  }
  for (let t of $J.iter(src.getParticipantList())) {
    tgt.addParticipant(convertTestReportParticipantComponent(t));
  }
  if (src.hasSetup()) {
    tgt.setSetup(convertTestReportSetupComponent(src.getSetup()));
  }
  for (let t of $J.iter(src.getTestList())) {
    tgt.addTest(convertTestReportTestComponent(t));
  }
  if (src.hasTeardown()) {
    tgt.setTeardown(convertTestReportTeardownComponent(src.getTeardown()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestReport(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport'))) {
    return convertTestReport$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport'))) {
    return convertTestReport$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReport for ' + $J.describeArgs(a));
}
function convertTestReportStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestReport.TestReportStatusValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "completed":
        tgt.setValue("completed");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "waiting":
        tgt.setValue("waiting");
        break;
      case "stopped":
        tgt.setValue("stopped");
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

function convertTestReportStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestReport.TestReportStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "completed":
        tgt.setValue("completed");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "waiting":
        tgt.setValue("waiting");
        break;
      case "stopped":
        tgt.setValue("stopped");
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

function convertTestReportStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTestReportStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTestReportStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportStatus for ' + $J.describeArgs(a));
}
function convertTestReportResult$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestReport.TestReportResultValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "pass":
        tgt.setValue("pass");
        break;
      case "fail":
        tgt.setValue("fail");
        break;
      case "pending":
        tgt.setValue("pending");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestReportResult$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestReport.TestReportResult');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "pass":
        tgt.setValue("pass");
        break;
      case "fail":
        tgt.setValue("fail");
        break;
      case "pending":
        tgt.setValue("pending");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestReportResult(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTestReportResult$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTestReportResult$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportResult for ' + $J.describeArgs(a));
}
function convertTestReportParticipantComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertTestReportParticipantType(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasUri()) {
    tgt.setUriElement(Uri40_N.convertUri(src.getUriElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString(src.getDisplayElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportParticipantComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.participant');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertTestReportParticipantType(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasUri()) {
    tgt.setUriElement(Uri40_N.convertUri(src.getUriElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString(src.getDisplayElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportParticipantComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.participant'))) {
    return convertTestReportParticipantComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.participant'))) {
    return convertTestReportParticipantComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportParticipantComponent for ' + $J.describeArgs(a));
}
function convertTestReportParticipantType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestReport.TestReportParticipantTypeValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "test-engine":
        tgt.setValue("test-engine");
        break;
      case "client":
        tgt.setValue("client");
        break;
      case "server":
        tgt.setValue("server");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestReportParticipantType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestReport.TestReportParticipantType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "test-engine":
        tgt.setValue("test-engine");
        break;
      case "client":
        tgt.setValue("client");
        break;
      case "server":
        tgt.setValue("server");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestReportParticipantType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTestReportParticipantType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTestReportParticipantType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportParticipantType for ' + $J.describeArgs(a));
}
function convertTestReportSetupComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.setup');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertSetupActionComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportSetupComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.setup');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertSetupActionComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportSetupComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.setup'))) {
    return convertTestReportSetupComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.setup'))) {
    return convertTestReportSetupComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportSetupComponent for ' + $J.describeArgs(a));
}
function convertSetupActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.setup.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.setup.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.setup.action'))) {
    return convertSetupActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.setup.action'))) {
    return convertSetupActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSetupActionComponent for ' + $J.describeArgs(a));
}
function convertSetupActionOperationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.setup.action.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasResult()) {
    tgt.setResultElement(CrossVersionElements40_N.toR6Code(src.getResultElement(), convertTestReportActionResult(src.getResultElement()), src.fhirType(), "result"));
  }
  if (src.hasMessage()) {
    tgt.setMessageElement(MarkDown40_N.convertMarkdown(src.getMessageElement()));
  }
  if (src.hasDetail()) {
    tgt.setDetailElement(Uri40_N.convertUri(src.getDetailElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionOperationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.setup.action.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasResult()) {
    tgt.setResultElement(CrossVersionElements40_N.toR4Code(src.getResultElement(), convertTestReportActionResult(src.getResultElement()), src.fhirType(), "result"));
  }
  if (src.hasMessage()) {
    tgt.setMessageElement(MarkDown40_N.convertMarkdown(src.getMessageElement()));
  }
  if (src.hasDetail()) {
    tgt.setDetailElement(Uri40_N.convertUri(src.getDetailElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionOperationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.setup.action.operation'))) {
    return convertSetupActionOperationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.setup.action.operation'))) {
    return convertSetupActionOperationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSetupActionOperationComponent for ' + $J.describeArgs(a));
}
function convertTestReportActionResult$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestReport.TestReportActionResultValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "pass":
        tgt.setValue("pass");
        break;
      case "skip":
        tgt.setValue("skip");
        break;
      case "fail":
        tgt.setValue("fail");
        break;
      case "warning":
        tgt.setValue("warning");
        break;
      case "error":
        tgt.setValue("error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestReportActionResult$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestReport.TestReportActionResult');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "pass":
        tgt.setValue("pass");
        break;
      case "skip":
        tgt.setValue("skip");
        break;
      case "fail":
        tgt.setValue("fail");
        break;
      case "warning":
        tgt.setValue("warning");
        break;
      case "error":
        tgt.setValue("error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestReportActionResult(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTestReportActionResult$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTestReportActionResult$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportActionResult for ' + $J.describeArgs(a));
}
function convertSetupActionAssertComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.setup.action.assert');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasResult()) {
    tgt.setResultElement(CrossVersionElements40_N.toR6Code(src.getResultElement(), convertTestReportActionResult(src.getResultElement()), src.fhirType(), "result"));
  }
  if (src.hasMessage()) {
    tgt.setMessageElement(MarkDown40_N.convertMarkdown(src.getMessageElement()));
  }
  if (src.hasDetail()) {
    tgt.setDetailElement(String40_N.convertString(src.getDetailElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionAssertComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.setup.action.assert');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasResult()) {
    tgt.setResultElement(CrossVersionElements40_N.toR4Code(src.getResultElement(), convertTestReportActionResult(src.getResultElement()), src.fhirType(), "result"));
  }
  if (src.hasMessage()) {
    tgt.setMessageElement(MarkDown40_N.convertMarkdown(src.getMessageElement()));
  }
  if (src.hasDetail()) {
    tgt.setDetailElement(String40_N.convertString(src.getDetailElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionAssertComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.setup.action.assert'))) {
    return convertSetupActionAssertComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.setup.action.assert'))) {
    return convertSetupActionAssertComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSetupActionAssertComponent for ' + $J.describeArgs(a));
}
function convertTestReportTestComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.test');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertTestActionComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportTestComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.test');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertTestActionComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportTestComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.test'))) {
    return convertTestReportTestComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.test'))) {
    return convertTestReportTestComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportTestComponent for ' + $J.describeArgs(a));
}
function convertTestActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.test.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.test.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.test.action'))) {
    return convertTestActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.test.action'))) {
    return convertTestActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestActionComponent for ' + $J.describeArgs(a));
}
function convertTestReportTeardownComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.teardown');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertTeardownActionComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportTeardownComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.teardown');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertTeardownActionComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestReportTeardownComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.teardown'))) {
    return convertTestReportTeardownComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.teardown'))) {
    return convertTestReportTeardownComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestReportTeardownComponent for ' + $J.describeArgs(a));
}
function convertTeardownActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestReport.teardown.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent(src.getOperation()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTeardownActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestReport.teardown.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent(src.getOperation()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTeardownActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestReport.teardown.action'))) {
    return convertTeardownActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestReport.teardown.action'))) {
    return convertTeardownActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTeardownActionComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertTestReport,
  convertTestReportStatus,
  convertTestReportResult,
  convertTestReportParticipantComponent,
  convertTestReportParticipantType,
  convertTestReportSetupComponent,
  convertSetupActionComponent,
  convertSetupActionOperationComponent,
  convertTestReportActionResult,
  convertSetupActionAssertComponent,
  convertTestReportTestComponent,
  convertTestActionComponent,
  convertTestReportTeardownComponent,
  convertTeardownActionComponent
});
