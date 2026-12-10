//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The concepts an ECL expression evaluated to, kept for the process, by SNOMED CT edition (url and
 * version) and the expression as written: the next request for the same expression - a client
 * typing into a search box, each request with the same ECL and a new text filter - uses them, not
 * evaluating it again. On tx.fhir.org (2026-12) one client sent 18,905 expansions of
 * `<< 71388002 OR << 404684003 OR << 363787002` in 17 minutes, each building a set of 200,000
 * concepts afresh; the garbage collection that followed held all three processes for 1-4 s at a time.
 *
 * Only a plain list of concepts is kept (not a wildcard, a refset's members, or a text search's
 * ranked matches), as two Uint32Arrays: in the order evaluated, and sorted (membership is a binary
 * search, not a Set of every concept built for each request). Their memory is outside the JS heap,
 * so garbage collection has nothing to mark in them. The least recently used are let go to keep
 * within maxConcepts between them; a list bigger than that isn't kept. (tx.js sets it from
 * eclCacheMaxConcepts, where 0 is no limit, as for the other limits.)
 */
class EclResultMemo {
  // about 8 bytes a concept (the two arrays): about 16 MB
  static DEFAULT_MAX_CONCEPTS = 2000000;

  constructor(maxConcepts = EclResultMemo.DEFAULT_MAX_CONCEPTS) {
    this.maxConcepts = maxConcepts;
    this.total = 0;
    this.hits = 0;
    this.entries = new Map(); // key -> {descendants, sorted, eclAst}, least recently used first
  }

  get size() {
    return this.entries.size;
  }

  static key(edition, expression) {
    return edition + '\u0000' + expression;
  }

  /**
   * What was kept for this key, or null
   * @returns {{descendants: Uint32Array, sorted: Uint32Array, eclAst: Object}|null}
   */
  get(key) {
    const entry = this.entries.get(key);
    if (!entry) {
      return null;
    }
    // most recently used last
    this.entries.delete(key);
    this.entries.set(key, entry);
    this.hits++;
    return entry;
  }

  /**
   * Keep what an expression evaluated to, if it is a plain list of concepts that fits
   * @param {string} key
   * @param {Object} resolved - the SnomedFilterContext filterECL gave
   * @returns {Object|null} what was kept, or null
   */
  offer(key, resolved) {
    if (!resolved || resolved.eclWildcard || resolved.iterationSensitive || !Array.isArray(resolved.descendants)
      || (resolved.members && resolved.members.length > 0) || (resolved.matches && resolved.matches.length > 0)) {
      return null;
    }
    const n = resolved.descendants.length;
    if (!(this.maxConcepts > 0) || n > this.maxConcepts) {
      return null;
    }
    const descendants = Uint32Array.from(resolved.descendants);
    const sorted = descendants.slice().sort();
    const old = this.entries.get(key);
    if (old) {
      this.entries.delete(key);
      this.total -= old.descendants.length;
    }
    const entry = { descendants, sorted, eclAst: resolved.eclAst };
    this.entries.set(key, entry);
    this.total += n;
    for (const [k, e] of this.entries) {
      if (this.total <= this.maxConcepts) {
        break;
      }
      this.entries.delete(k);
      this.total -= e.descendants.length;
    }
    return entry;
  }

  /**
   * Let them all go
   * @returns {number} how many
   */
  clear() {
    const n = this.entries.size;
    this.entries.clear();
    this.total = 0;
    return n;
  }
}

/** Whether a sorted Uint32Array holds value (binary search) */
function sortedHas(sorted, value) {
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const v = sorted[mid];
    if (v === value) {
      return true;
    }
    if (v < value) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return false;
}

// the one for the whole process (tx.js sets its limit: eclCacheMaxConcepts)
const eclResultMemo = new EclResultMemo();

module.exports = { EclResultMemo, eclResultMemo, sortedHas };
