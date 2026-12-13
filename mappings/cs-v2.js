//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Reading a sqlite-v2 terminology file (meta format 'tx-terminology/1': tx/sqlite-v2/README.md)
 * as a source for CodeSystemStore.loadVersion: the header, the properties, then the concepts in
 * batches (by concept id), the hierarchy's edges, and the closure when the file has it explicitly.
 *
 * What is taken from the file:
 *   - concepts: code, display, inactive (not active), the definition (a kind 1 item, preferred first)
 *   - designations: the concept's terms (kind 0 items, and kind 1 items with a use): the active
 *     ones, or all of them when a concept has no active one (RxNorm's archived concepts)
 *   - properties: active link rows to concepts (value: the target's code) and active literal rows,
 *     with the role group, for the catalog's concept properties; not the hierarchy (that's the
 *     edges), its explicit closure (LOINC's ancestor), or virtual (inverse) properties
 *   - edges: active links of the catalog's subsumption properties
 *   - closure: the links of the property a subsumption property names as its closure_from
 * Not (yet): records (SNOMED CT reference sets), identifiers, the mapping table, item-level rows.
 *
 * @module mappings/cs-v2
 */

const path = require('path');
const Database = require('../library/sql/better-sqlite3');
const { VersionUtilities } = require('../library/fhir/version-utilities');

const FORMAT = 'tx-terminology/1';
const SNOMED = 'http://snomed.info/sct';
const BATCH = 5000;
const EDGE_BATCH = 20000;

function open(file) {
  return new Database(file, { readonly: true, fileMustExist: true });
}

function metaOf(db) {
  const meta = new Map();
  for (const r of db.prepare('SELECT key, value FROM meta').all()) {
    meta.set(r.key, r.value);
  }
  return meta;
}

function jsonOr(text, fallback) {
  if (text === undefined || text === null) {
    return fallback;
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    return fallback;
  }
}

/**
 * The header of a v2 file's served code system (in the shape extractVersion gives, with edition
 * and source); throws if the file isn't a terminology file this reads
 * @param {Database} db
 * @param {string} file
 */
function headerOf(db, file) {
  const meta = metaOf(db);
  if (meta.get('format') !== FORMAT) {
    throw new Error(`${path.basename(file)} is not a terminology file (format ${meta.get('format') || 'none'}, not ${FORMAT})`);
  }
  if (meta.get('complete') !== 'true') {
    throw new Error(`${path.basename(file)} is an incomplete terminology file (its import did not finish): re-import it`);
  }
  const cs = db.prepare('SELECT * FROM code_system WHERE served = 1').get();
  if (!cs) {
    throw new Error(`${path.basename(file)} has no served code system`);
  }
  const resource = jsonOr(cs.resource, null);
  const hierarchyMeaning = cs.hierarchy_meaning || null;
  // the algorithm the stored CodeSystem resource declares, as the tx server's sqlite-v2 provider reports it
  // (the meta key 'version' holds how a requested version matches, not an algorithm)
  const versionAlgorithm = resource ? VersionUtilities.versionAlgorithmOf(resource) : null;
  return {
    csId: cs.cs_id,
    url: cs.uri,
    version: cs.version,
    edition: cs.uri === SNOMED ? (meta.get('edition') || '') : '',
    versionAlgorithm: typeof versionAlgorithm === 'string' ? versionAlgorithm : null,
    name: cs.name || null,
    title: cs.title || cs.name || null,
    status: (resource && typeof resource.status === 'string') ? resource.status : 'active',
    releaseDate: cs.release_date || null,
    hierarchyMeaning,
    isA: !hierarchyMeaning || hierarchyMeaning === 'is-a',
    resource: cs.resource || null,
    conceptCount: Number(cs.concept_count),
    source: path.basename(file)
  };
}

/**
 * The header of a v2 file, or null if it isn't one (not SQLite, or another format)
 * @param {string} file
 */
function readV2Header(file) {
  let db;
  try {
    db = open(file);
    return headerOf(db, file);
  } catch (e) {
    return null;
  } finally {
    if (db) {
      db.close();
    }
  }
}

/**
 * A v2 file as a source for CodeSystemStore.loadVersion. Call close() when done.
 * @param {string} file
 */
function v2Source(file) {
  const db = open(file);
  try {
    const header = headerOf(db, file);
    const csId = header.csId;
    // a property defined by a concept (a SNOMED CT attribute: its code is the concept's) without a display of its own
    // is named by that concept's display
    const catalog = db.prepare(`SELECT p.id, p.code, p.uri, COALESCE(p.display, c.display, cc.display) AS display, p.shape, p.subject_kind,
        p.fhir_type, p.subsumption, p.closure_from, p.inverse_of, p.internal
      FROM property p LEFT JOIN concept c ON c.id = p.concept_id LEFT JOIN concept cc ON cc.cs_id = p.cs_id AND cc.code = p.code
      WHERE p.cs_id = ? ORDER BY p.id`).all(csId);
    const subsumption = catalog.filter(p => p.subsumption);
    const closureFrom = new Set(subsumption.map(p => p.closure_from).filter(x => x !== null && x !== undefined));
    // subject_kind is NULL for a property with no rows (README.md "property"); internal rows are storage only
    const props = catalog.filter(p => ['link', 'literal', 'both'].includes(p.shape) && ['concept', 'both'].includes(p.subject_kind) &&
      !p.subsumption && !closureFrom.has(p.id) && (p.inverse_of === null || p.inverse_of === undefined) && !p.internal);
    const propById = new Map(props.map(p => [p.id, p]));
    const labels = new Map();
    for (const r of db.prepare('SELECT property_id, value, display FROM value_label').all()) {
      labels.set(`${r.property_id}|${r.value}`, r.display);
    }
    const range = db.prepare('SELECT MIN(id) AS lo, MAX(id) AS hi FROM concept WHERE cs_id = ?').get(csId);

    const qConcepts = db.prepare('SELECT id, code, active, display FROM concept WHERE id BETWEEN ? AND ? AND cs_id = ? ORDER BY id');
    const qDefinitions = db.prepare(`SELECT concept_id, text FROM item WHERE concept_id BETWEEN ? AND ? AND kind = 1
      ORDER BY concept_id, preferred DESC, rank, id`);
    const qTerms = db.prepare(`SELECT i.concept_id, i.language, i.text, i.active, u.system, u.code AS use_code, u.display AS use_display
      FROM item i LEFT JOIN item_use u ON u.use_id = i.use_id
      WHERE i.concept_id BETWEEN ? AND ? AND (i.kind = 0 OR i.use_id IS NOT NULL) ORDER BY i.concept_id, i.rank, i.id`);
    const qLinks = db.prepare(`SELECT l.subject_id, l.property_id, l.group_id, t.code AS target FROM link l JOIN concept t ON t.id = l.target_id
      WHERE l.subject_id BETWEEN ? AND ? AND l.active = 1 ORDER BY l.subject_id, l.property_id, l.group_id, l.seq, t.code`);
    const qLiterals = db.prepare(`SELECT subject_id, property_id, group_id, value FROM literal
      WHERE subject_id BETWEEN ? AND ? AND active = 1 ORDER BY subject_id, property_id, group_id, value`);

    const concepts = function* () {
      if (range.lo === null || range.lo === undefined) {
        return;
      }
      for (let lo = Number(range.lo); lo <= Number(range.hi); lo += BATCH) {
        const hi = lo + BATCH - 1;
        const batch = [];
        const byId = new Map();
        for (const c of qConcepts.all(lo, hi, csId)) {
          const concept = { code: String(c.code), display: c.display || null, definition: null, inactive: !c.active, deprecated: false,
            notSelectable: false, status: null, designations: [], properties: [], allTerms: [] };
          batch.push(concept);
          byId.set(c.id, concept);
        }
        if (!batch.length) {
          continue;
        }
        for (const d of qDefinitions.all(lo, hi)) {
          const c = byId.get(d.concept_id);
          if (c && c.definition === null) {
            c.definition = d.text;
          }
        }
        for (const t of qTerms.all(lo, hi)) {
          const c = byId.get(t.concept_id);
          if (c) {
            const designation = { language: t.language || null, useSystem: t.system || null, useCode: t.use_code || null,
              useDisplay: t.use_display || null, value: t.text };
            (t.active ? c.designations : c.allTerms).push(designation);
          }
        }
        for (const l of qLinks.all(lo, hi)) {
          const c = byId.get(l.subject_id);
          if (c && propById.has(l.property_id)) {
            c.properties.push({ code: propById.get(l.property_id).code, type: 'code', value: String(l.target), system: null, display: null,
              group: l.group_id || null });
          }
        }
        for (const l of qLiterals.all(lo, hi)) {
          const c = byId.get(l.subject_id);
          const p = propById.get(l.property_id);
          if (c && p) {
            c.properties.push({ code: p.code, type: p.fhir_type || 'string', value: String(l.value), system: null,
              display: labels.get(`${l.property_id}|${l.value}`) || null, group: l.group_id || null });
          }
        }
        for (const c of batch) {
          if (!c.designations.length) {
            c.designations = c.allTerms;
          }
          delete c.allTerms;
        }
        yield batch;
      }
    };

    // [from, to] codes of the active links of some properties, in batches
    const linksOf = function* (propertyIds, swap) {
      if (!propertyIds.length) {
        return;
      }
      const q = db.prepare(`SELECT s.code AS s, t.code AS t FROM link l JOIN concept s ON s.id = l.subject_id JOIN concept t ON t.id = l.target_id
        WHERE l.property_id IN (${propertyIds.map(() => '?').join(', ')}) AND l.active = 1`);
      let batch = [];
      for (const r of q.iterate(...propertyIds)) {
        batch.push(swap ? [String(r.t), String(r.s)] : [String(r.s), String(r.t)]);
        if (batch.length >= EDGE_BATCH) {
          yield batch;
          batch = [];
        }
      }
      if (batch.length) {
        yield batch;
      }
    };

    return {
      header,
      properties: props.map(p => ({ code: p.code, uri: p.uri || null, type: p.shape === 'literal' ? (p.fhir_type || 'string') : 'code',
        description: p.display || null })),
      conceptCount: header.conceptCount,
      concepts,
      // child -> parent
      edges: () => linksOf(subsumption.map(p => p.id), false),
      // subject (descendant) -> target (ancestor), given as [ancestor, descendant]
      closure: closureFrom.size ? () => linksOf([...closureFrom], true) : null,
      close: () => db.close()
    };
  } catch (e) {
    db.close();
    throw e;
  }
}

module.exports = { readV2Header, v2Source, FORMAT };
