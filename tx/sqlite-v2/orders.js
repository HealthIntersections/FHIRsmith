'use strict';
// The built-in providers' answer orders for LOINC, SNOMED CT and RxNorm, as typed arrays over concept ids:
//   rank[id]  the concept's place in the system order (rank.length = concept count + 1)
//   ids[r]    the concept at place r
//   walk      the whole system in the built-in walk order (SNOMED CT: walk.reached is how many
//             the walk reaches; RxNorm: none)
//
// Stored in the file's ix_order table as little-endian Uint32 arrays in 1,024-entry blocks, the
// array's `reached` in meta 'ix.ix_order.<name>.reached'. Importers write them via deriveIndexes
// and list them in meta 'derived-by-importer' (computeOrder computes SNOMED CT and RxNorm from the
// fact tables; LOINC's orders come from the upstream importer's numbering). A provider reads each
// array the first time an answer needs it (storedOrder): no row objects, 4 bytes per concept per
// array, and nothing for an array no request uses.

const os = require('os');

const LITTLE = os.endianness() === 'LE';

/** text order of codes (SQLite BINARY for BMP text) */
function byText(a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; }

/** numeric order of digit strings without leading zeros: by length, then as text */
function byNumber(a, b) { return (a[1].length - b[1].length) || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0); }

/** rank / ids arrays from [id, code] rows sorted by cmp */
function rankBy(n, rows, cmp) {
  rows.sort(cmp);
  const rank = new Uint32Array(n + 1);
  const ids = new Uint32Array(n + 1);
  rows.forEach((r, i) => { rank[r[0]] = i; ids[i] = r[0]; });
  return { rank, ids };
}

/**
 * The walk (snomedWalk) from its facts, whatever the file format: pairs [parent, child] of the
 * active group-0 is-a links by parent, in release order; the concepts with any is-a link (a
 * root has none, active or not: cs-snomed's import, activeRoots); the active concepts
 */
function walkFrom(n, byCode, pairs, withParent, activeIds) {
  const start = new Uint32Array(n + 2);
  for (const [t] of pairs) start[t + 1]++;
  for (let i = 1; i <= n + 1; i++) start[i] += start[i - 1];
  const kids = new Uint32Array(pairs.length);
  const fill = start.slice();
  for (const [t, c] of pairs) kids[fill[t]++] = c;
  const hasParent = new Uint8Array(n + 1);
  for (const c of withParent) hasParent[c] = 1;
  const isActive = new Uint8Array(n + 1);
  for (const id of activeIds) isActive[id] = 1;
  const out = new Uint32Array(n);
  const seen = new Uint8Array(n + 1);
  let k = 0;
  const stack = [];
  for (let r = 0; r < n; r++) {
    const id = byCode[r];
    if (!isActive[id] || hasParent[id]) continue; // an active root, in id order
    stack.push(id);
    while (stack.length) {
      const c = stack.pop();
      if (seen[c]) continue;
      seen[c] = 1; out[k++] = c;
      for (let j = start[c + 1] - 1; j >= start[c]; j--) if (!seen[kids[j]]) stack.push(kids[j]);
    }
  }
  const reached = k;
  for (let r = 0; r < n; r++) if (!seen[byCode[r]]) out[k++] = byCode[r];
  out.reached = reached;
  return out;
}

function fromBlob(b) {
  const len = b.length >>> 2;
  if (LITTLE && b.byteOffset % 4 === 0) return new Uint32Array(b.buffer, b.byteOffset, len);
  const a = new Uint32Array(len);
  for (let i = 0; i < len; i++) a[i] = b.readUInt32LE(i * 4);
  return a;
}

/**
 * The lazy order object over stored arrays: meta name -> [name, length, reached], read(name) ->
 * the array's bytes (whatever the file format keeps them in)
 */
function orderOf(store, meta, readBytes, readArrayG = null) {
  for (const k of ['rank', 'ids']) {
    if (!meta.has(k) || meta.get(k)[1] !== store.conceptCount + 1) throw new Error(`${store.file}: ix_order ${k} does not match concept_count`);
  }
  const read = (name) => {
    const t0 = Date.now();
    const buf = store.withoutMmap(() => readBytes(name));
    const a = fromBlob(buf);
    const r = meta.get(name)[2];
    if (r != null) a.reached = r;
    order.readMs += Date.now() - t0;
    return a;
  };
  let rank = null, ids = null, walk;
  const loads = new Map();
  const isRead = (name) => (name === 'rank' ? rank : name === 'ids' ? ids : walk) != null;
  const keep = (name, a) => {
    const r = meta.get(name)[2];
    if (r != null) a.reached = r;
    // (read meanwhile by a synchronous caller: keep that one)
    if (name === 'rank') rank = rank || a;
    else if (name === 'ids') ids = ids || a;
    else if (walk == null) walk = a;
  };
  const order = {
    hasWalk: meta.has('walk'),
    stored: true,
    readMs: 0,
    get rank() { return rank || (rank = read('rank')); },
    get ids() { return ids || (ids = read('ids')); },
    get walk() { if (walk === undefined) walk = meta.has('walk') ? read('walk') : null; return walk; },
    /**
     * An evaluation step: the arrays named that are not read yet, read by one load (for every
     * request) a piece at a time with a turn for the event loop between (settings.orderBlocksChunk),
     * yielded for the request to wait for. Driven synchronously, the getters read them as before
     */
    * readyG(names) {
      if (!readArrayG) return;
      for (const name of names) {
        if (!meta.has(name) || isRead(name)) continue;
        let load = loads.get(name);
        if (!load) {
          const t0 = Date.now();
          load = inBackground(readArrayG(name, meta.get(name)[1])).then((a) => {
            order.readMs += Date.now() - t0;
            keep(name, a);
          }).finally(() => loads.delete(name));
          // (a failure goes to those who wait for it)
          load.catch(() => {});
          loads.set(name, load);
        }
        yield load;
      }
    },
    /** bytes of the arrays read so far */
    loadedBytes() { return (rank ? rank.byteLength : 0) + (ids ? ids.byteLength : 0) + (walk ? walk.byteLength : 0); },
  };
  return order;
}

const readArray = (store, name) => Buffer.concat(store.stmt('SELECT data FROM main.ix_order WHERE name = ? ORDER BY block').pluck().all(name));

/** a generator to completion, with a turn for the event loop at each yield, outside any request */
async function inBackground(g) {
  let r = g.next();
  while (!r.done) {
    await new Promise((resolve) => setImmediate(resolve));
    r = g.next();
  }
  return r.value;
}

/** a stored array (length entries), settings.orderBlocksChunk blocks at a time, a bare yield between */
function* readArrayG(store, name, length) {
  const { settings } = require('./settings');
  const a = new Uint32Array(length);
  const step = Math.max(1, settings.orderBlocksChunk);
  let at = 0;
  for (let block = 0; at < length; block += step) {
    if (block) yield;
    const rows = store.withoutMmap(() => store.stmt('SELECT data FROM main.ix_order WHERE name = ? AND block >= ? AND block < ? ORDER BY block')
      .pluck().all(name, block, block + step));
    if (!rows.length) break;
    for (const b of rows) {
      const part = fromBlob(b);
      a.set(part.subarray(0, Math.min(part.length, length - at)), at);
      at += part.length;
    }
  }
  if (at !== length) throw new Error(`${store.file}: ix_order ${name} has ${at} entries, not ${length}`);
  return a;
}

/** the stored rank / ids / walk arrays, read on first use */
function storedOrder(store) {
  // each array's length from its block count and its last block (no other block's data is read at open)
  const meta = new Map(store.db.prepare(`SELECT g.name, g.last * 1024 + (SELECT length(l.data) / 4 FROM main.ix_order l WHERE l.name = g.name AND l.block = g.last),
    (SELECT CAST(value AS INTEGER) FROM main.meta WHERE key = 'ix.ix_order.' || g.name || '.reached')
    FROM (SELECT name, max(block) AS last FROM main.ix_order GROUP BY name) g`).raw().all().map((r) => [r[0], r]));
  return orderOf(store, meta, (name) => readArray(store, name), (name, length) => readArrayG(store, name, length));
}

/** meta order.expansion ["code"]: rank and ids by code as binary text, computed at load */
function codeOrder(store) {
  const rows = store.db.prepare('SELECT id, code FROM main.concept WHERE cs_id = ?').raw().all(store.csId);
  const { rank, ids } = rankBy(store.conceptCount, rows, byText);
  return { hasWalk: false, stored: false, readMs: 0, rank, ids, walk: null, loadedBytes() { return rank.byteLength + ids.byteLength; } };
}

/**
 * The order arrays from the fact tables, for the index builder: kind 'snomed' (by concept id as
 * a number, as cs-snomed.js lists results; the walk from the is-a links in source order), 'rxnorm' (by RXCUI as text, '10' before '9':
 * cs-rxnorm.js groups by a text column). LOINC's order is the upstream importer's numbering,
 * which only its importer can compute (derived-by-importer).
 * @param {object} db a connection to the file
 * @param {object} [opts] { walk: false to leave the SNOMED walk out }
 */
function computeOrder(db, kind, n, opts = {}) {
  const rows = db.prepare('SELECT id, code FROM main.concept WHERE cs_id = (SELECT cs_id FROM main.code_system WHERE served = 1)').raw().all();
  if (kind === 'rxnorm') return { ...rankBy(n, rows, byText), walk: null };
  if (kind !== 'snomed') throw new Error(`no system order computable from the facts for ${kind}`);
  const { rank, ids } = rankBy(n, rows, byNumber);
  return { rank, ids, walk: opts.walk === false ? null : snomedWalk(db, n, ids) };
}

/**
 * The whole code system in cs-snomed.js's walk order (iterator + includeCodeAndDescendants): from
 * each active root (no active parent; by id), depth first, the children in release order (inbound
 * active is-a links by seq), each concept once, where first reached. Concepts the walk does not
 * reach (the inactive ones: they have no active is-a row) follow, by id: walk.reached is how many
 * it reaches. An expansion of the whole system lists them all, the unreached ones last (the active
 * ones only with compatibility.wholeSystemIncludeActiveOnly).
 */
function snomedWalk(db, n, byCode) {
  const hid = db.prepare('SELECT id FROM main.property WHERE subsumption = 1 ORDER BY id LIMIT 1').pluck().get();
  return walkFrom(n, byCode,
    db.prepare('SELECT target_id, subject_id FROM main.ix_in WHERE target_id <= ? AND property_id = ? AND active = 1 AND group_id = 0 AND subject_id <= ? ORDER BY target_id, seq').raw().all(n, hid, n),
    db.prepare('SELECT DISTINCT subject_id FROM main.link WHERE property_id = ? AND subject_id <= ? AND target_id <= ?').pluck().iterate(hid, n, n),
    db.prepare('SELECT id FROM main.concept WHERE active = 1 AND id <= ?').pluck().iterate(n));
}

module.exports = { codeOrder, rankBy, byText, byNumber, walkFrom, fromBlob, orderOf, storedOrder, computeOrder, snomedWalk };
