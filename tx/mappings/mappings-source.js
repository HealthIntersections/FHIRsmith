//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The mappings module's code systems, published by the tx server: the CodeSystem resources the
 * mappings module loaded (kept in its database, cs_version_source), published by the tx endpoint
 * that is the module's txServer (modules.mappings.txServer, a path on this server: /tx/r5), and by
 * that one only (tx/library.js mappingsSetFor). The mappings module relies on that tx endpoint
 * to search the code systems it holds ($expand), so the tx endpoint must have every version it
 * has: the versions loaded from sqlite-v2 files are in the tx library already (the mappings
 * module checks that when it starts), and these are the rest.
 *
 *  - what: every ready version, of the code systems whose visibility is public (anything on the
 *    tx server is as public as the tx server)
 *  - when: loaded with the library, and brought up to date by the tx server's minute timer
 *    (getCodeSystemChanges): a version loaded, deleted, or whose code system stops (or starts)
 *    being public
 *  - ids: mappings-<the version's id in the module>
 *  - precedence: one of these wins over a code system with the same url and version from
 *    anywhere else (versionPrecedence), but is what a reference with no version gets only where
 *    nothing else provides its url: the module can hold old versions (the code systems of
 *    hl7.fhir.r4.core, or an old hl7.terminology, loaded from a package) that must not replace
 *    the endpoint's own (tx/provider.js addCodeSystem). (A rest endpoint's take precedence for
 *    their urls as well)
 *  - FHIR version: each is read as the FHIR version it was uploaded as, and converted to R5
 *
 * Every tx process reads the database itself (it's MySQL: mappings/db.js); until the mappings
 * module has made it, the source is empty, and tries again later.
 *
 * @module tx/mappings/mappings-source
 */

const zlib = require('zlib');
const { AbstractCodeSystemProvider } = require('../cs/cs-provider-api');
const { CodeSystem } = require('../library/codesystem');
const { applyIdPrefix } = require('../library/resource-ids');
const { assertNoActiveContent } = require('../../library/fhir/narrative-check');

// how long to wait before trying again to open a database that isn't ready
const RETRY_MS = 30000;
const SPACE_ID = 'mappings';

class MappingsSource {
  /**
   * @param {Object} options
   * @param {Object} options.database - modules.mappings.database
   * @param {Object} [options.log]
   * @param {Object} [options.db] - an open MappingsDatabase to use (tests)
   */
  constructor(options) {
    this.cfg = options.database;
    this.log = options.log || null;
    this.db = options.db || null;
    this.ownsDb = !options.db;
    this.opening = null;
    this.failedAt = 0;
  }

  get name() {
    return 'mappings module';
  }

  async open() {
    if (this.db) {
      return this.db;
    }
    if (this.failedAt && Date.now() - this.failedAt < RETRY_MS) {
      return null;
    }
    if (!this.opening) {
      this.opening = (async () => {
        const { MappingsDatabase } = require('../../mappings/db');
        const db = new MappingsDatabase({ connections: 2, ...this.cfg });
        try {
          await db.open();
          this.db = db;
          this.failedAt = 0;
        } catch (e) {
          this.failedAt = Date.now();
          this.warn(`can't read the mappings database yet: ${e.message}`);
          await db.close().catch(() => {});
        } finally {
          this.opening = null;
        }
        return this.db;
      })();
    }
    return this.opening;
  }

  warn(msg) {
    if (this.log) {
      this.log.warn(`Terminology source ${this.name}: ${msg}`);
    }
  }

  /**
   * The versions published now, and the resources of the ones not in known
   * @param {Set<number>} known - version ids already read
   * @returns {Promise<{ids: Set<number>, read: Map<number, {fhirVersion: string, json: Object}>}|null>} null: can't say now
   */
  async current(known) {
    const db = await this.open();
    if (!db) {
      return null;
    }
    try {
      return await db.read(async (q) => {
        const rows = await q.all(`SELECT v.version_id FROM cs_version v JOIN cs_line l ON l.line_id = v.line_id
          JOIN cs_version_source s ON s.version_id = v.version_id WHERE v.state = 'ready' AND l.visibility = 'public'`);
        const ids = new Set(rows.map(r => Number(r.version_id)));
        const read = new Map();
        const wanted = [...ids].filter(id => !known.has(id));
        for (const id of wanted) {
          // one at a time: they can be big
          const r = await q.get('SELECT fhir_version, content FROM cs_version_source WHERE version_id = ?', [id]);
          if (!r) {
            continue;
          }
          try {
            read.set(id, { fhirVersion: r.fhir_version, json: JSON.parse(zlib.gunzipSync(r.content).toString('utf8')) });
          } catch (e) {
            this.warn(`version ${id} can't be read: ${e.message}`);
          }
        }
        return { ids, read };
      });
    } catch (e) {
      // (the mappings module hasn't made the tables yet, or the database went away)
      this.warn(`reading the code systems failed: ${e.message}`);
      return null;
    }
  }

  /** A code system as the tx server holds it (R5), or null if it can't be */
  make(id, entry) {
    try {
      // narrative is shown as-is in a page, so it must not carry script (see narrative-check.js)
      assertNoActiveContent(entry.json);
      // its id here is the version's (one uploaded may have none, or the same as another version)
      entry.json.id = String(id);
      const cs = new CodeSystem(entry.json, entry.fhirVersion);
      cs.sourcePackage = this.name;
      cs.versionPrecedence = true;
      return cs;
    } catch (e) {
      this.warn(`version ${id} (${entry.json && entry.json.url}) is left out: ${e.message}`);
      return null;
    }
  }

  async close() {
    if (this.db && this.ownsDb) {
      await this.db.close();
    }
    this.db = null;
  }
}

class MappingsCodeSystemProvider extends AbstractCodeSystemProvider {
  constructor(source) {
    super();
    this.source = source;
    // what each endpoint (fhirVersion|context) was last given: Map(version id -> cs)
    this.given = new Map();
  }

  prefixIds() {
    // ids are prefixed as each code system is made
  }

  key(fhirVersion, context) {
    return `${String(fhirVersion).split('.')[0]}|${context || ''}`;
  }

  /** The code systems now: Map(version id -> cs), reusing what this endpoint was given */
  async now(before) {
    const cur = await this.source.current(new Set(before.keys()));
    if (!cur) {
      return null;
    }
    const now = new Map();
    for (const id of cur.ids) {
      if (before.has(id)) {
        now.set(id, before.get(id));
      } else if (cur.read.has(id)) {
        const cs = this.source.make(id, cur.read.get(id));
        if (cs) {
          applyIdPrefix(cs, this.spaceId);
          now.set(id, cs);
        }
      }
    }
    return now;
  }

  async listCodeSystems(fhirVersion, context) {
    const now = (await this.now(new Map())) || new Map();
    this.given.set(this.key(fhirVersion, context), now);
    return [...now.values()];
  }

  async getCodeSystemChanges(fhirVersion, context) {
    const key = this.key(fhirVersion, context);
    const before = this.given.get(key) || new Map();
    const now = await this.now(before);
    if (!now) {
      return null;
    }
    let added = [...now.entries()].filter(([id]) => !before.has(id)).map(([, cs]) => cs);
    let deleted = [...before.entries()].filter(([id]) => !now.has(id)).map(([, cs]) => cs);
    // a version deleted and loaded again (a new id, the same url and version): it replaces the
    // one there (the tx server deletes after it adds, so a delete would take the new one out too)
    const gone = new Set(deleted.map(cs => cs.vurl));
    const changed = added.filter(cs => gone.has(cs.vurl));
    const again = new Set(changed.map(cs => cs.vurl));
    added = added.filter(cs => !again.has(cs.vurl));
    deleted = deleted.filter(cs => !again.has(cs.vurl));
    this.given.set(key, now);
    return added.length || changed.length || deleted.length ? { added, changed, deleted } : null;
  }

  async close() {
    await this.source.close();
  }
}

/**
 * The provider for the mappings module's code systems (tx/library.js mappingsSetFor)
 * @param {Object} mappingsConfig - modules.mappings
 * @param {{log?: Object, db?: Object}} [options]
 */
function mappingsProviders(mappingsConfig, options = {}) {
  const source = new MappingsSource({ database: mappingsConfig.database, log: options.log, db: options.db });
  return { source, codeSystems: new MappingsCodeSystemProvider(source) };
}

module.exports = { MappingsSource, MappingsCodeSystemProvider, mappingsProviders, SPACE_ID };
