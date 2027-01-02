//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * What the view holds of a ValueSet (vs-store.js): what it is known by, and what it depends on
 * directly: the code systems its compose includes and excludes from, and the value sets it
 * imports. Not its codes.
 *
 * @module tx/view/vs-content
 */

const MAX_TEXT = 2000;
const MAX_URL = 1024;
// an expansion with no compose is read for its code systems, this far
const MAX_CONTAINS = 10000;
// the most code systems, and the most imported value sets, kept for one value set (the most any of
// tx.fhir.org's has is a few hundred): a value set is hostile content like any other
const MAX_SYSTEMS = 1000;
const MAX_IMPORTS = 1000;
// a version longer than this is not kept (the value set names the code system without one)
const MAX_VERSION = 200;

const text = (v, max = MAX_TEXT) => (typeof v === 'string' && v ? v.slice(0, max) : null);

/** A canonical without its |version */
function canonicalUrl(canonical) {
  const s = String(canonical || '');
  const bar = s.indexOf('|');
  return bar < 0 ? s : s.substring(0, bar);
}

/**
 * @param {Object} vs - a value set as a provider's scanAllValueSets gives it (tx/vs/vs-api.js):
 *   its jsonObj, and the package it came from
 * @returns {{url: string, version: string, resId: string|null, name: string|null, title: string|null,
 *   status: string|null, publisher: string|null, description: string|null, source: string|null,
 *   systems: Array<{uri: string, version: string}>, imports: string[]}|null} null: nothing to index
 *   (no url). systems: each code system it names, with the version it names it at ('': none)
 */
function extractValueSet(vs) {
  const r = vs && (vs.jsonObj || vs);
  const url = r && typeof r.url === 'string' ? canonicalUrl(r.url) : '';
  if (!url || url.length > MAX_URL) {
    return null;
  }
  // by uri and version (the two can't be told apart without the separator, which neither has)
  const systems = new Map();
  const imports = new Set();
  const addSystem = (from) => {
    if (from && typeof from.system === 'string' && from.system && from.system.length <= MAX_URL && systems.size < MAX_SYSTEMS) {
      const version = typeof from.version === 'string' && from.version.length <= MAX_VERSION ? from.version : '';
      systems.set(`${from.system}\n${version}`, { uri: from.system, version });
    }
  };
  const compose = r.compose && typeof r.compose === 'object' ? r.compose : null;
  for (const list of compose ? [compose.include, compose.exclude] : []) {
    for (const inc of Array.isArray(list) ? list : []) {
      addSystem(inc);
      for (const v of inc && Array.isArray(inc.valueSet) ? inc.valueSet : []) {
        const imported = typeof v === 'string' ? canonicalUrl(v) : '';
        if (imported && imported !== url && imported.length <= MAX_URL && imports.size < MAX_IMPORTS) {
          imports.add(imported);
        }
      }
    }
  }
  if (!compose && r.expansion && Array.isArray(r.expansion.contains)) {
    // (no recursion: a stack, and a limit on how much of it is read)
    const stack = [r.expansion.contains];
    let seen = 0;
    while (stack.length && seen < MAX_CONTAINS) {
      for (const c of stack.pop()) {
        if (++seen > MAX_CONTAINS) {
          break;
        }
        addSystem(c);
        if (c && Array.isArray(c.contains)) {
          stack.push(c.contains);
        }
      }
    }
  }
  return {
    url, version: r.version === undefined || r.version === null ? '' : String(r.version).slice(0, 200), resId: text(r.id, 200),
    name: text(r.name, 500), title: text(r.title, 500), status: text(r.status, 50), publisher: text(r.publisher, 500), description: text(r.description),
    source: text(vs.sourcePackage, 200), systems: [...systems.keys()].sort().map(k => systems.get(k)), imports: [...imports].sort()
  };
}

module.exports = { extractValueSet, canonicalUrl };
