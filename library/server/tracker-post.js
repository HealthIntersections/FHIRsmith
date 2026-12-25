// library/server/tracker-post.js
// Every FHIRsmith server says it exists to the server tracker (tracker/, running at
// https://www.healthintersections.com.au/tracker), an hour after it starts and then once a
// day: its FHIRsmith version, its host name, which modules it runs, roughly how many
// requests a day it serves and how many since its last post, whether it runs as a cluster,
// whether npm audit has found known vulnerabilities in its packages, and
// server.administratorEmail if it is set - solely so the FHIRsmith
// team can contact the server's administrator about operational or security problems; the
// tracker shows it only to its own logged-in administrators. Nothing else - no other
// configuration, no addresses, no content.
//
// An administrator who doesn't want this sets, at the top level of config.json:
//   "tracker": { "post": false }
// (see CONFIGURATION.md, "Server tracker"). "tracker.url" sends the posts somewhere else.
//
// Under the launcher (cluster.md) only the master posts, with the cluster's request count.
// A server whose hostName is localhost, or any other name for the local machine (isLocalHost),
// never posts: it's a developer's copy.

const fs = require('fs');
const crypto = require('crypto');
const axios = require('axios');

const DEFAULT_URL = 'https://www.healthintersections.com.au/tracker';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const FIRST_POST_MS = HOUR_MS;
const TIMEOUT_MS = 15000;
// an email address, as config-check checks server.administratorEmail
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{1,60}$/;
// a rate measured over less than this is a forecast
const FULL_DAY_MS = 23 * HOUR_MS;

// The number every submission carries. It's not a secret - it's here for anyone to read - but
// the tracker accepts nothing without it, which keeps out what posts to any URL it finds.
// Scrambled so a search of the source for the tracker's URL doesn't turn it up next to it.
const SCRAMBLED = [28, 41, 33, 61, 5, 16, 237, 255, 250, 163, 151, 195, 154, 132, 223, 250, 175, 227, 245, 236, 132, 216, 204, 214, 54, 111, 32, 33];

function magicNumber() {
  return SCRAMBLED.map((c, i) => String.fromCharCode(c ^ ((0x5a + i * 7) & 0xff))).join('');
}

// the names developers give their own copies: the local machine, and local.fhir.org (which
// resolves to 127.0.0.1)
const LOCAL_NAMES = ['localhost', 'localhost.localdomain', 'local.fhir.org', '0.0.0.0', '::', '::1'];

/**
 * Whether a host name (as config.hostName has it, perhaps with a port, perhaps a URL) names
 * the local machine: localhost and its subdomains, 127.x.x.x, ::1, 0.0.0.0, local.fhir.org and its
 * subdomains. A server so named is a development copy, and isn't tracked
 */
function isLocalHost(hostName) {
  if (typeof hostName !== 'string') {
    return false;
  }
  let host = hostName.trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[/?#].*$/, '');
  const bracketed = /^\[([^\]]*)\](:\d+)?$/.exec(host);
  if (bracketed) {
    host = bracketed[1];
  } else if ((host.match(/:/g) || []).length === 1) {
    host = host.substring(0, host.indexOf(':'));
  }
  host = host.replace(/\.$/, '');
  return LOCAL_NAMES.includes(host) || host.endsWith('.localhost') || host.endsWith('.local.fhir.org') ||
    /^127(\.\d{1,3}){3}$/.test(host) || host === '0:0:0:0:0:0:0:1';
}

/**
 * This server's identity for the tracker: a random UUID, made once and kept in the data folder,
 * so that two servers with the same host name (or none) are two servers. Without a writable
 * data folder, a new one each run.
 */
function serverId(file) {
  try {
    const id = fs.readFileSync(file, 'utf8').trim();
    if (/^[0-9a-f-]{36}$/.test(id)) {
      return id;
    }
  } catch {
    // not made yet
  }
  const id = crypto.randomUUID();
  try {
    fs.writeFileSync(file, id + '\n');
  } catch {
    // this run only
  }
  return id;
}

class TrackerPoster {
  /**
   * @param {Object} config - the top-level "tracker" block (may be undefined)
   * @param {Object} options
   * @param {Object} options.log
   * @param {string} options.version - FHIRsmith's version
   * @param {string|null} options.hostName - config.hostName
   * @param {string|null} [options.administratorEmail] - config.server.administratorEmail
   * @param {() => string[]} options.modules - the modules running, at the time of a post
   * @param {() => number} options.requestCount - requests served since startup (the cluster's, on the master)
   * @param {boolean} [options.cluster] - whether this server runs as a cluster (under the launcher)
   * @param {() => (boolean|null)} [options.vulnerabilities] - whether npm audit has found known vulnerabilities,
   *   at the time of a post; null when that isn't known (the check is off, or hasn't run)
   * @param {string} options.idFile - where this server's tracker id is kept
   * @param {Function} [options.httpPost] - (url, body, options) => Promise, axios.post by default
   */
  constructor(config, options) {
    this.config = config || {};
    this.log = options.log;
    this.version = options.version;
    this.hostName = options.hostName || null;
    this.administratorEmail = typeof options.administratorEmail === 'string' && EMAIL.test(options.administratorEmail.trim())
      ? options.administratorEmail.trim() : null;
    this.modules = options.modules;
    this.requestCount = options.requestCount;
    this.cluster = Boolean(options.cluster);
    this.vulnerabilities = options.vulnerabilities || (() => null);
    this.idFile = options.idFile;
    this.httpPost = options.httpPost || ((url, body, opts) => axios.post(url, body, opts));
    this.url = this.config.url || DEFAULT_URL;
    this.timers = [];
    this.id = null;
    // the rate is measured from here to the next post that gets through
    this.since = Date.now();
    this.countThen = 0;
    this.lastPost = null; // {time, ok, message}
  }

  get enabled() {
    return this.config.post !== false && !isLocalHost(this.hostName);
  }

  start() {
    if (this.config.post === false) {
      this.log.info('Server tracker: not posting (tracker.post is false)');
      return;
    }
    if (isLocalHost(this.hostName)) {
      this.log.info(`Server tracker: not posting (hostName ${this.hostName} is a development copy)`);
      return;
    }
    this.since = Date.now();
    this.countThen = this.requestCount();
    this.log.info(`Server tracker: this server's version, host name, modules, request rate and count, whether it is a cluster and whether npm audit has found vulnerabilities${this.administratorEmail ? ', and server.administratorEmail,' : ''} will be posted to ${this.url} ` +
      'in an hour, then daily ("tracker": {"post": false} in config.json turns this off - see CONFIGURATION.md)');
    const first = setTimeout(() => void this.post(), FIRST_POST_MS);
    const repeat = setInterval(() => void this.post(), DAY_MS);
    for (const t of [first, repeat]) {
      if (t.unref) {
        t.unref();
      }
      this.timers.push(t);
    }
  }

  stop() {
    for (const t of this.timers) {
      clearTimeout(t);
      clearInterval(t);
    }
    this.timers = [];
  }

  /** What is posted, at `now` */
  submission(now = Date.now()) {
    if (!this.id) {
      this.id = serverId(this.idFile);
    }
    const elapsed = Math.max(now - this.since, 60 * 1000);
    const count = Math.max(0, this.requestCount() - this.countThen);
    const vulnerabilities = this.vulnerabilities();
    return {
      magic: magicNumber(),
      id: this.id,
      version: this.version,
      hostName: this.hostName,
      modules: [...new Set(this.modules())].sort(),
      requestsPerDay: Math.round(count * DAY_MS / elapsed),
      forecast: elapsed < FULL_DAY_MS,
      // the requests since the last post that got through: the tracker adds them up
      requests: count,
      cluster: this.cluster,
      // npm audit has found known vulnerabilities (left out when the check is off, or hasn't run)
      ...(typeof vulnerabilities === 'boolean' ? { vulnerabilities } : {}),
      // for contacting the administrator about operational or security problems only
      ...(this.administratorEmail ? { administratorEmail: this.administratorEmail } : {})
    };
  }

  async post(now = Date.now()) {
    const body = this.submission(now);
    try {
      await this.httpPost(this.url, body, { timeout: TIMEOUT_MS, headers: { 'Content-Type': 'application/json' }, maxRedirects: 0 });
      // the next rate is from here
      this.since = now;
      this.countThen = this.requestCount();
      this.lastPost = { time: now, ok: true };
      this.log.info(`Server tracker: posted to ${this.url}`);
    } catch (error) {
      // the rate goes on being measured from the last post that got through
      const why = error.response ? `HTTP ${error.response.status}` : (error.code || error.message);
      this.lastPost = { time: now, ok: false, message: why };
      this.log.warn(`Server tracker: unable to post to ${this.url}: ${why}`);
    }
  }
}

module.exports = { TrackerPoster, magicNumber, isLocalHost, DEFAULT_URL, EMAIL };
