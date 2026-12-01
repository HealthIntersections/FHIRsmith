//
// Generated from conv40_N/resources40_N/NamingSystem40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const R5_ELEMENTS = ["identifier", "experimental", "purpose", "copyright", "approvalDate", "lastReviewDate", "effectivePeriod", "topic", "author", "editor", "reviewer", "endorser", "relatedArtifact", "copyrightLabel"];

function convertNamingSystem$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NamingSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("NamingSystem", "5.0", R5_ELEMENTS, VersionConvertorConstants.EXT_NAMINGSYSTEM_URL, VersionConvertorConstants.EXT_NAMINGSYSTEM_VERSION, VersionConvertorConstants.EXT_NAMINGSYSTEM_TITLE, VersionConvertorConstants.EXT_VERSION_ALGORITHM));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", R5_ELEMENTS);
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  if ($J.m(src.getExtensionsByUrl(VersionConvertorConstants.EXT_NAMINGSYSTEM_URL), "size") === 1) {
    tgt.setUrlElement(Uri40_N.convertUri$1($J.cast(src.getExtensionByUrl(VersionConvertorConstants.EXT_NAMINGSYSTEM_URL).getValue(), 'r4', 'UriType')));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_NAMINGSYSTEM_VERSION)) {
    tgt.setVersionElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(VersionConvertorConstants.EXT_NAMINGSYSTEM_VERSION).getValue(), 'r4', 'StringType')));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_NAMINGSYSTEM_TITLE)) {
    tgt.setTitleElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl(VersionConvertorConstants.EXT_NAMINGSYSTEM_TITLE).getValue(), 'r4', 'StringType')));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$1(src.getStatusElement()));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR6Code(src.getKindElement(), convertNamingSystemType$1(src.getKindElement()), src.fhirType(), "kind"));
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
  if (src.hasResponsible()) {
    tgt.setResponsibleElement(String40_N.convertString$1(src.getResponsibleElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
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
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertStringToMarkdown(src.getUsageElement()));
  }
  for (let t of $J.iter(src.getUniqueId())) {
    tgt.addUniqueId(convertNamingSystemUniqueIdComponent$1(t));
  }
  return tgt;
}

function convertNamingSystem$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NamingSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, VersionConvertorConstants.EXT_NAMINGSYSTEM_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", R5_ELEMENTS);
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasUrlElement()) {
    $J.m(tgt.getExtension(), "add", $J.create('r4', 'Extension').setUrl(VersionConvertorConstants.EXT_NAMINGSYSTEM_URL).setValue(Uri40_N.convertUri$2(src.getUrlElement())));
  }
  if (src.hasVersionElement()) {
    $J.m(tgt.getExtension(), "add", $J.create('r4', 'Extension').setUrl(VersionConvertorConstants.EXT_NAMINGSYSTEM_VERSION).setValue(String40_N.convertString$2(src.getVersionElement())));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitleElement()) {
    $J.m(tgt.getExtension(), "add", $J.create('r4', 'Extension').setUrl(VersionConvertorConstants.EXT_NAMINGSYSTEM_TITLE).setValue(String40_N.convertString$2(src.getTitleElement())));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$2(src.getStatusElement()));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR4Code(src.getKindElement(), convertNamingSystemType$2(src.getKindElement()), src.fhirType(), "kind"));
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
  if (src.hasResponsible()) {
    tgt.setResponsibleElement(String40_N.convertString$2(src.getResponsibleElement()));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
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
  if (src.hasUsage()) {
    tgt.setUsageElement(String40_N.convertString$2(src.getUsageElement()));
  }
  for (let t of $J.iter(src.getUniqueIdList())) {
    tgt.addUniqueId(convertNamingSystemUniqueIdComponent$2(t));
  }
  return tgt;
}

function convertNamingSystem(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NamingSystem'))) {
    return convertNamingSystem$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NamingSystem'))) {
    return convertNamingSystem$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNamingSystem for ' + $J.describeArgs(a));
}
function convertNamingSystemType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.NamingSystem.NamingSystemType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "codesystem":
        tgt.setValue("codesystem");
        break;
      case "identifier":
        tgt.setValue("identifier");
        break;
      case "root":
        tgt.setValue("root");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNamingSystemType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.NamingSystem.NamingSystemType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "codesystem":
        tgt.setValue("codesystem");
        break;
      case "identifier":
        tgt.setValue("identifier");
        break;
      case "root":
        tgt.setValue("root");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNamingSystemType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertNamingSystemType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertNamingSystemType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNamingSystemType for ' + $J.describeArgs(a));
}
function convertNamingSystemUniqueIdComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'NamingSystem.uniqueId');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("NamingSystem.uniqueId", "5.0", ["authoritative"]));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "authoritative");
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertNamingSystemIdentifierType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  if (src.hasPreferred()) {
    tgt.setPreferredElement(Boolean40_N.convertBoolean$1(src.getPreferredElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$1(src.getCommentElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertNamingSystemUniqueIdComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'NamingSystem.uniqueId');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "authoritative");
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertNamingSystemIdentifierType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  if (src.hasPreferred()) {
    tgt.setPreferredElement(Boolean40_N.convertBoolean$2(src.getPreferredElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertNamingSystemUniqueIdComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'NamingSystem.uniqueId'))) {
    return convertNamingSystemUniqueIdComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'NamingSystem.uniqueId'))) {
    return convertNamingSystemUniqueIdComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNamingSystemUniqueIdComponent for ' + $J.describeArgs(a));
}
function convertNamingSystemIdentifierType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.NamingSystem.NamingSystemIdentifierType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "oid":
        tgt.setValue("oid");
        break;
      case "uuid":
        tgt.setValue("uuid");
        break;
      case "uri":
        tgt.setValue("uri");
        break;
      case "other":
        tgt.setValue("other");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNamingSystemIdentifierType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.NamingSystem.NamingSystemIdentifierType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "oid":
        tgt.setValue("oid");
        break;
      case "uuid":
        tgt.setValue("uuid");
        break;
      case "uri":
        tgt.setValue("uri");
        break;
      case "other":
        tgt.setValue("other");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNamingSystemIdentifierType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertNamingSystemIdentifierType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertNamingSystemIdentifierType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNamingSystemIdentifierType for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  R5_ELEMENTS,
  convertNamingSystem,
  convertNamingSystem$1,
  convertNamingSystem$2,
  convertNamingSystemType,
  convertNamingSystemType$1,
  convertNamingSystemType$2,
  convertNamingSystemUniqueIdComponent,
  convertNamingSystemUniqueIdComponent$1,
  convertNamingSystemUniqueIdComponent$2,
  convertNamingSystemIdentifierType,
  convertNamingSystemIdentifierType$1,
  convertNamingSystemIdentifierType$2
});
