const assert = require('assert');
const { CodeSystem } = require('../library/codesystem');
const { CodeSystemProvider, CodeSystemFactoryProvider} = require('./cs-api');
const { SqliteDatabase, SqliteWorkerPool } = require('../../library/sql/node-sqlite');

class UniiConcept {
  constructor(code, display) {
    this.code = code;
    this.display = display;
    this.others = []; // Array of other descriptions from UniiDesc table
  }
}

/**
 * A walk over all the UNII codes, read from the database a batch at a time (in UniiKey order)
 */
class UniiIteratorContext {
  constructor(total) {
    this.total = total;
    this.lastKey = -1;
    this.buffer = [];
    this.done = total === 0;
  }
}

const ITERATOR_BATCH = 1000;

class UniiServices extends CodeSystemProvider {
  constructor(opContext, supplements, db, version, ownsDb = true, count = null) {
    super(opContext, supplements);
    this.db = db;
    this._version = version;
    this.ownsDb = ownsDb;
    this._count = count;
  }

  // Clean up database connection when provider is destroyed
  close() {
    if (this.ownsDb !== false) {
      this.closeDb();
    }
  }

  // Metadata methods
  system() {
    return 'http://fdasis.nlm.nih.gov'; // UNII system URI
  }

  version() {
    return this._version;
  }

  description() {
    return 'UNII Codes';
  }

  name() {
    return 'UNII Codes';
  }

  /**
   * The number of UNII codes: counted when the factory loads, or here if it wasn't (#487)
   */
  async totalCount() {
    if (this._count == null) {
      this._count = await this.#getTotalCount();
    }
    return this._count;
  }

  hasParents() {
    return false; // No hierarchical relationships
  }

  hasAnyDisplays(languages) {
    const langs = this._ensureLanguages(languages);
    if (this._hasAnySupplementDisplays(langs)) {
      return true;
    }
    return super.hasAnyDisplays(langs);
  }

  // Core concept methods
  async code(code) {
    
    const ctxt = await this.#ensureContext(code);
    return ctxt ? ctxt.code : null;
  }

  async display(code) {
    
    const ctxt = await this.#ensureContext(code);
    if (!ctxt) {
      return null;
    }
    if (ctxt.display && this.opContext.langs.isEnglishOrNothing()) {
      return ctxt.display.trim();
    }
    let disp = this._displayFromSupplements(ctxt.code);
    if (disp) {
      return disp;
    }
    return ctxt.display ? ctxt.display.trim() : '';
  }

  async definition(code) {
    
    await this.#ensureContext(code);
    return null; // No definitions provided
  }

  async isAbstract(code) {
    await this.#ensureContext(code);
    return false; // No abstract concepts
  }

  async isInactive(code) {
    await this.#ensureContext(code);
    return false; // No inactive concepts
  }

  async isDeprecated(code) {
    await this.#ensureContext(code);
    return false; // No deprecated concepts
  }

  async designations(code, displays) {
    
    const ctxt = await this.#ensureContext(code);
    if (ctxt != null) {
      // Add main display
      if (ctxt.display) {
        displays.addDesignation(true, 'active', 'en', CodeSystem.makeUseForDisplay(), ctxt.display.trim());
      }
      // Add other descriptions
      ctxt.others.forEach(other => {
        if (other && other.trim()) {
          displays.addDesignation(false, 'active', 'en', CodeSystem.makeUseForDisplay(), other.trim());
        }
      });
      this._listSupplementDesignations(ctxt.code, displays);
    }
  }

  async #ensureContext(code) {
    if (!code) {
      return code;
    }
    if (typeof code === 'string') {
      const ctxt = await this.locate(code);
      if (!ctxt.context) {
        throw new Error(ctxt.message);
      } else {
        return ctxt.context;
      }
    }
    if (code instanceof UniiConcept) {
      return code;
    }
    throw new Error("Unknown Type at #ensureContext: " + (typeof code));
  }

  // Database helper methods
  async #getVersion() {
    const row = await this.db.get('SELECT Version FROM UniiVersion');
    return row ? row.Version : 'unknown';
  }

  async #getTotalCount() {
    const row = await this.db.get('SELECT COUNT(*) as count FROM Unii');
    return row.count;
  }

  // Lookup methods
  async locate(code) {

    assert(!code || typeof code === 'string', 'code must be string');
    if (!code) return { context: null, message: 'Empty code' };

    // First query: get main concept
    const row = await this.db.get('SELECT UniiKey, Display FROM Unii WHERE Code = ?', [code]);
    if (!row) {
      return { context: null, message: this.opContext.i18n.translate('UNII_CODE_NOT_FOUND', this.opContext.langs, [code]) };
    }

    const concept = new UniiConcept(code, row.Display);
    const uniiKey = row.UniiKey;

    // Second query: get all descriptions
    const rows = await this.db.all('SELECT Display FROM UniiDesc WHERE UniiKey = ?', [uniiKey]);

    // Add unique descriptions to others array
    rows.forEach(descRow => {
      const desc = descRow.Display;
      if (desc && desc.trim() && !concept.others.includes(desc.trim())) {
        concept.others.push(desc.trim());
      }
    });

    return { context: concept, message: undefined };
  }

  versionAlgorithm() {
    return 'date';
  }

  // Iterator methods: UNII has no hierarchy, so only the whole code system can be walked (#487)
  async iterator(context) {
    if (context) {
      await this.#ensureContext(context);
      return new UniiIteratorContext(0);
    }
    return new UniiIteratorContext(await this.totalCount());
  }

  async nextContext(iteratorContext) {
    if (!iteratorContext) {
      return null;
    }
    if (iteratorContext.buffer.length === 0 && !iteratorContext.done) {
      await this.#readBatch(iteratorContext);
    }
    return iteratorContext.buffer.length > 0 ? iteratorContext.buffer.shift() : null;
  }

  async #readBatch(iteratorContext) {
    const rows = await this.db.all('SELECT UniiKey, Code, Display FROM Unii WHERE UniiKey > ? ORDER BY UniiKey LIMIT ?',
      [iteratorContext.lastKey, ITERATOR_BATCH]);
    if (rows.length < ITERATOR_BATCH) {
      iteratorContext.done = true;
    }
    if (rows.length === 0) {
      return;
    }
    const first = rows[0].UniiKey;
    const last = rows[rows.length - 1].UniiKey;
    iteratorContext.lastKey = last;
    const byKey = new Map();
    for (const row of rows) {
      const concept = new UniiConcept(row.Code, row.Display);
      byKey.set(row.UniiKey, concept);
      iteratorContext.buffer.push(concept);
    }
    // the other descriptions, as locate() gives them
    const descs = await this.db.all('SELECT UniiKey, Display FROM UniiDesc WHERE UniiKey BETWEEN ? AND ? ORDER BY UniiDescKey',
      [first, last]);
    for (const row of descs) {
      const concept = byKey.get(row.UniiKey);
      const desc = row.Display ? row.Display.trim() : '';
      if (concept && desc && !concept.others.includes(desc)) {
        concept.others.push(desc);
      }
    }
  }
}

class UniiServicesFactory extends CodeSystemFactoryProvider {
  /**
   * @param {Object} [options] - {readOnly: true} in a tx-worker (cluster.md): the file is
   *   the master's; this process opens it read-only
   */
  constructor(i18n, dbPath, options = {}) {
    super(i18n);
    this.dbPath = dbPath;
    this.readOnly = !!options.readOnly;
    this._pool = null;
    this.uses = 0;
    this._version = null;
    this._count = null;
  }

  async load() {
    const db = new SqliteDatabase(this.dbPath, { readOnly: this.readOnly });
    try {
      const row = db.get('SELECT Version FROM UniiVersion');
      this._version = row ? row.Version : 'unknown';
      this._count = db.get('SELECT COUNT(*) as count FROM Unii').count;
    } finally {
      db.close();
    }
  }

  defaultVersion() {
    return 'unknown';
  }

  system() {
    return 'http://fdasis.nlm.nih.gov'; // UNII system URI
  }

  version() {
    return this._version;
  }

  #pool() {
    if (!this._pool || this._pool.closed) {
      this._pool = new SqliteWorkerPool(this.dbPath, { size: 1, readOnly: this.readOnly });
    }
    return this._pool;
  }

  build(opContext, supplements) {
    this.uses++;

    return new UniiServices(opContext, supplements, this.#pool(), this._version, false, this._count);
  }

  async close() {
    const pool = this._pool;
    this._pool = null;
    if (pool && !pool.closed) {
      await pool.close();
    }
  }

  // eslint-disable-next-line no-unused-vars
  async buildKnownValueSet(url, version) {
    return null;
  }

  useCount() {
    return this.uses;
  }

  recordUse() {
    this.uses++;
  }
  name() {
    return 'UNII Codes';
  }

  id() {
    return "unii";
  }

}

module.exports = {
  UniiServices,
  UniiServicesFactory,
  UniiConcept,
  UniiIteratorContext
};