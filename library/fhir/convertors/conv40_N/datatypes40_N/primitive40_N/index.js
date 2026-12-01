//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The primitive type convertors of org.hl7.fhir.convertors.conv40_N.datatypes40_N.primitive40_N
 * (String40_N, Uri40_N, ...): one object per Java class, with the same function names, ToR6 or
 * ToR4 saying which way (Java overloads convertString for both).
 *
 * In JSON most of them are the same thing: the value, and the id and extensions (converted).
 * The ones that change the value are the ones between types JSON represents differently
 * (integer64 is a string, integer a number) and the ones that change what's there
 * (dateTime to date, decimal to Quantity).
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/primitive40_N
 */

const ConversionContext40_N = require('../../ConversionContext40_N');
const S = require('../../../conversion-support');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

// src.hasValue() ? new X(src.getValue()) : new X(), then copyElement
function primitiveToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = S.hasValue(src) || src.value === '' ? withValue(src) : {};
  VC().copyElementToR6(src, tgt);
  return tgt;
}

function primitiveToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = S.hasValue(src) || src.value === '' ? withValue(src) : {};
  VC().copyElementToR4(src, tgt);
  return tgt;
}

function withValue(src) {
  const tgt = { value: src.value };
  if (src.text !== undefined) {
    tgt.text = src.text;
  }
  return tgt;
}

// a holder with a different value (a JSON number or string), and the element copied
function convertedValue(src, value, toR6) {
  if (!src) {
    return null;
  }
  const tgt = value === null || value === undefined ? {} : { value };
  if (toR6) {
    VC().copyElementToR6(src, tgt);
  } else {
    VC().copyElementToR4(src, tgt);
  }
  return tgt;
}

function lazy(name) {
  return require('../special40_N/' + name);
}

// the same function under each Java name, both ways
function same(...names) {
  const o = {};
  for (const n of names) {
    o[n + 'ToR6'] = primitiveToR6;
    o[n + 'ToR4'] = primitiveToR4;
  }
  return o;
}

const Base64Binary40_N = same('convertBase64Binary');
const Boolean40_N = same('convertBoolean');
const Canonical40_N = same('convertCanonical', 'convertCanonicalToUri', 'convertUriToCanonical');
const Code40_N = { ...same('convertCode'), convertCodeToUriToR6: primitiveToR6, convertCodeFromUriToR4: primitiveToR4 };
const Id40_N = { ...same('convertId'), convertIdToStringToR6: primitiveToR6, convertIdToCodeToR6: primitiveToR6 };
const Instant40_N = { ...same('convertInstant'), convertInstantToDateTimeToR6: primitiveToR6, convertInstantFromDateTimeToR4: primitiveToR4 };
const MarkDown40_N = { ...same('convertMarkdown'), convertStringToMarkdownToR6: primitiveToR6 };
const Oid40_N = same('convertOid');
const PositiveInt40_N = same('convertPositiveInt');
const String40_N = {
  ...same('convertString'),
  convertStringToMarkdownToR6: primitiveToR6,
  convertMarkdownToStringToR4: primitiveToR4,
  convertStringToUriToR6: primitiveToR6,
  convertStringFromUriToR4: primitiveToR4
};
const Time40_N = same('convertTime');
const Uri40_N = { ...same('convertUri'), convertUriFromCodeToR6: primitiveToR6, convertUriToCodeToR4: primitiveToR4 };
const Url40_N = { ...same('convertUrl', 'convertUriToUrl', 'convertUrlToUri') };
const Uuid40_N = same('convertUuid');
const Decimal40_N = {
  ...same('convertDecimal'),
  /**
   * For R4 decimals that became R6 Quantities: the decimal is the value (with its id and extensions:
   * convertQuantityToDecimalToR4 takes them back from there), unless the R6 quantity was kept whole on
   * the decimal, in the extension url, by convertQuantityToDecimalToR4. src is a holder; the result a Quantity
   */
  convertDecimalToQuantityToR6(src, url) {
    const kept = S.hasExtension(src, url) ? S.extensionValue(S.getExtensionByUrl(src, url)) : null;
    if (kept && kept.type === 'Quantity') {
      return require('../general40_N/Quantity40_N').convertQuantityToR6(kept.v);
    }
    const value = S.hasValue(src) ? withValue(src) : {};
    VC().copyElementToR6(src, value, url);
    const tgt = {};
    S.setPrimitive(tgt, 'value', value);
    return tgt;
  },
  /**
   * The reverse: the value, and if the quantity has more than that (units, a comparator, its own id or
   * extensions), the whole quantity in the extension url on the decimal (the holder made)
   */
  convertQuantityToDecimalToR4(src, url) {
    const tgt = primitiveToR4(S.getPrimitive(src, 'value')) || {};
    if (['comparator', 'unit', 'system', 'code'].some(n => S.hasPrimitive(S.getPrimitive(src, n))) || src.id || S.getList(src, 'extension').length > 0) {
      S.addExtension(tgt, S.newExtension(url, { type: 'Quantity', v: require('../general40_N/Quantity40_N').convertQuantityToR4(src) }));
    }
    return tgt;
  }
};

const DateTime40_N = {
  ...same('convertDateTime'),
  // R4 dateTime to R6 date
  convertDateTimeToDateToR6(src) {
    return convertedValue(src, S.hasValue(src) ? String(src.value).substring(0, 10) : null, true);
  },
  convertDateToDateTimeToR4: primitiveToR4
};

const Date40_N = {
  ...same('convertDate'),
  convertDatetoDateTimeToR6: primitiveToR6,
  convertDateTimeToDateToR4: primitiveToR4,
  /**
   * R6 dateTime to R4 date for path.name: a value with more precision than a date goes to R4 as
   * its date, and the full value in a cross-version extension (version: the version that made it a dateTime)
   */
  convertDateTimeToDateForPathToR4(src, path, version, name) {
    if (!S.hasValue(src) || String(src.value).length <= 10) {
      return primitiveToR4(src);
    }
    const tgt = { value: String(src.value).substring(0, 10) };
    VC().copyElementToR4(src, tgt);
    S.addExtension(tgt, S.newExtension(lazy('CrossVersionElements40_N').url(path, version, name), S.typed('dateTime', src.value)));
    return tgt;
  },
  /** R4 to R6: the reverse of convertDateTimeToDateForPathToR4 */
  convertDatetoDateTimeForPathToR6(src, path, version, name) {
    const tgt = primitiveToR6(src);
    const url = lazy('CrossVersionElements40_N').url(path, version, name);
    if (S.hasExtension(tgt, url)) {
      tgt.value = S.getExtensionString(tgt, url);
      S.removeExtensions(tgt, url);
    }
    return tgt;
  }
};

// R6 integer64 is a string in JSON
function int64ToR4(src) {
  if (!S.hasValue(src)) {
    return convertedValue(src, null, false);
  }
  const n = Number(src.value);
  return convertedValue(src, Number.isInteger(n) && n >= -2147483648 && n <= 2147483647 ? n : 0, false);
}

const Integer40_N = {
  ...same('convertInteger'),
  convertInteger64ToR6(src) {
    return convertedValue(src, S.hasValue(src) ? S.primitiveValue(src) : null, true);
  },
  convertInteger64ToR4: int64ToR4,
  convertIntegerToUnsignedToR6: primitiveToR6,
  convertUnsignedIntToIntegerToR4: primitiveToR4
};

const UnsignedInt40_N = {
  ...same('convertUnsignedInt'),
  convertUnsignedIntToInteger64ToR6(src) {
    return convertedValue(src, S.hasValue(src) ? S.primitiveValue(src) : null, true);
  },
  convertInteger64ToUnsignedIntToR4(src) {
    if (!S.hasValue(src)) {
      return convertedValue(src, null, false);
    }
    const n = Number(src.value);
    return convertedValue(src, Number.isInteger(n) ? n : src.value, false);
  }
};

/**
 * An enumeration convertor (the Java switch statements): a new code (holder) with the element
 * copied and the code mapped. codes is the list of codes that are the same in both versions, or
 * an object mapping codes; a code that isn't there has no value in the result (Java's NULL), for
 * CrossVersionElements40_N.toR6Code / toR4Code to pick up
 * @param {Object} src - a holder
 * @param {string[]|Object} codes
 * @param {boolean} toR6
 */
function convertEnum(src, codes, toR6) {
  if (!S.hasPrimitive(src)) {
    return null;
  }
  const tgt = {};
  if (toR6) {
    VC().copyElementToR6(src, tgt);
  } else {
    VC().copyElementToR4(src, tgt);
  }
  if (S.hasValue(src)) {
    const code = Array.isArray(codes) ? (codes.includes(src.value) ? src.value : undefined) : codes[src.value];
    if (code !== undefined && code !== null) {
      tgt.value = code;
    }
  }
  return tgt;
}

Object.assign(module.exports, {
  convertEnum,
  primitiveToR6,
  primitiveToR4,
  Base64Binary40_N,
  Boolean40_N,
  Canonical40_N,
  Code40_N,
  Date40_N,
  DateTime40_N,
  Decimal40_N,
  Id40_N,
  Instant40_N,
  Integer40_N,
  MarkDown40_N,
  Oid40_N,
  PositiveInt40_N,
  String40_N,
  Time40_N,
  UnsignedInt40_N,
  Uri40_N,
  Url40_N,
  Uuid40_N
});
