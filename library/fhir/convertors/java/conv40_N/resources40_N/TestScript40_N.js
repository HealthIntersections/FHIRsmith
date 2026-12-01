//
// Generated from conv40_N/resources40_N/TestScript40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Integer40_N = require('../datatypes40_N/primitive40_N/Integer40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const TS = "TestScript";
const ORIGIN_PROFILE_URL = CrossVersionElements40_N.url("TestScript.origin", "4.0", "profile");
const DESTINATION_PROFILE_URL = CrossVersionElements40_N.url("TestScript.destination", "4.0", "profile");
const TEST_SYSTEM = "TestScript.testSystem";
const DESTINATION_OFFSET = $J.ThreadLocal.withInitial(() => 0);
const FHIRPATH = "text/fhirpath";

function convertTestScript$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, VersionConvertorConstants.EXT_TESTSCRIPT_SCOPE, CrossVersionElements40_N.url(TS, "6.0", "testSystem"), CrossVersionElements40_N.url(TS, "5.0", "copyrightLabel"));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "copyrightLabel");
  convertSystems$1(src, tgt);
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_TESTSCRIPT_SCOPE))) {
    let scope = tgt.addScope();
    let ae = ext.getExtensionByUrl("artifact");
    if ((ae != null) && ($J.isInstance(ae.getValue(), 'r4', 'CanonicalType'))) {
      scope.setArtifactElement(Canonical40_N.convertCanonical$1($J.cast(ae.getValue(), 'r4', 'CanonicalType')));
    } else {
      scope.setArtifact(ext.getExtensionString("artifact"));
    }
    let se = ext.getExtensionByUrl("conformance");
    if (se != null) {
      scope.setConformance(CodeableConcept40_N.convertCodeableConcept$1($J.cast(se.getValue(), 'r4', 'CodeableConcept')));
    }
    se = ext.getExtensionByUrl("phase");
    if (se != null) {
      scope.setPhase(CodeableConcept40_N.convertCodeableConcept$1($J.cast(se.getValue(), 'r4', 'CodeableConcept')));
    }
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasIdentifier()) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "identifier", tgt.getExtension());
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$1(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$1(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString$1(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$1(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContext())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext$1(t));
  }
  for (let t of $J.iter(src.getJurisdiction())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1(src.getCopyrightElement()));
  }
  if (src.hasMetadata()) {
    tgt.setMetadata(convertTestScriptMetadataComponent$1(src.getMetadata()));
  }
  for (let t of $J.iter(src.getFixture())) {
    tgt.addFixture(convertTestScriptFixtureComponent$1(t));
  }
  for (let t of $J.iter(src.getProfile())) {
    $J.m(tgt.getProfileList(), "add", Reference40_N.convertReferenceToCanonical$2(t, CrossVersionElements40_N.url("TestScript", "4.0", "profile")));
  }
  for (let t of $J.iter(src.getVariable())) {
    tgt.addVariable(convertTestScriptVariableComponent$1(t));
  }
  if (src.hasSetup()) {
    tgt.setSetup(convertTestScriptSetupComponent$1(src.getSetup()));
  }
  for (let t of $J.iter(src.getTest())) {
    tgt.addTest(convertTestScriptTestComponent$1(t));
  }
  if (src.hasTeardown()) {
    tgt.setTeardown(convertTestScriptTeardownComponent$1(src.getTeardown()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScript$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, VersionConvertorConstants.EXT_TESTSCRIPT_SCOPE);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "copyrightLabel");
  convertSystems$2(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifierFirstRep()));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "identifier", tgt.getExtension());
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$2(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$2(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString$2(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContextList())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext$2(t));
  }
  for (let t of $J.iter(src.getJurisdictionList())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasMetadata()) {
    tgt.setMetadata(convertTestScriptMetadataComponent$2(src.getMetadata()));
  }
  for (let t of $J.iter(src.getFixtureList())) {
    tgt.addFixture(convertTestScriptFixtureComponent$2(t));
  }
  for (let t of $J.iter(src.getProfileList())) {
    tgt.addProfile(Reference40_N.convertCanonicalToReference$1(t, CrossVersionElements40_N.url("TestScript", "4.0", "profile")));
  }
  for (let t of $J.iter(src.getVariableList())) {
    tgt.addVariable(convertTestScriptVariableComponent$2(t));
  }
  if (src.hasSetup()) {
    tgt.setSetup(convertTestScriptSetupComponent$2(src.getSetup()));
  }
  for (let t of $J.iter(src.getTestList())) {
    tgt.addTest(convertTestScriptTestComponent$2(t));
  }
  if (src.hasTeardown()) {
    tgt.setTeardown(convertTestScriptTeardownComponent$2(src.getTeardown()));
  }
  for (let scope of $J.iter(src.getScopeList())) {
    let ext = tgt.addExtension();
    ext.setUrl(VersionConvertorConstants.EXT_TESTSCRIPT_SCOPE);
    if (scope.hasArtifact()) {
      let se = ext.addExtension();
      se.setUrl("artifact");
      se.setValue(Canonical40_N.convertCanonical$2(scope.getArtifactElement()));
    }
    if (scope.hasConformance()) {
      let se = ext.addExtension();
      se.setUrl("conformance");
      se.setValue(CodeableConcept40_N.convertCodeableConcept$2(scope.getConformance()));
    }
    if (scope.hasPhase()) {
      let se = ext.addExtension();
      se.setUrl("phase");
      se.setValue(CodeableConcept40_N.convertCodeableConcept$2(scope.getPhase()));
    }
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScript(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript'))) {
    return convertTestScript$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript'))) {
    return convertTestScript$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScript for ' + $J.describeArgs(a));
}
function convertSystems$1(src, tgt) {
  let offset = 0;
  for (let t of $J.iter(src.getOrigin())) {
    offset = Math.max(offset, t.getIndex());
  }
  $J.m(DESTINATION_OFFSET, "set", offset);
  for (let t of $J.iter(src.getOrigin())) {
    tgt.addTestSystem(testSystem(t, t.getIndexElement(), t.getProfile(), 0, ORIGIN_PROFILE_URL));
  }
  for (let t of $J.iter(src.getDestination())) {
    tgt.addTestSystem(testSystem(t, t.getIndexElement(), t.getProfile(), offset, DESTINATION_PROFILE_URL));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "testSystem");
}

function convertSystems$2(src, tgt) {
  let offset = 0;
  for (let t of $J.iter(src.getTestSystemList())) {
    if (t.hasExtension(ORIGIN_PROFILE_URL)) {
      offset = Math.max(offset, t.getIndex());
    }
  }
  $J.m(DESTINATION_OFFSET, "set", offset);
  for (let t of $J.iter(src.getTestSystemList())) {
    if (t.hasExtension(ORIGIN_PROFILE_URL)) {
      fromTestSystem(t, tgt.addOrigin(), 0, ORIGIN_PROFILE_URL);
    } else if (t.hasExtension(DESTINATION_PROFILE_URL)) {
      fromTestSystem(t, tgt.addDestination(), offset, DESTINATION_PROFILE_URL);
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url(TS, "6.0", "testSystem"), t));
    }
  }
}

function convertSystems(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'TestScript'))) {
    return convertSystems$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'TestScript'))) {
    return convertSystems$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSystems for ' + $J.describeArgs(a));
}
function testSystem(src, index, profile, offset, url) {
  let tgt = $J.create('r6', 'TestScript.testSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(TEST_SYSTEM, "6.0", ["title", "actor", "description", "url"]));
  if (index.hasValue()) {
    tgt.getIndexElement().setValue(index.getValue() + offset);
    $J.context('40_N').getVersionConvertor_40_N().copyElement(index, tgt.getIndexElement());
  }
  if ((profile != null) && !$J.m(profile, "isEmpty")) {
    tgt.addExtension(url, Coding40_N.convertCoding$1(profile));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, TEST_SYSTEM, "6.0", "title", "actor", "description", "url");
  if (!tgt.hasTitle()) {
    tgt.setTitle(titleFor(profile));
  }
  return tgt;
}

function titleFor(profile) {
  return (profile == null) ? null : (profile.hasDisplay() ? profile.getDisplay() : profile.getCode());
}

function fromTestSystem(src, tgt, offset, url) {
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, url);
  let profile = Coding40_N.convertCoding$2($J.cast(src.getExtensionByUrl(url).getValue(), 'r6', 'Coding'));
  let index = $J.prim('r4', 'integer');
  if (src.hasIndex()) {
    index.setValue(src.getIndex() - offset);
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getIndexElement(), index);
  }
  tgt.setProperty("index", index);
  tgt.setProperty("profile", profile);
  if (src.hasTitle() && !$J.m(src.getTitle(), "equals", titleFor(profile))) {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, TEST_SYSTEM, tgt.getExtension(), "6.0", "title");
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, TEST_SYSTEM, tgt.getExtension(), "6.0", "actor", "description", "url");
}

function destinationToR6(t) {
  if (t.hasValue()) {
    t.setValue(t.getValue() + $J.m(DESTINATION_OFFSET, "get"));
  }
  return t;
}

function destinationToR4(t) {
  if (t.hasValue()) {
    t.setValue(t.getValue() - $J.m(DESTINATION_OFFSET, "get"));
  }
  return t;
}

function convertTestScriptMetadataComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.metadata');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getLink())) {
    tgt.addLink(convertTestScriptMetadataLinkComponent$1(t));
  }
  for (let t of $J.iter(src.getCapability())) {
    tgt.addCapability(convertTestScriptMetadataCapabilityComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptMetadataComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.metadata');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getLinkList())) {
    tgt.addLink(convertTestScriptMetadataLinkComponent$2(t));
  }
  for (let t of $J.iter(src.getCapabilityList())) {
    tgt.addCapability(convertTestScriptMetadataCapabilityComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptMetadataComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.metadata'))) {
    return convertTestScriptMetadataComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.metadata'))) {
    return convertTestScriptMetadataComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptMetadataComponent for ' + $J.describeArgs(a));
}
function convertTestScriptMetadataLinkComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.metadata.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptMetadataLinkComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.metadata.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptMetadataLinkComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.metadata.link'))) {
    return convertTestScriptMetadataLinkComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.metadata.link'))) {
    return convertTestScriptMetadataLinkComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptMetadataLinkComponent for ' + $J.describeArgs(a));
}
function convertTestScriptMetadataCapabilityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.metadata.capability');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRequired()) {
    tgt.setRequiredElement(Boolean40_N.convertBoolean$1(src.getRequiredElement()));
  }
  if (src.hasValidated()) {
    tgt.setValidatedElement(Boolean40_N.convertBoolean$1(src.getValidatedElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getOrigin())) {
    $J.m(tgt.getOriginList(), "add", Integer40_N.convertInteger$1(t));
  }
  if (src.hasDestination()) {
    tgt.setDestinationElement(destinationToR6(Integer40_N.convertInteger$1(src.getDestinationElement())));
  }
  for (let t of $J.iter(src.getLink())) {
    $J.m(tgt.getLinkList(), "add", Uri40_N.convertUri$1(t));
  }
  if (src.hasCapabilities()) {
    tgt.setCapabilitiesElement(Canonical40_N.convertCanonical$1(src.getCapabilitiesElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptMetadataCapabilityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.metadata.capability');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRequired()) {
    tgt.setRequiredElement(Boolean40_N.convertBoolean$2(src.getRequiredElement()));
  }
  if (src.hasValidated()) {
    tgt.setValidatedElement(Boolean40_N.convertBoolean$2(src.getValidatedElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getOriginList())) {
    $J.m(tgt.getOrigin(), "add", Integer40_N.convertInteger$2(t));
  }
  if (src.hasDestination()) {
    tgt.setDestinationElement(destinationToR4(Integer40_N.convertInteger$2(src.getDestinationElement())));
  }
  for (let t of $J.iter(src.getLinkList())) {
    $J.m(tgt.getLink(), "add", Uri40_N.convertUri$2(t));
  }
  if (src.hasCapabilities()) {
    tgt.setCapabilitiesElement(Canonical40_N.convertCanonical$2(src.getCapabilitiesElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptMetadataCapabilityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.metadata.capability'))) {
    return convertTestScriptMetadataCapabilityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.metadata.capability'))) {
    return convertTestScriptMetadataCapabilityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptMetadataCapabilityComponent for ' + $J.describeArgs(a));
}
function convertTestScriptFixtureComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.fixture');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAutocreate()) {
    tgt.setAutocreateElement(Boolean40_N.convertBoolean$1(src.getAutocreateElement()));
  }
  if (src.hasAutodelete()) {
    tgt.setAutodeleteElement(Boolean40_N.convertBoolean$1(src.getAutodeleteElement()));
  }
  if (src.hasResource()) {
    tgt.setResource(Reference40_N.convertReference$1(src.getResource()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptFixtureComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.fixture');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAutocreate()) {
    tgt.setAutocreateElement(Boolean40_N.convertBoolean$2(src.getAutocreateElement()));
  }
  if (src.hasAutodelete()) {
    tgt.setAutodeleteElement(Boolean40_N.convertBoolean$2(src.getAutodeleteElement()));
  }
  if (src.hasResource()) {
    tgt.setResource(Reference40_N.convertReference$2(src.getResource()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptFixtureComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.fixture'))) {
    return convertTestScriptFixtureComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.fixture'))) {
    return convertTestScriptFixtureComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptFixtureComponent for ' + $J.describeArgs(a));
}
function convertTestScriptVariableComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.variable');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDefaultValue()) {
    tgt.setDefaultValueElement(String40_N.convertString$1(src.getDefaultValueElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpression(expressionToR6(src.getExpressionElement(), "TestScript.variable", "expression"));
  }
  if (src.hasHeaderField()) {
    tgt.setHeaderFieldElement(String40_N.convertString$1(src.getHeaderFieldElement()));
  }
  if (src.hasHint()) {
    tgt.setHintElement(String40_N.convertString$1(src.getHintElement()));
  }
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(Id40_N.convertId$1(src.getSourceIdElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptVariableComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.variable');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDefaultValue()) {
    tgt.setDefaultValueElement(String40_N.convertString$2(src.getDefaultValueElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(expressionToR4(src.getExpression(), "TestScript.variable", "expression"));
  }
  if (src.hasHeaderField()) {
    tgt.setHeaderFieldElement(String40_N.convertString$2(src.getHeaderFieldElement()));
  }
  if (src.hasHint()) {
    tgt.setHintElement(String40_N.convertString$2(src.getHintElement()));
  }
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(Id40_N.convertId$2(src.getSourceIdElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptVariableComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.variable'))) {
    return convertTestScriptVariableComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.variable'))) {
    return convertTestScriptVariableComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptVariableComponent for ' + $J.describeArgs(a));
}
function convertTestScriptSetupComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.setup');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertSetupActionComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptSetupComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.setup');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertSetupActionComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptSetupComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.setup'))) {
    return convertTestScriptSetupComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.setup'))) {
    return convertTestScriptSetupComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptSetupComponent for ' + $J.describeArgs(a));
}
function convertSetupActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.setup.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent$1(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent$1(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.setup.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent$2(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent$2(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.setup.action'))) {
    return convertSetupActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.setup.action'))) {
    return convertSetupActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSetupActionComponent for ' + $J.describeArgs(a));
}
function convertSetupActionOperationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.setup.action.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(Coding40_N.convertCoding$1(src.getType()));
  }
  if (src.hasResourceElement()) {
    tgt.setResourceElement(Code40_N.convertCodeToUri(src.getResourceElement()));
  }
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$1(src.getLabelElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasAccept()) {
    tgt.setAcceptElement(Code40_N.convertCode$1(src.getAcceptElement()));
  }
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$1(src.getContentTypeElement()));
  }
  if (src.hasDestination()) {
    tgt.setDestinationElement(destinationToR6(Integer40_N.convertInteger$1(src.getDestinationElement())));
  }
  if (src.hasEncodeRequestUrl()) {
    tgt.setEncodeRequestUrlElement(Boolean40_N.convertBoolean$1(src.getEncodeRequestUrlElement()));
  }
  if (src.hasMethod()) {
    tgt.setMethodElement(CrossVersionElements40_N.toR6Code(src.getMethodElement(), convertTestScriptRequestMethodCode$1(src.getMethodElement()), src.fhirType(), "method"));
  }
  if (src.hasOrigin()) {
    tgt.setOriginElement(Integer40_N.convertInteger$1(src.getOriginElement()));
  }
  if (src.hasParams()) {
    tgt.setParamsElement(String40_N.convertString$1(src.getParamsElement()));
  }
  for (let t of $J.iter(src.getRequestHeader())) {
    tgt.addRequestHeader(convertSetupActionOperationRequestHeaderComponent$1(t));
  }
  if (src.hasRequestId()) {
    tgt.setRequestIdElement(Id40_N.convertId$1(src.getRequestIdElement()));
  }
  if (src.hasResponseId()) {
    tgt.setResponseIdElement(Id40_N.convertId$1(src.getResponseIdElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(Id40_N.convertId$1(src.getSourceIdElement()));
  }
  if (src.hasTargetId()) {
    tgt.setTargetIdElement(Id40_N.convertId$1(src.getTargetIdElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(String40_N.convertString$1(src.getUrlElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionOperationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.setup.action.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(Coding40_N.convertCoding$2(src.getType()));
  }
  if (src.hasResourceElement()) {
    tgt.setResourceElement(Code40_N.convertCodeFromUri(src.getResourceElement()));
  }
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$2(src.getLabelElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasAccept()) {
    tgt.setAcceptElement(Code40_N.convertCode$2(src.getAcceptElement()));
  }
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$2(src.getContentTypeElement()));
  }
  if (src.hasDestination()) {
    tgt.setDestinationElement(destinationToR4(Integer40_N.convertInteger$2(src.getDestinationElement())));
  }
  if (src.hasEncodeRequestUrl()) {
    tgt.setEncodeRequestUrlElement(Boolean40_N.convertBoolean$2(src.getEncodeRequestUrlElement()));
  }
  if (src.hasMethod()) {
    tgt.setMethodElement(CrossVersionElements40_N.toR4Code(src.getMethodElement(), convertTestScriptRequestMethodCode$2(src.getMethodElement()), src.fhirType(), "method"));
  }
  if (src.hasOrigin()) {
    tgt.setOriginElement(Integer40_N.convertInteger$2(src.getOriginElement()));
  }
  if (src.hasParams()) {
    tgt.setParamsElement(String40_N.convertString$2(src.getParamsElement()));
  }
  for (let t of $J.iter(src.getRequestHeaderList())) {
    tgt.addRequestHeader(convertSetupActionOperationRequestHeaderComponent$2(t));
  }
  if (src.hasRequestId()) {
    tgt.setRequestIdElement(Id40_N.convertId$2(src.getRequestIdElement()));
  }
  if (src.hasResponseId()) {
    tgt.setResponseIdElement(Id40_N.convertId$2(src.getResponseIdElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(Id40_N.convertId$2(src.getSourceIdElement()));
  }
  if (src.hasTargetId()) {
    tgt.setTargetIdElement(Id40_N.convertId$2(src.getTargetIdElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(String40_N.convertString$2(src.getUrlElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionOperationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.setup.action.operation'))) {
    return convertSetupActionOperationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.setup.action.operation'))) {
    return convertSetupActionOperationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSetupActionOperationComponent for ' + $J.describeArgs(a));
}
function convertTestScriptRequestMethodCode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestScript.TestScriptRequestMethodCodeValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "delete":
        tgt.setValue("delete");
        break;
      case "get":
        tgt.setValue("get");
        break;
      case "options":
        tgt.setValue("options");
        break;
      case "patch":
        tgt.setValue("patch");
        break;
      case "post":
        tgt.setValue("post");
        break;
      case "put":
        tgt.setValue("put");
        break;
      case "head":
        tgt.setValue("head");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestScriptRequestMethodCode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestScript.TestScriptRequestMethodCode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "delete":
        tgt.setValue("delete");
        break;
      case "get":
        tgt.setValue("get");
        break;
      case "options":
        tgt.setValue("options");
        break;
      case "patch":
        tgt.setValue("patch");
        break;
      case "post":
        tgt.setValue("post");
        break;
      case "put":
        tgt.setValue("put");
        break;
      case "head":
        tgt.setValue("head");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTestScriptRequestMethodCode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTestScriptRequestMethodCode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTestScriptRequestMethodCode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptRequestMethodCode for ' + $J.describeArgs(a));
}
function convertSetupActionOperationRequestHeaderComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.setup.action.operation.requestHeader');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasField()) {
    tgt.setFieldElement(String40_N.convertString$1(src.getFieldElement()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionOperationRequestHeaderComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.setup.action.operation.requestHeader');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasField()) {
    tgt.setFieldElement(String40_N.convertString$2(src.getFieldElement()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionOperationRequestHeaderComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.setup.action.operation.requestHeader'))) {
    return convertSetupActionOperationRequestHeaderComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.setup.action.operation.requestHeader'))) {
    return convertSetupActionOperationRequestHeaderComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSetupActionOperationRequestHeaderComponent for ' + $J.describeArgs(a));
}
function convertSetupActionAssertComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.setup.action.assert');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$1(src.getLabelElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasDirection()) {
    tgt.setDirectionElement(CrossVersionElements40_N.toR6Code(src.getDirectionElement(), convertAssertionDirectionType$1(src.getDirectionElement()), src.fhirType(), "direction"));
  }
  if (src.hasCompareToSourceId()) {
    tgt.setCompareToSourceIdElement(String40_N.convertString$1(src.getCompareToSourceIdElement()));
  }
  if (src.hasCompareToSourceExpression()) {
    tgt.setCompareToSourceExpression(expressionToR6(src.getCompareToSourceExpressionElement(), "TestScript.setup.action.assert", "compareToSourceExpression"));
  }
  if (src.hasCompareToSourcePath()) {
    tgt.setCompareToSourcePathElement(String40_N.convertString$1(src.getCompareToSourcePathElement()));
  }
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$1(src.getContentTypeElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpression(expressionToR6(src.getExpressionElement(), "TestScript.setup.action.assert", "expression"));
  }
  if (src.hasHeaderField()) {
    tgt.setHeaderFieldElement(String40_N.convertString$1(src.getHeaderFieldElement()));
  }
  if (src.hasMinimumId()) {
    tgt.setMinimumIdElement(String40_N.convertString$1(src.getMinimumIdElement()));
  }
  if (src.hasNavigationLinks()) {
    tgt.setNavigationLinksElement(Boolean40_N.convertBoolean$1(src.getNavigationLinksElement()));
  }
  if (src.hasOperator()) {
    tgt.setOperatorElement(CrossVersionElements40_N.toR6Code(src.getOperatorElement(), convertAssertionOperatorType$1(src.getOperatorElement()), src.fhirType(), "operator"));
  }
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  if (src.hasRequestMethod()) {
    tgt.setRequestMethodElement(CrossVersionElements40_N.toR6Code(src.getRequestMethodElement(), convertTestScriptRequestMethodCode$1(src.getRequestMethodElement()), src.fhirType(), "requestMethod"));
  }
  if (src.hasRequestURL()) {
    tgt.setRequestURLElement(String40_N.convertString$1(src.getRequestURLElement()));
  }
  if (src.hasResourceElement()) {
    tgt.setResourceElement(Code40_N.convertCodeToUri(src.getResourceElement()));
  }
  if (src.hasResponse()) {
    tgt.setResponseElement(CrossVersionElements40_N.toR6Code(src.getResponseElement(), convertAssertionResponseTypes$1(src.getResponseElement()), src.fhirType(), "response"));
  }
  if (src.hasResponseCode()) {
    tgt.setResponseCodeElement(String40_N.convertString$1(src.getResponseCodeElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(Id40_N.convertId$1(src.getSourceIdElement()));
  }
  if (src.hasValidateProfileId()) {
    tgt.setValidateProfileIdElement(Id40_N.convertId$1(src.getValidateProfileIdElement()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  if (src.hasWarningOnly()) {
    tgt.setWarningOnlyElement(Boolean40_N.convertBoolean$1(src.getWarningOnlyElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionAssertComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.setup.action.assert');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$2(src.getLabelElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasDirection()) {
    tgt.setDirectionElement(CrossVersionElements40_N.toR4Code(src.getDirectionElement(), convertAssertionDirectionType$2(src.getDirectionElement()), src.fhirType(), "direction"));
  }
  if (src.hasCompareToSourceId()) {
    tgt.setCompareToSourceIdElement(String40_N.convertString$2(src.getCompareToSourceIdElement()));
  }
  if (src.hasCompareToSourceExpression()) {
    tgt.setCompareToSourceExpressionElement(expressionToR4(src.getCompareToSourceExpression(), "TestScript.setup.action.assert", "compareToSourceExpression"));
  }
  if (src.hasCompareToSourcePath()) {
    tgt.setCompareToSourcePathElement(String40_N.convertString$2(src.getCompareToSourcePathElement()));
  }
  if (src.hasContentType()) {
    tgt.setContentTypeElement(Code40_N.convertCode$2(src.getContentTypeElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(expressionToR4(src.getExpression(), "TestScript.setup.action.assert", "expression"));
  }
  if (src.hasHeaderField()) {
    tgt.setHeaderFieldElement(String40_N.convertString$2(src.getHeaderFieldElement()));
  }
  if (src.hasMinimumId()) {
    tgt.setMinimumIdElement(String40_N.convertString$2(src.getMinimumIdElement()));
  }
  if (src.hasNavigationLinks()) {
    tgt.setNavigationLinksElement(Boolean40_N.convertBoolean$2(src.getNavigationLinksElement()));
  }
  if (src.hasOperator()) {
    tgt.setOperatorElement(CrossVersionElements40_N.toR4Code(src.getOperatorElement(), convertAssertionOperatorType$2(src.getOperatorElement()), src.fhirType(), "operator"));
  }
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  if (src.hasRequestMethod()) {
    tgt.setRequestMethodElement(CrossVersionElements40_N.toR4Code(src.getRequestMethodElement(), convertTestScriptRequestMethodCode$2(src.getRequestMethodElement()), src.fhirType(), "requestMethod"));
  }
  if (src.hasRequestURL()) {
    tgt.setRequestURLElement(String40_N.convertString$2(src.getRequestURLElement()));
  }
  if (src.hasResourceElement()) {
    tgt.setResourceElement(Code40_N.convertCodeFromUri(src.getResourceElement()));
  }
  if (src.hasResponse()) {
    tgt.setResponseElement(CrossVersionElements40_N.toR4Code(src.getResponseElement(), convertAssertionResponseTypes$2(src.getResponseElement()), src.fhirType(), "response"));
  }
  if (src.hasResponseCode()) {
    tgt.setResponseCodeElement(String40_N.convertString$2(src.getResponseCodeElement()));
  }
  if (src.hasSourceId()) {
    tgt.setSourceIdElement(Id40_N.convertId$2(src.getSourceIdElement()));
  }
  if (src.hasValidateProfileId()) {
    tgt.setValidateProfileIdElement(Id40_N.convertId$2(src.getValidateProfileIdElement()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  if (src.hasWarningOnly()) {
    tgt.setWarningOnlyElement(Boolean40_N.convertBoolean$2(src.getWarningOnlyElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSetupActionAssertComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.setup.action.assert'))) {
    return convertSetupActionAssertComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.setup.action.assert'))) {
    return convertSetupActionAssertComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSetupActionAssertComponent for ' + $J.describeArgs(a));
}
function convertAssertionDirectionType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestScript.AssertionDirectionTypeValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "response":
        tgt.setValue("response");
        break;
      case "request":
        tgt.setValue("request");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAssertionDirectionType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestScript.AssertionDirectionType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "response":
        tgt.setValue("response");
        break;
      case "request":
        tgt.setValue("request");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAssertionDirectionType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAssertionDirectionType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAssertionDirectionType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAssertionDirectionType for ' + $J.describeArgs(a));
}
function convertAssertionOperatorType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestScript.AssertionOperatorTypeValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "equals":
        tgt.setValue("equals");
        break;
      case "notEquals":
        tgt.setValue("notEquals");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "notIn":
        tgt.setValue("notIn");
        break;
      case "greaterThan":
        tgt.setValue("greaterThan");
        break;
      case "lessThan":
        tgt.setValue("lessThan");
        break;
      case "empty":
        tgt.setValue("empty");
        break;
      case "notEmpty":
        tgt.setValue("notEmpty");
        break;
      case "contains":
        tgt.setValue("contains");
        break;
      case "notContains":
        tgt.setValue("notContains");
        break;
      case "eval":
        tgt.setValue("eval");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAssertionOperatorType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestScript.AssertionOperatorType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "equals":
        tgt.setValue("equals");
        break;
      case "notEquals":
        tgt.setValue("notEquals");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "notIn":
        tgt.setValue("notIn");
        break;
      case "greaterThan":
        tgt.setValue("greaterThan");
        break;
      case "lessThan":
        tgt.setValue("lessThan");
        break;
      case "empty":
        tgt.setValue("empty");
        break;
      case "notEmpty":
        tgt.setValue("notEmpty");
        break;
      case "contains":
        tgt.setValue("contains");
        break;
      case "notContains":
        tgt.setValue("notContains");
        break;
      case "eval":
        tgt.setValue("eval");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAssertionOperatorType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAssertionOperatorType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAssertionOperatorType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAssertionOperatorType for ' + $J.describeArgs(a));
}
function convertAssertionResponseTypes$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.testing.TestScript.AssertionResponseTypesValueSet');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "okay":
        tgt.setValue("okay");
        break;
      case "created":
        tgt.setValue("created");
        break;
      case "noContent":
        tgt.setValue("noContent");
        break;
      case "notModified":
        tgt.setValue("notModified");
        break;
      case "bad":
        tgt.setValue("badRequest");
        break;
      case "forbidden":
        tgt.setValue("forbidden");
        break;
      case "notFound":
        tgt.setValue("notFound");
        break;
      case "methodNotAllowed":
        tgt.setValue("methodNotAllowed");
        break;
      case "conflict":
        tgt.setValue("conflict");
        break;
      case "gone":
        tgt.setValue("gone");
        break;
      case "preconditionFailed":
        tgt.setValue("preconditionFailed");
        break;
      case "unprocessable":
        tgt.setValue("unprocessableContent");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAssertionResponseTypes$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TestScript.AssertionResponseTypes');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "okay":
        tgt.setValue("okay");
        break;
      case "created":
        tgt.setValue("created");
        break;
      case "noContent":
        tgt.setValue("noContent");
        break;
      case "notModified":
        tgt.setValue("notModified");
        break;
      case "badRequest":
        tgt.setValue("bad");
        break;
      case "forbidden":
        tgt.setValue("forbidden");
        break;
      case "notFound":
        tgt.setValue("notFound");
        break;
      case "methodNotAllowed":
        tgt.setValue("methodNotAllowed");
        break;
      case "conflict":
        tgt.setValue("conflict");
        break;
      case "gone":
        tgt.setValue("gone");
        break;
      case "preconditionFailed":
        tgt.setValue("preconditionFailed");
        break;
      case "unprocessableContent":
        tgt.setValue("unprocessable");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAssertionResponseTypes(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAssertionResponseTypes$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAssertionResponseTypes$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAssertionResponseTypes for ' + $J.describeArgs(a));
}
function convertTestScriptTestComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.test');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertTestActionComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptTestComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.test');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertTestActionComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptTestComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.test'))) {
    return convertTestScriptTestComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.test'))) {
    return convertTestScriptTestComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptTestComponent for ' + $J.describeArgs(a));
}
function convertTestActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.test.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent$1(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent$1(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.test.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent$2(src.getOperation()));
  }
  if (src.hasAssert()) {
    tgt.setAssert(convertSetupActionAssertComponent$2(src.getAssert()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.test.action'))) {
    return convertTestActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.test.action'))) {
    return convertTestActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestActionComponent for ' + $J.describeArgs(a));
}
function convertTestScriptTeardownComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.teardown');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getAction())) {
    tgt.addAction(convertTeardownActionComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptTeardownComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.teardown');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getActionList())) {
    tgt.addAction(convertTeardownActionComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTestScriptTeardownComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.teardown'))) {
    return convertTestScriptTeardownComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.teardown'))) {
    return convertTestScriptTeardownComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTestScriptTeardownComponent for ' + $J.describeArgs(a));
}
function convertTeardownActionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TestScript.teardown.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent$1(src.getOperation()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertTeardownActionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TestScript.teardown.action');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasOperation()) {
    tgt.setOperation(convertSetupActionOperationComponent$2(src.getOperation()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertTeardownActionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TestScript.teardown.action'))) {
    return convertTeardownActionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TestScript.teardown.action'))) {
    return convertTeardownActionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTeardownActionComponent for ' + $J.describeArgs(a));
}
function expressionToR4(src, path, name) {
  let tgt = src.hasExpressionElement() ? String40_N.convertString$2(src.getExpressionElement()) : $J.prim('r4', 'string');
  if (((((src.hasName() || src.hasDescription()) || src.hasReference()) || src.hasId()) || src.hasExtension()) || !$J.m(FHIRPATH, "equals", src.getLanguage())) {
    tgt.addExtension(CrossVersionElements40_N.url(path, "6.0", name), $J.context('40_N').getVersionConvertor_40_N().convertType(src));
  }
  return tgt;
}

function expressionToR6(src, path, name) {
  let url = CrossVersionElements40_N.url(path, "6.0", name);
  if (src.hasExtension(url)) {
    return $J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(url).getValue()), 'r6', 'Expression');
  }
  return $J.create('r6', 'Expression').setLanguage(FHIRPATH).setExpressionElement(String40_N.convertString$1(src));
}

Object.assign(module.exports, {
  TS,
  ORIGIN_PROFILE_URL,
  DESTINATION_PROFILE_URL,
  TEST_SYSTEM,
  DESTINATION_OFFSET,
  FHIRPATH,
  convertTestScript,
  convertTestScript$1,
  convertTestScript$2,
  convertSystems,
  convertSystems$1,
  convertSystems$2,
  testSystem,
  titleFor,
  fromTestSystem,
  destinationToR6,
  destinationToR4,
  convertTestScriptMetadataComponent,
  convertTestScriptMetadataComponent$1,
  convertTestScriptMetadataComponent$2,
  convertTestScriptMetadataLinkComponent,
  convertTestScriptMetadataLinkComponent$1,
  convertTestScriptMetadataLinkComponent$2,
  convertTestScriptMetadataCapabilityComponent,
  convertTestScriptMetadataCapabilityComponent$1,
  convertTestScriptMetadataCapabilityComponent$2,
  convertTestScriptFixtureComponent,
  convertTestScriptFixtureComponent$1,
  convertTestScriptFixtureComponent$2,
  convertTestScriptVariableComponent,
  convertTestScriptVariableComponent$1,
  convertTestScriptVariableComponent$2,
  convertTestScriptSetupComponent,
  convertTestScriptSetupComponent$1,
  convertTestScriptSetupComponent$2,
  convertSetupActionComponent,
  convertSetupActionComponent$1,
  convertSetupActionComponent$2,
  convertSetupActionOperationComponent,
  convertSetupActionOperationComponent$1,
  convertSetupActionOperationComponent$2,
  convertTestScriptRequestMethodCode,
  convertTestScriptRequestMethodCode$1,
  convertTestScriptRequestMethodCode$2,
  convertSetupActionOperationRequestHeaderComponent,
  convertSetupActionOperationRequestHeaderComponent$1,
  convertSetupActionOperationRequestHeaderComponent$2,
  convertSetupActionAssertComponent,
  convertSetupActionAssertComponent$1,
  convertSetupActionAssertComponent$2,
  convertAssertionDirectionType,
  convertAssertionDirectionType$1,
  convertAssertionDirectionType$2,
  convertAssertionOperatorType,
  convertAssertionOperatorType$1,
  convertAssertionOperatorType$2,
  convertAssertionResponseTypes,
  convertAssertionResponseTypes$1,
  convertAssertionResponseTypes$2,
  convertTestScriptTestComponent,
  convertTestScriptTestComponent$1,
  convertTestScriptTestComponent$2,
  convertTestActionComponent,
  convertTestActionComponent$1,
  convertTestActionComponent$2,
  convertTestScriptTeardownComponent,
  convertTestScriptTeardownComponent$1,
  convertTestScriptTeardownComponent$2,
  convertTeardownActionComponent,
  convertTeardownActionComponent$1,
  convertTeardownActionComponent$2,
  expressionToR4,
  expressionToR6
});
