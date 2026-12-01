//
// Generated from conv40_N/resources40_N/Composition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Narrative40_N = require('../datatypes40_N/special40_N/Narrative40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const RELATIONSHIP_SYSTEM = "http://terminology.hl7.org/CodeSystem/artifact-relationship-type";
const ATTESTER_MODE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Composition.attester.mode";
const RELATES_TO_TYPE_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Composition.relatesTo.type";
const RELATES_TO_TARGET_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Composition.relatesTo.target";
const CONFIDENTIALITY_SYSTEM = "http://terminology.hl7.org/CodeSystem/v3-Confidentiality";

function keepCodeableConcept(src, tgt, regenerated, url) {
  if ((tgt != null) && ((regenerated == null) || !src.equalsDeep(regenerated))) {
    tgt.addExtension(url, CodeableConcept40_N.convertCodeableConcept$2(src));
  }
}

function hasKeptCodeableConcept(src, url) {
  return src.hasExtension(url);
}

function keptCodeableConcept(src, url) {
  return CodeableConcept40_N.convertCodeableConcept$1($J.cast(src.getExtensionByUrl(url).getValue(), 'r4', 'CodeableConcept'));
}

function isConfidentiality(c) {
  return ($J.m(CONFIDENTIALITY_SYSTEM, "equals", c.getSystem()) || !c.hasSystem()) && $J.Utilities.existsInList(c.getCode(), "U", "L", "M", "N", "R", "V");
}

function convertComposition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Composition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Composition", "5.0", ["url", "version", "useContext", "name", "note"], CrossVersionElements40_N.urls("Composition", "6.0", ["consent", "basedOn", "participant", "classification"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "url", "version", "useContext", "name", "note");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "consent", "basedOn", "participant", "classification");
  if (src.hasIdentifier()) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "identifier", tgt.getExtension());
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertCompositionStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasSubject()) {
    tgt.addSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "subject", tgt.getExtension());
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  for (let t of $J.iter(src.getAuthor())) {
    tgt.addAuthor(Reference40_N.convertReference$1(t));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasConfidentiality()) {
    tgt.getMeta().addSecurity(convertDocumentConfidentiality$1(src.getConfidentialityElement()));
  } else {
    for (let c of $J.iter(tgt.getMeta().getSecurityList())) {
      if (isConfidentiality(c)) {
        c.addExtension(VersionConvertorConstants.EXT_SECURITY_LABEL_ONLY, $J.prim('r6', 'boolean', true));
      }
    }
  }
  for (let t of $J.iter(src.getAttester())) {
    tgt.addAttester(convertCompositionAttesterComponent$1(t));
  }
  if (src.hasCustodian()) {
    tgt.setCustodian(Reference40_N.convertReference$1(src.getCustodian()));
  }
  for (let t of $J.iter(src.getRelatesTo())) {
    tgt.addRelatesTo(convertCompositionRelatesToComponent$1(t));
  }
  for (let t of $J.iter(src.getEvent())) {
    tgt.addEvent(convertCompositionEventComponent$1(t));
  }
  for (let t of $J.iter(src.getSection())) {
    tgt.addSection(convertSectionComponent$1(t));
  }
  return tgt;
}

function convertComposition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Composition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "url", "version", "useContext", "name", "note");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "consent", "basedOn", "participant", "classification");
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifierFirstRep()));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "identifier", tgt.getExtension());
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertCompositionStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubjectFirstRep()));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "subject", tgt.getExtension());
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  for (let t of $J.iter(src.getAuthorList())) {
    tgt.addAuthor(Reference40_N.convertReference$2(t));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  let conf = -1;
  for (let i = 0; src.hasMeta() && (i < $J.m(src.getMeta().getSecurityList(), "size")); i++) {
    let c = $J.m(src.getMeta().getSecurityList(), "get", i);
    if (isConfidentiality(c) && !c.hasExtension(VersionConvertorConstants.EXT_SECURITY_LABEL_ONLY)) {
      conf = i;
    }
  }
  if (conf >= 0) {
    tgt.setConfidentialityElement(convertDocumentConfidentiality$2($J.m(src.getMeta().getSecurityList(), "get", conf)));
    $J.m(tgt.getMeta().getSecurity(), "remove", conf);
  }
  for (let c of $J.iter(tgt.getMeta().getSecurity())) {
    $J.m(c.getExtension(), "removeIf", (e) => $J.m(VersionConvertorConstants.EXT_SECURITY_LABEL_ONLY, "equals", e.getUrl()));
  }
  if ($J.m(tgt.getMeta(), "isEmpty")) {
    tgt.setMeta(null);
  }
  for (let t of $J.iter(src.getAttesterList())) {
    tgt.addAttester(convertCompositionAttesterComponent$2(t));
  }
  if (src.hasCustodian()) {
    tgt.setCustodian(Reference40_N.convertReference$2(src.getCustodian()));
  }
  for (let t of $J.iter(src.getRelatesToList())) {
    tgt.addRelatesTo(convertCompositionRelatesToComponent$2(t));
  }
  for (let t of $J.iter(src.getEventList())) {
    tgt.addEvent(convertCompositionEventComponent$2(t));
  }
  for (let t of $J.iter(src.getSectionList())) {
    tgt.addSection(convertSectionComponent$2(t));
  }
  return tgt;
}

function convertComposition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Composition'))) {
    return convertComposition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Composition'))) {
    return convertComposition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertComposition for ' + $J.describeArgs(a));
}
function convertCompositionStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.CompositionStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "amended":
        tgt.setValue("amended");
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

function convertCompositionStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Composition.CompositionStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "preliminary":
        tgt.setValue("preliminary");
        break;
      case "final":
        tgt.setValue("final");
        break;
      case "amended":
        tgt.setValue("amended");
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

function convertCompositionStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCompositionStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCompositionStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompositionStatus for ' + $J.describeArgs(a));
}
function convertDocumentConfidentiality$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'Coding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  tgt.setSystem(CONFIDENTIALITY_SYSTEM);
  tgt.setCode($J.m(src.getValue(), "toCode"));
  return tgt;
}

function convertDocumentConfidentiality$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Composition.DocumentConfidentiality');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  switch ($J.Objects.toString(src.getCode(), "")) {
    case "U":
      tgt.setValue("U");
      break;
    case "L":
      tgt.setValue("L");
      break;
    case "M":
      tgt.setValue("M");
      break;
    case "N":
      tgt.setValue("N");
      break;
    case "R":
      tgt.setValue("R");
      break;
    case "V":
      tgt.setValue("V");
      break;
    default:
      tgt.setValue(null);
      break;
  }
  return tgt;
}

function convertDocumentConfidentiality(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Coding'))) {
    return convertDocumentConfidentiality$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDocumentConfidentiality$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentConfidentiality for ' + $J.describeArgs(a));
}
function convertCompositionAttesterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Composition.attester');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setMode(hasKeptCodeableConcept(src.getModeElement(), ATTESTER_MODE_EXTENSION_URL) ? keptCodeableConcept(src.getModeElement(), ATTESTER_MODE_EXTENSION_URL) : convertCompositionAttestationMode$1(src.getModeElement()));
  }
  if (src.hasTime()) {
    tgt.setTimeElement(DateTime40_N.convertDateTime$1(src.getTimeElement()));
  }
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$1(src.getParty()));
  }
  return tgt;
}

function convertCompositionAttesterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Composition.attester');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(convertCompositionAttestationMode$2(src.getMode()));
    keepCodeableConcept(src.getMode(), tgt.getModeElement(), convertCompositionAttestationMode$1(tgt.getModeElement()), ATTESTER_MODE_EXTENSION_URL);
  }
  if (src.hasTime()) {
    tgt.setTimeElement(DateTime40_N.convertDateTime$2(src.getTimeElement()));
  }
  if (src.hasParty()) {
    tgt.setParty(Reference40_N.convertReference$2(src.getParty()));
  }
  return tgt;
}

function convertCompositionAttesterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Composition.attester'))) {
    return convertCompositionAttesterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Composition.attester'))) {
    return convertCompositionAttesterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompositionAttesterComponent for ' + $J.describeArgs(a));
}
function convertCompositionAttestationMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, ATTESTER_MODE_EXTENSION_URL);
  if (src.getValue() == null) {
    // (nothing - as in the Java)
  } else {
    switch (src.getValue()) {
      case "personal":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/composition-attestation-mode").setCode("personal");
        break;
      case "professional":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/composition-attestation-mode").setCode("professional");
        break;
      case "legal":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/composition-attestation-mode").setCode("legal");
        break;
      case "official":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/composition-attestation-mode").setCode("official");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertCompositionAttestationMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Composition.CompositionAttestationMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  let code = src.getCode("http://terminology.hl7.org/CodeSystem/composition-attestation-mode");
  if (code == null) {
    code = src.getCode("http://hl7.org/fhir/composition-attestation-mode");
  }
  switch ((code == null) ? "" : code) {
    case "personal":
      tgt.setValue("personal");
      break;
    case "professional":
      tgt.setValue("professional");
      break;
    case "legal":
      tgt.setValue("legal");
      break;
    case "official":
      tgt.setValue("official");
      break;
    default:
      break;
  }
  return tgt;
}

function convertCompositionAttestationMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertCompositionAttestationMode$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCompositionAttestationMode$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompositionAttestationMode for ' + $J.describeArgs(a));
}
function convertCompositionRelatesToComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Composition.relatesTo');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, RELATES_TO_TARGET_EXTENSION_URL);
  if (src.hasCode()) {
    tgt.setType(hasKeptCodeableConcept(src.getCodeElement(), RELATES_TO_TYPE_EXTENSION_URL) ? keptCodeableConcept(src.getCodeElement(), RELATES_TO_TYPE_EXTENSION_URL) : convertDocumentRelationshipType$1(src.getCodeElement()));
  }
  if (src.hasTargetReference()) {
    tgt.setTarget(Reference40_N.convertReference$1(src.getTargetReference()));
  } else if (src.hasTargetIdentifier()) {
    tgt.setTarget($J.create('r6', 'Reference').setIdentifier(Identifier40_N.convertIdentifier$1(src.getTargetIdentifier())));
  } else if (src.hasExtension(RELATES_TO_TARGET_EXTENSION_URL)) {
    tgt.setTarget($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(RELATES_TO_TARGET_EXTENSION_URL).getValue()));
  }
  return tgt;
}

function convertCompositionRelatesToComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Composition.relatesTo');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasType()) {
    tgt.setCodeElement(convertDocumentRelationshipType$2(src.getType()));
    keepCodeableConcept(src.getType(), tgt.getCodeElement(), convertDocumentRelationshipType$1(tgt.getCodeElement()), RELATES_TO_TYPE_EXTENSION_URL);
  }
  if (src.hasTargetReference()) {
    let r = src.getTargetReference();
    if (((((r.hasIdentifier() && !r.hasReference()) && !r.hasType()) && !r.hasDisplay()) && !r.hasId()) && !r.hasExtension()) {
      tgt.setTarget(Identifier40_N.convertIdentifier$2(r.getIdentifier()));
    } else {
      tgt.setTarget(Reference40_N.convertReference$2(r));
    }
  } else if (src.hasTarget()) {
    tgt.addExtension(RELATES_TO_TARGET_EXTENSION_URL, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getTarget()));
  }
  return tgt;
}

function convertCompositionRelatesToComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Composition.relatesTo'))) {
    return convertCompositionRelatesToComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Composition.relatesTo'))) {
    return convertCompositionRelatesToComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompositionRelatesToComponent for ' + $J.describeArgs(a));
}
function convertDocumentRelationshipType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, RELATES_TO_TYPE_EXTENSION_URL);
  if (src.getValue() != null) {
    switch (src.getValue()) {
      case "replaces":
        tgt.addCoding().setSystem(RELATIONSHIP_SYSTEM).setCode("replaces").setDisplay("Replaces");
        break;
      case "transforms":
        tgt.addCoding().setSystem(RELATIONSHIP_SYSTEM).setCode("transforms").setDisplay("Transforms");
        break;
      case "signs":
        tgt.addCoding().setSystem(RELATIONSHIP_SYSTEM).setCode("signs").setDisplay("Signs");
        break;
      case "appends":
        tgt.addCoding().setSystem(RELATIONSHIP_SYSTEM).setCode("appends").setDisplay("Appends");
        break;
      default:
        break;
    }
  }
  return tgt;
}

function convertDocumentRelationshipType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Composition.DocumentRelationshipType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCoding(RELATIONSHIP_SYSTEM, "replaces") || src.hasCoding("http://terminology.hl7.org/ValueSet/artifact-relationship-type", "replaces")) {
    tgt.setValue("replaces");
  } else if (src.hasCoding(RELATIONSHIP_SYSTEM, "transforms") || src.hasCoding("http://terminology.hl7.org/ValueSet/artifact-relationship-type", "transforms")) {
    tgt.setValue("transforms");
  } else if (src.hasCoding(RELATIONSHIP_SYSTEM, "signs") || src.hasCoding("http://terminology.hl7.org/ValueSet/artifact-relationship-type", "signs")) {
    tgt.setValue("signs");
  } else if (src.hasCoding(RELATIONSHIP_SYSTEM, "appends") || src.hasCoding("http://terminology.hl7.org/ValueSet/artifact-relationship-type", "appends")) {
    tgt.setValue("appends");
  }
  return tgt;
}

function convertDocumentRelationshipType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertDocumentRelationshipType$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDocumentRelationshipType$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentRelationshipType for ' + $J.describeArgs(a));
}
function convertCompositionEventComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Composition.event');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getCode())) {
    tgt.addDetail(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  for (let t of $J.iter(src.getDetail())) {
    tgt.addDetail().setReference(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertCompositionEventComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Composition.event');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  for (let t of $J.iter(src.getDetailList())) {
    if (t.hasConcept()) {
      tgt.addCode(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
    } else if (t.hasReference()) {
      tgt.addDetail(Reference40_N.convertReference$2(t.getReference()));
    }
  }
  return tgt;
}

function convertCompositionEventComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Composition.event'))) {
    return convertCompositionEventComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Composition.event'))) {
    return convertCompositionEventComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCompositionEventComponent for ' + $J.describeArgs(a));
}
function convertSectionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Composition.section');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("Composition.section", "6.0", ["note"]));
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "Composition.section", "6.0", "note");
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  for (let t of $J.iter(src.getAuthor())) {
    tgt.addAuthor(Reference40_N.convertReference$1(t));
  }
  if (src.hasFocus()) {
    tgt.setFocus(Reference40_N.convertReference$1(src.getFocus()));
  }
  if (src.hasText()) {
    tgt.setText(Narrative40_N.convertNarrative$1(src.getText()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Composition.section", tgt.getExtension(), "mode");
  if (src.hasOrderedBy()) {
    tgt.setOrderedBy(CodeableConcept40_N.convertCodeableConcept$1(src.getOrderedBy()));
  }
  for (let t of $J.iter(src.getEntry())) {
    tgt.addEntry(Reference40_N.convertReference$1(t));
  }
  if (src.hasEmptyReason()) {
    tgt.setEmptyReason(CodeableConcept40_N.convertCodeableConcept$1(src.getEmptyReason()));
  }
  for (let t of $J.iter(src.getSection())) {
    tgt.addSection(convertSectionComponent$1(t));
  }
  return tgt;
}

function convertSectionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Composition.section');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.url("Composition.section", "4.0", "mode"));
  CrossVersionElements40_N.elementsToExtensionsForPath(src, "Composition.section", tgt.getExtension(), "6.0", "note");
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  for (let t of $J.iter(src.getAuthorList())) {
    tgt.addAuthor(Reference40_N.convertReference$2(t));
  }
  if (src.hasFocus()) {
    tgt.setFocus(Reference40_N.convertReference$2(src.getFocus()));
  }
  if (src.hasText()) {
    tgt.setText(Narrative40_N.convertNarrative$2(src.getText()));
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Composition.section", "mode");
  if (src.hasOrderedBy()) {
    tgt.setOrderedBy(CodeableConcept40_N.convertCodeableConcept$2(src.getOrderedBy()));
  }
  for (let t of $J.iter(src.getEntryList())) {
    tgt.addEntry(Reference40_N.convertReference$2(t));
  }
  if (src.hasEmptyReason()) {
    tgt.setEmptyReason(CodeableConcept40_N.convertCodeableConcept$2(src.getEmptyReason()));
  }
  for (let t of $J.iter(src.getSectionList())) {
    tgt.addSection(convertSectionComponent$2(t));
  }
  return tgt;
}

function convertSectionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Composition.section'))) {
    return convertSectionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Composition.section'))) {
    return convertSectionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSectionComponent for ' + $J.describeArgs(a));
}
function convertSectionMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ListResource.ListMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "working":
        tgt.setValue("working");
        break;
      case "snapshot":
        tgt.setValue("snapshot");
        break;
      case "changes":
        tgt.setValue("changes");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSectionMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Composition.SectionMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "working":
        tgt.setValue("working");
        break;
      case "snapshot":
        tgt.setValue("snapshot");
        break;
      case "changes":
        tgt.setValue("changes");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSectionMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSectionMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSectionMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSectionMode for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  RELATIONSHIP_SYSTEM,
  ATTESTER_MODE_EXTENSION_URL,
  RELATES_TO_TYPE_EXTENSION_URL,
  RELATES_TO_TARGET_EXTENSION_URL,
  CONFIDENTIALITY_SYSTEM,
  keepCodeableConcept,
  hasKeptCodeableConcept,
  keptCodeableConcept,
  isConfidentiality,
  convertComposition,
  convertComposition$1,
  convertComposition$2,
  convertCompositionStatus,
  convertCompositionStatus$1,
  convertCompositionStatus$2,
  convertDocumentConfidentiality,
  convertDocumentConfidentiality$1,
  convertDocumentConfidentiality$2,
  convertCompositionAttesterComponent,
  convertCompositionAttesterComponent$1,
  convertCompositionAttesterComponent$2,
  convertCompositionAttestationMode,
  convertCompositionAttestationMode$1,
  convertCompositionAttestationMode$2,
  convertCompositionRelatesToComponent,
  convertCompositionRelatesToComponent$1,
  convertCompositionRelatesToComponent$2,
  convertDocumentRelationshipType,
  convertDocumentRelationshipType$1,
  convertDocumentRelationshipType$2,
  convertCompositionEventComponent,
  convertCompositionEventComponent$1,
  convertCompositionEventComponent$2,
  convertSectionComponent,
  convertSectionComponent$1,
  convertSectionComponent$2,
  convertSectionMode,
  convertSectionMode$1,
  convertSectionMode$2
});
