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
const N = require('../tx/sqlite-v2/implicit-map-names');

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
 * @param {{countMaps?: boolean}} [options] - countMaps false: fileMaps is null (counting the maps a
 *   big file defines takes seconds: see readV2HeaderOffThread)
 */
function headerOf(db, file, { countMaps = true } = {}) {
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
    // the name the tx server's provider gives it (tx/sqlite-v2/provider.js name()): its maps are named by it
    mapsName: (resource && typeof resource.name === 'string' && resource.name) || cs.name || cs.uri,
    status: (resource && typeof resource.status === 'string') ? resource.status : 'active',
    releaseDate: cs.release_date || null,
    hierarchyMeaning,
    isA: !hierarchyMeaning || hierarchyMeaning === 'is-a',
    resource: cs.resource || null,
    conceptCount: Number(cs.concept_count),
    // how many concept maps the file defines (maps() gives them)
    fileMaps: countMaps ? fileMapCount(db, cs.cs_id, cs.uri, meta) : null,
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
  // (the same entries mapPlansOf makes maps of: mapsEntriesOf, associationsOf, withinOf, throughPairsOf)
  let n = identifierModulesOf(db, meta).length;
  const spec = jsonOr(meta.get('implicitMaps'), null);
  if (!spec || typeof spec !== 'object') {
    return n;
  }
  const mq = db.prepare('SELECT 1 FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND c.cs_id = ? LIMIT 1');
  n += mapsEntriesOf(spec).filter(([system]) => mq.get(system, csId)).length;
  const aq = db.prepare(`SELECT 1 FROM property p JOIN concept c ON c.id = p.concept_id
      WHERE p.cs_id = ? AND p.shape = 'record' AND c.code = ?
      AND EXISTS (SELECT 1 FROM record r WHERE r.relation_id = p.id AND r.active = 1 AND r.target_id IS NOT NULL)`);
  n += associationsOf(spec).filter(a => aq.get(csId, a.relation)).length;
  const q = db.prepare('SELECT 1 FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND m.property_id = ? AND c.cs_id = ? LIMIT 1');
  n += withinOf(db, csId, spec).filter(w => q.get(url, w.propertyId, csId)).length;
  return n + throughPairsOf(db, csId, url, spec).length;
}

/** implicitMaps.maps: its well formed [system, key] entries */
function mapsEntriesOf(spec) {
  if (typeof spec.base !== 'string' || !Array.isArray(spec.maps)) {
    return [];
  }
  return spec.maps.filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string');
}

/** implicitMaps.associations: its well formed entries */
function associationsOf(spec) {
  return Array.isArray(spec.associations) ? spec.associations.filter(a => a && typeof a.relation === 'string' && typeof a.relationship === 'string') : [];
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
 * readV2Header in a worker thread: counting the maps a file defines (fileMapCount) is a query over
 * its mapping rows, which takes seconds on a big file (OMOP's), and would hold up the server's
 * requests if it ran on the main thread
 * @param {string} file
 * @returns {Promise<Object|null>} the header (null: not a terminology file this reads)
 */
function readV2HeaderOffThread(file) {
  return offThread('readV2Header', file);
}

/**
 * One of this module's functions of a file (by its exported name), run in a worker thread: what
 * it returns, or null if the worker fails
 * @returns {Promise<*>}
 */
function offThread(fn, file) {
  const { Worker } = require('worker_threads');
  return new Promise((resolve) => {
    let done = false;
    const finish = (answer) => {
      if (!done) {
        done = true;
        resolve(answer);
      }
    };
    const worker = new Worker(
      'const { parentPort, workerData } = require(\'worker_threads\'); parentPort.postMessage(require(workerData.module)[workerData.fn](workerData.file));',
      { eval: true, workerData: { module: __filename, fn, file } });
    worker.once('message', finish);
    worker.once('error', () => finish(null));
    worker.once('exit', () => finish(null));
  });
}

/**
 * The titles of the concept maps a file defines: [{url, version, title}] (also of a map that turns
 * out to have no rows, which isn't loaded), or null if it isn't a v2 file. For the maps loaded
 * before they had titles (mappings.js fileMapTitles)
 * @param {string} file
 */
function readV2MapTitles(file) {
  let db;
  try {
    db = open(file);
    const header = headerOf(db, file, { countMaps: false });
    const out = [];
    for (const plan of mapPlansOf(db, header, metaOf(db))) {
      if (plan.title) {
        out.push({ url: plan.url, version: header.version, title: cut(plan.title, 1024) });
      }
    }
    return out;
  } catch (e) {
    return null;
  } finally {
    if (db) {
      db.close();
    }
  }
}

/** readV2MapTitles in a worker thread (finding OMOP's through maps is a query that takes seconds) */
function readV2MapTitlesOffThread(file) {
  return offThread('readV2MapTitles', file);
}

/**
 * A v2 file as a source for CodeSystemStore.loadVersion. Call close() when done. Its header doesn't
 * count the file's maps (fileMaps is null): maps() gives them.
 * @param {string} file
 * @param {string} [name] - the file's name, when it isn't file's own (a copy downloaded to load it):
 *   the header's source, which says which terminology file the version was loaded from
 */
function v2Source(file, name) {
  const db = open(file);
  try {
    const header = headerOf(db, file, { countMaps: false });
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
      // (read in a worker thread, from the file: fileMapsOffThread)
      maps: () => fileMapsOffThread(file),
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

/** a map's header, as cm-content.js extractMap gives it */
function mapHeader(header, { url, name, title = null, description }) {
  const resource = { resourceType: 'ConceptMap', url, version: header.version, name, ...(title ? { title } : {}), status: 'active', description };
  return { url, version: header.version, name: cut(name, 1024), title: cut(title, 1024), status: 'active', publisher: null, description,
    sourceScope: null, targetScope: null, resource: JSON.stringify(resource) };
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
 * identifiers), one at a time, as plans: {url, name, description, groups: [{source, target, rows}]},
 * rows() giving the group's rows sorted by source code ({s, sd, t, td, rel}). A map's groups (one
 * for each version or system its rows name) are found by a query of their own first, so they are
 * known before any element is read; a plan with one group may have no rows (then it is no map).
 * The plans are made one at a time: each one's queries run once the one before has been read.
 * @param {Database} db
 * @param {Object} header - headerOf
 * @param {Map<string, string>} meta
 */
function* mapPlansOf(db, header, meta) {
  const me = { uri: header.url, version: header.version };
  // SNOMED CT: <version>?fhir_cm=<module>, the module's concepts to the codes their alternate
  // identifiers are (equivalent), a group for each system; the tx server translates both ways
  for (const m of identifierModulesOf(db, meta)) {
    const from = `FROM identifier i
        JOIN property p ON p.id = i.property_id AND p.shape = 'identifier' AND p.value_system IS NOT NULL
        JOIN concept c ON c.id = i.subject_id
        JOIN link l ON l.subject_id = i.subject_id AND l.property_id = ? AND l.active = 1 AND l.target_id = ?`;
    const systems = db.prepare(`SELECT DISTINCT p.value_system AS system ${from} ORDER BY 1`).all(m.moduleProp, m.moduleConcept).map(r => r.system);
    const q = db.prepare(`SELECT c.code AS s, c.display AS sd, i.value AS t ${from} AND p.value_system = ? ORDER BY c.code, i.value`);
    const name = m.display || m.module;
    yield {
      url: N.identifierUrl(header.version, m.module), name: N.identifierName(name), title: N.identifierTitle(name, systems),
      description: N.identifierDescription(header.version, m.module, name, systems),
      groups: systems.map(system => ({ source: me, target: { uri: system, version: null },
        rows: () => rowsOf(q, [m.moduleProp, m.moduleConcept, system], r => ({ s: r.s, sd: r.sd, t: r.t, td: null, rel: 'equivalent' })) }))
    };
  }
  const spec = jsonOr(meta.get('implicitMaps'), null);
  if (!spec || typeof spec !== 'object') {
    return;
  }
  const csName = header.mapsName;
  const mapped = (r) => ({ s: r.s, sd: r.sd, t: r.t, td: r.td, rel: mapRelationship(r.eq, true) });
  {
    const from = 'FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND c.cs_id = ?';
    const versions = db.prepare(`SELECT DISTINCT COALESCE(m.version, '') AS v ${from} ORDER BY 1`);
    const q = db.prepare(`SELECT c.code AS s, c.display AS sd, m.code AS t, m.display AS td, m.relationship AS eq
      ${from} AND COALESCE(m.version, '') = ? ORDER BY c.code, m.code`);
    for (const [system, key] of mapsEntriesOf(spec)) {
      // a group for each version the rows name (none first)
      const vs = versions.all(system, header.csId).map(r => r.v);
      if (!vs.length) {
        continue;
      }
      yield {
        url: N.mapsUsedUrl(spec, key),
        name: N.mapsName(csName, key),
        title: N.mapsTitle(csName, header.url, system),
        description: N.mapsDescription(csName, header.version, system),
        groups: vs.map(v => ({ source: me, target: { uri: system, version: v || null }, rows: () => rowsOf(q, [system, header.csId, v], mapped) }))
      };
    }
  }
  for (const w of withinOf(db, header.csId, spec)) {
    const q = db.prepare(`SELECT c.code AS s, c.display AS sd, m.code AS t, m.display AS td, m.relationship AS eq
      FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE m.system = ? AND m.property_id = ? AND c.cs_id = ? ORDER BY c.code, m.code`);
    yield {
      url: N.withinUrl(spec, w.key), name: N.withinName(csName, w.key), title: N.withinTitle(csName, header.url, w.key),
      description: N.withinDescription(csName, header.version, w.property),
      groups: [{ source: me, target: me, rows: () => rowsOf(q, [header.url, w.propertyId, header.csId], mapped) }]
    };
  }
  for (const p of throughPairsOf(db, header.csId, header.url, spec)) {
    const from = `FROM mapping m JOIN concept sc ON sc.id = m.concept_id
        JOIN mapping a ON a.concept_id = m.concept_id AND a.system = ?
        JOIN concept tc ON tc.cs_id = ? AND tc.code = m.code
        JOIN mapping b ON b.concept_id = tc.id AND b.system = ?
      WHERE m.system = ? AND m.property_id = ?`;
    const params = [p.from[0], header.csId, p.to[0], header.url, p.propertyId];
    const vs = db.prepare(`SELECT DISTINCT COALESCE(b.version, '') AS v ${from} ORDER BY 1`).all(...params).map(r => r.v);
    const q = db.prepare(`SELECT DISTINCT a.code AS s, sc.display AS sd, b.code AS t, tc.display AS td, m.relationship AS eq
      ${from} AND COALESCE(b.version, '') = ? ORDER BY a.code, b.code`);
    yield {
      url: N.throughUrl(spec, p.from[1], p.to[1]),
      name: N.throughName(csName, spec, p.from[1], p.to[1]),
      title: N.throughTitle(csName, header.url, spec, p.from[0], p.to[0]),
      description: N.throughDescription(csName, header.version, spec, p.from[0], p.to[0]),
      groups: vs.map(v => ({ source: { uri: p.from[0], version: null }, target: { uri: p.to[0], version: v || null }, rows: () => rowsOf(q, [...params, v], mapped) }))
    };
  }
  {
    const relation = db.prepare(`SELECT p.id, c.display FROM property p JOIN concept c ON c.id = p.concept_id
      WHERE p.cs_id = ? AND p.shape = 'record' AND c.code = ?`);
    const q = db.prepare(`SELECT s.code AS s, s.display AS sd, t.code AS t, t.display AS td FROM record r
      JOIN concept s ON s.id = r.subject_id JOIN concept t ON t.id = r.target_id
      WHERE r.relation_id = ? AND r.active = 1 AND r.target_id IS NOT NULL ORDER BY s.code, r.seq`);
    for (const a of associationsOf(spec)) {
      const rel = relation.get(header.csId, a.relation);
      if (!rel) {
        continue;
      }
      const what = rel.display || a.relation;
      yield {
        url: N.associationUrl(header.url, a.relation), name: N.associationName(csName, what), title: N.associationTitle(csName, header.url, what),
        description: N.associationDescription(what),
        groups: [{ source: me, target: me, rows: () => rowsOf(q, [rel.id], r => ({ ...r, rel: a.relationship })) }]
      };
    }
  }
}

/** a query's rows, each as shape gives it */
function* rowsOf(statement, params, shape) {
  for (const r of statement.iterate(...params)) {
    yield shape(r);
  }
}

// how many elements go from the worker to the loader at a time
const ELEMENT_BATCH = 5000;

/**
 * The items of one of a file's maps, one at a time, as the worker sends them (fileMapsOffThread):
 *   {kind: 'map', header, groups: [{source, target}]}, then the map's elements group by group,
 *   {kind: 'batch', group, elements} (sorted by code; an element is never split between two), then
 *   {kind: 'mapEnd'}; a map with no rows isn't given. What next() is given back for an item is what
 *   to do: 'skip' leaves the rest of that map unread (and gives nothing for it, not even mapEnd).
 * @param {Object} plan - mapPlansOf's, with the file's header
 */
function* planItems(plan) {
  if (!plan.groups.length) {
    return;
  }
  const first = plan.groups[0].rows();
  const head = first.next();
  if (head.done) {
    return; // (one group, no rows: no map. Groups found by a query of their own always have rows)
  }
  if ((yield { kind: 'map', header: mapHeader(plan.header, plan), groups: plan.groups.map(g => ({ source: g.source, target: g.target })) }) === 'skip') {
    first.return();
    return;
  }
  for (let gi = 0; gi < plan.groups.length; gi++) {
    const rows = gi === 0 ? first : plan.groups[gi].rows();
    let row = gi === 0 ? head : rows.next();
    let batch = [];
    let e = null;
    while (!row.done) {
      const r = row.value;
      if (!e || e.code !== String(r.s)) {
        if (batch.length >= ELEMENT_BATCH) {
          if ((yield { kind: 'batch', group: gi, elements: batch }) === 'skip') {
            rows.return();
            return;
          }
          batch = [];
        }
        e = { code: String(r.s), display: cut(r.sd, 2048), valueSet: null, noMap: false, comment: null, targets: [] };
        batch.push(e);
      }
      e.targets.push({ code: String(r.t), display: cut(r.td, 2048), valueSet: null, relationship: r.rel, comment: null, attrs: [] });
      row = rows.next();
    }
    if (batch.length && (yield { kind: 'batch', group: gi, elements: batch }) === 'skip') {
      return;
    }
  }
  yield { kind: 'mapEnd' };
}

/**
 * The worker's side of fileMapsOffThread: open the file, and answer each request ('next', 'skip')
 * with the next item of fileMapItems ({kind: 'done'} after the last; {kind: 'error', message})
 */
function serveFileMaps(port, file) {
  let db = null;
  let items = null;
  port.on('message', (op) => {
    try {
      if (!items) {
        db = open(file);
        const header = headerOf(db, file, { countMaps: false });
        const plans = mapPlansOf(db, header, metaOf(db));
        items = (function* () {
          for (const plan of plans) {
            yield* planItems({ ...plan, header });
          }
        })();
      }
      const r = items.next(op);
      port.postMessage(r.done ? { kind: 'done' } : r.value);
      if (r.done) {
        db.close();
      }
    } catch (e) {
      port.postMessage({ kind: 'error', message: e.message });
    }
  });
}

/**
 * The concept maps a file defines (mapPlansOf), read in a worker thread: their queries take seconds on
 * a big file (OMOP's maps have millions of rows), and would hold up the server's requests on its
 * main thread. Each map is given as cm-store.js loadMap takes it, with each group's elements an
 * async iterable of batches (read from the worker as they are used: a whole map is never held).
 * Use each map's groups in order, before asking for the next map; what isn't used of a map is
 * skipped (the worker doesn't read it). counts is null: loadMap counts what it loads.
 * @param {string} file
 */
async function* fileMapsOffThread(file) {
  const { Worker } = require('worker_threads');
  const worker = new Worker(
    'const { parentPort, workerData } = require(\'worker_threads\'); require(workerData.module).serveFileMaps(parentPort, workerData.file);',
    { eval: true, workerData: { module: __filename, file } });
  let pending = null;
  let failure = null;
  const settle = (fn) => {
    const p = pending;
    pending = null;
    if (p) {
      fn(p);
    }
  };
  worker.on('message', (m) => settle(p => (m.kind === 'error' ? p.reject(new Error(m.message)) : p.resolve(m))));
  worker.on('error', (e) => {
    failure = e;
    settle(p => p.reject(e));
  });
  worker.on('exit', () => {
    failure = failure || new Error('the worker reading the concept maps stopped');
    settle(p => p.reject(failure));
  });
  const request = (op) => new Promise((resolve, reject) => {
    if (failure) {
      reject(failure);
      return;
    }
    pending = { resolve, reject };
    worker.postMessage(op);
  });
  try {
    let item = await request('next');
    while (item.kind === 'map') {
      // the item read past the end of a group (the next group's first batch, or mapEnd)
      let ahead = null;
      let ended = false;
      const groups = item.groups.map((g, gi) => ({
        seq: gi, source: g.source, target: g.target, unmapped: null,
        elements: {
          async* [Symbol.asyncIterator]() {
            for (;;) {
              const r = ahead || await request('next');
              ahead = null;
              if (r.kind === 'batch' && r.group === gi) {
                yield r.elements;
                continue;
              }
              if (r.kind === 'mapEnd') {
                ended = true;
              } else {
                ahead = r;
              }
              return;
            }
          }
        }
      }));
      yield { header: item.header, attributes: [], groups, counts: null };
      item = await request(ended ? 'next' : 'skip');
    }
  } finally {
    await worker.terminate();
  }
}

module.exports = { readV2Header, readV2HeaderOffThread, readV2MapTitles, readV2MapTitlesOffThread, v2Source, serveFileMaps, FORMAT };
