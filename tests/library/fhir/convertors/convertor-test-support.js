//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * What the version convertor tests share: the models (R4, R5, R6, from the core packages), and
 * comparing FHIR JSON the way the Java tests compare what the Java parsers compose: property order
 * doesn't matter, array order does, and numbers are compared as they were written (1.0 is not 1).
 */

const path = require('path');
const folders = require('../../../../library/server/folder-setup');
const { PackageManager } = require('../../../../library/fhir/package-manager');
const { loadConversionModels } = require('../../../../library/fhir/convertors/conversion-models');
const { writtenAs } = require('../../../../library/fhir/fhir-json');

let models = null;

/** The R4, R5 and R6 models (fetching the core packages if need be) */
async function conversionModels() {
  if (!models) {
    const cache = folders.subDir('terminology-cache');
    models = await loadConversionModels({
      packageManager: new PackageManager(['https://packages2.fhir.org/packages', 'https://packages.fhir.org'], cache),
      cacheFolder: path.join(cache, 'models')
    });
  }
  return models;
}

/**
 * FHIR JSON as text that compares as the Java tests do: properties sorted, pretty printed (so a
 * difference shows as lines), numbers as they were written
 */
function canonicalJson(v, indent = '', holder = undefined, key = undefined) {
  if (v === null || v === undefined) {
    return 'null';
  }
  if (typeof v === 'number') {
    const t = holder !== undefined ? writtenAs(holder, key) : undefined;
    return t !== undefined ? t : JSON.stringify(v);
  }
  if (typeof v !== 'object') {
    return JSON.stringify(v);
  }
  const inner = indent + '  ';
  if (Array.isArray(v)) {
    if (v.length === 0) {
      return '[]';
    }
    return '[\n' + v.map((x, i) => inner + canonicalJson(x, inner, v, i)).join(',\n') + '\n' + indent + ']';
  }
  const keys = Object.keys(v).sort();
  if (keys.length === 0) {
    return '{}';
  }
  return '{\n' + keys.map(k => inner + JSON.stringify(k) + ': ' + canonicalJson(v[k], inner, v, k)).join(',\n') + '\n' + indent + '}';
}

module.exports = { conversionModels, canonicalJson };
