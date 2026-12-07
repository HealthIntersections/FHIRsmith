//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The server tracker: FHIRsmith servers post that they exist (library/server/tracker-post.js),
// and /tracker lists those heard from in the last two days. See tracker/readme.md.

const fs = require('fs');
const path = require('path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const escape = require('escape-html');
const htmlServer = require('../library/html/html-server');
const { magicNumber, isLocalHost, EMAIL } = require('../library/server/tracker-post');
const auth = require('../library/security/auth');
const Logger = require('../library/server/logger');

const trackerLog = Logger.getInstance().child({ module: 'tracker' });

const TEMPLATE_NAME = 'tracker';
const HOUR_MS = 60 * 60 * 1000;
const DEFAULT_KEEP_HOURS = 48;
const DEFAULT_MAX_SERVERS = 5000;
const DEFAULT_POSTS_PER_HOUR = 20;
const SAVE_DELAY_MS = 5000;

// What a server posts (TrackerPoster.submission): anything else is refused
const KEYS = ['magic', 'id', 'version', 'hostName', 'modules', 'requestsPerDay', 'forecast', 'administratorEmail'];
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}(-[A-Za-z0-9.]{1,30})?$/;
// a host name, optionally with a port, as config.hostName has it
const HOST_NAME = /^[A-Za-z0-9]([A-Za-z0-9.-]{0,252})(:\d{1,5})?$/;
const MODULE = /^[a-z][a-z0-9-]{0,39}$/;
const MAX_MODULES = 40;
const MAX_REQUESTS_PER_DAY = 1e10;

/**
 * Checks a submission is what a FHIRsmith server posts.
 * @returns {string[]} what is wrong (empty if nothing)
 */
function validateSubmission(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return ['the submission must be a JSON object'];
  }
  if (data.magic !== magicNumber()) {
    // nothing more is said to what doesn't know the number
    return ['not a FHIRsmith server submission'];
  }
  const errors = [];
  for (const k of Object.keys(data)) {
    if (!KEYS.includes(k)) {
      errors.push(`unexpected property ${JSON.stringify(k.substring(0, 50))}`);
    }
  }
  const str = (v, re) => typeof v === 'string' && re.test(v);
  if (!str(data.id, ID)) {
    errors.push('id must be a UUID');
  }
  if (!str(data.version, VERSION)) {
    errors.push('version must be a FHIRsmith version');
  }
  if (data.hostName !== null && !str(data.hostName, HOST_NAME)) {
    errors.push('hostName must be a host name, or null');
  } else if (isLocalHost(data.hostName)) {
    // (a server so named doesn't post: this is an older one, or not a FHIRsmith server)
    errors.push('development copies (localhost, local.fhir.org) are not tracked');
  }
  if (!Array.isArray(data.modules) || data.modules.length > MAX_MODULES || !data.modules.every(m => str(m, MODULE)) ||
      new Set(data.modules).size !== data.modules.length) {
    errors.push('modules must be a list of module names');
  }
  if (!Number.isInteger(data.requestsPerDay) || data.requestsPerDay < 0 || data.requestsPerDay > MAX_REQUESTS_PER_DAY) {
    errors.push('requestsPerDay must be a whole number');
  }
  if (typeof data.forecast !== 'boolean') {
    errors.push('forecast must be true or false');
  }
  if (data.administratorEmail !== undefined && data.administratorEmail !== null && !str(data.administratorEmail, EMAIL)) {
    errors.push('administratorEmail must be an email address');
  }
  return errors.slice(0, 10);
}

function ago(time, now) {
  const mins = Math.max(0, Math.floor((now - time) / 60000));
  if (mins < 60) {
    return mins <= 1 ? 'just now' : `${mins} minutes ago`;
  }
  const hours = Math.floor(mins / 60);
  return `${hours} hour${hours === 1 ? '' : 's'} ago`;
}

function formatDate(time) {
  return new Date(time).toISOString().substring(0, 10);
}

class TrackerModule {
  constructor(stats) {
    this.stats = stats;
    this.router = express.Router();
    this.servers = new Map(); // id -> record
    this.saveTimer = null;
    this.purgeTimer = null;
  }

  /**
   * @param {Object} config - modules.tracker
   * @param {Object} [options]
   * @param {string} [options.file] - where the servers are kept (the server: config.file, relative to the data folder, or data/tracker/servers.json)
   */
  async initialize(config, options = {}) {
    this.config = config || {};
    this.keepMs = (this.config.keepHours > 0 ? this.config.keepHours : DEFAULT_KEEP_HOURS) * HOUR_MS;
    this.maxServers = this.config.maxServers > 0 ? this.config.maxServers : DEFAULT_MAX_SERVERS;
    this.file = options.file || this.config.file || null;
    this.load();

    htmlServer.loadTemplate(TEMPLATE_NAME, path.join(__dirname, 'tracker-template.html'));
    this.setupRoutes();

    this.purgeTimer = setInterval(() => this.purge(), HOUR_MS);
    if (this.purgeTimer.unref) {
      this.purgeTimer.unref();
    }
  }

  setupRoutes() {
    const postsPerHour = this.config.postsPerHour ?? DEFAULT_POSTS_PER_HOUR;
    const limiter = rateLimit({
      windowMs: HOUR_MS,
      max: postsPerHour,
      message: { error: 'Too many submissions, please try again later' },
      standardHeaders: true,
      legacyHeaders: false
    });
    // (the server's own body parsers skip /tracker: a submission is small)
    const body = express.json({ limit: '8kb', type: () => true });
    this.router.post('/', ...(postsPerHour > 0 ? [limiter] : []), body, (req, res) => this.handleSubmission(req, res));
    this.router.get('/', (req, res) => this.handlePage(req, res));
    this.router.get('/servers.json', (req, res) => this.handleJson(req, res));
    // a body that isn't JSON, or is too big: the client's problem, not the server log's
    // eslint-disable-next-line no-unused-vars
    this.router.use((err, req, res, next) => {
      res.status(err.status && err.status < 500 ? err.status : 400).json({ error: 'the submission must be a JSON object' });
    });
  }

  handleSubmission(req, res) {
    const start = Date.now();
    try {
      const errors = validateSubmission(req.body);
      if (errors.length) {
        return res.status(400).json({ errors });
      }
      const data = req.body;
      const now = Date.now();
      this.purge(now);
      const existing = this.servers.get(data.id);
      if (!existing && this.servers.size >= this.maxServers) {
        return res.status(503).json({ error: 'the tracker is full' });
      }
      this.servers.set(data.id, {
        id: data.id,
        version: data.version,
        hostName: data.hostName,
        modules: [...data.modules].sort(),
        requestsPerDay: data.requestsPerDay,
        forecast: data.forecast,
        // shown only to this server's logged-in administrators (isAdministrator)
        administratorEmail: data.administratorEmail || null,
        firstSeen: existing ? existing.firstSeen : now,
        lastSeen: now,
        posts: (existing ? existing.posts : 0) + 1
      });
      this.scheduleSave();
      res.json({ accepted: true });
    } finally {
      this.stats.countRequest('submit', Date.now() - start);
    }
  }

  /** The servers heard from within the keep period, by host name */
  current(now = Date.now()) {
    this.purge(now);
    return [...this.servers.values()].sort((a, b) =>
      (a.hostName || '￿').localeCompare(b.hostName || '￿') || a.firstSeen - b.firstSeen);
  }

  /**
   * Whether the request is from a logged-in administrator of this server: only they see the
   * servers' administrators' email addresses
   */
  isAdministrator(req) {
    try {
      const user = auth.currentUser(req);
      return Boolean(user && user.isAdmin);
    } catch {
      return false;
    }
  }

  handleJson(req, res) {
    const start = Date.now();
    try {
      const now = Date.now();
      const admin = this.isAdministrator(req);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({
        generatedAt: new Date(now).toISOString(),
        keepHours: this.keepMs / HOUR_MS,
        servers: this.current(now).map(s => ({
          hostName: s.hostName, version: s.version, modules: s.modules, requestsPerDay: s.requestsPerDay,
          forecast: s.forecast, firstSeen: new Date(s.firstSeen).toISOString(), lastSeen: new Date(s.lastSeen).toISOString(),
          ...(admin ? { administratorEmail: s.administratorEmail || null } : {})
        }))
      });
    } finally {
      this.stats.countRequest('json', Date.now() - start);
    }
  }

  handlePage(req, res) {
    const start = Date.now();
    try {
      const now = Date.now();
      const admin = this.isAdministrator(req);
      const html = htmlServer.renderPage(TEMPLATE_NAME, 'FHIRsmith Servers', this.renderList(this.current(now), now, { admin }),
        { processingTime: Date.now() - start });
      res.setHeader('Content-Type', 'text/html');
      // (an administrator's page has the email addresses: never kept by a cache)
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(html);
    } catch (error) {
      trackerLog.error('Error rendering the tracker page:', error);
      htmlServer.sendErrorResponse(res, TEMPLATE_NAME, error);
    } finally {
      this.stats.countRequest('page', Date.now() - start);
    }
  }

  renderList(servers, now, { admin = false } = {}) {
    const hours = Math.round(this.keepMs / HOUR_MS);
    const n = (v) => Number(v).toLocaleString('en-US');
    let html = `<p>The FHIRsmith servers that have posted in the last ${hours} hours: ${n(servers.length)}. ` +
      'Each server posts an hour after it starts and then daily, unless its administrator has turned that off ' +
      '(<a href="https://github.com/HealthIntersections/FHIRsmith/blob/main/CONFIGURATION.md#server-tracker">how</a>). ' +
      'Requests a day are over the time since the server\'s last post, or forecast from the time it has been up when that is less than a day. ' +
      'The links are to the servers as their host names say, by https: not every server answers there, or to everyone. ' +
      'Also as <a href="/tracker/servers.json">JSON</a>.</p>';
    if (admin) {
      html += '<p><strong>Administrators only:</strong> the Administrator column has the address each server gives for its administrator ' +
        '(<code>server.administratorEmail</code>). It is sent solely so the FHIRsmith team can contact them about operational or security problems: ' +
        'use it for nothing else, and don\'t pass it on.</p>';
    }
    if (servers.length === 0) {
      return html + '<p>No servers have posted.</p>';
    }
    const total = servers.reduce((t, s) => t + s.requestsPerDay, 0);
    html += '<table class="grid">';
    html += `<caption>${n(servers.length)} server${servers.length === 1 ? '' : 's'}, ${n(total)} requests a day between them</caption>`;
    html += '<thead><tr><th scope="col">Host name</th><th scope="col">Version</th><th scope="col">Modules</th>' +
      '<th scope="col">Requests a day</th><th scope="col">Last heard from</th><th scope="col">First heard from</th>' +
      (admin ? '<th scope="col">Administrator</th>' : '') + '</tr></thead><tbody>';
    for (const s of servers) {
      html += '<tr>';
      // a link to the server, as its host name says: https, though not every server answers it
      // (the name was checked as a host name when it was posted, so it's escaped only to be sure)
      html += `<td>${s.hostName ? `<a href="https://${escape(s.hostName)}/" rel="nofollow noopener noreferrer">${escape(s.hostName)}</a>` : '<em>(none given)</em>'}</td>`;
      html += `<td>${escape(s.version)}</td>`;
      html += `<td>${s.modules.length ? s.modules.map(m => escape(m)).join(', ') : '<em>(none)</em>'}</td>`;
      html += `<td style="text-align: right">${n(s.requestsPerDay)}${s.forecast ? ' <em>(forecast)</em>' : ''}</td>`;
      html += `<td>${ago(s.lastSeen, now)}</td>`;
      html += `<td>${escape(formatDate(s.firstSeen))}</td>`;
      if (admin) {
        html += `<td>${s.administratorEmail ? `<a href="mailto:${escape(s.administratorEmail)}">${escape(s.administratorEmail)}</a>` : '<em>(none given)</em>'}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';

    // how many run each version
    const versions = new Map();
    for (const s of servers) {
      versions.set(s.version, (versions.get(s.version) || 0) + 1);
    }
    html += '<table class="grid"><caption>Versions</caption><thead><tr><th scope="col">Version</th><th scope="col">Servers</th></tr></thead><tbody>';
    for (const [v, c] of [...versions].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
      html += `<tr><td>${escape(v)}</td><td style="text-align: right">${n(c)}</td></tr>`;
    }
    html += '</tbody></table>';
    return html;
  }

  /** Forget the servers not heard from within the keep period */
  purge(now = Date.now()) {
    let dropped = false;
    for (const [id, s] of this.servers) {
      if (now - s.lastSeen > this.keepMs) {
        this.servers.delete(id);
        dropped = true;
      }
    }
    if (dropped) {
      this.scheduleSave();
    }
  }

  load() {
    if (!this.file) {
      return;
    }
    try {
      const list = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      for (const s of Array.isArray(list) ? list : []) {
        if (s && typeof s.id === 'string' && Number.isFinite(s.lastSeen)) {
          this.servers.set(s.id, s);
        }
      }
      this.purge();
    } catch (error) {
      if (error.code !== 'ENOENT') {
        trackerLog.warn(`Unable to read ${this.file}: ${error.message} - starting with no servers`);
      }
    }
  }

  scheduleSave() {
    if (!this.file || this.saveTimer) {
      return;
    }
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.save();
    }, SAVE_DELAY_MS);
    if (this.saveTimer.unref) {
      this.saveTimer.unref();
    }
  }

  save() {
    if (!this.file) {
      return;
    }
    try {
      const tmp = this.file + '.tmp';
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(tmp, JSON.stringify([...this.servers.values()]));
      fs.renameSync(tmp, this.file);
    } catch (error) {
      trackerLog.error(`Unable to save ${this.file}: ${error.message}`);
    }
  }

  dailyReport({ since, now }) {
    const { plural } = require('../library/server/daily-report');
    const servers = this.current(now);
    const fresh = servers.filter(s => s.firstSeen > since).length;
    const sentences = [`${plural(servers.length, 'server')} heard from in the last ${Math.round(this.keepMs / HOUR_MS)} hours, ${fresh} of them new.`];
    if (this.stats) {
      const counts = this.stats.countsSince(since, now);
      sentences.push(`${plural(counts.operations.submit || 0, 'submission')} received.`);
    }
    return sentences.join(' ');
  }

  async shutdown() {
    clearInterval(this.purgeTimer);
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.save();
  }

  getStatus() {
    return { enabled: true, servers: this.servers.size };
  }
}

module.exports = TrackerModule;
module.exports.validateSubmission = validateSubmission;
