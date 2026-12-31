//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The sqlite-v2 terminology files a manager can load from the server, instead of uploading them
 * (they are up to a few GB): only the files the tx library (the tx module's librarySource YAML)
 * names as snomed, loinc or rxnorm sources (or snomed-v2, loinc-v2, rxnorm-v2: the same), since the tx server must have every version
 * the module has (it serves them: mappings/readme.md). Each is
 *   - in the terminology cache (the tx module's: <data>/terminology-cache), and a terminology
 *     file (cs-v2.js reads its header to tell); or
 *   - not there yet: it is downloaded from the library's base URL, into this module's own folder
 *     (never the tx module's cache, which a half-finished download would break), for the load
 *     task that needs it, and removed after it.
 * A request names a file; only a name on this list is ever opened or downloaded.
 *
 * @module mappings/server-files
 */

const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');
const { Readable, Transform } = require('stream');
const yaml = require('yaml');
const { readV2HeaderOffThread } = require('../tx/view/cs-v2');
const { SQLITE_V2_SYSTEMS, SQLITE_V2_ALIASES, parseSourceType } = require('../tx/library/terminology-file-sources');

// the code systems of the library's sqlite-v2 source types that mappings loads from: SNOMED CT,
// LOINC and RxNorm, under their -v2 names or their plain ones (snomed:, loinc:, rxnorm: - the
// same source types, tx/library/terminology-file-sources.js; tx.fhir.org.yml uses the plain names)
const TYPE_URIS = Object.freeze(Object.fromEntries(Object.values(SQLITE_V2_ALIASES).map(type => [type, SQLITE_V2_SYSTEMS[type]])));
// a file changed this recently may still be being written (a tx download)
const SETTLE_MS = 60 * 1000;
// a download that receives nothing for this long is given up
const STALL_MS = 120 * 1000;
// how many files' headers are read at once (each read is a worker thread with the file open)
const HEADER_READS = 4;

/** a plain file name: no folders, nothing hidden */
function safeName(name) {
  return typeof name === 'string' && name.length > 0 && name.length <= 255 && path.basename(name) === name &&
    !name.startsWith('.') && !name.includes('\\') && !name.includes('\0');
}

/**
 * fn(item) for each item, at most `limit` at a time; the results in the items' order
 * @returns {Promise<Array>}
 */
async function inParallel(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return out;
}

class ServerFiles {
  /**
   * @param {{cacheDir: string, librarySource?: string|null, log?: Object}} options
   */
  constructor({ cacheDir, librarySource = null, log = null }) {
    this.cacheDir = cacheDir;
    this.librarySource = librarySource;
    this.log = log;
    this.headers = new Map(); // name -> {key, header}: the header of a file as it was
  }

  /**
   * The library's base URL and its sqlite-v2 sources ({name, type, uri})
   * @returns {Promise<{baseUrl: string|null, sources: Array<{name: string, type: string, uri: string}>}>}
   */
  async library({ strict = false } = {}) {
    if (!this.librarySource) {
      return { baseUrl: null, sources: [] };
    }
    let config;
    try {
      config = yaml.parse(await fs.promises.readFile(this.librarySource, 'utf8'));
    } catch (e) {
      if (strict) {
        throw new Error(`Can't read the tx library ${this.librarySource}: ${e.message}`);
      }
      if (this.log) {
        this.log.warn(`mappings: can't read the tx library ${this.librarySource}: ${e.message}`);
      }
      return { baseUrl: null, sources: [] };
    }
    const sources = [];
    for (const source of Array.isArray(config && config.sources) ? config.sources : []) {
      if (typeof source !== 'string' || !source.includes(':')) {
        continue;
      }
      // (a ! or ? marker says how tx uses the version, not whether it's loaded: snomed: is snomed-v2:, and so on)
      const parsed = parseSourceType(source);
      let details = parsed.details;
      const type = SQLITE_V2_ALIASES[parsed.type] || parsed.type;
      if (!TYPE_URIS[type]) {
        continue;
      }
      if (details.lastIndexOf('=') > -1) {
        details = details.substring(0, details.lastIndexOf('='));
      }
      // first|second: tx uses the first if it's there, else downloads the second
      for (const name of details.split('|')) {
        if (safeName(name)) {
          sources.push({ name, type, uri: TYPE_URIS[type] });
        }
      }
    }
    const baseUrl = config && config.base && typeof config.base.url === 'string' ? config.base.url : null;
    return { baseUrl, sources };
  }

  /**
   * The header of a file in the cache (null: not a terminology file), read again only if the file
   * changed; read in a worker thread (counting a big file's maps takes seconds), once however many
   * requests ask while it is read
   * @returns {Promise<Object|null>}
   */
  headerOf(name, stat) {
    const key = `${stat.size}|${stat.mtimeMs}`;
    const known = this.headers.get(name);
    if (known && known.key === key) {
      return known.header;
    }
    const header = readV2HeaderOffThread(path.join(this.cacheDir, name));
    this.headers.set(name, { key, header });
    return header;
  }

  /**
   * The files that can be loaded. The headers of the files in the cache are read HEADER_READS at
   * a time (each in its own worker thread: headerOf)
   * @returns {Promise<Array<{name: string, present: boolean, size: number|null, uri: string, header: Object|null}>>}
   */
  async list() {
    const { baseUrl, sources } = await this.library();
    const seen = new Set();
    const wanted = sources.filter(s => !seen.has(s.name) && seen.add(s.name));
    const now = Date.now();
    const entries = await inParallel(wanted, HEADER_READS, async (s) => {
      let stat = null;
      try {
        stat = await fs.promises.stat(path.join(this.cacheDir, s.name));
      } catch (e) {
        stat = null;
      }
      if (stat && stat.isFile()) {
        // (one changed this recently may still be being written: a tx download)
        const header = now - stat.mtimeMs < SETTLE_MS ? null : await this.headerOf(s.name, stat);
        return header ? { name: s.name, present: true, size: stat.size, uri: header.url, header } : null;
      }
      return baseUrl ? { name: s.name, present: false, size: null, uri: s.uri, header: null } : null;
    });
    return entries.filter(Boolean).sort((a, b) => a.uri.localeCompare(b.uri) || a.name.localeCompare(b.name));
  }

  /**
   * Read the headers of the files in the cache now, in the background, so that the first page
   * that lists them (the files page, a code system's Manage page) doesn't wait for them: at
   * start-up. A request that comes while they are read waits for the same reads (headerOf)
   */
  warm() {
    this.list().catch((e) => {
      if (this.log) {
        this.log.warn(`mappings: reading the terminology files' headers: ${e.message}`);
      }
    });
  }

  /** The entry for a name, if it is on the list */
  async find(name) {
    if (!safeName(name)) {
      return null;
    }
    return (await this.list()).find(f => f.name === name) || null;
  }

  /** Where a file in the cache is */
  pathOf(name) {
    if (!safeName(name)) {
      throw new Error('Not a file name');
    }
    return path.join(this.cacheDir, name);
  }

  /**
   * Download a file the library names from its base URL
   * @param {string} name - on the list, not present
   * @param {string} target - where to write it
   * @param {function(string): Promise<void>} progress
   */
  async download(name, target, progress) {
    const { baseUrl, sources } = await this.library();
    if (!baseUrl || !sources.some(s => s.name === name)) {
      throw new Error(`${name} is not a file the tx library names`);
    }
    const url = (baseUrl.endsWith('/') ? baseUrl : baseUrl + '/') + encodeURIComponent(name);
    const controller = new AbortController();
    let stall = setTimeout(() => controller.abort(), STALL_MS);
    try {
      const response = await fetch(url, { signal: controller.signal, redirect: 'follow' });
      if (!response.ok || !response.body) {
        throw new Error(`Downloading ${url}: HTTP ${response.status}`);
      }
      const total = Number(response.headers.get('content-length')) || 0;
      let received = 0;
      let reported = 0;
      const mb = (n) => `${Math.round(n / 1e6).toLocaleString()} MB`;
      const counter = new Transform({
        transform(chunk, encoding, done) {
          received += chunk.length;
          clearTimeout(stall);
          stall = setTimeout(() => controller.abort(), STALL_MS);
          if (received - reported >= 50e6) {
            reported = received;
            progress(`Downloading ${name}: ${mb(received)}${total ? ` of ${mb(total)}` : ''}`).then(() => done(null, chunk), done);
          } else {
            done(null, chunk);
          }
        }
      });
      await pipeline(Readable.fromWeb(response.body), counter, fs.createWriteStream(target, { flags: 'wx' }));
      if (total && received !== total) {
        throw new Error(`Downloading ${url}: got ${received} bytes of ${total}`);
      }
    } catch (e) {
      await fs.promises.rm(target, { force: true });
      throw controller.signal.aborted ? new Error(`Downloading ${url}: nothing received for ${STALL_MS / 1000} seconds`) : e;
    } finally {
      clearTimeout(stall);
    }
  }
}

module.exports = { ServerFiles, safeName, TYPE_URIS };
