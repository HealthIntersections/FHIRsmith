//
// Generated from conv40_N/resources40_N/DocumentReference40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Attachment40_N = require('../datatypes40_N/general40_N/Attachment40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');

const RELATES_TO_CODE_URL = CrossVersionElements40_N.url("DocumentReference.relatesTo", "5.0", "code");
const ATTESTATION_MODE_SYSTEM = "http://terminology.hl7.org/CodeSystem/composition-attestation-mode";
const MASTER_IDENTIFIER_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-DocumentReference.masterIdentifier";
const CONTEXT_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-DocumentReference.context";
const SOURCE_PATIENT_INFO_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-DocumentReference.context.sourcePatientInfo";

function isAuthenticator(t) {
  let m = t.getMode();
  if ((((!t.hasParty() || t.hasTime()) || t.hasId()) || t.hasExtension()) || t.hasModifierExtension()) {
    return false;
  }
  if (((($J.m(m.getCodingList(), "size") !== 1) || m.hasText()) || m.hasId()) || m.hasExtension()) {
    return false;
  }
  let c = m.getCodingFirstRep();
  return (((((($J.m(ATTESTATION_MODE_SYSTEM, "equals", c.getSystem()) || $J.m("http://hl7.org/fhir/composition-attestation-mode", "equals", c.getSystem())) && $J.m("official", "equals", c.getCode())) && !c.hasDisplay()) && !c.hasVersion()) && !c.hasUserSelected()) && !c.hasId()) && !c.hasExtension();
}

function convertDocumentReference$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DocumentReference');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("DocumentReference", "5.0", ["version", "basedOn", "modality", "attester"], CrossVersionElements40_N.urls("DocumentReference", "6.0", ["bodyStructure", "related"], SOURCE_PATIENT_INFO_EXTENSION_URL)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "version", "basedOn", "modality");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "bodyStructure");
  if (src.hasMasterIdentifier()) {
    let mi = Identifier40_N.convertIdentifier$1(src.getMasterIdentifier());
    mi.addExtension(MASTER_IDENTIFIER_EXTENSION_URL, $J.prim('r6', 'boolean', true));
    tgt.addIdentifier(mi);
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertDocumentReferenceStatus$1(src.getStatusElement()));
  }
  if (src.hasDocStatus()) {
    tgt.setDocStatusElement(CrossVersionElements40_N.toR6Code(src.getDocStatusElement(), convertReferredDocumentStatus$1(src.getDocStatusElement()), src.fhirType(), "docStatus"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  for (let t of $J.iter(src.getCategory())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$1(src.getSubject()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(Instant40_N.convertInstantToDateTime(src.getDateElement()));
  }
  for (let t of $J.iter(src.getAuthor())) {
    tgt.addAuthor(Reference40_N.convertReference$1(t));
  }
  if (src.hasAuthenticator()) {
    tgt.addAttester().setMode($J.create('r6', 'CodeableConcept').addCoding($J.construct('r6', 'Coding', null, ATTESTATION_MODE_SYSTEM, "official", null))).setParty(Reference40_N.convertReference$1(src.getAuthenticator()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "attester");
  if (src.hasCustodian()) {
    tgt.setCustodian(Reference40_N.convertReference$1(src.getCustodian()));
  }
  for (let t of $J.iter(src.getRelatesTo())) {
    tgt.addRelatesTo(convertDocumentReferenceRelatesToComponent$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getSecurityLabel())) {
    tgt.addSecurityLabel(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  for (let t of $J.iter(src.getContent())) {
    tgt.addContent(convertDocumentReferenceContentComponent$1(t));
  }
  if (src.hasContext()) {
    convertDocumentReferenceContextComponent$1(src.getContext(), tgt);
    let c = src.getContext();
    if ((c.hasId() || c.hasExtension()) || c.hasModifierExtension()) {
      let own = $J.create('r4', 'DocumentReference.context');
      own.setId(c.getId());
      $J.m(own.getExtension(), "addAll", c.getExtension());
      $J.m(own.getModifierExtension(), "addAll", c.getModifierExtension());
      tgt.addExtension(CrossVersionDatatype40_N.convertR4ElementToExtension(CONTEXT_URL, own));
    }
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "related");
  return tgt;
}

function convertDocumentReference$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DocumentReference');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, SOURCE_PATIENT_INFO_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "version", "basedOn", "modality");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "bodyStructure");
  for (let t of $J.iter(src.getIdentifierList())) {
    if (t.hasExtension(MASTER_IDENTIFIER_EXTENSION_URL) && !tgt.hasMasterIdentifier()) {
      tgt.setMasterIdentifier(Identifier40_N.convertIdentifier$2(t));
      tgt.getMasterIdentifier().removeExtension(MASTER_IDENTIFIER_EXTENSION_URL);
    } else {
      tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
    }
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertDocumentReferenceStatus$2(src.getStatusElement()));
  }
  if (src.hasDocStatus()) {
    tgt.setDocStatusElement(CrossVersionElements40_N.toR4Code(src.getDocStatusElement(), convertReferredDocumentStatus$2(src.getDocStatusElement()), src.fhirType(), "docStatus"));
  }
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  for (let t of $J.iter(src.getCategoryList())) {
    tgt.addCategory(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasSubject()) {
    tgt.setSubject(Reference40_N.convertReference$2(src.getSubject()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(Instant40_N.convertInstantFromDateTime(src.getDateElement()));
  }
  for (let t of $J.iter(src.getAuthorList())) {
    tgt.addAuthor(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getAttesterList())) {
    if (!tgt.hasAuthenticator() && isAuthenticator(t)) {
      tgt.setAuthenticator(Reference40_N.convertReference$2(t.getParty()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("DocumentReference", "5.0", "attester"), t));
    }
  }
  if (src.hasCustodian()) {
    tgt.setCustodian(Reference40_N.convertReference$2(src.getCustodian()));
  }
  for (let t of $J.iter(src.getRelatesToList())) {
    tgt.addRelatesTo(convertDocumentReferenceRelatesToComponent$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getSecurityLabelList())) {
    tgt.addSecurityLabel(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  for (let t of $J.iter(src.getContentList())) {
    tgt.addContent(convertDocumentReferenceContentComponent$2(t));
  }
  convertDocumentReferenceContextComponent$2(src, tgt.getContext());
  if (src.hasExtension(CONTEXT_URL)) {
    CrossVersionDatatype40_N.populateR4Element(src.getExtensionByUrl(CONTEXT_URL), tgt.getContext());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(CONTEXT_URL, "equals", e.getUrl()));
  }
  for (let t of $J.iter(src.getRelatedList())) {
    if (!((((t.hasTarget() && !t.hasCode()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension())) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("DocumentReference", "6.0", "related"), t));
    }
  }
  if (tgt.hasContext() && $J.m(tgt.getContext(), "isEmpty")) {
    tgt.setContext(null);
  }
  return tgt;
}

function convertDocumentReference(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DocumentReference'))) {
    return convertDocumentReference$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DocumentReference'))) {
    return convertDocumentReference$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentReference for ' + $J.describeArgs(a));
}
function convertReferredDocumentStatus$1(src) {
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

function convertReferredDocumentStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DocumentReference.ReferredDocumentStatus');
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

function convertReferredDocumentStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertReferredDocumentStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertReferredDocumentStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertReferredDocumentStatus for ' + $J.describeArgs(a));
}
function convertDocumentReferenceRelatesToComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DocumentReference.relatesTo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCode(convertDocumentRelationshipType$1(src.getCodeElement()));
  }
  if (src.hasTarget()) {
    tgt.setTarget(Reference40_N.convertReference$1(src.getTarget()));
  }
  return tgt;
}

function convertDocumentReferenceRelatesToComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DocumentReference.relatesTo');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(convertDocumentRelationshipType$2(src.getCode()));
  }
  if (src.hasTarget()) {
    tgt.setTarget(Reference40_N.convertReference$2(src.getTarget()));
  }
  return tgt;
}

function convertDocumentReferenceRelatesToComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DocumentReference.relatesTo'))) {
    return convertDocumentReferenceRelatesToComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DocumentReference.relatesTo'))) {
    return convertDocumentReferenceRelatesToComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentReferenceRelatesToComponent for ' + $J.describeArgs(a));
}
function convertDocumentRelationshipType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let kept = CodeableConcept40_N.keptCodeableConcept(src, RELATES_TO_CODE_URL);
  if (kept != null) {
    return kept;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    // (nothing - as in the Java)
  } else {
    switch (src.getValue()) {
      case "replaces":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/document-relationship-type").setCode("replaces");
        break;
      case "transforms":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/document-relationship-type").setCode("transforms");
        break;
      case "signs":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/document-relationship-type").setCode("signs");
        break;
      case "appends":
        tgt.addCoding().setSystem("http://terminology.hl7.org/CodeSystem/document-relationship-type").setCode("appends");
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
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DocumentReference.DocumentRelationshipType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  let code = src.getCode("http://terminology.hl7.org/CodeSystem/document-relationship-type");
  if (code == null) {
    code = src.getCode("http://hl7.org/fhir/document-relationship-type");
  }
  switch ((code == null) ? "" : code) {
    case "replaces":
      tgt.setValue("replaces");
      break;
    case "transforms":
      tgt.setValue("transforms");
      break;
    case "signs":
      tgt.setValue("signs");
      break;
    case "appends":
      tgt.setValue("appends");
      break;
    default:
      break;
  }
  let plain = tgt.copy();
  plain.setId(tgt.getId());
  CodeableConcept40_N.keepCodeableConcept(src, tgt, plain.hasValue() ? convertDocumentRelationshipType$1(plain) : null, RELATES_TO_CODE_URL);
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
function convertDocumentReferenceContentComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DocumentReference.content');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls("DocumentReference.content", "5.0", ["profile"]));
  if (src.hasAttachment()) {
    tgt.setAttachment(Attachment40_N.convertAttachment$1(src.getAttachment()));
  }
  if (src.hasFormat()) {
    tgt.addProfile().setValue(Coding40_N.convertCoding$1(src.getFormat()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, "DocumentReference.content", "5.0", "profile");
  return tgt;
}

function convertDocumentReferenceContentComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DocumentReference.content');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAttachment()) {
    tgt.setAttachment(Attachment40_N.convertAttachment$2(src.getAttachment()));
  }
  for (let p of $J.iter(src.getProfileList())) {
    if ((((!tgt.hasFormat() && p.hasValueCoding()) && !p.hasId()) && !p.hasExtension()) && !p.hasModifierExtension()) {
      tgt.setFormat(Coding40_N.convertCoding$2(p.getValueCoding()));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("DocumentReference.content", "5.0", "profile"), p));
    }
  }
  return tgt;
}

function convertDocumentReferenceContentComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DocumentReference.content'))) {
    return convertDocumentReferenceContentComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DocumentReference.content'))) {
    return convertDocumentReferenceContentComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentReferenceContentComponent for ' + $J.describeArgs(a));
}
function convertDocumentReferenceContextComponent$1(src, tgt) {
  for (let t of $J.iter(src.getEncounter())) {
    tgt.addContext(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getEvent())) {
    tgt.addEvent(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (src.hasFacilityType()) {
    tgt.setFacilityType(CodeableConcept40_N.convertCodeableConcept$1(src.getFacilityType()));
  }
  if (src.hasPracticeSetting()) {
    tgt.setPracticeSetting(CodeableConcept40_N.convertCodeableConcept$1(src.getPracticeSetting()));
  }
  if (src.hasSourcePatientInfo()) {
    tgt.addExtension(SOURCE_PATIENT_INFO_EXTENSION_URL, Reference40_N.convertReference$1(src.getSourcePatientInfo()));
  }
  for (let t of $J.iter(src.getRelated())) {
    tgt.addRelated().setTarget(Reference40_N.convertReference$1(t));
  }
}

function convertDocumentReferenceContextComponent$2(src, tgt) {
  for (let t of $J.iter(src.getContextList())) {
    tgt.addEncounter(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getEventList())) {
    tgt.addEvent(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  if (src.hasFacilityType()) {
    tgt.setFacilityType(CodeableConcept40_N.convertCodeableConcept$2(src.getFacilityType()));
  }
  if (src.hasPracticeSetting()) {
    tgt.setPracticeSetting(CodeableConcept40_N.convertCodeableConcept$2(src.getPracticeSetting()));
  }
  if (src.hasExtension(SOURCE_PATIENT_INFO_EXTENSION_URL)) {
    tgt.setSourcePatientInfo(Reference40_N.convertReference$2($J.cast(src.getExtensionByUrl(SOURCE_PATIENT_INFO_EXTENSION_URL).getValue(), 'r6', 'Reference')));
  }
  for (let t of $J.iter(src.getRelatedList())) {
    if ((((t.hasTarget() && !t.hasCode()) && !t.hasId()) && !t.hasExtension()) && !t.hasModifierExtension()) {
      tgt.addRelated(Reference40_N.convertReference$2(t.getTarget()));
    }
  }
}

function convertDocumentReferenceContextComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DocumentReference.context')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'DocumentReference'))) {
    return convertDocumentReferenceContextComponent$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DocumentReference')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'DocumentReference.context'))) {
    return convertDocumentReferenceContextComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentReferenceContextComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  RELATES_TO_CODE_URL,
  ATTESTATION_MODE_SYSTEM,
  MASTER_IDENTIFIER_EXTENSION_URL,
  CONTEXT_URL,
  SOURCE_PATIENT_INFO_EXTENSION_URL,
  isAuthenticator,
  convertDocumentReference,
  convertDocumentReference$1,
  convertDocumentReference$2,
  convertReferredDocumentStatus,
  convertReferredDocumentStatus$1,
  convertReferredDocumentStatus$2,
  convertDocumentReferenceRelatesToComponent,
  convertDocumentReferenceRelatesToComponent$1,
  convertDocumentReferenceRelatesToComponent$2,
  convertDocumentRelationshipType,
  convertDocumentRelationshipType$1,
  convertDocumentRelationshipType$2,
  convertDocumentReferenceContentComponent,
  convertDocumentReferenceContentComponent$1,
  convertDocumentReferenceContentComponent$2,
  convertDocumentReferenceContextComponent,
  convertDocumentReferenceContextComponent$1,
  convertDocumentReferenceContextComponent$2
});
