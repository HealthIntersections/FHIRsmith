/*
  eslint-disable no-unused-vars
 */

const assert = require('assert');
const https = require('https');
const fs = require('fs');
const path = require('path');
const escape = require('escape-html');
const { CodeSystemProvider, Designation, CodeSystemFactoryProvider } = require('./cs-api');
const { SqliteDatabase } = require('../../library/sql/node-sqlite');

// HGVS codes are checked by NLM's service. Whether a code is valid never changes, so every answer
// the service gives (a Parameters resource: result true or false, and its message) is kept in
// <terminology-cache>/hgvs-answers.db, and the service is only asked about a code that isn't
// there. Failures (a timeout, an HTTP error, a page that isn't JSON, an OperationOutcome) are not
// kept. The server's administrators can empty the file (the source's info page: /info/hgvs).
// tx.fhir.org, 2026-12: the service timed out at 5 s or sent back HTML, and each such request failed
const HGVS_SERVICE = 'https://clinicaltables.nlm.nih.gov/fhir/R4/CodeSystem/hgvs/$validate-code';
const HGVS_ANSWERS_FILE = 'hgvs-answers.db';
const HGVS_TIMEOUT_MS = 30000;

/** The answers NLM's service has given, kept in SQLite (shared by every process of the server) */
class HGVSAnswers {
  /**
   * @param {string} file
   * @param {Object} [options] - readOnly: only read what is there (never write, never create)
   */
  constructor(file, options = {}) {
    this.file = file;
    this.readOnly = options.readOnly === true;
    this.log = options.log || null;
    this.db = null;
    this.failed = false;
  }

  /** the connection, opened (and the table made) the first time it's needed; null if it can't be */
  _open() {
    if (this.db || this.failed) return this.db;
    try {
      if (this.readOnly && !fs.existsSync(this.file)) return null;
      if (!this.readOnly) fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const db = new SqliteDatabase(this.file, { readOnly: this.readOnly });
      if (!this.readOnly) {
        db.exec(`PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS answer (
            code TEXT PRIMARY KEY,        -- the code, as asked
            valid INTEGER NOT NULL,       -- the service's result
            message TEXT,                 -- and its message(s)
            checked INTEGER NOT NULL      -- when the service said so (seconds since 1970)
          ) WITHOUT ROWID`);
      }
      this.db = db;
    } catch (e) {
      this.failed = true;
      if (this.log) this.log.warn(`HGVS: answers are not kept: unable to open ${this.file}: ${e.message}`);
    }
    return this.db;
  }

  /** @returns {{valid: boolean, message: string}|null} the answer kept for the code, if there is one */
  get(code) {
    const db = this._open();
    if (!db) return null;
    try {
      const row = db.get('SELECT valid, message FROM answer WHERE code = ?', [code]);
      return row ? { valid: !!row.valid, message: row.message || '' } : null;
    } catch (e) {
      // a file the server can't read (made by another version, or damaged): as if it wasn't there
      if (this.log) this.log.warn(`HGVS: unable to read ${this.file}: ${e.message}`);
      return null;
    }
  }

  /** keep an answer the service gave */
  put(code, valid, message) {
    if (this.readOnly) return;
    const db = this._open();
    if (!db) return;
    try {
      db.run('INSERT OR REPLACE INTO answer (code, valid, message, checked) VALUES (?, ?, ?, ?)',
        [code, valid ? 1 : 0, message || null, Math.floor(Date.now() / 1000)]);
    } catch (e) {
      if (this.log) this.log.warn(`HGVS: unable to keep the answer for ${code}: ${e.message}`);
    }
  }

  /** @returns {string[]} the codes kept that the service said are valid, in code order */
  validCodes() {
    const db = this._open();
    if (!db) return [];
    try {
      return db.all('SELECT code FROM answer WHERE valid = 1 ORDER BY code', []).map(r => r.code);
    } catch (e) {
      if (this.log) this.log.warn(`HGVS: unable to read ${this.file}: ${e.message}`);
      return [];
    }
  }

  /** @returns {{total: number, valid: number, oldest: number|null, newest: number|null}} what is kept */
  counts() {
    const db = this._open();
    if (!db) return { total: 0, valid: 0, oldest: null, newest: null };
    try {
      const r = db.get('SELECT count(*) AS total, coalesce(sum(valid), 0) AS valid, min(checked) AS oldest, max(checked) AS newest FROM answer');
      return { total: r.total, valid: r.valid, oldest: r.oldest ?? null, newest: r.newest ?? null };
    } catch {
      return { total: 0, valid: 0, oldest: null, newest: null };
    }
  }

  /** empty it: every process asks the service again about each code. @returns {number} the answers deleted */
  clear() {
    if (this.readOnly) throw new Error('the HGVS answers are read only here');
    const db = this._open();
    if (!db) return 0;
    return db.run('DELETE FROM answer').changes;
  }

  close() {
    if (this.db) {
      try {
        this.db.close();
      } catch {
        // closed already
      }
    }
    this.db = null;
  }
}

/**
 * Ask NLM's service about a code: {valid, message} for an answer (a Parameters resource);
 * throws for anything else (a timeout, an HTTP error, a page that isn't JSON, an OperationOutcome)
 */
function askService(code, timeoutMs = HGVS_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const url = `${HGVS_SERVICE}?code=${encodeURIComponent(code)}`;
    const request = https.get(url, { timeout: timeoutMs, headers: { Accept: 'application/fhir+json, application/json' } }, (response) => {
      let data = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        data += chunk;
      });
      response.on('end', () => {
        if (response.statusCode !== 200) {
          reject(new Error(`the HGVS validation service answered with HTTP ${response.statusCode}`));
          return;
        }
        let json;
        try {
          json = JSON.parse(data);
        } catch {
          const type = response.headers['content-type'] || 'no content type';
          reject(new Error(`the HGVS validation service did not answer with JSON (${type})`));
          return;
        }
        if (!json || json.resourceType !== 'Parameters') {
          const why = json && json.resourceType === 'OperationOutcome'
            ? (json.issue?.[0]?.details?.text || json.issue?.[0]?.diagnostics || 'an OperationOutcome')
            : 'resource type ' + (json && json.resourceType);
          reject(new Error(`the HGVS validation service did not give an answer: ${why}`));
          return;
        }
        let valid = false;
        let message = '';
        for (const param of Array.isArray(json.parameter) ? json.parameter : []) {
          if (param.name === 'result' && param.valueBoolean) {
            valid = true;
          } else if (param.name === 'message' && param.valueString) {
            if (message) message += ', ';
            message += param.valueString;
          }
        }
        resolve({ valid, message });
      });
      response.on('error', (error) => reject(new Error(`HGVS validation request failed: ${error.message}`)));
    });
    request.on('timeout', () => {
      request.destroy();
      reject(new Error(`HGVS validation request timed out (${Math.round(timeoutMs / 1000)} s)`));
    });
    request.on('error', (error) => {
      reject(new Error(`HGVS validation request failed: ${error.message}`));
    });
  });
}

class HGVSCode {
  constructor(code) {
    this.code = code;
  }
}

class HGVSServices extends CodeSystemProvider {
  constructor(opContext, supplements, factory = null) {
    super(opContext, supplements);
    this.factory = factory;
  }

  // Metadata methods
  system() {
    return 'http://varnomen.hgvs.org';
  }

  version() {
    return '2.0';
  }

  description() {
    return 'HGVS validator';
  }

  name() {
    return 'HGVS validator';
  }

  async totalCount() {
    return 0; // No enumerable codes
  }

  specialEnumeration() {
    return null;
  }

  canBeExpanded() {
    return false; // HGVS is a grammar validated externally; its codes cannot be iterated
  }

  defaultToLatest() {
    return true;
  }

  // Core concept methods
  async code(context) {
    
    if (context instanceof HGVSCode) {
      return context.code;
    }
    return null;
  }

  async display(context) {
    
    return this.code(context);
  }

  async definition(context) {
    return '';
  }

  async isAbstract(context) {
    
    return false;
  }

  async isInactive(context) {
    
    return false;
  }

  async isDeprecated(context) {
    
    return false;
  }

  async designations(context, displays) {

    if (context instanceof HGVSCode) {
      displays.addDesignation(true, 'active', '', null, context.code);

      // Add supplement designations
      this._listSupplementDesignations(context.code, displays);
    }
  }

  async extendLookup(ctxt, props, params) {
    
    // No additional properties to add for HGVS codes
  }

  // Lookup methods - this is the main functionality
  async locate(code) {
    
    assert(!code || typeof code === 'string', 'code must be string');
    if (!code) return { context: null, message: 'Empty code' };

    try {
      const result = this.factory ? await this.factory.check(code) : await askService(code);

      if (result.valid) {
        return {
          context: new HGVSCode(code),
          message: null
        };
      } else {
        return {
          context: null,
          message: result.message || undefined
        };
      }
    } catch (error) {
      throw new Error(`Error validating HGVS code: ${error.message}`);
    }
  }

  async locateIsA(code, parent, disallowParent = false) {
    
    return null; // No hierarchy support
  }

  // Iterator methods - not supported
  async iterator(context) {
    
    // Return empty iterator
    return {
      total: 0,
      current: 0,
      more: () => false,
      next: () => this.current++
    };
  }

  /**
   * For an index of the content: HGVS codes can't be enumerated, so the ones the service has
   * been asked about and found valid (the answers kept: none when they aren't kept)
   */
  async indexIterator() {
    const answers = this.factory ? this.factory.answers : null;
    return { known: answers ? answers.validCodes() : [], current: 0 };
  }

  /** The codes found valid grow while the version stays as it is: how many there are */
  async indexKey() {
    const answers = this.factory ? this.factory.answers : null;
    return answers ? String(answers.counts().valid) : null;
  }

  async nextContext(iteratorContext) {
    if (iteratorContext.known) {
      return iteratorContext.current < iteratorContext.known.length ? new HGVSCode(iteratorContext.known[iteratorContext.current++]) : null;
    }
    iteratorContext.next();
    return null;
  }

  // Filter support - not supported
  async doesFilter(prop, op, value) {
    
    return false;
  }

  async prepare(filterContext) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async executeFilters(filterContext) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async filterSize(filterContext, set) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async filterMore(filterContext, set) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async filterConcept(filterContext, set) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async filterLocate(filterContext, set, code) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async filterCheck(filterContext, set, concept) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async filterFinish(filterContext) {
    
    throw new Error('Filters are not supported for HGVS');
  }

  async filtersNotClosed(filterContext) {
    
    return false;
  }

  // Subsumption testing - not supported
  async subsumesTest(codeA, codeB) {
    
    throw new Error('Subsumption is not supported for HGVS');
  }

  // Other methods
  async getCDSInfo(card, langList, baseURL, code, display) {
    
    // No CDS info for HGVS
  }

  async defineFeatures(features) {
    
    // No special features
  }


  versionAlgorithm() {
    return null;
  }
}

class HGVSServicesFactory extends CodeSystemFactoryProvider {
  /**
   * @param {Object} i18n
   * @param {string} [cacheFolder] - where hgvs-answers.db is kept (none: the service is always asked)
   * @param {Object} [log]
   * @param {Object} [options] - readOnly: only read the answers kept (never write or empty them);
   *   ask: the call to the service (tests); timeoutMs
   */
  constructor(i18n, cacheFolder = null, log = null, options = {}) {
    super(i18n);
    this.uses = 0;
    this.log = log;
    this.answers = cacheFolder ? new HGVSAnswers(path.join(cacheFolder, HGVS_ANSWERS_FILE), { readOnly: options.readOnly === true, log }) : null;
    this.ask = options.ask || askService;
    this.timeoutMs = options.timeoutMs || HGVS_TIMEOUT_MS;
    // the service asked once for a code, however many requests ask about it at the same time
    this.inFlight = new Map();
    // this process, since it started
    this.counts = { kept: 0, asked: 0, failed: 0 };
    this.lastFailure = null;
  }

  /** @returns {Promise<{valid: boolean, message: string}>} the answer kept for the code, else the service's (then kept) */
  async check(code) {
    const kept = this.answers ? this.answers.get(code) : null;
    if (kept) {
      this.counts.kept++;
      return kept;
    }
    let pending = this.inFlight.get(code);
    if (!pending) {
      pending = (async () => {
        this.counts.asked++;
        try {
          const answer = await this.ask(code, this.timeoutMs);
          if (this.answers) this.answers.put(code, answer.valid, answer.message);
          return answer;
        } catch (e) {
          this.counts.failed++;
          this.lastFailure = { at: new Date(), message: e.message };
          throw e;
        } finally {
          this.inFlight.delete(code);
        }
      })();
      this.inFlight.set(code, pending);
    }
    return pending;
  }

  defaultVersion() {
    return '2.0';
  }

  // Metadata methods
  system() {
    return 'http://varnomen.hgvs.org';
  }

  version() {
    return '2.0';
  }

  async buildKnownValueSet(url, version) {
    return null;
  }

  async build(opContext, supplements) {
    this.recordUse();
    return new HGVSServices(opContext, supplements, this);
  }

  static checkService() {
    // Simple check - just return that it's available
    // In practice, you might want to test the external service
    return 'OK (External validation service)';
  }

  name() {
    return 'HGVS validator';
  }


  id() {
    return "hgvs";
  }

  /**
   * Validating an HGVS code is a call to the variant validator web service
   */
  locateCallsOut() {
    return true;
  }

  // ---- an external source (the tx home page lists it; /info/hgvs) --------------------------

  sourcePackage() {
    return 'hgvs';
  }

  infoName() {
    return this.answers ? 'answers' : null;
  }

  /**
   * The info page: the answers kept, and this process's use of the service; for the server's
   * administrators (library/security/auth), emptying the answers (a POST from the form)
   */
  async info(req, res) {
    let notice = '';
    const user = req ? require('../../library/security/auth').currentUser(req) : null;
    const isAdmin = !!(user && user.isAdmin);
    if (req && req.method === 'POST') {
      if (!isAdmin) {
        notice = '<p style="color:#a00"><strong>Only the server\'s administrators can empty the HGVS answers (log in) &mdash; nothing was emptied.</strong></p>';
      } else if (!req.body || req.body.action !== 'empty') {
        notice = '<p style="color:#a00">Unknown action: nothing was emptied.</p>';
      } else {
        try {
          const n = this.answers.clear();
          if (this.log) this.log.info(`HGVS: ${user.name || user.id || 'an administrator'} emptied the kept answers (${n})`);
          notice = `<p style="color:#070"><strong>Emptied the HGVS answers: ${n} deleted. The service is asked again about each code.</strong></p>`;
        } catch (e) {
          notice = `<p style="color:#a00">The HGVS answers could not be emptied: ${escape(e.message)}</p>`;
        }
      }
    }
    const c = this.answers.counts();
    const when = (t) => (t ? new Date(t * 1000).toISOString().replace('T', ' ').substring(0, 19) + ' UTC' : '-');
    let html = notice;
    html += `<p>HGVS codes are checked by <a href="https://clinicaltables.nlm.nih.gov/">NLM's service</a>. Whether a code is valid never changes, so each answer it gives is kept, and the service is only asked about a code that isn't (a timeout of ${Math.round(this.timeoutMs / 1000)} s).</p>`;
    html += '<table class="grid">';
    html += `<tr><td>Answers kept</td><td>${c.total} (${c.valid} valid, ${c.total - c.valid} not)</td></tr>`;
    html += `<tr><td>Oldest, newest</td><td>${when(c.oldest)}, ${when(c.newest)}</td></tr>`;
    html += `<tr><td>This process, since it started</td><td>${this.counts.kept} answered from those kept, ${this.counts.asked} asked of the service, ${this.counts.failed} failed</td></tr>`;
    if (this.lastFailure) {
      html += `<tr><td>Last failure</td><td>${escape(this.lastFailure.at.toISOString())}: ${escape(this.lastFailure.message)}</td></tr>`;
    }
    html += '</table>';
    if (isAdmin && !this.answers.readOnly) {
      const csrf = res && res.locals && res.locals._csrf ? `<input type="hidden" name="_csrf" value="${escape(res.locals._csrf)}">` : '';
      html += `<form method="post" style="margin:1em 0">${csrf}<input type="hidden" name="action" value="empty">` +
        '<button type="submit" onclick="return confirm(\'Empty the HGVS answers? Each code will be checked by the service again.\')">Empty the HGVS answers</button></form>';
    }
    return html;
  }

  close() {
    if (this.answers) this.answers.close();
  }
}

module.exports = {
  HGVSServices,
  HGVSServicesFactory,
  HGVSCode,
  HGVSAnswers,
  askService,
  HGVS_TIMEOUT_MS
};