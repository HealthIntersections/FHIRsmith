//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A CodeSystem resource as the rows of one code system version: no database here (cs-store.js
 * writes them), so this is what the tests exercise without MySQL.
 *
 * The resource is read as the tx module reads one (tx/library/codesystem.js: R3 and R4 are
 * converted to R5, XML through tx/xml/codesystem-xml.js), and must be a complete code system
 * with a url and a version: a fragment, an example or a supplement isn't the whole of a version,
 * and the codes it leaves out would look retired.
 *
 * The hierarchy (nested concepts, and the parent and child properties) becomes child -> parent
 * edges, not properties. When the hierarchy means is-a (hierarchyMeaning is-a, or absent, which
 * is what most code systems mean), the closure is built too; any other meaning keeps the edges
 * but has no closure.
 *
 * @module mappings/cs-content
 */

const { CodeSystem } = require('../tx/library/codesystem');
const { CodeSystemXML } = require('../tx/xml/codesystem-xml');

const MAX_CODE_LENGTH = 512;
const FHIR_VERSIONS = ['R3', 'R4', 'R5'];
const PROP = 'http://hl7.org/fhir/concept-properties#';

/**
 * The resource's JSON, from the bytes uploaded
 * @param {Buffer|string} body
 * @returns {Object}
 */
function parseResource(body) {
  const text = Buffer.isBuffer(body) ? body.toString('utf8') : String(body);
  const start = (text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text).trimStart();
  if (start.startsWith('<')) {
    return CodeSystemXML.fromXml(start);
  }
  let json;
  try {
    json = JSON.parse(start);
  } catch (e) {
    throw new Error(`The upload is neither JSON nor XML: ${e.message}`);
  }
  if (!json || typeof json !== 'object' || json.resourceType !== 'CodeSystem') {
    throw new Error(`The upload is not a CodeSystem (resourceType: ${json && json.resourceType})`);
  }
  return json;
}

/**
 * Read and check a CodeSystem, converting it to R5
 * @param {Object} json
 * @param {string} fhirVersion - R3, R4 or R5
 * @returns {Promise<CodeSystem>}
 */
async function readCodeSystem(json, fhirVersion) {
  if (!FHIR_VERSIONS.includes(fhirVersion)) {
    throw new Error(`Unknown FHIR version ${fhirVersion}: use one of ${FHIR_VERSIONS.join(', ')}`);
  }
  // let other requests run while a big resource is checked
  const cs = await CodeSystem.createAsync(json, fhirVersion, () => new Promise(resolve => setImmediate(resolve)));
  const r = cs.jsonObj;
  if (!r.url) {
    throw new Error('The CodeSystem has no url');
  }
  if (!r.version) {
    throw new Error(`The CodeSystem ${r.url} has no version: each version is held separately, so it must say which it is`);
  }
  if (r.supplements || r.content === 'supplement') {
    throw new Error(`The CodeSystem ${r.url}|${r.version} is a supplement: supplements can't be loaded yet`);
  }
  if (r.content !== 'complete') {
    throw new Error(`The CodeSystem ${r.url}|${r.version} has content '${r.content}': only complete code systems can be loaded`);
  }
  return cs;
}

function versionAlgorithm(r) {
  if (r.versionAlgorithmString) {
    return r.versionAlgorithmString;
  }
  if (r.versionAlgorithmCoding && r.versionAlgorithmCoding.code) {
    return r.versionAlgorithmCoding.code;
  }
  return null;
}

/** A property value as { type, value, system, display } */
function propertyValue(p) {
  if (p.valueCode !== undefined) {
    return { type: 'code', value: String(p.valueCode), system: null, display: null };
  }
  if (p.valueCoding !== undefined) {
    const c = p.valueCoding || {};
    return { type: 'Coding', value: c.code === undefined ? null : String(c.code), system: c.system || null, display: c.display || null };
  }
  for (const [key, type] of [['valueString', 'string'], ['valueInteger', 'integer'], ['valueBoolean', 'boolean'],
    ['valueDateTime', 'dateTime'], ['valueDecimal', 'decimal']]) {
    if (p[key] !== undefined) {
      return { type, value: String(p[key]), system: null, display: null };
    }
  }
  return { type: 'unknown', value: null, system: null, display: null };
}

/**
 * The rows of one version
 * @param {CodeSystem} cs - read by readCodeSystem
 * @returns {{header: Object, properties: Object[], concepts: Object[], edges: Array<[string, string]>}}
 */
function extractVersion(cs) {
  const r = cs.jsonObj;
  const is = (code, name) => code === name || cs.isPropUri(code, PROP + name);

  const header = {
    url: r.url,
    version: String(r.version),
    versionAlgorithm: versionAlgorithm(r),
    name: r.name || null,
    title: r.title || null,
    status: r.status || null,
    releaseDate: r.date || null,
    hierarchyMeaning: r.hierarchyMeaning || null,
    isA: !r.hierarchyMeaning || r.hierarchyMeaning === 'is-a',
    // the resource without its concepts, to show its other details
    resource: JSON.stringify({ ...r, concept: undefined })
  };

  const properties = (r.property || []).filter(p => !is(p.code, 'parent') && !is(p.code, 'child'))
    .map(p => ({ code: p.code, uri: p.uri || null, type: p.type || null, description: p.description || null }));

  const concepts = [];
  for (const c of cs.getAllConcepts()) {
    if (typeof c.code !== 'string' || !c.code) {
      throw new Error('A concept has no code');
    }
    if (c.code.length > MAX_CODE_LENGTH) {
      throw new Error(`The code '${c.code.slice(0, 50)}...' is longer than ${MAX_CODE_LENGTH} characters`);
    }
    const concept = {
      code: c.code,
      display: c.display || null,
      definition: c.definition || null,
      inactive: false,
      deprecated: false,
      notSelectable: false,
      status: null,
      designations: (c.designation || []).filter(d => d.value).map(d => ({
        language: d.language || null,
        useSystem: d.use ? d.use.system || null : null,
        useCode: d.use ? d.use.code || null : null,
        useDisplay: d.use ? d.use.display || null : null,
        value: d.value
      })),
      properties: []
    };
    for (const p of c.property || []) {
      if (is(p.code, 'parent') || is(p.code, 'child')) {
        continue; // the hierarchy: edges, below
      }
      const v = propertyValue(p);
      concept.properties.push({ code: p.code, ...v });
      // the FHIR concept properties that say a concept's status (as CodeSystemUtilities reads them)
      if (is(p.code, 'status') && v.value) {
        concept.status = v.value;
        if (v.value === 'retired') {
          concept.inactive = true;
        } else if (v.value === 'deprecated') {
          concept.deprecated = true;
        }
      } else if (is(p.code, 'inactive') && v.value === 'true') {
        concept.inactive = true;
      } else if (is(p.code, 'notSelectable') && v.value === 'true') {
        concept.notSelectable = true;
      }
    }
    concepts.push(concept);
  }

  const known = new Set(concepts.map(c => c.code));
  const edges = [];
  for (const [child, parents] of cs.childToParentsMap) {
    for (const parent of parents) {
      if (child !== parent && known.has(child) && known.has(parent)) {
        edges.push([child, parent]);
      }
    }
  }
  return { header, properties, concepts, edges };
}

/**
 * The transitive closure of child -> parent edges: [ancestor, descendant] pairs, a concept not
 * its own ancestor. Safe with cycles.
 * @param {Array<[*, *]>} edges - [child, parent]
 * @returns {Array<[*, *]>}
 */
function closure(edges) {
  const parents = new Map();
  for (const [child, parent] of edges) {
    if (!parents.has(child)) {
      parents.set(child, []);
    }
    parents.get(child).push(parent);
  }
  const pairs = [];
  for (const [node, direct] of parents) {
    const seen = new Set();
    const stack = [...direct];
    while (stack.length) {
      const a = stack.pop();
      if (a === node || seen.has(a)) {
        continue;
      }
      seen.add(a);
      pairs.push([a, node]);
      const up = parents.get(a);
      if (up) {
        stack.push(...up);
      }
    }
  }
  return pairs;
}

module.exports = { parseResource, readCodeSystem, extractVersion, closure, FHIR_VERSIONS, MAX_CODE_LENGTH };
