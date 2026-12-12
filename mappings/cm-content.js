//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A ConceptMap resource as the rows of a map: no database here (cm-store.js writes them), so the
 * tests exercise this without MySQL.
 *
 * R3 and R4 maps are converted to R5 as the tx module converts them (tx/xversion/xv-conceptmap.js),
 * with one difference: the tx module keeps an R4 equivalence beside the R5 relationship it becomes,
 * and this module keeps only the relationship. Equivalences R5 can't say (equal, inexact,
 * subsumes, specializes, disjoint...) become the nearest relationship, and are gone.
 *
 * A group's source and target are a URL and, optionally, a version (R5: source = url|version; R4:
 * source and sourceVersion). A source code that appears in more than one element of a group is
 * one element, with the targets of all of them: an element is the unit of editing.
 *
 * @module mappings/cm-content
 */

const { conceptMapToR5 } = require('../tx/xversion/xv-conceptmap');
const { ConceptMapXML } = require('../tx/xml/conceptmap-xml');
const { FHIR_VERSIONS, MAX_CODE_LENGTH } = require('./cs-content');

const RELATIONSHIPS = ['related-to', 'equivalent', 'source-is-narrower-than-target', 'source-is-broader-than-target', 'not-related-to'];
const UNMAPPED_MODES = ['use-source-code', 'fixed', 'other-map'];
const EXT_EQUIVALENCE = [
  'http://hl7.org/fhir/1.0/StructureDefinition/extension-ConceptMap.element.target.equivalence',
  'http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.equivalence'
];
const MAX_PROBLEMS = 20;

/**
 * The resource's JSON, from the bytes uploaded
 * @param {Buffer|string} body
 * @returns {Object}
 */
function parseMapResource(body) {
  const text = Buffer.isBuffer(body) ? body.toString('utf8') : String(body);
  const start = (text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text).trimStart();
  if (start.startsWith('<')) {
    return ConceptMapXML.fromXml(start);
  }
  let json;
  try {
    json = JSON.parse(start);
  } catch (e) {
    throw new Error(`The upload is neither JSON nor XML: ${e.message}`);
  }
  if (!json || typeof json !== 'object' || json.resourceType !== 'ConceptMap') {
    throw new Error(`The upload is not a ConceptMap (resourceType: ${json && json.resourceType})`);
  }
  return json;
}

/** What resource the upload is (without reading all of it as one) */
function resourceTypeOf(body) {
  let text = Buffer.isBuffer(body) ? body.toString('utf8', 0, Math.min(body.length, 65536)) : String(body).slice(0, 65536);
  if (text.charCodeAt(0) === 0xFEFF) {
    text = text.slice(1);
  }
  text = text.trimStart();
  if (text.startsWith('<')) {
    // the root element: the first start tag that isn't a declaration, processing instruction or comment
    let i = 0;
    while ((i = text.indexOf('<', i)) >= 0) {
      const c = text.charAt(i + 1);
      if (c !== '?' && c !== '!') {
        let end = i + 1;
        while (end < text.length && /[A-Za-z0-9_:.-]/.test(text.charAt(end))) {
          end++;
        }
        const name = text.slice(i + 1, end);
        return name.includes(':') ? name.slice(name.indexOf(':') + 1) : name;
      }
      i = c === '!' && text.startsWith('<!--', i) ? text.indexOf('-->', i) : text.indexOf('>', i);
      if (i < 0) {
        return null;
      }
    }
    return null;
  }
  const key = text.indexOf('"resourceType"');
  if (key < 0) {
    return null;
  }
  const open = text.indexOf('"', text.indexOf(':', key) + 1);
  const close = open < 0 ? -1 : text.indexOf('"', open + 1);
  return close < 0 ? null : text.slice(open + 1, close);
}

/** "url|version" as its two parts */
function splitCanonical(c) {
  if (!c) {
    return { uri: null, version: null };
  }
  const s = String(c);
  const bar = s.indexOf('|');
  return bar < 0 ? { uri: s, version: null } : { uri: s.slice(0, bar), version: s.slice(bar + 1) || null };
}

function str(v, max) {
  if (v === undefined || v === null) {
    return null;
  }
  const s = String(v);
  return max && s.length > max ? s.slice(0, max) : s;
}

/** An attribute value (target property, dependsOn, product) as { type, value, system, display } */
function attrValue(x) {
  for (const [key, type] of [['valueCode', 'code'], ['valueString', 'string'], ['valueBoolean', 'boolean'], ['valueInteger', 'integer'],
    ['valueDecimal', 'decimal'], ['valueDateTime', 'dateTime']]) {
    if (x[key] !== undefined) {
      return { type, value: String(x[key]), system: null, display: null };
    }
  }
  if (x.valueCoding !== undefined) {
    const c = x.valueCoding || {};
    return { type: 'Coding', value: str(c.code), system: str(c.system), display: str(c.display) };
  }
  if (x.valueQuantity !== undefined) {
    const q = x.valueQuantity || {};
    return { type: 'Quantity', value: str(q.value), system: str(q.system), display: str(q.unit || q.code) };
  }
  // R4 (not converted): property (the attribute's uri), system, value, display
  if (x.value !== undefined) {
    return { type: x.system ? 'Coding' : 'string', value: String(x.value), system: str(x.system), display: str(x.display) };
  }
  return { type: null, value: null, system: null, display: null };
}

/**
 * Read and check a ConceptMap, converting it to R5 (relationships only)
 * @param {Object} json
 * @param {string} fhirVersion - R3, R4 or R5
 * @returns {Object} the R5 resource
 */
function readConceptMap(json, fhirVersion) {
  if (!FHIR_VERSIONS.includes(fhirVersion)) {
    throw new Error(`Unknown FHIR version ${fhirVersion}: use one of ${FHIR_VERSIONS.join(', ')}`);
  }
  if (!json || json.resourceType !== 'ConceptMap') {
    throw new Error('The resource is not a ConceptMap');
  }
  const r4 = fhirVersion !== 'R5';
  // R4's group.sourceVersion and targetVersion (the conversion leaves them)
  const groupVersions = r4 ? (json.group || []).map(g => ({ source: g && g.sourceVersion, target: g && g.targetVersion })) : [];
  const cm = conceptMapToR5(json, fhirVersion);
  if (!cm.url) {
    throw new Error('The ConceptMap has no url');
  }
  const problems = [];
  const problem = (text) => {
    if (problems.length < MAX_PROBLEMS) {
      problems.push(text);
    }
  };
  (cm.group || []).forEach((g, gi) => {
    if (r4 && groupVersions[gi]) {
      for (const side of ['source', 'target']) {
        const v = groupVersions[gi][side];
        if (g[side] && v && !String(g[side]).includes('|')) {
          g[side] = `${g[side]}|${v}`;
        }
        delete g[side + 'Version'];
      }
    }
    if (!g.source) {
      problem(`group ${gi + 1} has no source system`);
    }
    for (const e of g.element || []) {
      if (e.code === undefined && e.valueSet === undefined) {
        problem(`group ${gi + 1}: an element has neither a code nor a value set`);
      }
      if (e.code !== undefined && String(e.code).length > MAX_CODE_LENGTH) {
        problem(`group ${gi + 1}: the code ${String(e.code).slice(0, 40)}... is longer than ${MAX_CODE_LENGTH}`);
      }
      for (const t of e.target || []) {
        // relationships only: the R4 equivalence isn't kept
        delete t.equivalence;
        if (t.modifierExtension) {
          t.modifierExtension = t.modifierExtension.filter(x => !EXT_EQUIVALENCE.includes(x.url));
          if (!t.modifierExtension.length) {
            delete t.modifierExtension;
          }
        }
        if (!RELATIONSHIPS.includes(t.relationship)) {
          problem(`group ${gi + 1}, ${e.code}: ${t.relationship ? `the relationship '${t.relationship}' is not an R5 relationship` : 'a target has no relationship'}`);
        }
        if (t.code !== undefined && String(t.code).length > MAX_CODE_LENGTH) {
          problem(`group ${gi + 1}, ${e.code}: the target code ${String(t.code).slice(0, 40)}... is longer than ${MAX_CODE_LENGTH}`);
        }
        if (t.code !== undefined && !g.target) {
          problem(`group ${gi + 1} has targets with codes, but no target system`);
        }
      }
    }
    if (g.unmapped && g.unmapped.mode && !UNMAPPED_MODES.includes(g.unmapped.mode)) {
      problem(`group ${gi + 1}: unmapped mode '${g.unmapped.mode}' is not an R5 mode`);
    }
  });
  if (problems.length) {
    throw new Error(`The ConceptMap ${cm.url} can't be loaded: ${problems.join('; ')}`);
  }
  return cm;
}

/**
 * The rows of a map
 * @param {Object} cm - read by readConceptMap
 * @returns {{header: Object, attributes: Object[], groups: Object[], counts: Object}}
 */
function extractMap(cm) {
  const resource = { ...cm };
  delete resource.group;
  delete resource.text;
  const scope = (x, url, canonical) => str(cm[x] || cm[url] || cm[canonical], 1024);
  const header = {
    url: str(cm.url, 512),
    version: str(cm.version, 255) || '',
    name: str(cm.name, 1024),
    title: str(cm.title, 1024),
    status: str(cm.status, 32),
    publisher: str(cm.publisher, 1024),
    description: str(cm.description),
    sourceScope: scope('sourceScope', 'sourceScopeUri', 'sourceScopeCanonical'),
    targetScope: scope('targetScope', 'targetScopeUri', 'targetScopeCanonical'),
    resource: JSON.stringify(resource)
  };
  const attributes = [];
  (cm.property || []).forEach((p, i) => attributes.push({ kind: 'property', seq: i, code: str(p.code, 255), uri: str(p.uri, 1024), type: str(p.type, 32),
    system: str(p.system, 1024), description: str(p.description) }));
  (cm.additionalAttribute || []).forEach((a, i) => attributes.push({ kind: 'attribute', seq: i, code: str(a.code, 255), uri: str(a.uri, 1024), type: str(a.type, 32),
    system: null, description: str(a.description) }));

  const counts = { groups: 0, elements: 0, targets: 0, noMap: 0, merged: 0 };
  const groups = (cm.group || []).map((g, gi) => {
    const elements = [];
    const byCode = new Map();
    for (const e of g.element || []) {
      const targets = (e.target || []).map(t => {
        const attrs = [];
        (t.property || []).forEach((p, i) => attrs.push({ kind: 'property', seq: i, attribute: str(p.code, 255), ...valueOf(p), valueSet: null }));
        for (const kind of ['dependsOn', 'product']) {
          (t[kind] || []).forEach((d, i) => attrs.push({ kind, seq: i, attribute: str(d.attribute || d.property, 255), ...valueOf(d), valueSet: str(d.valueSet, 1024) }));
        }
        return { code: str(t.code), display: str(t.display, 2048), valueSet: str(t.valueSet, 1024), relationship: t.relationship, comment: str(t.comment), attrs };
      });
      const code = e.code === undefined ? null : String(e.code);
      const existing = code === null ? null : byCode.get(code);
      if (existing) {
        // the same source code again: one element, with the targets of both
        existing.targets.push(...targets);
        existing.noMap = existing.noMap && !!e.noMap;
        existing.display = existing.display || str(e.display, 2048);
        existing.comment = [existing.comment, str(e.comment)].filter(Boolean).join('\n') || null;
        counts.merged++;
        continue;
      }
      const el = { code, display: str(e.display, 2048), valueSet: str(e.valueSet, 1024), noMap: !!e.noMap, comment: str(e.comment), targets };
      elements.push(el);
      if (code !== null) {
        byCode.set(code, el);
      }
    }
    for (const el of elements) {
      // targets and noMap don't go together: the targets win
      if (el.noMap && el.targets.length) {
        el.noMap = false;
      }
      counts.elements++;
      counts.targets += el.targets.length;
      counts.noMap += el.noMap ? 1 : 0;
    }
    const u = g.unmapped || {};
    counts.groups++;
    return {
      seq: gi,
      source: splitCanonical(g.source),
      target: splitCanonical(g.target),
      unmapped: g.unmapped ? { mode: str(u.mode, 32), code: str(u.code, 512), display: str(u.display, 2048), valueSet: str(u.valueSet, 1024),
        relationship: str(u.relationship, 64), otherMap: str(u.otherMap, 1024) } : null,
      elements
    };
  });
  return { header, attributes, groups, counts };
}

function valueOf(x) {
  const v = attrValue(x);
  return { valueType: v.type, value: v.value, system: v.system, display: v.display };
}

module.exports = { parseMapResource, resourceTypeOf, readConceptMap, extractMap, splitCanonical, RELATIONSHIPS };
