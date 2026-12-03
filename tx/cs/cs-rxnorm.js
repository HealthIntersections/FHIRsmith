const sqlite3 = require('sqlite3').verbose();
const assert = require('assert');
const { CodeSystem } = require('../library/codesystem');
const { CodeSystemFactoryProvider } = require('./cs-api');
const { BaseCSServices } = require('./cs-base');
const {validateArrayParameter, formatDateMMDDYYYY} = require("../../library/utils/utilities");
const Logger = require("../../library/server/logger");
const { guarded } = require('../library/sqlite-utilities');
const { Issue } = require('../library/operation-outcome');

// Context for RxNorm concepts
class RxNormConcept {
  constructor(code, display) {
    this.code = code;
    this.display = display;
    this.others = []; // Array of alternative displays (SY terms, etc.)
    this.archived = false;
    this.suppress = null; // SUPPRESS of the display atom, when known: N, E, O (obsolete) or Y
  }

  get obsolete() {
    return this.suppress === 'O';
  }
}

// Which RXNORM atom gives a concept its display: the atom with its main term type (IN, SCD,
// BN...), or failing that a prescribable name, an entry term, or a tall man synonym. SY atoms
// are never the display. As an SQL expression that is lowest for the best atom
const DISPLAY_RANK_SQL = `CASE TTY WHEN 'PSN' THEN 1 WHEN 'ET' THEN 2 WHEN 'TMSY' THEN 3 WHEN 'SY' THEN 4 ELSE 0 END`;
function displayRank(tty) {
  switch (tty) {
    case 'PSN': return 1;
    case 'ET': return 2;
    case 'TMSY': return 3;
    case 'SY': return 4;
    default: return 0;
  }
}

// RxNorm's own relationships are the only ones used, for now (filters and $lookup). RXNREL
// holds every source's (MTHSPL, VANDF...), and they are all imported
const RELATIONSHIP_SAB = 'RXNORM';

const { TEXT_INDEX_TABLE, isCurrentTextIndex } = require('../importers/rxnorm-text-index');
const { TextQuery, bestRanks } = require('../library/text-match');

// indexes the provider needs beyond what older imports made (see also import-rxnorm.module.js)
const RXNORM_LOAD_INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_rxnstems_cui_stem ON RXNSTEMS(CUI, stem)',
  'CREATE INDEX IF NOT EXISTS idx_rxnrel_rxcui2 ON RXNREL(RXCUI2, SAB)',
  'CREATE INDEX IF NOT EXISTS idx_rxnrel_rela_rxcui1 ON RXNREL(RELA, RXCUI1)',
  'CREATE INDEX IF NOT EXISTS idx_rxnrel_rela_rxaui1 ON RXNREL(RELA, RXAUI1)',
  'CREATE INDEX IF NOT EXISTS idx_rxnsty_rxcui ON RXNSTY(RXCUI)',
  // locate() looks an unknown code up in the archive; without this, each miss scans the table
  'CREATE INDEX IF NOT EXISTS idx_rxnatomarchive_rxcui_sab ON RXNATOMARCHIVE(RXCUI, SAB)'
];

// Filter holder for query building and iteration
/**
 * How many codes an RxNorm (or NCI) code system remembers locating, found or not. A page that
 * shows a value set's codes checks each one (Provider.resolveCodes), and an RxNorm value set
 * can list thousands, many of them not current - each of those two queries, one into the
 * archive. The same value sets are viewed again and again, so the answers are kept: a loaded
 * release does not change, so they never go stale, and they go when the factory does.
 * Each entry is a concept with its displays, a few hundred bytes.
 */
const LOCATED_CACHE_SIZE = 20000;

/**
 * The codes a code system has located, least recently used first: Map keeps insertion order,
 * and a hit is moved to the end. null is a code that isn't there.
 */
class LocatedCache {
  constructor(size) {
    this.size = size;
    this.map = new Map();
  }

  /** the concept, null if the code isn't there, or undefined if not known */
  get(code) {
    const value = this.map.get(code);
    if (value !== undefined) {
      this.map.delete(code);
      this.map.set(code, value);
    }
    return value;
  }

  set(code, concept) {
    this.map.delete(code);
    this.map.set(code, concept);
    if (this.map.size > this.size) {
      this.map.delete(this.map.keys().next().value);
    }
  }
}

class RxNormFilterHolder {
  constructor() {
    this.sql = '';
    this.text = false; // Whether this is a text search filter
    this.params = {}; // Parameters for the SQL query
    this.cursor = 0;
    this.results = null; // Will hold query results for iteration
    this.executed = false;
  }
}

// Filter preparation context
class RxNormPrep {
  constructor() {
    this.filters = [];
  }
}

// Iterator context
class RxNormIteratorContext {
  /**
   * @param {string|null} query - the SQL that produces the rows, or null for an iterator with no rows
   * @param {object} params - the query parameters
   * @param {number} [total] - the number of rows the query will return, if known. The expander
   *   reads it to refuse an over-limit whole-code-system expansion before it is materialised
   */
  constructor(query, params = {}, total = undefined) {
    this.query = query;
    this.params = params;
    this.cursor = 0;
    if (query) {
      this.results = null;
      this.executed = false;
      this.total = total;
    } else {
      // nothing to run: an empty statement isn't a no-op in node-sqlite3, it fails with
      // "SQLITE_MISUSE: not an error"
      this.results = [];
      this.executed = true;
      this.total = 0;
    }
  }

  more() {
    return this.cursor < (this.results ? this.results.length : 0);
  }

  next() {
    this.cursor++;
  }
}

class RxNormServices extends BaseCSServices {
  constructor(opContext, supplements, db, sharedData, isNCI = false) {
    super(opContext, supplements);
    this.db = db;
    this.isNCI = isNCI;

    // Shared data from factory
    this.dbVersion = sharedData.version;
    this.rels = sharedData.rels;
    this.reltypes = sharedData.reltypes;
    this.totalCodeCount = sharedData.totalCodeCount;
    this._sharedData = sharedData; // (countAllCodes keeps its count there)
    this.textIndex = !!sharedData.textIndex;
    this.located = sharedData.located || null;
  }

  close() {
    this.closeDb();
  }

  // Metadata methods
  system() {
    return this.isNCI ? 'http://ncimeta.nci.nih.gov' : 'http://www.nlm.nih.gov/research/umls/rxnorm';
  }

  version() {
    return this.dbVersion;
  }

  description() {
    return this.isNCI ? 'NCI Metathesaurus' : 'RxNorm';
  }

  name() {
    return this.isNCI ? 'NCI' : 'RxNorm';
  }

  async totalCount() {
    return this.totalCodeCount;
  }

  /**
   * count=0 of all of RxNorm: the concepts iterator(null) walks (archived ones aren't among them),
   * but the obsolete ones - those whose display atom is suppressed (SUPPRESS = O, as #isObsolete
   * picks it). One query, counted once and kept with the shared data
   */
  async countAllCodes(excludeInactive) {
    if (!excludeInactive) {
      return this.totalCodeCount;
    }
    if (this._sharedData.activeCodeCount == null) {
      const cf = this.getCodeField();
      const row = await this.#dbGet(
        `SELECT COUNT(*) AS n FROM (SELECT SUPPRESS, MIN(${DISPLAY_RANK_SQL}) AS rnk FROM rxnconso ` +
        `WHERE SAB = ? AND TTY <> 'SY' GROUP BY ${cf}) WHERE SUPPRESS IS NOT 'O'`, [this.getSAB()]);
      this._sharedData.activeCodeCount = row ? row.n : 0;
    }
    return this._sharedData.activeCodeCount;
  }

  getSAB() {
    return this.isNCI ? 'NCI' : 'RXNORM';
  }

  getCodeField() {
    return this.isNCI ? 'SCUI' : 'RXCUI';
  }

  hasParents() {
    return true; // RxNorm has relationships
  }

  // Core concept methods
  async code(context) {
    
    const ctxt = await this.#ensureContext(context);
    return ctxt ? ctxt.code : null;
  }

  async display(context) {
    
    const ctxt = await this.#ensureContext(context);
    if (!ctxt) {
      return null;
    }

    // Check supplements first
    let disp = this._displayFromSupplements(ctxt.code);
    if (disp) {
      return disp;
    }

    return ctxt.display || '';
  }

  async definition(context) {
    await this.#ensureContext(context);
    return null; // RxNorm doesn't provide definitions
  }

  async isAbstract(context) {
    await this.#ensureContext(context);

    return false; // RxNorm codes are not abstract
  }

  async getStatus(context) {

    const ctxt = await this.#ensureContext(context);

    if (ctxt && ctxt.archived) {
      return 'archived';
    }
    return (await this.#isObsolete(ctxt)) ? 'obsolete' : null;
  }

  async isInactive(context) {
    
    const ctxt = await this.#ensureContext(context);

    if (ctxt && ctxt.archived) {
      return true;
    }
    return this.#isObsolete(ctxt);
  }

  /**
   * A concept is obsolete (inactive) when its display atom is: SUPPRESS = O
   * @private
   */
  async #isObsolete(ctxt) {
    if (!ctxt) {
      return false;
    }
    if (ctxt.suppress == null) {
      const row = await this.#dbGet(
        `SELECT SUPPRESS, MIN(${DISPLAY_RANK_SQL}) AS rnk FROM rxnconso WHERE ${this.getCodeField()} = ? AND SAB = ? AND TTY <> 'SY'`,
        [ctxt.code, this.getSAB()]);
      ctxt.suppress = row && row.SUPPRESS ? row.SUPPRESS : 'N';
    }
    return ctxt.obsolete;
  }

  async isDeprecated(context) {
    
    const ctxt = await this.#ensureContext(context);
    return ctxt ? ctxt.archived : false;
  }

  async designations(context, displays) {
    
    const ctxt = await this.#ensureContext(context);

    if (ctxt) {
      // Add main display
      displays.addDesignation(true, 'active', 'en-US', CodeSystem.makeUseForDisplay(), ctxt.display);

      // Add other displays
      for (const other of ctxt.others) {
        displays.addDesignation(false, 'active', 'en-US', null, other);
      }

      // Add supplement designations
      this._listSupplementDesignations(ctxt.code, displays);
    }
  }

  async #ensureContext(context) {
    if (!context) {
      return null;
    }
    if (typeof context === 'string') {
      const ctxt = await this.locate(context);
      if (!ctxt.context) {
        throw new Error(ctxt.message);
      } else {
        return ctxt.context;
      }
    }
    if (context instanceof RxNormConcept) {
      return context;
    }
    throw new Error("Unknown Type at #ensureContext: " + (typeof context));
  }

  // Lookup methods
  async locate(code) {
    
    assert(!code || typeof code === 'string', 'code must be string');
    if (!code) return { context: null, message: 'Empty code' };

    // Concepts in the cache are shared between requests: what is filled in on one later
    // (its SUPPRESS, by #isObsolete) is the same whoever fills it in
    const known = this.located ? this.located.get(code) : undefined;
    if (known !== undefined) {
      return { context: known, message: known ? null : undefined };
    }
    const result = await this.#locateInDb(code);
    if (this.located) {
      this.located.set(code, result.context);
    }
    return result;
  }

  #locateInDb(code) {
    return new Promise((resolve, reject) => {
      let sql = `SELECT STR, TTY, SUPPRESS FROM rxnconso WHERE ${this.getCodeField()} = ? AND SAB = ?`;

      this.db.all(sql, [code, this.getSAB()], guarded(reject, (err, rows) => {
        if (err) {
          reject(err);
          return;
        }

        if (rows.length === 0) {
          // Try archive
          sql = `SELECT STR, TTY FROM RXNATOMARCHIVE WHERE ${this.getCodeField()} = ? AND SAB = ?`;
          this.db.all(sql, [code, this.getSAB()], guarded(reject, (err, archiveRows) => {
            if (err) {
              reject(err);
              return;
            }

            if (archiveRows.length === 0) {
              resolve({ context: null, message: undefined});
              return;
            }

            const concept = this.#createConceptFromRows(code, archiveRows, true);
            resolve({ context: concept, message: null });
          }));
        } else {
          const concept = this.#createConceptFromRows(code, rows, false);
          resolve({ context: concept, message: null });
        }
      }));
    });
  }

  #createConceptFromRows(code, rows, archived) {
    const concept = new RxNormConcept(code);
    concept.archived = archived;

    // the display is the best ranked atom (see DISPLAY_RANK_SQL), the rest are other names
    let best = null;
    for (const row of rows) {
      if (row.TTY !== 'SY' && (!best || displayRank(row.TTY) < displayRank(best.TTY))) {
        best = row;
      }
    }
    if (best) {
      concept.display = best.STR.trim();
      if (!archived) {
        concept.suppress = best.SUPPRESS || 'N';
      }
    }
    for (const row of rows) {
      const str = row.STR.trim();
      if (row !== best && str !== concept.display && !concept.others.includes(str)) {
        concept.others.push(str);
      }
    }

    return concept;
  }

  /**
   * The query for a set of concepts: one row per concept, with its display, whatever atoms
   * the conditions matched on. Every condition is about the concept (its code), not the atom
   * @param {string} conditions - SQL 'AND ...' conditions on rxnconso.<code field>
   * @param {string} [from] - more tables to join (the text search stems)
   * @returns {string}
   * @private
   */
  #conceptQuery(conditions, from = '') {
    const cf = this.getCodeField();
    return `SELECT rxnconso.${cf} AS ${cf}, STR, SUPPRESS, MIN(${DISPLAY_RANK_SQL}) AS rnk FROM rxnconso${from} ` +
      `WHERE SAB = $sab AND TTY <> 'SY' ${conditions} GROUP BY rxnconso.${cf}`;
  }

  #conceptFromRow(row) {
    const concept = new RxNormConcept(row[this.getCodeField()], row.STR);
    concept.suppress = row.SUPPRESS || 'N';
    return concept;
  }

  #dbGet(sql, params) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
    });
  }

  #dbAll(sql, params) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
    });
  }

  // Iterator methods
  async iterator(context) {
    

    if (!context) {
      // Iterate all codes
      const query = this.#conceptQuery('') + ` ORDER BY rxnconso.${this.getCodeField()}`;
      return new RxNormIteratorContext(query, { sab: this.getSAB() }, this.totalCodeCount);
    } else {
      // No hierarchical iteration for specific contexts in this implementation. The expander
      // asks every concept for its children (includeCodeAndDescendants), so this has to be an
      // iterator with no rows - not one with an empty query, which sqlite rejects
      return new RxNormIteratorContext(null, {});
    }
  }

  async nextContext(iteratorContext) {
    

    if (!iteratorContext.executed) {
      await this.#executeIterator(iteratorContext);
    }

    if (!iteratorContext.more()) {
      return null;
    }

    const row = iteratorContext.results[iteratorContext.cursor];
    iteratorContext.next();

    return this.#conceptFromRow(row);
  }

  async #executeIterator(iteratorContext) {
    return new Promise((resolve, reject) => {
      this.db.all(iteratorContext.query, Object.values(iteratorContext.params), (err, rows) => {
        if (err) {
          reject(err);
        } else {
          iteratorContext.results = rows;
          iteratorContext.executed = true;
          resolve();
        }
      });
    });
  }

  // Filter support
  //
  // Every filter is a condition on the concept (rxnconso.<code field> IN ...), not on the atom,
  // so a concept with several atoms (SCD + PSN + TMSY...) is one result, whichever atoms matched.
  // Filters in one include are ANDed. TTY, STY, SAB, concept (or code), and the relationships
  // (REL or RELA, with CUI: or AUI: values) all take = or in; in is the union

  /**
   * @returns {string[]} the values of an = or in filter
   * @private
   */
  static #filterValues(op, value) {
    if (op === 'in') {
      return (value || '').split(',').map(v => v.trim()).filter(v => v);
    }
    return value ? [value.trim()] : [];
  }

  static #isRelValue(v) {
    return v.startsWith('CUI:') || v.startsWith('AUI:');
  }

  async doesFilter(prop, op, value) {
    if (!['=', 'in'].includes(op)) {
      return false;
    }
    const values = RxNormServices.#filterValues(op, value);
    if (values.length === 0) {
      return false;
    }
    const propUC = prop.toUpperCase();
    if (['TTY', 'STY', 'SAB'].includes(propUC) || prop === 'concept' || prop === 'code') {
      return true;
    }
    if (this.rels.includes(prop) || this.reltypes.includes(prop)) {
      return values.every(v => RxNormServices.#isRelValue(v));
    }
    return false;
  }

  // eslint-disable-next-line no-unused-vars
  async getPrepContext(iterate) {
    return new RxNormPrep();
  }

  async filter(filterContext, forIteration, prop, op, value) {
    const filter = new RxNormFilterHolder();
    const propUC = prop.toUpperCase();
    const cf = this.getCodeField();
    const values = ['=', 'in'].includes(op) ? RxNormServices.#filterValues(op, value) : [];
    // each filter gets its own parameter names, so two filters of the same kind in one
    // include don't overwrite each other's values (or the SAB the whole query is about)
    const pfx = `f${filterContext.filters.length}_`;
    const params = {};
    const list = (name, vals) => vals.map((v, i) => {
      params[`${pfx}${name}${i}`] = v;
      return `$${pfx}${name}${i}`;
    }).join(', ');

    let sql = '';
    if (values.length > 0) {
      if (propUC === 'TTY') {
        sql = `AND rxnconso.${cf} IN (SELECT ${cf} FROM rxnconso WHERE SAB = $sab AND TTY IN (${list('tty', values)}))`;
      } else if (propUC === 'STY') {
        sql = `AND rxnconso.${cf} IN (SELECT RXCUI FROM rxnsty WHERE TUI IN (${list('sty', values)}))`;
      } else if (propUC === 'SAB') {
        sql = `AND rxnconso.${cf} IN (SELECT ${cf} FROM rxnconso WHERE SAB IN (${list('sab', values)}))`;
      } else if (prop === 'concept' || prop === 'code') {
        sql = `AND rxnconso.${cf} IN (${list('code', values)})`;
      } else if ((this.rels.includes(prop) || this.reltypes.includes(prop)) && values.every(v => RxNormServices.#isRelValue(v))) {
        // RXNREL rows read 'RXCUI2 <RELA> RXCUI1': has_ingredient = CUI:161 is the concepts
        // that have acetaminophen as an ingredient. Concept-level rows: RxNorm's own (SAB=RXNORM)
        const field = this.rels.includes(prop) ? 'REL' : 'RELA';
        params[`${pfx}rel`] = prop;
        const cuis = values.filter(v => v.startsWith('CUI:')).map(v => v.substring(4));
        const auis = values.filter(v => v.startsWith('AUI:')).map(v => v.substring(4));
        const targets = [];
        if (cuis.length > 0) {
          params[`${pfx}rsab`] = RELATIONSHIP_SAB;
          targets.push(`rxnconso.${cf} IN (SELECT RXCUI2 FROM rxnrel WHERE ${field} = $${pfx}rel AND SAB = $${pfx}rsab AND RXCUI1 IN (${list('cui', cuis)}))`);
        }
        if (auis.length > 0) {
          // Atom-level rows leave RXCUI2 empty, and most come from other sources (MMSL, MTHSPL...):
          // the target atom's concept comes from rxnconso, and every source's rows count
          targets.push(`rxnconso.${cf} IN (SELECT ${cf} FROM rxnconso WHERE RXAUI IN (SELECT RXAUI2 FROM rxnrel WHERE ${field} = $${pfx}rel AND RXAUI1 IN (${list('aui', auis)})))`);
        }
        sql = `AND (${targets.join(' OR ')})`;
      }
    }

    if (!sql) {
      throw new Issue('error', 'not-supported', null, 'FILTER_NOT_UNDERSTOOD',
        this.opContext.i18n.translate('FILTER_NOT_UNDERSTOOD', this.opContext.langs, [prop, op, value]), 'vs-invalid', 422);
    }

    filter.sql = sql;
    filter.params = params;
    filterContext.filters.push(filter);
  }

  /**
   * Whether RXNSTEMS can hold this stem at all.
   *
   * The importer only stems words that are longer than two characters and start with a
   * letter (see extractWords), so the table has nothing that begins with a digit. Every
   * token of a search is ANDed, so a token the table cannot hold takes the whole search
   * to nothing: "acetaminophen" found thousands of codes while "acetaminophen 500" found
   * none, which is not a result anyone would expect from adding a dose.
   * @private
   */
  #stemIsIndexed(stem) {
    return stem.length > 2 && /^[a-z]/.test(stem);
  }

  /**
   * A text filter matches, by the rules every provider's search follows (text-match.js), the
   * concepts with a name (any of their RxNorm names) that has every word of the filter, and those
   * whose code starts with it. Searched in RXNTEXT (rxnorm-text-index.js); a database made before
   * it, in RXNSTEMS, as before
   */
  async searchFilter(filterContext, filter, sort) {
    if (this.textIndex && filter) {
      return this.#textSearchFilter(filterContext, filter);
    }

    if (!filter || !filter.stems || filter.stems.length === 0) {
      throw new Error('Invalid search filter');
    }

    for (let i = 0; i < filter.stems.length; i++) {
      const stem = filter.stems[i];
      const rxnormFilter = new RxNormFilterHolder();
      if (this.#stemIsIndexed(stem)) {
        rxnormFilter.text = true;
        rxnormFilter.sql = ` AND (${this.getCodeField()} = s${i}.CUI AND s${i}.stem LIKE $stem${i})`;
        rxnormFilter.params[`stem${i}`] = stem + '%';
      } else {
        // Not in the stem table, so match the token against the text itself. Left as a
        // plain (non-text) filter so that executeFilters does not join RXNSTEMS for it.
        // Unindexed, but it only ever narrows concepts the other tokens have already found,
        // and the tokens are alphanumeric, so there are no LIKE wildcards to escape. Any of
        // the concept's RxNorm names can match, as for the stems
        const cf = this.getCodeField();
        rxnormFilter.sql = ` AND EXISTS (SELECT 1 FROM rxnconso t WHERE t.${cf} = rxnconso.${cf} AND t.SAB = $sab AND t.STR LIKE $text${i})`;
        rxnormFilter.params[`text${i}`] = '%' + ((filter.words && filter.words[i]) || stem) + '%';
      }

      filterContext.filters.push(rxnormFilter);
    }
    if (sort) {
      // TODO
    }
  }

  #textSearchFilter(filterContext, filter) {
    const query = filter.query || new TextQuery(filter.filter || (filter.stems || []).join(' '));
    const cf = this.getCodeField();
    const n = filterContext.filters.length; // parameter names of their own
    const rxnormFilter = new RxNormFilterHolder();
    const conds = [];
    const fts = query.ftsQuery('en');
    if (fts) {
      conds.push(`rxnconso.${cf} IN (SELECT cui FROM ${TEXT_INDEX_TABLE} WHERE ${TEXT_INDEX_TABLE} MATCH $text${n})`);
      rxnormFilter.params[`text${n}`] = fts;
    }
    query.codeRanges(filter.filter).forEach(([low, high], i) => {
      conds.push(`(rxnconso.${cf} >= $codeLow${n}_${i} AND rxnconso.${cf} < $codeHigh${n}_${i})`);
      rxnormFilter.params[`codeLow${n}_${i}`] = low;
      rxnormFilter.params[`codeHigh${n}_${i}`] = high;
    });
    rxnormFilter.sql = conds.length > 0 ? ` AND (${conds.join(' OR ')})` : ' AND 1 = 0';
    // the matches are ranked once they are read (#rank)
    rxnormFilter.ranking = { query, fts };
    filterContext.filters.push(rxnormFilter);
  }

  /**
   * Put a text filter's matches in order: the best match first (TextQuery.nameRank of the
   * concept's best matching name, or codeRank of its code), then as they were
   */
  async #rank(filter) {
    const { query, fts } = filter.ranking;
    const cf = this.getCodeField();
    const ranks = fts ? await bestRanks(query, 'en',
      await this.#dbAll(`SELECT cui AS key, words AS name FROM ${TEXT_INDEX_TABLE} WHERE ${TEXT_INDEX_TABLE} MATCH ?`, [fts])) : new Map();
    const rankOf = (row) => Math.max(ranks.get(row[cf]) ?? 0, query.codeRank(row[cf]));
    const ranked = filter.results.map((row, i) => ({ row, i, rank: rankOf(row) }));
    ranked.sort((a, b) => (b.rank - a.rank) || (a.i - b.i));
    filter.results = ranked.map(e => e.row);
  }

  async executeFilters(filterContext) {
    

    if (filterContext.filters.length === 0) {
      return [];
    }

    // Build the complete query
    let sql1 = '';
    let sql2 = 'FROM rxnconso';
    let allParams = {};

    let stemIndex = 0;

    // Add non-text filters first
    for (const filter of filterContext.filters) {
      if (!filter.text) {
        sql1 += ' ' + filter.sql;
        Object.assign(allParams, filter.params);
      }
    }

    // Add text search joins and filters. Each one is renumbered to its position among the
    // text filters, which is not its position among the filters - searchFilter leaves gaps
    // where a token went to a plain STR match instead. The alias, the placeholder and the
    // parameter key all carry that number and have to move together: renaming the key but
    // not the placeholder leaves the query asking for a parameter that is not there.
    for (const filter of filterContext.filters) {
      if (filter.text) {
        sql2 += `, rxnstems as s${stemIndex}`;
        const stemSql = filter.sql
          .replace(/\bs\d+\./g, `s${stemIndex}.`)
          .replace(/\$stem\d+/g, `$stem${stemIndex}`);
        sql1 += ' ' + stemSql;

        for (const [key, value] of Object.entries(filter.params)) {
          allParams[key.replace(/\d+$/, stemIndex.toString())] = value;
        }
        stemIndex++;
      }
    }

    allParams.sab = this.getSAB();

    // Create a single filter holder with the combined query
    const combinedFilter = new RxNormFilterHolder();
    combinedFilter.conditions = sql1;
    combinedFilter.from = sql2.substring('FROM rxnconso'.length);
    combinedFilter.sql = this.#conceptQuery(sql1, combinedFilter.from);
    combinedFilter.params = allParams;
    combinedFilter.ranking = filterContext.filters.find(f => f.ranking)?.ranking ?? null;

    return [combinedFilter];
  }

  async filterSize(filterContext, set) {
    if (!set.executed) {
      await this.#executeFilter(set);
    }

    return set.results ? set.results.length : 0;
  }

  async filterMore(filterContext, set) {
    if (!set.executed) {
      await this.#executeFilter(set);
    }

    return set.cursor < (set.results ? set.results.length : 0);
  }

  async filterConcept(filterContext, set) {
    if (!set.executed) {
      await this.#executeFilter(set);
    }

    if (set.cursor >= set.results.length) {
      return null;
    }

    const row = set.results[set.cursor];
    set.cursor++;
    return this.#conceptFromRow(row);
  }

  async filterLocate(filterContext, set, code) {
    const cf = this.getCodeField();
    const sql = this.#conceptQuery((set.conditions || '') + ` AND rxnconso.${cf} = $code`, set.from || '');
    const params = { ...set.params, code };
    const row = await this.#dbGet(sql, this.#buildParamArray(sql, params));
    return row ? this.#conceptFromRow(row) : null;
  }

  async filterCheck(filterContext, set, concept) {
    if (!(concept instanceof RxNormConcept)) {
      return false;
    }

    // a filter that has already been run (an expansion, or a value set whose filter results are
    // kept between requests) answers from its rows. One that hasn't is not run just to check one
    // code: tty = SCD alone is 40,000 rows, all turned into objects on the event loop, and a
    // client that sends its value sets as tx-resource has every filter run again on every request
    // (tx.fhir.org, 2026-11-23). Asking the database about the one code costs a few ms, off the
    // event loop
    if (!set.executed) {
      return (await this.filterLocate(filterContext, set, concept.code)) !== null;
    }
    if (!set.codes) {
      set.codes = new Set(set.results.map(row => row[this.getCodeField()]));
    }
    return set.codes.has(concept.code);
  }

  async #executeFilter(filter) {
    const rows = await new Promise((resolve, reject) => {
      const paramArray = this.#buildParamArray(filter.sql, filter.params);
      this.db.all(filter.sql, paramArray, (err, rows) => err ? reject(err) : resolve(rows));
    });
    filter.results = rows;
    if (filter.ranking) {
      await this.#rank(filter);
    }
    filter.executed = true;
  }

  // Helper method to build parameter arrays for sqlite3
  #buildParamArray(sql, params) {
    const paramArray = [];
    const paramOrder = [];

    // Extract parameter names from SQL in order
    const paramMatches = sql.match(/\$\w+/g) || [];
    paramMatches.forEach(match => {
      const paramName = match.substring(1); // Remove $
      if (!paramOrder.includes(paramName)) {
        paramOrder.push(paramName);
      }
    });

    // Build array in correct order
    paramOrder.forEach(paramName => {
      if (Object.prototype.hasOwnProperty.call(params, paramName)) {
        paramArray.push(params[paramName]);
      }
    });

    return paramArray;
  }

  // Subsumption: RxNorm codes have no subsumption relationships (no hierarchy), so two codes
  // that both exist are not-subsumed (the caller deals with equal codes: equivalent)
  async subsumesTest(codeA, codeB) {
    await this.#ensureContext(codeA);
    await this.#ensureContext(codeB);
    return 'not-subsumed';
  }

  /**
   * For $closure (see CodeSystemProvider.ancestorsOf): RxNorm has no hierarchy here -
   * subsumesTest answers not-subsumed for any two known codes - so a known code sits under
   * nothing. One locate per concept instead of two per pair; an unknown code gets null, and
   * $closure then reports it through subsumesTest as before.
   *
   * @param {string|Object} code
   * @returns {Promise<Set<string>|null>}
   */
  async ancestorsOf(code) {
    const ctxt = typeof code === 'string' ? (await this.locate(code)).context : code;
    return ctxt ? new Set() : null;
  }

  /**
   * The concept's properties for $expand: built by extendLookup, so that an expansion reports
   * the same properties $lookup does (see CodeSystemProvider._propertiesFromLookup)
   */
  async properties(context, names) {
    return this._propertiesFromLookup(context, names);
  }

  // Extension for lookup operation
  //
  // TTY, STY and SAB are returned unless other properties are asked for; the relationships
  // (one property per REL/RELA, valued with the bare RXCUI of the other concept, RxNorm's
  // own relationships only) only when asked for, by name or with *
  async extendLookup(ctxt, props, params) {
    validateArrayParameter(props, 'props', String);
    validateArrayParameter(params, 'params', Object);

    if (typeof ctxt === 'string') {
      const located = await this.locate(ctxt);
      if (!located.context) {
        throw new Error(located.message);
      }
      ctxt = located.context;
    }

    if (!(ctxt instanceof RxNormConcept)) {
      throw new Error('Invalid context for RxNorm lookup');
    }
    if (ctxt.archived) {
      return;
    }

    const cf = this.getCodeField();
    if (this._hasProp(props, 'TTY', true)) {
      const rows = await this.#dbAll(`SELECT DISTINCT TTY FROM rxnconso WHERE ${cf} = ? AND SAB = ? ORDER BY TTY`, [ctxt.code, this.getSAB()]);
      for (const row of rows) {
        this._addCodeProperty(params, 'property', 'TTY', row.TTY);
      }
    }
    if (this._hasProp(props, 'STY', true)) {
      const rows = await this.#dbAll('SELECT DISTINCT TUI FROM rxnsty WHERE RXCUI = ? ORDER BY TUI', [ctxt.code]);
      for (const row of rows) {
        this._addCodeProperty(params, 'property', 'STY', row.TUI);
      }
    }
    if (this._hasProp(props, 'SAB', true)) {
      const rows = await this.#dbAll(`SELECT DISTINCT SAB FROM rxnconso WHERE ${cf} = ? ORDER BY SAB`, [ctxt.code]);
      for (const row of rows) {
        this._addCodeProperty(params, 'property', 'SAB', row.SAB);
      }
    }
    if (props && props.length > 0) {
      const rows = await this.#dbAll(
        'SELECT DISTINCT REL, RELA, RXCUI1 FROM rxnrel WHERE RXCUI2 = ? AND SAB = ? ORDER BY RELA, REL, RXCUI1',
        [ctxt.code, RELATIONSHIP_SAB]);
      const seen = new Set();
      for (const row of rows) {
        const name = row.RELA || row.REL;
        const key = name + '|' + row.RXCUI1;
        if (name && row.RXCUI1 && !seen.has(key) && this._hasProp(props, name, false)) {
          seen.add(key);
          this._addCodeProperty(params, 'property', name, row.RXCUI1);
        }
      }
    }
  }

  versionAlgorithm() {
    return 'date';
  }
}

class RxNormTypeServicesFactory extends CodeSystemFactoryProvider {
  /**
   * @param {Object} [options] - {readOnly: true} in a tx-worker (cluster.md): the master
   *   makes the indexes; this process opens the file read-only
   */
  constructor(i18n, dbPath, isNCI = false, options = {}) {
    super(i18n);
    this.dbPath = dbPath;
    this.isNCI = isNCI;
    this.readOnly = !!options.readOnly;
    this._loaded = false;
    this._sharedData = null;
  }

  system() {
    return this.isNCI ? 'http://ncimeta.nci.nih.gov' : 'http://www.nlm.nih.gov/research/umls/rxnorm';
  }

  version() {
    return this._sharedData.version;
  }

  // eslint-disable-next-line no-unused-vars
  async buildKnownValueSet(url, version) {
    return null;
  }

  async #ensureLoaded() {
    if (!this._loaded) {
      await this.load();
    }
  }

  #open() {
    return this.readOnly ? new sqlite3.Database(this.dbPath, sqlite3.OPEN_READONLY) : new sqlite3.Database(this.dbPath);
  }

  async load() {
    const db = this.#open();

    try {
      // indexes the importer makes now, for databases imported before it did. A one-off cost
      // the first time an older database is loaded. A database that can't be written (read-only
      // file or mount) is used as it is: the indexes only make lookups faster. A tx-worker
      // leaves them to the master
      for (const sql of this.readOnly ? [] : RXNORM_LOAD_INDEXES) {
        await new Promise((resolve, reject) => {
          db.run(sql, guarded(reject, err => {
            if (err && /no such table: (main\.)?RXNSTEMS/i.test(err.message)) {
              resolve(); // a database with the text index (RXNTEXT) has no RXNSTEMS
            } else if (err && err.code === 'SQLITE_READONLY') {
              Logger.getInstance().child({module: 'tx-rxnorm'}).warn(`${this.dbPath} is read-only; lookups will be slower without: ${sql}`);
              resolve();
            } else if (err) {
              reject(err);
            } else {
              resolve();
            }
          }));
        });
      }

      this._sharedData = {
        version: '',
        rels: [],
        reltypes: [],
        totalCodeCount: 0,
        textIndex: false,
        located: new LocatedCache(LOCATED_CACHE_SIZE)
      };

      // the text index (rxnorm-text-index.js), or a database made before it, searched in RXNSTEMS
      this._sharedData.textIndex = await this.#checkTextIndex(db);

      // Load version
      this._sharedData.version = await this.#readVersion(db);

      // Load relationship types
      this._sharedData.rels = await this.#loadList(db, 'SELECT DISTINCT REL FROM RXNREL');

      // Load relationship attributes
      this._sharedData.reltypes = await this.#loadList(db, 'SELECT DISTINCT RELA FROM RXNREL');

      // Get total count
      const sab = this.isNCI ? 'NCI' : 'RXNORM';
      // concepts, not atoms
      this._sharedData.totalCodeCount = await this.#getCount(db, `SELECT COUNT(DISTINCT RXCUI) FROM rxnconso WHERE SAB = ? AND TTY <> 'SY'`, [sab]);

    } finally {
      db.close();
    }
    this._loaded = true;
  }

  /**
   * Whether the database has the current text index (RXNTEXT). One made before it is searched as
   * before, in RXNSTEMS, and says once that it can be brought up to date
   */
  async #checkTextIndex(db) {
    const row = await new Promise((resolve) => {
      db.get(`SELECT sql FROM sqlite_master WHERE name = '${TEXT_INDEX_TABLE}'`, [], (err, r) => resolve(err ? null : r));
    });
    const current = isCurrentTextIndex(row && row.sql);
    if (!current && !this.readOnly && !this.isNCI) {
      Logger.getInstance().child({module: 'tx-rxnorm'}).warn(
        `RxNorm: ${this.dbPath} has no text index (RXNTEXT), so a text filter matches as it did before, not as other code systems do. ` +
        `Bring it up to date, while the server isn't using the file: tx-import rxnorm upgrade-text-index -d ${this.dbPath}`);
    }
    return current;
  }

  /**
   * The RxNorm version (MMDDYYYY) from a database file name: the digits after the last '_',
   * less any '-suffix' and the extension. Accepts MMDDYYYY (rxnorm_03022026.db) and
   * YYYYMMDD (rxnorm_20261005-a.cache). Returns '??' if there's no date there.
   */
  static versionFromFileName(fileName) {
    let d = require('path').basename(fileName || '');
    if (d.includes('.')) {
      d = d.substring(0, d.indexOf('.'));
    }
    if (d.includes('_')) {
      d = d.substring(d.lastIndexOf('_') + 1);
    }
    if (d.includes('-')) {
      d = d.substring(0, d.indexOf('-'));
    }
    if (!/^\d{8}$/.test(d)) {
      return '??';
    }
    const validMonth = (m) => m >= 1 && m <= 12;
    if (validMonth(parseInt(d.substring(0, 2), 10))) {
      return d; // MMDDYYYY
    }
    if (validMonth(parseInt(d.substring(4, 6), 10))) {
      return d.substring(4, 6) + d.substring(6, 8) + d.substring(0, 4); // YYYYMMDD
    }
    return '??';
  }

  async #readVersion(db) {
    return new Promise((resolve, reject) => {
      db.get('SELECT version FROM RXNVer', guarded(reject, (err, row) => {
        if (err || !row) {
          // Fallback: no RXNVer table (the importer didn't write one before Nov 2026),
          // so take the release date from the file name, e.g. rxnorm_03022026.db or
          // rxnorm_20261005-a.cache. The version is MMDDYYYY, as RxNorm names its releases.
          resolve(RxNormTypeServicesFactory.versionFromFileName(this.dbPath));
        } else {
          resolve(row.version.toString());
        }
      }));
    });
  }

  async #loadList(db, sql) {
    return new Promise((resolve, reject) => {
      db.all(sql, guarded(reject, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows.map(row => Object.values(row)[0]));
        }
      }));
    });
  }

  async #getCount(db, sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, guarded(reject, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row ? Object.values(row)[0] : 0);
        }
      }));
    });
  }

  defaultVersion() {
    return this._sharedData?.version || 'unknown';
  }

  async build(opContext, supplements) {
    await this.#ensureLoaded();
    this.recordUse();

    // Create fresh database connection for this provider instance
    const db = this.#open();

    return new RxNormServices(opContext, supplements, db, this._sharedData, this.isNCI);
  }

  name() {
    return this.isNCI ? 'NCI' : 'RxNorm';
  }

  id() {
    return this.name()+"-"+this.version();
  }

  /**
   * RxNorm codes link to RxNav (as DataRenderer.getLinkForCode in org.hl7.fhir.core). The NCI
   * code system's codes are NCI Thesaurus codes (the SCUIs of SAB NCI), which link to EVS
   * Explore: the NCIt browser link core uses now lands on EVS Explore's home page.
   */
  codeLink(context) {
    if (!context || !context.code) {
      return undefined;
    }
    const code = encodeURIComponent(context.code);
    return this.isNCI
      ? `https://evsexplore.semantics.cancer.gov/evsexplore/concept/ncit/${code}`
      : `https://mor.nlm.nih.gov/RxNav/search?searchBy=RXCUI&searchTerm=${code}`;
  }

  describeVersion(version) {
    try {
      return formatDateMMDDYYYY(version);
    } catch (error) {
      return "v" + version;
    }
  }
}

// Specific RxNorm implementation
class RxNormServicesFactory extends RxNormTypeServicesFactory {
  constructor(languageDefinitions, dbPath, options = {}) {
    super(languageDefinitions, dbPath, false, options);
  }
}

// NCI Meta implementation
class NCIServicesFactory extends RxNormTypeServicesFactory {
  constructor(languageDefinitions, dbPath, options = {}) {
    super(languageDefinitions, dbPath, true, options);
  }
}

module.exports = {
  RxNormServices,
  RxNormServicesFactory,
  NCIServicesFactory,
  RxNormConcept,
  LocatedCache
};