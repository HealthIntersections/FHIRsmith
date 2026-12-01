//
// Generated from conv40_N/resources40_N/CapabilityStatement40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const UnsignedInt40_N = require('../datatypes40_N/primitive40_N/UnsignedInt40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertCapabilityStatement$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("CapabilityStatement", "5.0", ["identifier", "copyrightLabel", "acceptLanguage"], CrossVersionElements40_N.urls("CapabilityStatement", "6.0", ["actorDefinition"], VersionConvertorConstants.EXT_VERSION_ALGORITHM)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "identifier", "copyrightLabel", "acceptLanguage");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "actorDefinition");
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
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
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR6Code(src.getKindElement(), convertCapabilityStatementKind$1(src.getKindElement()), src.fhirType(), "kind"));
  }
  for (let t of $J.iter(src.getInstantiates())) {
    $J.m(tgt.getInstantiatesList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  for (let t of $J.iter(src.getImports())) {
    $J.m(tgt.getImportsList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  if (src.hasSoftware()) {
    tgt.setSoftware(convertCapabilityStatementSoftwareComponent$1(src.getSoftware()));
  }
  if (src.hasImplementation()) {
    tgt.setImplementation(convertCapabilityStatementImplementationComponent$1(src.getImplementation()));
  }
  if (src.hasFhirVersion()) {
    tgt.setFhirVersionElement(Enumerations40_N.convertFHIRVersion$1(src.getFhirVersionElement()));
  }
  for (let t of $J.iter(src.getFormat())) {
    $J.m(tgt.getFormatList(), "add", Code40_N.convertCode$1(t));
  }
  for (let t of $J.iter(src.getPatchFormat())) {
    let s = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.PatchMimeTypes');
    s.setValueAsString(t.getValueAsString());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(t, s);
    $J.m(tgt.getPatchFormatList(), "add", s);
  }
  for (let t of $J.iter(src.getImplementationGuide())) {
    $J.m(tgt.getImplementationGuideList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  for (let t of $J.iter(src.getRest())) {
    tgt.addRest(convertCapabilityStatementRestComponent$1(t));
  }
  for (let t of $J.iter(src.getMessaging())) {
    tgt.addMessaging(convertCapabilityStatementMessagingComponent$1(t));
  }
  for (let t of $J.iter(src.getDocument())) {
    tgt.addDocument(convertCapabilityStatementDocumentComponent$1(t));
  }
  return tgt;
}

function convertCapabilityStatement$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "identifier", "copyrightLabel", "acceptLanguage");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "actorDefinition");
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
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
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR4Code(src.getKindElement(), convertCapabilityStatementKind$2(src.getKindElement()), src.fhirType(), "kind"));
  }
  for (let t of $J.iter(src.getInstantiatesList())) {
    $J.m(tgt.getInstantiates(), "add", Canonical40_N.convertCanonical$2(t));
  }
  for (let t of $J.iter(src.getImportsList())) {
    $J.m(tgt.getImports(), "add", Canonical40_N.convertCanonical$2(t));
  }
  if (src.hasSoftware()) {
    tgt.setSoftware(convertCapabilityStatementSoftwareComponent$2(src.getSoftware()));
  }
  if (src.hasImplementation()) {
    tgt.setImplementation(convertCapabilityStatementImplementationComponent$2(src.getImplementation()));
  }
  if (src.hasFhirVersion()) {
    tgt.setFhirVersionElement(Enumerations40_N.convertFHIRVersion$2(src.getFhirVersionElement()));
  }
  for (let t of $J.iter(src.getFormatList())) {
    $J.m(tgt.getFormat(), "add", Code40_N.convertCode$2(t));
  }
  for (let t of $J.iter(src.getPatchFormatList())) {
    let c = $J.prim('r4', 'code', t.getCode());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(t, c);
    $J.m(tgt.getPatchFormat(), "add", c);
  }
  for (let t of $J.iter(src.getImplementationGuideList())) {
    $J.m(tgt.getImplementationGuide(), "add", Canonical40_N.convertCanonical$2(t));
  }
  for (let t of $J.iter(src.getRestList())) {
    tgt.addRest(convertCapabilityStatementRestComponent$2(t));
  }
  for (let t of $J.iter(src.getMessagingList())) {
    tgt.addMessaging(convertCapabilityStatementMessagingComponent$2(t));
  }
  for (let t of $J.iter(src.getDocumentList())) {
    tgt.addDocument(convertCapabilityStatementDocumentComponent$2(t));
  }
  return tgt;
}

function convertCapabilityStatement(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement'))) {
    return convertCapabilityStatement$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement'))) {
    return convertCapabilityStatement$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatement for ' + $J.describeArgs(a));
}
function convertCapabilityStatementKind$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.CapabilityStatementKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "capability":
        tgt.setValue("capability");
        break;
      case "requirements":
        tgt.setValue("requirements");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCapabilityStatementKind$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.CapabilityStatementKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "instance":
        tgt.setValue("instance");
        break;
      case "capability":
        tgt.setValue("capability");
        break;
      case "requirements":
        tgt.setValue("requirements");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCapabilityStatementKind(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCapabilityStatementKind$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCapabilityStatementKind$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementKind for ' + $J.describeArgs(a));
}
function convertCapabilityStatementSoftwareComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.software');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasReleaseDate()) {
    tgt.setReleaseDateElement(DateTime40_N.convertDateTime$1(src.getReleaseDateElement()));
  }
  return tgt;
}

function convertCapabilityStatementSoftwareComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.software');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasReleaseDate()) {
    tgt.setReleaseDateElement(DateTime40_N.convertDateTime$2(src.getReleaseDateElement()));
  }
  return tgt;
}

function convertCapabilityStatementSoftwareComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.software'))) {
    return convertCapabilityStatementSoftwareComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.software'))) {
    return convertCapabilityStatementSoftwareComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementSoftwareComponent for ' + $J.describeArgs(a));
}
function convertCapabilityStatementImplementationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.implementation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl$1(src.getUrlElement()));
  }
  if (src.hasCustodian()) {
    tgt.setCustodian(Reference40_N.convertReference$1(src.getCustodian()));
  }
  return tgt;
}

function convertCapabilityStatementImplementationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.implementation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl$2(src.getUrlElement()));
  }
  if (src.hasCustodian()) {
    tgt.setCustodian(Reference40_N.convertReference$2(src.getCustodian()));
  }
  return tgt;
}

function convertCapabilityStatementImplementationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.implementation'))) {
    return convertCapabilityStatementImplementationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.implementation'))) {
    return convertCapabilityStatementImplementationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementImplementationComponent for ' + $J.describeArgs(a));
}
function convertCapabilityStatementRestComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.rest');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertRestfulCapabilityMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  if (src.hasSecurity()) {
    tgt.setSecurity(convertCapabilityStatementRestSecurityComponent$1(src.getSecurity()));
  }
  for (let t of $J.iter(src.getResource())) {
    tgt.addResource(convertCapabilityStatementRestResourceComponent$1(t));
  }
  for (let t of $J.iter(src.getInteraction())) {
    tgt.addInteraction(convertSystemInteractionComponent$1(t));
  }
  for (let t of $J.iter(src.getSearchParam())) {
    tgt.addSearchParam(convertCapabilityStatementRestResourceSearchParamComponent$1(t));
  }
  for (let t of $J.iter(src.getOperation())) {
    tgt.addOperation(convertCapabilityStatementRestResourceOperationComponent$1(t));
  }
  for (let t of $J.iter(src.getCompartment())) {
    $J.m(tgt.getCompartmentList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  return tgt;
}

function convertCapabilityStatementRestComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.rest');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertRestfulCapabilityMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  if (src.hasSecurity()) {
    tgt.setSecurity(convertCapabilityStatementRestSecurityComponent$2(src.getSecurity()));
  }
  for (let t of $J.iter(src.getResourceList())) {
    tgt.addResource(convertCapabilityStatementRestResourceComponent$2(t));
  }
  for (let t of $J.iter(src.getInteractionList())) {
    tgt.addInteraction(convertSystemInteractionComponent$2(t));
  }
  for (let t of $J.iter(src.getSearchParamList())) {
    tgt.addSearchParam(convertCapabilityStatementRestResourceSearchParamComponent$2(t));
  }
  for (let t of $J.iter(src.getOperationList())) {
    tgt.addOperation(convertCapabilityStatementRestResourceOperationComponent$2(t));
  }
  for (let t of $J.iter(src.getCompartmentList())) {
    $J.m(tgt.getCompartment(), "add", Canonical40_N.convertCanonical$2(t));
  }
  return tgt;
}

function convertCapabilityStatementRestComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.rest'))) {
    return convertCapabilityStatementRestComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.rest'))) {
    return convertCapabilityStatementRestComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementRestComponent for ' + $J.describeArgs(a));
}
function convertRestfulCapabilityMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.RestfulCapabilityMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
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

function convertRestfulCapabilityMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.RestfulCapabilityMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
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

function convertRestfulCapabilityMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRestfulCapabilityMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRestfulCapabilityMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRestfulCapabilityMode for ' + $J.describeArgs(a));
}
function convertCapabilityStatementRestSecurityComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.rest.security');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCors()) {
    tgt.setCorsElement(Boolean40_N.convertBoolean$1(src.getCorsElement()));
  }
  for (let t of $J.iter(src.getService())) {
    tgt.addService(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$1(src.getDescriptionElement()));
  }
  return tgt;
}

function convertCapabilityStatementRestSecurityComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.rest.security');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCors()) {
    tgt.setCorsElement(Boolean40_N.convertBoolean$2(src.getCorsElement()));
  }
  for (let t of $J.iter(src.getServiceList())) {
    tgt.addService(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$2(src.getDescriptionElement()));
  }
  return tgt;
}

function convertCapabilityStatementRestSecurityComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.rest.security'))) {
    return convertCapabilityStatementRestSecurityComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.rest.security'))) {
    return convertCapabilityStatementRestSecurityComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementRestSecurityComponent for ' + $J.describeArgs(a));
}
function convertCapabilityStatementRestResourceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.rest.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("CapabilityStatement.rest.resource", "5.0", ["conditionalPatch"], CrossVersionElements40_N.urls("CapabilityStatement.rest.resource", "6.0", ["definition"])));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "CapabilityStatement.rest.resource", "5.0", "conditionalPatch");
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "CapabilityStatement.rest.resource", "6.0", "definition");
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUriFromCode(src.getTypeElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$1(src.getProfileElement()));
  }
  for (let t of $J.iter(src.getSupportedProfile())) {
    $J.m(tgt.getSupportedProfileList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  for (let t of $J.iter(src.getInteraction())) {
    tgt.addInteraction(convertResourceInteractionComponent$1(t));
  }
  if (src.hasVersioning()) {
    tgt.setVersioningElement(CrossVersionElements40_N.toR6Code(src.getVersioningElement(), convertResourceVersionPolicy$1(src.getVersioningElement()), src.fhirType(), "versioning"));
  }
  if (src.hasReadHistory()) {
    tgt.setReadHistoryElement(Boolean40_N.convertBoolean$1(src.getReadHistoryElement()));
  }
  if (src.hasUpdateCreate()) {
    tgt.setUpdateCreateElement(Boolean40_N.convertBoolean$1(src.getUpdateCreateElement()));
  }
  if (src.hasConditionalCreate()) {
    tgt.setConditionalCreateElement(Boolean40_N.convertBoolean$1(src.getConditionalCreateElement()));
  }
  if (src.hasConditionalRead()) {
    tgt.setConditionalReadElement(CrossVersionElements40_N.toR6Code(src.getConditionalReadElement(), convertConditionalReadStatus$1(src.getConditionalReadElement()), src.fhirType(), "conditionalRead"));
  }
  if (src.hasConditionalUpdate()) {
    tgt.setConditionalUpdateElement(Boolean40_N.convertBoolean$1(src.getConditionalUpdateElement()));
  }
  if (src.hasConditionalDelete()) {
    tgt.setConditionalDeleteElement(CrossVersionElements40_N.toR6Code(src.getConditionalDeleteElement(), convertConditionalDeleteStatus$1(src.getConditionalDeleteElement()), src.fhirType(), "conditionalDelete"));
  }
  tgt.setReferencePolicyList($J.m(src.getReferencePolicy(), "stream").map((...a) => convertReferenceHandlingPolicy(...a)).collect($J.Collectors.toList()));
  for (let t of $J.iter(src.getSearchInclude())) {
    $J.m(tgt.getSearchIncludeList(), "add", String40_N.convertString$1(t));
  }
  for (let t of $J.iter(src.getSearchRevInclude())) {
    $J.m(tgt.getSearchRevIncludeList(), "add", String40_N.convertString$1(t));
  }
  for (let t of $J.iter(src.getSearchParam())) {
    tgt.addSearchParam(convertCapabilityStatementRestResourceSearchParamComponent$1(t));
  }
  for (let t of $J.iter(src.getOperation())) {
    tgt.addOperation(convertCapabilityStatementRestResourceOperationComponent$1(t));
  }
  return tgt;
}

function convertCapabilityStatementRestResourceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.rest.resource');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "CapabilityStatement.rest.resource", tgt.getExtension(), "5.0", "conditionalPatch");
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "CapabilityStatement.rest.resource", tgt.getExtension(), "6.0", "definition");
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUriToCode(src.getTypeElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$2(src.getProfileElement()));
  }
  for (let t of $J.iter(src.getSupportedProfileList())) {
    $J.m(tgt.getSupportedProfile(), "add", Canonical40_N.convertCanonical$2(t));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  for (let t of $J.iter(src.getInteractionList())) {
    tgt.addInteraction(convertResourceInteractionComponent$2(t));
  }
  if (src.hasVersioning()) {
    tgt.setVersioningElement(CrossVersionElements40_N.toR4Code(src.getVersioningElement(), convertResourceVersionPolicy$2(src.getVersioningElement()), src.fhirType(), "versioning"));
  }
  if (src.hasReadHistory()) {
    tgt.setReadHistoryElement(Boolean40_N.convertBoolean$2(src.getReadHistoryElement()));
  }
  if (src.hasUpdateCreate()) {
    tgt.setUpdateCreateElement(Boolean40_N.convertBoolean$2(src.getUpdateCreateElement()));
  }
  if (src.hasConditionalCreate()) {
    tgt.setConditionalCreateElement(Boolean40_N.convertBoolean$2(src.getConditionalCreateElement()));
  }
  if (src.hasConditionalRead()) {
    tgt.setConditionalReadElement(CrossVersionElements40_N.toR4Code(src.getConditionalReadElement(), convertConditionalReadStatus$2(src.getConditionalReadElement()), src.fhirType(), "conditionalRead"));
  }
  if (src.hasConditionalUpdate()) {
    tgt.setConditionalUpdateElement(Boolean40_N.convertBoolean$2(src.getConditionalUpdateElement()));
  }
  if (src.hasConditionalDelete()) {
    tgt.setConditionalDeleteElement(CrossVersionElements40_N.toR4Code(src.getConditionalDeleteElement(), convertConditionalDeleteStatus$2(src.getConditionalDeleteElement()), src.fhirType(), "conditionalDelete"));
  }
  tgt.setReferencePolicy($J.m(src.getReferencePolicyList(), "stream").map((...a) => convertReferenceHandlingPolicy(...a)).collect($J.Collectors.toList()));
  for (let t of $J.iter(src.getSearchIncludeList())) {
    $J.m(tgt.getSearchInclude(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getSearchRevIncludeList())) {
    $J.m(tgt.getSearchRevInclude(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getSearchParamList())) {
    tgt.addSearchParam(convertCapabilityStatementRestResourceSearchParamComponent$2(t));
  }
  for (let t of $J.iter(src.getOperationList())) {
    tgt.addOperation(convertCapabilityStatementRestResourceOperationComponent$2(t));
  }
  return tgt;
}

function convertCapabilityStatementRestResourceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.rest.resource'))) {
    return convertCapabilityStatementRestResourceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.rest.resource'))) {
    return convertCapabilityStatementRestResourceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementRestResourceComponent for ' + $J.describeArgs(a));
}
function convertResourceVersionPolicy$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.ResourceVersionPolicy');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "no-version":
        tgt.setValue("no-version");
        break;
      case "versioned":
        tgt.setValue("versioned");
        break;
      case "versioned-update":
        tgt.setValue("versioned-update");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertResourceVersionPolicy$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.ResourceVersionPolicy');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "no-version":
        tgt.setValue("no-version");
        break;
      case "versioned":
        tgt.setValue("versioned");
        break;
      case "versioned-update":
        tgt.setValue("versioned-update");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertResourceVersionPolicy(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertResourceVersionPolicy$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertResourceVersionPolicy$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertResourceVersionPolicy for ' + $J.describeArgs(a));
}
function convertConditionalReadStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.ConditionalReadStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "not-supported":
        tgt.setValue("not-supported");
        break;
      case "modified-since":
        tgt.setValue("modified-since");
        break;
      case "not-match":
        tgt.setValue("not-match");
        break;
      case "full-support":
        tgt.setValue("full-support");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConditionalReadStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.ConditionalReadStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "not-supported":
        tgt.setValue("not-supported");
        break;
      case "modified-since":
        tgt.setValue("modified-since");
        break;
      case "not-match":
        tgt.setValue("not-match");
        break;
      case "full-support":
        tgt.setValue("full-support");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConditionalReadStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertConditionalReadStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertConditionalReadStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConditionalReadStatus for ' + $J.describeArgs(a));
}
function convertConditionalDeleteStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.ConditionalDeleteStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "not-supported":
        tgt.setValue("not-supported");
        break;
      case "single":
        tgt.setValue("single");
        break;
      case "multiple":
        tgt.setValue("multiple");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConditionalDeleteStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.ConditionalDeleteStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "not-supported":
        tgt.setValue("not-supported");
        break;
      case "single":
        tgt.setValue("single");
        break;
      case "multiple":
        tgt.setValue("multiple");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConditionalDeleteStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertConditionalDeleteStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertConditionalDeleteStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConditionalDeleteStatus for ' + $J.describeArgs(a));
}
function convertReferenceHandlingPolicy$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.ReferenceHandlingPolicy');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "literal":
        tgt.setValue("literal");
        break;
      case "logical":
        tgt.setValue("logical");
        break;
      case "resolves":
        tgt.setValue("resolves");
        break;
      case "enforced":
        tgt.setValue("enforced");
        break;
      case "local":
        tgt.setValue("local");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertReferenceHandlingPolicy$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.ReferenceHandlingPolicy');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "literal":
        tgt.setValue("literal");
        break;
      case "logical":
        tgt.setValue("logical");
        break;
      case "resolves":
        tgt.setValue("resolves");
        break;
      case "enforced":
        tgt.setValue("enforced");
        break;
      case "local":
        tgt.setValue("local");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertReferenceHandlingPolicy(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertReferenceHandlingPolicy$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertReferenceHandlingPolicy$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertReferenceHandlingPolicy for ' + $J.describeArgs(a));
}
function convertResourceInteractionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.rest.resource.interaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR6Code(src.getCodeElement(), convertTypeRestfulInteraction$1(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  return tgt;
}

function convertResourceInteractionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.rest.resource.interaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR4Code(src.getCodeElement(), convertTypeRestfulInteraction$2(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  return tgt;
}

function convertResourceInteractionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.rest.resource.interaction'))) {
    return convertResourceInteractionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.rest.resource.interaction'))) {
    return convertResourceInteractionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertResourceInteractionComponent for ' + $J.describeArgs(a));
}
function convertTypeRestfulInteraction$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.TypeRestfulInteraction');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "read":
        tgt.setValue("read");
        break;
      case "vread":
        tgt.setValue("vread");
        break;
      case "update":
        tgt.setValue("update");
        break;
      case "patch":
        tgt.setValue("patch");
        break;
      case "delete":
        tgt.setValue("delete");
        break;
      case "history-instance":
        tgt.setValue("history-instance");
        break;
      case "history-type":
        tgt.setValue("history-type");
        break;
      case "create":
        tgt.setValue("create");
        break;
      case "search-type":
        tgt.setValue("search-type");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTypeRestfulInteraction$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.TypeRestfulInteraction');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "read":
        tgt.setValue("read");
        break;
      case "vread":
        tgt.setValue("vread");
        break;
      case "update":
        tgt.setValue("update");
        break;
      case "patch":
        tgt.setValue("patch");
        break;
      case "delete":
        tgt.setValue("delete");
        break;
      case "history-instance":
        tgt.setValue("history-instance");
        break;
      case "history-type":
        tgt.setValue("history-type");
        break;
      case "create":
        tgt.setValue("create");
        break;
      case "search-type":
        tgt.setValue("search-type");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTypeRestfulInteraction(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTypeRestfulInteraction$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTypeRestfulInteraction$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTypeRestfulInteraction for ' + $J.describeArgs(a));
}
function convertCapabilityStatementRestResourceSearchParamComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.rest.resource.searchParam');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$1(src.getDefinitionElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Enumerations40_N.convertSearchParamType$1(src.getTypeElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  return tgt;
}

function convertCapabilityStatementRestResourceSearchParamComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.rest.resource.searchParam');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$2(src.getDefinitionElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Enumerations40_N.convertSearchParamType$2(src.getTypeElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  return tgt;
}

function convertCapabilityStatementRestResourceSearchParamComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.rest.resource.searchParam'))) {
    return convertCapabilityStatementRestResourceSearchParamComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.rest.resource.searchParam'))) {
    return convertCapabilityStatementRestResourceSearchParamComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementRestResourceSearchParamComponent for ' + $J.describeArgs(a));
}
function convertCapabilityStatementRestResourceOperationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.rest.resource.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$1(src.getDefinitionElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  return tgt;
}

function convertCapabilityStatementRestResourceOperationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.rest.resource.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$2(src.getDefinitionElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  return tgt;
}

function convertCapabilityStatementRestResourceOperationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.rest.resource.operation'))) {
    return convertCapabilityStatementRestResourceOperationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.rest.resource.operation'))) {
    return convertCapabilityStatementRestResourceOperationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementRestResourceOperationComponent for ' + $J.describeArgs(a));
}
function convertSystemInteractionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.rest.interaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR6Code(src.getCodeElement(), convertSystemRestfulInteraction$1(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  return tgt;
}

function convertSystemInteractionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.rest.interaction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR4Code(src.getCodeElement(), convertSystemRestfulInteraction$2(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  return tgt;
}

function convertSystemInteractionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.rest.interaction'))) {
    return convertSystemInteractionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.rest.interaction'))) {
    return convertSystemInteractionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSystemInteractionComponent for ' + $J.describeArgs(a));
}
function convertSystemRestfulInteraction$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.SystemRestfulInteraction');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "transaction":
        tgt.setValue("transaction");
        break;
      case "batch":
        tgt.setValue("batch");
        break;
      case "search-system":
        tgt.setValue("search-system");
        break;
      case "history-system":
        tgt.setValue("history-system");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSystemRestfulInteraction$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.SystemRestfulInteraction');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "transaction":
        tgt.setValue("transaction");
        break;
      case "batch":
        tgt.setValue("batch");
        break;
      case "search-system":
        tgt.setValue("search-system");
        break;
      case "history-system":
        tgt.setValue("history-system");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSystemRestfulInteraction(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSystemRestfulInteraction$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSystemRestfulInteraction$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSystemRestfulInteraction for ' + $J.describeArgs(a));
}
function convertCapabilityStatementMessagingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.messaging');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getEndpoint())) {
    tgt.addEndpoint(convertCapabilityStatementMessagingEndpointComponent$1(t));
  }
  if (src.hasReliableCache()) {
    tgt.setReliableCacheElement(UnsignedInt40_N.convertUnsignedInt$1(src.getReliableCacheElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  for (let t of $J.iter(src.getSupportedMessage())) {
    tgt.addSupportedMessage(convertCapabilityStatementMessagingSupportedMessageComponent$1(t));
  }
  return tgt;
}

function convertCapabilityStatementMessagingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.messaging');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getEndpointList())) {
    tgt.addEndpoint(convertCapabilityStatementMessagingEndpointComponent$2(t));
  }
  if (src.hasReliableCache()) {
    tgt.setReliableCacheElement(UnsignedInt40_N.convertUnsignedInt$2(src.getReliableCacheElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  for (let t of $J.iter(src.getSupportedMessageList())) {
    tgt.addSupportedMessage(convertCapabilityStatementMessagingSupportedMessageComponent$2(t));
  }
  return tgt;
}

function convertCapabilityStatementMessagingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.messaging'))) {
    return convertCapabilityStatementMessagingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.messaging'))) {
    return convertCapabilityStatementMessagingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementMessagingComponent for ' + $J.describeArgs(a));
}
function convertCapabilityStatementMessagingEndpointComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.messaging.endpoint');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasProtocol()) {
    tgt.setProtocol(Coding40_N.convertCoding$1(src.getProtocol()));
  }
  if (src.hasAddress()) {
    tgt.setAddressElement(Url40_N.convertUrl$1(src.getAddressElement()));
  }
  return tgt;
}

function convertCapabilityStatementMessagingEndpointComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.messaging.endpoint');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasProtocol()) {
    tgt.setProtocol(Coding40_N.convertCoding$2(src.getProtocol()));
  }
  if (src.hasAddress()) {
    tgt.setAddressElement(Url40_N.convertUrl$2(src.getAddressElement()));
  }
  return tgt;
}

function convertCapabilityStatementMessagingEndpointComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.messaging.endpoint'))) {
    return convertCapabilityStatementMessagingEndpointComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.messaging.endpoint'))) {
    return convertCapabilityStatementMessagingEndpointComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementMessagingEndpointComponent for ' + $J.describeArgs(a));
}
function convertCapabilityStatementMessagingSupportedMessageComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.messaging.supportedMessage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertEventCapabilityMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$1(src.getDefinitionElement()));
  }
  return tgt;
}

function convertCapabilityStatementMessagingSupportedMessageComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.messaging.supportedMessage');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertEventCapabilityMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$2(src.getDefinitionElement()));
  }
  return tgt;
}

function convertCapabilityStatementMessagingSupportedMessageComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.messaging.supportedMessage'))) {
    return convertCapabilityStatementMessagingSupportedMessageComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.messaging.supportedMessage'))) {
    return convertCapabilityStatementMessagingSupportedMessageComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementMessagingSupportedMessageComponent for ' + $J.describeArgs(a));
}
function convertEventCapabilityMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.EventCapabilityMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "sender":
        tgt.setValue("sender");
        break;
      case "receiver":
        tgt.setValue("receiver");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEventCapabilityMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.EventCapabilityMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "sender":
        tgt.setValue("sender");
        break;
      case "receiver":
        tgt.setValue("receiver");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEventCapabilityMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEventCapabilityMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEventCapabilityMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEventCapabilityMode for ' + $J.describeArgs(a));
}
function convertCapabilityStatementDocumentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CapabilityStatement.document');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertDocumentMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1(src.getDocumentationElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$1(src.getProfileElement()));
  }
  return tgt;
}

function convertCapabilityStatementDocumentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CapabilityStatement.document');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertDocumentMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  if (src.hasProfile()) {
    tgt.setProfileElement(Canonical40_N.convertCanonical$2(src.getProfileElement()));
  }
  return tgt;
}

function convertCapabilityStatementDocumentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CapabilityStatement.document'))) {
    return convertCapabilityStatementDocumentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CapabilityStatement.document'))) {
    return convertCapabilityStatementDocumentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCapabilityStatementDocumentComponent for ' + $J.describeArgs(a));
}
function convertDocumentMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CapabilityStatement.DocumentMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "producer":
        tgt.setValue("producer");
        break;
      case "consumer":
        tgt.setValue("consumer");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDocumentMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CapabilityStatement.DocumentMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "producer":
        tgt.setValue("producer");
        break;
      case "consumer":
        tgt.setValue("consumer");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDocumentMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDocumentMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDocumentMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentMode for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCapabilityStatement,
  convertCapabilityStatement$1,
  convertCapabilityStatement$2,
  convertCapabilityStatementKind,
  convertCapabilityStatementKind$1,
  convertCapabilityStatementKind$2,
  convertCapabilityStatementSoftwareComponent,
  convertCapabilityStatementSoftwareComponent$1,
  convertCapabilityStatementSoftwareComponent$2,
  convertCapabilityStatementImplementationComponent,
  convertCapabilityStatementImplementationComponent$1,
  convertCapabilityStatementImplementationComponent$2,
  convertCapabilityStatementRestComponent,
  convertCapabilityStatementRestComponent$1,
  convertCapabilityStatementRestComponent$2,
  convertRestfulCapabilityMode,
  convertRestfulCapabilityMode$1,
  convertRestfulCapabilityMode$2,
  convertCapabilityStatementRestSecurityComponent,
  convertCapabilityStatementRestSecurityComponent$1,
  convertCapabilityStatementRestSecurityComponent$2,
  convertCapabilityStatementRestResourceComponent,
  convertCapabilityStatementRestResourceComponent$1,
  convertCapabilityStatementRestResourceComponent$2,
  convertResourceVersionPolicy,
  convertResourceVersionPolicy$1,
  convertResourceVersionPolicy$2,
  convertConditionalReadStatus,
  convertConditionalReadStatus$1,
  convertConditionalReadStatus$2,
  convertConditionalDeleteStatus,
  convertConditionalDeleteStatus$1,
  convertConditionalDeleteStatus$2,
  convertReferenceHandlingPolicy,
  convertReferenceHandlingPolicy$1,
  convertReferenceHandlingPolicy$2,
  convertResourceInteractionComponent,
  convertResourceInteractionComponent$1,
  convertResourceInteractionComponent$2,
  convertTypeRestfulInteraction,
  convertTypeRestfulInteraction$1,
  convertTypeRestfulInteraction$2,
  convertCapabilityStatementRestResourceSearchParamComponent,
  convertCapabilityStatementRestResourceSearchParamComponent$1,
  convertCapabilityStatementRestResourceSearchParamComponent$2,
  convertCapabilityStatementRestResourceOperationComponent,
  convertCapabilityStatementRestResourceOperationComponent$1,
  convertCapabilityStatementRestResourceOperationComponent$2,
  convertSystemInteractionComponent,
  convertSystemInteractionComponent$1,
  convertSystemInteractionComponent$2,
  convertSystemRestfulInteraction,
  convertSystemRestfulInteraction$1,
  convertSystemRestfulInteraction$2,
  convertCapabilityStatementMessagingComponent,
  convertCapabilityStatementMessagingComponent$1,
  convertCapabilityStatementMessagingComponent$2,
  convertCapabilityStatementMessagingEndpointComponent,
  convertCapabilityStatementMessagingEndpointComponent$1,
  convertCapabilityStatementMessagingEndpointComponent$2,
  convertCapabilityStatementMessagingSupportedMessageComponent,
  convertCapabilityStatementMessagingSupportedMessageComponent$1,
  convertCapabilityStatementMessagingSupportedMessageComponent$2,
  convertEventCapabilityMode,
  convertEventCapabilityMode$1,
  convertEventCapabilityMode$2,
  convertCapabilityStatementDocumentComponent,
  convertCapabilityStatementDocumentComponent$1,
  convertCapabilityStatementDocumentComponent$2,
  convertDocumentMode,
  convertDocumentMode$1,
  convertDocumentMode$2
});
