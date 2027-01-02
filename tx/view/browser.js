//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Browsing code systems and the concept maps between them: the pages over a database of the
 * tables in schema-sqlite.js (the code system store, cs-store.js, and the concept map store,
 * cm-store.js).
 *
 * TerminologyBrowser has the pages: the list of code systems, a code system's search and a
 * code's details with the mappings that use it, the list of concept maps and a map's elements.
 * It reads only, and by default shows everything to anyone and offers nothing to change. The
 * mappings module (mappings/mappings.js) extends it: who may see what, uploads, owners, proposals.
 *
 * TxContentBrowser is the tx module's view of an endpoint's own content (modules.tx.view,
 * tx/tx.js startView): the database is a SQLite copy of what the endpoint has loaded, built in
 * the background after the server starts (view.js), and the pages are under the endpoint.
 *
 * @module tx/view/browser
 */

const express = require('express');
const path = require('path');
const zlib = require('zlib');
const htmlServer = require('../../library/html/html-server');
const folders = require('../../library/server/folder-setup');
const pages = require('./pages');
const { CodeSystemStore, SEARCH_LIMIT } = require('./cs-store');
const { ConceptMapStore } = require('./cm-store');
const { ValueSetStore } = require('./vs-store');
const { canonicalUrl } = require('./vs-content');
const { TxView } = require('./view');
const { statementForSystem, statementsHtml } = require('../library/client-statements');

class TerminologyBrowser {
  constructor() {
    /** @type {import('./cs-store').CodeSystemStore} */
    this.store = null;
    /** @type {import('./cm-store').ConceptMapStore} */
    this.maps = null;
    this.db = null;
    this.dbSize = null; // bytes (null: not known yet)
  }

  // ---- what a subclass says: by default, everything is public and nothing can be changed ----

  /** The pages' functions (pages.js), making links for where these pages are served */
  get pages() {
    return pages;
  }

  /** The name of the page template (library/html/html-server.js) */
  get template() {
    throw new Error('A terminology browser needs a page template');
  }

  // eslint-disable-next-line no-unused-vars
  currentUser(req) {
    return null;
  }

  // eslint-disable-next-line no-unused-vars
  canView(user, line) {
    return true;
  }

  // eslint-disable-next-line no-unused-vars
  canViewMap(user, map, owners) {
    return true;
  }

  // eslint-disable-next-line no-unused-vars
  isManager(user, uri) {
    return false;
  }

  // eslint-disable-next-line no-unused-vars
  isMapper(user) {
    return false;
  }

  // eslint-disable-next-line no-unused-vars
  ownsMap(user, owners) {
    return false;
  }

  // eslint-disable-next-line no-unused-vars
  ownerGroupChoices(user) {
    return [];
  }

  /** The server's groups of users, for a map's owner groups */
  authGroups() {
    return [];
  }

  withUserNames(rows) {
    return rows;
  }

  /** Whether the user may propose changes to maps */
  // eslint-disable-next-line no-unused-vars
  canPropose(user) {
    return false;
  }

  /** Whether maps have proposals at all */
  hasProposals() {
    return false;
  }

  /** How a code's details are laid out (pages.js detailFragment's options) */
  detailLayout() {
    return {};
  }

  /**
   * How many value sets depend on each code system, by its line (vs-store.js systemCounts); null
   * where there are no value sets to browse (the mappings module)
   * @returns {Promise<Map<number, {total: number, named: number}>|null>}
   */
  async valueSetCounts() {
    return null;
  }

  /**
   * The value sets a map is from and to (its source and target scope), for its page
   * @returns {Promise<Array<{side: string, canonical: string, held: Object|null}>|null>}
   */
  // eslint-disable-next-line no-unused-vars
  async mapScopes(map) {
    return null;
  }

  /** The navigation links for what the user can do */
  // eslint-disable-next-line no-unused-vars
  navFor(user) {
    return '';
  }

  /** A rendered page, before it is sent: what a subclass adds to it */
  // eslint-disable-next-line no-unused-vars
  decorate(html, req) {
    return html;
  }

  // ---- the pages ----

  /**
   * @param {string} content
   * @param {{status?: number, contextLink?: string, refresh?: boolean, heading?: string}} options -
   *   heading: HTML that goes on the title's line
   */
  render(res, title, content, { status = 200, contextLink = '', refresh = false, heading = '' } = {}) {
    const processingTime = res.locals.mappingsStart ? Date.now() - res.locals.mappingsStart : 0;
    let html = htmlServer.renderPage(this.template, title, content, { contextLink, processingTime });
    html = this.decorate(html, res.req);
    html = this.withDbSize(html);
    // the template's marker follows its </h2>, which the (escaped) title can't produce, and comes
    // before the content; a function, so $ in the heading is taken literally
    html = html.replace('</h2>[%mappings-heading%]', () => '</h2>' + heading);
    if (refresh) {
      html = html.replace('</head>', '<meta http-equiv="refresh" content="3"></head>');
    }
    // (a search or a later page of a list: not for crawlers, which the sitemap leads to the rest)
    if (res.locals.noindex) {
      html = html.replace('</head>', `${ROBOTS_META}</head>`);
    }
    res.status(status).type('html').send(html);
  }

  /**
   * The footer's database size (the template's marker is in a span of its own, which escaped
   * content can't produce): nothing while it isn't known
   */
  withDbSize(html) {
    const text = this.dbSize === null || this.dbSize === undefined ? '' : ` &nbsp;|&nbsp; Database: ${this.pages.size(this.dbSize)}`;
    return html.replace('<span id="mappings-db">[%mappings-db%]</span>', () => text);
  }

  /**
   * Read the database's size, for the pages' footer, in the background: a failure is logged, and
   * the footer keeps what it had
   */
  refreshDbSize() {
    this.db.size().then((bytes) => {
      this.dbSize = bytes;
    }, (e) => this.log.warn(`reading the database's size: ${e.message}`));
  }

  sendError(res, status, message) {
    this.render(res, 'Error', `<p class="mappings-hint">${require('escape-html')(message)}</p>`, { status });
  }

  /** The line a request names, if the user may see it (else answers the request and returns null) */
  async lineFor(req, res, { fragment = false } = {}) {
    const id = Number(req.params.line);
    const line = Number.isInteger(id) && id > 0 ? await this.store.line(id) : null;
    const user = this.currentUser(req);
    if (!line || !this.canView(user, line)) {
      // a code system someone may not see is as unknown as one that doesn't exist
      if (fragment) {
        res.status(404).type('text').send('No such code system');
      } else {
        this.sendError(res, 404, 'No such code system');
      }
      return null;
    }
    return { line, user };
  }

  /**
   * The statement to make wherever concepts of a code system are shown (a licence or copyright
   * notice: tx/library/client-statements.js): null when it has none
   * @param {string} uri
   * @returns {string|null}
   */
  statementFor(uri) {
    return statementForSystem(uri);
  }

  /**
   * The statements for the code systems whose concepts a page (or a part of one) shows, each once
   * @param {Array<string|null|undefined>} uris
   * @returns {string} html: '' when none of them has one
   */
  statements(uris) {
    const out = [];
    for (const uri of uris) {
      const s = uri ? this.statementFor(uri) : null;
      if (s && !out.includes(s)) {
        out.push(s);
      }
    }
    return statementsHtml(out);
  }

  /**
   * A code's details, with the statements for what they show: the code system's, and those of
   * the code systems its mappings go to and come from
   */
  detailHtml(line, detail, options) {
    const uris = [line.uri];
    for (const key of ['asSource', 'asTarget']) {
      for (const e of (detail && detail.mappings && detail.mappings[key] ? detail.mappings[key].elements : [])) {
        uris.push(e.source_uri, e.target_uri);
      }
    }
    return this.pages.detailFragment(detail, options) + this.statements(uris);
  }

  /**
   * Where the operations on a version of a code system are (the tx endpoint's page for it): null
   * when there is nowhere
   * @param {Object} line
   * @param {string} [version] - the version's own string: the line's current version when not given
   * @returns {string|null}
   */
  // eslint-disable-next-line no-unused-vars
  operationsUrl(line, version) {
    return null;
  }

  /** A code's details, and the map elements that use it (as their source, or a target) */
  async codeDetail(line, s, user) {
    const detail = await this.store.codeDetail(line.line_id, s.code, s.version || null);
    if (detail) {
      detail.mappings = await this.maps.codeMappings(line.line_id, s.code, {
        canView: (l) => this.canView(user, l), canViewMap: (m, owners) => this.canViewMap(user, m, owners),
        // (the ancestors: in the version shown, when it has an is-a hierarchy and the code)
        versionId: detail.facts && detail.version.is_a ? detail.version.version_id : null,
        // (the maps a terminology file defined: the version shown's)
        shownVersionId: detail.version ? detail.version.version_id : null
      });
    }
    return detail;
  }

  async home(req, res) {
    const user = this.currentUser(req);
    const lines = (await this.store.lines()).filter(l => this.canView(user, l));
    // how many of the maps the user may see go from (source) and to (target) each code system
    const visible = new Set((await this.visibleMaps(user)).map(m => m.map_id));
    const from = new Map();
    const to = new Map();
    for (const r of await this.maps.mapLines()) {
      if (visible.has(r.map_id)) {
        const by = r.side === 'source' ? from : to;
        if (!by.has(r.line_id)) {
          by.set(r.line_id, new Set());
        }
        by.get(r.line_id).add(r.map_id);
      }
    }
    for (const l of lines) {
      l.maps_from = from.has(l.line_id) ? from.get(l.line_id).size : 0;
      l.maps_to = to.has(l.line_id) ? to.get(l.line_id).size : 0;
      l.map_count = new Set([...(from.get(l.line_id) || []), ...(to.get(l.line_id) || [])]).size;
    }
    // (a column for the operations, when any of them has somewhere for them)
    const operations = new Map(lines.map(l => [l.line_id, this.operationsUrl(l)]).filter(([, url]) => url));
    this.render(res, 'Code Systems', this.pages.homePage(lines, { canUpload: this.isManager(user), isManagerOf: (uri) => this.isManager(user, uri),
      valueSets: await this.valueSetCounts(), operations: operations.size ? operations : null }),
      { contextLink: this.navFor(user) });
  }

  searchParams(req) {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
    const all = req.query.all === '1';
    const version = /^\d+$/.test(String(req.query.version || '')) ? String(req.query.version) : '';
    const code = typeof req.query.code === 'string' ? req.query.code.slice(0, 512) : '';
    // focus: search within this code's descendants (or ancestors)
    const focus = typeof req.query.focus === 'string' ? req.query.focus.slice(0, 512) : '';
    const axis = req.query.axis === 'ancestors' ? 'ancestors' : 'descendants';
    return { q, all, version, code, focus, axis };
  }

  /** The search on the left: within the focus if there is one */
  async runSearch(line, s) {
    if (!s.focus) {
      return { focus: null, results: await this.store.search(line.line_id, s.q, { all: s.all }) };
    }
    return this.store.searchWithin(line.line_id, s.q, { focus: s.focus, axis: s.axis, versionId: s.version || null });
  }

  /** The search results on the left, with how many mappings each code has (in the maps the user may see) */
  async resultsHtml(line, s, searched, user) {
    const counts = await this.maps.codeMappingCounts(line.line_id, searched.results.map(r => r.code), {
      canViewMap: (m, owners) => this.canViewMap(user, m, owners), shownVersionId: s.version ? Number(s.version) : null
    });
    return this.pages.resultsFragment(line.line_id, searched.results, { ...s, focusInfo: searched.focus, mappingCounts: counts }, SEARCH_LIMIT);
  }

  async browse(req, res) {
    const found = await this.lineFor(req, res);
    if (!found) {
      return;
    }
    const { line, user } = found;
    const s = this.searchParams(req);
    const versions = await this.store.versions(line.line_id);
    const searched = await this.runSearch(line, s);
    const detail = s.code ? await this.codeDetail(line, s, user) : undefined;
    const valueSets = await this.valueSetCounts();
    const shown = versions.find(v => String(v.version_id) === String(s.version || line.current_version_id));
    this.render(res, line.title || line.uri, this.pages.browserPage(line, {
      ...s,
      searchAll: !!this.detailLayout().searchAll,
      resultsHtml: await this.resultsHtml(line, s, searched, user),
      // (the matches on the left are the code system's concepts: its statement, with or without a code chosen)
      detailHtml: detail === undefined ? '<p class="mappings-hint">Choose a code on the left.</p>' + this.statements([line.uri])
        : this.detailHtml(line, detail, { ...s, ...this.detailLayout(), canPropose: this.canPropose(user) })
    }), { contextLink: this.navFor(user), heading: this.pages.browserHeading(line, versions, { ...s, canManage: this.isManager(user, line.uri),
      valueSets: valueSets ? valueSets.get(line.line_id) || null : null, operations: shown ? this.operationsUrl(line, shown.version) : null }) });
  }

  /**
   * The search of every code system at once (cs-store.js searchAll; a SQLite database only):
   * the matches in the code systems the user may see
   */
  async runSearchAll(q, user) {
    return (await this.store.searchAll(q)).filter(r => this.canView(user, r));
  }

  searchAllParams(req) {
    const s = this.searchParams(req);
    return { q: s.q, code: s.code, version: s.version, line: /^\d+$/.test(String(req.query.line || '')) ? String(req.query.line) : '' };
  }

  /** The page that searches every code system: the matches, and the code chosen among them */
  async searchAllPage(req, res) {
    const user = this.currentUser(req);
    const s = this.searchAllParams(req);
    const results = await this.runSearchAll(s.q, user);
    let detailHtml = '<p class="mappings-hint">Choose a code on the left.</p>';
    if (s.line && s.code) {
      const line = await this.store.line(Number(s.line));
      // (a code system someone may not see is as unknown as one that doesn't exist)
      detailHtml = line && this.canView(user, line) ? this.detailHtml(line, await this.codeDetail(line, s, user), { ...s, ...this.detailLayout(), canPropose: this.canPropose(user) })
        : '<p class="mappings-hint">No such code system.</p>';
    }
    this.render(res, 'Search All Code Systems', this.pages.searchPage({ q: s.q, resultsHtml: this.searchAllHtml(results, s), detailHtml }),
      { contextLink: this.navFor(user) });
  }

  /** The matches in every code system, with the statements of the code systems they are from */
  searchAllHtml(results, s) {
    return this.pages.searchAllFragment(results, s, SEARCH_LIMIT) + this.statements(s.q ? results.map(r => r.uri) : []);
  }

  async searchAllResults(req, res) {
    const s = this.searchAllParams(req);
    res.type('html').send(this.searchAllHtml(await this.runSearchAll(s.q, this.currentUser(req)), s));
  }

  async searchFragment(req, res) {
    const found = await this.lineFor(req, res, { fragment: true });
    if (!found) {
      return;
    }
    const s = this.searchParams(req);
    res.type('html').send(await this.resultsHtml(found.line, s, await this.runSearch(found.line, s), found.user));
  }

  async codeFragment(req, res) {
    const found = await this.lineFor(req, res, { fragment: true });
    if (!found) {
      return;
    }
    const s = this.searchParams(req);
    const detail = await this.codeDetail(found.line, s, found.user);
    res.type('html').send(this.detailHtml(found.line, detail, { ...s, ...this.detailLayout(), canPropose: this.canPropose(found.user) }));
  }

  /** The ready maps the user may see */
  async visibleMaps(user) {
    const all = await this.maps.maps();
    // the owners matter only for a private map that a terminology file didn't define, and only to
    // someone logged in: theirs, all in one go
    const owned = user ? all.filter(m => m.defined_by == null && m.visibility !== 'public' && m.visibility !== 'login').map(m => m.map_id) : [];
    const owners = owned.length ? await this.maps.ownerIdsOf(owned) : new Map();
    return all.filter(m => this.canViewMap(user, m, owners.get(m.map_id) || []));
  }

  /**
   * The code systems each map is from and to, for the list: m.sources and m.targets, each
   * [{uri, lines}] in the URIs' order, where lines are the code systems held here that the map's
   * groups apply to on that side (their scope) and the user may see (none: the URI is all there is)
   * @param {Object[]} maps
   * @param {Array<{map_id: number, line_id: number, side: string}>} scoped - cm-store.js mapLines
   */
  async fillMapSystems(maps, scoped, user) {
    const lines = new Map((await this.store.lines()).filter(l => this.canView(user, l)).map(l => [l.line_id, l]));
    const sides = new Map(maps.map(m => [m.map_id, { source: new Map(), target: new Map() }]));
    for (const g of await this.maps.mapSystems()) {
      const s = sides.get(g.map_id);
      for (const [side, uri] of s ? [['source', g.source_uri], ['target', g.target_uri]] : []) {
        if (uri && !s[side].has(uri)) {
          s[side].set(uri, []);
        }
      }
    }
    for (const r of scoped) {
      const s = sides.get(r.map_id);
      const line = lines.get(r.line_id);
      const held = s && line && s[r.side] ? s[r.side].get(line.uri) : null;
      if (held && !held.includes(line)) {
        held.push(line);
      }
    }
    const listOf = (side) => [...side.keys()].sort().map(uri => ({ uri, lines: side.get(uri).sort((a, b) => a.line_id - b.line_id) }));
    for (const m of maps) {
      m.sources = listOf(sides.get(m.map_id).source);
      m.targets = listOf(sides.get(m.map_id).target);
    }
  }

  async mapsList(req, res) {
    const user = this.currentUser(req);
    let maps = await this.visibleMaps(user);
    const scoped = await this.maps.mapLines();
    // ?cs=<line>: the maps from or to a code system (&side=source: from it; target: to it)
    let filter = null;
    if (req.query && req.query.cs !== undefined) {
      const lineId = Number(req.query.cs);
      const line = Number.isInteger(lineId) && lineId > 0 ? await this.store.line(lineId) : null;
      if (!line || !this.canView(user, line)) {
        return this.sendError(res, 404, 'No such code system');
      }
      const side = req.query.side === 'source' || req.query.side === 'target' ? req.query.side : null;
      const ids = new Set(scoped.filter(r => r.line_id === lineId && (!side || r.side === side)).map(r => r.map_id));
      maps = maps.filter(m => ids.has(m.map_id));
      filter = { line, side };
    }
    await this.fillMapSystems(maps, scoped, user);
    this.render(res, 'Concept Maps', this.pages.mapsPage(maps, { canUpload: this.isMapper(user), filter }), { contextLink: this.navFor(user) });
  }

  /** The map a request names, and its owners, if the user may see it (else answers the request) */
  async mapFor(req, res) {
    const id = Number(req.params.map);
    const map = Number.isInteger(id) && id > 0 ? await this.maps.map(id) : null;
    const owners = map ? await this.maps.owners(map.map_id) : [];
    const user = this.currentUser(req);
    if (!map || !this.canViewMap(user, map, owners)) {
      this.sendError(res, 404, 'No such concept map');
      return null;
    }
    return { map, owners, user };
  }

  async mapPage(req, res) {
    const found = await this.mapFor(req, res);
    if (!found) {
      return;
    }
    const { map, owners, user } = found;
    const groups = await this.maps.groups(map.map_id);
    // only the code systems this user may see: they give the displays, and say which codes exist
    for (const g of groups) {
      g.scope.source = g.scope.source.filter(l => this.canView(user, l));
      g.scope.target = g.scope.target.filter(l => this.canView(user, l));
    }
    const groupId = Number(req.query.group) || (groups[0] && groups[0].group_id);
    const group = groups.find(g => g.group_id === groupId) || null;
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
    const offset = typeof req.query.offset === 'string' && /^\d{1,15}$/.test(req.query.offset) ? Number(req.query.offset) : 0;
    const elements = group ? await this.maps.elements(group, { q, offset, canView: (l) => this.canView(user, l) }) : null;
    const definedBy = await this.maps.definedBy(map);
    // (one a terminology file defined is read-only: no owners, no proposals)
    const owns = !definedBy && this.ownsMap(user, owners);
    // the groups that own it, with their names from the server's
    const all = new Map(this.authGroups().map(g => [g.id, g]));
    const ownerGroups = owners.filter(o => o.auth_group_id).map(o => {
      const g = all.get(o.auth_group_id);
      return { id: o.auth_group_id, name: g ? g.name : `#${o.auth_group_id}`, enabled: !!g && g.enabled };
    });
    this.render(res, map.title || map.name || map.url, this.pages.mapPage(map, groups, {
      group, elements, q, owners: this.withUserNames(owners.filter(o => !o.auth_group_id).map(o => ({ ...o, user_login: o.login }))),
      ownerGroups, groupChoices: owns ? this.ownerGroupChoices(user).filter(g => !ownerGroups.some(o => o.id === g.id)) : [],
      canDelete: owns, csrf: res.locals._csrf, canPropose: this.canPropose(user) && !definedBy, proposals: this.hasProposals(),
      definedBy: definedBy && this.canView(user, definedBy) ? definedBy : null, readOnly: !!definedBy, scopes: await this.mapScopes(map)
    // (the elements shown are concepts of the group's two code systems)
    }) + this.statements(group && elements ? [group.source_uri, group.target_uri] : []), { contextLink: this.navFor(user) });
  }
}

const VIEW_SEGMENT = 'browse';
// the most requests the view's pages work on at once: its database has 4 connections to read
// with, and a search can hold one for seconds, so more than this are told to come back (503)
// rather than queue behind them without limit
const MAX_IN_FLIGHT = 24;

// Crawlers: a search (?q=) and a later page of a list (?offset=) are not for them, nor the parts
// of a page that are fetched on their own. Those say noindex, nofollow, and the server's
// robots.txt disallows them (library/server/robots.js). Everything else is theirs to read, and
// <endpoint>/browse/sitemap.xml names the page of each code system, value set and concept map:
// an index of the files sitemap-1.xml.gz ..., SITEMAP_SIZE pages each (the protocol's most).
// Built when first asked for and kept until the view is next updated, for at most SITEMAP_BASES
// public addresses (a sitemap's URLs are absolute: from modules.tx.view.baseUrl, else the
// request's own address)
const ROBOTS = 'noindex, nofollow';
const ROBOTS_META = `<meta name="robots" content="${ROBOTS}"/>`;
const NOT_FOR_ROBOTS = ['q', 'offset'];
const SITEMAP_SIZE = 50000;
const SITEMAP_BASES = 2;

function xmlEscape(s) {
  const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  let out = '';
  for (const c of String(s)) {
    out += chars[c] || c;
  }
  return out;
}

const gzip = (text) => new Promise((resolve, reject) => zlib.gzip(text, (err, out) => (err ? reject(err) : resolve(out))));

class TxContentBrowser extends TerminologyBrowser {
  /**
   * @param {Object} log
   * @param {function(number): void} [onHit] - called for each request the pages answer (not
   *   their assets), with how long it took in ms: the tx module counts them for its statistics
   */
  constructor(log, onHit = null) {
    super();
    this.log = log;
    this.onHit = typeof onHit === 'function' ? onHit : null;
    this.inFlight = 0;
    this.router = express.Router();
    this.view = null;
    this.base = null;
    this.endpoint = null;
    /** @type {import('./vs-store').ValueSetStore} */
    this.valueSets = null;
    // how many value sets depend on each code system: worked out when asked for, again after each update
    this.vsCounts = null;
    this.baseUrl = '';
    this.sitemapSize = SITEMAP_SIZE;
    // the sitemap, while the view is as it was: {paths: Promise<string[]>, files: Map<string, Promise>}
    this.sitemap = null;
    // the endpoint's provider (a function), and the statement each of its code systems asks for:
    // worked out when asked for, again after each update
    this.provider = null;
    this.providerStatements = null;
  }

  /**
   * What the code system's own provider asks for (CodeSystemFactoryProvider.clientStatement), else
   * what is said for the code system wherever its codes turn up
   */
  statementFor(uri) {
    if (!this.providerStatements) {
      const found = new Map();
      const p = typeof this.provider === 'function' ? this.provider() : null;
      if (!p || !p.codeSystemFactories) {
        return statementForSystem(uri); // (not there yet: asked again next time)
      }
      for (const f of new Set(p.codeSystemFactories.values())) {
        try {
          const s = typeof f.clientStatement === 'function' ? f.clientStatement() : null;
          if (typeof s === 'string' && s) {
            found.set(f.system(), s);
          }
        } catch (e) {
          this.log.warn(`A code system provider's statement can't be read: ${e.message}`);
        }
      }
      this.providerStatements = found;
    }
    return this.providerStatements.get(uri) || statementForSystem(uri);
  }

  get pages() {
    return this.pagesThere;
  }

  /**
   * The endpoint's page for the code system, at its operations: as the endpoint has it now (its
   * provider's, under the id the endpoint gives one, else the resource's)
   */
  operationsUrl(line, version = line.current_version) {
    const p = typeof this.provider === 'function' ? this.provider() : null;
    if (!p || !p.codeSystemFactories || !p.codeSystems) {
      return null;
    }
    const v = version ? String(version) : '';
    const key = v ? `${line.uri}|${v}` : line.uri;
    let id = null;
    try {
      let f = p.codeSystemFactories.get(key);
      if (!f) {
        // (a provider with one version is there under its URL alone)
        f = p.codeSystemFactories.get(line.uri);
        f = f && String(f.version() || '') === v ? f : null;
      }
      if (f && typeof f.id === 'function') {
        id = `x-${f.id()}`;
      } else if (!f) {
        const cs = p.codeSystems.get(key);
        id = cs && cs.jsonObj && cs.jsonObj.url === line.uri && String(cs.jsonObj.version || '') === v ? cs.jsonObj.id : null;
      }
    } catch (e) {
      return null; // (a provider that can't say: no link)
    }
    return id ? `${this.endpoint}/CodeSystem/${encodeURIComponent(id)}?_format=html/ops` : null;
  }

  get template() {
    return this.templateName;
  }

  /** The hierarchy under the code's details, as the maps are: parents, children, maps from, maps to */
  detailLayout() {
    return { relationshipsBelow: true, searchAll: true };
  }

  /**
   * Start building the view, and set the pages up
   * @param {{endpoint: string, file?: string, maxClosurePerConcept?: number, baseUrl?: string}} settings - endpoint:
   *   the path of the tx endpoint whose content it is (the pages are at <endpoint>/browse); baseUrl:
   *   the server's public address, for the sitemap
   * @param {function(): Object|null} provider - that endpoint's provider (tx/provider.js)
   */
  async start(settings, provider) {
    this.endpoint = settings.endpoint;
    this.baseUrl = typeof settings.baseUrl === 'string' ? settings.baseUrl : '';
    this.base = `${settings.endpoint}/${VIEW_SEGMENT}`;
    this.provider = provider;
    this.pagesThere = pages.at(this.base);
    this.view = new TxView({
      file: settings.file || path.join(folders.ensureFolder('tx-view'), 'view.db'),
      log: this.log,
      maxClosurePerConcept: settings.maxClosurePerConcept,
      provider,
      onUpdated: async () => {
        this.vsCounts = null;
        this.sitemap = null;
        this.providerStatements = null;
        this.refreshDbSize();
      }
    });
    await this.view.start();
    this.db = this.view.db;
    this.store = new CodeSystemStore(this.db, { maxClosurePerConcept: settings.maxClosurePerConcept });
    this.maps = new ConceptMapStore(this.db);
    this.valueSets = new ValueSetStore(this.db);
    // the template, with where these pages are (the file is the server's own: nothing in it is a request's)
    this.templateName = `tx-view:${this.base}`;
    htmlServer.loadTemplate(this.templateName, path.join(__dirname, 'view-template.html'));
    if (htmlServer.templates && htmlServer.templates.has(this.templateName)) {
      htmlServer.templates.set(this.templateName, htmlServer.templates.get(this.templateName)
        .split('?v=[%ver%]').join(`?v=${pages.ASSET_VERSION}`).split('[%view-base%]').join(this.base).split('[%view-endpoint%]').join(this.endpoint));
    }
    this.setupRoutes();
    this.refreshDbSize();
    this.log.info(`The view of ${this.endpoint}'s content is at ${this.base} (${this.view.file}): being built`);
  }

  /** Reading only, and not until the view is up to date */
  setupRoutes() {
    const r = this.router;
    // (counted: not the page that says the content is being indexed, which asks again every 3 seconds)
    // (robots: never for crawlers, whatever is asked for)
    const h = (fn, counted = true, robots = false) => (req, res, next) => {
      res.locals.mappingsStart = Date.now();
      if (robots || NOT_FOR_ROBOTS.some(name => req.query && req.query[name] !== undefined)) {
        res.locals.noindex = true;
        res.setHeader('X-Robots-Tag', ROBOTS);
      }
      if (this.inFlight >= MAX_IN_FLIGHT) {
        res.setHeader('Retry-After', '5');
        return this.sendError(res, 503, 'The terminology browser is busy: try again in a few seconds');
      }
      this.inFlight++;
      void Promise.resolve().then(() => fn.call(this, req, res)).catch((e) => {
        // (a query that took too long was stopped: db-sqlite.js)
        if (e && e.timeout && !res.headersSent) {
          this.log.warn(`view: a page's query ran out of time: ${req.url}`);
          return this.sendError(res, 503, 'That took too long, and was stopped: try a more specific search');
        }
        return next(e);
      }).finally(() => {
        this.inFlight--;
        if (counted && this.onHit) {
          this.onHit(Date.now() - res.locals.mappingsStart);
        }
      });
    };
    r.use('/assets', express.static(path.join(__dirname, 'assets'), { maxAge: '1h' }));
    r.get('/status', h(this.status));
    r.use((req, res, next) => (this.view.state.ready ? next() : h(this.status, false)(req, res, next)));
    r.get('/sitemap.xml', h(this.sitemapIndex, false));
    r.get(/^\/sitemap-(\d{1,6})\.xml\.gz$/, h(this.sitemapPart, false));
    r.get('/', h(this.home));
    r.get('/maps', h(this.mapsList));
    r.get('/maps/:map', h(this.mapPage));
    r.get('/vs', h(this.valueSetsList));
    r.get('/vs/:vs', h(this.valueSetPage));
    r.get('/search', h(this.searchAllPage));
    r.get('/search/results', h(this.searchAllResults, true, true));
    r.get('/cs/:line', h(this.browse));
    r.get('/cs/:line/search', h(this.searchFragment, true, true));
    r.get('/cs/:line/code', h(this.codeFragment, true, true));
    r.use((req, res) => this.sendError(res, 404, 'No such page'));
  }

  // ---- the sitemap ----

  /** The public address the sitemap's URLs start with (no / at its end) */
  sitemapBase(req) {
    const base = this.baseUrl || `${req.protocol}://${req.get('host')}`;
    let end = base.length;
    while (end > 0 && base[end - 1] === '/') {
      end--;
    }
    return base.substring(0, end);
  }

  sitemapState() {
    if (this.sitemap === null) {
      this.sitemap = { paths: null, files: new Map() };
    }
    return this.sitemap;
  }

  /** The pages a crawler is led to, under the pages' base: the lists, then each code system, value set and concept map */
  sitemapPaths() {
    const state = this.sitemapState();
    if (state.paths === null) {
      const paths = (async () => {
        const lines = (await this.store.lines()).filter(l => this.canView(null, l));
        const sets = await this.valueSets.ids();
        const maps = await this.visibleMaps(null);
        return ['', '/vs', '/maps', ...lines.map(l => `/cs/${l.line_id}`), ...sets.map(id => `/vs/${id}`), ...maps.map(m => `/maps/${m.map_id}`)];
      })();
      state.paths = paths;
      paths.catch(() => {
        if (state.paths === paths) {
          state.paths = null;
        }
      });
    }
    return state.paths;
  }

  /** A file of the sitemap, built once (an address) and kept: {body, type}, or null when there is no such file */
  sitemapFile(name, base, build) {
    const state = this.sitemapState();
    const key = `${base} ${name}`;
    let file = state.files.get(key);
    if (!file) {
      file = build();
      const bases = new Set([...state.files.keys()].map(k => k.split(' ')[0]));
      if (bases.has(base) || bases.size < SITEMAP_BASES) {
        state.files.set(key, file);
        file.catch(() => state.files.delete(key));
      }
    }
    return file;
  }

  async sendSitemap(res, file) {
    const result = await file;
    if (!result) {
      res.status(404).type('text/plain').send('No such sitemap file');
      return;
    }
    res.setHeader('Content-Type', result.type);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(result.body);
  }

  async sitemapIndex(req, res) {
    const base = this.sitemapBase(req);
    await this.sendSitemap(res, this.sitemapFile('index', base, async () => {
      const files = Math.ceil((await this.sitemapPaths()).length / this.sitemapSize);
      let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
      for (let n = 1; n <= files; n++) {
        xml += `<sitemap><loc>${xmlEscape(`${base}${this.base}/sitemap-${n}.xml.gz`)}</loc></sitemap>\n`;
      }
      return { body: xml + '</sitemapindex>\n', type: 'application/xml' };
    }));
  }

  async sitemapPart(req, res) {
    const base = this.sitemapBase(req);
    const n = Number(req.params[0]);
    await this.sendSitemap(res, this.sitemapFile(String(n), base, async () => {
      const paths = (await this.sitemapPaths()).slice((n - 1) * this.sitemapSize, n * this.sitemapSize);
      if (n < 1 || !paths.length) {
        return null;
      }
      const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        paths.map(p => `<url><loc>${xmlEscape(`${base}${this.base}${p}`)}</loc></url>\n`).join('') + '</urlset>\n';
      return { body: await gzip(xml), type: 'application/gzip' };
    }));
  }

  async valueSetCounts() {
    // (the promise: requests that arrive together share the one query)
    if (this.vsCounts === null) {
      const counts = this.valueSets.systemCounts();
      this.vsCounts = counts;
      counts.catch(() => {
        if (this.vsCounts === counts) {
          this.vsCounts = null;
        }
      });
    }
    return this.vsCounts;
  }

  async mapScopes(map) {
    const scopes = [['Source', map.source_scope], ['Target', map.target_scope]].filter(([, canonical]) => typeof canonical === 'string' && canonical);
    const held = await this.valueSets.byUrl(scopes.map(([, canonical]) => canonicalUrl(canonical)));
    return scopes.map(([side, canonical]) => ({ side, canonical, held: held.get(canonicalUrl(canonical)) || null }));
  }

  /** The code systems in the view, by URL (SNOMED CT has one an edition) */
  async linesByUri() {
    const lines = new Map();
    for (const l of await this.store.lines()) {
      if (!lines.has(l.uri)) {
        lines.set(l.uri, []);
      }
      lines.get(l.uri).push(l);
    }
    return lines;
  }

  /**
   * The value sets: ?q= words of the name, title, URL or source (-word: without it); ?system=<code system URL>: those that
   * depend on it (&edition=<module id>: on that edition of SNOMED CT; &named=1: by a version of it); ?uses=<value set>: those that depend on it; ?usedby=<value set>: those it
   * depends on (each at any depth of inclusion); ?offset=
   */
  async valueSetsList(req, res) {
    const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
    const number = (v) => (typeof v === 'string' && v.length <= 15 && /^\d+$/.test(v) ? Number(v) : 0);
    const sets = {};
    for (const name of ['uses', 'usedby']) {
      sets[name] = null;
      if (req.query[name] !== undefined) {
        sets[name] = number(req.query[name]) ? await this.valueSets.valueSet(number(req.query[name])) : null;
        if (!sets[name]) {
          return this.sendError(res, 404, 'No such value set');
        }
      }
    }
    const q = text(req.query.q, 200);
    const system = text(req.query.system, 1024);
    const edition = system && number(req.query.edition) ? text(req.query.edition, 32) : '';
    const named = !!edition && req.query.named === '1';
    const result = await this.valueSets.list({ q, prefixes: this.pages.contractionPrefixes, system, edition, named, uses: sets.uses ? sets.uses.vs_id : null, usedBy: sets.usedby ? sets.usedby.vs_id : null,
      offset: number(req.query.offset) });
    this.render(res, 'Value Sets', this.pages.valueSetsPage(result, { q, system, edition, named, uses: sets.uses, usedBy: sets.usedby, lines: await this.linesByUri(), endpoint: this.endpoint }));
  }

  async valueSetPage(req, res) {
    const id = Number(req.params.vs);
    const vs = Number.isInteger(id) && id > 0 ? await this.valueSets.detail(id) : null;
    if (!vs) {
      return this.sendError(res, 404, 'No such value set');
    }
    this.render(res, vs.title || vs.name || vs.url, this.pages.valueSetPage(vs, { lines: await this.linesByUri(), endpoint: this.endpoint }));
  }

  /** How the view is: being built (every page, until it is up to date), or what the last update did */
  async status(req, res) {
    const s = this.view.state;
    this.render(res, s.ready ? 'View Status' : 'Indexing Terminology Content for Use', this.pages.viewStatusPage(s, this.endpoint), { status: s.ready ? 200 : 503, refresh: !s.ready });
  }

  async shutdown() {
    if (this.view) {
      // (it closes the database it opened)
      await this.view.close();
      this.view = null;
      this.db = null;
    }
  }
}

module.exports = { TerminologyBrowser, TxContentBrowser, VIEW_SEGMENT, MAX_IN_FLIGHT };
