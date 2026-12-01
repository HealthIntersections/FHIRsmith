//
// Generated from conv40_N/resources40_N/DeviceDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DeviceNameType40_N = require('./DeviceNameType40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const ProductShelfLife40_N = require('./ProductShelfLife40_N');
const Quantity40_N = require('../datatypes40_N/general40_N/Quantity40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');

const CONTACT_URL = CrossVersionElements40_N.url("DeviceDefinition", "6.0", "contact");
const OWNER_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-DeviceDefinition.owner";
const SYSTEM_LANG = "urn:ietf:bcp:47";
const CONFORMS_TO = "DeviceDefinition.conformsTo";
const NAME_TYPE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-DeviceDefinition.deviceName.type";
const NAME_TYPE_CONCEPT_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-DeviceDefinition.deviceName.type";

function convertDeviceDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceDefinition');
  CrossVersionElements40_N.r4ElementsToExtensions(src, "DeviceDefinition", tgt.getExtension(), "capability", "onlineInformation", "parentDevice", "physicalCharacteristics", "quantity");
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DeviceDefinition", "5.0", ["description", "partNumber", "regulatoryIdentifier", "hasPart", "packaging", "link", "productionIdentifierInUDI", "guideline", "correctiveAction", "chargeItem"], CrossVersionElements40_N.urls("DeviceDefinition", "6.0", ["versionAlgorithm", "name", "title", "status", "experimental", "date", "publisher", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod", "additive", "version"], CrossVersionElements40_N.url("DeviceDefinition", "6.0", "deviceVersion"))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "description", "partNumber", "regulatoryIdentifier", "hasPart", "packaging", "link", "productionIdentifierInUDI", "guideline", "correctiveAction", "chargeItem");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "versionAlgorithm", "name", "title", "status", "experimental", "date", "publisher", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod", "additive", "version");
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getUdiDeviceIdentifier())) {
    tgt.addUdiDeviceIdentifier(convertDeviceDefinitionUdiDeviceIdentifierComponent$1(t));
  }
  if (src.hasManufacturerReference()) {
    tgt.setManufacturer(Reference40_N.convertReference$1(src.getManufacturerReference()));
  } else if (src.hasManufacturerStringType()) {
    CrossVersionElements40_N.r4ElementsToExtensions(src, "DeviceDefinition", tgt.getExtension(), "manufacturer");
  }
  for (let t of $J.iter(src.getDeviceName())) {
    tgt.addDeviceName(convertDeviceDefinitionDeviceNameComponent$1(t));
  }
  if (src.hasModelNumber()) {
    tgt.setModelNumberElement(String40_N.convertString$1(src.getModelNumberElement()));
  }
  if (src.hasType()) {
    tgt.addClassification().setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "classification", tgt.getExtension());
  for (let t of $J.iter(src.getVersion())) {
    tgt.addDeviceVersion().setValueElement(String40_N.convertString$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "deviceVersion");
  for (let t of $J.iter(src.getSpecialization())) {
    tgt.addConformsTo(convertSpecialization$1(t));
  }
  for (let t of $J.iter(src.getSafety())) {
    tgt.addSafety(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getShelfLifeStorage())) {
    tgt.addShelfLifeStorage(ProductShelfLife40_N.convertProductShelfLife$1(t));
  }
  for (let t of $J.iter(src.getLanguageCode())) {
    let lang = convertLanguage$1(t);
    if ((lang != null) && t.equalsDeep(convertLanguage$2(lang))) {
      $J.m(tgt.getOutputLanguageList(), "add", lang);
    } else {
      tgt.addExtension(CrossVersionElements40_N.url("DeviceDefinition", "4.0", "languageCode"), CodeableConcept40_N.convertCodeableConcept$1(t));
    }
  }
  for (let t of $J.iter(src.getProperty())) {
    if (($J.m(t.getValueQuantity(), "size") + $J.m(t.getValueCode(), "size")) <= 1) {
      tgt.addProperty(convertDeviceDefinitionPropertyComponent$1(t));
    } else {
      let first = true;
      for (let q of $J.iter(t.getValueQuantity())) {
        let p = tgt.addProperty();
        if (first) {
          $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(t, p);
        }
        first = false;
        if (t.hasType()) {
          p.setType(CodeableConcept40_N.convertCodeableConcept$1(t.getType()));
        }
        p.setValue(Quantity40_N.convertQuantity$1(q));
      }
      for (let c of $J.iter(t.getValueCode())) {
        let p = tgt.addProperty();
        if (first) {
          $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(t, p);
        }
        first = false;
        if (t.hasType()) {
          p.setType(CodeableConcept40_N.convertCodeableConcept$1(t.getType()));
        }
        p.setValue(CodeableConcept40_N.convertCodeableConcept$1(c));
      }
    }
  }
  if (src.hasOwner()) {
    tgt.addExtension(OWNER_EXTENSION_URL, Reference40_N.convertReference$1(src.getOwner()));
  }
  if (src.hasExtension(CONTACT_URL)) {
    CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "DeviceDefinition", "6.0", "contact");
  } else {
    for (let t of $J.iter(src.getContact())) {
      tgt.getContactFirstRep().addTelecom(ContactPoint40_N.convertContactPoint$1(t));
    }
  }
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(CONTACT_URL, "equals", e.getUrl()));
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getMaterial())) {
    tgt.addMaterial(convertDeviceDefinitionMaterialComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DeviceDefinition", "4.0", ["capability", "onlineInformation", "parentDevice", "physicalCharacteristics", "quantity", "manufacturer", "languageCode"], OWNER_EXTENSION_URL));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "DeviceDefinition", "capability", "onlineInformation", "parentDevice", "physicalCharacteristics", "quantity", "manufacturer", "languageCode");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "description", "partNumber", "regulatoryIdentifier", "hasPart", "packaging", "link", "productionIdentifierInUDI", "guideline", "correctiveAction", "chargeItem");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "versionAlgorithm", "name", "title", "status", "experimental", "date", "publisher", "useContext", "jurisdiction", "purpose", "copyright", "copyrightLabel", "approvalDate", "lastReviewDate", "effectivePeriod", "additive", "version");
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getUdiDeviceIdentifierList())) {
    tgt.addUdiDeviceIdentifier(convertDeviceDefinitionUdiDeviceIdentifierComponent$2(t));
  }
  if (src.hasManufacturer()) {
    tgt.setManufacturer(Reference40_N.convertReference$2(src.getManufacturer()));
  }
  for (let t of $J.iter(src.getDeviceNameList())) {
    tgt.addDeviceName(convertDeviceDefinitionDeviceNameComponent$2(t));
  }
  if (src.hasModelNumber()) {
    tgt.setModelNumberElement(String40_N.convertString$2(src.getModelNumberElement()));
  }
  let first = $J.m(src.getClassificationList(), "isEmpty") ? null : $J.m(src.getClassificationList(), "get", 0);
  if ((((((first != null) && first.hasType()) && !first.hasJustification()) && !first.hasId()) && !first.hasExtension()) && !first.hasModifierExtension()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(first.getType()));
    CrossVersionElements40_N.valuesToR4(src, "classification", 1, tgt.getExtension());
  } else {
    CrossVersionElements40_N.valuesToR4(src, "classification", 0, tgt.getExtension());
  }
  for (let t of $J.iter(src.getDeviceVersionList())) {
    if (((((t.hasValue() && !t.hasType()) && !t.hasComponent()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      $J.m(tgt.getVersion(), "add", String40_N.convertString$2(t.getValueElement()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("DeviceDefinition", "6.0", "deviceVersion"), t));
    }
  }
  for (let t of $J.iter(src.getConformsToList())) {
    tgt.addSpecialization(convertSpecialization$2(t));
  }
  for (let t of $J.iter(src.getSafetyList())) {
    tgt.addSafety(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getShelfLifeStorageList())) {
    tgt.addShelfLifeStorage(ProductShelfLife40_N.convertProductShelfLife$2(t));
  }
  for (let t of $J.iter(src.getOutputLanguageList())) {
    tgt.addLanguageCode(convertLanguage$2(t));
  }
  for (let t of $J.iter(src.getPropertyList())) {
    let p = convertDeviceDefinitionPropertyComponent$2(t);
    if ($J.m(tgt.getProperty(), "isEmpty") || !mergeProperty($J.m(tgt.getProperty(), "get", $J.m(tgt.getProperty(), "size") - 1), p)) {
      tgt.addProperty(p);
    }
  }
  if (src.hasExtension(OWNER_EXTENSION_URL)) {
    tgt.setOwner(Reference40_N.convertReference$2($J.cast(src.getExtensionByUrl(OWNER_EXTENSION_URL).getValue(), 'r6', 'Reference')));
  }
  for (let t of $J.iter(src.getContactList())) {
    for (let tt of $J.iter(t.getTelecomList())) {
      tgt.addContact(ContactPoint40_N.convertContactPoint$2(tt));
    }
  }
  if (($J.m(src.getContactList(), "size") > 1) || (src.hasContact() && ((src.getContactFirstRep().hasName() || src.getContactFirstRep().hasId()) || src.getContactFirstRep().hasExtension()))) {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "DeviceDefinition", tgt.getExtension(), "6.0", "contact");
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getMaterialList())) {
    tgt.addMaterial(convertDeviceDefinitionMaterialComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceDefinition'))) {
    return convertDeviceDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceDefinition'))) {
    return convertDeviceDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceDefinition for ' + $J.describeArgs(a));
}
function convertLanguage$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  for (let t of $J.iter(src.getCoding())) {
    if ($J.m(SYSTEM_LANG, "equals", t.getSystem()) && t.hasCode()) {
      let tgt = $J.prim('r6', 'code', t.getCode());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
      return tgt;
    }
  }
  return null;
}

function convertLanguage$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasValue()) {
    tgt.addCoding().setSystem(SYSTEM_LANG).setCode(src.getValue());
  }
  return tgt;
}

function convertLanguage(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeableConcept'))) {
    return convertLanguage$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeType'))) {
    return convertLanguage$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertLanguage for ' + $J.describeArgs(a));
}
function convertSpecialization$1(src) {
  let tgt = $J.create('r6', 'DeviceDefinition.conformsTo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(CONFORMS_TO, "5.0", ["category", "version", "source"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, CONFORMS_TO, "5.0", "category");
  if (src.hasSystemType()) {
    tgt.setSpecification(CodeableConcept40_N.convertStringToCodeableConcept(src.getSystemTypeElement(), CrossVersionElements40_N.url(CONFORMS_TO, "5.0", "specification")));
  }
  if (src.hasVersion()) {
    $J.m(tgt.getVersionList(), "add", String40_N.convertString$1(src.getVersionElement()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, CONFORMS_TO, "5.0", "version", "source");
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertSpecialization$2(src) {
  let tgt = $J.create('r4', 'DeviceDefinition.specialization');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensionsForPath(src, CONFORMS_TO, tgt.getExtension(), "5.0", "category");
  if (src.hasSpecification()) {
    tgt.setSystemTypeElement(CodeableConcept40_N.convertCodeableConceptToString(src.getSpecification(), CrossVersionElements40_N.url(CONFORMS_TO, "5.0", "specification")));
  }
  for (let t of $J.iter(src.getVersionList())) {
    if (!tgt.hasVersion()) {
      tgt.setVersionElement(String40_N.convertString$2(t));
    } else {
      tgt.addExtension(CrossVersionElements40_N.url(CONFORMS_TO, "5.0", "version"), String40_N.convertString$2(t));
    }
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, CONFORMS_TO, tgt.getExtension(), "5.0", "source");
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertSpecialization(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceDefinition.specialization'))) {
    return convertSpecialization$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceDefinition.conformsTo'))) {
    return convertSpecialization$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSpecialization for ' + $J.describeArgs(a));
}
function convertDeviceDefinitionUdiDeviceIdentifierComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceDefinition.udiDeviceIdentifier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDeviceIdentifier()) {
    tgt.setDeviceIdentifierElement(String40_N.convertString$1(src.getDeviceIdentifierElement()));
  }
  if (src.hasIssuer()) {
    tgt.setIssuerElement(Uri40_N.convertUri$1(src.getIssuerElement()));
  }
  if (src.hasJurisdiction()) {
    tgt.setJurisdictionElement(Uri40_N.convertUri$1(src.getJurisdictionElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionUdiDeviceIdentifierComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceDefinition.udiDeviceIdentifier');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasDeviceIdentifier()) {
    tgt.setDeviceIdentifierElement(String40_N.convertString$2(src.getDeviceIdentifierElement()));
  }
  if (src.hasIssuer()) {
    tgt.setIssuerElement(Uri40_N.convertUri$2(src.getIssuerElement()));
  }
  if (src.hasJurisdiction()) {
    tgt.setJurisdictionElement(Uri40_N.convertUri$2(src.getJurisdictionElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionUdiDeviceIdentifierComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceDefinition.udiDeviceIdentifier'))) {
    return convertDeviceDefinitionUdiDeviceIdentifierComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceDefinition.udiDeviceIdentifier'))) {
    return convertDeviceDefinitionUdiDeviceIdentifierComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceDefinitionUdiDeviceIdentifierComponent for ' + $J.describeArgs(a));
}
function convertDeviceDefinitionDeviceNameComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceDefinition.deviceName');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasType()) {
    tgt.setType(convertDeviceNameType$1(src.getTypeElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionDeviceNameComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceDefinition.deviceName');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(convertDeviceNameType$2(src.getType()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionDeviceNameComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceDefinition.deviceName'))) {
    return convertDeviceDefinitionDeviceNameComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceDefinition.deviceName'))) {
    return convertDeviceDefinitionDeviceNameComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceDefinitionDeviceNameComponent for ' + $J.describeArgs(a));
}
function convertDeviceNameType$1(src) {
  return DeviceNameType40_N.convertToR6(src, NAME_TYPE_EXTENSION_URL, NAME_TYPE_CONCEPT_EXTENSION_URL);
}

function convertDeviceNameType$2(src) {
  return DeviceNameType40_N.convertToR4(src, $J.enumeration('r4', 'org.hl7.fhir.r4.model.DeviceDefinition.DeviceNameType'), NAME_TYPE_EXTENSION_URL, NAME_TYPE_CONCEPT_EXTENSION_URL);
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
function convertDeviceDefinitionPropertyComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceDefinition.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  for (let t of $J.iter(src.getValueQuantity())) {
    tgt.setValue(Quantity40_N.convertQuantity$1(t));
  }
  for (let t of $J.iter(src.getValueCode())) {
    tgt.setValue(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  let valueUrl = CrossVersionElements40_N.url("DeviceDefinition.property", "5.0", "value");
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "DeviceDefinition.property", "5.0", "value");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(valueUrl, "equals", e.getUrl()));
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionPropertyComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceDefinition.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  if (src.hasValueQuantity()) {
    tgt.addValueQuantity(Quantity40_N.convertQuantity$2(src.getValueQuantity()));
  }
  if (src.hasValueCodeableConcept()) {
    tgt.addValueCode(CodeableConcept40_N.convertCodeableConcept$2(src.getValueCodeableConcept()));
  }
  if ((src.hasValue() && !src.hasValueQuantity()) && !src.hasValueCodeableConcept()) {
    CrossVersionElements40_N.elementsToExtensionsForPath(src, "DeviceDefinition.property", tgt.getExtension(), "5.0", "value");
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionPropertyComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceDefinition.property'))) {
    return convertDeviceDefinitionPropertyComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceDefinition.property'))) {
    return convertDeviceDefinitionPropertyComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceDefinitionPropertyComponent for ' + $J.describeArgs(a));
}
function convertDeviceDefinitionMaterialComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DeviceDefinition.material');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSubstance()) {
    tgt.setSubstance(CodeableConcept40_N.convertCodeableConcept$1(src.getSubstance()));
  }
  if (src.hasAlternate()) {
    tgt.setAlternateElement(Boolean40_N.convertBoolean$1(src.getAlternateElement()));
  }
  if (src.hasAllergenicIndicator()) {
    tgt.setAllergenicIndicatorElement(Boolean40_N.convertBoolean$1(src.getAllergenicIndicatorElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionMaterialComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DeviceDefinition.material');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSubstance()) {
    tgt.setSubstance(CodeableConcept40_N.convertCodeableConcept$2(src.getSubstance()));
  }
  if (src.hasAlternate()) {
    tgt.setAlternateElement(Boolean40_N.convertBoolean$2(src.getAlternateElement()));
  }
  if (src.hasAllergenicIndicator()) {
    tgt.setAllergenicIndicatorElement(Boolean40_N.convertBoolean$2(src.getAllergenicIndicatorElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertDeviceDefinitionMaterialComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DeviceDefinition.material'))) {
    return convertDeviceDefinitionMaterialComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DeviceDefinition.material'))) {
    return convertDeviceDefinitionMaterialComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDeviceDefinitionMaterialComponent for ' + $J.describeArgs(a));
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
  CONTACT_URL,
  OWNER_EXTENSION_URL,
  SYSTEM_LANG,
  CONFORMS_TO,
  NAME_TYPE_EXTENSION_URL,
  NAME_TYPE_CONCEPT_EXTENSION_URL,
  convertDeviceDefinition,
  convertDeviceDefinition$1,
  convertDeviceDefinition$2,
  convertLanguage,
  convertLanguage$1,
  convertLanguage$2,
  convertSpecialization,
  convertSpecialization$1,
  convertSpecialization$2,
  convertDeviceDefinitionUdiDeviceIdentifierComponent,
  convertDeviceDefinitionUdiDeviceIdentifierComponent$1,
  convertDeviceDefinitionUdiDeviceIdentifierComponent$2,
  convertDeviceDefinitionDeviceNameComponent,
  convertDeviceDefinitionDeviceNameComponent$1,
  convertDeviceDefinitionDeviceNameComponent$2,
  convertDeviceNameType,
  convertDeviceNameType$1,
  convertDeviceNameType$2,
  convertDeviceDefinitionPropertyComponent,
  convertDeviceDefinitionPropertyComponent$1,
  convertDeviceDefinitionPropertyComponent$2,
  convertDeviceDefinitionMaterialComponent,
  convertDeviceDefinitionMaterialComponent$1,
  convertDeviceDefinitionMaterialComponent$2,
  mergeProperty
});
