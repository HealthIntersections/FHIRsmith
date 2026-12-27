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

// What an entry costs beside its set: the map's entry, the list node and the key (a string, two
// bytes a character). The sets' own sizes were all that was counted, and a key with no set in the
// file is kept as the empty set at 16 bytes: a million of those (^ (<< 138875005) asks for the
// members of every concept; an attribute != a set asks for the sources of every other concept) were
// counted as 15 MB and held 150 MB of the JS heap - up to ten times setCacheMB.
const ENTRY_OVERHEAD = 120;

/** the size an entry is counted as: its set (as stored), and what keeping it costs */
function entryCost(key, bytes) {
  return bytes + ENTRY_OVERHEAD + 2 * String(key).length;
}

class SetCache {
  constructor() {
    // key -> node { key, bm, bytes, prev, next }; the nodes are a list, least recently used first
    // (oldest), most recently used last (newest). A list, not the Map's own order: dropping the
    // oldest by iterating the Map from its start walks over every entry deleted before it that the
    // Map hasn't yet cleared out, so a full cache of small sets took longer for each set added -
    // 20,000 puts into a cache of a million went from 90 ms to 630 ms and climbing, and a request
    // that read 340,000 sets after one that had filled the cache timed out (10 s for 0.25 s of work)
    this.entries = new Map();
    this.oldest = null;
    this.newest = null;
    this.bytes = 0;
    this.stats = { hits: 0, misses: 0, uncached: 0, evictions: 0 };
  }

  get maxBytes() { return settings.setCacheMB * 1048576; }

  get size() { return this.entries.size; }

  _unlink(n) {
    if (n.prev) n.prev.next = n.next;
    else this.oldest = n.next;
    if (n.next) n.next.prev = n.prev;
    else this.newest = n.prev;
    n.prev = n.next = null;
  }

  _append(n) {
    n.prev = this.newest;
    n.next = null;
    if (this.newest) this.newest.next = n;
    else this.oldest = n;
    this.newest = n;
  }

  _remove(n) {
    this._unlink(n);
    this.entries.delete(n.key);
    this.bytes -= n.bytes;
  }

  /** the set kept for key, or undefined */
  get(key) {
    const n = this.entries.get(key);
    if (!n) {
      this.stats.misses++;
      return undefined;
    }
    this.stats.hits++;
    if (n !== this.newest) {
      this._unlink(n);
      this._append(n); // most recently used
    }
    return n.bm;
  }

  /**
   * Keep a set (frozen); one bigger than the whole bound isn't kept
   * @param {string} key
   * @param {RoaringBitmap32} bm
   * @param {number} bytes - its size, about (its serialized size); the entry is counted as
   *   entryCost(key, bytes)
   * @returns {RoaringBitmap32} the set, frozen if it was kept
   */
  put(key, bm, bytes) {
    const max = this.maxBytes;
    const cost = entryCost(key, bytes);
    if (!(max > 0) || cost > max) {
      this.stats.uncached++;
      return bm;
    }
    if (!bm.isFrozen && !Object.isFrozen(bm)) {
      bm.freeze();
    }
    const old = this.entries.get(key);
    if (old) this._remove(old);
    const n = { key, bm, bytes: cost, prev: null, next: null };
    this.entries.set(key, n);
    this._append(n);
    this.bytes += cost;
    while (this.bytes > max && this.oldest && this.oldest !== n) {
      this._remove(this.oldest);
      this.stats.evictions++;
    }
    return bm;
  }

  /** drop the sets of one file (it was closed: its uid is never used again) */
  dropStore(uid) {
    const prefix = uid + ':';
    for (let n = this.oldest; n;) {
      const next = n.next;
      if (n.key.startsWith(prefix)) this._remove(n);
      n = next;
    }
  }

  /** drop them all; how many there were */
  clear() {
    const n = this.entries.size;
    this.entries.clear();
    this.oldest = this.newest = null;
    this.bytes = 0;
    return n;
  }
}

const setCache = new SetCache();

module.exports = { SetCache, setCache, entryCost, ENTRY_OVERHEAD };
