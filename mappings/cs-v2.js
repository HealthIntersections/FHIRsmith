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
 * Not (yet): records (SNOMED CT reference sets), identifiers, item-level rows.
 *
 * And the concept maps the file defines (maps(): meta implicitMaps, as the tx server serves them,
 * tx/sqlite-v2/README.md "Implicit maps"), in the shape cm-content.js extractMap gives:
 *   - {base}{key} for each of maps (LOINC: http://loinc.org/cm/sct): this system -> that one, over
 *     the mapping rows of that system (a group for each version the rows name); the R4
 *     equivalences become R5 relationships as the tx server's $translate gives them. (The tx
 *     server translates the other way too: here, the same elements are the maps to a code)
 *   - <system>?fhir_cm=<relation> for each of associations (SNOMED CT's historical associations):
 *     this system -> itself, over the active rows of that record relation that have a target
 *   - <version>?fhir_cm=<module> (SNOMED CT): a module's concepts -> the codes of another system
 *     their alternate identifiers are (a scheme with a value_system: the LOINC Extension's LOINC
 *     codes), equivalent, as the tx server serves them (tx/sqlite-v2/snomed.js _identifierMap)
 *   - {base}{key} for each of within (OMOP's maps-to): this system -> itself, over the mapping rows
 *     to this system of that property
 *   - {base}{from key}-{through key}-{to key} for each two systems of maps (OMOP: ICD-10-CM to
 *     SNOMED CT): the codes of one -> the codes of the other, through this system's concepts (a
 *     concept's mapping row to the first, its rows of the through property, and their targets'
 *     rows to the second), as the tx server serves them (tx/sqlite-v2/implicit-resources.js)
 * Each has the file's version, so each version loaded brings its own.
 *
 * @module mappings/cs-v2
 */

const path = require('path');
const Database = require('../library/sql/better-sqlite3');
const { VersionUtilities } = require('../library/fhir/version-utilities');
const { mapRelationship } = require('../tx/sqlite-v2/implicit-resources');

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
    // how many concept maps the file defines (maps() gives them)
    fileMaps: fileMapCount(db, cs.cs_id, cs.uri, meta),
    source: path.basename(file)
  };
}

/**
 * How many concept maps a file defines: maps() gives one for each implicitMaps entry that has
 * rows (a system it has mapping rows for; an association relation it has, with an active row
 * with a target), and, in SNOMED CT, one for each module whose concepts have alternate identifiers
 * of a scheme that names a code system
 */
function fileMapCount(db, csId, url, meta) {
  let n = identifierModulesOf(db, meta).length;
  const spec = jsonOr(meta.get('implicitMaps'), null);
  if (!spec || typeof spec !== 'object') {
    return n;
  }
  if (typeof spec.base === 'string' && Array.isArray(spec.maps)) {
    const q = db.prepare('SELECT 1 FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND c.cs_id = ? LIMIT 1');
    n += spec.maps.filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string' && q.get(e[0], csId)).length;
  }
  if (Array.isArray(spec.associations)) {
    const q = db.prepare(`SELECT 1 FROM property p JOIN concept c ON c.id = p.concept_id
      WHERE p.cs_id = ? AND p.shape = 'record' AND c.code = ?
      AND EXISTS (SELECT 1 FROM record r WHERE r.relation_id = p.id AND r.active = 1 AND r.target_id IS NOT NULL)`);
    n += spec.associations.filter(a => a && typeof a.relation === 'string' && typeof a.relationship === 'string' && q.get(csId, a.relation)).length;
  }
  const q = db.prepare('SELECT 1 FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND m.property_id = ? AND c.cs_id = ? LIMIT 1');
  n += withinOf(db, csId, spec).filter(w => q.get(url, w.propertyId, csId)).length;
  return n + throughPairsOf(db, csId, url, spec).length;
}

/** implicitMaps.within: [{key, property, propertyId}] for the mapping properties the file has */
function withinOf(db, csId, spec) {
  if (typeof spec.base !== 'string' || !Array.isArray(spec.within)) {
    return [];
  }
  const q = db.prepare("SELECT id FROM property WHERE cs_id = ? AND code = ? AND shape = 'mapping'");
  return spec.within.filter(w => w && typeof w.key === 'string' && typeof w.property === 'string')
    .map(w => ({ ...w, propertyId: (q.get(csId, w.property) || {}).id }))
    .filter(w => w.propertyId != null);
}

/**
 * implicitMaps.through: the two systems of maps between which a code maps through this system
 * (`from` and `to`: [system, key] entries of maps), and the through property's id
 */
function throughPairsOf(db, csId, url, spec) {
  const t = spec.through;
  if (typeof spec.base !== 'string' || !Array.isArray(spec.maps) || !t || typeof t.key !== 'string' || typeof t.property !== 'string') {
    return [];
  }
  const prop = db.prepare("SELECT id FROM property WHERE cs_id = ? AND code = ? AND shape = 'mapping'").get(csId, t.property);
  if (!prop) {
    return [];
  }
  const keyOf = new Map(spec.maps.filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string').map(e => [e[0], e[1]]));
  const pairs = db.prepare(`SELECT DISTINCT a.system AS f, b.system AS t FROM mapping m
      JOIN mapping a ON a.concept_id = m.concept_id AND a.system <> ?
      JOIN concept tc ON tc.cs_id = ? AND tc.code = m.code
      JOIN mapping b ON b.concept_id = tc.id AND b.system <> ? AND b.system <> a.system
    WHERE m.system = ? AND m.property_id = ? ORDER BY 1, 2`).all(url, csId, url, url, prop.id);
  return pairs.filter(p => keyOf.has(p.f) && keyOf.has(p.t))
    .map(p => ({ from: [p.f, keyOf.get(p.f)], to: [p.t, keyOf.get(p.t)], propertyId: prop.id }));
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
 * @param {string} [name] - the file's name, when it isn't file's own (a copy downloaded to load it):
 *   the header's source, which says which terminology file the version was loaded from
 */
function v2Source(file, name) {
  const db = open(file);
  try {
    const header = headerOf(db, file);
    if (name) {
      header.source = name;
    }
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
      maps: () => implicitMapsOf(db, header, metaOf(db)),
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

const cut = (text, n) => (text === null || text === undefined ? null : String(text).slice(0, n));

/** A map's content as extractMap gives it (one group per entry of groups: {source, target, elements}) */
function mapContent(header, { url, name, description }, groups) {
  const resource = { resourceType: 'ConceptMap', url, version: header.version, name, status: 'active', description };
  const counts = { groups: groups.length, elements: 0, targets: 0, noMap: 0, merged: 0 };
  groups.forEach((g, i) => {
    g.seq = i;
    g.unmapped = null;
    counts.elements += g.elements.length;
    counts.targets += g.elements.reduce((n, e) => n + e.targets.length, 0);
  });
  return {
    header: { url, version: header.version, name: cut(name, 1024), title: null, status: 'active', publisher: null, description,
      sourceScope: null, targetScope: null, resource: JSON.stringify(resource) },
    attributes: [], groups, counts
  };
}

/**
 * Elements from rows sorted by source code: [{code, display, targets: [{code, display, relationship}]}]
 * @param {Iterable<{s: string, sd: string|null, t: string, td: string|null, rel: string}>} rows
 */
function elementsOf(rows) {
  const elements = [];
  let e = null;
  for (const r of rows) {
    if (!e || e.code !== String(r.s)) {
      e = { code: String(r.s), display: cut(r.sd, 2048), valueSet: null, noMap: false, comment: null, targets: [] };
      elements.push(e);
    }
    e.targets.push({ code: String(r.t), display: cut(r.td, 2048), valueSet: null, relationship: r.rel, comment: null, attrs: [] });
  }
  return elements;
}

/**
 * SNOMED CT's maps from alternate identifiers (tx/sqlite-v2/snomed.js _identifierMap: the tx server
 * serves them): the modules whose concepts have identifiers of a scheme whose values are codes of
 * another system (property.value_system: the LOINC Extension's LOINC codes), with the module's
 * display. Only for a SNOMED CT file (meta grammar snomed)
 * @returns {Array<{module: string, display: string|null, moduleConcept: number}>}
 */
function identifierModulesOf(db, meta) {
  if (jsonOr(meta.get('grammar'), null) !== 'snomed') {
    return [];
  }
  const moduleProp = db.prepare("SELECT id FROM property WHERE code = 'moduleId' AND shape = 'link'").get();
  if (!moduleProp) {
    return [];
  }
  return db.prepare(`SELECT DISTINCT m.code AS module, m.display, m.id AS moduleConcept FROM identifier i
      JOIN property p ON p.id = i.property_id AND p.shape = 'identifier' AND p.value_system IS NOT NULL
      JOIN link l ON l.subject_id = i.subject_id AND l.property_id = ? AND l.active = 1 JOIN concept m ON m.id = l.target_id
    ORDER BY m.code`).all(moduleProp.id).map(r => ({ module: String(r.module), display: r.display || null, moduleConcept: r.moduleConcept, moduleProp: moduleProp.id }));
}

/**
 * The concept maps a v2 file defines (meta implicitMaps; and a SNOMED CT file's maps from alternate
 * identifiers), one at a time
 * @param {Database} db
 * @param {Object} header - headerOf
 * @param {Map<string, string>} meta
 */
function* implicitMapsOf(db, header, meta) {
  // SNOMED CT: <version>?fhir_cm=<module>, the module's concepts to the codes their alternate
  // identifiers are (equivalent), a group for each system; the tx server translates both ways
  for (const m of identifierModulesOf(db, meta)) {
    const q = db.prepare(`SELECT p.value_system AS system, c.code AS s, c.display AS sd, i.value AS t FROM identifier i
        JOIN property p ON p.id = i.property_id AND p.shape = 'identifier' AND p.value_system IS NOT NULL
        JOIN concept c ON c.id = i.subject_id
        JOIN link l ON l.subject_id = i.subject_id AND l.property_id = ? AND l.active = 1 AND l.target_id = ?
      ORDER BY p.value_system, c.code, i.value`);
    const bySystem = new Map();
    for (const r of q.iterate(m.moduleProp, m.moduleConcept)) {
      if (!bySystem.has(r.system)) {
        bySystem.set(r.system, []);
      }
      bySystem.get(r.system).push({ s: r.s, sd: r.sd, t: r.t, td: null, rel: 'equivalent' });
    }
    const name = m.display || m.module;
    yield mapContent(header, {
      url: `${header.version}?fhir_cm=${m.module}`, name: `SNOMED CT ${name} Concept Map`,
      description: `The concept map implied by the alternate identifiers (${[...bySystem.keys()].join(', ')}) of the module ${m.module} |${name}| in ${header.version}`
    }, [...bySystem.entries()].map(([system, rows]) => ({
      source: { uri: header.url, version: header.version }, target: { uri: system, version: null }, elements: elementsOf(rows)
    })));
  }
  const spec = jsonOr(meta.get('implicitMaps'), null);
  if (!spec || typeof spec !== 'object') {
    return;
  }
  const title = header.title || header.name || header.url;
  if (typeof spec.base === 'string' && Array.isArray(spec.maps)) {
    const q = db.prepare(`SELECT c.code AS s, c.display AS sd, m.version AS v, m.code AS t, m.display AS td, m.relationship AS eq
      FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND c.cs_id = ? ORDER BY m.version, c.code, m.code`);
    for (const entry of spec.maps) {
      if (!Array.isArray(entry) || typeof entry[0] !== 'string' || typeof entry[1] !== 'string') {
        continue;
      }
      const [system, key] = entry;
      // a group for each version the rows name (none first)
      const byVersion = new Map();
      for (const r of q.iterate(system, header.csId)) {
        const v = r.v || '';
        if (!byVersion.has(v)) {
          byVersion.set(v, []);
        }
        byVersion.get(v).push({ s: r.s, sd: r.sd, t: r.t, td: r.td, rel: mapRelationship(r.eq, true) });
      }
      if (!byVersion.size) {
        continue;
      }
      const groups = [...byVersion.entries()].map(([v, rows]) => ({
        source: { uri: header.url, version: header.version }, target: { uri: system, version: v || null }, elements: elementsOf(rows)
      }));
      yield mapContent(header, {
        url: `${spec.base}${typeof spec.used === 'string' ? spec.used : ''}${key}`,
        name: `${header.name || title} ${key} Concept Map`,
        description: `The mappings between ${title} ${header.version} and ${system}, as published by ${title}`
      }, groups);
    }
  }
  for (const w of withinOf(db, header.csId, spec)) {
    const q = db.prepare(`SELECT c.code AS s, c.display AS sd, m.code AS t, m.display AS td, m.relationship AS eq
      FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND m.property_id = ? AND c.cs_id = ? ORDER BY c.code, m.code`);
    const rows = [];
    for (const r of q.iterate(header.url, w.propertyId, header.csId)) {
      rows.push({ s: r.s, sd: r.sd, t: r.t, td: r.td, rel: mapRelationship(r.eq, true) });
    }
    if (!rows.length) {
      continue;
    }
    yield mapContent(header, {
      url: `${spec.base}${w.key}`, name: `${header.name || title} ${w.key} Concept Map`,
      description: `The ${w.property} mappings of ${title} ${header.version}, between its own concepts`
    }, [{ source: { uri: header.url, version: header.version }, target: { uri: header.url, version: header.version }, elements: elementsOf(rows) }]);
  }
  for (const p of throughPairsOf(db, header.csId, header.url, spec)) {
    const q = db.prepare(`SELECT DISTINCT a.code AS s, sc.display AS sd, b.code AS t, b.version AS v, tc.display AS td, m.relationship AS eq
      FROM mapping m JOIN concept sc ON sc.id = m.concept_id
        JOIN mapping a ON a.concept_id = m.concept_id AND a.system = ?
        JOIN concept tc ON tc.cs_id = ? AND tc.code = m.code
        JOIN mapping b ON b.concept_id = tc.id AND b.system = ?
      WHERE m.system = ? AND m.property_id = ? ORDER BY b.version, a.code, b.code`);
    const byVersion = new Map();
    for (const r of q.iterate(p.from[0], header.csId, p.to[0], header.url, p.propertyId)) {
      const v = r.v || '';
      if (!byVersion.has(v)) {
        byVersion.set(v, []);
      }
      byVersion.get(v).push({ s: r.s, sd: r.sd, t: r.t, td: r.td, rel: mapRelationship(r.eq, true) });
    }
    yield mapContent(header, {
      url: `${spec.base}${p.from[1]}-${spec.through.key}-${p.to[1]}`,
      name: `${header.name || title} ${p.from[1]} ${spec.through.key} ${p.to[1]} Concept Map`,
      description: `The mappings from ${p.from[0]} to ${p.to[0]} that follow from the ${spec.through.property} mappings of ${title} ${header.version}`
    }, [...byVersion.entries()].map(([v, rows]) => ({
      source: { uri: p.from[0], version: null }, target: { uri: p.to[0], version: v || null }, elements: elementsOf(rows)
    })));
  }
  if (Array.isArray(spec.associations)) {
    const relation = db.prepare(`SELECT p.id, c.display FROM property p JOIN concept c ON c.id = p.concept_id
      WHERE p.cs_id = ? AND p.shape = 'record' AND c.code = ?`);
    const q = db.prepare(`SELECT s.code AS s, s.display AS sd, t.code AS t, t.display AS td FROM record r
      JOIN concept s ON s.id = r.subject_id JOIN concept t ON t.id = r.target_id
      WHERE r.relation_id = ? AND r.active = 1 AND r.target_id IS NOT NULL ORDER BY s.code, r.seq`);
    for (const a of spec.associations) {
      if (!a || typeof a.relation !== 'string' || typeof a.relationship !== 'string') {
        continue;
      }
      const rel = relation.get(header.csId, a.relation);
      if (!rel) {
        continue;
      }
      const rows = [];
      for (const r of q.iterate(rel.id)) {
        rows.push({ ...r, rel: a.relationship });
      }
      if (!rows.length) {
        continue;
      }
      const what = rel.display || a.relation;
      yield mapContent(header, {
        url: `${header.url}?fhir_cm=${a.relation}`, name: `${header.name || title} ${what} Concept Map`,
        description: `The concept map implicitly defined by ${what}`
      }, [{ source: { uri: header.url, version: header.version }, target: { uri: header.url, version: header.version }, elements: elementsOf(rows) }]);
    }
  }
}

module.exports = { readV2Header, v2Source, FORMAT };
