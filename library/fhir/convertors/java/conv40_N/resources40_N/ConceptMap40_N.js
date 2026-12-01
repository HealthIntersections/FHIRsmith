//
// Generated from conv40_N/resources40_N/ConceptMap40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const UNMAPPED_VALUESET_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.unmapped.valueSet";
const UNMAPPED_RELATIONSHIP_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.unmapped.relationship";
const IDENTIFIER_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.identifier";
const NOMAP_DEPENDS_ON_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.dependsOn";
const NOMAP_PRODUCT_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.product";
const R5_ELEMENTS_OUT = ["approvalDate", "lastReviewDate", "effectivePeriod", "topic", "author", "editor", "reviewer", "endorser", "relatedArtifact", "copyrightLabel", "property"];
const R5_ELEMENTS = ["approvalDate", "lastReviewDate", "effectivePeriod", "topic", "author", "editor", "reviewer", "endorser", "relatedArtifact", "copyrightLabel", "property", "additionalAttribute"];
const TARGET_PATH = "ConceptMap.group.element.target";
const UNMAPPED_COMMENT_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-ConceptMap.group.unmapped.comment";
const UNMAPPED_IGNORED_EXTENSION_URLS = [UNMAPPED_VALUESET_EXTENSION_URL, UNMAPPED_RELATIONSHIP_EXTENSION_URL, UNMAPPED_COMMENT_EXTENSION_URL];
const TARGET_R5_ELEMENTS = ["property", "valueSet"];
const ELEMENT_EXTENSION_URLS = ["http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.element.valueSet", "http://hl7.org/fhir/6.0/StructureDefinition/extension-ConceptMap.group.element.comment"];

function convertConceptMap$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ConceptMap');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("ConceptMap", "5.0", R5_ELEMENTS, IDENTIFIER_EXTENSION_URL, CrossVersionElements40_N.url("ConceptMap", "6.0", "allowedRelationship")));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", R5_ELEMENTS);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "allowedRelationship");
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasIdentifier()) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(IDENTIFIER_EXTENSION_URL))) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1($J.cast(ext.getValue(), 'r4', 'Identifier')));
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
  if (src.hasSource()) {
    tgt.setSourceScope($J.context('40_N').getVersionConvertor_40_N().convertType(src.getSource()));
  }
  if (src.hasTarget()) {
    tgt.setTargetScope($J.context('40_N').getVersionConvertor_40_N().convertType(src.getTarget()));
  }
  for (let t of $J.iter(src.getGroup())) {
    tgt.addGroup(convertConceptMapGroupComponent$1(t, tgt));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertConceptMap$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ConceptMap');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", R5_ELEMENTS_OUT);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "allowedRelationship");
  for (let aa of $J.iter(src.getAdditionalAttributeList())) {
    if (attributeNeedsExtension(aa)) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("ConceptMap", "5.0", "additionalAttribute"), aa));
    }
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    if (!tgt.hasIdentifier()) {
      tgt.setIdentifier(Identifier40_N.convertIdentifier$2(t));
    } else {
      tgt.addExtension(IDENTIFIER_EXTENSION_URL, Identifier40_N.convertIdentifier$2(t));
    }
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
  if (src.hasSourceScope()) {
    tgt.setSource($J.context('40_N').getVersionConvertor_40_N().convertType(src.getSourceScope()));
  }
  if (src.hasTargetScope()) {
    tgt.setTarget($J.context('40_N').getVersionConvertor_40_N().convertType(src.getTargetScope()));
  }
  for (let t of $J.iter(src.getGroupList())) {
    tgt.addGroup(convertConceptMapGroupComponent$2(t, src));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertConceptMap(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ConceptMap'))) {
    return convertConceptMap$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ConceptMap'))) {
    return convertConceptMap$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptMap for ' + $J.describeArgs(a));
}
function convertConceptMapGroupComponent$1(src, tgtMap) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ConceptMap.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSource() || src.hasSourceVersion()) {
    tgt.setSourceElement(convertUriAndVersionToCanonical(src.getSourceElement(), src.getSourceVersionElement(), "sourceVersion"));
  }
  if (src.hasTarget() || src.hasTargetVersion()) {
    tgt.setTargetElement(convertUriAndVersionToCanonical(src.getTargetElement(), src.getTargetVersionElement(), "targetVersion"));
  }
  for (let t of $J.iter(src.getElement())) {
    tgt.addElement(convertSourceElementComponent$1(t, tgtMap));
  }
  if (src.hasUnmapped()) {
    tgt.setUnmapped(convertConceptMapGroupUnmappedComponent$1(src.getUnmapped()));
  }
  return tgt;
}

function convertConceptMapGroupComponent$2(src, srcMap) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ConceptMap.group');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasSource()) {
    let cp = new $J.CanonicalPair(src.getSource());
    tgt.setSourceElement(convertCanonicalToUri(src.getSourceElement(), cp.getUrl(), "sourceVersion"));
    tgt.setSourceVersionElement(convertCanonicalToVersion(src.getSourceElement(), cp.getVersion(), "sourceVersion"));
  }
  if (src.hasTarget()) {
    let cp = new $J.CanonicalPair(src.getTarget());
    tgt.setTargetElement(convertCanonicalToUri(src.getTargetElement(), cp.getUrl(), "targetVersion"));
    tgt.setTargetVersionElement(convertCanonicalToVersion(src.getTargetElement(), cp.getVersion(), "targetVersion"));
  }
  for (let t of $J.iter(src.getElementList())) {
    tgt.addElement(convertSourceElementComponent$2(t, srcMap));
  }
  if (src.hasUnmapped()) {
    tgt.setUnmapped(convertConceptMapGroupUnmappedComponent$2(src.getUnmapped()));
  }
  return tgt;
}

function convertConceptMapGroupComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ConceptMap.group')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap'))) {
    return convertConceptMapGroupComponent$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ConceptMap.group')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap'))) {
    return convertConceptMapGroupComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptMapGroupComponent for ' + $J.describeArgs(a));
}
function convertUriAndVersionToCanonical(srcUri, srcVersion, versionName) {
  if ((srcUri == null) && (srcVersion == null)) {
    return null;
  }
  let tgt = $J.prim('r6', 'canonical');
  if (srcUri != null) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(srcUri, tgt);
  }
  if ((srcUri != null) && srcUri.hasValue()) {
    if ((srcVersion != null) && srcVersion.hasValue()) {
      tgt.setValue((srcUri.getValue() + "|") + srcVersion.getValue());
    } else {
      tgt.setValue(srcUri.getValue());
    }
  }
  if ((srcVersion != null) && ((srcVersion.hasId() || srcVersion.hasExtension()) || (srcVersion.hasValue() && ((srcUri == null) || !srcUri.hasValue())))) {
    tgt.addExtension(versionExtensionUrl(versionName), String40_N.convertString$1(srcVersion));
  }
  return tgt;
}

function versionExtensionUrl(versionName) {
  return CrossVersionElements40_N.url("ConceptMap.group", "4.0", versionName);
}

function convertCanonicalToUri(src, url, versionName) {
  let tgt = $J.prim('r4', 'uri', url);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, versionExtensionUrl(versionName));
  return tgt;
}

function convertCanonicalToVersion(src, version, versionName) {
  let ext = src.getExtensionByUrl(versionExtensionUrl(versionName));
  if ((ext != null) && ($J.isInstance(ext.getValue(), 'r6', 'StringType'))) {
    let tgt = String40_N.convertString$2($J.cast(ext.getValue(), 'r6', 'StringType'));
    if (!tgt.hasValue() && (version != null)) {
      tgt.setValue(version);
    }
    return tgt;
  }
  return (version == null) ? null : $J.prim('r4', 'string', version);
}

function convertSourceElementComponent$1(src, tgtMap) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ConceptMap.group.element');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, ELEMENT_EXTENSION_URLS);
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "valueSet");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "comment");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "noMap");
  let noMapUrl = CrossVersionElements40_N.url("ConceptMap.group.element", "5.0", "noMap");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(noMapUrl, "equals", e.getUrl()));
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  for (let t of $J.iter(src.getTarget())) {
    if (t.getEquivalence() === "unmatched") {
      tgt.setNoMap(true);
      $J.context('40_N').getVersionConvertor_40_N().copyElement(t.getEquivalenceElement(), tgt.getNoMapElement());
      if (t.hasComment()) {
        if (tgt.hasExtension($J.Extensions.EXT_CM_NOMAP_COMMENT)) {
          throw new $J.FHIRException("A source can only have one 'unmatched' relationship. Consider using 'disjoint' ");
        }
        tgt.addExtension($J.Extensions.EXT_CM_NOMAP_COMMENT, $J.context('40_N').getVersionConvertor_40_N().convertType(t.getCommentElement()));
      }
      for (let oe of $J.iter(t.getDependsOn())) {
        tgt.addExtension(convertR4OtherElementToExtension(oe, NOMAP_DEPENDS_ON_EXTENSION_URL));
      }
      for (let oe of $J.iter(t.getProduct())) {
        tgt.addExtension(convertR4OtherElementToExtension(oe, NOMAP_PRODUCT_EXTENSION_URL));
      }
    } else {
      tgt.addTarget(convertTargetElementComponent$1(t, tgtMap));
    }
  }
  return tgt;
}

function convertSourceElementComponent$2(src, srcMap) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ConceptMap.group.element');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, $J.Extensions.EXT_CM_NOMAP_COMMENT, NOMAP_DEPENDS_ON_EXTENSION_URL, NOMAP_PRODUCT_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "valueSet");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "comment");
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  if (src.hasNoMap() && (src.getNoMap() === true)) {
    let t = $J.create('r4', 'ConceptMap.group.element.target');
    t.setEquivalence("unmatched");
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getNoMapElement(), t.getEquivalenceElement());
    if (src.hasExtension($J.Extensions.EXT_CM_NOMAP_COMMENT)) {
      t.setCommentElement($J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl($J.Extensions.EXT_CM_NOMAP_COMMENT).getValue()), 'r4', 'StringType'));
    }
    for (let ext of $J.iter(src.getExtensionsByUrl(NOMAP_DEPENDS_ON_EXTENSION_URL))) {
      t.addDependsOn(convertExtensionToR4OtherElement(ext));
    }
    for (let ext of $J.iter(src.getExtensionsByUrl(NOMAP_PRODUCT_EXTENSION_URL))) {
      t.addProduct(convertExtensionToR4OtherElement(ext));
    }
    tgt.addTarget(t);
  } else if (src.hasNoMap()) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "noMap");
  }
  for (let t of $J.iter(src.getTargetList())) {
    tgt.addTarget(convertTargetElementComponent$2(t, srcMap));
  }
  return tgt;
}

function convertSourceElementComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ConceptMap.group.element')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap'))) {
    return convertSourceElementComponent$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ConceptMap.group.element')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap'))) {
    return convertSourceElementComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSourceElementComponent for ' + $J.describeArgs(a));
}
function convertTargetElementComponent$1(src, tgtMap) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ConceptMap.group.element.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(TARGET_PATH, "5.0", TARGET_R5_ELEMENTS));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", TARGET_R5_ELEMENTS);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  if (src.hasEquivalence()) {
    tgt.setRelationshipElement(convertConceptMapRelationship(src.getEquivalenceElement(), tgt));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$1(src.getCommentElement()));
  }
  for (let t of $J.iter(src.getDependsOn())) {
    tgt.addDependsOn(convertOtherElementComponent$1(t, tgtMap, TARGET_PATH + ".dependsOn"));
  }
  for (let t of $J.iter(src.getProduct())) {
    tgt.addProduct(convertOtherElementComponent$1(t, tgtMap, TARGET_PATH + ".product"));
  }
  return tgt;
}

function convertTargetElementComponent$2(src, srcMap) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ConceptMap.group.element.target');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_OLD_CONCEPTMAP_EQUIVALENCE);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", TARGET_R5_ELEMENTS);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  if (src.hasRelationship()) {
    tgt.setEquivalenceElement(convertConceptMapEquivalence(src.getRelationshipElement(), src));
  } else {
    tgt.setEquivalence("relatedto");
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  for (let t of $J.iter(src.getDependsOnList())) {
    tgt.addDependsOn(convertOtherElementComponent$2(t, srcMap, TARGET_PATH + ".dependsOn"));
  }
  for (let t of $J.iter(src.getProductList())) {
    tgt.addProduct(convertOtherElementComponent$2(t, srcMap, TARGET_PATH + ".product"));
  }
  return tgt;
}

function convertTargetElementComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ConceptMap.group.element.target')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap'))) {
    return convertTargetElementComponent$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ConceptMap.group.element.target')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap'))) {
    return convertTargetElementComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTargetElementComponent for ' + $J.describeArgs(a));
}
function convertConceptMapEquivalence(src, ccm) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.ConceptMapEquivalence');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (ccm.hasExtension(VersionConvertorConstants.EXT_OLD_CONCEPTMAP_EQUIVALENCE)) {
    tgt.setValueAsString(ccm.getExtensionString(VersionConvertorConstants.EXT_OLD_CONCEPTMAP_EQUIVALENCE));
  } else {
    if (src.getValue() == null) {
      tgt.setValue(null);
    } else {
      switch (src.getValue()) {
        case "related-to":
          tgt.setValue("relatedto");
          break;
        case "equivalent":
          tgt.setValue("equivalent");
          break;
        case "source-is-narrower-than-target":
          tgt.setValue("wider");
          break;
        case "source-is-broader-than-target":
          tgt.setValue("narrower");
          break;
        case "not-related-to":
          tgt.setValue("disjoint");
          break;
        default:
          tgt.setValue(null);
          break;
      }
    }
  }
  return tgt;
}

function convertConceptMapRelationship(src, tgtCtxt) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ConceptMapRelationship');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if ((src.getValueAsString() != null) && !$J.m(VersionConvertorConstants.CONCEPTMAP_EQUIVALENCES_KEPT_BY_RELATIONSHIP, "contains", src.getValueAsString())) {
    $J.Extensions.setCodeExtensionMod(tgtCtxt, VersionConvertorConstants.EXT_OLD_CONCEPTMAP_EQUIVALENCE, src.getValueAsString());
  }
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "equivalent":
        tgt.setValue("equivalent");
        break;
      case "equal":
        tgt.setValue("equivalent");
        break;
      case "wider":
        tgt.setValue("source-is-narrower-than-target");
        break;
      case "subsumes":
        tgt.setValue("source-is-narrower-than-target");
        break;
      case "narrower":
        tgt.setValue("source-is-broader-than-target");
        break;
      case "specializes":
        tgt.setValue("source-is-broader-than-target");
        break;
      case "relatedto":
        tgt.setValue("related-to");
        break;
      case "inexact":
        tgt.setValue("related-to");
        break;
      case "unmatched":
        tgt.setValue(null);
        break;
      case "disjoint":
        tgt.setValue("not-related-to");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertOtherElementComponent$1(src, tgtMap, path) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ConceptMap.group.element.target.dependsOn');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(path, "5.0", ["value", "valueSet"]));
  if (src.hasProperty()) {
    tgt.setAttribute(attributeCode(tgtMap, src.getProperty()));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getPropertyElement(), tgt.getAttributeElement());
  }
  if (src.hasSystem()) {
    let c = $J.create('r6', 'Coding');
    c.setSystemElement(Canonical40_N.convertCanonicalToUri$1(src.getSystemElement()));
    if (src.hasValueElement()) {
      c.setCodeElement(convertStringToCode(src.getValueElement()));
    }
    if (src.hasDisplay()) {
      c.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
    }
    tgt.setValue(c);
  } else if (src.hasValueElement()) {
    tgt.setValue(String40_N.convertString$1(src.getValueElement()));
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, path, "5.0", "value", "valueSet");
  return tgt;
}

function convertOtherElementComponent$2(src, srcMap, path) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ConceptMap.group.element.target.dependsOn');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasAttribute()) {
    tgt.setProperty(srcMap.getAttributeUri(src.getAttribute()));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getAttributeElement(), tgt.getPropertyElement());
  }
  if (src.hasValueCoding()) {
    let c = src.getValueCoding();
    if (c.hasSystem()) {
      tgt.setSystemElement(Canonical40_N.convertUriToCanonical$2(c.getSystemElement()));
    }
    if (c.hasCode()) {
      tgt.setValueElement(convertCodeToString(c.getCodeElement()));
    }
    if (c.hasDisplay()) {
      tgt.setDisplayElement(String40_N.convertString$2(c.getDisplayElement()));
    }
    if (((c.hasId() || c.hasExtension()) || c.hasVersion()) || c.hasUserSelected()) {
      CrossVersionElements40_N.elementsToExtensionsForPath(src, path, tgt.getExtension(), "5.0", "value");
    }
  } else if (src.hasValue()) {
    if ($J.m("string", "equals", src.getValue().fhirType())) {
      tgt.setValueElement(String40_N.convertString$2($J.cast(src.getValue(), 'r6', 'StringType')));
    } else {
      tgt.setValue(src.getValue().primitiveValue());
      CrossVersionElements40_N.elementsToExtensionsForPath(src, path, tgt.getExtension(), "5.0", "value");
    }
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, path, tgt.getExtension(), "5.0", "valueSet");
  return tgt;
}

function convertOtherElementComponent(...a) {
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ConceptMap.group.element.target.dependsOn')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap')) && (a[2] == null || typeof a[2] === 'string')) {
    return convertOtherElementComponent$1(...a);
  }
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ConceptMap.group.element.target.dependsOn')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'ConceptMap')) && (a[2] == null || typeof a[2] === 'string')) {
    return convertOtherElementComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertOtherElementComponent for ' + $J.describeArgs(a));
}
function convertStringToCode(src) {
  let tgt = $J.prim('r6', 'code', src.getValue());
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertCodeToString(src) {
  let tgt = $J.prim('r4', 'string', src.getValue());
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function attributeNeedsExtension(aa) {
  if ((((((((!aa.hasUri() || aa.hasDescription()) || aa.hasType()) || aa.hasExtension()) || aa.hasId()) || aa.getUriElement().hasId()) || aa.getUriElement().hasExtension()) || aa.getCodeElement().hasId()) || aa.getCodeElement().hasExtension()) {
    return true;
  }
  let uri = aa.getUri();
  let code = $J.m(($J.m(uri, "contains", "/") ? uri.substring(uri.lastIndexOf("/") + 1) : uri), "replace", "-", "");
  return !($J.m(($J.m(code, "isEmpty") ? "code" : code), "equals", aa.getCode()));
}

function attributeCode(tgtMap, property) {
  for (let aa of $J.iter(tgtMap.getAdditionalAttributeList())) {
    if ($J.m(property, "equals", aa.getUri()) || (!aa.hasUri() && $J.m(property, "equals", aa.getCode()))) {
      return aa.getCode();
    }
  }
  return tgtMap.registerAttribute(property);
}

function convertR4OtherElementToExtension(src, url) {
  let tgt = $J.create('r6', 'Extension').setUrl(url);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasProperty()) {
    tgt.addExtension("property", Uri40_N.convertUri$1(src.getPropertyElement()));
  }
  if (src.hasSystem()) {
    tgt.addExtension("system", $J.context('40_N').getVersionConvertor_40_N().convertType(src.getSystemElement()));
  }
  if (src.hasValue()) {
    tgt.addExtension("value", String40_N.convertString$1(src.getValueElement()));
  }
  if (src.hasDisplay()) {
    tgt.addExtension("display", String40_N.convertString$1(src.getDisplayElement()));
  }
  return tgt;
}

function convertExtensionToR4OtherElement(src) {
  let tgt = $J.create('r4', 'ConceptMap.group.element.target.dependsOn');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "property", "system", "value", "display");
  for (let ext of $J.iter(src.getExtensionList())) {
    switch (ext.getUrl()) {
      case "property":
        tgt.setPropertyElement(Uri40_N.convertUri$2($J.cast(ext.getValue(), 'r6', 'UriType')));
        break;
      case "system":
        tgt.setSystemElement($J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(ext.getValue()), 'r4', 'CanonicalType'));
        break;
      case "value":
        tgt.setValueElement(String40_N.convertString$2($J.cast(ext.getValue(), 'r6', 'StringType')));
        break;
      case "display":
        tgt.setDisplayElement(String40_N.convertString$2($J.cast(ext.getValue(), 'r6', 'StringType')));
        break;
      default:
        break;
    }
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertConceptMapGroupUnmappedComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ConceptMap.group.unmapped');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, UNMAPPED_IGNORED_EXTENSION_URLS);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertConceptMapGroupUnmappedMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  if (src.hasUrl()) {
    tgt.setOtherMapElement(Canonical40_N.convertCanonical$1(src.getUrlElement()));
  }
  if (src.hasExtension(UNMAPPED_VALUESET_EXTENSION_URL)) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$1($J.cast(src.getExtensionByUrl(UNMAPPED_VALUESET_EXTENSION_URL).getValue(), 'r4', 'CanonicalType')));
  }
  if (src.hasExtension(UNMAPPED_RELATIONSHIP_EXTENSION_URL)) {
    tgt.setRelationship($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.ConceptMapRelationship', src.getExtensionByUrl(UNMAPPED_RELATIONSHIP_EXTENSION_URL).getValue().primitiveValue()));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(UNMAPPED_RELATIONSHIP_EXTENSION_URL).getValue(), tgt.getRelationshipElement());
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "comment");
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertConceptMapGroupUnmappedComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ConceptMap.group.unmapped');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, UNMAPPED_IGNORED_EXTENSION_URLS);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertConceptMapGroupUnmappedMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  if (src.hasOtherMap()) {
    tgt.setUrlElement(Canonical40_N.convertCanonical$2(src.getOtherMapElement()));
  }
  if (src.hasValueSet()) {
    tgt.addExtension(UNMAPPED_VALUESET_EXTENSION_URL, Canonical40_N.convertCanonical$2(src.getValueSetElement()));
  }
  if (src.hasRelationship()) {
    let relationship = $J.prim('r4', 'code', $J.m(src.getRelationship(), "toCode"));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getRelationshipElement(), relationship);
    tgt.addExtension(UNMAPPED_RELATIONSHIP_EXTENSION_URL, relationship);
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "comment");
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertConceptMapGroupUnmappedComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ConceptMap.group.unmapped'))) {
    return convertConceptMapGroupUnmappedComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ConceptMap.group.unmapped'))) {
    return convertConceptMapGroupUnmappedComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptMapGroupUnmappedComponent for ' + $J.describeArgs(a));
}
function convertConceptMapGroupUnmappedMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ConceptMap.ConceptMapGroupUnmappedMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "provided":
        tgt.setValue("use-source-code");
        break;
      case "fixed":
        tgt.setValue("fixed");
        break;
      case "other-map":
        tgt.setValue("other-map");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConceptMapGroupUnmappedMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ConceptMap.ConceptMapGroupUnmappedMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "use-source-code":
        tgt.setValue("provided");
        break;
      case "fixed":
        tgt.setValue("fixed");
        break;
      case "other-map":
        tgt.setValue("other-map");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConceptMapGroupUnmappedMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertConceptMapGroupUnmappedMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertConceptMapGroupUnmappedMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptMapGroupUnmappedMode for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  UNMAPPED_VALUESET_EXTENSION_URL,
  UNMAPPED_RELATIONSHIP_EXTENSION_URL,
  IDENTIFIER_EXTENSION_URL,
  NOMAP_DEPENDS_ON_EXTENSION_URL,
  NOMAP_PRODUCT_EXTENSION_URL,
  R5_ELEMENTS_OUT,
  R5_ELEMENTS,
  TARGET_PATH,
  UNMAPPED_COMMENT_EXTENSION_URL,
  UNMAPPED_IGNORED_EXTENSION_URLS,
  TARGET_R5_ELEMENTS,
  ELEMENT_EXTENSION_URLS,
  convertConceptMap,
  convertConceptMap$1,
  convertConceptMap$2,
  convertConceptMapGroupComponent,
  convertConceptMapGroupComponent$1,
  convertConceptMapGroupComponent$2,
  convertUriAndVersionToCanonical,
  versionExtensionUrl,
  convertCanonicalToUri,
  convertCanonicalToVersion,
  convertSourceElementComponent,
  convertSourceElementComponent$1,
  convertSourceElementComponent$2,
  convertTargetElementComponent,
  convertTargetElementComponent$1,
  convertTargetElementComponent$2,
  convertConceptMapEquivalence,
  convertConceptMapRelationship,
  convertOtherElementComponent,
  convertOtherElementComponent$1,
  convertOtherElementComponent$2,
  convertStringToCode,
  convertCodeToString,
  attributeNeedsExtension,
  attributeCode,
  convertR4OtherElementToExtension,
  convertExtensionToR4OtherElement,
  convertConceptMapGroupUnmappedComponent,
  convertConceptMapGroupUnmappedComponent$1,
  convertConceptMapGroupUnmappedComponent$2,
  convertConceptMapGroupUnmappedMode,
  convertConceptMapGroupUnmappedMode$1,
  convertConceptMapGroupUnmappedMode$2
});
