//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.BackboneElement40_N: an element's id,
 * extensions and modifier extensions.
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/BackboneElement40_N
 */

const S = require('../../conversion-support');
const ConversionContext40_N = require('../ConversionContext40_N');
const Extension40_N = require('./special40_N/Extension40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

function isExemptExtension(url, extensionsToIgnore) {
  return extensionsToIgnore.includes(url);
}

function copyBackboneElementToR6(src, tgt, extensionUrlsToIgnore = []) {
  VC().copyElementToR6(src, tgt, extensionUrlsToIgnore);
  for (const e of S.getList(src, 'modifierExtension')) {
    if (!isExemptExtension(e.url, extensionUrlsToIgnore)) {
      S.addModifierExtension(tgt, Extension40_N.convertExtensionToR6(e));
    }
  }
}

function copyBackboneElementToR4(src, tgt, extensionUrlsToIgnore = []) {
  VC().copyElementToR4(src, tgt, extensionUrlsToIgnore);
  for (const e of S.getList(src, 'modifierExtension')) {
    if (!isExemptExtension(e.url, extensionUrlsToIgnore)) {
      S.addModifierExtension(tgt, Extension40_N.convertExtensionToR4(e));
    }
  }
}

Object.assign(module.exports, { copyBackboneElementToR6, copyBackboneElementToR4, isExemptExtension });
