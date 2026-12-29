'use strict';
// Set evaluation of IR nodes over one store (one release of one code system).
//
// IR (all ids are concept_ids = bit positions):
//   {t:'all'} {t:'active'} {t:'inactive'} {t:'leaf'} {t:'empty'}
//   {t:'ids', ids}                                explicit concepts
//   {t:'set', kind, pid, value}                   one stored set (descendants, prop, hasProp, refset)
//   {t:'self', id, of:node}                       node ∪ {id}
//   {t:'anc', id, self} {t:'parents', id, self}   upward walks over hierarchy facts
//   {t:'hier', dir, self, of}                     hierarchy operator applied to a set
//   {t:'propIn', pids, values:node}               concepts with P -> a member of values
//   {t:'propOf', pids, sources:node}              targets of P from sources (reverse / dotted)
//   {t:'litMatch', pid, re}                       literal-valued property regex
//   {t:'text', field:'code'|'display', re}        regex on code / display
//   {t:'search', text, mode, lang}                full-text (FTS), in one language (lang) or all
//   {t:'group', attrs:[{pids, values}]}           attributes satisfied inside one role group
//   {t:'and', items} {t:'or', items} {t:'minus', a, b}
//   {t:'layer', layer, node}                      node evaluated on a supplement layer (same ids)
//
// Cost classes: stored sets and explicit ids are "free" (one batched read, exact size); the
// others ("costly") read facts. An intersection evaluates its free inputs first, smallest first,
// then narrows the candidates with each costly input by probing the candidates' facts when there
// are few of them, or by materialising the input when that is cheaper.

const { RoaringBitmap32 } = require('roaring-js');
const { KIND } = require('../store');
const regexUtilities = require('../../../library/utils/regex-utilities');
const { ftsQuery, stripAnyAffixes } = require('./regex-literals');
const { settings, TooCostly } = require('../settings');

const PROBE_MAX = 20000;      // probe a costly input when the candidates are at most this many
const SCAN_CHUNK = 4096;      // lazy evaluation: candidates examined per chunk
const ROW_CHUNK = 5000;       // rows read and tested per statement between pauses (scans, probes)
const DESC_CHUNK = 1000;      // concepts whose descriptions are read and tested between pauses (_descFilter)
const DESC_WORK = 20000;      // and, within a chunk, tests of a description against a term between pauses
const HIER_CHUNK = 1000;      // concepts whose descendants (or children) sets are read and merged between pauses (_hier)
const PROPIN_NARROW = 2000;   // more values than this are first cut to the values the property has (_propIn)
const ANC_WALK_MAX = 200;      // the ancestors of more concepts than this are found a level at a time, not by a walk from each (_hier)
const DESC_SQL_TERMS = 400;   // a description scan's SQL tests at most this many terms (SQLite's expression depth is 1,000)

// Cooperative evaluation. The evaluation steps are generators: a bare `yield` marks a pause
// point between chunks of a long read, `yield*` runs a sub-step. runSync drives one straight
// through (the sync API: compile.js, stored code systems); runAsync awaits `pause` (the request's
// opContext.checkAndYield, which gives the event loop a turn every 10 ms of compute) at each
// pause point, so a long evaluation does not hold the worker's event loop. better-sqlite3 is
// synchronous and a connection cannot run another statement while an iterator is open, so no
// statement iterator is held across a pause: long scans read bounded chunks with .all().
function runSync(g) {
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

async function runAsync(g, pause) {
  let r = g.next();
  while (!r.done) {
    try {
      // a step can yield something to wait for that isn't the request's work (a shared structure
      // being built: store.historyIndexG), which the request waits for without its time being charged
      // (the pause's waitFor: opContext.waitFor)
      if (r.value && typeof r.value.then === 'function') await (pause && pause.waitFor ? pause.waitFor(r.value) : r.value);
      else await pause();
    } catch (e) {
      g.return();
      throw e;
    }
    r = g.next();
  }
  return r.value;
}

/** run a generator step inside a trace span (as Tracer.span does for a function) */
function* spanG(trace, label, kind, system, g) {
  const s = trace.open(label, kind, system);
  let r = null;
  let ok = false;
  try {
    r = yield* g;
    ok = true;
    return r;
  } catch (e) {
    s.error = e.message;
    throw e;
  } finally {
    trace.close(s, ok ? r : null);
  }
}

const FREE = new Set(['listed', 'all', 'active', 'inactive', 'leaf', 'empty', 'ids', 'set']);
// the values of a 'sets' node loaded at a time
const SETS_CHUNK = 500;

class Unsupported extends Error {
  constructor(reason, detail) {
    super(reason + (detail ? ': ' + detail : ''));
    this.reason = reason;
    this.detail = detail;
    this.unsupported = true;
  }
}

function key(node) {
  let k = node._key;
  if (!k) {
    k = JSON.stringify(node, (n, v) => {
      if (n === '_key' || n === 'why' || n === 'label' || n === 'eclOrder') return undefined; // eclOrder: order only (engine.js)
      if (n === 'layer') return 'L' + v.id; // a supplement layer: its identity, not its content
      if (n === 'from') return 'S' + v.uid; // another file of the same system
      if (n === 'order') return undefined; // the order a set is listed in, not what is in it
      // what main's ECL gave for an expression (snomed.js eclFallback): the expression, not its ids
      if (v && v.t === 'ids' && typeof v.mainEcl === 'string') return 'M' + v.mainEcl;
      return v;
    });
    Object.defineProperty(node, '_key', { value: k, enumerable: false });
  }
  return k;
}

/** a short human label for a node (trace spans) */
function label(node) {
  if (node.label) return node.label;
  switch (node.t) {
    case 'set': return ['', 'all', 'active', 'leaf', 'descendants', 'prop', 'hasProp', 'refset'][node.kind] + (node.pid ? ' p' + node.pid : '') + (node.kind > 3 ? ' ' + node.value : '');
    case 'sets': return 'prop p' + node.pid + ' (' + node.values.length + ' values)';
    case 'ids': return node.ids.length + ' codes';
    case 'member': return node.label || 'member filter';
    case 'and': case 'or': return node.t + '(' + node.items.length + ')';
    case 'text': return node.field + ' ~ /' + node.re + '/';
    case 'litMatch': return 'p' + node.pid + ' ~ /' + node.re + '/';
    case 'search': return 'search "' + node.text + '"';
    default: return node.t;
  }
}

class Evaluator {
  /**
   * @param {Store} store
   * @param {object} [opts] { trace: Tracer|null }
   */
  constructor(store, opts = {}) {
    this.store = store;
    this.trace = opts.trace || null;
    this.stats = this.trace ? this.trace.stats : null;
    this.memo = new Map();
    this.local = new Map(); // stored sets read in this evaluation (read once, used by every step)
    this.spent = 0; // planner estimate of fact rows this evaluation reads
    // the request's ECL time budget (ecl-budget.js): the evaluation of what an ECL expression compiled
    // to counts against it (matG), and is checked at each planned read (spend)
    this.budget = opts.budget || null;
  }

  /** account for an estimated read before doing it; refuse when over the budget */
  spend(rows, what) {
    if (this.budget) this.budget.check(what);
    this.spent += rows;
    if (this.spent > settings.maxScanRows) {
      throw new TooCostly(`estimated cost ${Math.round(this.spent).toLocaleString('en-US')} rows (${what}) > ${settings.maxScanRows.toLocaleString('en-US')}`);
    }
  }

  isFree(node) {
    if (FREE.has(node.t)) return true;
    if (node.t === 'self') return this.isFree(node.of);
    if (node.t === 'and' || node.t === 'or') return node.items.every((i) => this.isFree(i));
    if (node.t === 'minus') return this.isFree(node.a) && this.isFree(node.b);
    if (node.t === 'propIn') return node.pids.length === 1 && this._isSmallValues(node.values);
    return this.memo.has(key(node));
  }

  _isSmallValues(v) {
    if (v.t === 'empty') return true;
    if (v.t === 'ids') return v.ids.length <= 64;
    const m = this.memo.get(key(v));
    return !!m && m.size <= 64;
  }

  /** load every stored-set leaf of a plan with one statement per (kind, property) */
  prefetch(nodes) {
    const want = new Map();
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (n.t === 'layer' || n.t === 'xlate') return;
      if (n.t === 'sets') return; // loaded a piece at a time as it is evaluated
      if (n.t === 'set') {
        const k = n.kind + ':' + n.pid + ':' + (n.vk || 0);
        if (!want.has(k)) want.set(k, { kind: n.kind, pid: n.pid, vk: n.vk || 0, values: new Set() });
        want.get(k).values.add(n.value);
        return;
      }
      for (const v of Object.values(n)) {
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object' && v.t) walk(v);
      }
    };
    nodes.forEach(walk);
    if (!want.size) return;
    const run = () => {
      for (const w of want.values()) this.store.loadSets(w.kind, w.pid, [...w.values], this.stats, this.local, w.vk);
    };
    if (this.trace) this.trace.span('load stored sets (' + [...want.values()].reduce((n, w) => n + w.values.size, 0) + ' keys, ' + want.size + ' statements)', 'set', this.store.system, run);
    else run();
  }

  // ---- materialise -------------------------------------------------------------------------

  /** the members of a node (sync: no pauses) */
  mat(node) { return runSync(this.matG(node)); }

  /** the members of a node, pausing between chunks (pause: the request's checkAndYield) */
  matAsync(node, pause) { return pause ? runAsync(this.matG(node), pause) : Promise.resolve(this.mat(node)); }

  * matG(node) {
    const k = key(node);
    let b = this.memo.get(k);
    if (b) return b;
    if (node.eclText && this.budget) {
      // what an ECL expression compiled to: ECL time, while it is evaluated (pauses check it:
      // OperationContext.deadCheck)
      this.budget.begin(node.eclText);
      try {
        this.budget.check('evaluating ECL');
        if (this.trace && !FREE.has(node.t)) b = yield* spanG(this.trace, label(node), 'set', this.store.system, this._mat(node));
        else b = yield* this._mat(node);
      } finally {
        this.budget.end();
      }
      this.memo.set(k, b);
      return b;
    }
    if (this.trace && !FREE.has(node.t)) b = yield* spanG(this.trace, label(node), 'set', this.store.system, this._mat(node));
    else b = yield* this._mat(node);
    this.memo.set(k, b);
    return b;
  }

  * _mat(node) {
    const S = this.store;
    const st = this.stats;
    switch (node.t) {
      case 'empty': return new RoaringBitmap32();
      case 'all': return S.all(st, this.local);
      case 'active': return S.active(st, this.local);
      case 'inactive': return RoaringBitmap32.andNot(S.all(st, this.local), S.active(st, this.local));
      // the listed concepts (README.md "Concept status": not unlisted)
      case 'listed': return S.listed(st) || S.all(st, this.local);
      case 'leaf': return S.leaf(st, this.local);
      case 'ids': return new RoaringBitmap32(node.ids);
      case 'set': return S.getSet(node.kind, node.pid, node.value, st, this.local, node.vk || 0);
      case 'sets': {
        // one property's sets for many values (compile.js litSets), SETS_CHUNK at a time with a pause between
        let parts = [];
        for (let i = 0; i < node.values.length; i += SETS_CHUNK) {
          if (i) yield;
          if (this.budget) this.budget.check('property values');
          for (const b of S.loadSets(node.kind, node.pid, node.values.slice(i, i + SETS_CHUNK), st, this.local, node.vk || 0).values()) {
            if (b && b.size) parts.push(b);
          }
          if (parts.length > SETS_CHUNK) parts = [RoaringBitmap32.orMany(parts)];
        }
        return parts.length === 1 ? parts[0] : RoaringBitmap32.orMany(parts);
      }
      case 'self': {
        const r = (yield* this.matG(node.of)).clone();
        r.add(node.id);
        return r;
      }
      case 'anc': {
        const r = new RoaringBitmap32(S.ancestorsOf(node.id, st));
        if (node.self) r.add(node.id);
        return r;
      }
      case 'parents': {
        const r = new RoaringBitmap32(S.parentsOf(node.id, st));
        if (node.self) r.add(node.id);
        return r;
      }
      case 'hier': return yield* this._hier(node);
      case 'propIn': return yield* this._propIn(node);
      case 'propOf': {
        const src = yield* this.matG(node.sources);
        this.spend(src.size * 8, 'relation image');
        const pids = new Set(node.pids);
        const out = new RoaringBitmap32();
        const ids = src.toArray();
        for (let i = 0; i < ids.length; i += ROW_CHUNK) {
          if (i) yield;
          for (const r of S.linksFrom(ids.slice(i, i + ROW_CHUNK), pids, true, st)) out.add(r.t);
        }
        return out;
      }
      case 'litMatch': {
        const re = wholeTerm(node.re);
        const vals = S.propValues(node.pid, st);
        this.spend(vals.length, 'regex over property values');
        const keys = vals.filter((r) => re.test(String(r.value))).map((r) => r.value);
        if (!keys.length) return new RoaringBitmap32();
        return RoaringBitmap32.orMany([...S.loadSets(KIND.prop, node.pid, keys, st, this.local).values()]);
      }
      case 'refsetOf': {
        // ^ (expression): only a reference set has members. Every concept of the expression was
        // looked up, in one statement (^ (<< 138875005): 380,000 keys, 0.9 s in one piece), and each
        // one that isn't a reference set was then kept as an empty set (set-cache.js). (A file with
        // an ordered list property reads a list's members too: every concept is asked)
        const of = yield* this.matG(node.of);
        let ids;
        if (S.listProp || !S.relations) ids = of.toArray();
        else {
          ids = [];
          // (a reference set of descriptions adds nothing: store.isDescriptionRefset)
          for (const id of S.relations.keys()) if (of.has(id) && !S.isDescriptionRefset(id)) ids.push(id);
          ids.sort((a, b) => a - b);
        }
        let out = new RoaringBitmap32();
        for (let i = 0; i < ids.length; i += HIER_CHUNK) {
          if (i) yield;
          const parts = [...S.loadSets(KIND.refset, 0, ids.slice(i, i + HIER_CHUNK), st, null).values()].filter((b) => b.size);
          if (parts.length) out = RoaringBitmap32.orMany(out.size ? [out, ...parts] : parts);
        }
        return out;
      }
      case 'descFilter': {
        if (node.ids) {
          // {{ D id = ... }}: the concepts of those descriptions, then the block's filters on them
          const cand = new RoaringBitmap32();
          for (const v of node.ids) for (const r of S.itemsByExternalId(v)) cand.add(r.concept);
          return yield* this._descFilter(node, cand);
        }
        if (node.fts && S.hasFts) {
          // full-text pre-selection (compile.js termFtsQuery), then the exact test on the candidates
          return yield* this._descFilter(node, yield* this._ftsConcepts(node.fts), true);
        }
        if (node.words.length) {
          // full-text pre-selection, then the exact test on the candidates
          const q = node.words.map((w) => '"' + w.replace(/"/g, '""') + '"').join(' AND ');
          return yield* this._descFilter(node, new RoaringBitmap32(S.ftsDesignationConcepts(q, st)), true);
        }
        this.spend(S.conceptCount * 3, 'description scan');
        return yield* this._descFilter(node, S.all(st, this.local));
      }
      case 'member': return yield* this._member(node, null);
      case 'history': {
        const base = yield* this.matG(node.of);
        const add = new RoaringBitmap32();
        // the association reference sets: listed, or an expression's (compile.js eclHistory)
        const refsets = node.refsetsNode ? (yield* this.matG(node.refsetsNode)).toArray() : node.refsets;
        for (const rs of refsets) {
          // the index is the file's, built once (store.historyIndexG): only the targets in the base
          const { targets, keys, starts, sources } = yield* S.historyIndexG(rs);
          const hit = RoaringBitmap32.and(base, targets).toArray();
          for (let h = 0; h < hit.length; h++) {
            if (h && h % ROW_CHUNK === 0) yield;
            const i = lowerBound(keys, hit[h]);
            for (let j = starts[i]; j < starts[i + 1]; j++) add.add(sources[j]);
          }
        }
        return RoaringBitmap32.or(base, add);
      }
      case 'desigRegex': return yield* this._desigRegex(node, null);
      case 'text': return yield* this._textScan(node, null);
      case 'search': return (yield* S.searchTextG(node.text, st, node.lang || null)) || new RoaringBitmap32();
      case 'group': return yield* this._group(node, yield* this.matG({ t: 'and', items: node.attrs.map(attrNode) }), true);
      case 'attrCard': {
        const has = yield* this.matG(node.base); // at least one occurrence
        const counted = yield* this._attrCard(node, has);
        return node.min === 0 ? RoaringBitmap32.or(counted, RoaringBitmap32.andNot(S.all(st, this.local), has)) : counted;
      }
      case 'layer': return yield* new Evaluator(node.layer.store, { trace: this.trace }).matG(node.node);
      case 'xlate': {
        // evaluate on the other file, then map its ids to this file's by code
        const b = yield* new Evaluator(node.from, { trace: this.trace }).matG(node.node);
        return S.translateFrom(node.from, b, st);
      }
      case 'and': return yield* this._and(node.items);
      case 'or': {
        const parts = [];
        for (const i of node.items) parts.push(yield* this.matG(i));
        return parts.length === 1 ? parts[0] : RoaringBitmap32.orMany(parts);
      }
      case 'minus': {
        const A = yield* this.matG(node.a);
        return RoaringBitmap32.andNot(A, yield* this.filterG(node.b, A));
      }
      default: throw new Error('mat: unknown node ' + node.t);
    }
  }

  * _hier(node) {
    const of = yield* this.matG(node.of);
    const ids = of.toArray();
    const S = this.store;
    let out;
    // the sets of many concepts are read HIER_CHUNK at a time, with a pause between, and are not
    // kept for the rest of the evaluation (local): `< (< 138875005)` read 5,000 sets a piece, 240 ms
    // each, and `!!> (<< 404684003)` all 129,000 in one statement, held until the request ended
    if (node.dir === 'desc') {
      out = new RoaringBitmap32();
      for (let i = 0; i < ids.length; i += HIER_CHUNK) {
        if (i) yield;
        const sets = S.loadSets(KIND.descendants, 0, ids.slice(i, i + HIER_CHUNK), this.stats, ids.length > HIER_CHUNK ? null : this.local);
        const parts = [...sets.values()].filter((b) => b.size);
        if (parts.length) out = RoaringBitmap32.orMany(out.size ? [out, ...parts] : parts);
      }
    } else if (node.dir === 'children') {
      out = new RoaringBitmap32();
      for (let i = 0; i < ids.length; i += HIER_CHUNK) {
        if (i) yield;
        const sets = S.loadSets(KIND.prop, S.hierarchy.id, ids.slice(i, i + HIER_CHUNK), this.stats, ids.length > HIER_CHUNK ? null : this.local);
        const parts = [...sets.values()].filter((b) => b.size);
        if (parts.length) out = RoaringBitmap32.orMany(out.size ? [out, ...parts] : parts);
      }
    } else if (node.dir === 'top' || node.dir === 'bottom') {
      // top: the members that are no descendant of a member; bottom: those with no descendant that is one
      const top = node.dir === 'top';
      let below = new RoaringBitmap32();
      out = new RoaringBitmap32();
      for (let i = 0; i < ids.length; i += HIER_CHUNK) {
        if (i) yield;
        const chunk = ids.slice(i, i + HIER_CHUNK);
        const sets = S.loadSets(KIND.descendants, 0, chunk, this.stats, ids.length > HIER_CHUNK ? null : this.local);
        if (top) {
          const parts = [...sets.values()].filter((b) => b.size);
          if (parts.length) below = RoaringBitmap32.orMany(below.size ? [below, ...parts] : parts);
        } else {
          for (const id of chunk) if (!sets.get(id).intersects(of)) out.add(id);
        }
      }
      return top ? RoaringBitmap32.andNot(of, below) : out;
    } else if (node.dir === 'parents') {
      out = new RoaringBitmap32();
      for (let i = 0; i < ids.length; i += ROW_CHUNK) {
        if (i) yield;
        for (const r of S.linksFrom(ids.slice(i, i + ROW_CHUNK), new Set([S.hierarchy.id]), true, this.stats)) out.add(r.t);
      }
    } else if (S.closure == null && S.hierarchy && ids.length > ANC_WALK_MAX) {
      // the ancestors of many concepts, a level at a time: the parents of the set, then the parents
      // of those not seen before, ... - as many steps as the hierarchy is deep, each a few
      // statements. A walk up from each concept (>> (<< 404684003): 129,000 walks) was 4.7 s
      out = new RoaringBitmap32();
      const hid = new Set([S.hierarchy.id]);
      let frontier = ids;
      while (frontier.length) {
        const next = new RoaringBitmap32();
        for (let i = 0; i < frontier.length; i += ROW_CHUNK) {
          yield;
          for (const r of S.linksFrom(frontier.slice(i, i + ROW_CHUNK), hid, true, this.stats)) next.add(r.t);
        }
        frontier = RoaringBitmap32.andNot(next, out).toArray();
        out.orInPlace(next);
      }
    } else {
      out = new RoaringBitmap32();
      for (let i = 0; i < ids.length; i++) {
        if (i && i % 200 === 0) yield;
        out.orInPlace(new RoaringBitmap32(S.ancestorsOf(ids[i], this.stats)));
      }
    }
    if (node.self) out = RoaringBitmap32.or(out, of);
    return out;
  }

  * _propIn(node) {
    const V = yield* this._propValues(node);
    if (V.size === 0) return new RoaringBitmap32();
    // many values: only a value the property has links to has a set, so each property is asked for
    // the values it has, not for every value (PROPIN_NARROW). `363698007 != << 123037004` asked
    // for the sets of the 340,000 concepts that aren't body structures, 500 a statement, each one
    // not there then kept as an empty set; and `* : * = << 123037004` was refused as too costly
    // (35,000 values of 180 attributes), where few of the attributes have any of the values
    const narrow = V.size > PROPIN_NARROW;
    if (!narrow) this.spend(V.size * node.pids.length, 'value sets');
    const all = narrow ? null : V.toArray();
    // the stored prop sets keyed by target concept_id, settings.propInChunk values to a statement,
    // with a pause between: a SNOMED CT attribute's values (<<17621005 OR <<281301001: thousands)
    // were read, deserialized and merged in one step of 2 s (tx.fhir.org, 2026-12)
    const chunk = Math.max(1, settings.propInChunk);
    let out = null;
    for (const pid of node.pids) {
      let vals = all;
      if (narrow) {
        if (out) yield;
        vals = RoaringBitmap32.and(V, this._propKeys(pid, node.vk || 0)).toArray();
        this.spend(vals.length, 'value sets');
      }
      for (let i = 0; i < vals.length; i += chunk) {
        if (out) yield;
        const sets = this.store.loadSets(KIND.prop, pid, vals.slice(i, i + chunk), this.stats, this.local, node.vk || 0);
        const parts = [];
        for (const b of sets.values()) if (b.size) parts.push(b);
        if (parts.length) {
          out = RoaringBitmap32.orMany(out ? [out, ...parts] : parts);
        } else if (!out) {
          out = new RoaringBitmap32();
        }
      }
    }
    return out || new RoaringBitmap32();
  }

  /**
   * The values of a propIn node that can matter: only a target of one of its properties has a
   * stored prop set, so a costly values node (a regex over the targets' displays) is evaluated on
   * the properties' targets (the keys of their prop sets) instead of the whole system. The union
   * _propIn takes is the same; a LOINC CLASS regex tests ~1,000 part displays, not 250,000.
   */
  * _propValues(node) {
    if (this.isFree(node.values)) return yield* this.matG(node.values);
    let targets = null;
    for (const pid of node.pids) {
      const keys = this._propKeys(pid, node.vk || 0);
      targets = targets ? RoaringBitmap32.or(targets, keys) : keys;
    }
    return yield* this.filterG(node.values, targets);
  }

  /** the concepts a property has links to (the keys of its stored prop sets), read once an evaluation */
  _propKeys(pid, vk) {
    if (!this._keys) this._keys = new Map();
    const k = pid + ':' + vk;
    let keys = this._keys.get(k);
    if (!keys) {
      keys = new RoaringBitmap32(this.store.propValues(pid, this.stats, vk).map((r) => r.value).filter((v) => Number.isInteger(v)));
      this._keys.set(k, keys);
    }
    return keys;
  }

  * _and(items) {
    const free = items.filter((i) => this.isFree(i));
    const costly = items.filter((i) => !this.isFree(i));
    let cand = null;
    if (free.length) {
      const sets = [];
      for (const i of free) sets.push(yield* this.matG(i));
      sets.sort((a, b) => a.size - b.size);
      cand = sets[0];
      for (let j = 1; j < sets.length && cand.size; j++) cand = RoaringBitmap32.and(cand, sets[j]);
    }
    for (const c of costly) {
      if (cand && cand.size === 0) break;
      cand = cand ? yield* this.filterG(c, cand) : yield* this.matG(c);
    }
    return cand || new RoaringBitmap32();
  }

  // ---- filter: members of `cand` that are in node's set ----------------------------------

  /** the members of cand in node (sync: no pauses) */
  filter(node, cand) { return runSync(this.filterG(node, cand)); }

  filterAsync(node, cand, pause) { return pause ? runAsync(this.filterG(node, cand), pause) : Promise.resolve(this.filter(node, cand)); }

  * filterG(node, cand) {
    if (cand.size === 0) return cand;
    if (this.isFree(node) || cand.size > PROBE_MAX) return RoaringBitmap32.and(cand, yield* this.matG(node));
    if (this.trace) return yield* spanG(this.trace, 'probe ' + label(node) + ' on ' + cand.size, 'rows', this.store.system, this._probe(node, cand));
    return yield* this._probe(node, cand);
  }

  * _probe(node, cand) {
    const S = this.store;
    const st = this.stats;
    switch (node.t) {
      case 'and': {
        let cur = cand;
        const order = [...node.items].sort((a, b) => (this.isFree(b) ? 1 : 0) - (this.isFree(a) ? 1 : 0));
        for (const i of order) { if (!cur.size) break; cur = yield* this.filterG(i, cur); }
        return cur;
      }
      case 'or': {
        let res = new RoaringBitmap32();
        let rem = cand;
        for (const i of node.items) {
          if (!rem.size) break;
          const f = yield* this.filterG(i, rem);
          res = RoaringBitmap32.or(res, f);
          rem = RoaringBitmap32.andNot(rem, f);
        }
        return res;
      }
      case 'minus': {
        const x = yield* this.filterG(node.a, cand);
        return RoaringBitmap32.andNot(x, yield* this.filterG(node.b, x));
      }
      case 'propIn': {
        const pids = new Set(node.pids);
        this.spend(cand.size * 8, 'attribute probe');
        const rows = S.linksFrom(cand.toArray(), pids, true, st);
        if (!rows.length) return new RoaringBitmap32();
        const targets = new RoaringBitmap32(rows.map((r) => r.t));
        const ok = yield* this.filterG(node.values, targets);
        const out = new RoaringBitmap32();
        for (const r of rows) if (ok.has(r.t)) out.add(r.s);
        return out;
      }
      case 'group': return yield* this._group(node, cand);
      case 'attrCard': return RoaringBitmap32.and(cand, yield* this.matG(node));
      case 'descFilter': return yield* this._descFilter(node, cand);
      // R's rows about the candidates alone
      case 'member': return yield* this._member(node, cand);
      case 'desigRegex': return yield* this._desigRegex(node, cand);
      case 'text': return yield* this._textScan(node, cand);
      case 'litMatch': {
        const re = wholeTerm(node.re);
        const out = new RoaringBitmap32();
        for (const r of S.literalsOf(cand.toArray(), true, st)) if (r.p === node.pid && re.test(String(r.v))) out.add(r.c);
        return out;
      }
      default:
        return RoaringBitmap32.and(cand, yield* this.matG(node));
    }
  }

  /**
   * the concepts with a designation one of the full-text queries matches (the trigram index: one a
   * term, compile.js termFtsQueries), with a pause between the queries
   */
  * _ftsConcepts(queries) {
    const out = new RoaringBitmap32();
    for (let k = 0; k < queries.length; k++) {
      if (k) yield;
      if (this.budget) this.budget.check('full-text query');
      out.addMany(this.store.ftsDesignationConcepts(queries[k], this.stats));
    }
    return out;
  }

  /**
   * concepts in cand with one description that passes every filter of the block. Many candidates
   * (a refinement: (<< 404684003) {{ term = wild:"..." }}) are first cut to those with a
   * designation the term filter's full-text query matches (compile.js termFtsQuery): every
   * candidate's designations read and tested was 2-30 s a request on tx.fhir.org, for a handful of
   * matches. The descriptions are then read DESC_CHUNK concepts at a time, with a pause between.
   */
  * _descFilter(node, cand, narrowed = false) {
    const S = this.store;
    const out = new RoaringBitmap32();
    const filters = yield* this._descFilters(node.filters);
    if (!narrowed && node.fts && S.hasFts && cand.size > settings.descNarrowMin) {
      cand = RoaringBitmap32.and(cand, yield* this._ftsConcepts(node.fts));
      yield;
    } else if (!narrowed && !node.fts && cand.size > Math.max(settings.descNarrowMin, S.conceptCount * settings.descScanShare)) {
      // a term with no text the index can look for (wild:"*a*"): the description scan
      const plan = descScanPlan(filters, S.uses);
      if (plan && plan.exact) return yield* this._descScan(plan, cand);
      if (plan) cand = RoaringBitmap32.and(cand, yield* this._descScan(plan, null));
    }
    const ids = cand.toArray();
    node = { ...node, filters };
    const activeFilter = node.filters.find((f) => f.field === 'active');
    // a dialect filter reads the acceptability rows (a file with designation.rank does not read them
    // otherwise)
    const opts = { withAcc: node.filters.some((f) => f.field === 'dialect' || f.field === 'dialectid'), withExternalId: node.filters.some((f) => f.field === 'id') };
    // a filter with many terms (a list can have 1,000) tests each description against each: the
    // pauses follow the tests made, not only the concepts read - 1,000 concepts' descriptions
    // against 900 terms was one piece of 1 s
    const weight = descWeight(node.filters);
    let work = 0;
    for (let i = 0; i < ids.length; i += DESC_CHUNK) {
      if (i) yield;
      const rows = S.designationRows(ids.slice(i, i + DESC_CHUNK), this.stats, opts);
      for (const [id, list] of rows) {
        if (list.some((d) => (activeFilter || d.active) && node.filters.every((f) => descMatches(d, f)))) out.add(id);
        work += list.length * weight;
        if (work >= DESC_WORK) {
          work = 0;
          yield;
        }
      }
    }
    return out;
  }

  /**
   * The description scan (descScanPlan): SQL works through every designation, settings.descScanChunk
   * item ids at a time with a pause between. Exact (plan.exact): the concepts in cand with a
   * designation that passes every filter - SQL decides for the rows of ASCII text and language, and
   * the others are read and tested here. Otherwise: the concepts with a designation the term filters
   * could match (a superset), for _descFilter to test as before. tx.fhir.org, 2026-12: a term with
   * no piece of 3 or more characters (wild:"*q*") read every candidate's designations - 2.1-2.3 s
   * for << 404684003, nearly all of it SQLite handing rows to JavaScript; SQLite tests all 1.7M
   * designations of the International edition in about 200 ms.
   * @returns {RoaringBitmap32}
   */
  * _descScan(plan, cand) {
    const S = this.store;
    const out = new RoaringBitmap32();
    const { lo, hi } = S.itemIdRange();
    if (lo == null) return out;
    // (SQL tests every row against every term: fewer rows a piece for more terms - 300 terms on
    // 50,000 rows was 350 ms a piece)
    const terms = Math.max(1, plan.params.length);
    const step = Math.max(1, Math.floor(settings.descScanChunk / Math.max(1, terms / 16)));
    const weight = descWeight(plan.filters);
    let work = 0;
    for (let a = lo; a <= hi; a += step) {
      if (a !== lo) yield;
      if (this.budget) this.budget.check('description scan');
      const b = Math.min(hi, a + step - 1);
      const items = [];
      for (const [id, item] of S.scanDesignations(a, b, plan.select, plan.where, plan.params, this.stats)) {
        if (cand && !cand.has(id)) continue;
        if (item == null) out.add(id);
        else items.push(item);
      }
      if (items.length) {
        // the rows LIKE can't decide (it folds the case of ASCII letters only): tested here
        for (const [id, list] of S.designationRowsOfItems(items, this.stats)) {
          if (out.has(id)) continue;
          if (list.some((d) => (plan.activeFilter || d.active) && plan.filters.every((f) => descMatches(d, f)))) out.add(id);
          work += list.length * weight;
          if (work >= DESC_WORK) {
            work = 0;
            yield;
          }
        }
      }
    }
    return out;
  }

  /**
   * A description filter's filters with what expressions they name evaluated (compile.js
   * eclIdsNode): a dialect's reference sets (refsetsNode -> refsets), a description type
   * (usesNode -> uses, as codes). The node's own filters are left as they are (it can be evaluated again)
   */
  * _descFilters(filters) {
    if (!filters.some((f) => f.usesNode || (f.dialects && f.dialects.some((d) => d.refsetsNode)))) return filters;
    const out = [];
    for (const f of filters) {
      let g = f;
      if (f.usesNode) {
        const ids = (yield* this.matG(f.usesNode)).toArray();
        g = { ...g, uses: [...this.store.conceptRows(ids, this.stats).values()].map((r) => r.code) };
      }
      if (f.dialects && f.dialects.some((d) => d.refsetsNode)) {
        const dialects = [];
        for (const d of f.dialects) dialects.push(d.refsetsNode ? { ...d, refsets: (yield* this.matG(d.refsetsNode)).toArray() } : d);
        g = { ...g, dialects };
      }
      out.push(g);
    }
    return out;
  }

  /**
   * ^ R {{ M ... }} (compile.js eclMemberFilter): the concepts with a row in R that passes every
   * filter. R's rows are read here, a piece at a time with a pause between: those about the
   * candidates (cand, a probe) or node.subjects, settings.memberSubjectsChunk to a statement;
   * otherwise all of them, settings.memberRangeChunk concept ids to a statement. SQL chooses the rows where it can: string columns
   * (node.fieldEquals), the targets of `target = <expression>` when there are 10,000 or fewer.
   */
  * _member(node, cand) {
    const S = this.store;
    // the filters' expressions
    const sets = [];
    for (let k = 0; k < node.filters.length; k++) sets.push(node.filters[k].node ? yield* this.matG(node.filters[k].node) : null);
    const base = { raw: true };
    if (node.fieldEquals) base.fieldEquals = node.fieldEquals;
    if (node.fieldRanges) base.fieldRanges = node.fieldRanges;
    if (node.fieldNumbers) base.fieldNumbers = node.fieldNumbers;
    if (node.targetNotFilter != null && sets[node.targetNotFilter].size <= 10000) base.targetNotIn = sets[node.targetNotFilter].toArray();
    // a concept column other than the target: the rows with (or without) the expression's concepts, when they are few
    const fieldNodes = [];
    for (let k = 0; k < node.filters.length; k++) {
      const f = node.filters[k];
      if (f.fieldIndex != null && sets[k] && sets[k].size <= 10000) fieldNodes.push({ index: f.fieldIndex, op: f.op, ids: sets[k].toArray() });
    }
    if (fieldNodes.length) base.fieldNodes = fieldNodes;
    if (node.targetFilter != null && sets[node.targetFilter].size <= 10000) base.targetIn = sets[node.targetFilter].toArray();
    const tests = node.filters.map((f, k) => memberTest(S, f, sets[k]));
    const needCode = [...new Set(node.filters.filter((f) => f.needCode).map((f) => f.i))];
    const out = new RoaringBitmap32();
    const take = function* (rows) {
      let codes = null;
      if (needCode.length) {
        const nodeIds = new Set();
        for (const r of rows) for (const i of needCode) if (typeof r.f[i] === 'number') nodeIds.add(r.f[i]);
        codes = nodeIds.size ? S.codesOfNodes([...nodeIds]) : new Map();
      }
      for (let k = 0; k < rows.length; k++) {
        if (k && k % ROW_CHUNK === 0) yield;
        const r = rows[k];
        if (tests.every((t) => t(r, codes))) out.add(r.concept_id);
      }
    };
    // the concepts whose rows are read: the candidates, or node.subjects, or all of them
    let subjects = null;
    if (cand) subjects = node.subjects ? RoaringBitmap32.and(cand, new RoaringBitmap32(node.subjects)).toArray() : cand.toArray();
    else if (node.subjects) subjects = node.subjects;
    if (subjects) {
      const n = settings.memberSubjectsChunk;
      for (let i = 0; i < subjects.length; i += n) {
        if (i) yield;
        if (this.budget) this.budget.check('member filter');
        yield* take(S.refsetMemberRows(node.rid, null, { ...base, subjects: subjects.slice(i, i + n) }));
      }
      return out;
    }
    const range = settings.memberRangeChunk;
    for (let lo = 0; lo <= S.hi; lo += range) {
      if (lo) yield;
      if (this.budget) this.budget.check('member filter');
      yield* take(S.refsetMemberRows(node.rid, null, { ...base, concepts: [lo, lo + range - 1] }));
    }
    return out;
  }

  /**
   * SNOMED CT display regex: concepts with an active description of one of node.uses (FSN,
   * synonym) in node.lang whose whole term matches (RE2, case-sensitive). With required literals the
   * candidates come from the trigram index on designations; otherwise that language's active
   * descriptions are scanned.
   */
  * _desigRegex(node, cand) {
    const S = this.store;
    const whole = (t) => wholeTermRe.test(t);
    const wholeTermRe = wholeTerm(node.re);
    const useIds = new Set();
    for (const [id, u] of S.uses) if (u && node.uses.includes(u.code)) useIds.add(id);
    const lang = String(node.lang).toLowerCase();
    const inLang = (l) => { if (!l) return false; const x = String(l).toLowerCase(); return x === lang || x.startsWith(lang + '-'); };
    const out = new RoaringBitmap32();
    const take = (cid, term, language, use, active) => { if (active && useIds.has(use) && inLang(language) && whole(term)) out.add(cid); };
    // candidates given (a lazy chunk, a membership probe, an is-a): read their descriptions, unless
    // the trigram candidates are the smaller set
    if (cand && (cand.size <= 2000 || (!node.lits && cand.size <= 200000))) {
      this.spend(cand.size * 4, 'description regex probe');
      const ids = cand.toArray();
      for (let i = 0; i < ids.length; i += ROW_CHUNK) {
        if (i) yield;
        const rows = S.designationsRaw(ids.slice(i, i + ROW_CHUNK), this.stats);
        for (const [cid, term, language, use, active] of rows) take(cid, term, language, use, active);
      }
      return out;
    }
    if (node.lits && S.hasFts) {
      // one statement (each chunk would run the trigram query again); the rows tested in chunks
      const rows = S.ftsDesignationRows(ftsQuery(node.lits), this.stats);
      this.spend(rows.length, 'description regex (trigram candidates)');
      for (let i = 0; i < rows.length; i++) {
        if (i && i % ROW_CHUNK === 0) yield;
        const [cid, term, language, use, active] = rows[i];
        if (!cand || cand.has(cid)) take(cid, term, language, use, active);
      }
      return out;
    }
    this.spend(S.conceptCount * 4, 'description regex scan');
    let n = 0;
    for (const [a, b] of idRanges(S)) {
      const rows = S.designationRange(a, b, lang);
      n += rows.length;
      for (const [cid, term, language, use, active] of rows) if (!cand || cand.has(cid)) take(cid, term, language, use, active);
      yield;
    }
    if (this.stats) { this.stats.statements++; this.stats.rows += n; }
    return out;
  }

  /** candidates whose count of matching (group, value) occurrences is within [min, max] */
  * _attrCard(node, cand) {
    const out = new RoaringBitmap32();
    if (!cand.size) return out;
    const V = yield* this.matG(node.values);
    const pids = new Set(node.pids);
    this.spend(cand.size * 8, 'cardinality count');
    const ids = cand.toArray();
    for (let i = 0; i < ids.length; i += ROW_CHUNK) {
      if (i) yield;
      const counts = new Map();
      for (const r of this.store.linksFrom(ids.slice(i, i + ROW_CHUNK), pids, true, this.stats)) {
        if (!V.has(r.t)) continue;
        let m = counts.get(r.s);
        if (!m) counts.set(r.s, m = new Set());
        m.add(r.g + ':' + r.t);
      }
      for (const [s, m] of counts) if (m.size >= node.min && m.size <= node.max) out.add(s);
    }
    return out;
  }

  /**
   * attributes that must hold together in one role group (group 0, ungrouped, is not a role
   * group); with min/max, the number of such groups must be in range
   */
  * _group(node, cand, preFiltered = false) {
    let pre = cand;
    if (!preFiltered) {
      for (const a of node.attrs) pre = yield* this.filterG(attrNode(a), pre);
    }
    if (!pre.size) return pre;
    const allPids = new Set(node.attrs.flatMap((a) => a.pids));
    const valueSets = [];
    for (const a of node.attrs) valueSets.push(yield* this.matG(a.values));
    const min = node.min ?? 1;
    const max = node.max ?? Infinity;
    const out = new RoaringBitmap32();
    this.spend(pre.size * 8, 'group count');
    const ids = pre.toArray();
    for (let i = 0; i < ids.length; i += ROW_CHUNK) {
      if (i) yield;
      const rows = this.store.linksFrom(ids.slice(i, i + ROW_CHUNK), allPids, true, this.stats);
      const bySource = new Map();
      for (const r of rows) {
        if (r.g === 0) continue;
        let m = bySource.get(r.s);
        if (!m) bySource.set(r.s, m = new Map());
        let g = m.get(r.g);
        if (!g) m.set(r.g, g = []);
        g.push(r);
      }
      for (const [s, groups] of bySource) {
        let n = 0;
        for (const g of groups.values()) {
          if (node.attrs.every((a, j) => g.some((r) => a.pids.includes(r.p) && valueSets[j].has(r.t)))) n++;
        }
        if (n >= min && n <= max) out.add(s);
      }
    }
    return out;
  }

  * _textScan(node, cand) {
    const re = wholeTerm(node.re);
    const col = node.field === 'code' ? 'code' : 'display';
    const out = new RoaringBitmap32();
    // (a few candidates, e.g. one code's membership, are cheaper to test directly)
    if (node.lits && col === 'display' && this.store.hasFts && !(cand && cand.size <= 2000)) {
      // trigram prefilter: the concepts whose display contains every required literal, then RE2
      let c = this.store.ftsDisplayIds(ftsQuery(node.lits), this.stats);
      if (cand) c = RoaringBitmap32.and(c, cand);
      this.spend(c.size, 'text scan (trigram candidates)');
      const ids = c.toArray();
      for (let i = 0; i < ids.length; i += ROW_CHUNK) {
        if (i) yield;
        for (const r of this.store.conceptRows(ids.slice(i, i + ROW_CHUNK), this.stats).values()) if (r[col] != null && re.test(r[col])) out.add(r.concept_id);
      }
      return out;
    }
    this.spend(cand ? cand.size : this.store.conceptCount, 'text scan');
    if (cand) {
      const ids = cand.toArray();
      for (let i = 0; i < ids.length; i += ROW_CHUNK) {
        if (i) yield;
        for (const r of this.store.conceptRows(ids.slice(i, i + ROW_CHUNK), this.stats).values()) if (r[col] != null && re.test(r[col])) out.add(r.concept_id);
      }
      return out;
    }
    let n = 0;
    // raw rows: no object per row; id ranges, one statement each, a pause between them
    for (const [a, b] of idRanges(this.store)) {
      for (const [id, v] of this.store.conceptColumn(col, a, b)) {
        n++;
        if (v != null && re.test(v)) out.add(id);
      }
      yield;
    }
    if (this.stats) { this.stats.statements++; this.stats.rows += n; }
    return out;
  }

  // ---- lazy: first members of driver ∩ filters in id order, stopping at `want` ----------------

  /**
   * Evaluate `driver` (free) narrowed by `filters` (costly) chunk by chunk in id order until
   * `want` members are found. Returns { ids: RoaringBitmap32, done, cursor } where cursor is the
   * last driver id examined (resume after it).
   */
  lazy(driver, filters, want, after = 0) { return runSync(this.lazyG(driver, filters, want, after)); }

  * lazyG(driver, filters, want, after = 0) {
    const D = yield* this.matG(driver);
    const out = new RoaringBitmap32();
    const it = D.iterator();
    let chunk = [];
    let cursor = after;
    let done = false;
    const self = this;
    function* flush() {
      if (!chunk.length) return;
      let c = new RoaringBitmap32(chunk);
      for (const f of filters) { if (!c.size) break; c = yield* self._probe(f, c); }
      out.orInPlace(c);
      cursor = chunk[chunk.length - 1];
      chunk = [];
      yield;
    }
    if (after > 0) {
      // skip to the cursor
      for (;;) {
        const n = it.next();
        if (n.done) { done = true; break; }
        if (n.value > after) { chunk.push(n.value); break; }
      }
    }
    while (!done) {
      const n = it.next();
      if (n.done) { done = true; break; }
      chunk.push(n.value);
      if (chunk.length >= SCAN_CHUNK) {
        yield* flush();
        if (out.size >= want) break;
      }
    }
    yield* flush();
    return { ids: out, done, cursor };
  }
}

/** the index of the first of sorted keys >= v */
function lowerBound(keys, v) {
  let lo = 0;
  let hi = keys.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (keys[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** [lo, hi] id ranges covering the store's concepts, ROW_CHUNK ids each (a long scan in bounded statements) */
function* idRanges(S) {
  for (let a = S.lo; a <= S.hi; a += ROW_CHUNK) yield [a, Math.min(a + ROW_CHUNK - 1, S.hi)];
}

/** concepts with attribute a (any of its properties) = a value in a.values; `= *` is hasProp */
function attrNode(a) {
  if (a.values.t !== 'all') return { t: 'propIn', pids: a.pids, values: a.values };
  const items = a.pids.map((pid) => ({ t: 'set', kind: KIND.hasProp, pid, value: 0 }));
  return items.length === 1 ? items[0] : { t: 'or', items };
}

/**
 * a member filter (compile.js eclMemberFilter) as a test of a row (store.refsetMemberRows raw: f, the
 * columns other than effectiveTime and moduleId, node ids for node columns), given the filter's
 * expression's concepts (set) and the codes of the rows' node ids (for a node column compared as text)
 */
function memberTest(S, f, set) {
  const cmp = (actual, op, values, c) => {
    switch (op) {
      case '=': return values.some((v) => c(actual, v) === 0);
      case '!=': return !values.some((v) => c(actual, v) === 0);
      case '<': return c(actual, values[0]) < 0;
      case '<=': return c(actual, values[0]) <= 0;
      case '>': return c(actual, values[0]) > 0;
      case '>=': return c(actual, values[0]) >= 0;
      default: return false;
    }
  };
  const str = (a, b) => String(a).localeCompare(String(b));
  // = and != against a list of strings are looked up, not compared one by one (as main's
  // _eclPrepareMemberFilters: the values as NFC): a list can have 1,000 values, and every row is
  // tested - 1,000 values that SQL can't choose rows by (not ASCII, or numbers) was 300-500 ms a piece
  const nfc = (v) => String(v).normalize('NFC');
  const lookup = (f.op === '=' || f.op === '!=') && Array.isArray(f.values) ? new Set(f.values.map(nfc)) : null;
  const codeOf = (v, codes) => (typeof v === 'number' ? ((codes && codes.get(v)) ?? '') : v);
  if (f.field === 'active') return () => (f.op === '=') === f.value;
  if (f.field === 'effectivetime') {
    if (lookup) return (r) => r.effective_time != null && lookup.has(nfc(r.effective_time)) === (f.op === '=');
    return (r) => r.effective_time != null && cmp(String(r.effective_time), f.op, f.values, str);
  }
  if (f.field === 'moduleid') return (r) => r.module_id != null && (f.op === '=' ? set.has(r.module_id) : !set.has(r.module_id));
  const i = f.i;
  if (f.valueType === 'expression') {
    return (r) => {
      const v = r.f[i];
      if (v == null || v === '') return false;
      // a node id; a string is a code that is no node of the file
      const id = typeof v === 'number' ? v : S.idOf(String(v));
      const inSet = id != null && set.has(id);
      return f.op === '=' ? inSet : !inSet;
    };
  }
  if (f.valueType === 'numeric') return (r) => r.f[i] != null && r.f[i] !== '' && cmp(Number(r.f[i]), f.op, [Number(f.value)], (a, b) => a - b);
  if (f.valueType === 'boolean') {
    return (r, codes) => (f.op === '=') === ((String(codeOf(r.f[i], codes)) === '1' || String(codeOf(r.f[i], codes)).toLowerCase() === 'true') === f.value);
  }
  // string / time
  if (lookup) return (r, codes) => r.f[i] != null && r.f[i] !== '' && lookup.has(nfc(codeOf(r.f[i], codes))) === (f.op === '=');
  return (r, codes) => r.f[i] != null && r.f[i] !== '' && cmp(String(codeOf(r.f[i], codes)), f.op, f.values, str);
}

// a row whose text and language are ASCII (as many characters as bytes): LIKE folds the case of
// ASCII letters only, so only these are decided in SQL (a GLOB for any other character was 4 times
// slower)
const ASCII = "length(text) = length(CAST(text AS BLOB)) AND length(coalesce(language, '')) = length(CAST(coalesce(language, '') AS BLOB))";
// a designation's language as descMatches has it (String(d.language || 'en').toLowerCase())
const LANG = "lower(coalesce(nullif(language, ''), 'en'))";

/**
 * A description filter block (its filters, with their expressions evaluated) as SQL over the item
 * rows, for the description scan (Evaluator._descScan); null when the block has no term filter, or
 * nothing the scan could cut. Exact (every filter is one SQL can decide: wild: terms, active,
 * language, type): where selects the rows of ASCII text and language that pass every filter, as
 * descMatches would, and the rest, which select marks (their item id) to be tested by descMatches.
 * Otherwise (a match: term, dialect, id): where selects a superset - the rows the block's term
 * filters could match, and the rows LIKE can't decide.
 */
function descScanPlan(filters, uses) {
  if (!filters.some((f) => f.field === 'term' && f.matchers && f.matchers.length)) return null;
  // SQL tests a term at a time, chained with OR: SQLite refuses an expression more than 1,000 deep
  // ("Expression tree is too large": a list of 1,000 two-letter terms was that error), and many
  // terms are no quicker in SQL than read and tested here
  if (filters.reduce((n, f) => n + (f.field === 'term' && f.matchers ? f.matchers.length : 0), 0) > DESC_SQL_TERMS) return null;
  const activeFilter = filters.some((f) => f.field === 'active');
  const base = activeFilter ? '' : 'active = 1 AND ';
  const exact = [];
  const exactParams = [];
  let isExact = true;
  const superset = [];
  const supersetParams = [];
  for (const f of filters) {
    const e = descFilterSql(f, uses);
    if (e) {
      exact.push(e.sql);
      exactParams.push(...e.params);
    } else {
      isExact = false;
    }
    if (f.field === 'term' && !f.neg) {
      const s = termSupersetSql(f);
      if (s) {
        superset.push(s.sql);
        supersetParams.push(...s.params);
      }
    }
  }
  // the term's LIKEs come first, so the ASCII test is mostly made on the rows they match
  if (isExact) {
    return {
      exact: true, filters, activeFilter,
      select: `CASE WHEN ${ASCII} THEN NULL ELSE id END`,
      where: `${base}((${exact.join(' AND ')} AND ${ASCII}) OR NOT (${ASCII}))`, params: exactParams
    };
  }
  if (!superset.length) return null;
  return {
    exact: false, filters, activeFilter,
    select: 'NULL',
    where: `${base}(${superset.join(' AND ')} OR NOT (${ASCII}))`, params: supersetParams
  };
}

/** one description filter as SQL over an item row, with the answer descMatches gives; null if SQL can't */
function descFilterSql(f, uses) {
  let e;
  switch (f.field) {
    case 'term':
      if (!f.matchers || !f.matchers.length || !f.matchers.every((m) => typeof m.like === 'string')) return null;
      e = { sql: '(' + f.matchers.map(() => "text LIKE ? ESCAPE '\\'").join(' OR ') + ')', params: f.matchers.map((m) => m.like) };
      break;
    case 'active':
      if (typeof f.value !== 'boolean') return null;
      e = { sql: 'active = ?', params: [f.value ? 1 : 0] };
      break;
    case 'language':
      if (!Array.isArray(f.values)) return null;
      // String(d.language || 'en').toLowerCase().split('-')[0]
      e = { sql: `(CASE WHEN instr(${LANG}, '-') > 0 THEN substr(${LANG}, 1, instr(${LANG}, '-') - 1) ELSE ${LANG} END) IN (SELECT value FROM json_each(?))`, params: [JSON.stringify(f.values)] };
      break;
    case 'type': case 'typeid': {
      if (!f.uses) {
        e = { sql: '1', params: [] };
        break;
      }
      const ids = [...uses.values()].filter((u) => f.uses.includes(u.code)).map((u) => u.id);
      e = { sql: 'coalesce(use_id IN (SELECT value FROM json_each(?)), 0)', params: [JSON.stringify(ids)] };
      break;
    }
    default:
      return null;
  }
  return f.neg ? { sql: `NOT ${e.sql}`, params: e.params } : e;
}

/**
 * The rows a term filter could match, as SQL (for the rows of ASCII text: a wild: term's own
 * pattern, a match: term's words found anywhere); null when that is every row (wild:"*")
 */
function termSupersetSql(f) {
  const terms = [];
  const params = [];
  for (const m of f.matchers) {
    const pieces = typeof m.like === 'string' ? [m.like] : (m.words || []).map((w) => '%' + w.replace(/[\\%_]/g, (c) => '\\' + c) + '%');
    if (!pieces.length || pieces.every((p) => /^%*$/.test(p))) return null;
    terms.push('(' + pieces.map(() => "text LIKE ? ESCAPE '\\'").join(' AND ') + ')');
    params.push(...pieces);
  }
  return { sql: '(' + terms.join(' OR ') + ')', params };
}

/** how many tests of a description against a term one description costs a filter block (at least 1) */
function descWeight(filters) {
  return Math.max(1, filters.reduce((n, f) => n + (f.matchers ? f.matchers.length : 0), 0));
}

function descMatches(d, f) {
  let r;
  switch (f.field) {
    case 'term': {
      // the description is split into words, and lowered, once for all the filter's terms
      let words = null;
      let lower = null;
      r = f.matchers.some((m) => {
        if (m.testWords) return m.testWords(words || (words = m.termWords(d.term)));
        if (m.testLower) return m.testLower(lower == null ? (lower = d.term.toLowerCase()) : lower);
        return m(d.term);
      });
      break;
    }
    case 'language': r = f.values.includes(String(d.language || 'en').toLowerCase().split('-')[0]); break;
    case 'type': case 'typeid': r = !f.uses || (!!d.use && f.uses.includes(d.use.code)); break;
    case 'active': r = d.active === f.value; break;
    case 'id': r = d.sctid != null && f.ids.includes(String(d.sctid)); break;
    case 'dialect': case 'dialectid': {
      const acc = d.acc || [];
      r = f.dialects.some((dl) => acc.some(([rs, av]) => (!dl.refsets || dl.refsets.includes(rs)) && (!dl.acceptability || dl.acceptability.includes(av))));
      break;
    }
    default: r = false;
  }
  return f.neg ? !r : r;
}

/**
 * Regex filters as upstream evaluates them (library/regex-utilities): RE2 (linear time, so a
 * request cannot make it backtrack) and found anywhere in the value, not anchored.
 */
/**
 * Every regex filter matches the whole value (tx-ecosystem: simple-expand-regex, regex2,
 * validation-simple-code-bad-regex, expand-regex-bad(-2), snomed display regex): RE2 find of
 * "^(?:P)$". ".*X.*" is tested as find("X") when X has no top-level alternation and the value has
 * no line break (where "." would stop), which skips scanning every prefix.
 * @returns {{test: function(string): boolean}}
 */
function wholeTerm(src) {
  const p = String(src);
  const full = compileRe('^(?:' + p + ')$');
  const inner = p.startsWith('.*') && p.endsWith('.*') && p.length >= 4 ? p.slice(2, -2) : null;
  if (inner != null && stripAnyAffixes(p) !== p && !/^[?*+{]/.test(inner) && !inner.endsWith('\\')) {
    const re = compileRe(stripAnyAffixes(p));
    return { test: (t) => t != null && (String(t).indexOf('\n') < 0 ? re.test(t) : full.test(t)) };
  }
  return { test: (t) => t != null && full.test(t) };
}

function compileRe(src) {
  try {
    return regexUtilities.compile(src);
  } catch (e) {
    throw new Unsupported('bad-regex', src);
  }
}

module.exports = { Evaluator, Unsupported, key, label, compileRe, PROBE_MAX, FREE, runSync, runAsync, descScanPlan, limits: { HIER_CHUNK, PROPIN_NARROW, DESC_WORK, DESC_SQL_TERMS, ANC_WALK_MAX } };
