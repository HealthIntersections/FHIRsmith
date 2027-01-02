//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The thread that writes the view of the tx server's content (view.js): it owns the SQLite
 * database's writer, and does what the server's own thread asks, one thing at a time:
 *
 *   inventory     what the database has, and what each was built from (sync_key)
 *   file          a sqlite-v2 terminology file: read here (not on the server's thread), with the
 *                 concept maps it defines
 *   codesystem    a code system's rows (cs-content.js extractVersion's shape); a big one's
 *                 concepts and edges come first, in parts (part), and it says so (parts)
 *   conceptmap    a concept map's rows (cm-content.js extractMap's shape); a big one's elements
 *                 come first, in parts (mappart: for a group), and it says so (parts)
 *   dropVersion, dropMap
 *   finish        the maps' scopes brought up to date with the code systems now held
 *   valueSetInventory, valueSets (some value sets' rows: vs-content.js extractValueSet's, each
 *                 with its key, written together), valueSetsFinish (those that went are taken
 *                 out, and the closure of the imports is worked out again)
 *
 * A message is { id, op, ... }; the answer { id, result } or { id, error }. { progress } says what
 * a long one is doing.
 *
 * sync_key is written last, once everything from the source is in: whatever has none when the
 * thread starts was never finished, and is taken out.
 *
 * The thread says it is open as soon as it has the database: the server's start-up waits for
 * that, and no longer. Making the tables (or dropping another version's) and taking out what was
 * never finished (a SNOMED CT edition: minutes) come after, before the first thing it is asked;
 * if they fail, everything it is asked fails, with why.
 *
 * @module tx/view/view-worker
 */

const { parentPort, workerData } = require('worker_threads');
const { MappingsSqliteDatabase } = require('./db-sqlite');
const { migrate } = require('./schema-sqlite');
const { CodeSystemStore } = require('./cs-store');
const { ConceptMapStore } = require('./cm-store');
const { ValueSetStore } = require('./vs-store');
const { contentSource } = require('./cs-content');
const { v2Source } = require('./cs-v2');

let db;
let store;
let maps;
let valueSets;
// the concepts and edges of the code system that is being sent in parts
let parts = { concepts: [], edges: [] };
// the elements, by group, of the concept map that is being sent in parts
let mapParts = [];

const progress = async (text) => parentPort.postMessage({ progress: text });

async function dropVersion(versionId) {
  for (const m of await maps.mapsDefinedBy(versionId)) {
    await maps.discardMap(m.map_id);
  }
  await store.discardVersion(versionId);
}

const setKey = (table, column, id, key) => db.write(q => q.run(`UPDATE ${table} SET sync_key = ? WHERE ${column} = ?`, [key, id]));

const OPS = {
  async inventory() {
    return db.read(async q => ({
      versions: await q.all(`SELECT v.version_id, v.sync_key, v.version, l.uri, l.edition FROM cs_version v
        JOIN cs_line l ON l.line_id = v.line_id`),
      maps: await q.all('SELECT map_id, sync_key, url, version FROM concept_map WHERE defined_by IS NULL')
    }));
  },

  async file(m) {
    const source = v2Source(m.file);
    try {
      const r = await store.loadVersion(source, { progress });
      const line = await store.line(r.lineId);
      const h = source.header;
      const definedBy = { versionId: r.versionId, lineId: r.lineId, edition: line.edition, url: h.url, version: h.version };
      const failed = [];
      let loaded = 0;
      for await (const content of source.maps()) {
        try {
          await maps.loadMap(content, { definedBy, progress: (text) => progress(`${content.header.url}: ${text}`) });
          loaded++;
        } catch (e) {
          failed.push(`${content.header.url}: ${e.message}`);
        }
      }
      await setKey('cs_version', 'version_id', r.versionId, m.key);
      return { concepts: r.concepts, maps: loaded, failed };
    } finally {
      source.close();
    }
  },

  async part(m) {
    for (const c of m.concepts) {
      parts.concepts.push(c);
    }
    for (const e of m.edges) {
      parts.edges.push(e);
    }
  },

  async codesystem(m) {
    const sent = parts;
    parts = { concepts: [], edges: [] };
    const content = m.parts ? { ...m.content, concepts: sent.concepts, edges: sent.edges } : m.content;
    const r = await store.loadVersion(contentSource(content), { progress });
    await setKey('cs_version', 'version_id', r.versionId, m.key);
    return { concepts: r.concepts };
  },

  async mappart(m) {
    const list = mapParts[m.group] || (mapParts[m.group] = []);
    for (const e of m.elements) {
      list.push(e);
    }
  },

  async conceptmap(m) {
    const sent = mapParts;
    mapParts = [];
    if (m.parts) {
      m.content.groups.forEach((g, i) => {
        g.elements = sent[i] || [];
      });
    }
    const r = await maps.loadMap(m.content, { progress });
    await setKey('concept_map', 'map_id', r.mapId, m.key);
    return { elements: r.elements };
  },

  async dropVersion(m) {
    await dropVersion(m.versionId);
  },

  async dropMap(m) {
    await maps.discardMap(m.mapId);
  },

  async finish() {
    return { scopes: await maps.refreshAllScopes() };
  },

  async valueSetInventory() {
    return valueSets.inventory();
  },

  async valueSets(m) {
    await valueSets.save(m.rows);
  },

  async valueSetsFinish(m) {
    await valueSets.drop(m.drop || []);
    return valueSets.buildClosure();
  },

  async close() {
    if (db) {
      await db.close();
    }
  }
};

async function open() {
  db = new MappingsSqliteDatabase(workerData.file);
  await db.open();
}

async function prepare() {
  await migrate(db);
  store = new CodeSystemStore(db, { maxClosurePerConcept: workerData.maxClosurePerConcept });
  maps = new ConceptMapStore(db);
  valueSets = new ValueSetStore(db);
  // what was being built when the server last stopped
  const unfinished = await db.read(async q => ({
    versions: await q.all('SELECT version_id FROM cs_version WHERE sync_key IS NULL'),
    maps: await q.all('SELECT map_id FROM concept_map WHERE sync_key IS NULL AND defined_by IS NULL')
  }));
  for (const m of unfinished.maps) {
    await maps.discardMap(m.map_id);
  }
  for (const v of unfinished.versions) {
    await dropVersion(v.version_id);
  }
  // (a SNOMED CT edition whose file was imported before it was known by name)
  await store.nameEditions();
}

// the tables made and the unfinished taken out: what every operation waits for (null: not open)
let prepared = null;
let queue = open().then(() => {
  parentPort.postMessage({ open: true });
  prepared = prepare();
  prepared.catch(() => {}); // (said by each operation)
}, (e) => parentPort.postMessage({ open: false, error: e.message }));

parentPort.on('message', (m) => {
  queue = queue.then(async () => {
    try {
      const op = OPS[m.op];
      if (!op) {
        throw new Error(`Unknown operation ${m.op}`);
      }
      if (m.op !== 'close') {
        if (!prepared) {
          throw new Error('The view\'s database is not open');
        }
        await prepared;
      }
      parentPort.postMessage({ id: m.id, result: (await op(m)) || null });
    } catch (e) {
      parentPort.postMessage({ id: m.id, error: e.message });
    }
  });
});
