//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.special40_N.Extension40_N
 *
 * A value of a type R4 doesn't have is carried in the R4 extension, marked with its type (the
 * original-datatype extension): a primitive (integer64) as a string, with the mark on the string;
 * anything else as sub-extensions, with the mark as a sub-extension. The value's own id is an
 * "id" sub-extension (the extension's id is the extension's)
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/special40_N/Extension40_N
 */

const S = require('../../../conversion-support');
const C = require('../../../VersionConvertorConstants');
const ConversionContext40_N = require('../../ConversionContext40_N');
const CrossVersionElements40_N = require('./CrossVersionElements40_N');
const CrossVersionDatatype40_N = require('./CrossVersionDatatype40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const VALUE_ID = 'id';

function convertExtensionToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  if (src.url !== undefined && src.url !== null) {
    tgt.url = src.url;
  }
  const value = S.extensionValue(src);
  if (S.hasTyped(value) && S.isPrimitiveType(value.type) && S.hasExtension(value.v, C.EXT_ORIGINAL_DATATYPE)) {
    // a primitive type R4 doesn't have
    const type = S.getExtensionString(value.v, C.EXT_ORIGINAL_DATATYPE);
    if (VC().r6.isPrimitive(type)) {
      const v = {};
      VC().copyElementToR6(value.v, v, [C.EXT_ORIGINAL_DATATYPE]);
      const pv = S.primitiveValue(value.v);
      if (pv !== null) {
        v.value = VC().r6.primitives[type] === 'number' ? Number(pv) : VC().r6.primitives[type] === 'boolean' ? pv === 'true' : pv;
      }
      VC().copyElementToR6(src, tgt);
      S.setExtensionValue(tgt, { type, v });
      return tgt;
    }
    // not a type R6 extensions can have: as it is
  }
  if (!S.hasTyped(value) && S.hasExtension(src, C.EXT_ORIGINAL_DATATYPE, false)) {
    // the value is an R6 datatype that R4 doesn't have, represented as sub-extensions
    const type = S.getExtensionString(src, C.EXT_ORIGINAL_DATATYPE, false);
    try {
      const content = { extension: S.getList(src, 'extension').filter(sub => sub.url !== VALUE_ID) };
      const v = CrossVersionDatatype40_N.convertFromExtension(content, type, C.EXT_ORIGINAL_DATATYPE);
      if (S.hasExtension(src, VALUE_ID, false)) {
        v.v.id = S.getExtensionString(src, VALUE_ID, false);
      }
      S.setExtensionValue(tgt, v);
      if (src.id) {
        tgt.id = src.id;
      }
      return tgt;
    } catch (e) {
      if (!(e instanceof S.FHIRException)) {
        throw e;
      }
      // a type an R6 extension can't have either: left as it is, for the element convertors to pick up
      S.setExtensionValue(tgt, null);
    }
  }
  VC().copyElementToR6(src, tgt);
  // the types R4 and R6 allow differ: a value of a type the other version doesn't allow is an extension
  CrossVersionElements40_N.choiceToR6(src, 'Extension', S.getList(src, 'extension'), 'Extension', 'value', tgt, 'Extension');
  return tgt;
}

function convertExtensionToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  if (src.url !== undefined && src.url !== null) {
    tgt.url = src.url;
  }
  const value = S.extensionValue(src);
  if (S.hasTyped(value)) {
    if (CrossVersionDatatype40_N.isR4Type(value)) {
      S.setExtensionValue(tgt, VC().convertTypeToR4(value));
    } else if (S.isPrimitiveType(value.type)) {
      // a primitive type R4 doesn't have (integer64): a string, marked with the type
      const str = { value: S.primitiveValue(value.v) };
      VC().copyElementToR4(value.v, str);
      S.addExtension(str, S.newExtension(C.EXT_ORIGINAL_DATATYPE, S.typed('code', value.type)));
      S.setExtensionValue(tgt, { type: 'string', v: str });
    } else {
      // a datatype R4 doesn't have: sub-extensions, marked with the type so it can come back
      S.addExtension(tgt, S.newExtension(C.EXT_ORIGINAL_DATATYPE, S.typed('code', value.type)));
      const content = {};
      CrossVersionDatatype40_N.populateExtension(value, content);
      for (const e of S.getList(content, 'extension')) {
        S.addExtension(tgt, e);
      }
      if (value.v.id) {
        S.addExtension(tgt, S.newExtension(VALUE_ID, S.typed('string', value.v.id)));
      }
    }
  }
  // a value of a type R6 doesn't have (from convertExtensionToR6)
  S.removeExtensions(tgt, CrossVersionElements40_N.url('Extension', '4.0', 'value'));
  CrossVersionElements40_N.extensionsToR4Elements(S.getList(src, 'extension'), tgt, 'Extension', 'value');
  return tgt;
}


Object.assign(module.exports, { convertExtensionToR6, convertExtensionToR4 });
