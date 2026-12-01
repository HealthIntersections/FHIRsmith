//
// Generated from conv40_N/resources40_N/ActorDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');

const URL_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.url";
const VERSION_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.version";
const NAME_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.name";
const TITLE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.title";
const STATUS_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.status";
const EXPERIMENTAL_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.experimental";
const DATE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.date";
const PUBLISHER_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.publisher";
const CONTACT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.contact";
const DESCRIPTION_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.description";
const USE_CONTEXT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.useContext";
const JURISDICTION_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.jurisdiction";
const PURPOSE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.purpose";
const COPYRIGHT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.copyright";
const COPYRIGHT_LABEL_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.copyrightLabel";
const TYPE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.type";
const DOCUMENTATION_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.documentation";
const REFERENCE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.reference";
const CAPABILITIES_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.capabilities";
const DERIVED_FROM_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ActorDefinition.derivedFrom";
const IGNORED_EXTENSION_URLS = [URL_EXTENSION_URL, VERSION_EXTENSION_URL, NAME_EXTENSION_URL, TITLE_EXTENSION_URL, STATUS_EXTENSION_URL, EXPERIMENTAL_EXTENSION_URL, DATE_EXTENSION_URL, PUBLISHER_EXTENSION_URL, CONTACT_EXTENSION_URL, DESCRIPTION_EXTENSION_URL, USE_CONTEXT_EXTENSION_URL, JURISDICTION_EXTENSION_URL, PURPOSE_EXTENSION_URL, COPYRIGHT_EXTENSION_URL, COPYRIGHT_LABEL_EXTENSION_URL, TYPE_EXTENSION_URL, DOCUMENTATION_EXTENSION_URL, REFERENCE_EXTENSION_URL, CAPABILITIES_EXTENSION_URL, DERIVED_FROM_EXTENSION_URL];

function convertActorDefinition$1(src) {
  if (src == null) {
    return null;
  }
  if (!src.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "ActorDefinition")) {
    throw new $J.FHIRException("Error in logic: this basic resource is not an ActorDefinition");
  }
  let tgt = $J.create('r6', 'ActorDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, IGNORED_EXTENSION_URLS);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasExtension(URL_EXTENSION_URL)) {
    tgt.setUrlElement(Uri40_N.convertUri$1($J.cast(src.getExtensionByUrl(URL_EXTENSION_URL).getValue(), 'r4', 'UriType')));
  }
  if (src.hasExtension(VERSION_EXTENSION_URL)) {
    tgt.setVersionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(VERSION_EXTENSION_URL).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(NAME_EXTENSION_URL)) {
    tgt.setNameElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(NAME_EXTENSION_URL).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(TITLE_EXTENSION_URL)) {
    tgt.setTitleElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(TITLE_EXTENSION_URL).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(STATUS_EXTENSION_URL)) {
    tgt.setStatus($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.PublicationStatus', src.getExtensionByUrl(STATUS_EXTENSION_URL).getValue().primitiveValue()));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(STATUS_EXTENSION_URL).getValue(), tgt.getStatusElement());
  }
  if (src.hasExtension(EXPERIMENTAL_EXTENSION_URL)) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$1($J.cast(src.getExtensionByUrl(EXPERIMENTAL_EXTENSION_URL).getValue(), 'r4', 'BooleanType')));
  }
  if (src.hasExtension(DATE_EXTENSION_URL)) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1($J.cast(src.getExtensionByUrl(DATE_EXTENSION_URL).getValue(), 'r4', 'DateTimeType')));
  }
  if (src.hasExtension(PUBLISHER_EXTENSION_URL)) {
    tgt.setPublisherElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(PUBLISHER_EXTENSION_URL).getValue(), 'r4', 'StringType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(CONTACT_EXTENSION_URL))) {
    tgt.addContact(ContactDetail40_N.convertContactDetail$1($J.cast(ext.getValue(), 'r4', 'ContactDetail')));
  }
  if (src.hasExtension(DESCRIPTION_EXTENSION_URL)) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(DESCRIPTION_EXTENSION_URL).getValue(), 'r4', 'MarkdownType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(USE_CONTEXT_EXTENSION_URL))) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext$1($J.cast(ext.getValue(), 'r4', 'UsageContext')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(JURISDICTION_EXTENSION_URL))) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept$1($J.cast(ext.getValue(), 'r4', 'CodeableConcept')));
  }
  if (src.hasExtension(PURPOSE_EXTENSION_URL)) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(PURPOSE_EXTENSION_URL).getValue(), 'r4', 'MarkdownType')));
  }
  if (src.hasExtension(COPYRIGHT_EXTENSION_URL)) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(COPYRIGHT_EXTENSION_URL).getValue(), 'r4', 'MarkdownType')));
  }
  if (src.hasExtension(COPYRIGHT_LABEL_EXTENSION_URL)) {
    tgt.setCopyrightLabelElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(COPYRIGHT_LABEL_EXTENSION_URL).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(TYPE_EXTENSION_URL)) {
    tgt.setType($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.ActorDefinitionActorType', src.getExtensionByUrl(TYPE_EXTENSION_URL).getValue().primitiveValue()));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(TYPE_EXTENSION_URL).getValue(), tgt.getTypeElement());
  }
  if (src.hasExtension(DOCUMENTATION_EXTENSION_URL)) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl(DOCUMENTATION_EXTENSION_URL).getValue(), 'r4', 'MarkdownType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(REFERENCE_EXTENSION_URL))) {
    $J.m(tgt.getReferenceList(), "add", Url40_N.convertUrl$1($J.cast(ext.getValue(), 'r4', 'UrlType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(DERIVED_FROM_EXTENSION_URL))) {
    $J.m(tgt.getBaseDefinitionList(), "add", Canonical40_N.convertCanonical$1($J.cast(ext.getValue(), 'r4', 'CanonicalType')));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertActorDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Basic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  tgt.getCode().getCodingFirstRep().setSystem("http://hl7.org/fhir/fhir-types").setCode("ActorDefinition");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasUrl()) {
    tgt.addExtension(URL_EXTENSION_URL, Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.addExtension(VERSION_EXTENSION_URL, String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.addExtension(NAME_EXTENSION_URL, String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.addExtension(TITLE_EXTENSION_URL, String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.addExtension(STATUS_EXTENSION_URL, codeWithElement($J.m(src.getStatus(), "toCode"), src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.addExtension(EXPERIMENTAL_EXTENSION_URL, Boolean40_N.convertBoolean$2(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.addExtension(DATE_EXTENSION_URL, DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.addExtension(PUBLISHER_EXTENSION_URL, String40_N.convertString$2(src.getPublisherElement()));
  }
  for (let cd of $J.iter(src.getContactList())) {
    tgt.addExtension(CONTACT_EXTENSION_URL, ContactDetail40_N.convertContactDetail$2(cd));
  }
  if (src.hasDescription()) {
    tgt.addExtension(DESCRIPTION_EXTENSION_URL, MarkDown40_N.convertMarkdown$2(src.getDescriptionElement()));
  }
  for (let cd of $J.iter(src.getUseContextList())) {
    tgt.addExtension(USE_CONTEXT_EXTENSION_URL, UsageContext40_N.convertUsageContext$2(cd));
  }
  for (let cd of $J.iter(src.getJurisdictionList())) {
    tgt.addExtension(JURISDICTION_EXTENSION_URL, CodeableConcept40_N.convertCodeableConcept$2(cd));
  }
  if (src.hasPurpose()) {
    tgt.addExtension(PURPOSE_EXTENSION_URL, MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.addExtension(COPYRIGHT_EXTENSION_URL, MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasCopyrightLabel()) {
    tgt.addExtension(COPYRIGHT_LABEL_EXTENSION_URL, String40_N.convertString$2(src.getCopyrightLabelElement()));
  }
  if (src.hasType()) {
    tgt.addExtension(TYPE_EXTENSION_URL, codeWithElement($J.m(src.getType(), "toCode"), src.getTypeElement()));
  }
  if (src.hasDocumentation()) {
    tgt.addExtension(DOCUMENTATION_EXTENSION_URL, MarkDown40_N.convertMarkdown$2(src.getDocumentationElement()));
  }
  for (let ref of $J.iter(src.getReferenceList())) {
    tgt.addExtension(REFERENCE_EXTENSION_URL, Url40_N.convertUrl$2(ref));
  }
  for (let ct of $J.iter(src.getBaseDefinitionList())) {
    tgt.addExtension(DERIVED_FROM_EXTENSION_URL, Canonical40_N.convertCanonical$2(ct));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertActorDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Basic'))) {
    return convertActorDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ActorDefinition'))) {
    return convertActorDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertActorDefinition for ' + $J.describeArgs(a));
}
function codeWithElement(code, element) {
  let tgt = $J.prim('r4', 'code', code);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(element, tgt);
  return tgt;
}

Object.assign(module.exports, {
  URL_EXTENSION_URL,
  VERSION_EXTENSION_URL,
  NAME_EXTENSION_URL,
  TITLE_EXTENSION_URL,
  STATUS_EXTENSION_URL,
  EXPERIMENTAL_EXTENSION_URL,
  DATE_EXTENSION_URL,
  PUBLISHER_EXTENSION_URL,
  CONTACT_EXTENSION_URL,
  DESCRIPTION_EXTENSION_URL,
  USE_CONTEXT_EXTENSION_URL,
  JURISDICTION_EXTENSION_URL,
  PURPOSE_EXTENSION_URL,
  COPYRIGHT_EXTENSION_URL,
  COPYRIGHT_LABEL_EXTENSION_URL,
  TYPE_EXTENSION_URL,
  DOCUMENTATION_EXTENSION_URL,
  REFERENCE_EXTENSION_URL,
  CAPABILITIES_EXTENSION_URL,
  DERIVED_FROM_EXTENSION_URL,
  IGNORED_EXTENSION_URLS,
  convertActorDefinition,
  convertActorDefinition$1,
  convertActorDefinition$2,
  codeWithElement
});
