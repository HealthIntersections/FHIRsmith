const path = require('path');
const { PACKAGE_CACHE_VERSION } = require('../library/package-cache-version');
const fs = require('fs').promises;
const { assertNoActiveContent } = require('../../library/fhir/narrative-check');
const { AbstractConceptMapProvider } = require('./cm-api');
const { PackageContentLoader } = require('../../library/fhir/package-manager');
const { ConceptMapDatabase } = require('./cm-database');
const { VersionUtilities } = require('../../library/fhir/version-utilities');
const {validateParameter} = require("../../library/utils/utilities");
const {ConceptMap} = require("../library/conceptmap");
const { applyIdPrefix, stripIdPrefix } = require('../library/resource-ids');
const { keepForPinnedReference } = require('../library/tho-precedence');
const { waitForCache } = require('../library/wait-for-cache');

function canonicalBaseUrl(canonical) {
  if (!canonical) {
    return null;
  }
  const pipeIndex = canonical.lastIndexOf('|');
  return pipeIndex === -1 ? canonical : canonical.substring(0, pipeIndex);
}

/**
 * Package-based ConceptMap provider using shared database layer
 */
class PackageConceptMapProvider extends AbstractConceptMapProvider {
  USE_DATABASE_SEARCH = true;

  /**
   * @param {PackageContentLoader} packageLoader - Path to the extracted package folder
   * @param {Object} [options]
   * @param {boolean} [options.readOnly] - a tx-worker (cluster.md): the cache is the master's; it
   *   is only read (ConceptMapDatabase reads with OPEN_READONLY), waited for until the master has
   *   finished it, and never built or changed
   */
  constructor(packageLoader, options = {}) {
    super();
    validateParameter(packageLoader, "packageLoader", PackageContentLoader);
    this.packageLoader = packageLoader;
    // -2: caches from before concept maps were checked for active content in their
    // narrative are rebuilt (see initialize)
    this.dbPath = path.join(packageLoader.packageFolder, '.conceptmaps-2.db');
    this.readOnly = !!options.readOnly;
    this.database = new ConceptMapDatabase(this.dbPath);
    this.conceptMapMap = new Map();
    this.initialized = false;
    this.count = 0;
  }

  /**
   * Initialize the provider - check/create database and load concept maps into memory
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) {
      return;
    }
    await this.packageLoader.initialize();
    if (this.readOnly) {
      await waitForCache(async () => (await this.database.exists()) && (await this.database.isComplete(PACKAGE_CACHE_VERSION)),
        `Package ${this.packageLoader.pid ? this.packageLoader.pid() : ''}: concept map cache ${this.dbPath}`);
      this.conceptMapMap = await this.database.loadAllConceptMaps();
      this.#applyIdPrefix();
      this.initialized = true;
      return;
    }
    await fs.rm(path.join(this.packageLoader.packageFolder, '.conceptmaps.db'), { force: true }); // the old cache

    // A cache is only used once its population finished. One that was cut short
    // (the process killed part way through) would otherwise be trusted forever,
    // silently missing whatever hadn't been written yet; and only if it was made with
    // this version of what it holds (the conversion to R5 may have changed since)
    let dbExists = await this.database.exists();
    if (dbExists && !(await this.database.isComplete(PACKAGE_CACHE_VERSION))) {
      // made by an earlier version is routine after an upgrade (info); cut short is not (warn)
      const log = require('../../library/server/logger').getInstance().child({ module: 'tx' });
      const pid = this.packageLoader.pid ? this.packageLoader.pid() : '';
      if (await this.database.isComplete()) {
        log.info(`Package ${pid}: concept map cache ${this.dbPath} was made by an earlier version of the server (package-cache-version.js) - rebuilding it`);
      } else {
        log.warn(`Package ${pid}: concept map cache ${this.dbPath} is incomplete - rebuilding it`);
      }
      await fs.rm(this.dbPath, { force: true });
      dbExists = false;
    }

    if (!dbExists) {
      await this.database.create();
      await this._populateDatabase();
      await this.database.markComplete(PACKAGE_CACHE_VERSION);
    }

    this.conceptMapMap = await this.database.loadAllConceptMaps();
    // nothing, unless the spaceId was assigned before the provider was initialized
    this.#applyIdPrefix();
    this.initialized = true;
  }

  /**
   * Populate the database with concept maps from the package
   * @returns {Promise<void>}
   * @private
   */
  async _populateDatabase() {
    // Get all ConceptMap resources
    const conceptMapEntries = await this.packageLoader.getResourcesByType('ConceptMap');

    if (conceptMapEntries.length === 0) {
      return; // No concept maps in this package
    }

    const conceptMaps = [];
    for (const entry of conceptMapEntries) {
      const conceptMap = await this.packageLoader.loadFile(entry);
      if (conceptMap.url) {
        try {
          // its narrative is shown as-is in a page, so it must not carry script
          assertNoActiveContent(conceptMap);
          conceptMaps.push(new ConceptMap(conceptMap, this.packageLoader.fhirVersion())); // get in converted to R5 format
        } catch (e) {
          // one unacceptable concept map (e.g. one with contained resources, which the
          // server doesn't support) must not stop the rest of the package loading
          require('../../library/server/logger').getInstance().child({ module: 'tx' })
            .warn(`Package ${this.packageLoader.pid ? this.packageLoader.pid() : ''}: skipping ConceptMap ${conceptMap.url}: ${e.message}`);
        }
      }
    }

    if (conceptMaps.length > 0) {
      await this.database.batchUpsertConceptMaps(conceptMaps);
    }
  }

  /**
   * Fetches a concept map by URL and version
   * @param {string} url - The canonical URL of the concept map
   * @param {string} version - The version of the concept map
   * @returns {Promise<Object>} The requested concept map
   */
  async fetchConceptMap(url, version) {
    await this.initialize();
    this._validateFetchParams(url, version);

    // Try exact match first: url|version
    let key = `${url}|${version}`;
    if (this.conceptMapMap.has(key)) {
      return this.conceptMapMap.get(key);
    }

    // If version is semver, try url|major.minor
    try {
      if (VersionUtilities.isSemVer(version)) {
        const majorMinor = VersionUtilities.getMajMin(version);
        if (majorMinor) {
          key = `${url}|${majorMinor}`;
          if (this.conceptMapMap.has(key)) {
            return this.conceptMapMap.get(key);
          }
        }
      }
    } catch (error) {
      // Ignore version parsing errors
    }

    // Finally try just the URL
    if (this.conceptMapMap.has(url)) {
      return this.conceptMapMap.get(url);
    }

    return null;
  }

  /**
   * Searches for concept maps based on criteria
   * @param {Array<{name: string, value: string}>} searchParams - Search criteria
   * @returns {Promise<Array<Object>>} List of matching concept maps
   */
  async searchConceptMaps(searchParams, elements = null) {
    await this.initialize();
    this._validateSearchParams(searchParams);

    if (this.USE_DATABASE_SEARCH) {
      const results = await this.database.search(this.spaceId, searchParams, elements);
      return this.#excludedIds.size === 0 ? results
        : results.filter(r => !this.#excludedIds.has(stripIdPrefix(r.id, this.spaceId)));
    } else {
      const matches = [];
      const seen = new Set(); // Track by URL to avoid duplicates from versioned keys

      // Convert array format to object for easier access
      const params = {};
      for (const {name, value} of searchParams) {
        params[name] = value.toLowerCase();
      }

      const hasSearchParams = Object.keys(params).length > 0;

      for (const vs of this.conceptMapMap.values()) {
        const json = vs.jsonObj || vs;

        // Only process each ConceptMap once (use URL to deduplicate)
        const vsUrl = json.url;
        if (seen.has(vsUrl) || this.#pinnedOnly.has(vs)) {
          continue;
        }

        if (!hasSearchParams) {
          seen.add(vsUrl);
          matches.push(vs);
          continue;
        }

        // Check each search parameter
        let isMatch = true;
        for (const [param, searchValue] of Object.entries(params)) {
          // Ignore content-mode and supplements for ConceptMap search
          if (param === 'content-mode' || param === 'supplements') {
            continue;
          }

          if (param === 'system') {
            // Special handling: match against compose.include[].system
            if (!this._matchSystem(json, searchValue)) {
              isMatch = false;
              break;
            }
          } else if (param === 'url') {
            // an exact match, on the url as asked for (not lower cased)
            const asked = searchParams.find(sp => sp.name === 'url').value;
            if (json.url !== asked) {
              isMatch = false;
              break;
            }
          } else if (param === 'url:below') {
            // a left match, on the url as asked for (not lower cased)
            const asked = searchParams.find(sp => sp.name === 'url:below').value;
            if (!(json.url || '').startsWith(asked)) {
              isMatch = false;
              break;
            }
          } else if (param === 'url:contains') {
            // the url contains the value, without regard to case (the value is lower cased above)
            if (!(json.url || '').toLowerCase().includes(searchValue)) {
              isMatch = false;
              break;
            }
          } else if (param === 'version') {
            // version-aware matching, on the version as asked for (not lower cased)
            const asked = searchParams.find(sp => sp.name === 'version').value;
            if (!VersionUtilities.versionSearchMatches(asked, json.version, VersionUtilities.versionAlgorithmOf(json))) {
              isMatch = false;
              break;
            }
          } else if (param === 'jurisdiction') {
            // Special handling for jurisdiction - array of CodeableConcept
            if (!this._matchJurisdiction(json.jurisdiction, searchValue)) {
              isMatch = false;
              break;
            }
          } else if (param === 'identifier') {
            // Special handling for identifier
            if (!this._matchIdentifier(json.identifier, searchValue)) {
              isMatch = false;
              break;
            }
          } else {
            // Standard partial text match on property
            const propValue = json[param];
            if (!this._matchValue(propValue, searchValue)) {
              isMatch = false;
              break;
            }
          }
        }

        if (isMatch) {
          seen.add(vsUrl);
          // the id is already prefixed (see assignIds)
          matches.push(json);
        }
      }

      return matches;
    }
  }

  /**
   * Check if a value matches the search term (partial, case-insensitive)
   */
  _matchValue(propValue, searchValue) {
    if (propValue === undefined || propValue === null) {
      return false;
    }
    const strValue = String(propValue).toLowerCase();
    return strValue.includes(searchValue);
  }

  /**
   * Check if system matches any compose.include[].system
   */
  _matchSystem(json, searchValue) {
    if (!json.compose?.include || !Array.isArray(json.compose.include)) {
      return false;
    }
    for (const include of json.compose.include) {
      if (include.system && include.system.toLowerCase().includes(searchValue)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Check if jurisdiction matches - jurisdiction is an array of CodeableConcept
   */
  _matchJurisdiction(jurisdictions, searchValue) {
    if (!jurisdictions || !Array.isArray(jurisdictions)) {
      return false;
    }
    for (const cc of jurisdictions) {
      if (cc.coding && Array.isArray(cc.coding)) {
        for (const coding of cc.coding) {
          if (coding.code && coding.code.toLowerCase().includes(searchValue)) {
            return true;
          }
          if (coding.display && coding.display.toLowerCase().includes(searchValue)) {
            return true;
          }
        }
      }
      if (cc.text && cc.text.toLowerCase().includes(searchValue)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Check if identifier matches
   */
  _matchIdentifier(identifiers, searchValue) {
    if (!identifiers) {
      return false;
    }
    const idArray = Array.isArray(identifiers) ? identifiers : [identifiers];
    for (const id of idArray) {
      if (id.system && id.system.toLowerCase().includes(searchValue)) {
        return true;
      }
      if (id.value && id.value.toLowerCase().includes(searchValue)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get statistics about the loaded concept maps
   * @returns {Promise<Object>} Statistics object
   */
  async getStatistics() {
    await this.initialize();
    return await this.database.getStatistics();
  }

  /**
   * Get the number of concept maps loaded into memory
   * @returns {number} Number of unique concept maps in map
   */
  getMapSize() {
    const uniqueUrls = new Set();
    for (const [key, conceptMap] of this.conceptMapMap.entries()) {
      if (!key.includes('|')) { // Only count base URL keys
        uniqueUrls.add(conceptMap.url);
      }
    }
    return uniqueUrls.size;
  }

  async fetchConceptMapById(id) {
    // the map is keyed by the concept map's own id (and its url); the concept map itself
    // carries the prefixed id, which is how a url key that happens to match is excluded
    const cm = this.conceptMapMap.get(stripIdPrefix(id, this.spaceId));
    return cm && cm.id === id ? cm : null;
  }

  sourcePackage() {
    return this.packageLoader.id();
  }

  // the concept maps that keepPinnedOnly restricted, by their own (unprefixed) id, and themselves
  #excludedIds = new Set();
  #pinnedOnly = new Set();
  #translationIndex = null;

  #getTranslationIndex() {
    const idx = this.#translationIndex;
    if (idx && idx.mapRef === this.conceptMapMap && idx.mapSize === this.conceptMapMap.size && idx.pinnedSize === this.#pinnedOnly.size) {
      return idx;
    }
    const byScope = new Map();
    const byGroup = new Map();
    const seen = new Set();
    for (const cm of this.conceptMapMap.values()) {
      if (!cm || seen.has(cm) || this.#pinnedOnly.has(cm)) {
        continue;
      }
      seen.add(cm);
      const su = canonicalBaseUrl(cm.sourceScope);
      const tu = canonicalBaseUrl(cm.targetScope);
      if (su && tu) {
        const key = `${su}\0${tu}`;
        let list = byScope.get(key);
        if (!list) {
          list = [];
          byScope.set(key, list);
        }
        list.push(cm);
      }
      const groups = cm.jsonObj && cm.jsonObj.group;
      if (groups && groups.length > 0) {
        let addedKeys = null;
        for (const grp of groups) {
          const gsu = canonicalBaseUrl(grp.source);
          const gtu = canonicalBaseUrl(grp.target);
          if (!gsu || !gtu) {
            continue;
          }
          const key = `${gsu}\0${gtu}`;
          if (groups.length > 1) {
            if (!addedKeys) {
              addedKeys = new Set();
            } else if (addedKeys.has(key)) {
              continue;
            }
            addedKeys.add(key);
          }
          let list = byGroup.get(key);
          if (!list) {
            list = [];
            byGroup.set(key, list);
          }
          list.push(cm);
        }
      }
    }
    const built = {
      mapRef: this.conceptMapMap,
      mapSize: this.conceptMapMap.size,
      pinnedSize: this.#pinnedOnly.size,
      byScope,
      byGroup
    };
    this.#translationIndex = built;
    return built;
  }

  /**
   * The concept maps with these urls are hl7.terminology's to provide (see
   * Provider.applyTHOPrecedence): from this (core) package they are only available to a
   * reference that names their version, where THO doesn't provide that version itself. They
   * aren't the default for their url, can't be read by id, aren't found by search, and aren't
   * used for translation unless asked for. Must be called once the provider is initialized -
   * the database is shared, so it isn't changed.
   *
   * @param {Map<string, Set<string>>} thoVersions - url -> the versions hl7.terminology provides
   */
  keepPinnedOnly(thoVersions) {
    const affected = new Set();
    for (const cm of this.conceptMapMap.values()) {
      if (cm && thoVersions.has(cm.url)) {
        affected.add(cm);
      }
    }
    for (const [key, cm] of [...this.conceptMapMap]) {
      if (affected.has(cm) && !keepForPinnedReference(key, cm, thoVersions.get(cm.url))) {
        this.conceptMapMap.delete(key);
      }
    }
    for (const cm of affected) {
      this.#pinnedOnly.add(cm);
      this.#excludedIds.add(stripIdPrefix(cm.id, this.spaceId) ?? cm.id);
    }
    this.#translationIndex = null;
  }


  prefixIds() {
    this.#applyIdPrefix();
  }

  #applyIdPrefix() {
    for (const cm of new Set(this.conceptMapMap.values())) {
      applyIdPrefix(cm, this.spaceId);
    }
  }

  async findConceptMapForTranslation(opContext, conceptMaps, sourceSystem, sourceScope, targetScope, targetSystem) {
    const idx = this.#getTranslationIndex();
    let scopeList = null;
    if (sourceScope && targetScope && idx.byScope.size > 0) {
      const su = canonicalBaseUrl(sourceScope);
      const tu = canonicalBaseUrl(targetScope);
      if (su && tu) {
        scopeList = idx.byScope.get(`${su}\0${tu}`) || null;
      }
    }
    let groupList = null;
    if (sourceSystem && targetSystem && idx.byGroup.size > 0) {
      const su = canonicalBaseUrl(sourceSystem);
      const tu = canonicalBaseUrl(targetSystem);
      if (su && tu) {
        groupList = idx.byGroup.get(`${su}\0${tu}`) || null;
      }
    }
    if (!scopeList && !groupList) {
      return;
    }
    if (scopeList && groupList) {
      const seen = new Set();
      for (const cm of scopeList) {
        seen.add(cm);
        if (cm.providesTranslation(sourceSystem, sourceScope, targetScope, targetSystem)) {
          conceptMaps.push(cm);
        }
      }
      for (const cm of groupList) {
        if (!seen.has(cm) && cm.providesTranslation(sourceSystem, sourceScope, targetScope, targetSystem)) {
          conceptMaps.push(cm);
        }
      }
      return;
    }
    const candidates = scopeList || groupList;
    for (const cm of candidates) {
      if (cm.providesTranslation(sourceSystem, sourceScope, targetScope, targetSystem)) {
        conceptMaps.push(cm);
      }
    }
  }

  cmCount() {
    return this.database.cmCount;
}

}

module.exports = {
  PackageConceptMapProvider
};
