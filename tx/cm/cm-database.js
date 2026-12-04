const fs = require('fs').promises;
const sqlite3 = require('../../library/sql/sqlite3').verbose();
const { VersionUtilities } = require('../../library/fhir/version-utilities');
const { ConceptMap } = require('../library/conceptmap');
const { guarded } = require('../library/sqlite-utilities');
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
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, guarded(reject, (err) => {
        if (err) {
          reject(new Error(`Failed to create database: ${err.message}`));
          return;
        }

        // Create tables
        db.serialize(() => {
          // Main concept maps table
          db.run(`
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
          db.run(`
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
          db.run(`
              CREATE TABLE conceptmap_jurisdictions (
                                                      conceptmap_id TEXT,
                                                      system TEXT,
                                                      code TEXT,
                                                      display TEXT,
                                                      FOREIGN KEY (conceptmap_id) REFERENCES conceptmaps(url)
              )
          `);

          // Systems table (from compose.include[].system)
          db.run(`
              CREATE TABLE conceptmap_systems (
                                                conceptmap_id TEXT,
                                                system TEXT,
                                                FOREIGN KEY (conceptmap_id) REFERENCES conceptmaps(url)
              )
          `);

          // Create indexes for better search performance
          db.run('CREATE INDEX idx_conceptmaps_url ON conceptmaps(url, version)');
          db.run('CREATE INDEX idx_conceptmaps_version ON conceptmaps(version)');
          db.run('CREATE INDEX idx_conceptmaps_status ON conceptmaps(status)');
          db.run('CREATE INDEX idx_conceptmaps_name ON conceptmaps(name)');
          db.run('CREATE INDEX idx_conceptmaps_title ON conceptmaps(title)');
          db.run('CREATE INDEX idx_conceptmaps_publisher ON conceptmaps(publisher)');
          db.run('CREATE INDEX idx_conceptmaps_last_seen ON conceptmaps(last_seen)');
          db.run('CREATE INDEX idx_identifiers_system ON conceptmap_identifiers(system)');
          db.run('CREATE INDEX idx_identifiers_value ON conceptmap_identifiers(value)');
          db.run('CREATE INDEX idx_jurisdictions_system ON conceptmap_jurisdictions(system)');
          db.run('CREATE INDEX idx_jurisdictions_code ON conceptmap_jurisdictions(code)');
          db.run('CREATE INDEX idx_systems_system ON conceptmap_systems(system)');

          // Cache status (key-value) - holds the marker that population finished
          db.run(`
              CREATE TABLE cache_status (
                                          key TEXT PRIMARY KEY,
                                          value TEXT
              )
          `);

          db.close((err) => {
            if (err) {
              reject(new Error(`Failed to close database after creation: ${err.message}`));
            } else {
              resolve();
            }
          });
        });
      }));
    });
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
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, sqlite3.OPEN_READONLY, guarded(reject, (err) => {
        if (err) {
          resolve(false);
          return;
        }
        db.all('SELECT key, value FROM cache_status WHERE key IN (?, ?)', [CACHE_COMPLETE_KEY, CACHE_VERSION_KEY], guarded(reject, (err, rows) => {
          const get = (k) => ((rows || []).find(r => r.key === k) || {}).value;
          db.close(() => resolve(!err && get(CACHE_COMPLETE_KEY) != null && (version == null || get(CACHE_VERSION_KEY) === version)));
        }));
      }));
    });
  }

  /**
   * Record that this cache has been fully populated. Called once, after the last
   * concept map has been written
   * @param {string} [version] - the version of what it holds (package-cache-version.js)
   * @returns {Promise<void>}
   */
  async markComplete(version = null) {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, guarded(reject, (err) => {
        if (err) {
          reject(new Error(`Failed to open database: ${err.message}`));
          return;
        }
        db.serialize(() => {
          db.run('CREATE TABLE IF NOT EXISTS cache_status (key TEXT PRIMARY KEY, value TEXT)');
          if (version != null) {
            db.run(`INSERT INTO cache_status (key, value) VALUES (?, ?)
                    ON CONFLICT(key) DO UPDATE SET value = excluded.value`, [CACHE_VERSION_KEY, String(version)]);
          }
          db.run(`INSERT INTO cache_status (key, value) VALUES (?, ?)
                    ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
            [CACHE_COMPLETE_KEY, new Date().toISOString()], guarded(reject, (err) => {
              db.close(guarded(reject, (closeErr) => {
                if (err || closeErr) {
                  reject(new Error(`Failed to mark cache complete: ${(err || closeErr).message}`));
                } else {
                  resolve();
                }
              }));
            }));
        });
      }));
    });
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

    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, guarded(reject, (err) => {
        if (err) {
          reject(new Error(`Failed to open database: ${err.message}`));
          return;
        }

        // Step 1: Delete existing related records
        db.run('DELETE FROM conceptmap_identifiers WHERE conceptmap_id = ?', [conceptMap.id], guarded(reject, (err) => {
          if (err) {
            db.close();
            reject(new Error(`Failed to delete identifiers: ${err.message}`));
            return;
          }

          db.run('DELETE FROM conceptmap_jurisdictions WHERE conceptmap_id = ?', [conceptMap.id], guarded(reject, (err) => {
            if (err) {
              db.close();
              reject(new Error(`Failed to delete jurisdictions: ${err.message}`));
              return;
            }

            db.run('DELETE FROM conceptmap_systems WHERE conceptmap_id = ?', [conceptMap.id], guarded(reject, (err) => {
              if (err) {
                db.close();
                reject(new Error(`Failed to delete systems: ${err.message}`));
                return;
              }

              // Step 2: Insert main record
              const effectiveStart = conceptMap.effectivePeriod?.start || null;
              const effectiveEnd = conceptMap.effectivePeriod?.end || null;
              const expansionId = conceptMap.expansion?.identifier || null;

              db.run(`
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
              ], guarded(reject, (err) => {
                if (err) {
                  db.close();
                  reject(new Error(`Failed to insert main record: ${err.message}`));
                  return;
                }

                // Step 3: Insert related records
                this._insertRelatedRecords(db, conceptMap, resolve, reject);
              }));
            }));
          }));
        }));
      }));
    });
  }

  /**
   * Insert related records for a ConceptMap
   * @param {sqlite3.Database} db - Database connection
   * @param {Object} conceptMap - ConceptMap resource
   * @param {Function} resolve - Promise resolve function
   * @param {Function} reject - Promise reject function
   * @private
   */
  _insertRelatedRecords(db, conceptMap, resolve, reject) {
    let pendingOperations = 0;
    let hasError = false;

    const operationComplete = () => {
      pendingOperations--;
      if (pendingOperations === 0 && !hasError) {
        db.close();
        resolve();
      }
    };

    const operationError = (err) => {
      if (!hasError) {
        hasError = true;
        db.close();
        reject(err);
      }
    };

    // Insert identifiers
    if (conceptMap.identifier) {
      const identifiers = Array.isArray(conceptMap.identifier) ? conceptMap.identifier : [conceptMap.identifier];
      for (const id of identifiers) {
        pendingOperations++;
        const typeSystem = id.type?.coding?.[0]?.system || null;
        const typeCode = id.type?.coding?.[0]?.code || null;

        db.run(`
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
        ], (err) => {
          if (err) operationError(new Error(`Failed to insert identifier: ${err.message}`));
          else operationComplete();
        });
      }
    }

    // Insert jurisdictions
    if (conceptMap.jurisdiction) {
      for (const jurisdiction of conceptMap.jurisdiction) {
        if (jurisdiction.coding) {
          for (const coding of jurisdiction.coding) {
            pendingOperations++;
            db.run(`
                INSERT INTO conceptmap_jurisdictions (
                    conceptmap_id, system, code, display
                ) VALUES (?, ?, ?, ?)
            `, [
              conceptMap.id,
              coding.system || null,
              coding.code || null,
              coding.display || null
            ], (err) => {
              if (err) operationError(new Error(`Failed to insert jurisdiction: ${err.message}`));
              else operationComplete();
            });
          }
        }
      }
    }

    // Insert systems from compose.include
    if (conceptMap.compose?.include) {
      for (const include of conceptMap.compose.include) {
        if (include.system) {
          pendingOperations++;

          db.run(`
              INSERT INTO conceptmap_systems (conceptmap_id, system) VALUES (?, ?)
          `, [conceptMap.id, include.system], function(err) {
            if (err) {
              operationError(new Error(`Failed to insert system: ${err.message}`));
            } else {
              operationComplete();
            }
          });
        }
      }
    }

    // If no pending operations, close immediately
    if (pendingOperations === 0) {
      db.close();
      resolve();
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

    // Process sequentially to avoid database locking
    for (const conceptMap of conceptMaps) {
      await this.upsertConceptMap(conceptMap.jsonObj);
    }
  }

  /**
   * Load all ConceptMaps from the database
   * @returns {Promise<Map<string, Object>>} Map of all ConceptMaps keyed by various combinations
   */
  async loadAllConceptMaps() {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, sqlite3.OPEN_READONLY, guarded(reject, (err) => {
        if (err) {
          reject(new Error(`Failed to open database for loading: ${err.message}`));
          return;
        }

        db.all('SELECT id, url, version, content FROM conceptmaps', [], guarded(reject, (err, rows) => {
          if (err) {
            db.close();
            reject(new Error(`Failed to load concept maps: ${err.message}`));
            return;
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

            db.close((err) => {
              if (err) {
                reject(new Error(`Failed to close database after loading: ${err.message}`));
              } else {
                resolve(conceptMapMap);
              }
            });
          } catch (error) {
            db.close();
            reject(new Error(`Failed to parse concept map content: ${error.message}`));
          }
        }));
      }));
    });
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

    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, sqlite3.OPEN_READONLY, guarded(reject, (err) => {
        if (err) {
          reject(new Error(`Failed to open database for search: ${err.message}`));
          return;
        }

        const { query, params } = this._buildSearchQuery(searchParams, columnsToSelect);

        db.all(query, params, guarded(reject, (err, rows) => {
          if (err) {
            db.close();
            reject(new Error(`Search query failed: ${err.message}`));
            return;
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

            db.close((err) => {
              if (err) {
                reject(new Error(`Failed to close database after search: ${err.message}`));
              } else {
                resolve(results);
              }
            });
          } catch (error) {
            db.close();
            reject(new Error(`Failed to parse search results: ${error.message}`));
          }
        }));
      }));
    });
  }

  /**
   * Delete ConceptMaps that weren't seen in the latest scan
   * @param {number} cutoffTimestamp - Unix timestamp, delete records older than this
   * @returns {Promise<number>} Number of records deleted
   */
  async deleteOldConceptMaps(cutoffTimestamp) {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, guarded(reject, (err) => {
        if (err) {
          reject(new Error(`Failed to open database for cleanup: ${err.message}`));
          return;
        }

        // Get URLs to delete first
        db.all('SELECT url FROM conceptmaps WHERE last_seen < ?', [cutoffTimestamp], guarded(reject, (err, rows) => {
          if (err) {
            db.close();
            reject(new Error(`Failed to find old records: ${err.message}`));
            return;
          }

          if (rows.length === 0) {
            db.close();
            resolve(0);
            return;
          }

          const idsToDelete = rows.map(row => row.id);
          let deletedCount = 0;
          let pendingDeletes = 0;
          let hasError = false;

          const deleteComplete = () => {
            pendingDeletes--;
            if (pendingDeletes === 0 && !hasError) {
              // Finally delete main records
              db.run('DELETE FROM conceptmaps WHERE last_seen < ?', [cutoffTimestamp], guarded(reject, function(err) {
                if (err) {
                  db.close();
                  reject(new Error(`Failed to delete old records: ${err.message}`));
                } else {
                  deletedCount = this.changes;
                  db.close();
                  resolve(deletedCount);
                }
              }));
            }
          };

          const deleteError = (err) => {
            if (!hasError) {
              hasError = true;
              db.close();
              reject(err);
            }
          };

          // Delete related records first
          const placeholders = idsToDelete.map(() => '?').join(',');

          pendingDeletes = 3; // identifiers, jurisdictions, systems

          db.run(`DELETE FROM conceptmap_identifiers WHERE conceptmap_id IN (${placeholders})`, idsToDelete, guarded(reject, (err) => {
            if (err) deleteError(new Error(`Failed to delete identifier records: ${err.message}`));
            else deleteComplete();
          }));

          db.run(`DELETE FROM conceptmap_jurisdictions WHERE conceptmap_id IN (${placeholders})`, idsToDelete, guarded(reject, (err) => {
            if (err) deleteError(new Error(`Failed to delete jurisdiction records: ${err.message}`));
            else deleteComplete();
          }));

          db.run(`DELETE FROM conceptmap_systems WHERE conceptmap_id IN (${placeholders})`, idsToDelete, guarded(reject, (err) => {
            if (err) deleteError(new Error(`Failed to delete system records: ${err.message}`));
            else deleteComplete();
          }));
        }));
      }));
    });
  }

  /**
   * Get statistics about the database
   * @returns {Promise<Object>} Statistics object
   */
  async getStatistics() {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.dbPath, sqlite3.OPEN_READONLY, guarded(reject, (err) => {
        if (err) {
          reject(new Error(`Failed to open database for statistics: ${err.message}`));
          return;
        }

        const queries = [
          'SELECT COUNT(*) as total FROM conceptmaps',
          'SELECT status, COUNT(*) as count FROM conceptmaps GROUP BY status',
          'SELECT COUNT(DISTINCT system) as systems FROM conceptmap_systems'
        ];

        const results = {};
        let completed = 0;

        const checkComplete = () => {
          completed++;
          if (completed === queries.length) {
            db.close();
            resolve(results);
          }
        };

        // Total count
        db.get(queries[0], [], guarded(reject, (err, row) => {
          if (err) {
            db.close();
            reject(err);
            return;
          }
          results.totalConceptMaps = row.total;
          checkComplete();
        }));

        // Status breakdown
        db.all(queries[1], [], guarded(reject, (err, rows) => {
          if (err) {
            db.close();
            reject(err);
            return;
          }
          results.byStatus = {};
          for (const row of rows) {
            results.byStatus[row.status || 'null'] = row.count;
          }
          checkComplete();
        }));

        // System count
        db.get(queries[2], [], guarded(reject, (err, row) => {
          if (err) {
            db.close();
            reject(err);
            return;
          }
          results.totalSystems = row.systems;
          checkComplete();
        }));
      }));
    });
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
