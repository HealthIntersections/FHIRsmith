const express = require('express');
const path = require('path');
const { SqliteDatabase, SqliteWorkerPool } = require('../library/sql/node-sqlite');
const htmlServer = require('../library/html/html-server');
const escape = require('escape-html');
const packageJson = require('../package.json');
const { tokenMatches, tokenConfigured } = require('../library/security/request-token');

const TEMPLATE_NAME = 'ext-tracker';

// What the IG Publisher submits (ExtensionTracker.generate() in the publisher): anything
// that doesn't look like that is refused, which keeps what anyone can put in the database
// (and so in these pages) to the shapes the pages expect
const CODE = /^[A-Za-z0-9._-]{1,100}$/;
const VERSION = /^[A-Za-z0-9._+-]{1,50}$/;
const FHIR_VERSION = /^\d+\.\d+\.\d+(-[A-Za-z0-9.-]+)?$/;
const URL_LIKE = /^[A-Za-z][A-Za-z0-9+.-]*:[^\s"'<>\\]{1,1000}$/;
const RESOURCE_TYPE = /^[A-Za-z][A-Za-z0-9_]{0,99}$/;
// an element path, e.g. Patient.name or ImplementationGuide.definition.page (a logical
// model's type can be a URL)
const PATH = /^[A-Za-z][\w.:/#%[\]-]{0,511}$/;
const TYPE_CODE = /^[^\s"'<>\\]{1,256}$/;
const MAX_TITLE = 1024;
const MAX_ITEMS = 20000;

// Long URLs and element paths have no spaces, so they make the table columns as wide as the
// longest one. breakable() escapes a value and adds <wbr> (a break opportunity that adds no
// text, so copying and the column filters see the value unchanged) at a natural breakpoint
// about every BREAK_AT characters
const BREAK_AT = 60;
const BREAK_MAX = 80;
const BREAK_AFTER = new Set(['/', '.', '#', '-', '_', ':', '?', '&', '=', '|', ',']);

function breakable(value) {
  const s = value == null ? '' : String(value);
  if (s.length <= BREAK_AT) {
    return escape(s);
  }
  const parts = [];
  let start = 0;
  while (s.length - start > BREAK_AT) {
    // the last natural breakpoint within BREAK_AT, else the first one up to BREAK_MAX, else force
    let cut = -1;
    for (let i = start + BREAK_AT - 1; i > start; i--) {
      if (BREAK_AFTER.has(s[i])) { cut = i + 1; break; }
    }
    if (cut === -1) {
      for (let i = start + BREAK_AT; i < Math.min(s.length - 1, start + BREAK_MAX); i++) {
        if (BREAK_AFTER.has(s[i])) { cut = i + 1; break; }
      }
    }
    if (cut === -1) {
      cut = start + BREAK_AT;
    }
    parts.push(escape(s.substring(start, cut)));
    start = cut;
  }
  parts.push(escape(s.substring(start)));
  return parts.join('<wbr>');
}

// where a page's content goes in the filled-in template (sendHtmlResponse): the page is written
// a piece at a time around it
const CONTENT_MARK = '\u0000ext-tracker-content\u0000';

// rows inserted in one message to the worker (ingestData)
const INGEST_BATCH = 2000;

// a submission's statements, run on a worker's connection (ingestData)
const SQL = {
  deletePackage: 'DELETE FROM packages WHERE package = ?',
  countSubmission: 'INSERT INTO submissions (package, n, since, last_at) VALUES (?, 1, ?, ?) ' +
    'ON CONFLICT (package) DO UPDATE SET n = n + 1, last_at = excluded.last_at',
  insertPackage: 'INSERT INTO packages (package, version, fhir_version, jurisdiction, submitted_at) VALUES (?, ?, ?, ?, ?)',
  insertExtension: 'INSERT INTO extensions (package_id, url, title) VALUES (?, ?, ?)',
  insertExtensionType: 'INSERT INTO extension_types (extension_id, type) VALUES (?, ?)',
  insertProfile: 'INSERT INTO profiles (package_id, resource_type, url, title) VALUES (?, ?, ?, ?)',
  insertUsage: 'INSERT INTO usages (package_id, extension_url, location) VALUES (?, ?, ?)'
};

/** rows inserted by t.runMany, INGEST_BATCH at a time */
async function runBatches(t, sql, rows) {
  for (let i = 0; i < rows.length; i += INGEST_BATCH) {
    await t.runMany(sql, rows.slice(i, i + INGEST_BATCH));
  }
}

/** until the connection takes more (drain), or has gone (close) */
function drained(res) {
  return new Promise(resolve => {
    const done = () => {
      res.off('drain', done);
      res.off('close', done);
      resolve();
    };
    res.on('drain', done);
    res.on('close', done);
  });
}

/**
 * A response's pieces, in order, then the end: a turn of the event loop after each piece, and a
 * wait whenever the connection hasn't taken the last (so a slow client doesn't have the whole page
 * buffered for it). Each piece is turned into bytes as it is written, not the whole page at once.
 */
async function writePieces(res, pieces) {
  for (let i = 0; i < pieces.length - 1; i++) {
    if (res.destroyed) {
      return;
    }
    if (!res.write(pieces[i])) {
      await drained(res);
    } else {
      await new Promise(resolve => setImmediate(resolve));
    }
  }
  if (!res.destroyed) {
    res.end(pieces[pieces.length - 1]);
  }
}

/** the types an extension allows (GROUP_CONCAT'd with ','), as a list that can wrap */
function typeList(types) {
  return (types || '').split(',').filter(t => t).map(breakable).join(', ');
}

/**
 * Checks that a submission looks like what the IG Publisher sends.
 *
 * @returns {string[]} what is wrong (empty if nothing)
 */
function validateSubmission(data) {
  const errors = [];
  const check = (ok, message) => {
    if (!ok && errors.length < 10) {
      errors.push(message);
    }
  };
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const str = (v, re) => typeof v === 'string' && re.test(v);
  const optionalTitle = (v) => v === undefined || v === null || (typeof v === 'string' && v.length <= MAX_TITLE);
  const onlyKeys = (obj, keys, where) => {
    for (const k of Object.keys(obj)) {
      check(keys.includes(k), `${where}: unexpected property ${JSON.stringify(k.substring(0, 50))}`);
    }
  };

  if (!isObject(data)) {
    return ['the submission must be a JSON object'];
  }
  onlyKeys(data, ['package', 'version', 'fhirVersion', 'jurisdiction', 'extensions', 'profiles', 'usage'], 'submission');
  check(str(data.package, CODE), 'package must be a package id');
  check(str(data.version, VERSION), 'version must be a version');
  check(str(data.fhirVersion, FHIR_VERSION), 'fhirVersion must be a FHIR version (e.g. 4.0.1)');
  check(data.jurisdiction === undefined || data.jurisdiction === null || str(data.jurisdiction, CODE), 'jurisdiction must be a code');

  let items = 0;
  if (data.extensions !== undefined) {
    check(Array.isArray(data.extensions), 'extensions must be an array');
    for (const [i, ext] of (Array.isArray(data.extensions) ? data.extensions : []).entries()) {
      items++;
      if (!isObject(ext)) {
        check(false, `extensions[${i}] must be an object`);
        continue;
      }
      onlyKeys(ext, ['url', 'title', 'types'], `extensions[${i}]`);
      check(str(ext.url, URL_LIKE), `extensions[${i}].url must be a URL`);
      check(optionalTitle(ext.title), `extensions[${i}].title must be text`);
      check(ext.types === undefined || (Array.isArray(ext.types) && ext.types.every(t => str(t, TYPE_CODE))), `extensions[${i}].types must be an array of type codes`);
      items += Array.isArray(ext.types) ? ext.types.length : 0;
    }
  }
  if (data.profiles !== undefined) {
    check(isObject(data.profiles), 'profiles must be an object');
    for (const [type, list] of Object.entries(isObject(data.profiles) ? data.profiles : {})) {
      check(RESOURCE_TYPE.test(type), `profiles: ${JSON.stringify(type.substring(0, 50))} is not a resource type`);
      check(Array.isArray(list), `profiles.${type} must be an array`);
      for (const [i, prof] of (Array.isArray(list) ? list : []).entries()) {
        items++;
        if (!isObject(prof)) {
          check(false, `profiles.${type}[${i}] must be an object`);
          continue;
        }
        onlyKeys(prof, ['url', 'title'], `profiles.${type}[${i}]`);
        check(str(prof.url, URL_LIKE), `profiles.${type}[${i}].url must be a URL`);
        check(optionalTitle(prof.title), `profiles.${type}[${i}].title must be text`);
      }
    }
  }
  if (data.usage !== undefined) {
    check(isObject(data.usage), 'usage must be an object');
    for (const [url, locations] of Object.entries(isObject(data.usage) ? data.usage : {})) {
      check(URL_LIKE.test(url), `usage: ${JSON.stringify(url.substring(0, 50))} is not a URL`);
      check(Array.isArray(locations) && locations.every(l => str(l, PATH)), `usage[${JSON.stringify(url.substring(0, 50))}] must be an array of element paths`);
      items += Array.isArray(locations) ? locations.length : 0;
    }
  }
  check(items <= MAX_ITEMS, `the submission has more than ${MAX_ITEMS} items`);
  return errors;
}

class ExtensionTrackerModule {
  constructor(stats) {
    this.stats = stats;
    this.db = null;
    this.urlBase = '/ext-tracker';
    this.readDb = null; // the pages' connections (initialize)
    this.usageCache = null; // the page of all usages (handleUsage), until the next submission
    this.generation = 0; // counts submissions, so a page built across one isn't cached
  }

  /**
   * Nothing the module does with its database holds the event loop. The pages read through a
   * pool of worker threads (SqliteWorkerPool): node:sqlite is synchronous, and the unfiltered
   * pages' queries read whole tables. Their rows come back a chunk at a time (tableRows), and
   * the pages go out a piece at a time (sendHtmlResponse). Submissions are written through the
   * same pool, in a transaction on one of its connections (ingestData), with foreign keys on, so
   * that replacing a package cascades. The connection on this thread (this.db) only makes the
   * schema at startup and counts packages for the server's status.
   */
  async initialize(config, app) {
    this.config = config;
    const dbPath = config.database || path.join(config.folder || '.', 'extension-tracker.db');
    // foreign keys on: deleting a package cascades to its extensions, profiles and usages
    this.db = new SqliteDatabase(dbPath, { enableForeignKeyConstraints: true });
    this.db.exec('PRAGMA journal_mode = WAL');
    this.createSchema();
    this.readDb = await SqliteWorkerPool.open(dbPath, {
      size: Number.isInteger(config.connections) && config.connections > 0 ? config.connections : 2,
      readOnly: false,
      // a submission (ingestData) deletes the package's old rows by cascade
      options: { enableForeignKeyConstraints: true }
    });

    this.urlBase = config.url || '/ext-tracker';

    // load template
    const templatePath = path.join(__dirname, 'extension-tracker-template.html');
    htmlServer.loadTemplate(TEMPLATE_NAME, templatePath);

    const router = express.Router();

    // POST - submit extension data
    router.post(this.urlBase, express.json({ limit: '5mb' }), (req, res, next) => {
      // (handleSubmission answers its own errors; anything else is express's)
      this.handleSubmission(req, res).catch(err => next(err));
    });

    // GET - HTML views
    router.get(this.urlBase, (req, res) => this.handleHome(req, res));
    router.get(this.urlBase + '/extensions', (req, res) => this.handleExtensions(req, res));
    router.get(this.urlBase + '/extensions/packages', (req, res) => this.handleExtensionsByPackage(req, res));
    router.get(this.urlBase + '/profiles', (req, res) => this.handleProfiles(req, res));
    router.get(this.urlBase + '/usage', (req, res) => this.handleUsage(req, res));
    router.get(this.urlBase + '/usage/packages', (req, res) => this.handleUsageByPackage(req, res));
    router.get(this.urlBase + '/package/:pkg', (req, res) => this.handlePackageDetail(req, res));

    app.use('/', router);
  }

  createSchema() {
    this.db.exec(`
        CREATE TABLE IF NOT EXISTS packages (
                                                id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                package TEXT NOT NULL UNIQUE,
                                                version TEXT NOT NULL,
                                                fhir_version TEXT NOT NULL,
                                                jurisdiction TEXT,
                                                submitted_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS extensions (
                                                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                  package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
            url TEXT NOT NULL,
            title TEXT
            );

        CREATE TABLE IF NOT EXISTS extension_types (
                                                       id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                       extension_id INTEGER NOT NULL REFERENCES extensions(id) ON DELETE CASCADE,
            type TEXT NOT NULL
            );

        CREATE TABLE IF NOT EXISTS profiles (
                                                id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
            resource_type TEXT NOT NULL,
            url TEXT NOT NULL,
            title TEXT
            );

        CREATE TABLE IF NOT EXISTS usages (
                                              id INTEGER PRIMARY KEY AUTOINCREMENT,
                                              package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
            extension_url TEXT NOT NULL,
            location TEXT NOT NULL
            );

        -- how many times each package has been submitted (counted from when this table was
        -- added: since), kept apart from packages, whose row is replaced by each submission
        CREATE TABLE IF NOT EXISTS submissions (
            package TEXT PRIMARY KEY,
            n       INTEGER NOT NULL,
            since   TEXT NOT NULL,
            last_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_extensions_package ON extensions(package_id);
        CREATE INDEX IF NOT EXISTS idx_extensions_url ON extensions(url);
        CREATE INDEX IF NOT EXISTS idx_extension_types_ext ON extension_types(extension_id);
        CREATE INDEX IF NOT EXISTS idx_profiles_package ON profiles(package_id);
        CREATE INDEX IF NOT EXISTS idx_profiles_resource ON profiles(resource_type);
        CREATE INDEX IF NOT EXISTS idx_usages_package ON usages(package_id);
        CREATE INDEX IF NOT EXISTS idx_usages_url ON usages(extension_url);
        CREATE INDEX IF NOT EXISTS idx_usages_location ON usages(location);
    `);
  }


  // ---- Client-side column filtering ----

  /**
   * Build a script block that adds filter inputs to each column header of a table.
   * Filters combine (AND) and persist in cookies.
   * @param {string} tableId - the id attribute of the table
   * @param {Array} columns - array of { type: 'text'|'select', options?: string[] }
   * @param {string} cookiePrefix - cookie name prefix for persistence
   */
  buildColumnFilters(tableId, columns, cookiePrefix) {
    // goes inside a <script>, and the options are submitted data: with no '<' in it, no
    // value can close the script element
    const colsJson = JSON.stringify(columns.map(c => ({
      type: c.type || 'text',
      options: c.options || []
    }))).replace(/</g, '\\u003c');

    return `
      <script>
      (function() {
        var table = document.getElementById(${JSON.stringify(tableId)});
        if (!table) return;
        var cols = ${colsJson};
        var prefix = ${JSON.stringify(cookiePrefix)};
        var headerRow = table.querySelector('tr');
        var filterRow = document.createElement('tr');
        filterRow.className = 'filter-row';
        var html = '';
        for (var i = 0; i < cols.length; i++) {
          var c = cols[i];
          if (c.type === 'select') {
            html += '<th><select data-col="' + i + '" class="col-filter" style="width:100%;box-sizing:border-box;">';
            html += '<option value="">All</option>';
            for (var j = 0; j < c.options.length; j++) {
              var o = c.options[j].replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
              html += '<option value="' + o + '">' + o + '</option>';
            }
            html += '</select></th>';
          } else {
            html += '<th><input type="text" data-col="' + i + '" class="col-filter" placeholder="filter..." style="width:100%;box-sizing:border-box;"></th>';
          }
        }
        filterRow.innerHTML = html;
        headerRow.parentNode.insertBefore(filterRow, headerRow.nextSibling);
 
        function getCookie(name) {
          var m = document.cookie.match(new RegExp('(^|;)\\\\s*' + name + '=([^;]*)'));
          return m ? decodeURIComponent(m[2]) : '';
        }
        function setCookie(name, val) {
          document.cookie = name + '=' + encodeURIComponent(val) + ';path=/;max-age=86400;SameSite=Lax';
        }
 
        var filters = filterRow.querySelectorAll('.col-filter');
        var allRows = table.querySelectorAll('tr');
        var rows = [];
        for (var r = 2; r < allRows.length; r++) rows.push(allRows[r]);
 
        function applyFilters() {
          var visible = 0;
          for (var ri = 0; ri < rows.length; ri++) {
            var cells = rows[ri].querySelectorAll('td');
            var show = true;
            for (var fi = 0; fi < filters.length; fi++) {
              var f = filters[fi];
              var ci = parseInt(f.getAttribute('data-col'));
              var val = f.value.toLowerCase();
              if (val && cells[ci]) {
                var text = cells[ci].textContent.toLowerCase();
                if (f.tagName === 'SELECT') {
                  if (text !== val) show = false;
                } else {
                  if (text.indexOf(val) === -1) show = false;
                }
              }
            }
            rows[ri].style.display = show ? '' : 'none';
            if (show) visible++;
          }
          var counter = document.getElementById(${JSON.stringify(tableId)} + '-count');
          if (counter) counter.textContent = visible + ' of ' + rows.length;
        }
 
        for (var fi = 0; fi < filters.length; fi++) {
          (function(f) {
            var ci = f.getAttribute('data-col');
            var saved = getCookie(prefix + '_' + ci);
            if (saved) f.value = saved;
            var evt = f.tagName === 'SELECT' ? 'change' : 'input';
            f.addEventListener(evt, function() {
              setCookie(prefix + '_' + ci, f.value);
              applyFilters();
            });
          })(filters[fi]);
        }
        applyFilters();
      })();
      </script>`;
  }

  // ---- Reading (the pages) ----

  all(sql, params = []) {
    return this.readDb.all(sql, params);
  }

  get(sql, params = []) {
    return this.readDb.get(sql, params);
  }

  /**
   * A table's rows, as HTML: the query's rows a chunk at a time (pool.iterate), each chunk's
   * rows one piece of the page. Neither the rows nor the page reach the main thread whole: a
   * page of every usage by package (130,000 rows, 35 MB) taken as one result and built as one
   * string held the event loop for seconds on tx.fhir.org.
   * @param {string} sql
   * @param {Array} params
   * @param {function(Object): string} renderRow - one row's <tr>
   * @returns {Promise<{pieces: string[], count: number}>}
   */
  async tableRows(sql, params, renderRow) {
    const pieces = [];
    let count = 0;
    for await (const rows of this.readDb.iterate(sql, params)) {
      let html = '';
      for (const r of rows) {
        html += renderRow(r);
      }
      pieces.push(html);
      count += rows.length;
    }
    return { pieces, count };
  }

  // ---- Template rendering ----

  renderPage(title, content, processingTime, count) {
    if (!htmlServer.hasTemplate(TEMPLATE_NAME)) {
      const templatePath = path.join(__dirname, 'extension-tracker-template.html');
      htmlServer.loadTemplate(TEMPLATE_NAME, templatePath);
    }
    const stats = {
      version: packageJson.version,
      totalPackages: count,
      processingTime: processingTime
    };
    return htmlServer.renderPage(TEMPLATE_NAME, title, content, stats);
  }

  /**
   * The page, written a piece at a time: the template is filled in around a marker, not around
   * the content (a big page is never one string, nor searched by the template's replace), and
   * each piece is written when the connection has taken the last.
   * @param {string|string[]} content - the content, or its pieces in order
   */
  async sendHtmlResponse(res, title, content, startTime) {
    const count = (await this.get('SELECT COUNT(*) as count FROM packages')).count;
    const page = this.renderPage(title, CONTENT_MARK, Date.now() - startTime, count);
    const at = page.indexOf(CONTENT_MARK);
    res.status(200);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    await writePieces(res, [page.substring(0, at), ...(Array.isArray(content) ? content : [content]), page.substring(at + CONTENT_MARK.length)]);
  }

  /** an error building a page: its error page, or (once some of the page has gone) the end of the connection */
  pageError(res, what, error) {
    console.log(`Extension tracker: error rendering ${what}:`, error);
    if (res.headersSent) {
      res.destroy();
    } else {
      htmlServer.sendErrorResponse(res, TEMPLATE_NAME, error);
    }
  }

  // ---- POST handler ----

  async handleSubmission(req, res) {
    const startTime = Date.now();
    const data = req.body;

    // The IG Publisher sends a token. It is in the publisher's source, so it is no secret,
    // but it keeps out anything that isn't trying to look like the publisher
    if (tokenConfigured(this.config.token)) {
      const auth = req.get('Authorization') || '';
      const supplied = auth.replace(/^Bearer\s+/i, '');
      if (!tokenMatches(this.config.token, supplied)) {
        return res.status(401).json({ error: 'A valid token is required in the Authorization header' });
      }
    }

    const errors = validateSubmission(data);
    if (errors.length > 0) {
      // logged, so that a real publisher submission refused by a rule that is too strict is seen
      console.log(`Extension tracker: refused a submission for ${String(data?.package).substring(0, 100)} from ${req.ip}: ${errors.slice(0, 3).join('; ')}`);
      return res.status(400).json({ error: 'Not a valid submission', issues: errors });
    }

    try {
      await this.ingestData(data);
      this.stats.countRequest('handleSubmission', Date.now() - startTime);
      return res.status(200).json({ status: 'ok', package: data.package, version: data.version });
    } catch (err) {
      console.log(`Extension tracker: error ingesting ${data.package}: ${err.message}`);
      return res.status(500).json({ error: 'Failed to process submission' });
    }
  }

  /**
   * A submission replaces what the package had: one transaction, on a worker's connection
   * (pool.transaction), its rows inserted INGEST_BATCH at a time (runMany). On this thread, a
   * big package's delete (cascading to thousands of rows), inserts and COMMIT (an fsync, and a
   * WAL checkpoint now and then) held the event loop.
   */
  async ingestData(data) {
    await this.readDb.transaction(async (t) => {
      // delete any existing entry for this package (cascade cleans children)
      await t.run(SQL.deletePackage, [data.package]);

      const now = new Date().toISOString();
      const { lastID: packageId } = await t.run(SQL.insertPackage, [
        data.package, data.version, data.fhirVersion,
        data.jurisdiction || null, now
      ]);
      await t.run(SQL.countSubmission, [data.package, now, now]);

      // extensions, and each one's types (without repeats)
      const extensions = Array.isArray(data.extensions) ? data.extensions : [];
      for (let i = 0; i < extensions.length; i += INGEST_BATCH) {
        const batch = extensions.slice(i, i + INGEST_BATCH);
        const { lastIDs } = await t.runMany(SQL.insertExtension, batch.map(ext => [packageId, ext.url, ext.title || null]));
        const types = [];
        batch.forEach((ext, j) => {
          if (Array.isArray(ext.types)) {
            for (const type of new Set(ext.types)) {
              types.push([lastIDs[j], type]);
            }
          }
        });
        await runBatches(t, SQL.insertExtensionType, types);
      }

      const profiles = [];
      if (data.profiles && typeof data.profiles === 'object') {
        for (const [resourceType, profileList] of Object.entries(data.profiles)) {
          if (Array.isArray(profileList)) {
            for (const profile of profileList) {
              profiles.push([packageId, resourceType, profile.url, profile.title || null]);
            }
          }
        }
      }
      await runBatches(t, SQL.insertProfile, profiles);

      const usages = [];
      if (data.usage && typeof data.usage === 'object') {
        for (const [extUrl, locations] of Object.entries(data.usage)) {
          if (Array.isArray(locations)) {
            for (const location of locations) {
              usages.push([packageId, extUrl, location]);
            }
          }
        }
      }
      await runBatches(t, SQL.insertUsage, usages);
    });

    this.usageCache = null; // the aggregated usage page (handleUsage) is out of date now
    this.generation++;
  }

  // ---- GET handlers ----

  async handleHome(req, res) {
    const startTime = Date.now();
    try {
      const summary = await this.get(`
          SELECT
              COUNT(*) as packageCount,
              COUNT(DISTINCT fhir_version) as fhirVersionCount
          FROM packages
      `);

      const extCount = (await this.get('SELECT COUNT(*) as count FROM extensions')).count;
      const profileCount = (await this.get('SELECT COUNT(*) as count FROM profiles')).count;
      const usageCount = (await this.get('SELECT COUNT(*) as count FROM usages')).count;

      const packages = await this.tableRows('SELECT p.package, p.version, p.fhir_version, p.jurisdiction, p.submitted_at, s.n AS submissions ' +
        'FROM packages p LEFT JOIN submissions s ON s.package = p.package ORDER BY p.package', [], p =>
        '<tr>' +
        `<td><a href="${this.urlBase}/package/${encodeURIComponent(p.package)}">${escape(p.package)}</a></td>` +
        `<td>${escape(p.version)}</td>` +
        `<td>${escape(p.fhir_version)}</td>` +
        `<td>${escape(p.jurisdiction || '')}</td>` +
        `<td>${escape(p.submitted_at.substring(0, 10))}</td>` +
        `<td>${p.submissions || ''}</td>` +
        '</tr>');

      let head = '<table class="grid">';
      head += `<tr><td><b>Packages</b></td><td>${summary.packageCount}</td></tr>`;
      head += `<tr><td><b>FHIR Versions</b></td><td>${summary.fhirVersionCount}</td></tr>`;
      head += `<tr><td><b>Extensions defined</b></td><td>${extCount}</td></tr>`;
      head += `<tr><td><b>Profiles defined</b></td><td>${profileCount}</td></tr>`;
      head += `<tr><td><b>Extension usages tracked</b></td><td>${usageCount}</td></tr>`;
      head += '</table>';

      head += '<h3>Packages</h3>';
      head += `<p><span id="pkg-table-count">${packages.count}</span> packages</p>`;
      head += '<table class="grid" id="pkg-table"><tr><th>Package</th><th>Version</th><th>FHIR</th><th>Jurisdiction</th><th>Submitted</th><th>Submissions</th></tr>';

      const content = [head, ...packages.pieces, '</table>' + this.buildColumnFilters('pkg-table', [
        { type: 'text' }, { type: 'text' }, { type: 'text' }, { type: 'text' }, { type: 'text' }, { type: 'text' }
      ], 'pkgf')];

      this.stats.countRequest('handleHome', Date.now() - startTime);
      await this.sendHtmlResponse(res, 'Extension Tracker', content, startTime);
    } catch (error) {
      this.pageError(res, 'home', error);
    }
  }

  async handleExtensions(req, res) {
    const startTime = Date.now();
    try {
      // Aggregate by extension URL: combine types across all occurrences, count packages
      const table = await this.tableRows(`
        SELECT e.url,
          MAX(e.title) as title,
          GROUP_CONCAT(DISTINCT et.type) as types,
          COUNT(DISTINCT e.package_id) as package_count
        FROM extensions e
        LEFT JOIN extension_types et ON et.extension_id = e.id
        GROUP BY e.url
        ORDER BY e.url
      `, [], r =>
        '<tr>' +
        `<td>${breakable(r.url)}</td>` +
        `<td>${escape(r.title || '')}</td>` +
        `<td>${typeList(r.types)}</td>` +
        `<td><a href="${this.urlBase}/extensions/packages?url=${encodeURIComponent(r.url)}">${r.package_count}</a></td>` +
        '</tr>');

      const head = `<p><span id="ext-table-count">${table.count}</span> extensions</p>` +
        '<table class="grid" id="ext-table"><tr><th>Extension</th><th>Title</th><th>Types</th><th>Packages</th></tr>';
      const content = [head, ...table.pieces, '</table>' + this.buildColumnFilters('ext-table', [
        { type: 'text' }, { type: 'text' }, { type: 'text' }, { type: 'text' }
      ], 'extf')];

      this.stats.countRequest('handleExtensions', Date.now() - startTime);
      await this.sendHtmlResponse(res, 'Extensions', content, startTime);
    } catch (error) {
      this.pageError(res, 'extensions', error);
    }
  }

  async handleExtensionsByPackage(req, res) {
    const startTime = Date.now();
    try {
      const filterUrl = req.query.url || null;

      let query = `
        SELECT e.url, e.title, p.package, p.version,
          GROUP_CONCAT(DISTINCT et.type) as types
        FROM extensions e
        JOIN packages p ON p.id = e.package_id
        LEFT JOIN extension_types et ON et.extension_id = e.id
      `;
      const params = [];
      if (filterUrl) {
        query += ' WHERE e.url = ?';
        params.push(filterUrl);
      }
      query += ' GROUP BY e.id ORDER BY p.package, e.url';

      const table = await this.tableRows(query, params, r =>
        '<tr>' +
        `<td>${breakable(r.url)}</td>` +
        `<td>${escape(r.title || '')}</td>` +
        `<td>${typeList(r.types)}</td>` +
        `<td><a href="${this.urlBase}/package/${encodeURIComponent(r.package)}">${breakable(r.package + '#' + r.version)}</a></td>` +
        '</tr>');

      let head = '<p><a href="' + this.urlBase + '/extensions">&laquo; Back to extensions</a></p>';
      if (filterUrl) {
        head += `<p>Extension: <b>${escape(filterUrl)}</b></p>`;
      }
      head += `<p><span id="extpkg-table-count">${table.count}</span> entries by package</p>`;
      head += '<table class="grid" id="extpkg-table"><tr><th>Extension</th><th>Title</th><th>Types</th><th>Package</th></tr>';
      const content = [head, ...table.pieces, '</table>' + this.buildColumnFilters('extpkg-table', [
        { type: 'text' }, { type: 'text' }, { type: 'text' }, { type: 'text' }
      ], 'extpkgf')];

      this.stats.countRequest('handleExtensionsByPackage', Date.now() - startTime);
      await this.sendHtmlResponse(res, 'Extensions by Package', content, startTime);
    } catch (error) {
      this.pageError(res, 'extensions by package', error);
    }
  }

  async handleProfiles(req, res) {
    const startTime = Date.now();
    try {
      const table = await this.tableRows(`
        SELECT pr.resource_type, pr.url, pr.title, p.package, p.version
        FROM profiles pr
        JOIN packages p ON p.id = pr.package_id
        ORDER BY pr.resource_type, p.package, pr.url
      `, [], r =>
        '<tr>' +
        `<td>${escape(r.resource_type)}</td>` +
        `<td>${breakable(r.url)}</td>` +
        `<td>${escape(r.title || '')}</td>` +
        `<td><a href="${this.urlBase}/package/${encodeURIComponent(r.package)}">${breakable(r.package + '#' + r.version)}</a></td>` +
        '</tr>');

      // get distinct resource types for the select filter
      const resourceTypes = (await this.all('SELECT DISTINCT resource_type FROM profiles ORDER BY resource_type')).map(r => r.resource_type);

      const head = `<p><span id="prof-table-count">${table.count}</span> profiles</p>` +
        '<table class="grid" id="prof-table"><tr><th>Resource</th><th>Profile</th><th>Title</th><th>Package</th></tr>';
      const content = [head, ...table.pieces, '</table>' + this.buildColumnFilters('prof-table', [
        { type: 'select', options: resourceTypes },
        { type: 'text' },
        { type: 'text' },
        { type: 'text' }
      ], 'proff')];

      this.stats.countRequest('handleProfiles', Date.now() - startTime);
      await this.sendHtmlResponse(res, 'Profiles', content, startTime);
    } catch (error) {
      this.pageError(res, 'profiles', error);
    }
  }

  /**
   * Usages, aggregated across packages: of one extension (?url=, as the package pages link
   * to), or of all of them. All of them is the whole table: 2 s and 800 KB on tx.fhir.org (when
   * the query still ran on the main thread, holding the server), which a spider following the
   * package pages' links asked for 500 times a day, as the url was ignored. All of them is kept
   * (as the page's pieces) until the next submission (usageCache).
   */
  async handleUsage(req, res) {
    const startTime = Date.now();
    try {
      const filterUrl = typeof req.query.url === 'string' && req.query.url !== '' ? req.query.url : null;
      if (!filterUrl && this.usageCache) {
        this.stats.countRequest('handleUsage', Date.now() - startTime);
        await this.sendHtmlResponse(res, 'Extension Usage', this.usageCache, startTime);
        return;
      }
      const generation = this.generation;
      // Aggregate usages by extension_url + location, counting distinct packages
      const table = await this.rowsForUsage(`
        SELECT u.extension_url, u.location, COUNT(DISTINCT u.package_id) as package_count
        FROM usages u
        ${filterUrl ? 'WHERE u.extension_url = ?' : ''}
        GROUP BY u.extension_url, u.location
        ORDER BY u.extension_url, u.location
      `, filterUrl ? [filterUrl] : [], r =>
        '<tr>' +
        `<td>${breakable(r.extension_url)}</td>` +
        `<td>${breakable(r.location)}</td>` +
        `<td><a href="${this.urlBase}/usage/packages?url=${encodeURIComponent(r.extension_url)}&location=${encodeURIComponent(r.location)}">${r.package_count}</a></td>` +
        '</tr>');

      let head = '';
      if (filterUrl) {
        head += `<p><a href="${this.urlBase}/usage">&laquo; All extensions</a></p>`;
        head += `<p>Where <code>${escape(filterUrl)}</code> is used</p>`;
      }
      head += `<p><span id="usage-table-count">${table.count}</span> usage entries (aggregated across packages)</p>`;
      head += '<table class="grid" id="usage-table"><tr><th>Extension</th><th>Used on</th><th>Packages</th></tr>';
      const content = [head, ...table.pieces, '</table>' + this.buildColumnFilters('usage-table', [
        { type: 'text' }, { type: 'text' }, { type: 'text' }
      ], 'usagef')];
      if (!filterUrl && generation === this.generation) {
        this.usageCache = content;
      }

      this.stats.countRequest('handleUsage', Date.now() - startTime);
      await this.sendHtmlResponse(res, 'Extension Usage', content, startTime);
    } catch (error) {
      this.pageError(res, 'usage', error);
    }
  }

  /** the usage page's rows (tableRows; apart so that a test can submit while the page is being built) */
  rowsForUsage(sql, params, renderRow) {
    return this.tableRows(sql, params, renderRow);
  }

  async handleUsageByPackage(req, res) {
    const startTime = Date.now();
    try {
      const filterUrl = req.query.url || null;
      const filterLocation = req.query.location || null;

      let query = `
        SELECT u.extension_url, u.location, p.package, p.version
        FROM usages u
        JOIN packages p ON p.id = u.package_id
      `;
      const conditions = [];
      const params = [];
      if (filterUrl) {
        conditions.push('u.extension_url = ?');
        params.push(filterUrl);
      }
      if (filterLocation) {
        conditions.push('u.location = ?');
        params.push(filterLocation);
      }
      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }
      query += ' ORDER BY p.package, u.extension_url, u.location';

      const table = await this.tableRows(query, params, r =>
        '<tr>' +
        `<td>${breakable(r.extension_url)}</td>` +
        `<td>${breakable(r.location)}</td>` +
        `<td><a href="${this.urlBase}/package/${encodeURIComponent(r.package)}">${breakable(r.package + '#' + r.version)}</a></td>` +
        '</tr>');

      let head = '<p><a href="' + this.urlBase + '/usage">&laquo; Back to aggregated usage</a></p>';
      if (filterUrl || filterLocation) {
        const parts = [];
        if (filterUrl) parts.push(`extension: <b>${escape(filterUrl)}</b>`);
        if (filterLocation) parts.push(`location: <b>${escape(filterLocation)}</b>`);
        head += `<p>Filtered to ${parts.join(', ')}</p>`;
      }
      head += `<p><span id="usagepkg-table-count">${table.count}</span> usage entries by package</p>`;
      head += '<table class="grid" id="usagepkg-table"><tr><th>Extension</th><th>Used on</th><th>Package</th></tr>';
      const content = [head, ...table.pieces, '</table>' + this.buildColumnFilters('usagepkg-table', [
        { type: 'text' }, { type: 'text' }, { type: 'text' }
      ], 'usagepkgf')];

      this.stats.countRequest('handleUsageByPackage', Date.now() - startTime);
      await this.sendHtmlResponse(res, 'Usage by Package', content, startTime);
    } catch (error) {
      this.pageError(res, 'usage by package', error);
    }
  }

  async handlePackageDetail(req, res) {
    const startTime = Date.now();
    try {
      const pkgName = req.params.pkg;
      const pkg = await this.get('SELECT * FROM packages WHERE package = ?', [pkgName]);
      if (!pkg) {
        return res.status(404).send('Package not found');
      }

      const extensions = await this.tableRows(`
        SELECT e.url, e.title, GROUP_CONCAT(DISTINCT et.type) as types
        FROM extensions e
        LEFT JOIN extension_types et ON et.extension_id = e.id
        WHERE e.package_id = ?
        GROUP BY e.id ORDER BY e.url
      `, [pkg.id], e =>
        '<tr>' +
        `<td>${breakable(e.url)}</td>` +
        `<td>${escape(e.title || '')}</td>` +
        `<td>${typeList(e.types)}</td>` +
        '</tr>');

      const profiles = await this.tableRows('SELECT resource_type, url, title FROM profiles WHERE package_id = ? ORDER BY resource_type, url', [pkg.id], p =>
        '<tr>' +
        `<td>${escape(p.resource_type)}</td>` +
        `<td>${breakable(p.url)}</td>` +
        `<td>${escape(p.title || '')}</td>` +
        '</tr>');

      const usages = await this.tableRows('SELECT extension_url, location FROM usages WHERE package_id = ? ORDER BY extension_url, location', [pkg.id], u =>
        '<tr>' +
        `<td><a href="${this.urlBase}/usage?url=${encodeURIComponent(u.extension_url)}">${breakable(u.extension_url)}</a></td>` +
        `<td>${breakable(u.location)}</td>` +
        '</tr>');

      let head = '<table class="grid">';
      head += `<tr><td><b>Package</b></td><td>${escape(pkg.package)}</td></tr>`;
      head += `<tr><td><b>Version</b></td><td>${escape(pkg.version)}</td></tr>`;
      head += `<tr><td><b>FHIR Version</b></td><td>${escape(pkg.fhir_version)}</td></tr>`;
      head += `<tr><td><b>Jurisdiction</b></td><td>${escape(pkg.jurisdiction || '')}</td></tr>`;
      head += `<tr><td><b>Submitted</b></td><td>${escape(pkg.submitted_at)}</td></tr>`;
      const submissions = await this.get('SELECT n, since FROM submissions WHERE package = ?', [pkg.package]);
      if (submissions) {
        head += `<tr><td><b>Submissions</b></td><td>${submissions.n} since ${escape(submissions.since.substring(0, 10))}</td></tr>`;
      }
      head += '</table>';

      const content = [head];
      if (extensions.count > 0) {
        content.push(`<h3>Extensions Defined (${extensions.count})</h3><table class="grid"><tr><th>URL</th><th>Title</th><th>Types</th></tr>`,
          ...extensions.pieces, '</table>');
      }
      if (profiles.count > 0) {
        content.push(`<h3>Profiles Defined (${profiles.count})</h3><table class="grid"><tr><th>Resource</th><th>URL</th><th>Title</th></tr>`,
          ...profiles.pieces, '</table>');
      }
      if (usages.count > 0) {
        content.push(`<h3>Extension Usage (${usages.count})</h3><table class="grid"><tr><th>Extension</th><th>Used on</th></tr>`,
          ...usages.pieces, '</table>');
      }
      this.stats.countRequest('packageDetail', Date.now() - startTime);

      await this.sendHtmlResponse(res, `${escape(pkgName)}#${escape(pkg.version)}`, content, startTime);
    } catch (error) {
      this.pageError(res, 'package detail', error);
    }
  }

  // ---- Module lifecycle ----

  async shutdown() {
    if (this.readDb) {
      const readDb = this.readDb;
      this.readDb = null;
      await readDb.close();
    }
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  getStatus() {
    let startTime = Date.now();
    if (!this.db) {
      return { status: 'closed' };
    }
    // synchronous (the server's status asks for it so), but the packages table is small
    const count = this.db.get('SELECT COUNT(*) as count FROM packages').count;
    this.stats.countRequest('search', Date.now() - startTime);
    return { status: 'running', packages: count };
  }
}

module.exports = ExtensionTrackerModule;
module.exports.validateSubmission = validateSubmission;
