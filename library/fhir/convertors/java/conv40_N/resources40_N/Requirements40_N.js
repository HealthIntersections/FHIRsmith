//
// Generated from conv40_N/resources40_N/Requirements40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');

const URL_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.url";
const VERSION_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.version";
const NAME_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.name";
const TITLE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.title";
const STATUS_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.status";
const EXPERIMENTAL_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.experimental";
const DATE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.date";
const PUBLISHER_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.publisher";
const CONTACT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.contact";
const DESCRIPTION_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.description";
const USE_CONTEXT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.useContext";
const JURISDICTION_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.jurisdiction";
const PURPOSE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.purpose";
const COPYRIGHT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.copyright";
const COPYRIGHT_LABEL_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.copyrightLabel";
const DERIVED_FROM_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.derivedFrom";
const ACTOR_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.actor";
const REFERENCE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.reference";
const STATEMENT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement";
const V5 = ["url", "version", "versionAlgorithm", "name", "title", "status", "experimental", "date", "publisher", "contact", "description", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "derivedFrom", "reference"];
const V6 = ["imports", "actor", "statement"];

function convertRequirements$1(src) {
  if (src == null) {
    return null;
  }
  if (!src.getCode().hasCoding("http://hl7.org/fhir/fhir-types", "Requirements")) {
    throw new $J.FHIRException("Error in logic: this basic resource is not an Requirements");
  }
  let tgt = $J.create('r6', 'Requirements');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Requirements", "5.0", V5, CrossVersionElements40_N.urls("Requirements", "6.0", V6, ACTOR_EXTENSION_URL, STATEMENT_EXTENSION_URL)));
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  for (let ext of $J.iter(src.getExtensionsByUrl(ACTOR_EXTENSION_URL))) {
    tgt.addActor().setReferenceElement(Canonical40_N.convertCanonical$1($J.cast(ext.getValue(), 'r4', 'CanonicalType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(STATEMENT_EXTENSION_URL))) {
    convertRequirementsStatement(ext, tgt.addStatement());
  }
  return tgt;
}

function convertRequirements$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Basic');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  tgt.getCode().getCodingFirstRep().setSystem("http://hl7.org/fhir/fhir-types").setCode("Requirements");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  return tgt;
}

function convertRequirements(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Basic'))) {
    return convertRequirements$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Requirements'))) {
    return convertRequirements$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRequirements for ' + $J.describeArgs(a));
}
function convertRequirementsStatement(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.key", "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.label", "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.conformance", "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.requirement", "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.derivedFrom", "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.satisfiedBy", "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.reference", "http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.source");
  if (src.hasExtension("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.key")) {
    tgt.setKeyElement(Id40_N.convertId$1($J.cast(src.getExtensionByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.key").getValue(), 'r4', 'IdType')));
  }
  if (src.hasExtension("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.label")) {
    tgt.setLabelElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.label").getValue(), 'r4', 'StringType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.conformance"))) {
    tgt.addConformance($J.enumFromCode('org.hl7.fhir.model.core.Requirements.ConformanceExpectation', ext.getValue().primitiveValue()));
  }
  if (src.hasExtension("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.requirement")) {
    tgt.setRequirementElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.requirement").getValue(), 'r4', 'MarkdownType')));
  }
  if (src.hasExtension("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.derivedFrom")) {
    tgt.getDerivedFrom().setReferenceElement(Canonical40_N.convertCanonical$1($J.cast(src.getExtensionByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.derivedFrom").getValue(), 'r4', 'CanonicalType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.satisfiedBy"))) {
    $J.m(tgt.getSatisfiedByList(), "add", Url40_N.convertUrl$1($J.cast(ext.getValue(), 'r4', 'UrlType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.reference"))) {
    $J.m(tgt.getReferenceList(), "add", Url40_N.convertUrl$1($J.cast(ext.getValue(), 'r4', 'UrlType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl("http://hl7.org/fhir/5.0/StructureDefinition/extension-Requirements.statement.source"))) {
    $J.m(tgt.getSourceList(), "add", Reference40_N.convertReference$1($J.cast(ext.getValue(), 'r4', 'Reference')));
  }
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
  DERIVED_FROM_EXTENSION_URL,
  ACTOR_EXTENSION_URL,
  REFERENCE_EXTENSION_URL,
  STATEMENT_EXTENSION_URL,
  V5,
  V6,
  convertRequirements,
  convertRequirements$1,
  convertRequirements$2,
  convertRequirementsStatement
});
