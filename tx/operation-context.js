const assert = require("assert");
const crypto = require("crypto");
const {Languages} = require("../library/i18n/languages");
const {isDebugging} = require("../library/utils/utilities");
const {Issue} = require("./library/operation-outcome");
const {CanonicalResource} = require("./library/canonical-resource");
const { sameAnswers, shareResourceIndex } = require('./library/scope-log');
const Logger = require("../library/server/logger");
const memoryGuard = require('../library/monitor/memory-guard');
const { englishMessage } = require('../library/i18n/i18nsupport');
const { markFilters } = require('./library/filter-memo');

// on a resource a client cache holds: the concepts of what providers remembered on its filters
// (see ResourceCache._noteMemo)
const MEMO_CONCEPTS = Symbol('memoConcepts');

// When this process started, in ms, and the compact form of it that cache-ids carry when
// the server has an instance code ("<code>.<start>.<uuid>"): base 36, 8 characters until
// 2059. An id with this server's code and an earlier start was issued before a restart.
const PROCESS_START = Math.round(performance.timeOrigin);
const PROCESS_START_TOKEN = PROCESS_START.toString(36);

// The response header that tells a client whether a request it sent with a cache-id (X-Cache-Id)
// added the resources it supplied to that cache: "true" (all of them are in the cache now) or
// "false" (none of them were added). Every response to such a request has it, so a client can
// tell this from a response that didn't come from the server (a proxy's), which has none. See
// "Knowing what a request added" in the tools IG's terminology-caching page
const CACHE_ADDED_HEADER = 'X-Cache-Added';

function debugLog(error, message) {
  if (isDebugging()) {
    console.log(error, message);
  }
}

/**
 * Render a duration for a human reading an error message: coarse enough to read
 * at a glance, precise enough to compare against a configured timeout.
 * @param {number} ms - duration in milliseconds
 * @returns {string} e.g. "45 seconds", "31 minutes", "2 hours 5 minutes"
 */
function formatDuration(ms) {
  if (ms === null || ms === undefined || !isFinite(ms) || ms < 0) {
    return 'an unknown time';
  }
  const seconds = Math.round(ms / 1000);
  if (seconds < 90) {
    return `${seconds} second${seconds === 1 ? '' : 's'}`;
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 90) {
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  const h = `${hours} hour${hours === 1 ? '' : 's'}`;
  return rem === 0 ? h : `${h} ${rem} minute${rem === 1 ? '' : 's'}`;
}


class TimeTracker {
  constructor() {
    this.startTime = performance.now();
    this.steps = [];
  }

  step(note, prefix = null) {
    const elapsed = Math.round(performance.now() - this.startTime);
    if (typeof note === 'function') {
      this.steps.push({ elapsed, prefix, note });
    } else {
      this.steps.push(prefix ? `${elapsed}ms ${prefix}: ${note}` : `${elapsed}ms ${note}`);
    }
  }

  log() {
    return this.steps.map(s => {
      if (typeof s === 'string') {
        return s;
      }
      const text = typeof s.note === 'function' ? s.note() : s.note;
      return s.prefix ? `${s.elapsed}ms ${s.prefix}: ${text}` : `${s.elapsed}ms ${text}`;
    }).join('\n');
  }

  link() {
    const newTracker = new TimeTracker();
    newTracker.startTime = this.startTime;
    newTracker.steps = [...this.steps];
    return newTracker;
  }
}


/**
 * Thread-safe resource cache for tx-resource parameters
 * Stores resources by cache-id for reuse across requests
 */
class ResourceCache {
  logCacheOps = false;

  constructor(stats, maxTombstones = 1000) {
    this.stats = stats;
    this.cache = new Map();
    this.locks = new Map(); // For thread-safety with async operations
    this.log = Logger.getInstance().child({module: 'tx-cache'});
    // Running total of concepts across every resource in every entry, maintained
    // incrementally on each mutation so cache sizing/limits are O(1) to consult.
    // Each entry also carries its own `concepts` subtotal so removal/replacement
    // can adjust the total without rescanning.
    this.totalConcepts = 0;
    // High-water marks (never decremented) - the most caches and the most concepts
    // this cache has held at once, for capacity reporting.
    this.maxConcepts = 0;
    this.maxSizeValue = 0;
    // Tombstones: why a cache-id that this server *did* issue is no longer here.
    // Without these, an unknown cache-id is indistinguishable from one that was
    // never issued, and the client can't tell "your build released it early" from
    // "it sat idle too long" from "you're talking to the wrong server/instance" -
    // which is exactly the ambiguity that makes cache-id-unknown reports (see
    // issue #279) unfalsifiable. Bounded and insertion-ordered: oldest evicted
    // first, so this can never grow without limit on a long-running server.
    this.tombstones = new Map(); // cacheId -> { reason, at, createdAt, lastUsed, idleMs, maxAgeMs }
    this.maxTombstones = maxTombstones;
    // The idle timeout this cache is pruned against, in ms. The cache doesn't
    // enforce it (prune() is told the maxAge by its caller), it just reports it,
    // so a client polling $cache-control?mode=check can work out how often it needs
    // to poll instead of guessing. Null = not advertised.
    this.idleTimeoutMs = null;
    // This server instance's code (modules.tx.instanceCode), prefixed onto every
    // cache-id it issues as "<code>.<start>.<uuid>" (the shared store's ids are
    // "<code>.<generation>.<random>"). A proxy in front of several instances
    // routes on the prefix to get a cached request back to the one instance that
    // holds the cache (see nginx.md). Null = unprefixed ids (a single server).
    this.instanceCode = null;
    // Most concepts one cache may hold (a request that would take it over drops it), and most
    // all the caches may hold between them (the least recently used caches are
    // dropped to stay under it). Set from cacheMaxConcepts / cacheMaxTotalConcepts.
    this.maxConceptsPerCache = ResourceCache.MAX_CONCEPTS_PER_CACHE;
    this.maxTotalConcepts = ResourceCache.MAX_TOTAL_CONCEPTS;
    // Most concepts a resource the cache holds may have for a client to send it again (as a
    // tx-resource, for the same cache): cacheResendMaxConcepts. Infinity = any
    this.maxResendConcepts = ResourceCache.MAX_RESEND_CONCEPTS;
    // whether that also applies to the operation's own valueSet or codeSystem: cacheResendPrimary
    this.resendCheckPrimary = false;
  }

  // Defaults for cacheMaxConcepts and cacheMaxTotalConcepts. 250,000 is about 10x the
  // largest IG Publisher session measured on build.fhir.org (Nov 2026: 24,048 concepts);
  // the total is 4 such full caches, about 250 MB of heap at about 250 bytes a concept.
  static MAX_CONCEPTS_PER_CACHE = 250000;
  static MAX_TOTAL_CONCEPTS = 1000000;
  // Default for cacheResendMaxConcepts: a client that has a cache doesn't send what it holds
  // again (fhir-core keeps a list of what it has sent), so sending a big one again is a client
  // that isn't keeping track, and pays for it in uploads (tx.fhir.org, 2026-11: 12-40 MB bodies)
  static MAX_RESEND_CONCEPTS = 20000;

  /**
   * Set the concept limits (see the constructor). Infinity = no limit.
   * @param {number} perCache
   * @param {number} total
   */
  setLimits(perCache, total) {
    this.maxConceptsPerCache = perCache;
    this.maxTotalConcepts = total;
  }

  /**
   * Set cacheResendMaxConcepts and cacheResendPrimary (see the constructor). Infinity = no limit
   * @param {number} n
   * @param {boolean} [checkPrimary=false]
   */
  setResendLimit(n, checkPrimary = false) {
    this.maxResendConcepts = n;
    this.resendCheckPrimary = !!checkPrimary;
  }

  /**
   * The concepts of the resource with the same type, url and version as resource that the cache
   * cacheId holds (as the cache counts them), or null if it holds none
   * @param {string} cacheId
   * @param {Object} resource
   * @returns {number|null}
   */
  heldConcepts(cacheId, resource) {
    const entry = this.cache.get(cacheId);
    if (!entry || !resource) {
      return null;
    }
    const key = this._resourceKey(resource);
    const held = entry.resources.find(r => r && this._resourceKey(r) === key);
    return held ? this._conceptsOf(held) : null;
  }

  /**
   * Run fn (synchronous: add, set, start) with a different most concepts for one cache: a client
   * logged in may have a bigger cache than cacheMaxConcepts (cacheMaxConceptsLoggedIn). The
   * limit is the request's: a cache that grew big with a login is dropped by a request without
   * one that adds to it. The memos providers keep on a cache's value sets stay within the
   * usual limit
   * @param {number|undefined} perCache - the limit for this request; none, or not more than the usual, changes nothing
   * @param {function(): *} fn
   */
  withConceptLimit(perCache, fn) {
    if (!(perCache > this.maxConceptsPerCache)) {
      return fn();
    }
    const usual = this.maxConceptsPerCache;
    this.maxConceptsPerCache = perCache;
    try {
      return fn();
    } finally {
      this.maxConceptsPerCache = usual;
    }
  }

  /**
   * Refuse a change that would take one cache over its limit.
   * @param {string} cacheId
   * @param {number} concepts - what the cache would hold
   */
  _checkLimit(cacheId, concepts) {
    if (concepts > this.maxConceptsPerCache) {
      // (in English: the worker translates it into the request's language)
      const err = new Issue('error', 'too-costly', null, 'CACHE_START_TOO_BIG',
        `The cache '${cacheId}' would hold ${concepts} concepts, more than this server allows in one cache (${this.maxConceptsPerCache}, cacheMaxConcepts)`, 'too-costly', 422).handleAsOO(422);
      err.msgParams = [cacheId, concepts, this.maxConceptsPerCache];
      throw err;
    }
  }

  /**
   * Drop the least recently used caches (never the one just changed) while the
   * caches hold more concepts than allowed between them.
   * @param {string} keep - the cache-id just changed
   */
  _evict(keep) {
    while (this.totalConcepts > this.maxTotalConcepts) {
      let oldest = null;
      for (const [cacheId, entry] of this.cache.entries()) {
        if (cacheId !== keep && (!oldest || entry.lastUsed < oldest[1].lastUsed)) {
          oldest = [cacheId, entry];
        }
      }
      if (!oldest) {
        return;
      }
      const [cacheId, entry] = oldest;
      this.totalConcepts -= entry.concepts || 0;
      this._recordTombstone(cacheId, entry, 'evicted');
      this.log.info(`cache-id '${cacheId}': dropped to make room (held ${entry.concepts} concepts; the caches may hold ${this.maxTotalConcepts} in all)`);
      this.cache.delete(cacheId);
    }
  }

  /**
   * Set the instance code that is prefixed onto the cache-ids this cache issues.
   * 1-16 letters and digits: the code is followed by a '.', a proxy has to be able
   * to match it with a simple pattern, and the whole id must stay a valid FHIR id. Empty/null/undefined means no prefix.
   *
   * @param {string|null|undefined} code
   * @throws {Error} if the code is not letters and digits
   */
  setInstanceCode(code) {
    this.instanceCode = ResourceCache.checkInstanceCode(code);
  }

  /**
   * Validate an instance code from config.
   * @param {string|null|undefined} code
   * @returns {string|null} the code, or null for none (empty/null/undefined)
   * @throws {Error} if the code is not letters and digits
   */
  static checkInstanceCode(code) {
    if (code === undefined || code === null || code === '') {
      return null;
    }
    // At most 16 characters: the cache-id goes back to the client as a FHIR id
    // (valueId), which is capped at 64 - and "<code>." plus the 8-character start,
    // a '.' and a 36-character UUID (or the shared store's two 22-character tokens)
    // have to fit.
    if (typeof code !== 'string' || !/^[A-Za-z0-9]{1,16}$/.test(code)) {
      throw new Error(`tx instanceCode '${code}' is not valid: it must be 1-16 letters and digits`);
    }
    return code;
  }

  /**
   * Mint a new cache-id: a UUID, or "<instanceCode>.<start>.<uuid>" when this server
   * has an instance code, where <start> is when this process started (base 36), so a
   * later process can tell an id issued before a restart from one never issued.
   * Minting only - the caller creates the entry with set(), or uses start().
   * @returns {string}
   */
  newCacheId() {
    const uuid = crypto.randomUUID();
    return this.instanceCode ? `${this.instanceCode}.${PROCESS_START_TOKEN}.${uuid}` : uuid;
  }

  /**
   * Create a cache ($cache-control?mode=start): mint its id, store the resources.
   * @param {Array} resources
   * @param {boolean} sealed
   * @returns {string} the new cache-id
   */
  start(resources, sealed = false) {
    const cacheId = this.newCacheId();
    this.set(cacheId, resources, sealed);
    return cacheId;
  }

  /**
   * When the process that issued a cache-id with this server's instance code started
   * (ms), or null if the id doesn't say (no code, another code, or the older
   * "<code>.<uuid>" form).
   * @param {string} cacheId
   * @returns {number|null}
   */
  issuedStartOf(cacheId) {
    if (!this.instanceCode || typeof cacheId !== 'string') {
      return null;
    }
    const parts = cacheId.split('.');
    if (parts.length !== 3 || parts[0] !== this.instanceCode || !/^[0-9a-z]{1,10}$/.test(parts[1])) {
      return null;
    }
    return parseInt(parts[1], 36);
  }

  /**
   * The instance code in a cache-id, or null if it has none. Ids this server mints
   * are either a bare UUID (no '.') or "<code>.<...>": "<code>.<start>.<uuid>" from the
   * memory store, "<code>.<generation>.<random>" from the shared one.
   * @param {string} cacheId
   * @returns {string|null}
   */
  static issuerOf(cacheId) {
    const dot = typeof cacheId === 'string' ? cacheId.indexOf('.') : -1;
    return dot > 0 ? cacheId.substring(0, dot) : null;
  }

  /**
   * Tell the cache what idle timeout it is being pruned against, so it can report
   * it to clients. Purely informational - pruning is driven by prune()'s argument.
   * @param {number} ms
   */
  setIdleTimeout(ms) {
    this.idleTimeoutMs = ms;
  }

  /**
   * Record why a cache-id stopped existing, so a later request carrying that id
   * can be told what actually happened to it rather than a list of maybes.
   *
   * @param {string} cacheId - The cache identifier
   * @param {Object} entry - The entry being removed (for its timings)
   * @param {'closed'|'expired'|'cleared'|'evicted'|'discarded'} reason - How it went away:
   *   `closed` = the client released it with $cache-control?mode=end;
   *   `expired` = it went unused for longer than the idle timeout;
   *   `cleared` = the server dropped every cache at once;
   *   `evicted` = it was dropped, least recently used, to make room for others.
   *   `discarded` = a request would have taken it over cacheMaxConcepts.
   * @param {Object} [extra] - Reason-specific detail (e.g. idleMs, maxAgeMs)
   */
  _recordTombstone(cacheId, entry, reason, extra = {}) {
    // Re-inserting moves it to the end of the insertion order, so an id that
    // died twice (created, expired, re-issued, closed) reports its latest fate.
    this.tombstones.delete(cacheId);
    this.tombstones.set(cacheId, {
      reason,
      at: Date.now(),
      createdAt: entry ? entry.createdAt : null,
      lastUsed: entry ? entry.lastUsed : null,
      ...extra
    });
    while (this.tombstones.size > this.maxTombstones) {
      // Map iterates in insertion order, so the first key is the oldest record.
      this.tombstones.delete(this.tombstones.keys().next().value);
    }
  }

  /**
   * What happened to a cache-id that isn't in the cache. Null means this server
   * has no record of ever issuing it: either it never did, or the id was issued
   * by a different server/instance/endpoint, or this process has restarted since.
   *
   * @param {string} cacheId - The cache identifier
   * @returns {Object|null} the tombstone record, or null
   */
  tombstone(cacheId) {
    return this.tombstones.get(cacheId) || null;
  }

  /**
   * The message to report for a cache-id that isn't here: which of the three
   * fates it met, with the numbers that make it checkable - or, when there's no
   * record of it and its prefix names another instance, that it was routed here
   * by mistake. Both throw sites
   * (worker.setupAdditionalResources and batchValidate.frontLoadBatch) use this
   * so they can never drift apart.
   *
   * @param {string} cacheId - The cache identifier
   * @returns {{messageId: string, params: Array}} message id and its parameters,
   *   which always start with the cache-id itself.
   */
  describeMissing(cacheId) {
    const t = this.tombstone(cacheId);
    if (!t) {
      // Our own code: the id says when the process that issued it started. An earlier
      // start is a cache lost to a restart; this process's start, one it never issued
      const issuedStart = this.issuedStartOf(cacheId);
      if (issuedStart !== null && issuedStart < PROCESS_START) {
        return { messageId: 'CACHE_ID_LOST_TO_RESTART', params: [cacheId, formatDuration(Date.now() - PROCESS_START)] };
      }
      if (issuedStart !== null) {
        return { messageId: 'CACHE_ID_NEVER_ISSUED', params: [cacheId, formatDuration(Date.now() - PROCESS_START), this.maxTombstones] };
      }
      // No record of it here. If its prefix names a different instance, say so:
      // that's a routing problem (proxy misconfigured, or the owning instance is
      // down and the request fell through to a backup), not a lifecycle one.
      const issuer = ResourceCache.issuerOf(cacheId);
      if (issuer && issuer !== this.instanceCode) {
        return this.instanceCode
          ? { messageId: 'CACHE_ID_OTHER_INSTANCE', params: [cacheId, issuer, this.instanceCode] }
          : { messageId: 'CACHE_ID_OTHER_INSTANCE_UNNAMED', params: [cacheId, issuer] };
      }
      return { messageId: 'CACHE_ID_UNKNOWN', params: [cacheId] };
    }
    const ago = formatDuration(Date.now() - t.at);
    switch (t.reason) {
      case 'closed':
        return { messageId: 'CACHE_ID_CLOSED', params: [cacheId, ago, formatDuration(t.at - t.createdAt)] };
      case 'expired':
        return {
          messageId: 'CACHE_ID_EXPIRED',
          params: [cacheId, formatDuration(t.idleMs), formatDuration(t.maxAgeMs), ago]
        };
      case 'evicted':
        return { messageId: 'CACHE_ID_EVICTED', params: [cacheId, ago] };
      case 'discarded':
        return { messageId: 'CACHE_ID_DISCARDED', params: [cacheId, ago, t.limit] };
      default:
        return { messageId: 'CACHE_ID_CLEARED', params: [cacheId, ago] };
    }
  }

  /**
   * Number of dead cache-ids this cache still remembers the fate of.
   * @returns {number}
   */
  tombstoneCount() {
    return this.tombstones.size;
  }

  /**
   * Report on a cache-id without touching it. Deliberately read-only, and
   * deliberately separate from touch(): a client asking "is my cache still alive?"
   * wants to know how idle it had become, and reading after a refresh would always
   * answer zero. Callers that are keeping the cache alive read the status first,
   * then touch.
   *
   * @param {string} cacheId - The cache identifier
   * @returns {Object} `{exists: false}` for a cache-id that isn't here, otherwise
   *   `{exists: true, sealed, resources, concepts, idleMs, ageMs, timeoutMs}`.
   */
  status(cacheId) {
    const entry = this.cache.get(cacheId);
    if (!entry) {
      return { exists: false };
    }
    const now = Date.now();
    return {
      exists: true,
      sealed: !!entry.sealed,
      resources: entry.resources.length,
      concepts: entry.concepts || 0,
      idleMs: now - entry.lastUsed,
      ageMs: entry.createdAt ? now - entry.createdAt : null,
      timeoutMs: this.idleTimeoutMs
    };
  }

  /**
   * What a cache holds, for $cache-control?mode=list: the type, url and version of each
   * resource, in the order they were added (the key a later request names them by is the url
   * and version). Nothing is built or read but the index. Null if there is no such cache.
   * @param {string} cacheId
   * @returns {{resourceType: string|null, url: string|null, version: string|null}[]|null}
   */
  list(cacheId) {
    const entry = this.cache.get(cacheId);
    if (!entry) {
      return null;
    }
    return entry.resources.filter(r => !!r).map(r => ({
      resourceType: r.resourceType || null,
      url: r.url ?? null,
      version: r.version ?? null
    }));
  }

  /**
   * Reset a cache's idle clock without reading or changing its contents - the
   * keepalive behind $cache-control?mode=check. A client whose traffic is absorbed
   * by its own local cache can otherwise let a cache it is still relying on go idle
   * past the timeout, and only find out when it finally needs the server again.
   *
   * @param {string} cacheId - The cache identifier
   * @returns {boolean} true if the cache existed and was refreshed
   */
  touch(cacheId) {
    const entry = this.cache.get(cacheId);
    if (!entry) {
      return false;
    }
    entry.lastUsed = Date.now();
    if (this.logCacheOps) {
      this.log.info(`cache-id '${cacheId}': touched (idle clock reset)`);
    }
    return true;
  }

  /**
   * Update the high-water marks after a mutation that may have grown the cache.
   */
  _trackMax() {
    if (this.totalConcepts > this.maxConcepts) {
      this.maxConcepts = this.totalConcepts;
    }
    if (this.cache.size > this.maxSizeValue) {
      this.maxSizeValue = this.cache.size;
    }
  }

  /**
   * Concept count of a single cached resource, or 0 if it doesn't expose one.
   * @param {Object} resource
   * @returns {number}
   */
  _conceptsOf(resource) {
    if (!resource) {
      return 0;
    }
    return (typeof resource.conceptCount === 'function' ? resource.conceptCount() : 0) + (resource[MEMO_CONCEPTS] || 0);
  }

  /**
   * Make this cache the keeper of what providers remember on the filters of a resource it
   * holds (library/filter-memo.js): they count as concepts the cache holds, so they come under
   * its limits, and go when it goes
   * @param {string} cacheId
   * @param {Object} resource
   */
  _keepFilterMemos(cacheId, resource) {
    const cache = this;
    markFilters(resource, {
      note: (fc, sym, key, size) => cache._noteMemo(cacheId, resource, size),
      touch: () => {}
    });
  }

  /**
   * A provider wants to remember a result of size concepts on a filter of resource: kept
   * (counted) unless the resource is no longer in the cache, or it would take the cache over
   * its limit (the result is then worked out again when next needed)
   * @returns {boolean}
   */
  _noteMemo(cacheId, resource, size) {
    const entry = this.cache.get(cacheId);
    if (!entry || !entry.resources.includes(resource) || entry.concepts + size > this.maxConceptsPerCache) {
      return false;
    }
    Object.defineProperty(resource, MEMO_CONCEPTS, { value: (resource[MEMO_CONCEPTS] || 0) + size, enumerable: false, configurable: true, writable: true });
    entry.concepts += size;
    this.totalConcepts += size;
    this._evict(cacheId);
    this._trackMax();
    return true;
  }

  /**
   * Get resources for a cache-id
   * @param {string} cacheId - The cache identifier
   * @returns {Array} Array of resources, or empty array if not found
   */
  get(cacheId) {
    const entry = this.cache.get(cacheId);
    if (entry) {
      entry.lastUsed = Date.now();
      if (this.logCacheOps) {
        this.log.info(`cache-id '${cacheId}': hit, returning ${entry.resources.length} resource(s): ${entry.resources.map(r => this._resourceKey(r)).join(', ')}`);
      }
      const copy = [...entry.resources]; // Return a copy
      shareResourceIndex(entry.resources, copy);
      return copy;
    }
    if (this.logCacheOps) {
      this.log.info(`cache-id '${cacheId}': miss (no entry)`);
    }
    return [];
  }

  /**
   * Check if a cache-id exists
   * @param {string} cacheId - The cache identifier
   * @returns {boolean}
   */
  has(cacheId) {
    return this.cache.has(cacheId);
  }

  /**
   * Whether a cache is sealed. A sealed cache holds only the resources it was
   * created with (at $cache-control?mode=start) and does not grow as further
   * resources are seen on subsequent operations. An unsealed cache accumulates
   * every resource it sees. Unknown/absent cache-ids report false.
   * @param {string} cacheId - The cache identifier
   * @returns {boolean}
   */
  isSealed(cacheId) {
    const entry = this.cache.get(cacheId);
    return entry ? !!entry.sealed : false;
  }

  /**
   * Add resources to a cache-id (merges with existing)
   * @param {string} cacheId - The cache identifier
   * @param {Array} resources - Resources to add
   */
  add(cacheId, resources) {
    if (!resources || resources.length === 0) return;

    // These resources are being retained under a cache-id (they persist across
    // the batch), so mark them cached: their filter elements survive, and a
    // provider may memoise resolved filter analysis on them (see filter()/fc).
    // Inline tx-resources that never enter this pool stay unmarked.
    for (const resource of resources) {
      if (resource) {
        // non-enumerable: internal marker only, must never serialise into a
        // response or be copied by structuredClone/spread when a VS is cloned.
        Object.defineProperty(resource, 'isCached', { value: true, enumerable: false, configurable: true, writable: true });
      }
    }

    // What this request brings on its own (a resource sent twice counted once). If that alone is
    // more than one cache may hold, no cache can take it - a new one would be dropped too, and the
    // client would retry in vain - so the request is refused as too costly (422), and the cache,
    // which isn't the problem, is kept
    const own = new Map();
    for (const resource of resources) {
      own.set(this._resourceKey(resource), this._conceptsOf(resource));
    }
    let ownConcepts = 0;
    for (const n of own.values()) {
      ownConcepts += n;
    }
    if (ownConcepts > this.maxConceptsPerCache) {
      // (in English: the worker translates it into the request's language - see addToClientCache)
      const err = new Issue('error', 'too-costly', null, 'CACHE_REQUEST_TOO_BIG',
        `This request's resources hold ${ownConcepts} concepts, more than this server allows in one cache (${this.maxConceptsPerCache}, cacheMaxConcepts), so no cache can hold them`, 'too-costly', 422).handleAsOO(422);
      err.msgParams = [ownConcepts, this.maxConceptsPerCache];
      throw err;
    }

    const entry = this.cache.get(cacheId) || { resources: [], createdAt: Date.now(), lastUsed: Date.now(), concepts: 0 };
    // Merge resources, avoiding duplicates by url+version, into a copy: a change that would
    // take the cache over its limit discards the cache instead.
    const merged = [...entry.resources];
    let concepts = entry.concepts;
    for (const resource of resources) {
      const key = this._resourceKey(resource);
      const existingIndex = merged.findIndex(r => this._resourceKey(r) === key);
      if (existingIndex >= 0) {
        // Replace existing: count the difference
        concepts += this._conceptsOf(resource) - this._conceptsOf(merged[existingIndex]);
        merged[existingIndex] = resource;
        if (this.logCacheOps) {
          this.log.info(`cache-id '${cacheId}': replaced ${key}`);
        }
      } else {
        concepts += this._conceptsOf(resource);
        merged.push(resource);
        if (this.logCacheOps) {
          this.log.info(`cache-id '${cacheId}': added ${key}`);
        }
      }
    }
    if (concepts > this.maxConceptsPerCache) {
      // The client can't do anything with a cache it can't add to, so drop it, and don't
      // perform this request: the next request with this id is told it was discarded
      // (CACHE_ID_DISCARDED).
      if (this.cache.has(cacheId)) {
        this.totalConcepts -= entry.concepts || 0;
        this.cache.delete(cacheId);
      }
      this._recordTombstone(cacheId, entry, 'discarded', { limit: this.maxConceptsPerCache });
      this.log.info(`cache-id '${cacheId}': discarded (would hold ${concepts} concepts; one cache may hold ${this.maxConceptsPerCache})`);
      // Answered as every other cache that is gone is (404, tx-issue-type cache-id-unknown), so a
      // client needs one rule: forget what it thinks the server has, start a new cache, and send
      // the request again (it has not been performed). The message id says why it is gone.
      const params = [cacheId, this.maxConceptsPerCache];
      const err = new Issue('error', 'not-found', null, 'CACHE_ID_DISCARDED_TOO_BIG',
        `The cache '${cacheId}' grew too large: this request would have taken it over ${this.maxConceptsPerCache} concepts, ` +
        'the most this server allows in one cache (cacheMaxConcepts), so the server has dropped the cache. ' +
        'This operation has not been performed. Start a new cache, and send the request again', 'cache-id-unknown', 404).handleAsOO(404);
      err.msgParams = params;
      throw err;
    }
    this.totalConcepts += concepts - entry.concepts;
    entry.resources = merged;
    entry.concepts = concepts;
    for (const resource of resources) {
      if (resource) {
        this._keepFilterMemos(cacheId, resource);
      }
    }

    entry.lastUsed = Date.now();
    this.cache.set(cacheId, entry);
    this._evict(cacheId);
    this._trackMax();
  }

  /**
   * Set resources for a cache-id (replaces existing)
   * @param {string} cacheId - The cache identifier
   * @param {Array} resources - Resources to set
   * @param {boolean} [sealed=false] - If true, the cache is fixed at these
   *   resources and will not grow when further resources are seen later.
   */
  set(cacheId, resources, sealed = false) {
    if (this.logCacheOps) {
      this.log.info(`cache-id '${cacheId}': set (replace all, sealed=${!!sealed}) with ${resources.length} resource(s): ${resources.map(r => this._resourceKey(r)).join(', ')}`);
    }
    // Retained under a cache-id - mark cached so providers may memoise resolved
    // filter analysis on their filter elements (see filter()/fc).
    for (const resource of resources) {
      if (resource) {
        // non-enumerable: internal marker only, must never serialise into a
        // response or be copied by structuredClone/spread when a VS is cloned.
        Object.defineProperty(resource, 'isCached', { value: true, enumerable: false, configurable: true, writable: true });
      }
    }
    let concepts = 0;
    for (const resource of resources) {
      concepts += this._conceptsOf(resource);
    }
    this._checkLimit(cacheId, concepts);
    // Drop the old entry's contribution, then count the replacement.
    const existing = this.cache.get(cacheId);
    if (existing) {
      this.totalConcepts -= existing.concepts || 0;
    }
    this.totalConcepts += concepts;
    this.cache.set(cacheId, {
      resources: [...resources],
      createdAt: existing ? existing.createdAt : Date.now(),
      lastUsed: Date.now(),
      concepts,
      sealed: !!sealed
    });
    for (const resource of resources) {
      if (resource) {
        this._keepFilterMemos(cacheId, resource);
      }
    }
    // This id is alive again, so any record of its previous death is now wrong.
    this.tombstones.delete(cacheId);
    this._evict(cacheId);
    this._trackMax();
  }

  /**
   * Clear a specific cache-id. This is the client-initiated release path
   * ($cache-control?mode=end), so a cache that existed is tombstoned as `closed`:
   * a later request still carrying the id gets told the client let it go, rather
   * than being sent looking for an expiry that never happened.
   *
   * @param {string} cacheId - The cache identifier
   */
  clear(cacheId) {
    const entry = this.cache.get(cacheId);
    if (entry) {
      this.totalConcepts -= entry.concepts || 0;
      this._recordTombstone(cacheId, entry, 'closed');
      if (this.logCacheOps) {
        this.log.info(`cache-id '${cacheId}': closed by client after ${formatDuration(Date.now() - entry.createdAt)} (held ${entry.resources.length} resource(s))`);
      }
    }
    this.cache.delete(cacheId);
  }

  /**
   * Clear all cached entries
   */
  clearAll() {
    for (const [cacheId, entry] of this.cache.entries()) {
      this._recordTombstone(cacheId, entry, 'cleared');
    }
    this.cache.clear();
    this.totalConcepts = 0;
  }

  /**
   * Remove entries older than maxAge milliseconds
   * @param {number} maxAge - Maximum age in milliseconds
   */
  prune(maxAge = 3600000) { // Default 1 hour
    if (this.stats) {
      this.stats.task("Client Cache", `Pruning (${this.cache.size} entries)`);
    }
    let i = 0;
    const now = Date.now();
    for (const [cacheId, entry] of this.cache.entries()) {
      const idleMs = now - entry.lastUsed;
      if (idleMs > maxAge) {
        i++;
        this.totalConcepts -= entry.concepts || 0;
        // Record the *measured* idle time, not the configured timeout: the sweep
        // runs periodically, so a cache can sit dead for up to one sweep interval
        // past the timeout, and only the measured figure lets a client line the
        // expiry up against its own request log.
        this._recordTombstone(cacheId, entry, 'expired', { idleMs, maxAgeMs: maxAge });
        if (this.logCacheOps) {
          this.log.info(`cache-id '${cacheId}': expired after ${formatDuration(idleMs)} idle (timeout ${formatDuration(maxAge)})`);
        }
        this.cache.delete(cacheId);
      }
    }
    if (this.stats) {
      this.stats.taskDone("Client Cache", `Pruned ${i} of ${this.cache.size} entries`);
    }
  }

  /**
   * Get the number of cached entries
   * @returns {number}
   */
  size() {
    return this.cache.size;
  }

  /**
   * Total number of concepts held across every entry in the cache. Maintained
   * incrementally, so this is O(1).
   * @returns {number}
   */
  conceptCount() {
    return this.totalConcepts;
  }

  /**
   * Highest number of concepts this cache has held at once (high-water mark).
   * @returns {number}
   */
  maxConceptCount() {
    return this.maxConcepts;
  }

  /**
   * Highest number of caches (cache-ids) this cache has held at once.
   * @returns {number}
   */
  maxSize() {
    return this.maxSizeValue;
  }

  /**
   * Number of concepts held under a single cache-id (0 if unknown).
   * @param {string} cacheId
   * @returns {number}
   */
  conceptCountFor(cacheId) {
    const entry = this.cache.get(cacheId);
    return entry ? (entry.concepts || 0) : 0;
  }

  /**
   * Generate a key for a resource based on url and version
   * @param {Object} resource - The resource
   * @returns {string}
   */
  _resourceKey(resource) {
    const url = resource.url || resource.id || '';
    const version = resource.version || '';
    const type = resource.resourceType || '';
    return `${type}|${url}|${version}`;
  }
}

/**
 * How many codes the expansion caches may hold between them - one budget for the server, shared
 * by the caches of all its endpoints. An expansion's cost in memory is roughly proportional to the
 * number of codes in it (about 0.8 KB each, for SNOMED CT pages with displays), so counting codes
 * bounds the memory the caches use without measuring anything. When a new entry takes the total
 * over the budget, the least recently used entries - from whichever cache - are dropped.
 */
class ExpansionCacheBudget {
  /**
   * Assumed memory per cached code, used to derive the default budget from the heap size
   */
  static BYTES_PER_CODE = 1024;

  /**
   * Share of the heap the default budget allows the caches
   */
  static HEAP_SHARE = 0.25;

  /**
   * The default budget: a quarter of the heap limit (node's --max-old-space-size, or its default),
   * at BYTES_PER_CODE a code
   * @returns {number}
   */
  static defaultMaxCodes() {
    const heapLimit = require('v8').getHeapStatistics().heap_size_limit;
    return Math.floor(heapLimit * ExpansionCacheBudget.HEAP_SHARE / ExpansionCacheBudget.BYTES_PER_CODE);
  }

  /**
   * @param {number} [maxCodes] - how many codes the caches may hold; 0 or missing = the default
   */
  constructor(maxCodes = 0) {
    this.maxCodes = maxCodes > 0 ? maxCodes : ExpansionCacheBudget.defaultMaxCodes();
    this.total = 0;
    // every entry of every cache sharing this budget, least recently used first
    this.lru = new Map();
  }

  /**
   * Add an entry (already in its cache) and drop the least recently used entries while over budget
   */
  add(entry) {
    this.lru.set(entry, true);
    this.total += entry.codes;
    for (const old of this.lru.keys()) {
      if (this.total <= this.maxCodes) {
        break;
      }
      old.owner.evictEntry(old);
    }
  }

  touch(entry) {
    if (this.lru.delete(entry)) {
      this.lru.set(entry, true);
    }
  }

  remove(entry) {
    if (this.lru.delete(entry)) {
      this.total -= entry.codes;
    }
  }
}

/**
 * The number of codes in an expansion (all levels of a hierarchical one)
 * @param {Object} expansion - an expanded ValueSet (wrapper or JSON)
 * @returns {number}
 */
function countExpansionCodes(expansion) {
  const json = expansion && expansion.jsonObj ? expansion.jsonObj : expansion;
  let count = 0;
  const walk = (list) => {
    for (const c of list || []) {
      count++;
      if (c.contains) {
        walk(c.contains);
      }
    }
  };
  walk(json && json.expansion ? json.expansion.contains : null);
  return count;
}

/**
 * Cache for expanded ValueSets
 * Stores expansions keyed by hash of (valueSet, params, additionalResources)
 * Only caches expansions that took longer than the minimum cache time
 * Bounded by an entry count, and by a budget of codes (see ExpansionCacheBudget), which may be
 * shared with other caches
 */
class ExpansionCache {
  /**
   * Minimum time (ms) an expansion must take before we cache it
   */
  static MIN_CACHE_TIME_MS = 250;

  /**
   * Default maximum number of cached entries
   */
  static DEFAULT_MAX_SIZE = 1000;

  /**
   * @param {Object} stats - ServerStats instance (or null)
   * @param {number} [maxSize] - Maximum number of entries to keep (default 1000)
   * @param {number} [memoryThresholdMB] - Heap usage in MB that triggers dropping oldest half (0 = disabled)
   * @param {ExpansionCacheBudget} [budget] - the budget of codes, shared with other caches (default: one of its own)
   * @param {number} [minCacheTimeMs] - Minimum expansion time (ms) to cache (default 250; 0 = cache every expansion)
   */
  constructor(stats, maxSize = ExpansionCache.DEFAULT_MAX_SIZE, memoryThresholdMB = 0, budget = null, minCacheTimeMs = ExpansionCache.MIN_CACHE_TIME_MS) {
    this.stats = stats;
    this.budget = budget || new ExpansionCacheBudget();
    // least recently used first (get moves an entry to the end)
    this.cache = new Map();
    this.maxSize = maxSize;
    this.memoryThresholdBytes = memoryThresholdMB * 1024 * 1024;
    this.minCacheTimeMs = (typeof minCacheTimeMs === 'number' && Number.isFinite(minCacheTimeMs) && minCacheTimeMs >= 0)
      ? minCacheTimeMs
      : ExpansionCache.MIN_CACHE_TIME_MS;
    // When true, every expansion is cached regardless of how long it took
    // (bypasses MIN_CACHE_TIME_MS). Used by the test runner to force the cache
    // path so cache correctness (e.g. language in the key) is exercised.
    this.forceCaching = false;
    // the expansions kept by what they used (setScoped): for each key of a value set and its
    // parameters, the entries, with what each found in the request's resources
    this.scoped = new Map();
  }

  /**
   * Most expansions kept by what they used, for one value set and its parameters (different
   * resources behind the same value set: a client's own version of a code system, say)
   */
  static MAX_SCOPED_PER_KEY = 8;

  /**
   * An expansion kept by what it used (setScoped): one for this value set and parameters
   * (baseKey: computeKey with no additional resources) whose queries find the same in these
   * resources. A client's cache grows through an IG build, and each build starts another: keyed
   * on all of it, as computeKey is, the same value set was never found twice
   * @param {string} baseKey
   * @param {Object[]} resources - the request's additional resources
   * @returns {Object|null}
   */
  getScoped(baseKey, resources) {
    const entries = this.scoped.get(baseKey);
    if (!entries) {
      return null;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!this.cache.has(e.key)) {
        // dropped from the cache since
        entries.splice(i--, 1);
        continue;
      }
      if (sameAnswers(e.dependencies, resources)) {
        return this.get(e.key);
      }
    }
    if (entries.length === 0) {
      this.scoped.delete(baseKey);
    }
    return null;
  }

  /**
   * Keep an expansion by what it used (as set: only if it took long enough)
   * @param {string} baseKey - computeKey with no additional resources
   * @param {{kind: string, args: Array, answer: string}[]} dependencies - ScopeLog.dependencies()
   * @param {Object} expansion
   * @param {number} durationMs
   * @returns {boolean} whether it was kept
   */
  setScoped(baseKey, dependencies, expansion, durationMs) {
    const key = crypto.createHash('sha256').update(baseKey + '||scoped:' + JSON.stringify(dependencies)).digest('hex');
    if (!this.set(key, expansion, durationMs)) {
      return false;
    }
    let entries = this.scoped.get(baseKey);
    if (!entries) {
      entries = [];
      this.scoped.set(baseKey, entries);
    }
    const i = entries.findIndex(e => e.key === key);
    if (i >= 0) {
      entries.splice(i, 1);
    }
    entries.unshift({ key, dependencies });
    if (entries.length > ExpansionCache.MAX_SCOPED_PER_KEY) {
      entries.length = ExpansionCache.MAX_SCOPED_PER_KEY;
    }
    return true;
  }

  /**
   * Compute a hash key for an expansion request.
   * This must hash the actual content of resources, not just their identity,
   * because clients can submit variations on the same ValueSet/CodeSystem.
   *
   * @param {Object|ValueSet} valueSet - The ValueSet to expand (wrapper or JSON)
   * @param {Object} params - Parameters resource (tx-resource and valueSet params excluded)
   * @param {Array} additionalResources - Additional resources in scope (CodeSystem/ValueSet wrappers)
   * @param {number} [limit] - the most codes the response may hold (the request's
   *   x-too-costly-threshold, else the configured externalLimit): the same request under a lower
   *   limit can be a 422, or lose its total, so it is a different answer
   * @param {boolean} [anyPage] - the key of the expansion pages are sliced from: count and
   *   offset left out (ExpandWorker, pages past the first)
   * @returns {string} Hash key
   */
  computeKey(valueSet, params, additionalResources, limit = null, anyPage = false) {
    const keyParts = [];
    if (anyPage) {
      keyParts.push('pages');
    }

    // ValueSet content - always hash the full JSON content
    // The ValueSet might be a wrapper class or raw JSON
    const vsJson = valueSet.jsonObj || valueSet;
    keyParts.push(`vs:${JSON.stringify(vsJson)}`);

    // Parameters - filter out tx-resource and valueSet params, sort for consistency
    if (params) {
      keyParts.push(`params:`+params.hashSource(anyPage));
    }
    if (limit != null) {
      keyParts.push(`limit:${limit}`);
    }

    // Additional resources - hash the full content of each resource
    // Resources are now CodeSystem/ValueSet wrappers, not raw JSON
    if (additionalResources && additionalResources.length > 0) {
      const resourceHashes = additionalResources
          .map(r => {
            // A wrapper remembers its hash (CanonicalResource.expansionKeyHash): a cache-id's
            // resources come with every $expand, and serialising and hashing them all
            // each time was most of the cost of a cached request. Raw JSON is hashed the
            // same way, so the key is the same either way.
            return typeof r.expansionKeyHash === 'function'
              ? r.expansionKeyHash()
              : CanonicalResource.computeExpansionKeyHash(r.jsonObj || r);
          })
          .sort();
      keyParts.push(`additional:${resourceHashes.join(',')}`);
    }

    // Create SHA256 hash of the combined key
    const keyString = keyParts.join('||');
    return crypto.createHash('sha256').update(keyString).digest('hex');
  }


  /**
   * Get a cached expansion
   * @param {string} key - Hash key from computeKey()
   * @returns {Object|null} Cached expanded ValueSet or null
   */
  get(key) {
    const entry = this.cache.get(key);
    if (entry) {
      entry.lastUsed = Date.now();
      entry.hitCount++;
      this.cache.delete(key);
      this.cache.set(key, entry);
      this.budget.touch(entry);
      return entry.expansion;
    }
    return null;
  }

  /**
   * Check if a cached expansion exists
   * @param {string} key - Hash key
   * @returns {boolean}
   */
  has(key) {
    return this.cache.has(key);
  }

  /**
   * Store an expansion in the cache (only if duration exceeds minimum)
   * @param {string} key - Hash key from computeKey()
   * @param {Object} expansion - The expanded ValueSet
   * @param {number} durationMs - How long the expansion took
   * @returns {boolean} True if cached, false if duration too short
   */
  set(key, expansion, durationMs) {
    // Only cache if expansion took significant time, unless forceCaching is on
    // (in which case everything is cached regardless of duration).
    if (!this.forceCaching && durationMs < this.minCacheTimeMs) {
      return false;
    }

    // an expansion bigger than the whole budget would only empty the caches
    const codes = countExpansionCodes(expansion);
    if (codes > this.budget.maxCodes) {
      return false;
    }

    this.clear(key);
    // Enforce max size before adding - evict the least recently used if needed
    if (this.cache.size >= this.maxSize) {
      this.evictOldest(1);
    }

    const entry = {
      owner: this,
      key: key,
      expansion: expansion,
      codes: codes,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      durationMs: durationMs,
      hitCount: 0
    };
    this.cache.set(key, entry);
    this.budget.add(entry);
    return true;
  }

  /**
   * Drop an entry (the budget drops this cache's entries through this)
   * @param {Object} entry
   */
  evictEntry(entry) {
    if (this.cache.get(entry.key) === entry) {
      this.cache.delete(entry.key);
    }
    this.budget.remove(entry);
  }

  /**
   * Evict the N oldest entries by lastUsed time
   * @param {number} count - Number of entries to evict
   * @returns {number} Number of entries actually evicted
   */
  evictOldest(count) {
    if (this.cache.size === 0 || count <= 0) return 0;

    // the map is in least recently used order
    const toEvict = [...this.cache.values()].slice(0, count);
    for (const entry of toEvict) {
      this.evictEntry(entry);
    }
    return toEvict.length;
  }

  /**
   * Drop the oldest half of entries (by lastUsed)
   * Called when memory pressure is detected
   * @returns {number} Number of entries evicted
   */
  evictOldestHalf() {
    const halfSize = Math.floor(this.cache.size / 2);
    return this.evictOldest(halfSize);
  }

  /**
   * Check memory usage and evict oldest half if over threshold
   * @returns {boolean} True if eviction was triggered
   */
  checkMemoryPressure() {
    if (this.stats) {
      this.stats.task('Expansion Cache', 'Checking Memory Pressure');
    }
    if (this.memoryThresholdBytes <= 0) return false;

    const heapUsed = process.memoryUsage().heapUsed;
    if (heapUsed > this.memoryThresholdBytes) {
      const i = this.evictOldestHalf();
      if (this.stats) {
        this.stats.taskDone('Expansion Cache', `Checked Memory Pressure: evicted half (${i} entries)`);
      }
      return true;
    }
    if (this.stats) {
      this.stats.taskDone('Expansion Cache', `Checked Memory Pressure - OK (${this.cache.size} entries)`);
    }
    return false;
  }

  /**
   * Clear a specific entry
   * @param {string} key - Hash key
   */
  clear(key) {
    const entry = this.cache.get(key);
    if (entry) {
      this.evictEntry(entry);
    }
  }

  /**
   * Clear all cached entries
   */
  clearAll() {
    for (const entry of [...this.cache.values()]) {
      this.evictEntry(entry);
    }
    this.scoped.clear();
  }

  /**
   * The codes the entries hold between them (what the budget counts)
   * @returns {number}
   */
  codeCount() {
    let count = 0;
    for (const entry of this.cache.values()) {
      count += entry.codes || 0;
    }
    return count;
  }

  /**
   * Get cache statistics.
   * NB: named getStats(), not stats() — the `stats` field (the ServerStats
   * passed to the constructor) would shadow a method called `stats`, making it
   * unreachable.
   * @returns {Object} Stats object
   */
  getStats() {
    let totalHits = 0;
    let codes = 0;
    for (const entry of this.cache.values()) {
      totalHits += entry.hitCount;
      codes += entry.codes;
    }
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      minCacheTimeMs: this.minCacheTimeMs,
      codes,
      budgetCodes: this.budget.total,
      budgetMaxCodes: this.budget.maxCodes,
      memoryThresholdMB: this.memoryThresholdBytes > 0 ? this.memoryThresholdBytes / (1024 * 1024) : 0,
      totalHits
    };
  }

  size() {
    return this.cache.size;
  }
}


const CHECK_FREQUENCY = 100;
// How long an operation may compute without yielding the event loop (ms).
// Node runs all JS on one thread: while a long operation executes, no other
// request is serviced - awaiting in-memory promises does not help, because
// resolved promises only bounce through the microtask queue, which runs before
// I/O. checkAndYield() awaits a real setImmediate every YIELD_INTERVAL ms of
// compute, so pending I/O (new connections, /metadata, timers) runs between
// slices and one heavy $expand can no longer time out every other client.
const YIELD_INTERVAL = 10;
const { setImmediate: yieldToEventLoop } = require('timers/promises');

class OperationContext {
  // Shared counter across all instances — only check RSS every CHECK_FREQUENCY calls
  static _checkCounter = 0;

  constructor(langs, i18n = null, id = null, timeLimit = 30, resourceCache = null, expansionCache = null) {
    this.i18n = i18n;
    this.langs = this._ensureLanguages(langs);
    this.id = id || this._generateId();
    this.startTime = performance.now();
    this.contexts = [];
    this.timeLimit = timeLimit * 1000; // Convert to milliseconds
    this.timeTracker = new TimeTracker();
    this.logEntries = [];
    this.resourceCache = resourceCache;
    this.expansionCache = expansionCache;
    // Server-issued cache-id carried on the request (X-Cache-Id header). Set once
    // per request from the header so every worker can consult it uniformly via
    // setupAdditionalResources, regardless of how that worker assembles its
    // Parameters (buildParameters, raw req.body, query/form). An explicit
    // cache-id *parameter* still takes precedence over this.
    this.cacheId = null;
    // The operation the request is for ('ValueSet/$expand', '$versions'), named in the
    // time-limit message; null when not known (no $operation in the path, or not a request)
    this.operationName = null;
    this.ecosystemForwarded = false; // see EcosystemResolver
    // the request's supplements that have the url of the code system they supplement, that this
    // operation looked that code system up with (see TerminologyWorker.noteSupplementsWithCodeSystemUrl).
    // Not shared with copies: a batch entry reports its own
    this.sameUrlSupplements = null;
    // how many requests answering this one sent to other servers (EcosystemResolver): if any,
    // it's counted as an external request (ServerStats.countExternalRequest). Shared with the
    // copies (a batch's entries), so what they send counts against the request
    this._external = { requests: 0 };
    // Whether this request added the resources it supplied to its client side cache, and what to
    // tell when it does (tx.js: the X-Cache-Added response header). Shared with the copies: a batch
    // entry that adds to the cache adds for the request
    this._cacheAdded = { added: false, onAdded: null };
    // Statements the code system providers used by this operation ask to be made to the client
    // (addClientStatement, from CodeSystemProvider._noteContent: licence notices, sent in X-Copyright-Statement headers and at the foot
    // of a page). Shared with the copies: a batch's entries are the same response. recorders: the
    // sets recordClientStatements is collecting into
    this._statements = { list: [], recorders: [] };
    // On a $batch-validate-code entry's context: the batch's own context (the request's),
    // which outlives the entry. Kept by copy(). Null outside a batch, and on the batch's own
    // context. What the batch knows before its entries run hangs off it (batchPrefetch).
    this.batch = null;
    // On a $batch-validate-code's own context, set by the batch worker before its entries
    // run: its prefetchCodes handles, by system|version (BatchPrefetch, batch-validate.js). An
    // entry passes its provider's to locate (tx/cs/cs-api.md, Batches)
    this.batchPrefetch = null;
    // On a $batch-validate-code's own context: the resources its entries were given (the
    // batch's tx-resources), as the first entry to use each wrapped it, for the others to
    // share (a WeakMap, raw resource -> a promise of the wrapped one: TerminologyWorker
    // wrapRawResourceAsync). Null until an entry wraps one
    this.wrappedResources = null;
    // Set by tx.js for the request, and shared with the copies (a batch's entries are the same
    // request, by the same client). undefined until set, and on a context that isn't a request's.
    // Sending a code system the server supports itself (TerminologyWorker.refuseSpecialCodeSystem):
    // the urls listed in modules.tx.specialCodeSystems, who to ask (server.administratorEmail), the
    // check for the role that allows it, and its answer, once asked (asked once per request)
    this.specialCodeSystems = undefined;
    this.administratorEmail = undefined;
    this.mayUploadSpecialCheck = undefined;
    this.mayUploadSpecial = undefined;
    // Logins (TXModule.checkLogin): whether the client is logged in, the client side cache limit
    // that applies to it (none: the cache's own), the bigger limit a login would give it, and the
    // rows an expansion may have without one
    this.loggedIn = undefined;
    this.cacheMaxConcepts = undefined;
    this.cacheMaxConceptsLoggedIn = undefined;
    this.anonymousMaxRows = undefined;
    this.debugging = isDebugging();
    // Providers opened during this operation that need their underlying
    // resources (sqlite connections, etc.) released when the operation ends.
    // Shared by reference with copy()'d contexts so a sub-operation's
    // providers are cleaned up by the parent request's closeProviders().
    // closed: closeProviders() has run, so one registered later (a build that
    // finished after the client went) is closed at once - nothing else will.
    // built: the providers built so far, factory -> variant -> provider (see
    // buildProviderOnce), kept with the list that
    // closes them, so whatever shares one shares the other.
    this._providers = { open: [], closed: false, built: new Map() };
    // Compute-time accounting for the deadline and for yielding. One object,
    // shared by reference with copy()'d contexts, so an operation and its
    // sub-operations (e.g. batch entries) draw down a single budget:
    //  - compute:    ms of compute consumed in completed slices
    //  - sliceStart: when the current compute slice began
    //  - lastYield:  when we last gave the event loop a turn
    //  - clientGone: set when the client disconnects before the response is sent
    // The deadline is measured in COMPUTE time, not wall-clock: once operations
    // time-share the event loop, wall-clock deadlines make concurrency itself
    // cause aborts (N ops each take N x as long), which turns client retries
    // into a failure amplifier. An operation that waited is not too costly;
    // one that consumed its compute budget is.
    this._clock = {
      compute: 0,
      sliceStart: this.startTime,
      lastYield: this.startTime,
      clientGone: false
    };

    this.timeTracker.step('tx-op');
  }

  _ensureLanguages(param) {
    assert(typeof param === 'string' || param instanceof Languages, 'Parameter must be string or Languages object');
    // a string is the request's Accept-Language header: an entry that can't be read is left out
    // (RFC 9110 12.5.4), as TxParameters does
    return typeof param === 'string' ? Languages.fromAcceptLanguage(param, this.i18n.languageDefinitions, false, true) : param;
  }

  _generateId() {
    return 'op_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
  }

  /** the number of requests sent to other servers for this operation (see EcosystemResolver) */
  get externalRequests() {
    return this._external.requests;
  }

  /** another request sent to another server for this operation */
  countExternalRequest() {
    this._external.requests++;
  }

  /** whether this request added the resources it supplied to its client side cache */
  get cacheAdded() {
    return this._cacheAdded.added;
  }

  /**
   * The resources this request supplied are in its client side cache now (all of them: the cache
   * adds a request's resources all together, or none of them). Said to the client in the
   * X-Cache-Added response header (see terminology-caching in the tools IG)
   */
  markCacheAdded() {
    this._cacheAdded.added = true;
    if (this._cacheAdded.onAdded) {
      this._cacheAdded.onAdded();
    }
  }

  /**
   * A server in the terminology ecosystem (or the ecosystem registry) that should have been able
   * to answer for a code system couldn't be asked: the operation reports it, so that a code
   * system that isn't found here because the server that has it is down doesn't read as one
   * that doesn't exist (see Provider.findInEcosystem). Shared with copies, like the count
   *
   * @param {string} vurl - the code system (url|version) it was for
   * @param {string} why - what went wrong, in words
   */
  noteEcosystemProblem(vurl, why) {
    if (!this._external.problems) {
      this._external.problems = new Map();
    }
    this._external.problems.set(vurl + ' ' + why, { vurl, why });
  }

  /**
   * A supplement the request carries has the url of the code system it supplements, and this
   * operation looked that code system up: the operation reports it with a warning
   * (see TerminologyWorker.sameUrlSupplementIssues)
   *
   * @param {string} vurl - the supplement's url|version (url, if it has no version)
   */
  noteSameUrlSupplement(vurl) {
    if (!this.sameUrlSupplements) {
      this.sameUrlSupplements = new Set();
    }
    this.sameUrlSupplements.add(vurl);
  }

  /**
   * What noteEcosystemProblem was told, in the order it was told
   * @returns {{vurl: string, why: string}[]}
   */
  ecosystemProblems() {
    return this._external.problems ? [...this._external.problems.values()] : [];
  }

  /**
   * A code system provider handed out content to this operation, and asks for a statement to be made
   * to the client (a licence or copyright notice: CodeSystemProvider._noteContent, and see
   * tx/library/client-statements.js). Each statement once, in
   * the order first asked for
   *
   * @param {string} text - plain text
   */
  addClientStatement(text) {
    if (!text) {
      return;
    }
    if (!this._statements.list.includes(text)) {
      this._statements.list.push(text);
    }
    for (const r of this._statements.recorders) {
      r.add(text);
    }
  }

  /**
   * The statements to make to the client (addClientStatement), in order
   * @returns {string[]}
   */
  clientStatements() {
    return [...this._statements.list];
  }

  /**
   * Run fn, noting the statements asked for while it runs (including ones this operation had asked
   * for already), so that a result kept for later operations (the expansion cache) can carry them:
   * a later operation answered from the cache builds no providers. Work running alongside fn in the
   * same operation can add to them too; a statement too many is better than one missing
   *
   * @template T
   * @param {function(): Promise<T>} fn
   * @returns {Promise<{result: T, statements: string[]}>}
   */
  async recordClientStatements(fn) {
    const recorder = new Set();
    this._statements.recorders.push(recorder);
    try {
      const result = await fn();
      return { result, statements: [...recorder] };
    } finally {
      const i = this._statements.recorders.indexOf(recorder);
      if (i >= 0) {
        this._statements.recorders.splice(i, 1);
      }
    }
  }

  /**
   * Create a copy of this operation context
   * @param {Object} [options]
   * @param {boolean} [options.ownProviders=false] - give the copy its own provider
   *   list instead of sharing this one. The caller must then call closeProviders()
   *   on the copy when its sub-operation is done (a batch does this per entry, so
   *   an entry's providers - and through them the entry's context and log - are
   *   released when the entry is answered, not held until the whole batch ends).
   * @returns {OperationContext}
   */
  copy(options = {}) {
    const newContext = new OperationContext(
        this.langs, this.i18n, this.id, this.timeLimit / 1000,
        this.resourceCache, this.expansionCache
    );
    newContext.contexts = [...this.contexts];
    newContext.startTime = this.startTime;
    newContext.timeTracker = this.timeTracker.link();
    newContext.logEntries = [...this.logEntries];
    newContext.debugging = this.debugging;
    newContext.operationName = this.operationName;
    newContext.cacheId = this.cacheId;
    newContext.usageTracker = this.usageTracker;
    newContext.ecosystemForwarded = this.ecosystemForwarded;
    newContext.specialCodeSystems = this.specialCodeSystems;
    newContext.administratorEmail = this.administratorEmail;
    newContext.mayUploadSpecialCheck = this.mayUploadSpecialCheck;
    newContext.mayUploadSpecial = this.mayUploadSpecial;
    newContext.loggedIn = this.loggedIn;
    newContext.cacheMaxConcepts = this.cacheMaxConcepts;
    newContext.cacheMaxConceptsLoggedIn = this.cacheMaxConceptsLoggedIn;
    newContext.anonymousMaxRows = this.anonymousMaxRows;
    newContext._external = this._external;
    newContext._cacheAdded = this._cacheAdded;
    newContext._statements = this._statements;
    newContext.batch = this.batch;
    // Share the same provider-cleanup list so providers opened by the copy
    // are released when the parent operation ends - unless the caller will
    // release them itself, with a list of its own.
    if (options.ownProviders) {
      newContext._providers = { open: [], closed: false, built: new Map() };
    } else {
      newContext._providers = this._providers;
    }
    // Share the compute clock: sub-operations spend the parent's budget.
    newContext._clock = this._clock;
    return newContext;
  }

  /**
   * The operation a request path is for, as the time-limit message names it: the $operation,
   * after the resource type when there is one ('ValueSet/$expand', 'ValueSet/123/$expand' ->
   * 'ValueSet/$expand', '$versions'). Null for a path with no $operation (read, search,
   * metadata). Only well-formed names are taken, as the path is client-supplied
   * @param {string} path - the request path, relative to the endpoint
   * @returns {string|null}
   */
  static operationNameFor(path) {
    let segments;
    try {
      segments = String(path || '').split('/').filter(seg => seg.length > 0).map(seg => decodeURIComponent(seg));
    } catch (e) {
      return null; // malformed %-encoding
    }
    const i = segments.findIndex(seg => /^\$[a-zA-Z][a-zA-Z0-9-]{0,63}$/.test(seg));
    if (i < 0) {
      return null;
    }
    return i > 0 && /^[A-Z][a-zA-Z]{0,63}$/.test(segments[0]) ? segments[0] + '/' + segments[i] : segments[i];
  }

  /**
   * Check if operation has exceeded time limit, or is pushing is over the memory limit
   * Skipped when running under debugger
   *
   * note: if the server pushes over the memory limit for the process, the process is terminated.
   * the memory check here is intended to prevent process termination on the grounds that some
   * big operation is pushing the limit. It might not be the big operation that is terminated first,
   * but eventually it'll get terminated.
   *
   * this is called a *lot* so it's important to be efficient. Only check every CHECK_FREQUENCY
   * times means that there could be a small overrun, but it's called often enough that the
   * overrun won't be that signiifcant
   *
   * @param {string} place - Location identifier for debugging
   * @returns {boolean} true if operation should be terminated
   */
  _checkTimeAndMemory(place) {
    // Time check - against compute time consumed, not wall clock (see _clock in
    // the constructor). For operations that never yield the two are identical,
    // so this changes nothing for paths that don't use checkAndYield().
    const elapsed = this.computeElapsed();
    if (elapsed > this.timeLimit) {
      const timeInSeconds = Math.round(this.timeLimit / 1000);
      this.log(`Operation took too long @ ${place} (${this.constructor.name})`);
      // CODESYSTEM_TOO_COSTLY_TIME names the operation and where it stopped; with no
      // operation to name, the plainer REQUEST_TOO_COSTLY_TIME (place is still on the error)
      const msgId = this.operationName ? 'CODESYSTEM_TOO_COSTLY_TIME' : 'REQUEST_TOO_COSTLY_TIME';
      const params = this.operationName ? [timeInSeconds, this.operationName, place] : [timeInSeconds];
      const message = this.i18n ? this.i18n.translate(msgId, this.langs, params) : englishMessage(msgId, params);
      const error = new Issue("error", "too-costly", null, msgId, message, "too-costly", 422);
      error.place = place;
      error.diagnostics = this.diagnostics();
      throw error;
    }
    // while ECL is being worked on, its own budget too (tx/sqlite-v2/ecl-budget.js)
    if (this.eclBudget && this.eclBudget.active) {
      this.eclBudget.check(place);
    }

    // Memory check (piggyback on same sample). Threshold and limit: library/monitor/memory-guard.js
    const rss = memoryGuard.overAbortThreshold(place);
    if (rss) {
      const usedGB = memoryGuard.gb(rss);
      const limitGB = memoryGuard.gb(memoryGuard._state.limit);
      const pct = Math.round(memoryGuard._state.abortFraction * 100);
      this.log(`Memory Limit: ${usedGB} GB of ${limitGB} GB limit @ ${place}`);
      const error = new Issue("error", "too-costly", null, null,
          `Operation aborted: server memory usage (${usedGB} GB) exceeds safe threshold (${pct}% of ${limitGB} GB limit) at ${place}`, "too-costly", 422).handleAsOO(422);
      // the whole operation stops: as an OperationOutcome, not a validation's result, and a
      // batch doesn't go on to its next entry
      error.memoryAbort = true;
      error.diagnostics = this.diagnostics();
      throw error;
    }
  }

  deadCheck(place = 'unknown') {
    if (this.debugging) {
      return false;
    }
    // a flag, so cheap: once the client has gone, stop at the next check, not the next yield
    if (this._clock.clientGone) {
      this.abandonIfClientGone(place);
    }

    if (++OperationContext._checkCounter < CHECK_FREQUENCY) {
      return false;
    }
    OperationContext._checkCounter = 0;

    this._checkTimeAndMemory(place);
    return false;
  }

  /**
   * Compute time this operation has consumed (ms): completed slices plus the
   * slice currently executing. Equals wall-clock elapsed for operations that
   * never yield.
   * @returns {number}
   */
  computeElapsed() {
    return this._clock.compute + (performance.now() - this._clock.sliceStart);
  }

  /**
   * Mark that the client for this operation disconnected before the response
   * was sent. The operation is aborted at its next check (deadCheck,
   * checkAndYield, waitFor) - there is no one left to send the result to.
   * (Wired up by the request middleware from the response 'close' event.)
   */
  markClientGone() {
    this._clock.clientGone = true;
  }

  /**
   * Whether the client has disconnected (markClientGone): the response has no one to go to
   */
  get clientGone() {
    return this._clock.clientGone === true;
  }

  /**
   * deadCheck plus cooperative yielding: call this (awaited) from long-running
   * loops in async code. Runs the normal deadCheck, and after every
   * YIELD_INTERVAL ms of continuous compute awaits a real setImmediate so the
   * event loop can service pending I/O - other requests keep getting answered
   * while this operation works. On resuming from a yield, aborts if the client
   * has disconnected in the meantime.
   *
   * Sync call sites keep using deadCheck(); the async loops that surround them
   * yield on their behalf, which caps unbroken compute at one loop iteration.
   *
   * @param {string} place - Location identifier for debugging
   */
  async _doYield(now, place) {
    // Close off this compute slice before suspending, so time spent waiting
    // for our next turn is not charged against the deadline.
    this._clock.compute += now - this._clock.sliceStart;
    this._clock.sliceStart = now;
    // Enforce the compute deadline and memory threshold whenever we actually
    // cross a yield interval — chunked async loops may call checkAndYield
    // fewer than CHECK_FREQUENCY times before consuming the whole budget.
    OperationContext._checkCounter = CHECK_FREQUENCY;
    this.deadCheck(place);
    await yieldToEventLoop();
    const resumed = performance.now();
    this._clock.sliceStart = resumed;
    this._clock.lastYield = resumed;
    this.abandonIfClientGone(place);
  }

  /**
   * Synchronous fast path for tight per-concept async loops:
   *   const y = opContext.maybeYield('place');
   *   if (y) await y;
   * Checks clientGone immediately on every call, checks time/memory every CHECK_FREQUENCY calls,
   * and reads performance.now() on every call. Returns null synchronously when no yield is due
   * so callers avoid Promise allocation and microtask suspension on the hot path.
   *
   * @param {string} place - Location identifier for debugging
   * @returns {Promise<void>|null}
   */
  maybeYield(place = 'unknown') {
    if (this.debugging) {
      return null;
    }
    const clock = this._clock;
    if (clock.clientGone) {
      this.abandonIfClientGone(place);
    }
    if (++OperationContext._checkCounter >= CHECK_FREQUENCY) {
      OperationContext._checkCounter = 0;
      this._checkTimeAndMemory(place);
    }
    const now = performance.now();
    if (now - clock.lastYield >= YIELD_INTERVAL) {
      return this._doYield(now, place);
    }
    return null;
  }

  async checkAndYield(place = 'unknown') {
    this.deadCheck(place);
    if (this.debugging) {
      return;
    }
    const now = performance.now();
    if (now - this._clock.lastYield >= YIELD_INTERVAL) {
      await this._doYield(now, place);
    }
  }

  /**
   * Await something this operation does not itself compute - typically a
   * shared structure another request is building - without charging the wait
   * to the compute deadline. The current compute slice is closed before
   * waiting and a new one opened after; aborts if the client disconnected
   * meanwhile.
   *
   * @param {Promise} promise
   * @param {string} place - Location identifier for debugging
   * @returns {Promise<*>} what the promise resolves to
   */
  async waitFor(promise, place = 'unknown') {
    const now = performance.now();
    this._clock.compute += now - this._clock.sliceStart;
    let result;
    try {
      result = await promise;
    } finally {
      const resumed = performance.now();
      this._clock.sliceStart = resumed;
      this._clock.lastYield = resumed;
    }
    this.abandonIfClientGone(place);
    return result;
  }

  /**
   * Throw (422, abandoned) if the client has disconnected (markClientGone). The error is
   * handled as an OperationOutcome (Issue.handleAsOO), so a validation doesn't report it as
   * its result, and a batch stops at it rather than carry on with the next entry.
   * @param {string} place - Location identifier for debugging
   */
  abandonIfClientGone(place) {
    if (this._clock.clientGone) {
      this.log(`Operation abandoned @ ${place}: client disconnected`);
      const error = new Issue("error", "too-costly", null, null,
          `Operation abandoned at ${place}: the client disconnected before the response was ready`, "too-costly", 422).handleAsOO(422);
      error.abandoned = true;
      error.diagnostics = this.diagnostics();
      throw error;
    }
  }

  unSeeAll() {
    this.contexts = [];
  }

  /**
   * Track a context URL and detect circular references
   * @param {string} vurl - Value set URL to track
   */
  seeContext(vurl) {
    if (this.contexts.includes(vurl)) {
      const contextList = '[' + this.contexts.join(', ') + ']';
      throw new Issue("error", "processing", null, 'VALUESET_CIRCULAR_REFERENCE', this.i18n.formatMessage(this.langs, 'VALUESET_CIRCULAR_REFERENCE', [vurl, contextList]), "vs-invalid").handleAsOO(400);
    }
    this.contexts.push(vurl);
  }

  /**
   * Stop tracking a context, once processing of that value set is finished. The tracked
   * contexts are the chain of value sets currently being processed, not every value set
   * seen in the operation: a value set used twice (imported by two others, or twice by
   * one) is not a circularity - only one that is reached again while it's being
   * processed is.
   * @param {string} vurl - the url passed to seeContext
   */
  unseeContext(vurl) {
    const i = this.contexts.lastIndexOf(vurl);
    if (i >= 0) {
      this.contexts.splice(i, 1);
    }
  }

  /**
   * Clear all tracked contexts
   */
  clearContexts() {
    this.contexts = [];
  }

  /**
   * Add a log entry with timestamp
   * @param {string} note - Log message
   */
  log(note) {
    const elapsed = Math.round(performance.now() - this.startTime);
    const logEntry = `${elapsed}ms ${note}`;
    this.logEntries.push(logEntry);
    this.timeTracker.step(note);
  }

  /**
   * Add a note specific to a value set. `note` may be a string or a zero-arg function
   * evaluated lazily only when the diagnostic log is read (e.g. `diagnostics=true` or
   * a time-limit / too-costly error).
   * @param {Object} vs - Value set object (should have vurl property)
   * @param {string|function(): string} note - Note (or lazy thunk) to add
   */
  addNote(vs, note) {
    const vurl = vs && vs.vurl ? vs.vurl : 'unknown-valueset';
    if (typeof note === 'function') {
      this.timeTracker.step(note, vurl);
      return;
    }
    const elapsed = Math.round(performance.now() - this.startTime);
    const logEntry = `${elapsed}ms ${vurl}: ${note}`;
    this.logEntries.push(logEntry);
    this.timeTracker.step(`${vurl}: ${note}`);
  }

  /**
   * Get diagnostic information including timing and logs
   * @returns {string}
   */
  diagnostics() {
    return this.timeTracker.log();
  }

  /**
   * Execute and time an async operation, logging if it exceeds threshold
   * @param {string} name - Operation name for logging
   * @param {Function} fn - Async function to execute
   * @param {number} warnThreshold - Log warning if operation exceeds this ms (default 50)
   * @returns {*} Result of the function
   */
  async timed(name, fn, warnThreshold = 50) {
    const start = performance.now();
    try {
      return await fn();
    } finally {
      const duration = performance.now() - start;
      if (duration > warnThreshold) {
        this.log(`SLOW: ${name} took ${Math.round(duration)}ms`);
      }
    }
  }

  /**
   * Get elapsed time since operation started
   * @returns {number} Elapsed time in milliseconds
   */
  elapsed() {
    return performance.now() - this.startTime;
  }

  /**
   * Get the request ID
   * @returns {string}
   */
  get reqId() {
    return this.id;
  }

  /**
   * Register a code-system provider whose resources (typically a sqlite
   * connection opened by factory.build()) should be released when the
   * operation ends. Providers without a close() method are ignored.
   * @param {Object} provider - The provider returned from factory.build()
   */
  registerProvider(provider) {
    // once: a provider can be shared within an operation (Provider.buildOnce)
    if (provider && typeof provider.close === 'function' && !this._providers.open.includes(provider)) {
      this._providers.open.push(provider);
      if (this._providers.closed) {
        this.closeProviders().catch(() => {});
      }
    }
  }

  /**
   * A provider built once for this operation (and the copies that share its providers) and
   * reused after that: a value set with an include per code asks for the same code system
   * once per include, and each build of a database-backed one is a connection held until
   * the operation ends. The promise is kept, so calls that overlap share one build; a failed
   * build is not kept, so the next call tries again. The caller registers the provider for
   * closing (registerProvider), as for any other.
   *
   * @param {Object} factory - the factory that builds it (the same factory object is the same
   *   code system and version, however it was looked up)
   * @param {string} variant - what else makes a different provider (see Provider.buildOnce:
   *   the supplements)
   * @param {function(): Promise<Object>} build
   * @returns {Promise<Object>}
   */
  buildProviderOnce(factory, variant, build) {
    let built = this._providers.built.get(factory);
    if (!built) {
      built = new Map();
      this._providers.built.set(factory, built);
    }
    let provider = built.get(variant);
    if (!provider) {
      provider = Promise.resolve(build());
      provider.catch(() => {
        if (built.get(variant) === provider) {
          built.delete(variant);
        }
      });
      built.set(variant, provider);
    }
    return provider;
  }

  /**
   * Close every provider registered during this operation, including through
   * a copy. Safe to call multiple times — the list is emptied each time. Errors
   * from individual close() calls are swallowed so one bad provider can't
   * prevent the others from releasing their resources.
   */
  async closeProviders() {
    this._providers.closed = true;
    // nothing closed is handed out again
    this._providers.built.clear();
    const providers = this._providers.open.splice(0);
    for (const p of providers) {
      try {
        await p.close();
      } catch (_e) {
        // Swallow — provider cleanup is best-effort.
      }
    }
  }

  /**
   * @type {Languages} languages specified in request
   */
  langs;
}

/**
 * Version rule modes for expansion parameters
 */
const ExpansionParamsVersionRuleMode = {
  DEFAULT: 0,
  CHECK: 1,
  OVERRIDE: 2
};

module.exports = {
  OperationContext,
  ExpansionParamsVersionRuleMode,
  TimeTracker,
  ResourceCache,
  ExpansionCache,
  ExpansionCacheBudget,
  countExpansionCodes,
  isDebugging,
  debugLog,
  formatDuration,
  PROCESS_START,
  CACHE_ADDED_HEADER
};
