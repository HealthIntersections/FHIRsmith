'use strict';
// The stored sets read from the files, kept between requests (settings.setCacheMB), least
// recently used dropped first. One per process.
//
// Every evaluation read the sets it needed from SQLite and deserialized them again: a client
// asking for 20 variants of one SNOMED CT refinement (tx.fhir.org, 2026-12) read the same value
// sets of the attribute 20 times, 1.5-2.3 s each, holding the event loop. Sets don't change while
// a file is open, so a set read once is good for every later request against that file (store.uid).
//
// The sets kept are frozen: they are shared between requests, and a change to one would change
// every later answer that uses it. (The engine treats sets as values already - an evaluation's
// own working set, `local`, shares them - so nothing changes them; a frozen one throws if
// anything tries.)

const { settings } = require('./settings');

class SetCache {
  constructor() {
    this.entries = new Map(); // key -> { bm, bytes }; Map order = LRU order
    this.bytes = 0;
    this.stats = { hits: 0, misses: 0, uncached: 0, evictions: 0 };
  }

  get maxBytes() { return settings.setCacheMB * 1048576; }

  get size() { return this.entries.size; }

  /** the set kept for key, or undefined */
  get(key) {
    const e = this.entries.get(key);
    if (!e) {
      this.stats.misses++;
      return undefined;
    }
    this.stats.hits++;
    this.entries.delete(key);
    this.entries.set(key, e); // most recently used
    return e.bm;
  }

  /**
   * Keep a set (frozen); one bigger than the whole bound isn't kept
   * @param {string} key
   * @param {RoaringBitmap32} bm
   * @param {number} bytes - its size, about (its serialized size)
   * @returns {RoaringBitmap32} the set, frozen if it was kept
   */
  put(key, bm, bytes) {
    const max = this.maxBytes;
    if (!(max > 0) || bytes > max) {
      this.stats.uncached++;
      return bm;
    }
    if (!bm.isFrozen && !Object.isFrozen(bm)) {
      bm.freeze();
    }
    const old = this.entries.get(key);
    if (old) {
      this.entries.delete(key);
      this.bytes -= old.bytes;
    }
    this.entries.set(key, { bm, bytes });
    this.bytes += bytes;
    for (const [k, e] of this.entries) {
      if (this.bytes <= max) break;
      this.entries.delete(k);
      this.bytes -= e.bytes;
      this.stats.evictions++;
    }
    return bm;
  }

  /** drop the sets of one file (it was closed: its uid is never used again) */
  dropStore(uid) {
    const prefix = uid + ':';
    for (const [k, e] of this.entries) {
      if (k.startsWith(prefix)) {
        this.entries.delete(k);
        this.bytes -= e.bytes;
      }
    }
  }

  /** drop them all; how many there were */
  clear() {
    const n = this.entries.size;
    this.entries.clear();
    this.bytes = 0;
    return n;
  }
}

const setCache = new SetCache();

module.exports = { SetCache, setCache };
