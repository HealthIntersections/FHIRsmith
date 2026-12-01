//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.resources40_N.ConceptMap40_N: ConceptMap between R4 and R6.
 *
 * The R6 ConceptMap is quite different: equivalence became relationship (with
 * 'unmatched' becoming the source element's noMap), dependsOn/product use attributes defined
 * on the map (additionalAttribute) rather than uris, group source and target are canonicals
 * (with the version) rather than a uri and a version, and there's metadata R4 doesn't have. All
 * of it is carried in extensions, so the round trip is lossless.
 *
 * @module library/fhir/convertors/conv40_N/resources40_N/ConceptMap40_N
 */

const S = require('../../conversion-support');
const C = require('../../VersionConvertorConstants');
const ConversionContext40_N = require('../ConversionContext40_N');
const { Uri40_N, String40_N, Boolean40_N, DateTime40_N, MarkDown40_N, Code40_N, Canonical40_N, convertEnum } = require('../datatypes40_N/primitive40_N');
const { copyPrimitive } = require('../datatypes40_N/general40_N/Coding40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const Enumerations40_N = require('./Enumerations40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

// ConceptMap.group.unmapped.valueSet and .relationship are R5+; R4/R4B have no
// equivalent, so they travel as cross-version extensions and the round trip is lossless.
const UNMAPPED_VALUESET_EXTENSION_URL = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.unmapped.valueSet';
const UNMAPPED_RELATIONSHIP_EXTENSION_URL = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.unmapped.relationship';

const IDENTIFIER_EXTENSION_URL = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.identifier'; // the 2nd+ identifiers
// an R4 'unmatched' target becomes noMap in R6, so its dependsOn and product (if any) go in these on the R6 source element,
// alongside its comment (EXT_CM_NOMAP_COMMENT)
const NOMAP_DEPENDS_ON_EXTENSION_URL = 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.dependsOn';
const NOMAP_PRODUCT_EXTENSION_URL = 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.product';
// the R5 elements R4 doesn't have. additionalAttribute is handled separately on the way out (see attributeNeedsExtension)
const R5_ELEMENTS_OUT = ['approvalDate', 'lastReviewDate', 'effectivePeriod', 'topic', 'author',
  'editor', 'reviewer', 'endorser', 'relatedArtifact', 'copyrightLabel', 'property'];
const R5_ELEMENTS = ['approvalDate', 'lastReviewDate', 'effectivePeriod', 'topic', 'author',
  'editor', 'reviewer', 'endorser', 'relatedArtifact', 'copyrightLabel', 'property', 'additionalAttribute'];
const TARGET_PATH = 'ConceptMap.group.element.target';
const ELEMENT_PATH = 'ConceptMap.group.element';
const UNMAPPED_PATH = 'ConceptMap.group.unmapped';

const UNMAPPED_COMMENT_EXTENSION_URL = 'http://hl7.org/fhir/6.0/StructureDefinition/extension-ConceptMap.group.unmapped.comment';
const UNMAPPED_IGNORED_EXTENSION_URLS = [
  UNMAPPED_VALUESET_EXTENSION_URL,
  UNMAPPED_RELATIONSHIP_EXTENSION_URL,
  UNMAPPED_COMMENT_EXTENSION_URL
];
const TARGET_R5_ELEMENTS = ['property', 'valueSet'];
const ELEMENT_EXTENSION_URLS = [
  'http://hl7.org/fhir/5.0/StructureDefinition/extension-ConceptMap.group.element.valueSet',
  'http://hl7.org/fhir/6.0/StructureDefinition/extension-ConceptMap.group.element.comment'
];

// the types of ConceptMap.source[x] and target[x] (R4), sourceScope[x] and targetScope[x] (R6)
const SCOPE_TYPES = ['uri', 'canonical'];
// the types of OtherElement.value[x] (R6)
const OTHER_VALUE_TYPES = ['code', 'Coding', 'string', 'boolean', 'Quantity'];

function convertConceptMapToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = { resourceType: 'ConceptMap' };
  VC().copyDomainResourceToR6(src, tgt,
    CrossVersionElements40_N.urls('ConceptMap', '5.0', R5_ELEMENTS, IDENTIFIER_EXTENSION_URL, CrossVersionElements40_N.url('ConceptMap', '6.0', 'allowedRelationship')));
  const srcExtensions = S.getList(src, 'extension');
  // before the groups, so that the attributes they use are already known
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, 'ConceptMap', '5.0', R5_ELEMENTS);
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, 'ConceptMap', '6.0', 'allowedRelationship');
  copyPrimitive(src, tgt, 'url', Uri40_N.convertUriToR6);
  if (!S.isEmpty(src.identifier)) {
    S.addComplex(tgt, 'identifier', Identifier40_N.convertIdentifierToR6(src.identifier));
  }
  for (const ext of S.getExtensionsByUrl(src, IDENTIFIER_EXTENSION_URL)) {
    const v = S.extensionValue(ext);
    S.addComplex(tgt, 'identifier', Identifier40_N.convertIdentifierToR6(v ? v.v : null));
  }
  copyPrimitive(src, tgt, 'version', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'name', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'title', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'status', Enumerations40_N.convertPublicationStatusToR6);
  copyPrimitive(src, tgt, 'experimental', Boolean40_N.convertBooleanToR6);
  copyPrimitive(src, tgt, 'date', DateTime40_N.convertDateTimeToR6);
  copyPrimitive(src, tgt, 'publisher', String40_N.convertStringToR6);
  for (const t of S.getList(src, 'contact')) {
    S.addComplex(tgt, 'contact', ContactDetail40_N.convertContactDetailToR6(t));
  }
  copyPrimitive(src, tgt, 'description', MarkDown40_N.convertMarkdownToR6);
  for (const t of S.getList(src, 'useContext')) {
    S.addComplex(tgt, 'useContext', UsageContext40_N.convertUsageContextToR6(t));
  }
  for (const t of S.getList(src, 'jurisdiction')) {
    S.addComplex(tgt, 'jurisdiction', CodeableConcept40_N.convertCodeableConceptToR6(t));
  }
  copyPrimitive(src, tgt, 'purpose', MarkDown40_N.convertMarkdownToR6);
  copyPrimitive(src, tgt, 'copyright', MarkDown40_N.convertMarkdownToR6);
  const source = S.getChoice(src, 'source', SCOPE_TYPES);
  if (S.hasTyped(source)) {
    S.setChoice(tgt, 'sourceScope', VC().convertTypeToR6(source), SCOPE_TYPES);
  }
  const target = S.getChoice(src, 'target', SCOPE_TYPES);
  if (S.hasTyped(target)) {
    S.setChoice(tgt, 'targetScope', VC().convertTypeToR6(target), SCOPE_TYPES);
  }
  for (const t of S.getList(src, 'group')) {
    S.addComplex(tgt, 'group', convertConceptMapGroupComponentToR6(t, tgt));
  }
  CrossVersionElements40_N.newElementsToR6(srcExtensions, tgt, 'ConceptMap');
  return tgt;
}

function convertConceptMapToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = { resourceType: 'ConceptMap' };
  VC().copyDomainResourceToR4(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, 'ConceptMap', tgt, '5.0', R5_ELEMENTS_OUT);
  CrossVersionElements40_N.elementsToExtensions(src, 'ConceptMap', tgt, '6.0', 'allowedRelationship');
  for (const aa of S.getList(src, 'additionalAttribute')) {
    if (attributeNeedsExtension(aa)) {
      S.addExtension(tgt, CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url('ConceptMap', '5.0', 'additionalAttribute'),
        { type: 'ConceptMap.additionalAttribute', v: aa }));
    }
  }
  copyPrimitive(src, tgt, 'url', Uri40_N.convertUriToR4);
  // R4 has only one identifier: the rest go in the cross-version extension
  for (const t of S.getList(src, 'identifier')) {
    if (S.isEmpty(tgt.identifier)) {
      S.setComplex(tgt, 'identifier', Identifier40_N.convertIdentifierToR4(t));
    } else {
      S.addExtension(tgt, S.newExtension(IDENTIFIER_EXTENSION_URL, { type: 'Identifier', v: Identifier40_N.convertIdentifierToR4(t) }));
    }
  }
  copyPrimitive(src, tgt, 'version', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'name', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'title', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'status', Enumerations40_N.convertPublicationStatusToR4);
  copyPrimitive(src, tgt, 'experimental', Boolean40_N.convertBooleanToR4);
  copyPrimitive(src, tgt, 'date', DateTime40_N.convertDateTimeToR4);
  copyPrimitive(src, tgt, 'publisher', String40_N.convertStringToR4);
  for (const t of S.getList(src, 'contact')) {
    S.addComplex(tgt, 'contact', ContactDetail40_N.convertContactDetailToR4(t));
  }
  copyPrimitive(src, tgt, 'description', MarkDown40_N.convertMarkdownToR4);
  for (const t of S.getList(src, 'useContext')) {
    S.addComplex(tgt, 'useContext', UsageContext40_N.convertUsageContextToR4(t));
  }
  for (const t of S.getList(src, 'jurisdiction')) {
    S.addComplex(tgt, 'jurisdiction', CodeableConcept40_N.convertCodeableConceptToR4(t));
  }
  copyPrimitive(src, tgt, 'purpose', MarkDown40_N.convertMarkdownToR4);
  copyPrimitive(src, tgt, 'copyright', MarkDown40_N.convertMarkdownToR4);
  const sourceScope = S.getChoice(src, 'sourceScope', SCOPE_TYPES);
  if (S.hasTyped(sourceScope)) {
    S.setChoice(tgt, 'source', VC().convertTypeToR4(sourceScope), SCOPE_TYPES);
  }
  const targetScope = S.getChoice(src, 'targetScope', SCOPE_TYPES);
  if (S.hasTyped(targetScope)) {
    S.setChoice(tgt, 'target', VC().convertTypeToR4(targetScope), SCOPE_TYPES);
  }
  for (const t of S.getList(src, 'group')) {
    S.addComplex(tgt, 'group', convertConceptMapGroupComponentToR4(t, src));
  }
  CrossVersionElements40_N.newElementsToR4(src, 'ConceptMap', tgt);
  return tgt;
}

function convertConceptMapGroupComponentToR6(src, tgtMap) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR6(src, tgt);
  const source = S.getPrimitive(src, 'source');
  const sourceVersion = S.getPrimitive(src, 'sourceVersion');
  if (S.hasPrimitive(source) || S.hasPrimitive(sourceVersion)) {
    S.setPrimitive(tgt, 'source', convertUriAndVersionToCanonical(source, sourceVersion, 'sourceVersion'));
  }
  const target = S.getPrimitive(src, 'target');
  const targetVersion = S.getPrimitive(src, 'targetVersion');
  if (S.hasPrimitive(target) || S.hasPrimitive(targetVersion)) {
    S.setPrimitive(tgt, 'target', convertUriAndVersionToCanonical(target, targetVersion, 'targetVersion'));
  }
  for (const t of S.getList(src, 'element')) {
    S.addComplex(tgt, 'element', convertSourceElementComponentToR6(t, tgtMap));
  }
  if (!S.isEmpty(src.unmapped)) {
    S.setComplex(tgt, 'unmapped', convertConceptMapGroupUnmappedComponentToR6(src.unmapped));
  }
  return tgt;
}

/**
 * R4 group.source + sourceVersion (or target + targetVersion) to the R6 canonical (url|version). The
 * canonical takes the url's id and extensions; the version's have nowhere to go on it, so if it has
 * any (or if there's a version but no url, which a canonical can't say), the version goes on the
 * canonical whole in a cross-version extension (versionName: sourceVersion or targetVersion), for
 * convertCanonicalToVersion on the way back
 */
function convertUriAndVersionToCanonical(srcUri, srcVersion, versionName) {
  if (!srcUri && !srcVersion) {
    return null;
  }
  const tgt = {};
  if (srcUri) {
    VC().copyElementToR6(srcUri, tgt);
  }
  if (S.hasValue(srcUri)) {
    if (S.hasValue(srcVersion)) {
      tgt.value = srcUri.value + '|' + srcVersion.value;
    } else {
      tgt.value = srcUri.value;
    }
  }
  if (srcVersion && (srcVersion.id || S.getList(srcVersion, 'extension').length > 0 || (S.hasValue(srcVersion) && !S.hasValue(srcUri)))) {
    S.addExtension(tgt, S.newExtension(versionExtensionUrl(versionName), { type: 'string', v: String40_N.convertStringToR6(srcVersion) }));
  }
  return tgt;
}

function versionExtensionUrl(versionName) {
  return CrossVersionElements40_N.url('ConceptMap.group', '4.0', versionName);
}

/**
 * R6 group.source (or target) to the R4 url: the url part, with the canonical's id and extensions
 * (but not the version's extension, from convertUriAndVersionToCanonical)
 */
function convertCanonicalToUri(src, url, versionName) {
  const tgt = url === null || url === undefined ? {} : { value: url };
  VC().copyElementToR4(src, tgt, versionExtensionUrl(versionName));
  return tgt;
}

/**
 * R6 group.source (or target) to the R4 version: the version part, or the version kept whole in
 * the cross-version extension by convertUriAndVersionToCanonical
 */
function convertCanonicalToVersion(src, version, versionName) {
  const ext = S.getExtensionByUrl(src, versionExtensionUrl(versionName));
  const v = ext ? S.extensionValue(ext) : null;
  if (v && v.type === 'string') {
    const tgt = String40_N.convertStringToR4(v.v);
    if (!S.hasValue(tgt) && version !== null && version !== undefined) {
      tgt.value = version;
    }
    return tgt;
  }
  return version === null || version === undefined ? null : S.newPrimitive(version);
}

function convertConceptMapGroupComponentToR4(src, srcMap) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR4(src, tgt);
  const source = S.getPrimitive(src, 'source');
  if (S.hasPrimitive(source)) {
    const cp = S.canonicalPair(S.hasValue(source) ? source.value : null);
    S.setPrimitive(tgt, 'source', convertCanonicalToUri(source, cp.url, 'sourceVersion'));
    S.setPrimitive(tgt, 'sourceVersion', convertCanonicalToVersion(source, cp.version, 'sourceVersion'));
  }
  const target = S.getPrimitive(src, 'target');
  if (S.hasPrimitive(target)) {
    const cp = S.canonicalPair(S.hasValue(target) ? target.value : null);
    S.setPrimitive(tgt, 'target', convertCanonicalToUri(target, cp.url, 'targetVersion'));
    S.setPrimitive(tgt, 'targetVersion', convertCanonicalToVersion(target, cp.version, 'targetVersion'));
  }
  for (const t of S.getList(src, 'element')) {
    S.addComplex(tgt, 'element', convertSourceElementComponentToR4(t, srcMap));
  }
  if (!S.isEmpty(src.unmapped)) {
    S.setComplex(tgt, 'unmapped', convertConceptMapGroupUnmappedComponentToR4(src.unmapped));
  }
  return tgt;
}

function convertSourceElementComponentToR6(src, tgtMap) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR6(src, tgt, ELEMENT_EXTENSION_URLS);
  const srcExtensions = S.getList(src, 'extension');
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, ELEMENT_PATH, '5.0', 'valueSet');
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, ELEMENT_PATH, '6.0', 'comment');
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, ELEMENT_PATH, '5.0', 'noMap');
  S.removeExtensions(tgt, CrossVersionElements40_N.url(ELEMENT_PATH, '5.0', 'noMap'));
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR6);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR6);
  for (const t of S.getList(src, 'target')) {
    if (t.equivalence === 'unmatched') {
      // the unmatched equivalence's id and extensions are noMap's
      const noMap = S.getPrimitive(tgt, 'noMap') || {};
      noMap.value = true;
      VC().copyElementToR6(S.getPrimitive(t, 'equivalence'), noMap);
      S.setPrimitive(tgt, 'noMap', noMap);
      const comment = S.getPrimitive(t, 'comment');
      if (S.hasPrimitive(comment)) {
        if (S.hasExtension(tgt, C.EXT_CM_NOMAP_COMMENT)) {
          throw new S.FHIRException('A source can only have one \'unmatched\' relationship. Consider using \'disjoint\' ');
        }
        S.addExtension(tgt, S.newExtension(C.EXT_CM_NOMAP_COMMENT, VC().convertTypeToR6({ type: 'string', v: comment })));
      }
      for (const oe of S.getList(t, 'dependsOn')) {
        S.addExtension(tgt, convertR4OtherElementToExtension(oe, NOMAP_DEPENDS_ON_EXTENSION_URL));
      }
      for (const oe of S.getList(t, 'product')) {
        S.addExtension(tgt, convertR4OtherElementToExtension(oe, NOMAP_PRODUCT_EXTENSION_URL));
      }
    } else {
      S.addComplex(tgt, 'target', convertTargetElementComponentToR6(t, tgtMap));
    }
  }
  return tgt;
}

function convertSourceElementComponentToR4(src, srcMap) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR4(src, tgt, C.EXT_CM_NOMAP_COMMENT, NOMAP_DEPENDS_ON_EXTENSION_URL, NOMAP_PRODUCT_EXTENSION_URL);
  CrossVersionElements40_N.elementsToExtensions(src, ELEMENT_PATH, tgt, '5.0', 'valueSet');
  CrossVersionElements40_N.elementsToExtensions(src, ELEMENT_PATH, tgt, '6.0', 'comment');
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR4);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR4);
  const noMap = S.getPrimitive(src, 'noMap');
  if (S.hasPrimitive(noMap) && noMap.value === true) {
    // noMap's id and extensions are the unmatched equivalence's
    const t = {};
    const equivalence = { value: 'unmatched' };
    VC().copyElementToR4(noMap, equivalence);
    S.setPrimitive(t, 'equivalence', equivalence);
    if (S.hasExtension(src, C.EXT_CM_NOMAP_COMMENT)) {
      const c = VC().convertTypeToR4(S.extensionValue(S.getExtensionByUrl(src, C.EXT_CM_NOMAP_COMMENT)));
      S.setPrimitive(t, 'comment', c ? c.v : null);
    }
    for (const ext of S.getExtensionsByUrl(src, NOMAP_DEPENDS_ON_EXTENSION_URL)) {
      S.addComplex(t, 'dependsOn', convertExtensionToR4OtherElement(ext));
    }
    for (const ext of S.getExtensionsByUrl(src, NOMAP_PRODUCT_EXTENSION_URL)) {
      S.addComplex(t, 'product', convertExtensionToR4OtherElement(ext));
    }
    S.addComplex(tgt, 'target', t);
  } else if (S.hasPrimitive(noMap)) {
    // noMap = false: R4 has no way to say that
    CrossVersionElements40_N.elementsToExtensions(src, ELEMENT_PATH, tgt, '5.0', 'noMap');
  }
  // (R6 doesn't allow targets with noMap = true, but if there are any, they're kept)
  for (const t of S.getList(src, 'target')) {
    S.addComplex(tgt, 'target', convertTargetElementComponentToR4(t, srcMap));
  }
  return tgt;
}

function convertTargetElementComponentToR6(src, tgtMap) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR6(src, tgt, CrossVersionElements40_N.urls(TARGET_PATH, '5.0', TARGET_R5_ELEMENTS));
  CrossVersionElements40_N.extensionsToElements(S.getList(src, 'extension'), tgt, TARGET_PATH, '5.0', TARGET_R5_ELEMENTS);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR6);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR6);
  const equivalence = S.getPrimitive(src, 'equivalence');
  if (S.hasPrimitive(equivalence)) {
    S.setPrimitive(tgt, 'relationship', convertConceptMapRelationship(equivalence, tgt));
  }
  copyPrimitive(src, tgt, 'comment', String40_N.convertStringToR6);
  for (const t of S.getList(src, 'dependsOn')) {
    S.addComplex(tgt, 'dependsOn', convertOtherElementComponentToR6(t, tgtMap, TARGET_PATH + '.dependsOn'));
  }
  for (const t of S.getList(src, 'product')) {
    S.addComplex(tgt, 'product', convertOtherElementComponentToR6(t, tgtMap, TARGET_PATH + '.product'));
  }
  return tgt;
}

function convertTargetElementComponentToR4(src, srcMap) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR4(src, tgt, C.EXT_OLD_CONCEPTMAP_EQUIVALENCE);
  CrossVersionElements40_N.elementsToExtensions(src, TARGET_PATH, tgt, '5.0', TARGET_R5_ELEMENTS);
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR4);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR4);
  const relationship = S.getPrimitive(src, 'relationship');
  if (S.hasPrimitive(relationship)) {
    S.setPrimitive(tgt, 'equivalence', convertConceptMapEquivalence(relationship, src));
  } else {
    tgt.equivalence = 'relatedto';
  }
  copyPrimitive(src, tgt, 'comment', String40_N.convertStringToR4);
  for (const t of S.getList(src, 'dependsOn')) {
    S.addComplex(tgt, 'dependsOn', convertOtherElementComponentToR4(t, srcMap, TARGET_PATH + '.dependsOn'));
  }
  for (const t of S.getList(src, 'product')) {
    S.addComplex(tgt, 'product', convertOtherElementComponentToR4(t, srcMap, TARGET_PATH + '.product'));
  }
  return tgt;
}

const EQUIVALENCE_FROM_RELATIONSHIP = {
  'related-to': 'relatedto',
  equivalent: 'equivalent',
  'source-is-narrower-than-target': 'wider',
  'source-is-broader-than-target': 'narrower',
  'not-related-to': 'disjoint'
};

/**
 * R6 relationship to R4 equivalence (src: the relationship; ccm: the R6 target, which may carry
 * the R4 equivalence in EXT_OLD_CONCEPTMAP_EQUIVALENCE)
 */
function convertConceptMapEquivalence(src, ccm) {
  if (!S.hasPrimitive(src)) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  if (S.hasExtension(ccm, C.EXT_OLD_CONCEPTMAP_EQUIVALENCE)) {
    const code = S.getExtensionString(ccm, C.EXT_OLD_CONCEPTMAP_EQUIVALENCE);
    if (code !== null) {
      tgt.value = code;
    }
  } else if (S.hasValue(src) && EQUIVALENCE_FROM_RELATIONSHIP[src.value]) {
    tgt.value = EQUIVALENCE_FROM_RELATIONSHIP[src.value];
  }
  return tgt;
}

const RELATIONSHIP_FROM_EQUIVALENCE = {
  equivalent: 'equivalent',
  equal: 'equivalent',
  wider: 'source-is-narrower-than-target',
  subsumes: 'source-is-narrower-than-target',
  narrower: 'source-is-broader-than-target',
  specializes: 'source-is-broader-than-target',
  relatedto: 'related-to',
  inexact: 'related-to',
  disjoint: 'not-related-to'
};

/**
 * R4 equivalence to R6 relationship. An equivalence the relationship doesn't give back goes on
 * the R6 target (tgtCtxt) in EXT_OLD_CONCEPTMAP_EQUIVALENCE, a modifier extension
 */
function convertConceptMapRelationship(src, tgtCtxt) {
  if (!S.hasPrimitive(src)) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  const code = S.primitiveValue(src);
  if (code !== null && !C.CONCEPTMAP_EQUIVALENCES_KEPT_BY_RELATIONSHIP.has(code)) {
    setCodeExtensionMod(tgtCtxt, C.EXT_OLD_CONCEPTMAP_EQUIVALENCE, code);
  }
  if (S.hasValue(src) && RELATIONSHIP_FROM_EQUIVALENCE[src.value]) {
    tgt.value = RELATIONSHIP_FROM_EQUIVALENCE[src.value];
  }
  return tgt;
}

// ExtensionUtilities.setCodeExtensionMod: the extension's value if it's there, else a new modifier extension
function setCodeExtensionMod(element, url, value) {
  if (!value) {
    return;
  }
  const ext = S.getList(element, 'extension').find(e => e.url === url);
  if (ext) {
    S.setExtensionValue(ext, S.typed('code', value));
  } else {
    S.addModifierExtension(element, S.newExtension(url, S.typed('code', value)));
  }
}

function convertOtherElementComponentToR6(src, tgtMap, path) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR6(src, tgt, CrossVersionElements40_N.urls(path, '5.0', ['value', 'valueSet']));
  if (S.hasValue(S.getPrimitive(src, 'property'))) {
    // the property's id and extensions are the attribute's
    const attribute = { value: attributeCode(tgtMap, src.property) };
    VC().copyElementToR6(S.getPrimitive(src, 'property'), attribute);
    S.setPrimitive(tgt, 'attribute', attribute);
  }
  if (S.hasPrimitive(S.getPrimitive(src, 'system'))) {
    // system, value and display are the coding's, each with its id and extensions
    const coding = {};
    S.setPrimitive(coding, 'system', Canonical40_N.convertCanonicalToUriToR6(S.getPrimitive(src, 'system')));
    if (S.hasPrimitive(S.getPrimitive(src, 'value'))) {
      S.setPrimitive(coding, 'code', String40_N.convertStringToR6(S.getPrimitive(src, 'value')));
    }
    if (S.hasPrimitive(S.getPrimitive(src, 'display'))) {
      S.setPrimitive(coding, 'display', String40_N.convertStringToR6(S.getPrimitive(src, 'display')));
    }
    S.setChoice(tgt, 'value', { type: 'Coding', v: coding }, OTHER_VALUE_TYPES);
  } else if (S.hasPrimitive(S.getPrimitive(src, 'value'))) {
    S.setChoice(tgt, 'value', { type: 'string', v: String40_N.convertStringToR6(S.getPrimitive(src, 'value')) }, OTHER_VALUE_TYPES);
  }
  // a value that isn't a string or Coding (code, boolean, Quantity) is carried in the cross-version extension
  CrossVersionElements40_N.extensionsToElementsForPath(S.getList(src, 'extension'), tgt, path, '5.0', 'value', 'valueSet');
  return tgt;
}

/**
 * R4 only has the uri of an attribute (OtherElement.property), and on the way back an attribute is created for
 * it with a code made from the tail of the uri (registerAttribute). So the attribute only needs to
 * go in an extension if it has more than that
 */
function attributeNeedsExtension(aa) {
  if (!S.hasPrimitive(S.getPrimitive(aa, 'uri')) || S.hasPrimitive(S.getPrimitive(aa, 'description')) || S.hasPrimitive(S.getPrimitive(aa, 'type')) ||
    S.getList(aa, 'extension').length > 0 || !!aa.id || hasElement(S.getPrimitive(aa, 'uri')) || hasElement(S.getPrimitive(aa, 'code'))) {
    return true;
  }
  const uri = String(aa.uri);
  const code = (uri.includes('/') ? uri.substring(uri.lastIndexOf('/') + 1) : uri).replace(/-/g, '');
  return (code === '' ? 'code' : code) !== aa.code;
}

/**
 * The code for the attribute R4 identifies by the uri in OtherElement.property: an additionalAttribute that
 * came across from R6 (by its uri, or by its code if it had no uri), or else a new one
 */
function attributeCode(tgtMap, property) {
  for (const aa of S.getList(tgtMap, 'additionalAttribute')) {
    if (property === aa.uri || (!S.hasPrimitive(S.getPrimitive(aa, 'uri')) && property === aa.code)) {
      return aa.code;
    }
  }
  return registerAttribute(tgtMap, property);
}

// whether a holder has an id or extensions
function hasElement(h) {
  return !!h && (!!h.id || S.getList(h, 'extension').length > 0);
}

// ConceptMap.registerAttribute (R6 model)
function registerAttribute(map, uri) {
  if (uri === null || uri === undefined) {
    return null;
  }
  // determine a default code
  let t = (uri.includes('/') ? uri.substring(uri.lastIndexOf('/') + 1) : uri).replace(/-/g, '');
  if (!t) {
    t = 'code';
  }
  let code = t;
  let i = 0;
  while (alreadyExistsAsCode(map, code)) {
    i++;
    code = t + i;
  }
  for (const aa of S.getList(map, 'additionalAttribute')) {
    if (uri === aa.uri) {
      if (!S.hasPrimitive(S.getPrimitive(aa, 'code'))) {
        aa.code = code;
      }
      return aa.code;
    }
  }
  S.addComplex(map, 'additionalAttribute', { uri, code });
  return code;
}

function alreadyExistsAsCode(map, code) {
  return S.getList(map, 'property').some(p => p.code === code) || S.getList(map, 'additionalAttribute').some(p => p.code === code);
}

// ConceptMap.getAttributeUri (R6 model)
function getAttributeUri(map, code) {
  if (code === null || code === undefined) {
    return null;
  }
  for (const aa of S.getList(map, 'additionalAttribute')) {
    if (code === aa.code) {
      return S.hasPrimitive(S.getPrimitive(aa, 'uri')) ? aa.uri : code;
    }
  }
  return code;
}

function convertOtherElementComponentToR4(src, srcMap, path) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR4(src, tgt);
  if (S.hasPrimitive(S.getPrimitive(src, 'attribute'))) {
    // the attribute's id and extensions are the property's
    const property = {};
    const uri = getAttributeUri(srcMap, src.attribute);
    if (uri !== null && uri !== undefined) {
      property.value = uri;
    }
    VC().copyElementToR4(S.getPrimitive(src, 'attribute'), property);
    S.setPrimitive(tgt, 'property', property);
  }
  const value = S.getChoice(src, 'value', OTHER_VALUE_TYPES);
  if (value && value.type === 'Coding') {
    // the coding's system, code and display are system, value and display, each with its id and extensions
    const c = value.v;
    if (S.hasPrimitive(S.getPrimitive(c, 'system'))) {
      S.setPrimitive(tgt, 'system', Canonical40_N.convertUriToCanonicalToR4(S.getPrimitive(c, 'system')));
    }
    if (S.hasPrimitive(S.getPrimitive(c, 'code'))) {
      S.setPrimitive(tgt, 'value', String40_N.convertStringToR4(S.getPrimitive(c, 'code')));
    }
    if (S.hasPrimitive(S.getPrimitive(c, 'display'))) {
      S.setPrimitive(tgt, 'display', String40_N.convertStringToR4(S.getPrimitive(c, 'display')));
    }
    // what R4 has no place for (the coding's own id and extensions, version, userSelected): the whole value is kept
    if (c.id || S.getList(c, 'extension').length > 0 || S.hasPrimitive(S.getPrimitive(c, 'version')) || S.hasPrimitive(S.getPrimitive(c, 'userSelected'))) {
      CrossVersionElements40_N.elementsToExtensionsForPath(src, path, tgt, '5.0', 'value');
    }
  } else if (S.hasTyped(value)) {
    if (value.type === 'string') {
      S.setPrimitive(tgt, 'value', String40_N.convertStringToR4(value.v));
    } else {
      setValue(tgt, 'value', S.isPrimitiveType(value.type) ? S.primitiveValue(value.v) : null);
      CrossVersionElements40_N.elementsToExtensionsForPath(src, path, tgt, '5.0', 'value');
    }
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, path, tgt, '5.0', 'valueSet');
  return tgt;
}

// tgt.setX(value): the value, or none
function setValue(tgt, name, value) {
  if (value === undefined || value === null) {
    delete tgt[name];
  } else {
    tgt[name] = value;
  }
}

function convertR4OtherElementToExtension(src, url) {
  const tgt = { url };
  VC().copyElementToR6(src, tgt);
  if (S.hasPrimitive(S.getPrimitive(src, 'property'))) {
    S.addExtension(tgt, S.newExtension('property', { type: 'uri', v: Uri40_N.convertUriToR6(S.getPrimitive(src, 'property')) }));
  }
  if (S.hasPrimitive(S.getPrimitive(src, 'system'))) {
    S.addExtension(tgt, S.newExtension('system', VC().convertTypeToR6({ type: 'canonical', v: S.getPrimitive(src, 'system') })));
  }
  if (S.hasPrimitive(S.getPrimitive(src, 'value'))) {
    S.addExtension(tgt, S.newExtension('value', { type: 'string', v: String40_N.convertStringToR6(S.getPrimitive(src, 'value')) }));
  }
  if (S.hasPrimitive(S.getPrimitive(src, 'display'))) {
    S.addExtension(tgt, S.newExtension('display', { type: 'string', v: String40_N.convertStringToR6(S.getPrimitive(src, 'display')) }));
  }
  return tgt;
}

function convertExtensionToR4OtherElement(src) {
  const tgt = {};
  VC().copyElementToR4(src, tgt, 'property', 'system', 'value', 'display');
  for (const ext of S.getList(src, 'extension')) {
    const v = S.extensionValue(ext);
    switch (ext.url) {
    case 'property':
      S.setPrimitive(tgt, 'property', Uri40_N.convertUriToR4(v ? v.v : null));
      break;
    case 'system': {
      const tv = VC().convertTypeToR4(v);
      S.setPrimitive(tgt, 'system', tv ? tv.v : null);
      break;
    }
    case 'value':
      S.setPrimitive(tgt, 'value', String40_N.convertStringToR4(v ? v.v : null));
      break;
    case 'display':
      S.setPrimitive(tgt, 'display', String40_N.convertStringToR4(v ? v.v : null));
      break;
    default:
      break;
    }
  }
  CrossVersionElements40_N.newElementsToR4(src, 'Extension', tgt);
  return tgt;
}

function convertConceptMapGroupUnmappedComponentToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR6(src, tgt, UNMAPPED_IGNORED_EXTENSION_URLS);
  const mode = S.getPrimitive(src, 'mode');
  if (S.hasPrimitive(mode)) {
    S.setPrimitive(tgt, 'mode', CrossVersionElements40_N.toR6Code(mode, convertConceptMapGroupUnmappedModeToR6(mode), UNMAPPED_PATH, 'mode'));
  }
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR6);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'url', Canonical40_N.convertCanonicalToR6, 'otherMap');
  if (S.hasExtension(src, UNMAPPED_VALUESET_EXTENSION_URL)) {
    const v = S.extensionValue(S.getExtensionByUrl(src, UNMAPPED_VALUESET_EXTENSION_URL));
    S.setPrimitive(tgt, 'valueSet', Canonical40_N.convertCanonicalToR6(v ? v.v : null));
  }
  if (S.hasExtension(src, UNMAPPED_RELATIONSHIP_EXTENSION_URL)) {
    const v = S.extensionValue(S.getExtensionByUrl(src, UNMAPPED_RELATIONSHIP_EXTENSION_URL));
    const relationship = {};
    if (v && S.hasValue(v.v)) {
      relationship.value = S.primitiveValue(v.v);
    }
    if (v) {
      VC().copyElementToR6(v.v, relationship);
    }
    S.setPrimitive(tgt, 'relationship', relationship);
  }
  const srcExtensions = S.getList(src, 'extension');
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, UNMAPPED_PATH, '6.0', 'comment');
  CrossVersionElements40_N.newElementsToR6(srcExtensions, tgt, UNMAPPED_PATH);
  return tgt;
}

function convertConceptMapGroupUnmappedComponentToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyBackboneElementToR4(src, tgt, UNMAPPED_IGNORED_EXTENSION_URLS);
  const mode = S.getPrimitive(src, 'mode');
  if (S.hasPrimitive(mode)) {
    S.setPrimitive(tgt, 'mode', CrossVersionElements40_N.toR4Code(mode, convertConceptMapGroupUnmappedModeToR4(mode), UNMAPPED_PATH, 'mode'));
  }
  copyPrimitive(src, tgt, 'code', Code40_N.convertCodeToR4);
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'otherMap', Canonical40_N.convertCanonicalToR4, 'url');
  const valueSet = S.getPrimitive(src, 'valueSet');
  if (S.hasPrimitive(valueSet)) {
    S.addExtension(tgt, S.newExtension(UNMAPPED_VALUESET_EXTENSION_URL, { type: 'canonical', v: Canonical40_N.convertCanonicalToR4(valueSet) }));
  }
  if (S.hasValue(S.getPrimitive(src, 'relationship'))) {
    const relationship = { value: src.relationship };
    VC().copyElementToR4(S.getPrimitive(src, 'relationship'), relationship);
    S.addExtension(tgt, S.newExtension(UNMAPPED_RELATIONSHIP_EXTENSION_URL, { type: 'code', v: relationship }));
  }
  CrossVersionElements40_N.elementsToExtensions(src, UNMAPPED_PATH, tgt, '6.0', 'comment');
  CrossVersionElements40_N.newElementsToR4(src, UNMAPPED_PATH, tgt);
  return tgt;
}

function convertConceptMapGroupUnmappedModeToR6(src) {
  return convertEnum(src, { provided: 'use-source-code', fixed: 'fixed', 'other-map': 'other-map' }, true);
}

function convertConceptMapGroupUnmappedModeToR4(src) {
  return convertEnum(src, { 'use-source-code': 'provided', fixed: 'fixed', 'other-map': 'other-map' }, false);
}

Object.assign(module.exports, {
  UNMAPPED_VALUESET_EXTENSION_URL,
  UNMAPPED_RELATIONSHIP_EXTENSION_URL,
  IDENTIFIER_EXTENSION_URL,
  NOMAP_DEPENDS_ON_EXTENSION_URL,
  NOMAP_PRODUCT_EXTENSION_URL,
  convertConceptMapToR6,
  convertConceptMapToR4,
  convertConceptMapGroupComponentToR6,
  convertConceptMapGroupComponentToR4,
  convertSourceElementComponentToR6,
  convertSourceElementComponentToR4,
  convertTargetElementComponentToR6,
  convertTargetElementComponentToR4,
  convertConceptMapEquivalence,
  convertConceptMapRelationship,
  convertOtherElementComponentToR6,
  convertOtherElementComponentToR4,
  convertConceptMapGroupUnmappedComponentToR6,
  convertConceptMapGroupUnmappedComponentToR4,
  convertConceptMapGroupUnmappedModeToR6,
  convertConceptMapGroupUnmappedModeToR4
});
