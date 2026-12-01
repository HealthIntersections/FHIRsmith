//
// Generated from conv40_N/resources40_N/Group40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const UnsignedInt40_N = require('../datatypes40_N/primitive40_N/UnsignedInt40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const ACTIVE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Group.active";
const STATUS_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-Group.status";
const MEMBERSHIP_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-Group.membership";

function convertGroup$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Group');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Group", "5.0", ["description"], CrossVersionElements40_N.urls("Group", "6.0", ["url", "version", "title", "experimental", "date", "publisher", "contact", "purpose", "copyright", "copyrightLabel", "useContext", "combinationMethod", "combinationThreshold"], VersionConvertorConstants.EXT_VERSION_ALGORITHM)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "description");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "url", "version", "title", "experimental", "date", "publisher", "contact", "purpose", "copyright", "copyrightLabel", "useContext", "combinationMethod", "combinationThreshold");
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasActive()) {
    if (src.getActiveElement().hasExtension(STATUS_EXTENSION_URL)) {
      tgt.setStatus($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.PublicationStatus', src.getActiveElement().getExtensionByUrl(STATUS_EXTENSION_URL).getValue().primitiveValue()));
    } else if (src.getActive()) {
      tgt.setStatus("active");
    } else {
      tgt.setStatus("unknown");
      tgt.getStatusElement().addExtension(ACTIVE_EXTENSION_URL, $J.prim('r6', 'boolean', false));
    }
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getActiveElement(), tgt.getStatusElement(), STATUS_EXTENSION_URL);
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertGroupType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasActual()) {
    tgt.setMembership(src.getActualElement().hasExtension(MEMBERSHIP_EXTENSION_URL) ? $J.enumFromCode('org.hl7.fhir.model.core.Group.GroupMembershipBasis', src.getActualElement().getExtensionByUrl(MEMBERSHIP_EXTENSION_URL).getValue().primitiveValue()) : (src.getActual() ? "enumerated" : "definitional"));
  }
  if (src.hasActual()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getActualElement(), tgt.getMembershipElement(), MEMBERSHIP_EXTENSION_URL);
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantityElement(UnsignedInt40_N.convertUnsignedInt$1(src.getQuantityElement()));
  }
  if (src.hasManagingEntity()) {
    tgt.setManagingEntity(Reference40_N.convertReference$1(src.getManagingEntity()));
  }
  for (let t of $J.iter(src.getCharacteristic())) {
    tgt.addCharacteristic(convertGroupCharacteristicComponent$1(t));
  }
  for (let t of $J.iter(src.getMember())) {
    tgt.addMember(convertGroupMemberComponent$1(t));
  }
  return tgt;
}

function convertGroup$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Group');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "description");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "url", "version", "title", "experimental", "date", "publisher", "contact", "purpose", "copyright", "copyrightLabel", "useContext", "combinationMethod", "combinationThreshold");
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setActive(src.getStatus() === "active");
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getStatusElement(), tgt.getActiveElement(), ACTIVE_EXTENSION_URL);
    if ((src.getStatus() !== "active") && (!((src.getStatus() === "unknown") && src.getStatusElement().hasExtension(ACTIVE_EXTENSION_URL)))) {
      tgt.getActiveElement().addExtension(STATUS_EXTENSION_URL, $J.prim('r4', 'code', src.getStatusElement().getCode()));
    }
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertGroupType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasMembership()) {
    tgt.setActual(src.getMembership() === "enumerated");
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getMembershipElement(), tgt.getActualElement());
    if (src.getMembership() === "conceptual") {
      tgt.getActualElement().addExtension(MEMBERSHIP_EXTENSION_URL, $J.prim('r4', 'code', src.getMembershipElement().getCode()));
    }
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasQuantity()) {
    tgt.setQuantityElement(UnsignedInt40_N.convertUnsignedInt$2(src.getQuantityElement()));
  }
  if (src.hasManagingEntity()) {
    tgt.setManagingEntity(Reference40_N.convertReference$2(src.getManagingEntity()));
  }
  for (let t of $J.iter(src.getCharacteristicList())) {
    tgt.addCharacteristic(convertGroupCharacteristicComponent$2(t));
  }
  for (let t of $J.iter(src.getMemberList())) {
    tgt.addMember(convertGroupMemberComponent$2(t));
  }
  return tgt;
}

function convertGroup(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Group'))) {
    return convertGroup$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Group'))) {
    return convertGroup$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGroup for ' + $J.describeArgs(a));
}
function convertGroupType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Group.GroupType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "person":
        tgt.setValue("person");
        break;
      case "animal":
        tgt.setValue("animal");
        break;
      case "practitioner":
        tgt.setValue("practitioner");
        break;
      case "device":
        tgt.setValue("device");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertGroupType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Group.GroupType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "person":
        tgt.setValue("person");
        break;
      case "animal":
        tgt.setValue("animal");
        break;
      case "practitioner":
        tgt.setValue("practitioner");
        break;
      case "device":
        tgt.setValue("device");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertGroupType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertGroupType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertGroupType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGroupType for ' + $J.describeArgs(a));
}
function convertGroupCharacteristicComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Group.characteristic');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Group.characteristic", "6.0", ["value", "description", "method", "formula", "determiner", "offset", "instances", "duration", "relativeTime"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Group.characteristic", "6.0", "value", "description", "method", "formula", "determiner", "offset", "instances", "duration", "relativeTime");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasExclude()) {
    tgt.setExcludeElement(Boolean40_N.convertBoolean$1(src.getExcludeElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  return tgt;
}

function convertGroupCharacteristicComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Group.characteristic');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Group.characteristic", tgt.getExtension(), "6.0", "description", "method", "formula", "determiner", "offset", "instances", "duration", "relativeTime");
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasValue()) {
    if (($J.isInstance(src.getValue(), 'r6', 'UriType')) || ($J.isInstance(src.getValue(), 'r6', 'Expression'))) {
      CrossVersionElements40_N.elementsToExtensionsForPath(src, "Group.characteristic", tgt.getExtension(), "6.0", "value");
    } else {
      tgt.setValue($J.context('40_N').getVersionConvertor_40_N().convertType(src.getValue()));
    }
  }
  if (src.hasExclude()) {
    tgt.setExcludeElement(Boolean40_N.convertBoolean$2(src.getExcludeElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  return tgt;
}

function convertGroupCharacteristicComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Group.characteristic'))) {
    return convertGroupCharacteristicComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Group.characteristic'))) {
    return convertGroupCharacteristicComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGroupCharacteristicComponent for ' + $J.describeArgs(a));
}
function convertGroupMemberComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Group.member');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Group.member", "6.0", ["involvement"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Group.member", "6.0", "involvement");
  if (src.hasEntity()) {
    tgt.setEntity(Reference40_N.convertReference$1(src.getEntity()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasInactive()) {
    tgt.setInactiveElement(Boolean40_N.convertBoolean$1(src.getInactiveElement()));
  }
  return tgt;
}

function convertGroupMemberComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Group.member');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Group.member", tgt.getExtension(), "6.0", "involvement");
  if (src.hasEntity()) {
    tgt.setEntity(Reference40_N.convertReference$2(src.getEntity()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasInactive()) {
    tgt.setInactiveElement(Boolean40_N.convertBoolean$2(src.getInactiveElement()));
  }
  return tgt;
}

function convertGroupMemberComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Group.member'))) {
    return convertGroupMemberComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Group.member'))) {
    return convertGroupMemberComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGroupMemberComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  ACTIVE_EXTENSION_URL,
  STATUS_EXTENSION_URL,
  MEMBERSHIP_EXTENSION_URL,
  convertGroup,
  convertGroup$1,
  convertGroup$2,
  convertGroupType,
  convertGroupType$1,
  convertGroupType$2,
  convertGroupCharacteristicComponent,
  convertGroupCharacteristicComponent$1,
  convertGroupCharacteristicComponent$2,
  convertGroupMemberComponent,
  convertGroupMemberComponent$1,
  convertGroupMemberComponent$2
});
