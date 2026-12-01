//
// Generated from conv40_N/resources40_N/TestPlan40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Expression40_N = require('../datatypes40_N/metadata40_N/Expression40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');

const TP_BASE = "http://hl7.org/fhir/6.0/StructureDefinition/extension-TestPlan.";
const TP_URL = TP_BASE + "url";
const TP_VERSION = TP_BASE + "version";
const TP_VERSION_ALGORITHM = TP_BASE + "versionAlgorithm";
const TP_NAME = TP_BASE + "name";
const TP_TITLE = TP_BASE + "title";
const TP_STATUS = TP_BASE + "status";
const TP_EXPERIMENTAL = TP_BASE + "experimental";
const TP_DATE = TP_BASE + "date";
const TP_PUBLISHER = TP_BASE + "publisher";
const TP_CONTACT = TP_BASE + "contact";
const TP_DESCRIPTION = TP_BASE + "description";
const TP_USE_CONTEXT = TP_BASE + "useContext";
const TP_JURISDICTION = TP_BASE + "jurisdiction";
const TP_PURPOSE = TP_BASE + "purpose";
const TP_COPYRIGHT = TP_BASE + "copyright";
const TP_COPYRIGHT_LABEL = TP_BASE + "copyrightLabel";
const TP_SCOPE = TP_BASE + "scope";
const TP_DEPENDENCY = TP_BASE + "dependency";
const TP_RUNNER = TP_BASE + "runner";
const TP_MODE = TP_BASE + "mode";
const TP_PARAMETER = TP_BASE + "parameter";
const TP_SUITE = TP_BASE + "suite";
const TP_IGNORED_EXTENSION_URLS = [TP_URL, TP_VERSION, TP_VERSION_ALGORITHM, TP_NAME, TP_TITLE, TP_STATUS, TP_EXPERIMENTAL, TP_DATE, TP_PUBLISHER, TP_CONTACT, TP_DESCRIPTION, TP_USE_CONTEXT, TP_JURISDICTION, TP_PURPOSE, TP_COPYRIGHT, TP_COPYRIGHT_LABEL, TP_SCOPE, TP_DEPENDENCY, TP_RUNNER, TP_MODE, TP_PARAMETER, TP_SUITE];

function convertTestPlan$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Basic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  tgt.getCode().getCodingFirstRep().setSystem("http://hl7.org/fhir/fhir-types").setCode("TestPlan");
  for (let t of $J.iter(src.getIdentifierList())) {
    $J.m(tgt.getIdentifier(), "add", Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasUrl()) {
    tgt.addExtension(TP_URL, Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.addExtension(TP_VERSION, String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(TP_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasName()) {
    tgt.addExtension(TP_NAME, String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.addExtension(TP_TITLE, String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.addExtension(TP_STATUS, codeWithElement($J.m(src.getStatus(), "toCode"), src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.addExtension(TP_EXPERIMENTAL, Boolean40_N.convertBoolean$2(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.addExtension(TP_DATE, DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.addExtension(TP_PUBLISHER, String40_N.convertString$2(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addExtension(TP_CONTACT, ContactDetail40_N.convertContactDetail$2(t));
  }
  if (src.hasDescription()) {
    tgt.addExtension(TP_DESCRIPTION, MarkDown40_N.convertMarkdown$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContextList())) {
    tgt.addExtension(TP_USE_CONTEXT, UsageContext40_N.convertUsageContext$2(t));
  }
  for (let t of $J.iter(src.getJurisdictionList())) {
    tgt.addExtension(TP_JURISDICTION, CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPurpose()) {
    tgt.addExtension(TP_PURPOSE, MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.addExtension(TP_COPYRIGHT, MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasCopyrightLabel()) {
    tgt.addExtension(TP_COPYRIGHT_LABEL, String40_N.convertString$2(src.getCopyrightLabelElement()));
  }
  for (let t of $J.iter(src.getScopeList())) {
    let tgte = $J.construct('r4', 'Extension', null, TP_SCOPE);
    tgt.addExtension(tgte);
    convertTestPlanScope$1(t, tgte);
  }
  for (let t of $J.iter(src.getDependencyList())) {
    let tgte = $J.construct('r4', 'Extension', null, TP_DEPENDENCY);
    tgt.addExtension(tgte);
    convertTestPlanDependency$1(t, tgte);
  }
  if (src.hasRunner()) {
    tgt.addExtension(TP_RUNNER, Url40_N.convertUrl$2(src.getRunnerElement()));
  }
  for (let t of $J.iter(src.getModeList())) {
    let tgte = $J.construct('r4', 'Extension', null, TP_MODE);
    tgt.addExtension(tgte);
    convertTestPlanMode$1(t, tgte);
  }
  for (let t of $J.iter(src.getParameterList())) {
    let tgte = $J.construct('r4', 'Extension', null, TP_PARAMETER);
    tgt.addExtension(tgte);
    convertTestPlanParameter$1(t, tgte);
  }
  for (let t of $J.iter(src.getSuiteList())) {
    let tgte = $J.construct('r4', 'Extension', null, TP_SUITE);
    tgt.addExtension(tgte);
    convertTestPlanSuite$1(t, tgte, tgt);
  }
  return tgt;
}

function convertTestPlan$2(src) {
  if (src == null) {
    return null;
  }
  if (!src.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "TestPlan")) {
    throw new $J.FHIRException("Error in logic: this Basic resource is not a TestPlan");
  }
  let tgt = $J.create('r6', 'TestPlan');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, TP_IGNORED_EXTENSION_URLS);
  for (let t of $J.iter(src.getIdentifier())) {
    $J.m(tgt.getIdentifierList(), "add", Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasExtension(TP_URL)) {
    tgt.setUrlElement(Uri40_N.convertUri$1($J.cast(src.getExtensionByUrl(TP_URL).getValue(), 'r4', 'UriType')));
  }
  if (src.hasExtension(TP_VERSION)) {
    tgt.setVersionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(TP_VERSION).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(TP_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(TP_VERSION_ALGORITHM).getValue()));
  }
  if (src.hasExtension(TP_NAME)) {
    tgt.setNameElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(TP_NAME).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(TP_TITLE)) {
    tgt.setTitleElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(TP_TITLE).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(TP_STATUS)) {
    tgt.setStatus($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.PublicationStatus', src.getExtensionByUrl(TP_STATUS).getValue().primitiveValue()));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(TP_STATUS).getValue(), tgt.getStatusElement());
  }
  if (src.hasExtension(TP_EXPERIMENTAL)) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$1($J.cast(src.getExtensionByUrl(TP_EXPERIMENTAL).getValue(), 'r4', 'BooleanType')));
  }
  if (src.hasExtension(TP_DATE)) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1($J.cast(src.getExtensionByUrl(TP_DATE).getValue(), 'r4', 'DateTimeType')));
  }
  if (src.hasExtension(TP_PUBLISHER)) {
    tgt.setPublisherElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(TP_PUBLISHER).getValue(), 'r4', 'StringType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_CONTACT))) {
    $J.m(tgt.getContactList(), "add", ContactDetail40_N.convertContactDetail$1($J.cast(ext.getValue(), 'r4', 'ContactDetail')));
  }
  if (src.hasExtension(TP_DESCRIPTION)) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(TP_DESCRIPTION).getValue(), 'r4', 'MarkdownType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_USE_CONTEXT))) {
    $J.m(tgt.getUseContextList(), "add", UsageContext40_N.convertUsageContext$1($J.cast(ext.getValue(), 'r4', 'UsageContext')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_JURISDICTION))) {
    $J.m(tgt.getJurisdictionList(), "add", CodeableConcept40_N.convertCodeableConcept$1($J.cast(ext.getValue(), 'r4', 'CodeableConcept')));
  }
  if (src.hasExtension(TP_PURPOSE)) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(TP_PURPOSE).getValue(), 'r4', 'MarkdownType')));
  }
  if (src.hasExtension(TP_COPYRIGHT)) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(TP_COPYRIGHT).getValue(), 'r4', 'MarkdownType')));
  }
  if (src.hasExtension(TP_COPYRIGHT_LABEL)) {
    tgt.setCopyrightLabelElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(TP_COPYRIGHT_LABEL).getValue(), 'r4', 'StringType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_SCOPE))) {
    convertTestPlanScope$2(ext, tgt.addScope());
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_DEPENDENCY))) {
    convertTestPlanDependency$2(ext, tgt.addDependency());
  }
  if (src.hasExtension(TP_RUNNER)) {
    tgt.setRunnerElement(Url40_N.convertUrl$1($J.cast(src.getExtensionByUrl(TP_RUNNER).getValue(), 'r4', 'UrlType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_MODE))) {
    convertTestPlanMode$2(ext, tgt.addMode());
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_PARAMETER))) {
    convertTestPlanParameter$2(ext, tgt.addParameter());
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(TP_SUITE))) {
    convertTestPlanSuite$2(ext, tgt.addSuite(), src);
  }
  $J.m(tgt.getContained(), "removeIf", (r) => ((r.hasId() && (r.getIdPart() != null)) && r.getIdPart().startsWith("tpc-")));
  return tgt;
}

function convertTestPlan(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan'))) {
    return convertTestPlan$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Basic'))) {
    return convertTestPlan$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlan for ' + $J.describeArgs(a));
}
function convertTestPlanScope$1(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasReference()) {
    tgt.addExtension("reference", Canonical40_N.convertCanonical$2(src.getReferenceElement()));
  }
  if (src.hasDescription()) {
    tgt.addExtension("description", String40_N.convertString$2(src.getDescriptionElement()));
  }
}

function convertTestPlanScope$2(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "reference", "description");
  if (src.hasExtension("reference")) {
    tgt.setReferenceElement(Canonical40_N.convertCanonical$1($J.cast(src.getExtensionByUrl("reference").getValue(), 'r4', 'CanonicalType')));
  }
  if (src.hasExtension("description")) {
    tgt.setDescriptionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("description").getValue(), 'r4', 'StringType')));
  }
}

function convertTestPlanScope(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.scope')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension'))) {
    return convertTestPlanScope$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.scope'))) {
    return convertTestPlanScope$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanScope for ' + $J.describeArgs(a));
}
function convertTestPlanDependency$1(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasReference()) {
    tgt.addExtension("reference", Canonical40_N.convertCanonical$2(src.getReferenceElement()));
  }
  if (src.hasDescription()) {
    tgt.addExtension("description", String40_N.convertString$2(src.getDescriptionElement()));
  }
}

function convertTestPlanDependency$2(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "reference", "description");
  if (src.hasExtension("reference")) {
    tgt.setReferenceElement(Canonical40_N.convertCanonical$1($J.cast(src.getExtensionByUrl("reference").getValue(), 'r4', 'CanonicalType')));
  }
  if (src.hasExtension("description")) {
    tgt.setDescriptionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("description").getValue(), 'r4', 'StringType')));
  }
}

function convertTestPlanDependency(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.dependency')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension'))) {
    return convertTestPlanDependency$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.dependency'))) {
    return convertTestPlanDependency$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanDependency for ' + $J.describeArgs(a));
}
function convertTestPlanMode$1(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCode()) {
    tgt.addExtension("code", String40_N.convertString$2(src.getCodeElement()));
  }
  if (src.hasDescription()) {
    tgt.addExtension("description", String40_N.convertString$2(src.getDescriptionElement()));
  }
}

function convertTestPlanMode$2(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "code", "description");
  if (src.hasExtension("code")) {
    tgt.setCodeElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("code").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("description")) {
    tgt.setDescriptionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("description").getValue(), 'r4', 'StringType')));
  }
}

function convertTestPlanMode(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.mode')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension'))) {
    return convertTestPlanMode$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.mode'))) {
    return convertTestPlanMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanMode for ' + $J.describeArgs(a));
}
function convertTestPlanParameter$1(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.addExtension("name", String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasValue()) {
    tgt.addExtension("value", $J.context('40_N').getVersionConvertor_40_N().convertType(src.getValue()));
  }
  if (src.hasMode()) {
    tgt.addExtension("mode", Code40_N.convertCode$2(src.getModeElement()));
  }
}

function convertTestPlanParameter$2(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "name", "value", "mode");
  if (src.hasExtension("name")) {
    tgt.setNameElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("name").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("value")) {
    tgt.setValue($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl("value").getValue()));
  }
  if (src.hasExtension("mode")) {
    tgt.setModeElement(Code40_N.convertCode$1($J.cast(src.getExtensionByUrl("mode").getValue(), 'r4', 'CodeType')));
  }
}

function convertTestPlanParameter(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.parameter')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension'))) {
    return convertTestPlanParameter$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.parameter'))) {
    return convertTestPlanParameter$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanParameter for ' + $J.describeArgs(a));
}
function convertTestPlanSuite$1(src, tgt, basic) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.addExtension("name", String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.addExtension("description", String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasMode()) {
    tgt.addExtension("mode", Code40_N.convertCode$2(src.getModeElement()));
  }
  for (let t of $J.iter(src.getInputList())) {
    let e = $J.construct('r4', 'Extension', null, "input");
    tgt.addExtension(e);
    convertTestPlanSuiteInput$1(t, e, basic);
  }
  for (let t of $J.iter(src.getParameterList())) {
    let e = $J.construct('r4', 'Extension', null, "parameter");
    tgt.addExtension(e);
    convertTestPlanParameter$1(t, e);
  }
  for (let t of $J.iter(src.getTestList())) {
    let e = $J.construct('r4', 'Extension', null, "test");
    tgt.addExtension(e);
    convertTestPlanSuiteTest$1(t, e, basic);
  }
  for (let t of $J.iter(src.getSuiteList())) {
    let e = $J.construct('r4', 'Extension', null, "suite");
    tgt.addExtension(e);
    convertTestPlanSuite$1(t, e, basic);
  }
  for (let t of $J.iter(src.getPlanList())) {
    tgt.addExtension("plan", Reference40_N.convertReference$2(t));
  }
}

function convertTestPlanSuite$2(src, tgt, basic) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "name", "description", "mode", "input", "parameter", "test", "suite", "plan");
  if (src.hasExtension("name")) {
    tgt.setNameElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("name").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("description")) {
    tgt.setDescriptionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("description").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("mode")) {
    tgt.setModeElement(Code40_N.convertCode$1($J.cast(src.getExtensionByUrl("mode").getValue(), 'r4', 'CodeType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("input"))) {
    convertTestPlanSuiteInput$2(ext, tgt.addInput(), basic);
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("parameter"))) {
    convertTestPlanParameter$2(ext, tgt.addParameter());
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("test"))) {
    convertTestPlanSuiteTest$2(ext, tgt.addTest(), basic);
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("suite"))) {
    convertTestPlanSuite$2(ext, tgt.addSuite(), basic);
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("plan"))) {
    $J.m(tgt.getPlanList(), "add", Reference40_N.convertReference$1($J.cast(ext.getValue(), 'r4', 'Reference')));
  }
}

function convertTestPlanSuite(...a) {
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.suite')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension')) && (a[2] == null || $J.isInstance(a[2], 'r4', 'Basic'))) {
    return convertTestPlanSuite$1(...a);
  }
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.suite')) && (a[2] == null || $J.isInstance(a[2], 'r4', 'Basic'))) {
    return convertTestPlanSuite$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanSuite for ' + $J.describeArgs(a));
}
function convertTestPlanSuiteInput$1(src, tgt, basic) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.addExtension("name", String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasFile()) {
    tgt.addExtension("file", String40_N.convertString$2(src.getFileElement()));
  }
  if (src.hasResource()) {
    let r = $J.factory('40_N').convertResource(src.getResource());
    let id = "tpc-" + ($J.m(basic.getContained(), "size") + 1);
    r.setId(id);
    $J.m(basic.getContained(), "add", r);
    tgt.addExtension("resource", $J.construct('r4', 'Reference', null, "#" + id));
  }
  if (src.hasMode()) {
    tgt.addExtension("mode", Code40_N.convertCode$2(src.getModeElement()));
  }
}

function convertTestPlanSuiteInput$2(src, tgt, basic) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "name", "file", "resource", "mode");
  if (src.hasExtension("name")) {
    tgt.setNameElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("name").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("file")) {
    tgt.setFileElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("file").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("resource")) {
    let ref = ($J.cast(src.getExtensionByUrl("resource").getValue(), 'r4', 'Reference')).getReference();
    let id = ((ref != null) && ref.startsWith("#")) ? ref.substring(1) : ref;
    for (let c of $J.iter(basic.getContained())) {
      if ((id != null) && $J.m(id, "equals", c.getIdPart())) {
        let r = $J.factory('40_N').convertResource(c);
        if ((r.hasId() && (r.getIdPart() != null)) && r.getIdPart().startsWith("tpc-")) {
          r.setIdBase(null);
        }
        tgt.setResource(r);
      }
    }
  }
  if (src.hasExtension("mode")) {
    tgt.setModeElement(Code40_N.convertCode$1($J.cast(src.getExtensionByUrl("mode").getValue(), 'r4', 'CodeType')));
  }
}

function convertTestPlanSuiteInput(...a) {
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.suite.input')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension')) && (a[2] == null || $J.isInstance(a[2], 'r4', 'Basic'))) {
    return convertTestPlanSuiteInput$1(...a);
  }
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.suite.input')) && (a[2] == null || $J.isInstance(a[2], 'r4', 'Basic'))) {
    return convertTestPlanSuiteInput$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanSuiteInput for ' + $J.describeArgs(a));
}
function convertTestPlanSuiteTest$1(src, tgt, basic) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasName()) {
    tgt.addExtension("name", String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.addExtension("description", String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasOperation()) {
    tgt.addExtension("operation", Code40_N.convertCode$2(src.getOperationElement()));
  }
  if (src.hasMode()) {
    tgt.addExtension("mode", Code40_N.convertCode$2(src.getModeElement()));
  }
  for (let t of $J.iter(src.getParameterList())) {
    let e = $J.construct('r4', 'Extension', null, "parameter");
    tgt.addExtension(e);
    convertTestPlanParameter$1(t, e);
  }
  for (let t of $J.iter(src.getInputList())) {
    let e = $J.construct('r4', 'Extension', null, "input");
    tgt.addExtension(e);
    convertTestPlanSuiteInput$1(t, e, basic);
  }
  for (let t of $J.iter(src.getExpectedList())) {
    let e = $J.construct('r4', 'Extension', null, "expected");
    tgt.addExtension(e);
    convertTestPlanSuiteInput$1(t, e, basic);
  }
  for (let t of $J.iter(src.getAssertionList())) {
    let e = $J.construct('r4', 'Extension', null, "assertion");
    tgt.addExtension(e);
    convertTestPlanAssertion$1(t, e);
  }
}

function convertTestPlanSuiteTest$2(src, tgt, basic) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "name", "description", "operation", "mode", "parameter", "input", "expected", "assertion");
  if (src.hasExtension("name")) {
    tgt.setNameElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("name").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("description")) {
    tgt.setDescriptionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("description").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("operation")) {
    tgt.setOperationElement(Code40_N.convertCode$1($J.cast(src.getExtensionByUrl("operation").getValue(), 'r4', 'CodeType')));
  }
  if (src.hasExtension("mode")) {
    tgt.setModeElement(Code40_N.convertCode$1($J.cast(src.getExtensionByUrl("mode").getValue(), 'r4', 'CodeType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("parameter"))) {
    convertTestPlanParameter$2(ext, tgt.addParameter());
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("input"))) {
    convertTestPlanSuiteInput$2(ext, tgt.addInput(), basic);
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("expected"))) {
    convertTestPlanSuiteInput$2(ext, tgt.addExpected(), basic);
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("assertion"))) {
    convertTestPlanAssertion$2(ext, tgt.addAssertion());
  }
}

function convertTestPlanSuiteTest(...a) {
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.suite.test')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension')) && (a[2] == null || $J.isInstance(a[2], 'r4', 'Basic'))) {
    return convertTestPlanSuiteTest$1(...a);
  }
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.suite.test')) && (a[2] == null || $J.isInstance(a[2], 'r4', 'Basic'))) {
    return convertTestPlanSuiteTest$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanSuiteTest for ' + $J.describeArgs(a));
}
function convertTestPlanAssertion$1(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasFocus()) {
    tgt.addExtension("focus", String40_N.convertString$2(src.getFocusElement()));
  }
  if (src.hasSeverity()) {
    tgt.addExtension("severity", Code40_N.convertCode$2(src.getSeverityElement()));
  }
  if (src.hasExpression()) {
    tgt.addExtension("expression", Expression40_N.convertExpression$3(src.getExpression()));
  }
  if (src.hasHuman()) {
    tgt.addExtension("human", String40_N.convertString$2(src.getHumanElement()));
  }
  if (src.hasMode()) {
    tgt.addExtension("mode", Code40_N.convertCode$2(src.getModeElement()));
  }
}

function convertTestPlanAssertion$2(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "focus", "severity", "expression", "human", "mode");
  if (src.hasExtension("focus")) {
    tgt.setFocusElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("focus").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("severity")) {
    tgt.setSeverityElement(Code40_N.convertCode$1($J.cast(src.getExtensionByUrl("severity").getValue(), 'r4', 'CodeType')));
  }
  if (src.hasExtension("expression")) {
    tgt.setExpression(Expression40_N.convertExpression$1($J.cast(src.getExtensionByUrl("expression").getValue(), 'r4', 'Expression')));
  }
  if (src.hasExtension("human")) {
    tgt.setHumanElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("human").getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension("mode")) {
    tgt.setModeElement(Code40_N.convertCode$1($J.cast(src.getExtensionByUrl("mode").getValue(), 'r4', 'CodeType')));
  }
}

function convertTestPlanAssertion(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestPlan.suite.test.assertion')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension'))) {
    return convertTestPlanAssertion$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestPlan.suite.test.assertion'))) {
    return convertTestPlanAssertion$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestPlanAssertion for ' + $J.describeArgs(a));
}
function codeWithElement(code, element) {
  let tgt = $J.prim('r4', 'code', code);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(element, tgt);
  return tgt;
}

Object.assign(module.exports, {
  TP_BASE,
  TP_URL,
  TP_VERSION,
  TP_VERSION_ALGORITHM,
  TP_NAME,
  TP_TITLE,
  TP_STATUS,
  TP_EXPERIMENTAL,
  TP_DATE,
  TP_PUBLISHER,
  TP_CONTACT,
  TP_DESCRIPTION,
  TP_USE_CONTEXT,
  TP_JURISDICTION,
  TP_PURPOSE,
  TP_COPYRIGHT,
  TP_COPYRIGHT_LABEL,
  TP_SCOPE,
  TP_DEPENDENCY,
  TP_RUNNER,
  TP_MODE,
  TP_PARAMETER,
  TP_SUITE,
  TP_IGNORED_EXTENSION_URLS,
  convertTestPlan,
  convertTestPlan$1,
  convertTestPlan$2,
  convertTestPlanScope,
  convertTestPlanScope$1,
  convertTestPlanScope$2,
  convertTestPlanDependency,
  convertTestPlanDependency$1,
  convertTestPlanDependency$2,
  convertTestPlanMode,
  convertTestPlanMode$1,
  convertTestPlanMode$2,
  convertTestPlanParameter,
  convertTestPlanParameter$1,
  convertTestPlanParameter$2,
  convertTestPlanSuite,
  convertTestPlanSuite$1,
  convertTestPlanSuite$2,
  convertTestPlanSuiteInput,
  convertTestPlanSuiteInput$1,
  convertTestPlanSuiteInput$2,
  convertTestPlanSuiteTest,
  convertTestPlanSuiteTest$1,
  convertTestPlanSuiteTest$2,
  convertTestPlanAssertion,
  convertTestPlanAssertion$1,
  convertTestPlanAssertion$2,
  codeWithElement
});
