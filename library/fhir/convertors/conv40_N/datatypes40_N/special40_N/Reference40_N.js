//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.special40_N.Reference40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/special40_N/Reference40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N, Uri40_N } = require('../primitive40_N');
const { copyPrimitive } = require('../general40_N/Coding40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();
const Identifier40_N = () => require('../general40_N/Identifier40_N');

function convertReferenceToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  copyPrimitive(src, tgt, 'reference', String40_N.convertStringToR6);
  copyPrimitive(src, tgt, 'type', Uri40_N.convertUriToR6);
  if (!S.isEmpty(src.identifier)) {
    S.setComplex(tgt, 'identifier', Identifier40_N().convertIdentifierToR6(src.identifier));
  }
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR6);
  return tgt;
}

function convertReferenceToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  copyPrimitive(src, tgt, 'reference', String40_N.convertStringToR4);
  copyPrimitive(src, tgt, 'type', Uri40_N.convertUriToR4);
  if (!S.isEmpty(src.identifier)) {
    S.setComplex(tgt, 'identifier', Identifier40_N().convertIdentifierToR4(src.identifier));
  }
  copyPrimitive(src, tgt, 'display', String40_N.convertStringToR4);
  return tgt;
}

const EXT_DISPLAY = 'http://hl7.org/fhir/StructureDefinition/display';

/**
 * R4 Reference to R6 canonical (the holder made). A canonical has no display: it's the display
 * extension. With url (the element's 4.0 cross-version extension), if the Reference has more than
 * a canonical can hold (an id or extensions on reference or display, a type, an identifier), the
 * whole Reference is kept as well, in that extension, for convertCanonicalToReferenceToR4
 */
function convertReferenceToCanonicalToR6(src, url) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  const reference = S.getPrimitive(src, 'reference');
  if (S.hasValue(reference)) {
    tgt.value = reference.value;
  }
  const display = S.getPrimitive(src, 'display');
  if (S.hasValue(display)) {
    S.addExtension(tgt, S.newExtension(EXT_DISPLAY, S.typed('string', display.value)));
  }
  if (url && referenceHasMore(src)) {
    S.addExtension(tgt, S.newExtension(url, { type: 'Reference', v: convertReferenceToR6(src) }));
  }
  return tgt;
}

function referenceHasMore(src) {
  const hasElement = h => !!h && (!!h.id || S.getList(h, 'extension').length > 0);
  return hasElement(S.getPrimitive(src, 'reference')) || hasElement(S.getPrimitive(src, 'display')) ||
    S.hasPrimitive(S.getPrimitive(src, 'type')) || !S.isEmpty(src.identifier);
}

/**
 * R6 canonical (holder) to R4 Reference: the Reference kept in the extension url if there is one,
 * otherwise the Reference the canonical makes (its display from the display extension)
 */
function convertCanonicalToReferenceToR4(src, url) {
  if (!src) {
    return null;
  }
  if (url && S.hasExtension(src, url)) {
    const v = S.extensionValue(S.getExtensionByUrl(src, url));
    if (v && v.type === 'Reference') {
      return convertReferenceToR4(v.v);
    }
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  if (S.hasValue(src)) {
    tgt.reference = src.value;
  }
  // restoreDisplay
  if (S.hasExtension(tgt, EXT_DISPLAY)) {
    tgt.display = S.getExtensionString(tgt, EXT_DISPLAY);
    S.removeExtensions(tgt, EXT_DISPLAY);
  }
  return tgt;
}

Object.assign(module.exports, { convertReferenceToR6, convertReferenceToR4, convertReferenceToCanonicalToR6, convertCanonicalToReferenceToR4, EXT_DISPLAY });
