const fs = require('fs').promises;
const { SqliteDatabase, SqliteWorkerPool } = require('../../library/sql/node-sqlite');
const { VersionUtilities } = require('../../library/fhir/version-utilities');
const { ConceptMap } = require('../library/conceptmap');

// Key of the row written once the cache has been fully populated (see isComplete)
const CACHE_COMPLETE_KEY = 'cache-complete';
// Key of the row that holds the version of what the cache holds (see package-cache-version.js)
const CACHE_VERSION_KEY = 'cache-version';

// Columns that can be returned directly without parsing JSON
const INDEXED_COLUMNS = ['id', 'url', 'version', 'date', 'description', 'name', 'publisher', 'status', 'title'];

/**
 * Shared database layer for ConceptMap providers
 * Handles SQLite operations for indexing and searching ConceptMaps
 */
class ConceptMapDatabase {
  cmCount;

  /**
   * @param {string} dbPath - Path to the SQLite database file
   */
  constructor(dbPath) {
    this.dbPath = dbPath;
    this._readPoolPromise = null;
  }

  /**
   * Get the lazy read-only worker pool (opened on first read, unref'd when idle)
   * @returns {Promise<SqliteWorkerPool>}
   * @private
   */
  _getReadPool() {
    if (this._readPoolPromise === null) {
      this._readPoolPromise = SqliteWorkerPool.open(this.dbPath, { size: 1, readOnly: true });
      this._readPoolPromise.catch(() => { this._readPoolPromise = null; });
    }
    return this._readPoolPromise;
  }

  /**
   * Close any open database pool
   * @returns {Promise<void>}
   */
  async close() {
    if (this._readPoolPromise !== null) {
      const opening = this._readPoolPromise;
      this._readPoolPromise = null;
      try {
        const db = await opening;
        await db.close();
      } catch {
        // it never opened
      }
    }
  }

  /**
   * Check if the SQLite database already exists
   * @returns {Promise<boolean>}
   */
  async exists() {
    try {
      await fs.access(this.dbPath);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Create the SQLite database with required schema
   * @returns {Promise<void>}
   */
  async create() {
    await this.close();

    let db;
    try {
      db = await SqliteWorkerPool.open(this.dbPath, { size: 1, readOnly: false });
    } catch (err) {
      throw new Error(`Failed to create database: ${err.message}`);
    }

    try {
      await db.transaction(async (t) => {
        // Main concept maps table
        await t.exec(`
          CREATE TABLE conceptmaps (
            id TEXT PRIMARY KEY,
            url TEXT,
            version TEXT,
            date TEXT,
            description TEXT,
            effectivePeriod_start TEXT,
            effectivePeriod_end TEXT,
            expansion_identifier TEXT,
            name TEXT,
            publisher TEXT,
            status TEXT,
            title TEXT,
            content TEXT NOT NULL,
            last_seen INTEGER DEFAULT (strftime('%s', 'now'))
          )
        `);

        // Identifiers table (0..* Identifier)
        await t.exec(`
          CREATE TABLE conceptmap_identifiers (
            conceptmap_id TEXT,
            system TEXT,
            value TEXT,
            use_code TEXT,
            type_system TEXT,
            type_code TEXT,
            FOREIGN KEY (conceptmap_id) REFERENCES conceptmaps(url)
          )
        `);

        // Jurisdictions table (0..* CodeableConcept with 0..* Coding)
        await t.exec(`
          CREATE TABLE conceptmap_jurisdictions (
            conceptmap_id TEXT,
            system TEXT,
            code TEXT,
            display TEXT,
            FOREIGN KEY (conceptmap_id) REFERENCES conceptmaps(url)
          )
        `);

        // Systems table (from compose.include[].system)
        await t.exec(`
          CREATE TABLE conceptmap_systems (
            conceptmap_id TEXT,
            system TEXT,
            FOREIGN KEY (conceptmap_id) REFERENCES conceptmaps(url)
          )
        `);

        // Create indexes for better search performance
        await t.exec('CREATE INDEX idx_conceptmaps_url ON conceptmaps(url, version)');
        await t.exec('CREATE INDEX idx_conceptmaps_version ON conceptmaps(version)');
        await t.exec('CREATE INDEX idx_conceptmaps_status ON conceptmaps(status)');
        await t.exec('CREATE INDEX idx_conceptmaps_name ON conceptmaps(name)');
        await t.exec('CREATE INDEX idx_conceptmaps_title ON conceptmaps(title)');
        await t.exec('CREATE INDEX idx_conceptmaps_publisher ON conceptmaps(publisher)');
        await t.exec('CREATE INDEX idx_conceptmaps_last_seen ON conceptmaps(last_seen)');
        await t.exec('CREATE INDEX idx_identifiers_system ON conceptmap_identifiers(system)');
        await t.exec('CREATE INDEX idx_identifiers_value ON conceptmap_identifiers(value)');
        await t.exec('CREATE INDEX idx_jurisdictions_system ON conceptmap_jurisdictions(system)');
        await t.exec('CREATE INDEX idx_jurisdictions_code ON conceptmap_jurisdictions(code)');
        await t.exec('CREATE INDEX idx_systems_system ON conceptmap_systems(system)');

        // Cache status (key-value) - holds the marker that population finished
        await t.exec(`
          CREATE TABLE cache_status (
            key TEXT PRIMARY KEY,
            value TEXT
          )
        `);
      });
    } catch (err) {
      throw new Error(`Failed to create database: ${err.message}`);
    } finally {
      await db.close();
    }
  }

  /**
   * True if this cache was fully populated: markComplete() was reached. A cache
   * whose population was cut short (the process killed part way through) has no
   * marker - nor does one built before the marker existed, or a file too damaged
   * to read - so it reports false. With a version, the cache must also have been written with
   * that version (markComplete)
   * @param {string} [version] - the version the cache must have (package-cache-version.js)
   * @returns {Promise<boolean>}
   */
  async isComplete(version = null) {
    let db;
    try {
      db = new SqliteDatabase(this.dbPath, { readOnly: true });
      const rows = db.all('SELECT key, value FROM cache_status WHERE key IN (?, ?)', [CACHE_COMPLETE_KEY, CACHE_VERSION_KEY]);
      const get = (k) => ((rows || []).find(r => r.key === k) || {}).value;
      return get(CACHE_COMPLETE_KEY) != null && (version == null || get(CACHE_VERSION_KEY) === version);
    } catch {
      return false;
    } finally {
      if (db) {
        try {
          db.close();
        } catch {
          // ignore close errors
        }
      }
    }
  }

  /**
   * Record that this cache has been fully populated. Called once, after the last
   * concept map has been written
   * @param {string} [version] - the version of what it holds (package-cache-version.js)
   * @returns {Promise<void>}
   */
  async markComplete(version = null) {
    let db;
    try {
      db = await SqliteWorkerPool.open(this.dbPath, { size: 1, readOnly: false });
    } catch (err) {
      throw new Error(`Failed to open database: ${err.message}`);
    }

    try {
      await db.transaction(async (t) => {
        await t.exec('CREATE TABLE IF NOT EXISTS cache_status (key TEXT PRIMARY KEY, value TEXT)');
        if (version != null) {
          await t.run(`INSERT INTO cache_status (key, value) VALUES (?, ?)
                       ON CONFLICT(key) DO UPDATE SET value = excluded.value`, [CACHE_VERSION_KEY, String(version)]);
        }
        await t.run(`INSERT INTO cache_status (key, value) VALUES (?, ?)
                     ON CONFLICT(key) DO UPDATE SET value = excluded.value`, [CACHE_COMPLETE_KEY, new Date().toISOString()]);
      });
    } catch (err) {
      throw new Error(`Failed to mark cache complete: ${err.message}`);
    } finally {
      await db.close();
    }
  }

  /**
   * Insert or update a single ConceptMap in the database
   * @param {Object} conceptMap - The ConceptMap resource
   * @returns {Promise<void>}
   */
  async upsertConceptMap(conceptMap) {
    if (!conceptMap.url) {
      throw new Error('ConceptMap must have a url property');
    }

    let db;
    try {
      db = await SqliteWorkerPool.open(this.dbPath, { size: 1, readOnly: false });
    } catch (err) {
      throw new Error(`Failed to open database: ${err.message}`);
    }

    try {
      await db.transaction(async (t) => {
        await this._upsertConceptMapInTx(t, conceptMap);
      });
    } finally {
      await db.close();
    }
  }

  /**
   * Insert or update a single ConceptMap inside an open transaction
   * @param {Object} t - Transaction query handle
   * @param {Object} conceptMap - The ConceptMap resource
   * @returns {Promise<void>}
   * @private
   */
  async _upsertConceptMapInTx(t, conceptMap) {
    if (!conceptMap.url) {
      throw new Error('ConceptMap must have a url property');
    }

    // Step 1: Delete existing related records
    try {
      await t.run('DELETE FROM conceptmap_identifiers WHERE conceptmap_id = ?', [conceptMap.id]);
    } catch (err) {
      throw new Error(`Failed to delete identifiers: ${err.message}`);
    }

    try {
      await t.run('DELETE FROM conceptmap_jurisdictions WHERE conceptmap_id = ?', [conceptMap.id]);
    } catch (err) {
      throw new Error(`Failed to delete jurisdictions: ${err.message}`);
    }

    try {
      await t.run('DELETE FROM conceptmap_systems WHERE conceptmap_id = ?', [conceptMap.id]);
    } catch (err) {
      throw new Error(`Failed to delete systems: ${err.message}`);
    }

    // Step 2: Insert main record
    const effectiveStart = conceptMap.effectivePeriod?.start || null;
    const effectiveEnd = conceptMap.effectivePeriod?.end || null;
    const expansionId = conceptMap.expansion?.identifier || null;

    try {
      await t.run(`
        INSERT OR REPLACE INTO conceptmaps (
          id, url, version, date, description, effectivePeriod_start, effectivePeriod_end,
          expansion_identifier, name, publisher, status, title, content, last_seen
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%s', 'now'))
      `, [
        conceptMap.id,
        conceptMap.url,
        conceptMap.version || null,
        conceptMap.date || null,
        conceptMap.description || null,
        effectiveStart,
        effectiveEnd,
        expansionId,
        conceptMap.name || null,
        conceptMap.publisher || null,
        conceptMap.status || null,
        conceptMap.title || null,
        JSON.stringify(conceptMap)
      ]);
    } catch (err) {
      throw new Error(`Failed to insert main record: ${err.message}`);
    }

    // Step 3: Insert related records
    await this._insertRelatedRecords(t, conceptMap);
  }

  /**
   * Insert related records for a ConceptMap
   * @param {Object} t - Transaction query handle
   * @param {Object} conceptMap - ConceptMap resource
   * @returns {Promise<void>}
   * @private
   */
  async _insertRelatedRecords(t, conceptMap) {
    // Insert identifiers
    if (conceptMap.identifier) {
      const identifiers = Array.isArray(conceptMap.identifier) ? conceptMap.identifier : [conceptMap.identifier];
      for (const id of identifiers) {
        const typeSystem = id.type?.coding?.[0]?.system || null;
        const typeCode = id.type?.coding?.[0]?.code || null;

        try {
          await t.run(`
            INSERT INTO conceptmap_identifiers (
              conceptmap_id, system, value, use_code, type_system, type_code
            ) VALUES (?, ?, ?, ?, ?, ?)
          `, [
            conceptMap.id,
            id.system || null,
            id.value || null,
            id.use || null,
            typeSystem,
            typeCode
          ]);
        } catch (err) {
          throw new Error(`Failed to insert identifier: ${err.message}`);
        }
      }
    }

    // Insert jurisdictions
    if (conceptMap.jurisdiction) {
      for (const jurisdiction of conceptMap.jurisdiction) {
        if (jurisdiction.coding) {
          for (const coding of jurisdiction.coding) {
            try {
              await t.run(`
                INSERT INTO conceptmap_jurisdictions (
                  conceptmap_id, system, code, display
                ) VALUES (?, ?, ?, ?)
              `, [
                conceptMap.id,
                coding.system || null,
                coding.code || null,
                coding.display || null
              ]);
            } catch (err) {
              throw new Error(`Failed to insert jurisdiction: ${err.message}`);
            }
          }
        }
      }
    }

    // Insert systems from compose.include
    if (conceptMap.compose?.include) {
      for (const include of conceptMap.compose.include) {
        if (include.system) {
          try {
            await t.run(`
              INSERT INTO conceptmap_systems (conceptmap_id, system) VALUES (?, ?)
            `, [conceptMap.id, include.system]);
          } catch (err) {
            throw new Error(`Failed to insert system: ${err.message}`);
          }
        }
      }
    }
  }

  /**
   * Insert multiple ConceptMaps in a batch operation
   * @param {Array<Object>} conceptMaps - Array of ConceptMap resources
   * @returns {Promise<void>}
   */
  async batchUpsertConceptMaps(conceptMaps) {
    if (conceptMaps.length === 0) {
      return;
    }

    let db;
    try {
      db = await SqliteWorkerPool.open(this.dbPath, { size: 1, readOnly: false });
    } catch (err) {
      throw new Error(`Failed to open database: ${err.message}`);
    }

    try {
      await db.transaction(async (t) => {
        for (const conceptMap of conceptMaps) {
          await this._upsertConceptMapInTx(t, conceptMap.jsonObj);
        }
      });
    } finally {
      await db.close();
    }
  }

  /**
   * Load all ConceptMaps from the database
   * @returns {Promise<Map<string, Object>>} Map of all ConceptMaps keyed by various combinations
   */
  async loadAllConceptMaps() {
    let db;
    try {
      db = await this._getReadPool();
    } catch (err) {
      throw new Error(`Failed to open database for loading: ${err.message}`);
    }

    let rows;
    try {
      rows = await db.all('SELECT id, url, version, content FROM conceptmaps');
    } catch (err) {
      throw new Error(`Failed to load concept maps: ${err.message}`);
    }

    try {
      const conceptMapMap = new Map();
      this.cmCount = rows.length;

      for (const row of rows) {
        let conceptMap;
        try {
          conceptMap = new ConceptMap(JSON.parse(row.content));
        } catch (e) {
          // one unacceptable concept map must not take the rest with it
          require('../../library/server/logger').getInstance().child({ module: 'tx' })
            .warn(`ConceptMap database: skipping ConceptMap ${row.url || row.id}: ${e.message}`);
          this.cmCount--;
          continue;
        }

        // Store by URL and id alone
        conceptMapMap.set(row.url, conceptMap);
        conceptMapMap.set(row.id, conceptMap);

        if (row.version) {
          // Store by url|version
          const versionKey = `${row.url}|${row.version}`;
          conceptMapMap.set(versionKey, conceptMap);

          // If version is semver, also store by url|major.minor
          try {
            if (VersionUtilities.isSemVer(row.version)) {
              const majorMinor = VersionUtilities.getMajMin(row.version);
              if (majorMinor) {
                const majorMinorKey = `${row.url}|${majorMinor}`;
                conceptMapMap.set(majorMinorKey, conceptMap);
              }
            }
          } catch (error) {
            // Ignore version parsing errors, just don't add major.minor key
          }
        }
      }

      return conceptMapMap;
    } catch (error) {
      throw new Error(`Failed to parse concept map content: ${error.message}`);
    }
  }

  /**
   * Search for ConceptMaps based on criteria
   * @param {Array<{name: string, value: string}>} searchParams - Search criteria
   * @param {Array<string>|null} elements - Optional list of elements to return (for optimization)
   * @returns {Promise<Array<Object>>} List of matching ConceptMaps
   */
  async search(spaceId, searchParams, elements = null) {
    // Check if we can optimize by selecting only indexed columns
    const canOptimize = elements && elements.length > 0 &&
      elements.every(e => INDEXED_COLUMNS.includes(e));

    // Always include 'id' in the columns to select when optimizing (and the version, when the
    // results are matched on it - see versionSearchMatches)
    const versionAsked = searchParams.filter(p => p.name.toLowerCase() === 'version').map(p => p.value);
    let columnsToSelect = canOptimize
      ? (elements.includes('id') ? elements : ['id', ...elements])
      : null;
    if (columnsToSelect && versionAsked.length > 0 && !columnsToSelect.includes('version')) {
      columnsToSelect = [...columnsToSelect, 'version'];
    }

    let db;
    try {
      db = await this._getReadPool();
    } catch (err) {
      throw new Error(`Failed to open database for search: ${err.message}`);
    }

    const { query, params } = this._buildSearchQuery(searchParams, columnsToSelect);

    let rows;
    try {
      rows = await db.all(query, params);
    } catch (err) {
      throw new Error(`Search query failed: ${err.message}`);
    }

    try {
      let results;
      if (canOptimize) {
        // Construct objects directly from columns - much faster!
        results = rows.map(row => {
          const obj = { resourceType: 'ConceptMap' };
          for (const elem of columnsToSelect) {
            if (row[elem] !== null && row[elem] !== undefined) {
              if (elem === 'id' && spaceId) {
                obj[elem] = `${spaceId}-${row[elem]}`;
              } else {
                obj[elem] = row[elem];
              }
            }
          }
          return obj;
        });
      } else {
        // Fall back to parsing JSON
        results = rows.map(row => {
          const parsed = JSON.parse(row.content);
          // Prefix id with spaceId if provided
          if (spaceId && parsed.id) {
            parsed.id = `${spaceId}-${parsed.id}`;
          }
          return parsed;
        });
      }
      for (const criteria of versionAsked) {
        results = results.filter(r => VersionUtilities.versionSearchMatches(criteria, r.version, VersionUtilities.versionAlgorithmOf(r)));
      }

      return results;
    } catch (error) {
      throw new Error(`Failed to parse search results: ${error.message}`);
    }
  }

  /**
   * Delete ConceptMaps that weren't seen in the latest scan
   * @param {number} cutoffTimestamp - Unix timestamp, delete records older than this
   * @returns {Promise<number>} Number of records deleted
   */
  async deleteOldConceptMaps(cutoffTimestamp) {
    let db;
    try {
      db = await SqliteWorkerPool.open(this.dbPath, { size: 1, readOnly: false });
    } catch (err) {
      throw new Error(`Failed to open database for cleanup: ${err.message}`);
    }

    try {
      return await db.transaction(async (t) => {
        let rows;
        try {
          rows = await t.all('SELECT id, url FROM conceptmaps WHERE last_seen < ?', [cutoffTimestamp]);
        } catch (err) {
          throw new Error(`Failed to find old records: ${err.message}`);
        }

        if (rows.length === 0) {
          return 0;
        }

        const idsToDelete = rows.map(row => row.id);
        const placeholders = idsToDelete.map(() => '?').join(',');

        try {
          await t.run(`DELETE FROM conceptmap_identifiers WHERE conceptmap_id IN (${placeholders})`, idsToDelete);
        } catch (err) {
          throw new Error(`Failed to delete identifier records: ${err.message}`);
        }

        try {
          await t.run(`DELETE FROM conceptmap_jurisdictions WHERE conceptmap_id IN (${placeholders})`, idsToDelete);
        } catch (err) {
          throw new Error(`Failed to delete jurisdiction records: ${err.message}`);
        }

        try {
          await t.run(`DELETE FROM conceptmap_systems WHERE conceptmap_id IN (${placeholders})`, idsToDelete);
        } catch (err) {
          throw new Error(`Failed to delete system records: ${err.message}`);
        }

        try {
          const res = await t.run('DELETE FROM conceptmaps WHERE last_seen < ?', [cutoffTimestamp]);
          return res.changes;
        } catch (err) {
          throw new Error(`Failed to delete old records: ${err.message}`);
        }
      });
    } finally {
      await db.close();
    }
  }

  /**
   * Get statistics about the database
   * @returns {Promise<Object>} Statistics object
   */
  async getStatistics() {
    let db;
    try {
      db = await this._getReadPool();
    } catch (err) {
      throw new Error(`Failed to open database for statistics: ${err.message}`);
    }

    const totalRow = await db.get('SELECT COUNT(*) as total FROM conceptmaps');
    const statusRows = await db.all('SELECT status, COUNT(*) as count FROM conceptmaps GROUP BY status');
    const systemRow = await db.get('SELECT COUNT(DISTINCT system) as systems FROM conceptmap_systems');

    const byStatus = {};
    for (const row of statusRows) {
      byStatus[row.status || 'null'] = row.count;
    }

    return {
      totalConceptMaps: totalRow.total,
      byStatus,
      totalSystems: systemRow.systems
    };
  }

  /**
   * Build SQL query for search parameters
   * @param {Array<{name: string, value: string}>} searchParams - Search parameters
   * @param {Array<string>|null} elements - If provided, select only these columns (optimization)
   * @returns {{query: string, params: Array}} Query and parameters
   * @private
   */
  _buildSearchQuery(searchParams, elements = null) {
    const conditions = [];
    const params = [];
    const joins = new Set();

    for (const param of searchParams) {
      const { name, value } = param;

      switch (name.toLowerCase()) {
        case 'url':
          // an exact match
          conditions.push('v.url = ?');
          params.push(value);
          break;

        case 'url:below':
          // a left match (case-sensitive): the url starts with the value
          conditions.push('substr(v.url, 1, length(?)) = ?');
          params.push(value, value);
          break;

        case 'url:contains':
          // the url contains the value, without regard to case - what the HTML search form asks
          // for too (see SearchWorker.searchParamsFor)
          conditions.push('instr(lower(v.url), lower(?)) > 0');
          params.push(value);
          break;

        case 'version':
          // version-aware matching (see VersionUtilities.versionSearchMatches): narrowed here to
          // the versions that could match, and matched on the results (see search)
          conditions.push("v.version LIKE ? ESCAPE '\\'");
          params.push(VersionUtilities.versionSearchPrefix(value).replace(/[\\%_]/g, c => '\\' + c) + '%');
          break;

        case 'name':
          conditions.push('v.name LIKE ?');
          params.push(`%${value}%`);
          break;

        case 'title':
          conditions.push('v.title LIKE ?');
          params.push(`%${value}%`);
          break;

        case 'status':
          conditions.push('v.status LIKE ?');
          params.push(`%${value}%`);
          break;

        case 'publisher':
          conditions.push('v.publisher LIKE ?');
          params.push(`%${value}%`);
          break;

        case 'description':
          conditions.push('v.description LIKE ?');
          params.push(`%${value}%`);
          break;

        case 'date':
          conditions.push('v.date LIKE ?');
          params.push(`%${value}%`);
          break;

        case 'identifier':
          joins.add('JOIN conceptmap_identifiers vi ON v.id = vi.conceptmap_id');
          conditions.push('(vi.system = ? OR vi.value LIKE ?)');
          params.push(value, `%${value}%`);
          break;

        case 'jurisdiction':
          joins.add('JOIN conceptmap_jurisdictions vj ON v.id = vj.conceptmap_id');
          conditions.push('(vj.system = ? OR vj.code LIKE ?)');
          params.push(value, `%${value}%`);
          break;

        case 'system':
          joins.add('JOIN conceptmap_systems vs ON v.id = vs.conceptmap_id');
          conditions.push('vs.system LIKE ?');
          params.push(`%${value}%`);
          break;

        default:
          // For unknown parameters, try to search in the JSON content
          conditions.push('v.content LIKE ?');
          params.push(`%"${name}"%${value}%`);
          break;
      }
    }

    const joinClause = Array.from(joins).join(' ');
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Select columns based on optimization
    let selectClause;
    if (elements) {
      // Optimized: select only the columns we need
      const columns = elements.map(e => `v.${e}`).join(', ');
      selectClause = `SELECT DISTINCT ${columns}`;
    } else {
      // Full content needed
      selectClause = 'SELECT DISTINCT v.content';
    }

    const query = `
        ${selectClause}
        FROM conceptmaps v
            ${joinClause}
            ${whereClause}
        ORDER BY v.url
    `;

    return { query, params };
  }
}

module.exports = {
  ConceptMapDatabase
};
