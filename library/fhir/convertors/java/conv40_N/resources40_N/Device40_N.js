//
// Generated from conv40_N/resources40_N/Device40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Base64Binary40_N = require('../datatypes40_N/primitive40_N/Base64Binary40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const DeviceNameType40_N = require('./DeviceNameType40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Quantity40_N = require('../datatypes40_N/general40_N/Quantity40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');

const NAME_TYPE_CONCEPT_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-Device.name.type";
const NAME_TYPE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Device.deviceName.type";
const UDI_ENTRY_TYPE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Device.udiCarrier.entryType";
const BIOLOGICAL_SOURCE_EVENT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Device.biologicalSourceEvent";

function convertDevice$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Device');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Device", "5.0", ["availabilityStatus", "category", "type"], CrossVersionElements40_N.urls("Device", "6.0", ["additive"], BIOLOGICAL_SOURCE_EVENT_EXTENSION_URL)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "availabilityStatus", "category");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "additive");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Device", tgt.getExtension(), "statusReason", "patient", "owner", "url");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Reference40_N.convertReferenceToCanonical$2(src.getDefinition(), CrossVersionElements40_N.url("Device", "4.0", "definition")));
  }
  for (let t of $J.iter(src.getUdiCarrier())) {
    tgt.addUdiCarrier(convertDeviceUdiCarrierComponent$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertFHIRDeviceStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasExtension(BIOLOGICAL_SOURCE_EVENT_EXTENSION_URL)) {
    tgt.setBiologicalSourceEvent(Identifier40_N.convertIdentifier$1($J.cast(src.getExtensionByUrl(BIOLOGICAL_SOURCE_EVENT_EXTENSION_URL).getValue(), 'r4', 'Identifier')));
  } else if (src.hasDistinctIdentifier()) {
    tgt.getBiologicalSourceEvent().setValueElement(String40_N.convertString$1(src.getDistinctIdentifierElement()));
  }
  if (src.hasManufacturer()) {
    tgt.setManufacturerElement(String40_N.convertString$1(src.getManufacturerElement()));
  }
  if (src.hasManufactureDate()) {
    tgt.setManufactureDateElement(DateTime40_N.convertDateTime$1(src.getManufactureDateElement()));
  }
  if (src.hasExpirationDate()) {
    tgt.setExpirationDateElement(DateTime40_N.convertDateTime$1(src.getExpirationDateElement()));
  }
  if (src.hasLotNumber()) {
    tgt.setLotNumberElement(String40_N.convertString$1(src.getLotNumberElement()));
  }
  if (src.hasSerialNumber()) {
    tgt.setSerialNumberElement(String40_N.convertString$1(src.getSerialNumberElement()));
  }
  for (let t of $J.iter(src.getDeviceName())) {
    tgt.addName(convertDeviceDeviceNameComponent$1(t));
  }
  if (src.hasModelNumber()) {
    tgt.setModelNumberElement(String40_N.convertString$1(src.getModelNumberElement()));
  }
  if (src.hasPartNumber()) {
    tgt.setPartNumberElement(String40_N.convertString$1(src.getPartNumberElement()));
  }
  if (src.hasType()) {
    tgt.addType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "type");
  for (let t of $J.iter(src.getSpecialization())) {
    tgt.addConformsTo(convertDeviceSpecializationComponent$1(t));
  }
  for (let t of $J.iter(src.getVersion())) {
    tgt.addDeviceVersion(convertDeviceVersionComponent$1(t));
  }
  for (let t of $J.iter(src.getProperty())) {
    if (($J.m(t.getValueQuantity(), "size") + $J.m(t.getValueCode(), "size")) <= 1) {
      tgt.addProperty(convertDevicePropertyComponent$1(t));
    } else {
      let count = $J.m(tgt.getPropertyList(), "size");
      for (let q of $J.iter(t.getValueQuantity())) {
        convertDevicePropertyHeader(t, tgt.addProperty(), $J.same(($J.m(tgt.getPropertyList(), "size") - 1), count)).setValue(Quantity40_N.convertQuantity$1(q));
      }
      for (let c of $J.iter(t.getValueCode())) {
        convertDevicePropertyHeader(t, tgt.addProperty(), $J.same(($J.m(tgt.getPropertyList(), "size") - 1), count)).setValue(CodeableConcept40_N.convertCodeableConcept$1(c));
      }
    }
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactPoint40_N.convertContactPoint$1(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getSafety())) {
    tgt.addSafety(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasParent()) {
    tgt.setParent(Reference40_N.convertReference$1(src.getParent()));
  }
  return tgt;
}

function convertDevice$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Device');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Device", "4.0", ["statusReason", "patient", "owner", "url"]));
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "availabilityStatus", "category");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "additive");
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Device", "statusReason", "patient", "owner", "url");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasDefinition()) {
    tgt.setDefinition(Reference40_N.convertCanonicalToReference$1(src.getDefinitionElement(), CrossVersionElements40_N.url("Device", "4.0", "definition")));
  }
  for (let t of $J.iter(src.getUdiCarrierList())) {
    tgt.addUdiCarrier(convertDeviceUdiCarrierComponent$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertFHIRDeviceStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasBiologicalSourceEvent()) {
    let bse = src.getBiologicalSourceEvent();
    if (bse.hasValue()) {
      tgt.setDistinctIdentifierElement(String40_N.convertString$2(bse.getValueElement()));
    }
    if ((((((bse.hasSystem() || bse.hasUse()) || bse.hasType()) || bse.hasPeriod()) || bse.hasAssigner()) || bse.hasId()) || bse.hasExtension()) {
      tgt.addExtension(BIOLOGICAL_SOURCE_EVENT_EXTENSION_URL, Identifier40_N.convertIdentifier$2(bse));
    }
  }
  if (src.hasManufacturer()) {
    tgt.setManufacturerElement(String40_N.convertString$2(src.getManufacturerElement()));
  }
  if (src.hasManufactureDate()) {
    tgt.setManufactureDateElement(DateTime40_N.convertDateTime$2(src.getManufactureDateElement()));
  }
  if (src.hasExpirationDate()) {
    tgt.setExpirationDateElement(DateTime40_N.convertDateTime$2(src.getExpirationDateElement()));
  }
  if (src.hasLotNumber()) {
    tgt.setLotNumberElement(String40_N.convertString$2(src.getLotNumberElement()));
  }
  if (src.hasSerialNumber()) {
    tgt.setSerialNumberElement(String40_N.convertString$2(src.getSerialNumberElement()));
  }
  for (let t of $J.iter(src.getNameList())) {
    tgt.addDeviceName(convertDeviceDeviceNameComponent$2(t));
  }
  if (src.hasModelNumber()) {
    tgt.setModelNumberElement(String40_N.convertString$2(src.getModelNumberElement()));
  }
  if (src.hasPartNumber()) {
    tgt.setPartNumberElement(String40_N.convertString$2(src.getPartNumberElement()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    if (!tgt.hasType()) {
      tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("Device", "5.0", "type"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  for (let t of $J.iter(src.getConformsToList())) {
    tgt.addSpecialization(convertDeviceSpecializationComponent$2(t));
  }
  for (let t of $J.iter(src.getDeviceVersionList())) {
    tgt.addVersion(convertDeviceVersionComponent$2(t));
  }
  for (let t of $J.iter(src.getPropertyList())) {
    let p = convertDevicePropertyComponent$2(t);
    if ($J.m(tgt.getProperty(), "isEmpty") || !mergeProperty($J.m(tgt.getProperty(), "get", $J.m(tgt.getProperty(), "size") - 1), p)) {
      tgt.addProperty(p);
    }
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactPoint40_N.convertContactPoint$2(t));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getSafetyList())) {
    tgt.addSafety(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasParent()) {
    tgt.setParent(Reference40_N.convertReference$2(src.getParent()));
  }
  return tgt;
}

function convertDevice(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Device'))) {
    return convertDevice$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Device'))) {
    return convertDevice$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDevice for ' + $J.describeArgs(a));
}
function convertFHIRDeviceStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Device.FHIRDeviceStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      case "unknown":
        tgt.setValue(null);
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFHIRDeviceStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Device.FHIRDeviceStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "inactive":
        tgt.setValue("inactive");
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

function convertFHIRDeviceStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertFHIRDeviceStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertFHIRDeviceStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFHIRDeviceStatus for ' + $J.describeArgs(a));
}
function convertDeviceUdiCarrierComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Device.udiCarrier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Device.udiCarrier", "6.0", ["deviceIdentifierSystem"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Device.udiCarrier", "6.0", "deviceIdentifierSystem");
  if (src.hasDeviceIdentifier()) {
    tgt.setDeviceIdentifierElement(String40_N.convertString$1(src.getDeviceIdentifierElement()));
  }
  if (src.hasIssuer()) {
    tgt.setIssuerElement(Uri40_N.convertUri$1(src.getIssuerElement()));
  }
  if (src.hasJurisdiction()) {
    tgt.setJurisdictionElement(Uri40_N.convertUri$1(src.getJurisdictionElement()));
  }
  if (src.hasCarrierAIDC()) {
    tgt.setCarrierAIDCElement(Base64Binary40_N.convertBase64Binary$1(src.getCarrierAIDCElement()));
  }
  if (src.hasCarrierHRF()) {
    tgt.setCarrierHRFElement(String40_N.convertString$1(src.getCarrierHRFElement()));
  }
  if (src.hasEntryType()) {
    tgt.setEntryTypeElement(CrossVersionElements40_N.toR6Code(src.getEntryTypeElement(), convertUDIEntryType$1(src.getEntryTypeElement()), src.fhirType(), "entryType"));
  }
  return tgt;
}

function convertDeviceUdiCarrierComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Device.udiCarrier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Device.udiCarrier", tgt.getExtension(), "6.0", "deviceIdentifierSystem");
  if (src.hasDeviceIdentifier()) {
    tgt.setDeviceIdentifierElement(String40_N.convertString$2(src.getDeviceIdentifierElement()));
  }
  if (src.hasIssuer()) {
    tgt.setIssuerElement(Uri40_N.convertUri$2(src.getIssuerElement()));
  }
  if (src.hasJurisdiction()) {
    tgt.setJurisdictionElement(Uri40_N.convertUri$2(src.getJurisdictionElement()));
  }
  if (src.hasCarrierAIDC()) {
    tgt.setCarrierAIDCElement(Base64Binary40_N.convertBase64Binary$2(src.getCarrierAIDCElement()));
  }
  if (src.hasCarrierHRF()) {
    tgt.setCarrierHRFElement(String40_N.convertString$2(src.getCarrierHRFElement()));
  }
  if (src.hasEntryType()) {
    tgt.setEntryTypeElement(CrossVersionElements40_N.toR4Code(src.getEntryTypeElement(), convertUDIEntryType$2(src.getEntryTypeElement()), src.fhirType(), "entryType"));
  }
  return tgt;
}

function convertDeviceUdiCarrierComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Device.udiCarrier'))) {
    return convertDeviceUdiCarrierComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Device.udiCarrier'))) {
    return convertDeviceUdiCarrierComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceUdiCarrierComponent for ' + $J.describeArgs(a));
}
function convertUDIEntryType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Device.UDIEntryType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, UDI_ENTRY_TYPE_EXTENSION_URL);
  if (src.hasExtension(UDI_ENTRY_TYPE_EXTENSION_URL)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.Device.UDIEntryType', src.getExtensionByUrl(UDI_ENTRY_TYPE_EXTENSION_URL).getValue().primitiveValue()));
    return tgt;
  }
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "barcode":
        tgt.setValue("barcode");
        break;
      case "rfid":
        tgt.setValue("rfid");
        break;
      case "manual":
        tgt.setValue("manual");
        break;
      case "card":
        tgt.setValue("card");
        break;
      case "self-reported":
        tgt.setValue("self-reported");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertUDIEntryType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Device.UDIEntryType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "barcode":
        tgt.setValue("barcode");
        break;
      case "rfid":
        tgt.setValue("rfid");
        break;
      case "manual":
        tgt.setValue("manual");
        break;
      case "card":
        tgt.setValue("card");
        break;
      case "self-reported":
        tgt.setValue("self-reported");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        tgt.addExtension(UDI_ENTRY_TYPE_EXTENSION_URL, $J.prim('r4', 'code', src.getCode()));
        break;
    }
  }
  return tgt;
}

function convertUDIEntryType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertUDIEntryType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertUDIEntryType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUDIEntryType for ' + $J.describeArgs(a));
}
function convertDeviceDeviceNameComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Device.name');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Device.name", "5.0", ["display"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Device.name", "5.0", "display");
  if (src.hasName()) {
    tgt.setValueElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasType()) {
    tgt.setType(convertDeviceNameType$1(src.getTypeElement()));
  }
  return tgt;
}

function convertDeviceDeviceNameComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Device.deviceName');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Device.name", tgt.getExtension(), "5.0", "display");
  if (src.hasValue()) {
    tgt.setNameElement(String40_N.convertString$2(src.getValueElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(convertDeviceNameType$2(src.getType()));
  }
  return tgt;
}

function convertDeviceDeviceNameComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Device.deviceName'))) {
    return convertDeviceDeviceNameComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Device.name'))) {
    return convertDeviceDeviceNameComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceDeviceNameComponent for ' + $J.describeArgs(a));
}
function convertDeviceNameType$1(src) {
  return DeviceNameType40_N.convertToR6(src, NAME_TYPE_EXTENSION_URL, NAME_TYPE_CONCEPT_EXTENSION_URL);
}

function convertDeviceNameType$2(src) {
  return DeviceNameType40_N.convertToR4(src, $J.enumeration('r4', 'org.hl7.fhir.r4.model.Device.DeviceNameType'), NAME_TYPE_EXTENSION_URL, NAME_TYPE_CONCEPT_EXTENSION_URL);
}

function convertDeviceNameType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertDeviceNameType$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDeviceNameType$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceNameType for ' + $J.describeArgs(a));
}
function convertDeviceSpecializationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Device.conformsTo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Device.conformsTo", "5.0", ["category"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Device.conformsTo", "5.0", "category");
  if (src.hasSystemType()) {
    tgt.setSpecification(CodeableConcept40_N.convertCodeableConcept$1(src.getSystemType()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  return tgt;
}

function convertDeviceSpecializationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Device.specialization');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Device.conformsTo", tgt.getExtension(), "5.0", "category");
  if (src.hasSpecification()) {
    tgt.setSystemType(CodeableConcept40_N.convertCodeableConcept$2(src.getSpecification()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  return tgt;
}

function convertDeviceSpecializationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Device.specialization'))) {
    return convertDeviceSpecializationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Device.conformsTo'))) {
    return convertDeviceSpecializationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceSpecializationComponent for ' + $J.describeArgs(a));
}
function convertDeviceVersionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Device.deviceVersion');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Device.version", "5.0", ["installDate"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Device.version", "5.0", "installDate");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  if (src.hasComponent()) {
    tgt.setComponent(Identifier40_N.convertIdentifier$1(src.getComponent()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  return tgt;
}

function convertDeviceVersionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Device.version');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Device.version", tgt.getExtension(), "5.0", "installDate");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasComponent()) {
    tgt.setComponent(Identifier40_N.convertIdentifier$2(src.getComponent()));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  return tgt;
}

function convertDeviceVersionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Device.version'))) {
    return convertDeviceVersionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Device.deviceVersion'))) {
    return convertDeviceVersionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceVersionComponent for ' + $J.describeArgs(a));
}
function convertDevicePropertyHeader(src, tgt, first) {
  if (first) {
    $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  return tgt;
}

function convertDevicePropertyComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Device.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Device.property", "5.0", ["value"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Device.property", "5.0", "value");
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  for (let t of $J.iter(src.getValueQuantity())) {
    tgt.setValue(Quantity40_N.convertQuantity$1(t));
  }
  for (let t of $J.iter(src.getValueCode())) {
    tgt.setValue(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  return tgt;
}

function convertDevicePropertyComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Device.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if ((src.hasValue() && !src.hasValueQuantity()) && !src.hasValueCodeableConcept()) {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "Device.property", tgt.getExtension(), "5.0", "value");
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasValueQuantity()) {
    tgt.addValueQuantity(Quantity40_N.convertQuantity$2(src.getValueQuantity()));
  }
  if (src.hasValueCodeableConcept()) {
    tgt.addValueCode(CodeableConcept40_N.convertCodeableConcept$2(src.getValueCodeableConcept()));
  }
  return tgt;
}

function convertDevicePropertyComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Device.property'))) {
    return convertDevicePropertyComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Device.property'))) {
    return convertDevicePropertyComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDevicePropertyComponent for ' + $J.describeArgs(a));
}
function mergeProperty(last, next) {
  if ((!last.hasType() || !next.hasType()) || !last.getType().equalsDeep(next.getType())) {
    return false;
  }
  if ((next.hasId() || next.hasExtension()) || next.hasModifierExtension()) {
    return false;
  }
  if ((($J.m(last.getValueQuantity(), "size") + $J.m(last.getValueCode(), "size")) === 0) || (($J.m(next.getValueQuantity(), "size") + $J.m(next.getValueCode(), "size")) !== 1)) {
    return false;
  }
  if (next.hasValueQuantity() && last.hasValueCode()) {
    return false;
  }
  $J.m(last.getValueQuantity(), "addAll", next.getValueQuantity());
  $J.m(last.getValueCode(), "addAll", next.getValueCode());
  return true;
}

Object.assign(module.exports, {
  NAME_TYPE_CONCEPT_EXTENSION_URL,
  NAME_TYPE_EXTENSION_URL,
  UDI_ENTRY_TYPE_EXTENSION_URL,
  BIOLOGICAL_SOURCE_EVENT_EXTENSION_URL,
  convertDevice,
  convertDevice$1,
  convertDevice$2,
  convertFHIRDeviceStatus,
  convertFHIRDeviceStatus$1,
  convertFHIRDeviceStatus$2,
  convertDeviceUdiCarrierComponent,
  convertDeviceUdiCarrierComponent$1,
  convertDeviceUdiCarrierComponent$2,
  convertUDIEntryType,
  convertUDIEntryType$1,
  convertUDIEntryType$2,
  convertDeviceDeviceNameComponent,
  convertDeviceDeviceNameComponent$1,
  convertDeviceDeviceNameComponent$2,
  convertDeviceNameType,
  convertDeviceNameType$1,
  convertDeviceNameType$2,
  convertDeviceSpecializationComponent,
  convertDeviceSpecializationComponent$1,
  convertDeviceSpecializationComponent$2,
  convertDeviceVersionComponent,
  convertDeviceVersionComponent$1,
  convertDeviceVersionComponent$2,
  convertDevicePropertyHeader,
  convertDevicePropertyComponent,
  convertDevicePropertyComponent$1,
  convertDevicePropertyComponent$2,
  mergeProperty
});
