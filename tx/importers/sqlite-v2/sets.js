'use strict';

// Set construction for the sqlite-v2 schema: every membership question is answered by one of
// these Roaring bitmaps over concept_id. Pure functions over typed arrays, so the shared
// final import stage and the tests use the same code.

// roaring is loaded when a set is first made, not with this module: the importer CLI loads every
// importer module, and one without the engine's dependency installed should not warn about it
let roaring = null;
function R() {
  return roaring || (roaring = require('roaring-js').RoaringBitmap32);
}

const SET_KIND = Object.freeze({
  all: 1, active: 2, leaf: 3, descendants: 4, prop: 5, hasProp: 6, refset: 7,
});

/** Run-optimise and serialise ('portable' = the CRoaring cross-language format). */
function serialize(bm) {
  bm.runOptimize();
  bm.shrinkToFit();
  return bm.serialize('portable');
}

function rangeSet(lo, hiInclusive) {
  const bm = new (R())();
  if (hiInclusive >= lo) bm.addRange(lo, hiInclusive + 1);
  return bm;
}

/**
 * Descendant sets (self excluded) from child -> parent edges by the transitive closure.
 * Children are folded into parents in reverse topological order (Kahn over the edge graph),
 * so this does not depend on the numbering.
 *
 * @param {number} n             concept count (ids 1..n)
 * @param {Int32Array} childOf   edge i child id
 * @param {Int32Array} parentOf  edge i parent id
 * @returns {{ desc: Array<RoaringBitmap32|undefined>, cyclic: number }} desc[id] (undefined = empty)
 */
function descendantsFromEdges(n, childOf, parentOf) {
  // CSR children per parent, de-duplicated.
  const start = new Int32Array(n + 2);
  for (let e = 0; e < parentOf.length; e++) start[parentOf[e] + 1]++;
  for (let i = 0; i <= n; i++) start[i + 1] += start[i];
  const kids = new Int32Array(parentOf.length);
  const fill = start.slice(0, n + 1);
  for (let e = 0; e < parentOf.length; e++) kids[fill[parentOf[e]]++] = childOf[e];
  const parentsStart = new Int32Array(n + 2);
  for (let e = 0; e < childOf.length; e++) parentsStart[childOf[e] + 1]++;
  for (let i = 0; i <= n; i++) parentsStart[i + 1] += parentsStart[i];
  const parents = new Int32Array(childOf.length);
  const pfill = parentsStart.slice(0, n + 1);
  for (let e = 0; e < childOf.length; e++) parents[pfill[childOf[e]]++] = parentOf[e];

  const pending = new Int32Array(n + 1); // children not yet folded in
  for (let p = 1; p <= n; p++) pending[p] = start[p + 1] - start[p];
  const desc = new Array(n + 1);
  const queue = new Int32Array(n + 1);
  let qh = 0, qt = 0;
  for (let i = 1; i <= n; i++) if (pending[i] === 0) queue[qt++] = i;
  let done = 0;
  while (qh < qt) {
    const node = queue[qh++];
    done++;
    if (start[node + 1] > start[node]) {
      const parts = [new (R())(kids.subarray(start[node], start[node + 1]))];
      for (let k = start[node]; k < start[node + 1]; k++) {
        const d = desc[kids[k]];
        if (d) parts.push(d);
      }
      desc[node] = parts.length === 1 ? parts[0] : R().orMany(parts);
    }
    for (let k = parentsStart[node]; k < parentsStart[node + 1]; k++) {
      const p = parents[k];
      if (--pending[p] === 0) queue[qt++] = p;
    }
  }
  return { desc, cyclic: n - done };
}

/**
 * Read a 2-column integer statement into a pair of Int32Arrays (growing dynamically to avoid
 * intermediate JS arrays of boxed numbers).
 */
function intPairs(stmt) {
  let a = new Int32Array(1 << 16);
  let b = new Int32Array(1 << 16);
  let k = 0;
  for (const [x, y] of stmt.raw().iterate()) {
    if (k === a.length) {
      const a2 = new Int32Array(k * 2); a2.set(a); a = a2;
      const b2 = new Int32Array(k * 2); b2.set(b); b = b2;
    }
    a[k] = x; b[k] = y; k++;
  }
  return [a.slice(0, k), b.slice(0, k)];
}

/**
 * Stream explicit (ancestor, descendant) pairs ordered by ancestor directly into one
 * RoaringBitmap32 per ancestor, calling emit(ancestorId, bm) immediately so bitmaps are not
 * retained simultaneously. Self pairs are skipped.
 */
function streamDescendantsFromPairs(stmt, emit) {
  let cur = null;
  let bm = null;
  const flush = () => {
    if (cur !== null && bm && bm.size) emit(cur, bm);
    bm = null;
  };
  for (const [anc, desc] of stmt.raw().iterate()) {
    if (anc === desc) continue;
    if (anc !== cur) {
      flush();
      cur = anc;
      bm = new (R())();
    }
    bm.add(desc);
  }
  flush();
}

/**
 * Descendant sets from explicit (descendant, ancestor) pairs (e.g. LOINC PATH_TO_ROOT).
 * Self pairs are ignored.
 */
function descendantsFromPairs(n, descOf, ancOf) {
  const desc = new Array(n + 1);
  for (let i = 0; i < descOf.length; i++) {
    const a = ancOf[i], d = descOf[i];
    if (a === d) continue;
    let bm = desc[a];
    if (!bm) desc[a] = bm = new (R())();
    bm.add(d);
  }
  return { desc, cyclic: 0 };
}

module.exports = { SET_KIND, serialize, rangeSet, intPairs, descendantsFromEdges, descendantsFromPairs, streamDescendantsFromPairs };
// (a getter, so that only a module that uses RoaringBitmap32 loads roaring)
Object.defineProperty(module.exports, 'RoaringBitmap32', { enumerable: true, get: R });
