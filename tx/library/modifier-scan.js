// tx/library/modifier-scan.js
//
// The server's own terminology resources (the code systems, value sets and concept maps of the
// packages and local sources it loads) checked for modifier extensions it doesn't understand, in
// the background at startup, so that no request has to. Each resource a request uses is checked
// (Extensions.checkNoModifiersAnywhere) and remembered once it has passed, so the cost was the
// first request to use a big one after a restart: ICD-10-CM's 98,000 concepts held tx.fhir.org's
// event loop for 1.7 s (2026-12).
//
// The scan walks each resource with pauses (checkNoModifiersAnywhereAsync), biggest first, so the
// big ones are done before they are likely to be asked for. A resource with a modifier extension
// that isn't understood is left alone: the request that uses it is refused, as before.
//
// What the scan found is kept in the terminology cache folder (SCAN_FILE), by package: a package
// whose terminology files haven't changed since (its id#version, and each file's size and time)
// isn't walked again: its resources are taken as checked, but for those that failed. The master
// writes the record; workers (whose package caches are read only) read it, and walk only what it
// doesn't cover. A change to what the walk looks for (RULES) starts the record again.

const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { Extensions } = require('./extensions');
const { CONCEPTMAP_KNOWN_MODIFIERS } = require('./conceptmap');

const SCAN_FILE = 'modifier-extension-scan.json';

// what the walk looks for: the known modifier extensions, and a number to change when the walk's
// rules change (extensions.js ModifierWalk)
const RULES = '1|' + JSON.stringify(CONCEPTMAP_KNOWN_MODIFIERS);

// how each kind of resource is checked when it's used
const KINDS = {
  CodeSystem: { msgId: 'CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN', kind: 'code system', known: [] },
  ValueSet: { msgId: 'VALUESET_MODIFIER_EXTENSION_UNKNOWN', kind: 'value set', known: [] },
  ConceptMap: { msgId: 'CONCEPTMAP_MODIFIER_EXTENSION_UNKNOWN', kind: 'concept map', known: CONCEPTMAP_KNOWN_MODIFIERS }
};

// how long the scan works between turns of the event loop, between resources
const TURN_MS = 10;

const json = (r) => (r && r.jsonObj) || r;

/** a resource's key in the record */
function keyOf(r) {
  const j = json(r);
  return `${j.resourceType}|${j.url || ''}|${j.version || ''}`;
}

/** roughly how big a resource is, to walk the big ones first */
function sizeOf(r) {
  const j = json(r);
  const len = (a) => (Array.isArray(a) ? a.length : 0);
  switch (j.resourceType) {
    case 'CodeSystem': return len(j.concept);
    case 'ValueSet': return (j.compose && Array.isArray(j.compose.include) ? j.compose.include.reduce((n, inc) => n + len(inc.concept), 0) : 0)
      + (j.expansion ? len(j.expansion.contains) : 0);
    case 'ConceptMap': return Array.isArray(j.group) ? j.group.reduce((n, g) => n + len(g.element), 0) : 0;
    default: return 0;
  }
}

/** the distinct resources of a provider's map (a resource can be there under several keys) */
function valuesOf(map) {
  return map && typeof map.values === 'function' ? [...new Set(map.values())] : [];
}

class ModifierScan {
  /**
   * @param {Object} [options] - log: the tx module's log
   */
  constructor({ log = null } = {}) {
    this.log = log;
    this.packages = [];
    this.stopped = false;
    this.running = null;
  }

  /**
   * A package (or local source) loaded: its loader, and its resources when the scan runs
   * @param {Object} loader - its PackageContentLoader (or FolderContentLoader)
   * @param {Object} parts - codeSystems (an array), valueSets and conceptMaps (their providers:
   *   valueSetMap, conceptMapMap)
   */
  addPackage(loader, { codeSystems = [], valueSets = null, conceptMaps = null } = {}) {
    if (!loader || typeof loader.pid !== 'function') {
      return;
    }
    this.packages.push({
      loader,
      pid: loader.pid(),
      resources: () => [...codeSystems, ...valuesOf(valueSets && valueSets.valueSetMap), ...valuesOf(conceptMaps && conceptMaps.conceptMapMap)]
        .filter(r => { const j = json(r); return j && KINDS[j.resourceType]; })
    });
  }

  /**
   * What the package's terminology files are (names, sizes, times), as a hash: the same as at
   * the last scan means the same resources
   */
  static async fingerprint(loader) {
    const folder = loader.packageSubfolder || path.join(loader.packageFolder || '', 'package');
    const files = ((loader.index && loader.index.files) || []).filter(f => KINDS[f.resourceType] && f.filename)
      .map(f => f.filename).sort();
    const hash = crypto.createHash('sha256').update(loader.pid() + '\n');
    for (const name of ['package.json', ...files]) {
      try {
        const st = await fs.stat(path.join(folder, name));
        hash.update(`${name}:${st.size}:${Math.floor(st.mtimeMs)}\n`);
      } catch {
        hash.update(`${name}:-\n`);
      }
    }
    return hash.digest('hex');
  }

  async readRecord(file) {
    try {
      const record = JSON.parse(await fs.readFile(file, 'utf8'));
      return record && record.rules === RULES && record.packages && typeof record.packages === 'object' ? record.packages : {};
    } catch {
      return {};
    }
  }

  async writeRecord(file, packages) {
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify({ rules: RULES, packages }, null, 1));
    await fs.rename(tmp, file);
  }

  /**
   * The scan, in the background: started once, after the library and the endpoints have loaded
   * @param {Object} options - folder: where the record is kept (null: none); write: whether this
   *   process writes it (the master)
   * @returns {Promise<Object>} what it did (for the log, and tests)
   */
  start({ folder = null, write = false } = {}) {
    if (this.running === null) {
      this.running = this.#run(folder ? path.join(folder, SCAN_FILE) : null, write).catch(e => {
        if (this.log) {
          this.log.warn(`Modifier extension scan failed: ${e.message}`);
        }
        return null;
      });
    }
    return this.running;
  }

  stop() {
    this.stopped = true;
  }

  async #run(file, write) {
    const started = Date.now();
    const old = file ? await this.readRecord(file) : {};
    const record = {};
    const walk = [];
    const stats = { packages: 0, unchanged: 0, marked: 0, walked: 0, failed: 0 };
    for (const p of this.packages) {
      if (this.stopped) {
        return stats;
      }
      stats.packages++;
      const fingerprint = await ModifierScan.fingerprint(p.loader);
      const resources = p.resources();
      const before = old[p.pid];
      if (before && before.fingerprint === fingerprint && Array.isArray(before.failed)) {
        // as it was: taken as checked, but for what failed
        const failed = new Set(before.failed);
        for (const r of resources) {
          if (!failed.has(keyOf(r))) {
            Extensions.markCheckedAnywhere(r);
            stats.marked++;
          }
        }
        record[p.pid] = before;
        stats.unchanged++;
      } else {
        const entry = record[p.pid] || (record[p.pid] = { fingerprint, failed: [] });
        for (const r of resources) {
          walk.push({ r, entry, size: sizeOf(r) });
        }
      }
    }
    // the big ones first: they are what a request would be held up by
    walk.sort((a, b) => b.size - a.size);
    let lastTurn = performance.now();
    for (const { r, entry } of walk) {
      if (this.stopped) {
        return stats;
      }
      const j = json(r);
      const k = KINDS[j.resourceType];
      try {
        await Extensions.checkNoModifiersAnywhereAsync(r, k.msgId, k.kind, j.url, k.known);
      } catch (e) {
        if (e && e.msgId === k.msgId) {
          entry.failed.push(keyOf(r));
          stats.failed++;
        } else {
          throw e;
        }
      }
      stats.walked++;
      if (performance.now() - lastTurn >= TURN_MS) {
        await new Promise(resolve => setImmediate(resolve));
        lastTurn = performance.now();
      }
    }
    if (file && write) {
      await this.writeRecord(file, record);
    }
    stats.ms = Date.now() - started;
    if (this.log) {
      this.log.info(`Modifier extensions checked in the background: ${stats.walked} resources walked, ${stats.marked} taken from the record ` +
        `(${stats.unchanged} of ${stats.packages} packages unchanged), ${stats.failed} with one that isn't understood, in ${stats.ms} ms`);
    }
    return stats;
  }
}

module.exports = { ModifierScan, SCAN_FILE, RULES };
