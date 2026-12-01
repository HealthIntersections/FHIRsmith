//
// Generated from conv40_N/resources40_N/StructureMap40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const Enumerations40_N = require('./Enumerations40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Integer40_N = require('../datatypes40_N/primitive40_N/Integer40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');

const CONTEXT_TYPE_URL = CrossVersionElements40_N.url("StructureMap.group.rule.target", "4.0", "contextType");

function convertStructureMap$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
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
  for (let t of $J.iter(src.getStructure())) {
    tgt.addStructure(convertStructureMapStructureComponent$1(t));
  }
  for (let t of $J.iter(src.getImport())) {
    $J.m(tgt.getImportList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  for (let t of $J.iter(src.getGroup())) {
    tgt.addGroup(convertStructureMapGroupComponent$1(t));
  }
  return tgt;
}

function convertStructureMap$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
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
  for (let t of $J.iter(src.getStructureList())) {
    tgt.addStructure(convertStructureMapStructureComponent$2(t));
  }
  for (let t of $J.iter(src.getImportList())) {
    $J.m(tgt.getImport(), "add", Canonical40_N.convertCanonical$2(t));
  }
  for (let t of $J.iter(src.getGroupList())) {
    tgt.addGroup(convertStructureMapGroupComponent$2(t));
  }
  return tgt;
}

function convertStructureMap(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap'))) {
    return convertStructureMap$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap'))) {
    return convertStructureMap$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMap for ' + $J.describeArgs(a));
}
function convertStructureMapStructureComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.structure');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Canonical40_N.convertCanonical$1(src.getUrlElement()));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertStructureMapModelMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasAlias()) {
    tgt.setAliasElement(String40_N.convertString$1(src.getAliasElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$1(src.getDocumentationElement()));
  }
  return tgt;
}

function convertStructureMapStructureComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.structure');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Canonical40_N.convertCanonical$2(src.getUrlElement()));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertStructureMapModelMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasAlias()) {
    tgt.setAliasElement(String40_N.convertString$2(src.getAliasElement()));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$2(src.getDocumentationElement()));
  }
  return tgt;
}

function convertStructureMapStructureComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.structure'))) {
    return convertStructureMapStructureComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.structure'))) {
    return convertStructureMapStructureComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapStructureComponent for ' + $J.describeArgs(a));
}
function convertStructureMapModelMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.fml.StructureMap.StructureMapModelModeVS');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "source":
        tgt.setValue("source");
        break;
      case "queried":
        tgt.setValue("queried");
        break;
      case "target":
        tgt.setValue("target");
        break;
      case "produced":
        tgt.setValue("produced");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapModelMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureMap.StructureMapModelMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "source":
        tgt.setValue("source");
        break;
      case "queried":
        tgt.setValue("queried");
        break;
      case "target":
        tgt.setValue("target");
        break;
      case "produced":
        tgt.setValue("produced");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapModelMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStructureMapModelMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStructureMapModelMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapModelMode for ' + $J.describeArgs(a));
}
function convertStructureMapGroupComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertIdToString(src.getNameElement()));
  }
  if (src.hasExtends()) {
    tgt.setExtendsElement(Id40_N.convertId$1(src.getExtendsElement()));
  }
  if (src.hasTypeMode()) {
    tgt.setTypeModeElement(CrossVersionElements40_N.toR6Code(src.getTypeModeElement(), convertStructureMapGroupTypeMode$1(src.getTypeModeElement()), src.fhirType(), "typeMode"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$1(src.getDocumentationElement()));
  }
  for (let t of $J.iter(src.getInput())) {
    tgt.addInput(convertStructureMapGroupInputComponent$1(t));
  }
  for (let t of $J.iter(src.getRule())) {
    tgt.addRule(convertStructureMapGroupRuleComponent$1(t));
  }
  return tgt;
}

function convertStructureMapGroupComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$3(src.getNameElement()));
  }
  if (src.hasExtends()) {
    tgt.setExtendsElement(Id40_N.convertId$2(src.getExtendsElement()));
  }
  if (src.hasTypeMode()) {
    tgt.setTypeModeElement(CrossVersionElements40_N.toR4Code(src.getTypeModeElement(), convertStructureMapGroupTypeMode$2(src.getTypeModeElement()), src.fhirType(), "typeMode"));
  } else {
    tgt.setTypeMode("none");
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$2(src.getDocumentationElement()));
  }
  for (let t of $J.iter(src.getInputList())) {
    tgt.addInput(convertStructureMapGroupInputComponent$2(t));
  }
  for (let t of $J.iter(src.getRuleList())) {
    tgt.addRule(convertStructureMapGroupRuleComponent$2(t));
  }
  return tgt;
}

function convertStructureMapGroupComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.group'))) {
    return convertStructureMapGroupComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.group'))) {
    return convertStructureMapGroupComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupComponent for ' + $J.describeArgs(a));
}
function convertStructureMapGroupTypeMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.fml.StructureMap.StructureMapGroupTypeModeVS');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "none":
        if (!src.hasId() && !src.hasExtension()) {
          return null;
        }
        tgt.setValue(null);
        break;
      case "types":
        tgt.setValue("types");
        break;
      case "type-and-types":
        tgt.setValue("type-and-types");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapGroupTypeMode$2(src) {
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureMap.StructureMapGroupTypeMode');
  if ((src == null) || $J.m(src, "isEmpty")) {
    tgt.setValue("none");
    return tgt;
  }
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "types":
        tgt.setValue("types");
        break;
      case "type-and-types":
        tgt.setValue("type-and-types");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapGroupTypeMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStructureMapGroupTypeMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStructureMapGroupTypeMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupTypeMode for ' + $J.describeArgs(a));
}
function convertStructureMapGroupInputComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.group.input');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$1(src.getNameElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(String40_N.convertString$1(src.getTypeElement()));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertStructureMapInputMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$1(src.getDocumentationElement()));
  }
  return tgt;
}

function convertStructureMapGroupInputComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.group.input');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$2(src.getNameElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(String40_N.convertString$2(src.getTypeElement()));
  }
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertStructureMapInputMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$2(src.getDocumentationElement()));
  }
  return tgt;
}

function convertStructureMapGroupInputComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.group.input'))) {
    return convertStructureMapGroupInputComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.group.input'))) {
    return convertStructureMapGroupInputComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupInputComponent for ' + $J.describeArgs(a));
}
function convertStructureMapInputMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.fml.StructureMap.StructureMapInputModeVS');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "source":
        tgt.setValue("source");
        break;
      case "target":
        tgt.setValue("target");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapInputMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureMap.StructureMapInputMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "source":
        tgt.setValue("source");
        break;
      case "target":
        tgt.setValue("target");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapInputMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStructureMapInputMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStructureMapInputMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapInputMode for ' + $J.describeArgs(a));
}
function convertStructureMapGroupRuleComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.group.rule');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$1(src.getNameElement()));
  }
  for (let t of $J.iter(src.getSource())) {
    tgt.addSource(convertStructureMapGroupRuleSourceComponent$1(t));
  }
  for (let t of $J.iter(src.getTarget())) {
    tgt.addTarget(convertStructureMapGroupRuleTargetComponent$1(t));
  }
  for (let t of $J.iter(src.getRule())) {
    tgt.addRule(convertStructureMapGroupRuleComponent$1(t));
  }
  for (let t of $J.iter(src.getDependent())) {
    tgt.addDependent(convertStructureMapGroupRuleDependentComponent$1(t));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$1(src.getDocumentationElement()));
  }
  return tgt;
}

function convertStructureMapGroupRuleComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.group.rule');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$2(src.getNameElement()));
  }
  for (let t of $J.iter(src.getSourceList())) {
    tgt.addSource(convertStructureMapGroupRuleSourceComponent$2(t));
  }
  for (let t of $J.iter(src.getTargetList())) {
    tgt.addTarget(convertStructureMapGroupRuleTargetComponent$2(t));
  }
  for (let t of $J.iter(src.getRuleList())) {
    tgt.addRule(convertStructureMapGroupRuleComponent$2(t));
  }
  for (let t of $J.iter(src.getDependentList())) {
    tgt.addDependent(convertStructureMapGroupRuleDependentComponent$2(t));
  }
  if (src.hasDocumentation()) {
    tgt.setDocumentationElement(String40_N.convertString$2(src.getDocumentationElement()));
  }
  return tgt;
}

function convertStructureMapGroupRuleComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.group.rule'))) {
    return convertStructureMapGroupRuleComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.group.rule'))) {
    return convertStructureMapGroupRuleComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupRuleComponent for ' + $J.describeArgs(a));
}
function convertStructureMapGroupRuleSourceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.group.rule.source');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasContext()) {
    tgt.setContextElement(Id40_N.convertId$1(src.getContextElement()));
  }
  if (src.hasMin()) {
    tgt.setMinElement(Integer40_N.convertIntegerToUnsigned(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$1(src.getMaxElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(String40_N.convertString$1(src.getTypeElement()));
  }
  if (src.hasDefaultValue()) {
    tgt.setDefaultValueElement($J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(src.getDefaultValue()), 'r6', 'StringType'));
  }
  if (src.hasElement()) {
    $J.m(tgt.getElementList(), "add", String40_N.convertString$1(src.getElementElement()));
  }
  if (src.hasListMode()) {
    tgt.setListModeElement(CrossVersionElements40_N.toR6Code(src.getListModeElement(), convertStructureMapSourceListMode$1(src.getListModeElement()), src.fhirType(), "listMode"));
  }
  if (src.hasVariable()) {
    tgt.setVariableElement(Id40_N.convertId$1(src.getVariableElement()));
  }
  if (src.hasCondition()) {
    tgt.setConditionElement(String40_N.convertString$1(src.getConditionElement()));
  }
  if (src.hasCheck()) {
    tgt.setCheckElement(String40_N.convertString$1(src.getCheckElement()));
  }
  if (src.hasLogMessage()) {
    tgt.setLogMessageElement(String40_N.convertString$1(src.getLogMessageElement()));
  }
  return tgt;
}

function convertStructureMapGroupRuleSourceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.group.rule.source');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasContext()) {
    tgt.setContextElement(Id40_N.convertId$2(src.getContextElement()));
  }
  if (src.hasMin()) {
    tgt.setMinElement(Integer40_N.convertInteger$3(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$2(src.getMaxElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(String40_N.convertString$2(src.getTypeElement()));
  }
  if (src.hasDefaultValue()) {
    tgt.setDefaultValue($J.context('40_N').getVersionConvertor_40_N().convertType(src.getDefaultValueElement()));
  }
  if (src.hasElement()) {
    tgt.setElementElement(String40_N.convertString$2(src.getElementElement()));
  }
  if (src.hasListMode()) {
    tgt.setListModeElement(CrossVersionElements40_N.toR4Code(src.getListModeElement(), convertStructureMapSourceListMode$2(src.getListModeElement()), src.fhirType(), "listMode"));
  }
  if (src.hasVariable()) {
    tgt.setVariableElement(Id40_N.convertId$2(src.getVariableElement()));
  }
  if (src.hasCondition()) {
    tgt.setConditionElement(String40_N.convertString$2(src.getConditionElement()));
  }
  if (src.hasCheck()) {
    tgt.setCheckElement(String40_N.convertString$2(src.getCheckElement()));
  }
  if (src.hasLogMessage()) {
    tgt.setLogMessageElement(String40_N.convertString$2(src.getLogMessageElement()));
  }
  return tgt;
}

function convertStructureMapGroupRuleSourceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.group.rule.source'))) {
    return convertStructureMapGroupRuleSourceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.group.rule.source'))) {
    return convertStructureMapGroupRuleSourceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupRuleSourceComponent for ' + $J.describeArgs(a));
}
function convertStructureMapSourceListMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.fml.StructureMap.StructureMapSourceListModeVS');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "first":
        tgt.setValue("first");
        break;
      case "not_first":
        tgt.setValue("not_first");
        break;
      case "last":
        tgt.setValue("last");
        break;
      case "not_last":
        tgt.setValue("not_last");
        break;
      case "only_one":
        tgt.setValue("only_one");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapSourceListMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureMap.StructureMapSourceListMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "first":
        tgt.setValue("first");
        break;
      case "not_first":
        tgt.setValue("not_first");
        break;
      case "last":
        tgt.setValue("last");
        break;
      case "not_last":
        tgt.setValue("not_last");
        break;
      case "only_one":
        tgt.setValue("only_one");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapSourceListMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStructureMapSourceListMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStructureMapSourceListMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapSourceListMode for ' + $J.describeArgs(a));
}
function convertStructureMapGroupRuleTargetComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.group.rule.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasContext()) {
    tgt.setContextElement(Id40_N.convertIdToString(src.getContextElement()));
  }
  if (src.hasContextType() ? ((((src.getContextType() !== "variable") || !src.hasContext()) || src.getContextTypeElement().hasId()) || src.getContextTypeElement().hasExtension()) : src.hasContext()) {
    let ct = $J.prim('r6', 'code', src.hasContextType() ? src.getContextTypeElement().getValueAsString() : "");
    if (src.hasContextType()) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getContextTypeElement(), ct);
    }
    tgt.addExtension(CONTEXT_TYPE_URL, ct);
  }
  if (src.hasElement()) {
    $J.m(tgt.getElementList(), "add", String40_N.convertString$1(src.getElementElement()));
  }
  if (src.hasVariable()) {
    tgt.setVariableElement(Id40_N.convertId$1(src.getVariableElement()));
  }
  tgt.setListModeList($J.m(src.getListMode(), "stream").map((...a) => convertStructureMapTargetListMode(...a)).collect($J.Collectors.toList()));
  if (src.hasListRuleId()) {
    tgt.setListRuleIdElement(Id40_N.convertId$1(src.getListRuleIdElement()));
  }
  if (src.hasTransform()) {
    tgt.setTransformElement(CrossVersionElements40_N.toR6Code(src.getTransformElement(), convertStructureMapTransform$1(src.getTransformElement()), src.fhirType(), "transform"));
  }
  for (let t of $J.iter(src.getParameter())) {
    tgt.addParameter(convertStructureMapGroupRuleTargetParameterComponent$1(t));
  }
  return tgt;
}

function convertStructureMapGroupRuleTargetComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.group.rule.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasContext()) {
    tgt.setContextElement(Id40_N.convertId$3(src.getContextElement()));
  }
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(CONTEXT_TYPE_URL, "equals", e.getUrl()));
  if (src.hasExtension(CONTEXT_TYPE_URL)) {
    let ct = src.getExtensionString(CONTEXT_TYPE_URL);
    if ((ct != null) && !$J.m(ct, "isEmpty")) {
      tgt.getContextTypeElement().setValueAsString(ct);
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(CONTEXT_TYPE_URL).getValue(), tgt.getContextTypeElement());
    }
  } else if (src.hasContext()) {
    tgt.setContextType("variable");
  }
  if (src.hasElement()) {
    tgt.setElementElement(String40_N.convertString$2(src.getElementElement()));
  }
  if (src.hasVariable()) {
    tgt.setVariableElement(Id40_N.convertId$2(src.getVariableElement()));
  }
  tgt.setListMode($J.m(src.getListModeList(), "stream").map((...a) => convertStructureMapTargetListMode(...a)).collect($J.Collectors.toList()));
  if (src.hasListRuleId()) {
    tgt.setListRuleIdElement(Id40_N.convertId$2(src.getListRuleIdElement()));
  }
  if (src.hasTransform()) {
    tgt.setTransformElement(CrossVersionElements40_N.toR4Code(src.getTransformElement(), convertStructureMapTransform$2(src.getTransformElement()), src.fhirType(), "transform"));
  }
  for (let t of $J.iter(src.getParameterList())) {
    tgt.addParameter(convertStructureMapGroupRuleTargetParameterComponent$2(t));
  }
  return tgt;
}

function convertStructureMapGroupRuleTargetComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.group.rule.target'))) {
    return convertStructureMapGroupRuleTargetComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.group.rule.target'))) {
    return convertStructureMapGroupRuleTargetComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupRuleTargetComponent for ' + $J.describeArgs(a));
}
function convertStructureMapTargetListMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.fml.StructureMap.StructureMapTargetListModeVS');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "first":
        tgt.setValue("first");
        break;
      case "share":
        tgt.setValue("share");
        break;
      case "last":
        tgt.setValue("last");
        break;
      case "collate":
        tgt.setValue("single");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapTargetListMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureMap.StructureMapTargetListMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "first":
        tgt.setValue("first");
        break;
      case "share":
        tgt.setValue("share");
        break;
      case "last":
        tgt.setValue("last");
        break;
      case "single":
        tgt.setValue("collate");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapTargetListMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStructureMapTargetListMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStructureMapTargetListMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapTargetListMode for ' + $J.describeArgs(a));
}
function convertStructureMapTransform$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.fml.StructureMap.StructureMapTransformVS');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "create":
        tgt.setValue("create");
        break;
      case "copy":
        tgt.setValue("copy");
        break;
      case "truncate":
        tgt.setValue("truncate");
        break;
      case "escape":
        tgt.setValue("escape");
        break;
      case "cast":
        tgt.setValue("cast");
        break;
      case "append":
        tgt.setValue("append");
        break;
      case "translate":
        tgt.setValue("translate");
        break;
      case "reference":
        tgt.setValue("reference");
        break;
      case "dateOp":
        tgt.setValue("dateOp");
        break;
      case "uuid":
        tgt.setValue("uuid");
        break;
      case "pointer":
        tgt.setValue("pointer");
        break;
      case "evaluate":
        tgt.setValue("evaluate");
        break;
      case "cc":
        tgt.setValue("cc");
        break;
      case "c":
        tgt.setValue("c");
        break;
      case "qty":
        tgt.setValue("qty");
        break;
      case "id":
        tgt.setValue("id");
        break;
      case "cp":
        tgt.setValue("cp");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapTransform$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureMap.StructureMapTransform');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "create":
        tgt.setValue("create");
        break;
      case "copy":
        tgt.setValue("copy");
        break;
      case "truncate":
        tgt.setValue("truncate");
        break;
      case "escape":
        tgt.setValue("escape");
        break;
      case "cast":
        tgt.setValue("cast");
        break;
      case "append":
        tgt.setValue("append");
        break;
      case "translate":
        tgt.setValue("translate");
        break;
      case "reference":
        tgt.setValue("reference");
        break;
      case "dateOp":
        tgt.setValue("dateOp");
        break;
      case "uuid":
        tgt.setValue("uuid");
        break;
      case "pointer":
        tgt.setValue("pointer");
        break;
      case "evaluate":
        tgt.setValue("evaluate");
        break;
      case "cc":
        tgt.setValue("cc");
        break;
      case "c":
        tgt.setValue("c");
        break;
      case "qty":
        tgt.setValue("qty");
        break;
      case "id":
        tgt.setValue("id");
        break;
      case "cp":
        tgt.setValue("cp");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureMapTransform(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStructureMapTransform$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStructureMapTransform$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapTransform for ' + $J.describeArgs(a));
}
function convertStructureMapGroupRuleTargetParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.group.rule.target.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertStructureMapGroupRuleTargetParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.group.rule.target.parameter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertStructureMapGroupRuleTargetParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.group.rule.target.parameter'))) {
    return convertStructureMapGroupRuleTargetParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.group.rule.target.parameter'))) {
    return convertStructureMapGroupRuleTargetParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupRuleTargetParameterComponent for ' + $J.describeArgs(a));
}
function convertStructureMapGroupRuleDependentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureMap.group.rule.dependent');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$1(src.getNameElement()));
  }
  for (let t of $J.iter(src.getVariable())) {
    tgt.addParameter().setValue(convertVariableStringToParameterDataType(t));
  }
  return tgt;
}

function convertStructureMapGroupRuleDependentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureMap.group.rule.dependent');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(Id40_N.convertId$2(src.getNameElement()));
  }
  for (let t of $J.iter(src.getParameterList())) {
    $J.m(tgt.getVariable(), "add", convertStructureMapGroupRuleDependentParameterComponentToString(t));
  }
  return tgt;
}

function convertStructureMapGroupRuleDependentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureMap.group.rule.dependent'))) {
    return convertStructureMapGroupRuleDependentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureMap.group.rule.dependent'))) {
    return convertStructureMapGroupRuleDependentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureMapGroupRuleDependentComponent for ' + $J.describeArgs(a));
}
function convertVariableStringToParameterDataType(src) {
  if (src.hasExtension($J.Extensions.EXT_ORIGINAL_VARIABLE_TYPE)) {
    return $J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl($J.Extensions.EXT_ORIGINAL_VARIABLE_TYPE).getValue());
  } else {
    let tgt = $J.prim('r6', 'id');
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
    if (src.hasValue()) {
      tgt.setValueAsString(src.getValueAsString());
    }
    return tgt;
  }
}

function convertVariableStringToGuessedParameterDataType(it) {
  let stringValue = it.asStringValue();
  if (!$J.FHIRPathConstant.isFHIRPathConstant(stringValue)) {
    return $J.prim('r6', 'id', stringValue);
  } else if ($J.FHIRPathConstant.isFHIRPathStringConstant(stringValue)) {
    return $J.prim('r6', 'string', stringValue);
  } else {
    return convertVariableStringToGuessedParameterConstantType(stringValue);
  }
}

function convertVariableStringToGuessedParameterConstantType(stringValue) {
  if ($J.Utilities.isInteger(stringValue)) {
    return $J.prim('r6', 'integer', stringValue);
  } else if ($J.Utilities.isDecimal(stringValue, false)) {
    return $J.prim('r6', 'decimal', stringValue);
  } else if ($J.Utilities.existsInList(stringValue, "true", "false")) {
    return $J.prim('r6', 'boolean', $J.m(stringValue, "equals", "true"));
  } else {
    return $J.prim('r6', 'string', stringValue);
  }
}

function convertStructureMapGroupRuleTargetParameterComponentToString(src) {
  let tgt = $J.prim('r4', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValueIdType()) {
    tgt.setValueAsString(src.getValueIdType().getValueAsString());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getValueIdType(), tgt);
  } else if (src.hasValue()) {
    tgt.addExtension($J.Extensions.EXT_ORIGINAL_VARIABLE_TYPE, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getValue()));
  }
  return tgt;
}

function convertStructureMapGroupRuleDependentParameterComponentToString(src) {
  let tgt = $J.prim('r4', 'string');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValueIdType()) {
    tgt.setValueAsString(src.getValueIdType().getValueAsString());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getValueIdType(), tgt);
  } else if (src.hasValue()) {
    tgt.addExtension($J.Extensions.EXT_ORIGINAL_VARIABLE_TYPE, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getValue()));
  }
  return tgt;
}

Object.assign(module.exports, {
  CONTEXT_TYPE_URL,
  convertStructureMap,
  convertStructureMap$1,
  convertStructureMap$2,
  convertStructureMapStructureComponent,
  convertStructureMapStructureComponent$1,
  convertStructureMapStructureComponent$2,
  convertStructureMapModelMode,
  convertStructureMapModelMode$1,
  convertStructureMapModelMode$2,
  convertStructureMapGroupComponent,
  convertStructureMapGroupComponent$1,
  convertStructureMapGroupComponent$2,
  convertStructureMapGroupTypeMode,
  convertStructureMapGroupTypeMode$1,
  convertStructureMapGroupTypeMode$2,
  convertStructureMapGroupInputComponent,
  convertStructureMapGroupInputComponent$1,
  convertStructureMapGroupInputComponent$2,
  convertStructureMapInputMode,
  convertStructureMapInputMode$1,
  convertStructureMapInputMode$2,
  convertStructureMapGroupRuleComponent,
  convertStructureMapGroupRuleComponent$1,
  convertStructureMapGroupRuleComponent$2,
  convertStructureMapGroupRuleSourceComponent,
  convertStructureMapGroupRuleSourceComponent$1,
  convertStructureMapGroupRuleSourceComponent$2,
  convertStructureMapSourceListMode,
  convertStructureMapSourceListMode$1,
  convertStructureMapSourceListMode$2,
  convertStructureMapGroupRuleTargetComponent,
  convertStructureMapGroupRuleTargetComponent$1,
  convertStructureMapGroupRuleTargetComponent$2,
  convertStructureMapTargetListMode,
  convertStructureMapTargetListMode$1,
  convertStructureMapTargetListMode$2,
  convertStructureMapTransform,
  convertStructureMapTransform$1,
  convertStructureMapTransform$2,
  convertStructureMapGroupRuleTargetParameterComponent,
  convertStructureMapGroupRuleTargetParameterComponent$1,
  convertStructureMapGroupRuleTargetParameterComponent$2,
  convertStructureMapGroupRuleDependentComponent,
  convertStructureMapGroupRuleDependentComponent$1,
  convertStructureMapGroupRuleDependentComponent$2,
  convertVariableStringToParameterDataType,
  convertVariableStringToGuessedParameterDataType,
  convertVariableStringToGuessedParameterConstantType,
  convertStructureMapGroupRuleTargetParameterComponentToString,
  convertStructureMapGroupRuleDependentParameterComponentToString
});
